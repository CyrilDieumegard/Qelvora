import Foundation

struct OllamaGenerateRequest: Encodable {
    let model: String
    let think: Bool?
    let system: String
    let prompt: String
    let stream: Bool
    // Errors are recoverable. Silently dropping either end of a draft is not.
    let truncate = false
    let shift = false
    let options: OllamaOptions
    let keepAlive: String

    enum CodingKeys: String, CodingKey {
        case model
        case think
        case system
        case prompt
        case stream, truncate, shift
        case options
        case keepAlive = "keep_alive"
    }
}

struct OllamaOptions: Encodable {
    let temperature: Double
    let topP: Double
    let numPredict: Int
    let numCtx: Int

    enum CodingKeys: String, CodingKey {
        case temperature
        case topP = "top_p"
        case numPredict = "num_predict"
        case numCtx = "num_ctx"
    }
}

struct OllamaGenerateResponse: Decodable {
    let response: String?
    let done: Bool?
    let doneReason: String?
    let error: String?

    enum CodingKeys: String, CodingKey {
        case response, done, error
        case doneReason = "done_reason"
    }
}

struct OllamaTagsResponse: Decodable {
    let models: [OllamaTagModel]
}

struct OllamaTagModel: Decodable {
    let name: String
    let remoteHost: String?
    let remoteModel: String?

    enum CodingKeys: String, CodingKey {
        case name
        case remoteHost = "remote_host"
        case remoteModel = "remote_model"
    }

    var isLocal: Bool {
        LocalModelCheck.isLocalName(name) && remoteHost?.isEmpty != false && remoteModel?.isEmpty != false
    }
}

struct OllamaPullRequest: Encodable {
    let model: String
    let stream: Bool
}

struct OllamaPullResponse: Decodable {
    let status: String?
    let error: String?
    let total: Int64?
    let completed: Int64?
}
