import AppKit
import Combine
import Foundation

struct WritingSession {
    enum Action: Equatable {
        case rewrite(CorrectionMode)
        case translate(TranslationLanguage)
        case translateOriginal(TranslationLanguage)
    }

    struct Translation {
        let text: String
        let language: TranslationLanguage
        let usesOriginal: Bool
        var warning: String? = nil
    }

    let original: String
    let sourceApplication: CorrectionSourceApplication?
    let isExample: Bool
    let isScreenText: Bool
    var canReplace: Bool
    var corrected: String?
    var translation: Translation?
    var analysis: CorrectionAnalysis?
    var model: String?
    var correctionModel: String?
    var mode: CorrectionMode?
    var note: String?
    var rewriteWarning: String?
    var reviewWarning: String? { translation == nil ? rewriteWarning : translation?.warning }

    var output: String? { translation?.text ?? corrected }

    // Keep the review source consistent with the last successful translation.
    var translationInput: String { translation?.usesOriginal == true ? original : (corrected ?? original) }

    init(
        original: String, sourceApplication: CorrectionSourceApplication? = .qelvoraEditor,
        isExample: Bool = false, isScreenText: Bool = false, canReplace: Bool = false
    ) {
        self.original = original
        self.sourceApplication = sourceApplication
        self.isExample = isExample
        self.isScreenText = isScreenText
        self.canReplace = canReplace
    }
}

@MainActor
final class CorrectionCoordinator: ObservableObject {
    @Published private(set) var status: CorrectionStatus = .idle
    @Published private(set) var isProcessing = false
    @Published var selectedMode: CorrectionMode = .correction
    @Published private(set) var historyItems: [CorrectionHistoryItem]
    @Published private(set) var keepsHistory: Bool
    @Published private(set) var session: WritingSession?
    @Published private(set) var action: WritingSession.Action?
    @Published var draftText = ""
    @Published private var missingPermission: TextCaptureError?
    var needsCapturePermission: Bool { missingPermission != nil }

    let modelManager: ModelManager
    var onOpenSetup: (() -> Void)?
    var onOpenCaptureSettings: (() -> Void)?
    var onServiceNotice: ((String) -> Void)?
    var onFirstResult: (() -> Void)?

    private let textCapture: TextCaptureServiceProtocol
    private let correctionEngine: CorrectionEngine
    private let historyStore: CorrectionHistoryStore
    private let presentsWindows: Bool
    private var historyObserver: AnyCancellable?
    private var operation: Task<Void, Never>?
    private var operationID: UUID?

    init(
        textCapture: TextCaptureServiceProtocol,
        correctionEngine: CorrectionEngine,
        modelManager: ModelManager,
        historyStore: CorrectionHistoryStore = CorrectionHistoryStore(),
        presentsWindows: Bool = !QelvoraRuntime.isTestHost
    ) {
        self.textCapture = textCapture
        self.correctionEngine = correctionEngine
        self.modelManager = modelManager
        self.historyStore = historyStore
        self.presentsWindows = presentsWindows
        self.historyItems = historyStore.load()
        self.keepsHistory = historyStore.isEnabled
        historyObserver = NotificationCenter.default.publisher(for: CorrectionHistoryStore.didChangeNotification)
            .receive(on: RunLoop.main)
            .sink { [weak self] _ in self?.refreshHistory() }
    }

    var historyNeedsRecovery: Bool { historyStore.requiresRecovery }

    func setHistoryEnabled(_ enabled: Bool) {
        historyStore.isEnabled = enabled
        refreshHistory()
    }

    func removeHistoryItem(id: UUID) {
        historyStore.remove(id: id)
        refreshHistory()
    }

    func clearHistory() {
        historyStore.clear()
        refreshHistory()
    }

    private func refreshHistory() {
        keepsHistory = historyStore.isEnabled
        historyItems = historyStore.load()
    }

    func permissionsRefreshed(accessibility: Bool, screen: Bool) {
        guard (missingPermission == .accessibilityPermissionMissing && accessibility)
            || (missingPermission == .screenCapturePermissionMissing && screen) else { return }
        missingPermission = nil
        if case .failed = status { status = .idle }
    }

    func correctSelection() async { await capture(screen: false, then: .rewrite(.correction)) }
    func correctScreenRegion() async { await capture(screen: true, then: .rewrite(.correction)) }

    func translateSelection(to language: TranslationLanguage) async {
        await capture(screen: false, then: .translateOriginal(language))
    }

    func translateScreenRegion(to language: TranslationLanguage) async {
        await capture(screen: true, then: .translateOriginal(language))
    }

    private func capture(screen: Bool, then requestedAction: WritingSession.Action) async {
        guard !isProcessing, !hasUnsavedDraft else { present(); return }
        await perform(.capturing) { [self] in
            // Check readiness before requesting access to the screen or selection.
            _ = try await modelManager.modelForWriting()
            try Task.checkCancellation()
            if presentsWindows {
                CorrectionResultPanel.hide()
                try await Task.sleep(for: .milliseconds(120))
            }
            // The capture service can invalidate the previous target even on Escape.
            session?.canReplace = false
            textCapture.forgetSelection()
            let captured = try await (screen ? textCapture.captureTextFromScreenRegion() : textCapture.captureSelectedText())
            try Task.checkCancellation()
            session = WritingSession(
                original: captured.text,
                sourceApplication: captured.sourceApplication,
                isScreenText: captured.source == .screenRegion,
                canReplace: captured.canReplaceSelection
            )
            draftText = captured.text
            try await process(requestedAction)
        }
    }

    var hasUnsavedDraft: Bool {
        guard let session, session.output == nil,
              !draftText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return false }
        // As soon as a sample or a captured passage is edited it is the user's draft.
        return draftText != session.original || (!session.isExample && session.sourceApplication == .qelvoraEditor)
    }

    func showComposer(initialText: String = "", message: String? = nil, isExample: Bool = false) {
        if isProcessing || hasUnsavedDraft { present(); return }
        textCapture.forgetSelection()
        session = WritingSession(original: initialText, isExample: isExample)
        draftText = initialText
        missingPermission = nil
        status = message.map(CorrectionStatus.failed) ?? .idle
        present()
    }

    func editOriginal() {
        guard !isProcessing, let session else { return }
        showComposer(initialText: session.original, isExample: session.isExample)
    }

    // Both macOS Services entry points must acknowledge a refused request.
    // Do not keep a second, potentially sensitive selection for later processing.
    func receiveServiceText(_ text: String?, sourceApplication: CorrectionSourceApplication? = nil) async {
        guard let text, !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            onServiceNotice?("Qelvora couldn’t read the selection. Select the text again and retry the Service.")
            return
        }
        guard !isProcessing else {
            onServiceNotice?("Another task is running. Finish or stop it, then select the text again and retry the Service.")
            return
        }
        guard !hasUnsavedDraft else {
            onServiceNotice?("Your draft is still open. Finish or close it, then select the text again and retry the Service.")
            return
        }
        await correctTypedText(text, mode: .correction, sourceApplication: sourceApplication)
    }

    func correctTypedText(
        _ text: String, mode: CorrectionMode, sourceApplication: CorrectionSourceApplication? = .qelvoraEditor,
        isExample: Bool = false
    ) async {
        guard !Task.isCancelled else { return }
        guard !isProcessing, !hasUnsavedDraft else { present(); return }
        textCapture.forgetSelection()
        draftText = text
        session = WritingSession(original: text, sourceApplication: sourceApplication, isExample: isExample)
        await run(.rewrite(mode))
    }

    func run(_ requestedAction: WritingSession.Action) async {
        guard session != nil else { return }
        await perform(.correcting) { [self] in try await process(requestedAction) }
    }

    private func process(_ requestedAction: WritingSession.Action) async throws {
        try Task.checkCancellation()
        guard var current = session else { return }
        if current.output == nil && current.original != draftText {
            current = WritingSession(original: draftText)
            textCapture.forgetSelection()
        }

        guard !current.original.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            throw CorrectionEngineError.emptyInput
        }
        current.note = nil
        session = current
        action = requestedAction
        status = .correcting
        present()

        let model = try await modelManager.modelForWriting()
        try Task.checkCancellation()
        switch requestedAction {
        case .rewrite(let mode):
            let saveCorrection = historyStore.isEnabled
            let result = try await correctionEngine.correct(text: current.original, model: model, mode: mode)
            try Task.checkCancellation()
            let analysis = CorrectionAnalysis(sourceText: current.original, correctedText: result)
            current.correctionModel = model
            current.corrected = result
            current.rewriteWarning = WritingChecks.warning(original: current.original, output: result)
            current.mode = mode
            current.translation = nil
            current.analysis = analysis
            if !current.isExample && saveCorrection && historyStore.isEnabled {
                historyStore.add(CorrectionHistoryItem(
                    mode: mode, sourceText: current.original, correctedText: result,
                    analysis: analysis, sourceApplication: current.sourceApplication
                ))
                refreshHistory()
            }
        case .translate(let language), .translateOriginal(let language):
            // Pick the source afresh on every request, never a previous translation.
            let useOriginal = requestedAction == .translateOriginal(language) || current.corrected == nil
            let input = useOriginal ? current.original : (current.corrected ?? current.original)
            let translated = try await correctionEngine.translate(text: input, model: model, targetLanguage: language)
            try Task.checkCancellation()
            current.translation = .init(
                text: translated, language: language, usesOriginal: useOriginal,
                warning: WritingChecks.warning(original: current.original, output: translated)
            )
        }
        current.model = model
        session = current
        status = .completed
        onFirstResult?()
    }

    // One task owns the entire operation, including preflight and capture.
    // A late completion must never reset a newer operation or reopen a closed panel.
    private func perform(_ initialStatus: CorrectionStatus, work: @escaping @MainActor () async throws -> Void) async {
        guard !isProcessing, !Task.isCancelled else { return }
        let id = UUID()
        operationID = id
        isProcessing = true
        missingPermission = nil
        status = initialStatus
        let task = Task { @MainActor in
            defer {
                if operationID == id { finishOperation() }
            }
            do {
                try Task.checkCancellation()
                try await work()
            } catch {
                guard operationID == id else { return }
                if Task.isCancelled || error is CancellationError || (error as? TextCaptureError) == .regionSelectionCancelled {
                    restoreAfterCancellation()
                } else {
                    await reportFailure(error)
                }
            }
        }
        operation = task
        await withTaskCancellationHandler {
            await task.value
        } onCancel: {
            task.cancel()
            // A platform capture callback can arrive well after its caller cancels.
            Task { @MainActor [weak self] in
                guard let self, self.operationID == id else { return }
                self.cancel()
            }
        }
    }

    private func reportFailure(_ error: Error) async {
        let wasCapturing = status == .capturing
        var message = error.localizedDescription
        switch error as? TextCaptureError {
        case .noSelection, .copyTimedOut:
            message = "No readable selection. Select text again or use Select screen area."
        case .accessibilityPermissionMissing:
            missingPermission = .accessibilityPermissionMissing
            message = "Allow Accessibility to read selected text. You can also type or paste in Write."
        case .screenCapturePermissionMissing:
            missingPermission = .screenCapturePermissionMissing
            message = "Allow Screen Recording to read a screen area. You can also type or paste in Write."
        default:
            break
        }
        status = .failed(message)
        if wasCapturing {
            if error is CorrectionEngineError {
                onOpenSetup?()
                return
            }
            if session == nil { session = WritingSession(original: "") }
            present()
        } else if let error = error as? CorrectionEngineError {
            switch error {
            case .ollamaUnavailable, .ollamaModelMissing, .unverifiedModel, .remoteModel, .notWritingModel:
                await modelManager.refreshInstalledModels()
            default: break
            }
        }
    }

    func backToCorrection() {
        guard !isProcessing, session?.translation != nil else { return }
        let model = session?.correctionModel
        session?.translation = nil
        session?.model = model
        session?.note = nil
        status = .idle
    }

    func replaceReviewedSelection() async {
        guard let current = session, current.canReplace, let output = current.output else { return }
        await perform(.pasting) { [self] in
            session?.canReplace = false
            let text = Self.preserveBoundaryWhitespace(from: current.original, in: output)
            try await textCapture.replaceSelection(with: text)
            try Task.checkCancellation()
            status = .completed
            session?.note = "Selection replaced"
        }
    }

    nonisolated static func preserveBoundaryWhitespace(from original: String, in replacement: String) -> String {
        let start = original.prefix(while: \.isWhitespace)
        let end = original.reversed().prefix(while: \.isWhitespace).reversed()
        return String(start) + replacement.trimmingCharacters(in: .whitespacesAndNewlines) + String(end)
    }

    func cancel() {
        guard let operation else { return }
        operation.cancel()
        restoreAfterCancellation()
        finishOperation()
    }

    private func restoreAfterCancellation() {
        let wasCapturing = status == .capturing
        status = .idle
        if wasCapturing { present() }
    }

    private func finishOperation() {
        if session?.canReplace != true { textCapture.forgetSelection() }
        operation = nil
        operationID = nil
        isProcessing = false
        action = nil
    }

    func close() {
        operation?.cancel()
        if presentsWindows { CorrectionResultPanel.hide() }
        session = nil
        draftText = ""
        missingPermission = nil
        finishOperation()
        status = .idle
    }

    private func present() {
        guard presentsWindows, session != nil else { return }
        CorrectionResultPanel.show(coordinator: self)
    }
}
