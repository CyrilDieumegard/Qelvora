// From the repository root on a Mac, with Ollama running and the model installed:
// swiftc -parse-as-library Qelvora/CorrectionEngine/*.swift Qelvora/Models/*.swift \
//   web/evaluation/Run.swift -o /tmp/qelvora-example
// /tmp/qelvora-example < web/evaluation/cases.json
// The command never downloads models, touches user documents or enables history.
import Foundation

struct Example: Codable {
    let id: String
    let input: String
    let reference: String?
    let mode: CorrectionMode?
    let translateTo: TranslationLanguage?
    var output: String?
    var issue: String?
}

@main
struct Run {
    static func main() async throws {
        let engine = OllamaEngine()
        let model = "qwen3:4b-instruct"
        let data = FileHandle.standardInput.readDataToEndOfFile()
        var items = try JSONDecoder().decode([Example].self, from: data)
        for i in items.indices {
            let item = items[i]
            items[i].output = nil
            items[i].issue = nil
            do {
                if let target = item.translateTo {
                    items[i].output = try await engine.translate(text: item.input, model: model, targetLanguage: target)
                } else {
                    items[i].output = try await engine.correct(text: item.input, model: model, mode: item.mode ?? .correction)
                }
            } catch {
                items[i].issue = error.localizedDescription
            }
        }
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes]
        FileHandle.standardOutput.write(try encoder.encode(items))
    }
}
