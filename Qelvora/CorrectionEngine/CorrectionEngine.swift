import Foundation

protocol CorrectionEngine {
    func correct(text: String, model: String, mode: CorrectionMode) async throws -> String
    func translate(text: String, model: String, targetLanguage: TranslationLanguage) async throws -> String
}

enum CorrectionEngineError: LocalizedError, Equatable {
    case emptyInput
    case invalidResponse
    case implausibleCorrection
    case incompleteResponse
    case timedOut
    case remoteModel
    case unverifiedModel
    case notWritingModel
    case ollamaUnavailable
    case ollamaModelMissing(String)
    case ollamaError(String)

    var errorDescription: String? {
        switch self {
        case .emptyInput:
            return "Enter some text first."
        case .invalidResponse:
            return "Ollama returned no usable text. Try again or choose another local model."
        case .implausibleCorrection:
            return "The result appears incomplete or repetitive. Try a shorter selection or a different model."
        case .incompleteResponse:
            return "The model reached its limit. Try one paragraph at a time."
        case .timedOut:
            return "Ollama took too long. Try again with a shorter passage or a smaller model."
        case .remoteModel:
            return "Cloud models are off limits. Select a model stored on this Mac."
        case .unverifiedModel:
            return "Qelvora couldn’t verify this model runs locally. Check Ollama or choose another model."
        case .notWritingModel:
            return "This model can’t generate text. Select a local writing model."
        case .ollamaUnavailable:
            return "Qelvora can’t reach Ollama. Open Ollama on this Mac and try again."
        case .ollamaModelMissing(let modelName):
            return "\(modelName) isn’t installed. Choose or download a local model in Settings."
        case .ollamaError(let message):
            return message
        }
    }
}
