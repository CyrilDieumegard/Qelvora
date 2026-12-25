import AppKit
import Foundation

@MainActor
@objc final class QelvoraServiceProvider: NSObject {
    private let correctionEngine: CorrectionEngine
    private let userDefaults: UserDefaults
    private let historyStore: CorrectionHistoryStore
    private let onReview: @MainActor (String, CorrectionSourceApplication?) -> Void
    private let replacementTimeout: TimeInterval
    private var replacementInProgress = false

    init(
        correctionEngine: CorrectionEngine = OllamaEngine(),
        userDefaults: UserDefaults = .standard,
        replacementTimeout: TimeInterval = 115,
        onReview: @escaping @MainActor (String, CorrectionSourceApplication?) -> Void
    ) {
        self.replacementTimeout = replacementTimeout
        self.onReview = onReview
        self.correctionEngine = correctionEngine
        self.userDefaults = userDefaults
        self.historyStore = CorrectionHistoryStore(userDefaults: userDefaults)
    }

    @objc(showCorrectionPanel:userData:error:)
    func showCorrectionPanel(
        _ pasteboard: NSPasteboard,
        userData: String?,
        error: AutoreleasingUnsafeMutablePointer<NSString?>
    ) {
        guard let selectedText = selectedText(from: pasteboard) else {
            error.pointee = "No text selected." as NSString
            return
        }

        let source = sourceApplicationSnapshot()
        onReview(selectedText, source)
    }

    @objc(correctSelection:userData:error:)
    func correctSelection(
        _ pasteboard: NSPasteboard,
        userData: String?,
        error: AutoreleasingUnsafeMutablePointer<NSString?>
    ) {
        guard let selectedText = selectedText(from: pasteboard) else {
            error.pointee = "No text selected." as NSString
            return
        }

        guard !replacementInProgress else {
            error.pointee = "A replacement is already in progress." as NSString
            return
        }
        replacementInProgress = true
        defer { replacementInProgress = false }
        let generation = pasteboard.changeCount
        let sourceApplication = sourceApplicationSnapshot()
        let optedIn = historyStore.isEnabled
        do {
            let result = try correctSynchronously(text: selectedText)
            guard !result.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                  generation == pasteboard.changeCount else { throw TextCaptureError.pasteFailed }
            guard WritingChecks.warning(original: selectedText, output: result) == nil else {
                throw ServiceError.needsReview
            }
            let correctedText = CorrectionCoordinator.preserveBoundaryWhitespace(from: selectedText, in: result)
            pasteboard.clearContents()
            guard pasteboard.setString(correctedText, forType: .string) else {
                throw TextCaptureError.pasteFailed
            }
            guard optedIn else { return }
            rememberCorrection(
                sourceText: selectedText,
                correctedText: correctedText,
                sourceApplication: sourceApplication
            )
        } catch let correctionError {
            error.pointee = correctionError.localizedDescription as NSString
        }
    }

    private func selectedText(from pasteboard: NSPasteboard) -> String? {
        let stringTypes: [NSPasteboard.PasteboardType] = [
            .string,
            NSPasteboard.PasteboardType("NSStringPboardType"),
            NSPasteboard.PasteboardType("public.utf8-plain-text"),
            NSPasteboard.PasteboardType("public.plain-text"),
            NSPasteboard.PasteboardType("public.text")
        ]

        for type in stringTypes {
            guard let text = pasteboard.string(forType: type),
                  !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                continue
            }

            return text
        }

        return nil
    }

    private func rememberCorrection(
        sourceText: String,
        correctedText: String,
        sourceApplication: CorrectionSourceApplication?
    ) {
        guard historyStore.isEnabled else { return }
        let trimmedSourceText = sourceText.trimmingCharacters(in: .whitespacesAndNewlines)
        let trimmedCorrectedText = correctedText.trimmingCharacters(in: .whitespacesAndNewlines)
        let analysis = CorrectionAnalysis(
            sourceText: trimmedSourceText,
            correctedText: trimmedCorrectedText
        )
        let item = CorrectionHistoryItem(
            mode: .correction,
            sourceText: trimmedSourceText,
            correctedText: trimmedCorrectedText,
            analysis: analysis,
            sourceApplication: sourceApplication
        )

        historyStore.add(item)
    }

    private func sourceApplicationSnapshot() -> CorrectionSourceApplication? {
        guard let application = NSWorkspace.shared.frontmostApplication,
              application.processIdentifier != NSRunningApplication.current.processIdentifier,
              let name = application.localizedName ?? application.bundleIdentifier else {
            return nil
        }

        return CorrectionSourceApplication(
            name: name,
            bundleIdentifier: application.bundleIdentifier
        )
    }

    private func correctSynchronously(text: String) throws -> String {
        guard let modelName = userDefaults.string(forKey: "selectedModelName"),
              ModelManager.isValidOllamaModelName(modelName),
              LocalModelCheck.isLocalName(modelName) else {
            throw ServiceError.chooseModel
        }

        // Only the explicit Replace service has a synchronous return contract.
        // Keep AppKit responsive to review, cancel and window events while waiting.
        let completion = ServiceResult()
        let work = Task.detached { [correctionEngine] in
            do {
                let result = try await correctionEngine.correct(text: text, model: modelName, mode: .correction)
                completion.finish(.success(result))
            } catch {
                completion.finish(.failure(error))
            }
        }
        let deadline = ContinuousClock.now + .seconds(replacementTimeout)
        while ContinuousClock.now < deadline {
            if let result = completion.result { return try result.get() }
            RunLoop.current.run(mode: .default, before: Date(timeIntervalSinceNow: 0.02))
        }
        work.cancel()
        throw ServiceError.timeout
    }
}

private final class ServiceResult: @unchecked Sendable {
    private let lock = NSLock()
    private var value: Result<String, Error>?

    var result: Result<String, Error>? { lock.withLock { value } }

    func finish(_ result: Result<String, Error>) {
        lock.withLock { value = result }
    }
}

private enum ServiceError: LocalizedError {
    case timeout
    case chooseModel
    case needsReview

    var errorDescription: String? {
        switch self {
        case .timeout:
            return "The correction timed out. Try a shorter selection in Qelvora."
        case .needsReview:
            return "Numbers or links changed. Use Correct with Qelvora to review the result first."
        case .chooseModel:
            return "Open Qelvora and choose a local writing model before replacing text."
        }
    }
}
