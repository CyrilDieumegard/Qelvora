import Foundation

protocol ModelRegistry {
    func installedModels() async throws -> [String]
    func checkWritingModel(named: String) async throws
    func pull(model: LocalModel, progress: @escaping @MainActor (ModelDownloadProgress) -> Void) async throws
}

struct ModelDownloadProgress: Equatable {
    let message: String
    let fraction: Double?

    init(_ response: OllamaPullResponse) {
        if let total = response.total, total > 0, let completed = response.completed {
            let received = min(total, max(0, completed))
            let bytes = ByteCountFormatter.string(fromByteCount: received, countStyle: .file)
            let size = ByteCountFormatter.string(fromByteCount: total, countStyle: .file)
            message = "\(bytes) of \(size) · Current layer"
            fraction = Double(received) / Double(total)
        } else {
            message = switch response.status {
            case "pulling manifest": "Checking download…"
            case "verifying sha256 digest": "Verifying files…"
            case "writing manifest", "success": "Checking installation…"
            default: "Downloading model…"
            }
            fraction = nil
        }
    }
}

final class OllamaModelRegistry: ModelRegistry {
    private let baseURL: URL
    private let session: URLSession

    init(
        baseURL: URL = LocalModelCheck.baseURL,
        session: URLSession = URLSession(configuration: .ephemeral)
    ) {
        self.baseURL = baseURL
        self.session = session
    }

    func installedModels() async throws -> [String] {
        var request = URLRequest(url: baseURL.appending(path: "api/tags"))
        request.timeoutInterval = 6
        let (data, response) = try await LocalModelCheck.send(request, using: session)
        guard response.statusCode == 200 else { throw CorrectionEngineError.ollamaUnavailable }

        let tags = try JSONDecoder().decode(OllamaTagsResponse.self, from: data)
        return tags.models
            .filter { $0.isLocal && ModelManager.isValidOllamaModelName($0.name) }
            .map(\.name)
            .sorted { $0.localizedCaseInsensitiveCompare($1) == .orderedAscending }
    }

    func checkWritingModel(named name: String) async throws {
        _ = try await LocalModelCheck.inspect(name, at: baseURL, using: session)
    }

    func pull(model: LocalModel, progress: @escaping @MainActor (ModelDownloadProgress) -> Void) async throws {
        guard model.isDownloadable, LocalModelCheck.isLocalName(model.name) else {
            throw CorrectionEngineError.remoteModel
        }

        var request = URLRequest(url: baseURL.appending(path: "api/pull"))
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.timeoutInterval = 1_800
        request.httpBody = try JSONEncoder().encode(OllamaPullRequest(model: model.name, stream: true))
        let decoder = JSONDecoder()
        do {
            let (bytes, response) = try await session.bytes(for: request, delegate: NoRedirects.shared)
            guard let http = response as? HTTPURLResponse else { throw CorrectionEngineError.invalidResponse }
            var previous: ModelDownloadProgress?
            for try await line in bytes.lines {
                try Task.checkCancellation()
                guard !line.isEmpty else { continue }
                let payload = try decoder.decode(OllamaPullResponse.self, from: Data(line.utf8))
                if let error = payload.error { throw CorrectionEngineError.ollamaError(error) }
                guard (200..<300).contains(http.statusCode) else { throw CorrectionEngineError.invalidResponse }
                let value = ModelDownloadProgress(payload)
                if previous != value {
                    await progress(value)
                    previous = value
                }
                if payload.status == "success" { return }
            }
            throw CorrectionEngineError.ollamaError("Download interrupted. Check the connection and retry.")
        } catch let error as CorrectionEngineError {
            throw error
        } catch is DecodingError {
            throw CorrectionEngineError.invalidResponse
        } catch {
            throw LocalModelCheck.mapNetworkError(error)
        }
    }
}
