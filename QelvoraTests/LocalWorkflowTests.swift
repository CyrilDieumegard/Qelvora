import Foundation
import XCTest
@testable import Qelvora

final class LocalWorkflowTests: XCTestCase {
    private var suite: String!
    private var defaults: UserDefaults!

    override func setUp() {
        super.setUp()
        suite = "QelvoraTests.Local.\(UUID().uuidString)"
        defaults = UserDefaults(suiteName: suite)
    }

    override func tearDown() {
        defaults.removePersistentDomain(forName: suite)
        super.tearDown()
    }

    @MainActor
    func testRefreshRecoversWhenOllamaStartsAndFindsAnExistingModel() async throws {
        let registry = FixtureRegistry(names: [])
        registry.offline = true
        let manager = ModelManager(registry: registry, userDefaults: defaults)
        await manager.refreshInstalledModels()
        XCTAssertEqual(manager.readiness, .offline)
        XCTAssertFalse(manager.isReady)
        registry.offline = false
        await manager.refreshInstalledModels()
        XCTAssertEqual(manager.readiness, .noModel)
        registry.names = ["qwen3:4b-instruct"]
        let model = try await manager.modelForWriting()
        XCTAssertEqual(model, "qwen3:4b-instruct")
        XCTAssertEqual(manager.readiness, .ready)
        XCTAssertEqual(defaults.string(forKey: "selectedModelName"), model)
    }

    @MainActor
    func testFirstLaunchSkipsEmbeddingOnlyModel() async {
        let registry = FixtureRegistry(names: ["alpha-embed:latest", "beta:latest"])
        registry.invalid = ["alpha-embed:latest"]
        let manager = ModelManager(registry: registry, userDefaults: defaults)
        await manager.refreshInstalledModels()
        XCTAssertTrue(manager.isReady)
        XCTAssertEqual(manager.selectedModelName, "beta:latest")
    }

    @MainActor
    func testKeepsExplicitSelectionEvenWhenAnotherModelIsAvailable() async {
        defaults.set("wanted:latest", forKey: "selectedModelName")
        let manager = ModelManager(registry: FixtureRegistry(names: ["other:latest"]), userDefaults: defaults)
        await manager.refreshInstalledModels()
        XCTAssertEqual(manager.readiness, .missing)
        XCTAssertEqual(manager.selectedModelName, "wanted:latest")
        XCTAssertFalse(manager.addCustomModel(named: "large:cloud"))
        XCTAssertEqual(manager.selectedModelName, "wanted:latest")
        XCTAssertTrue(manager.addCustomModel(named: "other"))
        await manager.refreshInstalledModels()
        XCTAssertTrue(manager.isReady)
        XCTAssertEqual(manager.selectedModelName, "other:latest")
    }

    @MainActor
    func testUnverifiedPullDoesNotReportSuccess() async throws {
        let registry = FixtureRegistry(names: [])
        let manager = ModelManager(registry: registry, userDefaults: defaults)
        await manager.refreshInstalledModels()
        let model = try XCTUnwrap(manager.recommendedModel)
        registry.installOnPull = false
        await manager.download(model: model)
        XCTAssertFalse(manager.isReady)
        XCTAssertNil(manager.downloadingModelName)
        XCTAssertTrue(manager.statusMessage?.contains("confirm") == true)
        registry.installOnPull = true
        await manager.download(model: model)
        XCTAssertEqual(manager.readiness, .ready)
        XCTAssertTrue(manager.selectedModelIsInstalled)
        XCTAssertEqual(manager.selectedModelName, model.name)
    }

    @MainActor
    func testFailedRefreshAfterPullCannotMakeModelReady() async throws {
        let registry = FixtureRegistry(names: [])
        registry.offlineAfterPull = true
        let manager = ModelManager(registry: registry, userDefaults: defaults)
        await manager.refreshInstalledModels()
        await manager.download(model: try XCTUnwrap(manager.recommendedModel))
        XCTAssertEqual(manager.readiness, .offline)
        XCTAssertFalse(manager.isReady)
        XCTAssertNil(manager.downloadProgress)
        XCTAssertFalse(manager.statusMessage?.contains("is ready") == true)
    }

    @MainActor
    func testDownloadCanBeCancelledAndCannotStartTwice() async throws {
        let registry = FixtureRegistry(names: [])
        registry.suspendPull = true
        let manager = ModelManager(registry: registry, userDefaults: defaults)
        await manager.refreshInstalledModels()
        let model = try XCTUnwrap(manager.recommendedModel)
        let download = Task { await manager.download(model: model) }
        for _ in 0..<100 where manager.downloadProgress == nil { try await Task.sleep(for: .milliseconds(5)) }
        XCTAssertEqual(manager.downloadProgress?.fraction, 0.25)
        await manager.download(model: model)
        manager.cancelDownload()
        await download.value
        XCTAssertEqual(registry.pullCount, 1)
        XCTAssertNil(manager.downloadingModelName)
        XCTAssertFalse(manager.isReady)
    }

    @MainActor
    func testFirstCatalogRefreshDoesNotOverrideRequestedInstallation() async throws {
        let registry = FixtureRegistry(names: ["gemma4:e4b"])
        let manager = ModelManager(hardwareProfile: HardwareProfile(physicalMemoryGB: 16),
                                   registry: registry, userDefaults: defaults)
        let requested = try XCTUnwrap(manager.availableModels.first { $0.name == "qwen2.5:3b" })
        await manager.download(model: requested)
        XCTAssertTrue(manager.isReady)
        XCTAssertEqual(manager.selectedModelName, requested.name)
        XCTAssertEqual(defaults.string(forKey: "selectedModelName"), requested.name)
    }

    @MainActor
    func testInvalidDownloadedModelKeepsTheWorkingModelAndCanBeRetried() async throws {
        let registry = FixtureRegistry(names: ["qwen2.5:3b"])
        let manager = ModelManager(hardwareProfile: HardwareProfile(physicalMemoryGB: 16),
                                   registry: registry, userDefaults: defaults)
        await manager.refreshInstalledModels()
        let next = try XCTUnwrap(manager.recommendedModel)
        registry.invalid = [next.name]
        await manager.download(model: next)

        XCTAssertTrue(manager.installedModelNames.contains(next.name))
        XCTAssertEqual(manager.selectedModelName, "qwen2.5:3b")
        XCTAssertEqual(defaults.string(forKey: "selectedModelName"), "qwen2.5:3b")
        XCTAssertTrue(manager.isReady)
        let active = try await manager.modelForWriting()
        XCTAssertEqual(active, "qwen2.5:3b")

        registry.invalid = []
        await manager.download(model: next)
        XCTAssertEqual(registry.pullCount, 1)
        XCTAssertEqual(manager.selectedModelName, next.name)
        XCTAssertEqual(defaults.string(forKey: "selectedModelName"), next.name)
        XCTAssertTrue(manager.isReady)
    }

    @MainActor
    func testCancelDuringFinalModelCheckIgnoresLateSuccess() async throws {
        let registry = FixtureRegistry(names: ["qwen2.5:3b"])
        let manager = ModelManager(hardwareProfile: HardwareProfile(physicalMemoryGB: 16),
                                   registry: registry, userDefaults: defaults)
        await manager.refreshInstalledModels()
        let next = try XCTUnwrap(manager.recommendedModel)
        var checked = false
        registry.onWritingCheck = { [weak manager] name in
            guard name == next.name, let manager else { return }
            checked = true
            XCTAssertEqual(manager.selectedModelName, "qwen2.5:3b")
            XCTAssertTrue(manager.isReady)
            manager.cancelDownload()
            // The registry deliberately returns success after cancellation.
        }
        await manager.download(model: next)
        XCTAssertTrue(checked)
        XCTAssertEqual(manager.selectedModelName, "qwen2.5:3b")
        XCTAssertEqual(defaults.string(forKey: "selectedModelName"), "qwen2.5:3b")
        XCTAssertTrue(manager.isReady)
        XCTAssertNil(manager.downloadingModelName)
        XCTAssertNil(manager.downloadProgress)
    }

    @MainActor
    func testFirstDownloadCannotPersistDefaultBeforeCallerCancellation() async throws {
        let registry = FixtureRegistry(names: [])
        let manager = ModelManager(registry: registry, userDefaults: defaults)
        await manager.refreshInstalledModels()
        let next = try XCTUnwrap(manager.recommendedModel)
        let download = Task { await manager.download(model: next) }
        registry.onWritingCheck = { name in
            XCTAssertEqual(name, next.name)
            XCTAssertNil(self.defaults.string(forKey: "selectedModelName"))
            download.cancel()
        }
        defer { registry.onWritingCheck = nil }
        await download.value
        XCTAssertTrue(download.isCancelled)
        XCTAssertNil(defaults.string(forKey: "selectedModelName"))
        XCTAssertFalse(manager.isReady)
        XCTAssertNil(manager.downloadingModelName)
    }

    @MainActor
    func testExplicitSelectionDuringVerificationWinsOverDownload() async throws {
        let registry = FixtureRegistry(names: ["qwen2.5:3b", "other:latest"])
        let manager = ModelManager(hardwareProfile: HardwareProfile(physicalMemoryGB: 16),
                                   registry: registry, userDefaults: defaults)
        await manager.refreshInstalledModels()
        let next = try XCTUnwrap(manager.recommendedModel)
        registry.onWritingCheck = { [weak manager] name in
            if name == next.name { manager?.selectModel(named: "other:latest") }
        }
        await manager.download(model: next)
        await manager.refreshInstalledModels()
        XCTAssertEqual(manager.selectedModelName, "other:latest")
        XCTAssertEqual(defaults.string(forKey: "selectedModelName"), "other:latest")
        XCTAssertTrue(manager.isReady)
    }

    @MainActor
    func testReviewBeforeReplacingAndHistoryIsOptIn() async {
        let (coordinator, engine, capture) = workflow()
        await coordinator.correctSelection()
        XCTAssertEqual(coordinator.session?.output, "It works.")
        XCTAssertEqual(coordinator.session?.canReplace, true)
        XCTAssertTrue(capture.pasted.isEmpty)
        XCTAssertTrue(coordinator.historyItems.isEmpty)
        XCTAssertNil(defaults.data(forKey: "correctionHistoryItems"))
        await coordinator.replaceReviewedSelection()
        await coordinator.replaceReviewedSelection()
        XCTAssertEqual(capture.pasted, ["  It works.\n"])
        coordinator.setHistoryEnabled(true)
        await coordinator.correctTypedText("It work.", mode: .correction, isExample: true)
        XCTAssertTrue(coordinator.historyItems.isEmpty)
        await coordinator.correctTypedText("It work.", mode: .correction)
        XCTAssertEqual(coordinator.historyItems.count, 1)
        coordinator.setHistoryEnabled(false)
        await coordinator.correctTypedText("Private", mode: .natural)
        XCTAssertEqual(coordinator.historyItems.count, 1)
        XCTAssertEqual(coordinator.historyItems.first?.sourceText, "It work.")
        XCTAssertEqual(engine.inputs.count, 4)
        if let item = coordinator.historyItems.first { coordinator.removeHistoryItem(id: item.id) }
        XCTAssertTrue(coordinator.historyItems.isEmpty)
    }

    @MainActor
    func testUnavailableModelStopsBeforeScreenOrClipboardCapture() async {
        let registry = FixtureRegistry(names: [])
        let (coordinator, _, capture) = workflow(registry)
        var openedSetup = false
        coordinator.onOpenSetup = { openedSetup = true }
        await coordinator.correctSelection()
        await coordinator.correctScreenRegion()
        XCTAssertTrue(openedSetup)
        XCTAssertEqual(capture.count, 0)
        XCTAssertFalse(coordinator.isProcessing)
    }

    @MainActor
    func testScreenCaptureCannotPaste() async {
        let (coordinator, _, capture) = workflow()
        await coordinator.correctScreenRegion()
        XCTAssertEqual(coordinator.session?.canReplace, false)
        await coordinator.replaceReviewedSelection()
        XCTAssertTrue(capture.pasted.isEmpty)
    }

    @MainActor
    func testTranslationRetryKeepsOriginalAndDoesNotChainLanguages() async {
        let (coordinator, engine, _) = workflow()
        await coordinator.correctTypedText("It work.", mode: .correction)
        engine.fail = true
        await coordinator.run(.translate(.french))
        XCTAssertEqual(coordinator.session?.output, "It works.")
        XCTAssertFalse(coordinator.isProcessing)
        engine.fail = false
        await coordinator.run(.translate(.french))
        XCTAssertEqual(coordinator.session?.output, "French output")
        await coordinator.run(.translate(.italian))
        XCTAssertEqual(coordinator.session?.output, "Italian output")
        XCTAssertEqual(engine.inputs, ["It work.", "It works.", "It works.", "It works."])
        coordinator.backToCorrection()
        XCTAssertEqual(coordinator.session?.output, "It works.")
        coordinator.editOriginal()
        XCTAssertEqual(coordinator.draftText, "It work.")
    }

    @MainActor
    func testDirectTranslationAvoidsAnUnwantedRewrite() async {
        let (coordinator, engine, _) = workflow()
        coordinator.showComposer()
        coordinator.draftText = "A line to translate."
        await coordinator.run(.translate(.german))
        XCTAssertEqual(coordinator.session?.output, "German output")
        XCTAssertEqual(engine.inputs, ["A line to translate."])
        coordinator.backToCorrection()
        XCTAssertEqual(coordinator.draftText, "A line to translate.")
        XCTAssertNil(coordinator.session?.output)
    }

    @MainActor
    func testCancelOrClosePreventsLateResultsAndHistoryWrites() async throws {
        let (coordinator, engine, _) = workflow()
        await coordinator.modelManager.refreshInstalledModels()
        coordinator.setHistoryEnabled(true)
        engine.delay = true
        let operation = Task { await coordinator.correctTypedText("Do not save", mode: .correction) }
        for _ in 0..<100 where !coordinator.isProcessing { try await Task.sleep(for: .milliseconds(5)) }
        coordinator.cancel()
        XCTAssertEqual(coordinator.draftText, "Do not save")
        coordinator.close()
        await operation.value
        XCTAssertNil(coordinator.session)
        XCTAssertTrue(coordinator.historyItems.isEmpty)
        XCTAssertFalse(coordinator.isProcessing)
    }

    @MainActor
    func testFailedDraftSurvivesAnIncomingShortcutAndCanRetry() async {
        let (coordinator, engine, capture) = workflow()
        coordinator.showComposer()
        coordinator.draftText = "It work."
        engine.fail = true
        await coordinator.run(.translate(.french))
        XCTAssertTrue(coordinator.hasUnsavedDraft)
        await coordinator.correctScreenRegion()
        await coordinator.correctTypedText("Incoming", mode: .natural)
        XCTAssertEqual(capture.count, 0)
        XCTAssertEqual(coordinator.draftText, "It work.")
        engine.fail = false
        await coordinator.run(.rewrite(.correction))
        XCTAssertFalse(coordinator.hasUnsavedDraft)
        XCTAssertEqual(coordinator.session?.output, "It works.")
    }

    func testOnlyReadsOwnTemporaryServiceFile() throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false)
        defer { try? FileManager.default.removeItem(at: directory) }
        let name = "qelvora-service-\(UUID().uuidString).txt"
        let file = directory.appendingPathComponent(name)
        let other = directory.appendingPathComponent("other.txt")
        try "Hello".write(to: file, atomically: true, encoding: .utf8)
        try "Other".write(to: other, atomically: true, encoding: .utf8)
        func handoff(_ file: URL) -> URL {
            var parts = URLComponents(string: "qelvora://correct-file")!
            parts.queryItems = [URLQueryItem(name: "path", value: file.path)]
            return parts.url!
        }
        XCTAssertNil(ServiceHandoff.consume(handoff(other), directory: directory))
        XCTAssertTrue(FileManager.default.fileExists(atPath: other.path))
        XCTAssertNil(ServiceHandoff.consume(handoff(file), directory: directory.deletingLastPathComponent()))
        XCTAssertEqual(ServiceHandoff.consume(handoff(file), directory: directory), "Hello")
        XCTAssertNil(ServiceHandoff.consume(handoff(file), directory: directory))
        try FileManager.default.createSymbolicLink(at: file, withDestinationURL: other)
        XCTAssertNil(ServiceHandoff.consume(handoff(file), directory: directory))
        XCTAssertTrue(FileManager.default.fileExists(atPath: other.path))
    }

    @MainActor
    private func workflow(_ registry: FixtureRegistry = FixtureRegistry()) -> (CorrectionCoordinator, FixtureEngine, FixtureCapture) {
        let engine = FixtureEngine()
        let capture = FixtureCapture()
        let coordinator = CorrectionCoordinator(
            textCapture: capture, correctionEngine: engine,
            modelManager: ModelManager(registry: registry, userDefaults: defaults),
            historyStore: CorrectionHistoryStore(userDefaults: defaults), presentsWindows: false
        )
        return (coordinator, engine, capture)
    }
}

final class FixtureRegistry: ModelRegistry {
    var names: [String]
    var offline = false
    var offlineAfterPull = false
    var installOnPull = true
    var suspendPull = false
    var pullCount = 0
    var invalid: Set<String> = []
    var onWritingCheck: (@MainActor (String) -> Void)?

    init(names: [String] = ["qwen2.5:3b"]) { self.names = names }
    func installedModels() async throws -> [String] {
        if offline { throw CorrectionEngineError.ollamaUnavailable }
        return names
    }
    func checkWritingModel(named name: String) async throws {
        await onWritingCheck?(name)
        if invalid.contains(name) { throw CorrectionEngineError.notWritingModel }
    }
    func pull(model: LocalModel, progress: @escaping @MainActor (ModelDownloadProgress) -> Void) async throws {
        pullCount += 1
        await progress(ModelDownloadProgress(OllamaPullResponse(status: "pulling", error: nil, total: 100, completed: 25)))
        if suspendPull { try await Task.sleep(for: .seconds(2)) }
        if installOnPull { names.append(model.name) }
        if offlineAfterPull { offline = true }
    }
}

private final class FixtureEngine: CorrectionEngine {
    var inputs: [String] = []
    var fail = false
    var delay = false

    func correct(text: String, model: String, mode: CorrectionMode) async throws -> String {
        inputs.append(text)
        if delay { try? await Task.sleep(for: .seconds(1)) }
        return "It works."
    }
    func translate(text: String, model: String, targetLanguage: TranslationLanguage) async throws -> String {
        inputs.append(text)
        if fail { throw CorrectionEngineError.ollamaUnavailable }
        return targetLanguage.promptName + " output"
    }
}

@MainActor
private final class FixtureCapture: TextCaptureServiceProtocol {
    var count = 0
    var pasted: [String] = []
    func captureSelectedText() async throws -> CapturedText {
        count += 1
        return CapturedText(text: "  It work.\n", sourceProcessIdentifier: 123)
    }
    func captureTextFromScreenRegion() async throws -> CapturedText {
        count += 1
        return CapturedText(text: "It work.", source: .screenRegion)
    }
    func replaceSelection(with text: String) async throws { pasted.append(text) }
    func forgetSelection() {}
}
