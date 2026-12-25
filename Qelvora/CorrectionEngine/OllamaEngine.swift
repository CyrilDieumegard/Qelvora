import Foundation
import NaturalLanguage

final class OllamaEngine: CorrectionEngine {
    private let baseURL: URL
    private let session: URLSession
    private let encoder: JSONEncoder
    private let decoder: JSONDecoder

    init(
        baseURL: URL = LocalModelCheck.baseURL,
        session: URLSession = URLSession(configuration: .ephemeral),
        encoder: JSONEncoder = JSONEncoder(),
        decoder: JSONDecoder = JSONDecoder()
    ) {
        self.baseURL = baseURL
        self.session = session
        self.encoder = encoder
        self.decoder = decoder
    }

    func correct(text: String, model: String, mode: CorrectionMode = .correction) async throws -> String {
        try await generate(
            text: text,
            model: model,
            system: CorrectionPrompt.system(mode: mode),
            prompt: CorrectionPrompt.user(text: text, mode: mode),
            temperature: temperature(for: mode),
            correctionMode: mode
        )
    }

    func translate(text: String, model: String, targetLanguage: TranslationLanguage) async throws -> String {
        try await generate(
            text: text,
            model: model,
            system: CorrectionPrompt.translationSystem(targetLanguage: targetLanguage),
            prompt: CorrectionPrompt.translationUser(text: text, targetLanguage: targetLanguage),
            temperature: targetLanguage == .french ? 0 : 0.1,
            correctionMode: nil
        )
    }

    private func generate(
        text: String,
        model: String,
        system: String,
        prompt: String,
        temperature: Double,
        correctionMode: CorrectionMode?
    ) async throws -> String {
        guard !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            throw CorrectionEngineError.emptyInput
        }

        let info = try await LocalModelCheck.inspect(model, at: baseURL, using: session)
        try Task.checkCancellation()
        let url = baseURL.appending(path: "api/generate")
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.timeoutInterval = 120
        request.httpBody = try encoder.encode(
            OllamaGenerateRequest(
                model: model,
                think: (info.capabilities?.contains("thinking") == true || shouldDisableThinking(for: model)) ? false : nil,
                system: system,
                prompt: prompt,
                stream: false,
                options: OllamaOptions(
                    temperature: temperature,
                    topP: 0.85,
                    numPredict: maxPredictionTokens(for: text),
                    numCtx: Self.contextSize(for: text)
                ),
                keepAlive: "15m"
            )
        )

        let (data, httpResponse) = try await LocalModelCheck.send(request, using: session)
        let decodedResponse = try? decoder.decode(OllamaGenerateResponse.self, from: data)

        if let message = decodedResponse?.error,
           ["context length", "context window", "prompt too long", "input too long"].contains(where: message.localizedCaseInsensitiveContains) {
            throw CorrectionEngineError.incompleteResponse
        }

        guard (200..<300).contains(httpResponse.statusCode) else {
            if let message = decodedResponse?.error {
                throw CorrectionEngineError.ollamaError(message)
            }
            throw CorrectionEngineError.invalidResponse
        }

        if let error = decodedResponse?.error {
            throw CorrectionEngineError.ollamaError(error)
        }

        guard let output = decodedResponse, let correctedText = output.response else {
            throw CorrectionEngineError.invalidResponse
        }
        guard output.done == true, output.doneReason != "length" else {
            throw CorrectionEngineError.incompleteResponse
        }

        let stripped = cleanedCorrection(correctedText, original: text)
        let cleanedText = Self.finishWriting(stripped, original: text, mode: correctionMode)
        guard !cleanedText.isEmpty else { throw CorrectionEngineError.invalidResponse }
        if let correctionMode, !isPlausibleCorrection(cleanedText, for: text, mode: correctionMode) {
            throw CorrectionEngineError.implausibleCorrection
        }

        return cleanedText
    }

    // Leave space for both the input and its rewrite, including multilingual text.
    static func contextSize(for text: String) -> Int {
        let bytes = text.utf8.count
        switch bytes {
        case ...720: return 2_048
        case ...1_600: return 4_096
        case ...3_600: return 8_192
        default: return 16_384
        }
    }

    private func maxPredictionTokens(for text: String) -> Int {
        min(max(384, text.utf8.count + 192), Self.contextSize(for: text) / 2)
    }

    private func temperature(for mode: CorrectionMode) -> Double {
        switch mode {
        case .correction:
            return 0
        case .professional, .concise:
            return 0.15
        case .natural:
            return 0.25
        case .playful:
            return 0.35
        }
    }

    private func shouldDisableThinking(for model: String) -> Bool {
        model.lowercased().hasPrefix("gemma4")
    }

    private func cleanedCorrection(_ text: String, original: String) -> String {
        let input = original.trimmingCharacters(in: .whitespacesAndNewlines)
        var cleaned = text.trimmingCharacters(in: .whitespacesAndNewlines)

        let removablePrefixes = [
            "Here is the corrected text:",
            "Corrected text:",
            "Translation:",
            "Traduction :",
            "Traduction:",
            "J’ai corrigé :",
            "J’ai corrigé:",
            "J'ai corrigé :",
            "J'ai corrigé:",
            "Voici le texte corrigé :",
            "Voici le texte corrigé:",
            "Texte corrigé :",
            "Texte corrigé:",
            "Correction :",
            "Correction:"
        ]

        if cleaned.hasPrefix("<text>"), cleaned.hasSuffix("</text>"), !input.hasPrefix("<text>") {
            cleaned = String(cleaned.dropFirst(6).dropLast(7)).trimmingCharacters(in: .whitespacesAndNewlines)
        }
        for prefix in removablePrefixes where cleaned.lowercased().hasPrefix(prefix.lowercased())
            && !input.lowercased().hasPrefix(prefix.lowercased()) {
            cleaned = String(cleaned.dropFirst(prefix.count)).trimmingCharacters(in: .whitespacesAndNewlines)
            break
        }

        if cleaned.count >= 2,
           let first = cleaned.first,
           let last = cleaned.last,
           first != input.first, last != input.last,
           (first == "\"" && last == "\"") || (first == "'" && last == "'") {
            cleaned = String(cleaned.dropFirst().dropLast()).trimmingCharacters(in: .whitespacesAndNewlines)
        }

        // Some models add Markdown hard breaks to plain text. Leave line
        // endings and any deliberate trailing whitespace in the input intact.
        if input.range(of: #"[ \t]+(?=\r?\n)"#, options: .regularExpression) == nil {
            cleaned = cleaned.replacingOccurrences(
                of: #"[ \t]+(?=\r?\n)"#, with: "", options: .regularExpression
            )
        }
        if input.contains("\r\n"), !input.replacingOccurrences(of: "\r\n", with: "").contains("\n") {
            cleaned = cleaned.replacingOccurrences(of: "\r\n", with: "\n").replacingOccurrences(of: "\n", with: "\r\n")
        }
        return cleaned
    }

    static func finishWriting(_ result: String, original: String, mode: CorrectionMode?) -> String {
        if mode == .playful, !original.contains(where: isPictograph), result.contains(where: isPictograph) {
            var cleaned = ""
            var removed = false
            for character in result {
                if isPictograph(character) {
                    removed = true
                    continue
                }
                if removed && character == " " && cleaned.last == " " { continue }
                removed = false
                cleaned.append(character)
            }
            return cleaned.replacingOccurrences(of: #"[ \t]+(?=\r?\n)"#, with: "", options: .regularExpression)
                .trimmingCharacters(in: .whitespacesAndNewlines)
        }

        // English in a bilingual draft sometimes inherits French typography.
        // Leave French, code, URLs, proper names and ambiguous fragments alone.
        guard mode == .correction, result != original, result.count <= 32_768,
              result.range(of: #"[ \u00A0\u202F]+[?!]"#, options: .regularExpression) != nil
        else { return result }
        let tokenizer = NLTokenizer(unit: .sentence)
        tokenizer.string = result
        let output = NSMutableString(string: result)
        for range in tokenizer.tokens(for: result.startIndex..<result.endIndex).reversed() {
            let sentence = String(result[range])
            guard !sentence.contains("://"), !sentence.contains("`"), !sentence.contains("@"),
                  sentence.split(whereSeparator: \.isWhitespace).count >= 3,
                  NLLanguageRecognizer.dominantLanguage(for: sentence) == .english else { continue }
            let fixed = sentence.replacingOccurrences(
                of: #"(?<=[a-zA-Z])[ \u00A0\u202F]+([?!])(?=\s|$)"#, with: "$1", options: .regularExpression
            )
            if sentence != fixed {
                output.replaceCharacters(in: NSRange(range, in: result), with: fixed)
            }
        }
        return output as String
    }

    private static func isPictograph(_ character: Character) -> Bool {
        character.unicodeScalars.contains { $0.properties.isEmojiPresentation || $0.value == 0xfe0f }
    }

    private func isPlausibleCorrection(_ result: String, for original: String, mode: CorrectionMode) -> Bool {
        let input = original.trimmingCharacters(in: .whitespacesAndNewlines)
        if result == input { return true }

        let sourceCount = input.alphanumericCount
        let resultCount = result.alphanumericCount
        if sourceCount > 0 && resultCount == 0 { return false }
        // A short reply may be a single letter or digit. Shortening can also
        // legitimately reduce a long, repetitive message to just a few words.
        if mode != .concise, sourceCount >= 5, resultCount < max(2, sourceCount / 3) {
            return false
        }

        let copies = Self.dominantRepeatCount(in: result)
        return copies == 0 || copies <= Self.dominantRepeatCount(in: input)
    }

    // Count consecutive copies covering at least half the result. Ignore case,
    // punctuation and line breaks, and keep the search bounded for long drafts.
    private static func dominantRepeatCount(in text: String) -> Int {
        let letters = Array(text.lowercased().filter { $0.isLetter || $0.isNumber })
        guard letters.count >= 10 else { return 0 }
        let minimumSpan = max(10, (letters.count + 1) / 2)
        var copies = 0
        for width in 1...min(128, letters.count / 4) {
            var span = width
            for index in width..<letters.count {
                span = letters[index] == letters[index - width] ? span + 1 : width
                if span >= minimumSpan && span >= width * 4 {
                    copies = max(copies, span / width)
                }
            }
        }
        return copies
    }
}

private extension String {
    var alphanumericCount: Int {
        filter { $0.isLetter || $0.isNumber }.count
    }
}
