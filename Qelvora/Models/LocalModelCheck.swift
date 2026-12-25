import Foundation

/// A local Ollama server can also proxy a cloud model. Check the model itself
/// before any writing is sent, including requests from macOS Services.
enum LocalModelCheck {
    static let baseURL = URL(string: "http://127.0.0.1:11434")!

    static func isLocalName(_ name: String) -> Bool {
        let label = name.lowercased()
        let model = label.split(separator: "/").last?.split(separator: ":") ?? []
        return !model.contains { $0 == "cloud" || $0.hasSuffix("-cloud") || $0.hasSuffix(".cloud") }
    }

    static func inspect(_ name: String, at baseURL: URL, using session: URLSession) async throws -> ModelInfo {
        guard ModelManager.isValidOllamaModelName(name), isLocalName(name) else {
            throw CorrectionEngineError.remoteModel
        }
        var request = URLRequest(url: baseURL.appending(path: "api/show"))
        request.httpMethod = "POST"
        request.timeoutInterval = 10
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONEncoder().encode(["model": name])

        let (data, response) = try await send(request, using: session)
        guard response.statusCode != 404 else { throw CorrectionEngineError.ollamaModelMissing(name) }
        guard response.statusCode == 200, let info = try? JSONDecoder().decode(ModelInfo.self, from: data) else {
            throw CorrectionEngineError.unverifiedModel
        }
        guard info.remoteHost?.isEmpty != false, info.remoteModel?.isEmpty != false else {
            throw CorrectionEngineError.remoteModel
        }
        guard info.details?.format?.isEmpty == false else { throw CorrectionEngineError.unverifiedModel }
        if let capabilities = info.capabilities, !capabilities.contains("completion") {
            throw CorrectionEngineError.notWritingModel
        }
        return info
    }

    static func send(_ request: URLRequest, using session: URLSession) async throws -> (Data, HTTPURLResponse) {
        do {
            let (data, response) = try await session.data(for: request, delegate: NoRedirects.shared)
            try Task.checkCancellation()
            guard let http = response as? HTTPURLResponse, !(300..<400).contains(http.statusCode) else {
                throw CorrectionEngineError.invalidResponse
            }
            return (data, http)
        } catch let error as CorrectionEngineError {
            throw error
        } catch {
            throw mapNetworkError(error)
        }
    }

    static func mapNetworkError(_ error: Error) -> Error {
        if Task.isCancelled || error is CancellationError || (error as? URLError)?.code == .cancelled {
            return CancellationError()
        }
        if (error as? URLError)?.code == .timedOut { return CorrectionEngineError.timedOut }
        return CorrectionEngineError.ollamaUnavailable
    }

    struct ModelInfo: Decodable {
        struct Details: Decodable { let format: String? }
        let details: Details?
        let remoteHost: String?
        let remoteModel: String?
        let capabilities: [String]?

        enum CodingKeys: String, CodingKey {
            case capabilities, details
            case remoteHost = "remote_host"
            case remoteModel = "remote_model"
        }
    }
}

final class NoRedirects: NSObject, URLSessionTaskDelegate {
    static let shared = NoRedirects()

    func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest,
        completionHandler: @escaping (URLRequest?) -> Void
    ) {
        completionHandler(nil)
    }
}
