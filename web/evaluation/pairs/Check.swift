// Read synthetic JSON from stdin. Use a fresh document tag per sentence.
// No user dictionary changes, text replacements, application automation or window.
import AppKit

struct Request: Decodable { let id: String; let input: String }
struct Flag: Encodable {
    let start: Int
    let end: Int
    let kind: String
    let restores: Bool
}
struct Reading: Encodable { let id: String; let flags: [Flag] }

@main
struct Check {
    @MainActor
    static func main() throws {
        let checker = NSSpellChecker.shared
        let data = FileHandle.standardInput.readDataToEndOfFile()
        let items = try JSONDecoder().decode([Request].self, from: data)
        precondition(items.count == 48)
        let texts = Dictionary(uniqueKeysWithValues: items.map { ($0.id, $0.input) })
        for (lang, source) in [("fr", "Un documment."), ("en", "A documment.")] {
            precondition(checker.availableLanguages.contains(lang))
            let tag = NSSpellChecker.uniqueSpellDocumentTag()
            defer { checker.closeSpellDocument(withTag: tag) }
            let r = checker.checkSpelling(of: source, startingAt: 0, language: lang,
                wrap: false, inSpellDocumentWithTag: tag, wordCount: nil)
            precondition(r.location != NSNotFound, "Spell checker unavailable or altered dictionary")
        }
        let results = items.map { item -> Reading in
            let source = item.input
            let string = source as NSString
            let lang = String(item.id.prefix(2))
            let tag = NSSpellChecker.uniqueSpellDocumentTag()
            defer { checker.closeSpellDocument(withTag: tag) }
            var flags: [Flag] = []
            func record(_ r: NSRange, kind: String, guesses: [String]) {
                precondition(NSMaxRange(r) <= string.length)
                let reference = texts[item.id.replacingOccurrences(of: "-test", with: "-control")]!
                // Keep only ranges and the exact-match flag, never personal dictionary guesses.
                let matches = guesses.contains { suggestion in
                    string.replacingCharacters(in: r, with: suggestion).unicodeScalars.elementsEqual(reference.unicodeScalars)
                }
                flags.append(Flag(start: r.location, end: NSMaxRange(r), kind: kind, restores: matches))
            }
            var offset = 0
            while offset < string.length {
                let r = checker.checkSpelling(of: source, startingAt: offset, language: lang,
                    wrap: false, inSpellDocumentWithTag: tag, wordCount: nil)
                if r.location == NSNotFound { break }
                precondition(r.length > 0 && NSMaxRange(r) > offset)
                let guesses = checker.guesses(forWordRange: r, in: source, language: lang, inSpellDocumentWithTag: tag) ?? []
                record(r, kind: "spelling", guesses: guesses)
                offset = NSMaxRange(r)
            }
            // Each item contains a single sentence. Detail ranges are relative to its flagged range.
            var details: NSArray?
            let sentence = checker.checkGrammar(of: source, startingAt: 0, language: lang, wrap: false,
                inSpellDocumentWithTag: tag, details: &details)
            if sentence.location != NSNotFound {
                guard let rows = details as? [[String: Any]], !rows.isEmpty else { fatalError("Missing detail") }
                for detail in rows {
                    let sub = (detail[NSGrammarRange] as! NSValue).rangeValue
                    let r = NSRange(location: sentence.location + sub.location, length: sub.length)
                    record(r, kind: "grammar", guesses: detail[NSGrammarCorrections] as? [String] ?? [])
                }
            }
            return Reading(id: item.id, flags: flags)
        }
        FileHandle.standardOutput.write(try JSONEncoder().encode(results))
    }
}
