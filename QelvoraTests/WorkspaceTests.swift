import AppKit
import SwiftUI
import XCTest
@testable import Qelvora

final class WorkspaceTests: XCTestCase {
    override func tearDown() {
        LocalTransport.handler = nil
        super.tearDown()
    }

    private func localSession() -> URLSession {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [LocalTransport.self]
        return URLSession(configuration: configuration)
    }

    func testCatalogExcludesRemoteEntriesAndRemoteLookingTags() async throws {
        LocalTransport.handler = { request in
            XCTAssertEqual(request.url?.path, "/api/tags")
            return """
            {"models":[{"name":"safe:latest"},{"name":"big:cloud"},{"name":"model:8b-cloud"},
            {"name":"alias:1","remote_model":"remote"},{"name":"alias:2","remote_host":"remote"}]}
            """
        }
        let models = try await OllamaModelRegistry(session: localSession()).installedModels()
        XCTAssertEqual(models, ["safe:latest"])
    }

    func testCloudAndUnverifiedModelsNeverReceiveDrafts() async throws {
        for (info, expected) in [
            (#"{"remote_host":"remote","details":{"format":"gguf"}}"#, CorrectionEngineError.remoteModel),
            (#"{"remote_model":"other","details":{"format":"gguf"}}"#, .remoteModel),
            (#"{"details":{"format":"gguf"},"capabilities":["embedding"]}"#, .notWritingModel),
            (#"{}"#, .unverifiedModel),
            ("malformed", .unverifiedModel)
        ] {
            LocalTransport.handler = { request in
                XCTAssertEqual(request.url?.path, "/api/show")
                let sent = try JSONSerialization.jsonObject(with: LocalTransport.body(request)) as? [String: String]
                XCTAssertEqual(sent, ["model": "alias:1"])
                return info
            }
            let engine = OllamaEngine(session: localSession())
            do {
                _ = try await engine.correct(text: "Do not send this text", model: "alias:1")
                XCTFail("Expected a blocked model")
            } catch {
                XCTAssertEqual(error as? CorrectionEngineError, expected)
            }
            do {
                _ = try await engine.translate(text: "Do not translate this", model: "alias:1", targetLanguage: .japanese)
                XCTFail("Expected a blocked translation")
            } catch {
                XCTAssertEqual(error as? CorrectionEngineError, expected)
            }
        }
    }

    func testCloudTagRejectedBeforeAnyRequest() async {
        let engine = OllamaEngine(session: localSession())
        do {
            _ = try await engine.correct(text: "Example", model: "some-model:40b-cloud")
            XCTFail("Expected to reject a cloud tag")
        } catch {
            XCTAssertEqual(error as? CorrectionEngineError, .remoteModel)
        }
    }

    func testIncompleteAndEmptyOutputAreNeverApplied() async throws {
        for (response, expected) in [
            (#"{"response":"First paragraph","done":true,"done_reason":"length"}"#, CorrectionEngineError.incompleteResponse),
            (#"{"response":"Half","done":false}"#, .incompleteResponse),
            (#"{"error":"input exceeds context length"}"#, .incompleteResponse),
            (#"{"response":"  ","done":true}"#, .invalidResponse)
        ] {
            LocalTransport.handler = { request in
                request.url?.path == "/api/show" ? LocalTransport.verified : response
            }
            do {
                _ = try await OllamaEngine(session: localSession()).translate(
                    text: "Try this.", model: "safe:latest", targetLanguage: .french
                )
                XCTFail("Expected incomplete generation to fail")
            } catch {
                XCTAssertEqual(error as? CorrectionEngineError, expected)
            }
        }
    }

    func testOutputPreservesIntentionalQuotesAndCorrectionPrefix() async throws {
        let engine = OllamaEngine(session: localSession())
        for example in [#""I agree.""#, "Correction: it’s Thursday.", "J’ai corrigé : voilà."] {
            LocalTransport.handler = { request in
                if request.url?.path == "/api/show" { return LocalTransport.verified }
                let data = try JSONSerialization.data(withJSONObject: ["response": example, "done": true])
                return String(decoding: data, as: UTF8.self)
            }
            let result = try await engine.correct(text: example, model: "safe:latest")
            XCTAssertEqual(result, example)
        }
    }

    @MainActor
    func testPullReportsStreamingProgressAndRequiresSuccess() async throws {
        let model = LocalModel(name: "qwen2.5:3b", displayName: "Qwen", tier: .compact, detail: "Example")
        let registry = OllamaModelRegistry(session: localSession())
        let progressLines = """
        {"status":"pulling manifest"}
        {"status":"downloading","total":1000,"completed":200}
        {"status":"downloading","total":1000,"completed":200}
        {"status":"downloading","total":1000,"completed":1250}

        """
        LocalTransport.handler = { request in
            XCTAssertEqual(request.url?.path, "/api/pull")
            let sent = try JSONSerialization.jsonObject(with: LocalTransport.body(request)) as? [String: Any]
            XCTAssertEqual(sent?["stream"] as? Bool, true)
            XCTAssertEqual(sent?["model"] as? String, model.name)
            return progressLines + #"{"status":"success"}"#
        }
        var received: [Double] = []
        try await registry.pull(model: model) { if let fraction = $0.fraction { received.append(fraction) } }
        XCTAssertEqual(received, [0.2, 1])
        LocalTransport.handler = { _ in progressLines }
        do {
            try await registry.pull(model: model) { _ in }
            XCTFail("A dropped stream is not an installed model")
        } catch {
            XCTAssertTrue(error.localizedDescription.contains("interrupted"))
        }
    }

    func testPlainTextDoesNotGainMarkdownBreaksAndPreservesNewlineStyle() async throws {
        let engine = OllamaEngine(session: localSession())
        LocalTransport.handler = { request in
            if request.url?.path == "/api/show" { return LocalTransport.verified }
            return #"{"response":"Thanks,  \nLéa","done":true}"#
        }
        for original in ["Thanks,\nLéa", "Thanks,  \nLéa", "Thanks,\r\nLéa"] {
            let result = try await engine.correct(text: original, model: "safe:latest")
            XCTAssertEqual(result, original)
        }
    }

    func testHighlightsNewWordsAndPreservesDecomposedAccents() {
        let draft = "Je sais pas si le cafe\u{301} est ouvert."
        let result = "Je ne sais pas si le cafe\u{301} est ouvert."
        let analysis = CorrectionAnalysis(sourceText: draft, correctedText: result)
        XCTAssertEqual(analysis.highlightedSourceRuns.map(\.text).joined(), draft)
        XCTAssertEqual(analysis.highlightedResultRuns.map(\.text).joined(), result)
        XCTAssertEqual(analysis.highlightedResultRuns.filter(\.isError).map(\.text), ["ne"])
        XCTAssertEqual(analysis.wordCount, 9)
    }

    func testLongTextAvoidsUnboundedWordComparison() {
        let draft = String(repeating: "Line one.\n", count: 2_000)
        let analysis = CorrectionAnalysis(sourceText: draft, correctedText: draft)
        XCTAssertEqual(analysis.wordCount, 4_000)
        XCTAssertNil(analysis.correctnessPercentage)
        XCTAssertTrue(analysis.highlightedSourceRuns.isEmpty)
    }

    @MainActor
    private func makeCoordinator(_ capture: WorkspaceCapture, registry: ModelRegistry? = nil) -> CorrectionCoordinator {
        let suite = "QelvoraTests.Writing.\(UUID().uuidString)"
        let preferences = UserDefaults(suiteName: suite)!
        addTeardownBlock { UserDefaults(suiteName: suite)?.removePersistentDomain(forName: suite) }
        let models = ModelManager(
            registry: registry ?? FixtureRegistry(names: ["qwen2.5:3b"]), userDefaults: preferences
        )
        return CorrectionCoordinator(
            textCapture: capture, correctionEngine: WorkspaceEngine(), modelManager: models,
            historyStore: CorrectionHistoryStore(userDefaults: preferences), presentsWindows: false
        )
    }

    @MainActor
    func testEditedSampleSurvivesServiceShortcutAndDeclinedQuit() async {
        let capture = WorkspaceCapture()
        let coordinator = makeCoordinator(capture)
        await coordinator.correctTypedText("Sample", mode: .correction, isExample: true)
        coordinator.editOriginal()
        XCTAssertFalse(coordinator.hasUnsavedDraft)
        coordinator.draftText = "My unsent reply"
        XCTAssertTrue(coordinator.hasUnsavedDraft)
        var notices: [String] = []
        coordinator.onServiceNotice = { notices.append($0) }
        await coordinator.receiveServiceText("Other selection")
        await coordinator.correctScreenRegion()
        XCTAssertEqual(notices.count, 1)
        XCTAssertTrue(notices.first?.contains("draft") == true)
        XCTAssertEqual(capture.reads, 0)
        XCTAssertEqual(AppDelegate.terminationReply(for: coordinator) { false }, .terminateCancel)
        XCTAssertEqual(coordinator.draftText, "My unsent reply")
        XCTAssertEqual(AppDelegate.terminationReply(for: coordinator) { true }, .terminateNow)
        XCTAssertNil(coordinator.session)
        XCTAssertTrue(coordinator.draftText.isEmpty)
    }

    @MainActor
    func testFailedSampleBecomesProtectedOnlyAfterEditing() async {
        let coordinator = makeCoordinator(WorkspaceCapture(), registry: FixtureRegistry(names: []))
        await coordinator.correctTypedText("Example", mode: .correction, isExample: true)
        XCTAssertNil(coordinator.session?.output)
        XCTAssertFalse(coordinator.hasUnsavedDraft)
        coordinator.draftText = "Edited example"
        coordinator.showComposer()
        XCTAssertTrue(coordinator.hasUnsavedDraft)
        XCTAssertEqual(coordinator.draftText, "Edited example")
        await coordinator.run(.rewrite(.correction))
        XCTAssertTrue(coordinator.hasUnsavedDraft)
    }

    @MainActor
    func testExternalCorrectionsAreNeutralWithoutChangingTheWritingPreference() async {
        let coordinator = makeCoordinator(WorkspaceCapture())
        coordinator.selectedMode = .playful
        await coordinator.correctSelection()
        XCTAssertEqual(coordinator.session?.corrected, "correction|Selection")
        await coordinator.correctScreenRegion()
        XCTAssertEqual(coordinator.session?.corrected, "correction|Screen")
        await coordinator.receiveServiceText("Service")
        XCTAssertEqual(coordinator.session?.corrected, "correction|Service")
        XCTAssertEqual(coordinator.selectedMode, .playful)
    }

    @MainActor
    func testTranslateOriginalAndCorrectionWithoutChainingOrLosingReplacement() async {
        let coordinator = makeCoordinator(WorkspaceCapture())
        await coordinator.correctSelection()
        await coordinator.run(.translateOriginal(.english))
        XCTAssertEqual(coordinator.session?.translationInput, "Selection")
        XCTAssertEqual(coordinator.session?.output, "EN|Selection")
        await coordinator.run(.translate(.french))
        XCTAssertEqual(coordinator.session?.translationInput, "correction|Selection")
        XCTAssertEqual(coordinator.session?.output, "FR|correction|Selection")
        await coordinator.run(.translateOriginal(.italian))
        XCTAssertEqual(coordinator.session?.output, "IT|Selection")
        coordinator.backToCorrection()
        XCTAssertEqual(coordinator.session?.output, "correction|Selection")
        XCTAssertEqual(coordinator.session?.canReplace, true)
    }

    @MainActor
    func testDirectCaptureTranslationSkipsCorrectionAndHistory() async {
        let coordinator = makeCoordinator(WorkspaceCapture())
        coordinator.setHistoryEnabled(true)
        coordinator.selectedMode = .concise
        await coordinator.translateSelection(to: .german)
        XCTAssertEqual(coordinator.session?.output, "DE|Selection")
        XCTAssertEqual(coordinator.session?.canReplace, true)
        XCTAssertNil(coordinator.session?.corrected)
        await coordinator.translateScreenRegion(to: .spanish)
        XCTAssertEqual(coordinator.session?.output, "ES|Screen")
        XCTAssertEqual(coordinator.session?.canReplace, false)
        XCTAssertTrue(coordinator.historyItems.isEmpty)
        XCTAssertFalse(coordinator.historyNeedsRecovery)
    }

    @MainActor
    func testEscapeDuringOCRRestoresReviewWithoutStaleReplacement() async {
        let capture = WorkspaceCapture()
        let coordinator = makeCoordinator(capture)
        await coordinator.correctSelection()
        XCTAssertEqual(coordinator.session?.canReplace, true)
        capture.error = .regionSelectionCancelled
        await coordinator.correctScreenRegion()
        XCTAssertEqual(coordinator.session?.output, "correction|Selection")
        XCTAssertEqual(coordinator.session?.canReplace, false)
        XCTAssertEqual(coordinator.status, .idle)
        XCTAssertFalse(coordinator.isProcessing)
        await coordinator.replaceReviewedSelection()
        XCTAssertEqual(capture.replacements, 0)
    }

    @MainActor
    func testLateOCRCompletionDoesNotOverwriteNewSessionAndBusyServiceReportsRetry() async throws {
        let capture = WorkspaceCapture()
        let coordinator = makeCoordinator(capture)
        coordinator.setHistoryEnabled(true)
        let started = expectation(description: "Screen reader started")
        var pending: CheckedContinuation<Void, Never>?
        capture.beforeRead = {
            await withCheckedContinuation { continuation in
                pending = continuation
                started.fulfill()
            }
        }
        var notices: [String] = []
        coordinator.onServiceNotice = { notices.append($0) }
        let read = Task { await coordinator.correctScreenRegion() }
        await fulfillment(of: [started], timeout: 3)
        let completion = try XCTUnwrap(pending)
        await coordinator.receiveServiceText("Incoming")
        XCTAssertTrue(notices.first?.contains("retry") == true)
        XCTAssertEqual(coordinator.status, .capturing)
        coordinator.cancel()
        XCTAssertFalse(coordinator.isProcessing)
        await coordinator.receiveServiceText("Retry")
        completion.resume()
        await read.value
        XCTAssertEqual(coordinator.session?.output, "correction|Retry")
        XCTAssertEqual(coordinator.status, .completed)
        XCTAssertEqual(coordinator.historyItems.map(\.sourceText), ["Retry"])
    }

    @MainActor
    func testCallerCancellationReachesPendingSelection() async throws {
        let capture = WorkspaceCapture()
        let coordinator = makeCoordinator(capture)
        let started = expectation(description: "Selection read started")
        var pending: CheckedContinuation<Void, Never>?
        capture.beforeRead = {
            await withCheckedContinuation { continuation in
                pending = continuation
                started.fulfill()
            }
            XCTAssertTrue(Task.isCancelled)
        }
        let read = Task { await coordinator.translateSelection(to: .english) }
        await fulfillment(of: [started], timeout: 3)
        let completion = try XCTUnwrap(pending)
        read.cancel()
        completion.resume()
        await read.value
        XCTAssertNil(coordinator.session)
        XCTAssertFalse(coordinator.isProcessing)
        XCTAssertEqual(coordinator.status, .idle)
    }

    @MainActor
    func testCancelDuringModelCheckNeverStartsCapture() async {
        let registry = WorkspaceRegistry()
        let capture = WorkspaceCapture()
        let coordinator = makeCoordinator(capture, registry: registry)
        registry.onCheck = { [weak coordinator] in coordinator?.cancel() }
        await coordinator.correctSelection()
        XCTAssertEqual(capture.reads, 0)
        XCTAssertNil(coordinator.session)
        XCTAssertFalse(coordinator.isProcessing)
        XCTAssertEqual(coordinator.status, .idle)
    }

    @MainActor
    func testCloseDuringCaptureDoesNotReopenOrStartInference() async {
        let capture = WorkspaceCapture()
        let coordinator = makeCoordinator(capture)
        var results = 0
        coordinator.onFirstResult = { results += 1 }
        capture.beforeRead = { [weak coordinator] in coordinator?.close() }
        await coordinator.correctSelection()
        XCTAssertNil(coordinator.session)
        XCTAssertEqual(coordinator.status, .idle)
        XCTAssertFalse(coordinator.isProcessing)
        XCTAssertEqual(results, 0)
    }

    @MainActor
    func testPermissionErrorsOfferCaptureSettingsAndClearOnRetry() async {
        let capture = WorkspaceCapture()
        let coordinator = makeCoordinator(capture)
        for error in [TextCaptureError.accessibilityPermissionMissing, .screenCapturePermissionMissing] {
            capture.error = error
            if error == .accessibilityPermissionMissing {
                await coordinator.correctSelection()
            } else {
                await coordinator.correctScreenRegion()
            }
            guard case .failed(let message) = coordinator.status else { return XCTFail("Missing permission notice") }
            XCTAssertTrue(message.contains(error == .accessibilityPermissionMissing ? "Accessibility" : "Screen Recording"))
            XCTAssertTrue(coordinator.needsCapturePermission)
            let isScreen = error == .screenCapturePermissionMissing
            coordinator.permissionsRefreshed(accessibility: isScreen, screen: !isScreen)
            XCTAssertTrue(coordinator.needsCapturePermission)
            coordinator.permissionsRefreshed(accessibility: !isScreen, screen: isScreen)
            XCTAssertFalse(coordinator.needsCapturePermission)
            XCTAssertEqual(coordinator.status, .idle)
        }
        capture.error = nil
        await coordinator.correctSelection()
        XCTAssertFalse(coordinator.needsCapturePermission)
        XCTAssertEqual(coordinator.status, .completed)
    }

    @MainActor
    func testSetupAndReviewCanRenderAtMinimumWindowSize() async throws {
        let suite = "QelvoraTests.UI.\(UUID().uuidString)"
        let preferences = UserDefaults(suiteName: suite)!
        defer { preferences.removePersistentDomain(forName: suite) }
        let registry = FixtureRegistry(names: [])
        let models = ModelManager(registry: registry, userDefaults: preferences)
        let state = AppState(userDefaults: preferences, modelManager: models)
        state.selectedSettingsTab = .setup
        let settings = SettingsView().environmentObject(state)
        registry.offline = true
        await models.refreshInstalledModels()
        try render(settings, width: 840, height: 600, name: "setup-offline")
        registry.offline = false
        await models.refreshInstalledModels()
        try render(settings, width: 920, height: 690, name: "setup-download")
        registry.names = ["qwen3:4b-instruct"]
        await models.refreshInstalledModels()
        try render(settings, width: 920, height: 690, name: "setup-ready")
        try render(MenuBarView().environmentObject(state), width: 358, height: 360, name: "menu")

        LocalTransport.handler = { request in
            request.url?.path == "/api/show" ? LocalTransport.verified
                : #"{"response":"The meeting starts at 2 pm. Please bring your notes.","done":true}"#
        }
        let coordinator = CorrectionCoordinator(
            textCapture: TextCaptureService(), correctionEngine: OllamaEngine(session: localSession()),
            modelManager: models, historyStore: CorrectionHistoryStore(userDefaults: preferences), presentsWindows: false
        )
        let review = WritingSessionView(coordinator: coordinator, models: models)
        coordinator.showComposer(initialText: "The meeting start at 2 pm. Please bring your notes.")
        try render(review, width: 568, height: 385, name: "write")
        await coordinator.run(.rewrite(.correction))
        XCTAssertEqual(coordinator.session?.analysis?.correctionCount, 1)
        try render(review, width: 680, height: 466, name: "review")
        try render(review, width: 680, height: 466, name: "review-dark")

        LocalTransport.handler = { request in
            request.url?.path == "/api/show" ? LocalTransport.verified
                : #"{"response":"La réunion commence à 14 heures. Veuillez apporter vos notes.","done":true}"#
        }
        await coordinator.run(.translate(.french))
        try render(review, width: 568, height: 385, name: "translate")
    }

    @MainActor
    private func render<V: View>(_ content: V, width: CGFloat, height: CGFloat, name: String) throws {
        let view = NSHostingView(rootView: content.frame(width: width, height: height)
            .background(Color(nsColor: .windowBackgroundColor)))
        view.appearance = NSAppearance(named: name.hasSuffix("-dark") ? .darkAqua : .aqua)
        view.frame = NSRect(x: 0, y: 0, width: width, height: height)
        view.layoutSubtreeIfNeeded()
        XCTAssertEqual(view.fittingSize.width, width, accuracy: 1)
        XCTAssertEqual(view.fittingSize.height, height, accuracy: 1)
        let rep = try XCTUnwrap(view.bitmapImageRepForCachingDisplay(in: view.bounds))
        view.cacheDisplay(in: view.bounds, to: rep)
        let data = try XCTUnwrap(rep.representation(using: .png, properties: [:]))
        XCTAssertGreaterThan(data.count, 2000)
        let attachment = XCTAttachment(data: data, uniformTypeIdentifier: "public.png")
        attachment.name = name + ".png"
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}

// Local doubles keep these workflows independent of macOS permissions and Ollama.
@MainActor
private final class WorkspaceCapture: TextCaptureServiceProtocol {
    var reads = 0
    var replacements = 0
    var error: TextCaptureError?
    var beforeRead: (@MainActor () async -> Void)?

    func captureSelectedText() async throws -> CapturedText {
        try await read(CapturedText(text: "Selection", sourceProcessIdentifier: 1))
    }

    func captureTextFromScreenRegion() async throws -> CapturedText {
        try await read(CapturedText(text: "Screen", source: .screenRegion))
    }

    private func read(_ value: CapturedText) async throws -> CapturedText {
        reads += 1
        await beforeRead?()
        if let error { throw error }
        // Intentionally allow a late response after cancellation.
        return value
    }

    func replaceSelection(with text: String) async throws { replacements += 1 }
    func forgetSelection() {}
}

private struct WorkspaceEngine: CorrectionEngine {
    func correct(text: String, model: String, mode: CorrectionMode) async throws -> String {
        "\(mode.rawValue)|\(text)"
    }

    func translate(text: String, model: String, targetLanguage: TranslationLanguage) async throws -> String {
        "\(targetLanguage.code)|\(text)"
    }
}

private final class WorkspaceRegistry: ModelRegistry {
    var onCheck: (@MainActor () -> Void)?
    func installedModels() async throws -> [String] { ["qwen2.5:3b"] }
    func checkWritingModel(named: String) async throws { await onCheck?() }
    func pull(model: LocalModel, progress: @escaping @MainActor (ModelDownloadProgress) -> Void) async throws {
        XCTFail("No download expected")
    }
}

private final class LocalTransport: URLProtocol {
    static let verified = #"{"details":{"format":"gguf"},"capabilities":["completion"]}"#
    static var handler: ((URLRequest) throws -> String)?

    static func body(_ request: URLRequest) -> Data {
        if let data = request.httpBody { return data }
        guard let stream = request.httpBodyStream else { return Data() }
        stream.open()
        defer { stream.close() }
        var data = Data()
        var buffer = [UInt8](repeating: 0, count: 1024)
        while stream.hasBytesAvailable {
            let size = stream.read(&buffer, maxLength: buffer.count)
            if size < 1 { break }
            data.append(buffer, count: size)
        }
        return data
    }

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func startLoading() {
        do {
            let handler = try XCTUnwrap(Self.handler)
            let data = Data(try handler(request).utf8)
            let response = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: nil)!
            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: data)
            client?.urlProtocolDidFinishLoading(self)
        } catch {
            client?.urlProtocol(self, didFailWithError: error)
        }
    }
    override func stopLoading() {}
}
