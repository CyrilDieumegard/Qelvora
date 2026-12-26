// Pass a model tag and optionally the port of a second local Ollama instance.
// Keep this separate from the Mac app. The production engine and its checks are unchanged.
import Foundation

struct Trial: Codable {
    let id: String
    let input: String
    var output: String?
    var issue: String?
}

enum TrialError: Error {
    case unexpectedModelOrPort
    case unexpectedInputs
}

@main
struct Compare {
    static func main() async throws {
        let args = CommandLine.arguments.dropFirst()
        guard (1...2).contains(args.count), let tag = args.first,
              ["qwen2.5:1.5b", "qwen3:4b-instruct"].contains(tag),
              let port = UInt16(args.dropFirst().first ?? "11434"), port >= 1024,
              let url = URL(string: "http://127.0.0.1:\(port)") else {
            throw TrialError.unexpectedModelOrPort
        }
        let engine = OllamaEngine(baseURL: url)
        let data = FileHandle.standardInput.readDataToEndOfFile()
        var rows = try JSONDecoder().decode([Trial].self, from: data)
        guard rows.count == 72, Set(rows.map(\.id)).count == rows.count else {
            throw TrialError.unexpectedInputs
        }
        for i in rows.indices {
            rows[i].issue = nil
            rows[i].output = nil
            do {
                rows[i].output = try await engine.correct(text: rows[i].input, model: tag, mode: .correction)
            } catch let error as CorrectionEngineError {
                switch error {
                case .implausibleCorrection: rows[i].issue = "implausibleCorrection"
                case .incompleteResponse: rows[i].issue = "incompleteResponse"
                case .invalidResponse: rows[i].issue = "invalidResponse"
                default: throw error
                }
            }
        }
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes]
        FileHandle.standardOutput.write(try encoder.encode(rows))
    }
}
