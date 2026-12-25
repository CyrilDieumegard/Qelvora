import AppKit

struct CapturedText: Equatable {
    enum Source: Equatable {
        case selectedText
        case copiedSelection
        case screenRegion
    }

    let text: String
    let sourceProcessIdentifier: pid_t?
    let source: Source
    let sourceApplication: CorrectionSourceApplication?

    init(
        text: String,
        sourceProcessIdentifier: pid_t? = nil,
        source: Source = .selectedText,
        sourceApplication: CorrectionSourceApplication? = nil
    ) {
        self.text = text
        self.sourceProcessIdentifier = sourceProcessIdentifier
        self.source = source
        self.sourceApplication = sourceApplication
    }

    var canReplaceSelection: Bool {
        source == .selectedText && sourceProcessIdentifier != nil
    }
}

enum TextCaptureError: LocalizedError, Equatable {
    case accessibilityPermissionMissing
    case noSelection
    case selectionNotDetected(String)
    case copyTimedOut
    case pasteFailed
    case screenCapturePermissionMissing
    case regionSelectionCancelled
    case noTextInRegion

    var errorDescription: String? {
        switch self {
        case .accessibilityPermissionMissing:
            return "Enable Accessibility to read the selection. You can always paste a draft into Write."
        case .noSelection:
            return "No text selected."
        case .selectionNotDetected(let message):
            return message
        case .copyTimedOut:
            return "Unable to read the selection."
        case .pasteFailed:
            return "The selection changed or can’t be edited. Use Copy to paste the result yourself."
        case .screenCapturePermissionMissing:
            return "Qelvora needs Screen Recording permission to read a screen area in apps like Discord."
        case .regionSelectionCancelled:
            return "Screen area selection canceled."
        case .noTextInRegion:
            return "No readable text found in that screen area."
        }
    }
}

@MainActor
protocol TextCaptureServiceProtocol {
    func captureSelectedText() async throws -> CapturedText
    func captureTextFromScreenRegion() async throws -> CapturedText
    func replaceSelection(with text: String) async throws
    func forgetSelection()
}

@MainActor
final class TextCaptureService: TextCaptureServiceProtocol {
    private var replacementTarget: (selection: SelectedTextReader.Selection, process: pid_t)?
    private let keyboardSimulator: KeyboardSimulator
    private var selectedTextReader: SelectedTextReader
    private let screenTextReader: ScreenTextReader
    private let screenRegionSelector: ScreenRegionSelector
    private let pasteboard: NSPasteboard
    private let targetApplicationProvider: @MainActor () -> NSRunningApplication?
    private let hotkeyReleaseDelayNanoseconds: UInt64 = 90_000_000
    private var lastExternalTargetProcessIdentifier: pid_t?

    init(
        keyboardSimulator: KeyboardSimulator = KeyboardSimulator(),
        selectedTextReader: SelectedTextReader = SelectedTextReader(),
        screenTextReader: ScreenTextReader = ScreenTextReader(),
        screenRegionSelector: ScreenRegionSelector? = nil,
        pasteboard: NSPasteboard = .general,
        targetApplicationProvider: @escaping @MainActor () -> NSRunningApplication? = {
            NSWorkspace.shared.frontmostApplication
        }
    ) {
        self.keyboardSimulator = keyboardSimulator
        self.selectedTextReader = selectedTextReader
        self.screenTextReader = screenTextReader
        self.screenRegionSelector = screenRegionSelector ?? ScreenRegionSelector()
        self.pasteboard = pasteboard
        self.targetApplicationProvider = targetApplicationProvider
    }

    func captureSelectedText() async throws -> CapturedText {
        let targetApplication = targetApplicationForCapture()
        guard let process = targetApplication?.processIdentifier,
              process != NSRunningApplication.current.processIdentifier else { throw TextCaptureError.noSelection }
        guard AccessibilityPermission.canControlComputer else { throw TextCaptureError.accessibilityPermissionMissing }
        try await Task.sleep(nanoseconds: hotkeyReleaseDelayNanoseconds)

        if let selection = selectedTextReader.selection(in: process) {
            try Task.checkCancellation()
            replacementTarget = selection.isEditable ? (selection, process) : nil
            return CapturedText(
                text: selection.text,
                sourceProcessIdentifier: process,
                source: selection.isEditable ? .selectedText : .copiedSelection,
                sourceApplication: correctionSourceApplication(for: targetApplication)
            )
        }

        guard UserDefaults.standard.bool(forKey: KeyboardSimulator.copyPreference),
              selectedTextReader.allowsMenuCopy(in: process) else { throw TextCaptureError.noSelection }
        let text = try await PasteboardSnapshot.temporaryCopy(
            from: pasteboard,
            stillInTarget: { NSWorkspace.shared.frontmostApplication?.processIdentifier == process },
            copy: { self.keyboardSimulator.copyViaMenu(processIdentifier: process) }
        )
        try Task.checkCancellation()
        replacementTarget = nil
        return CapturedText(
            text: text,
            sourceProcessIdentifier: process,
            source: .copiedSelection,
            sourceApplication: correctionSourceApplication(for: targetApplication)
        )
    }

    func captureTextFromScreenRegion() async throws -> CapturedText {
        try await captureTextFromScreenRegion(targetApplication: targetApplicationForCapture())
    }

    private func captureTextFromScreenRegion(
        targetApplication: NSRunningApplication?
    ) async throws -> CapturedText {
        guard ScreenCapturePermission.canCaptureScreen else {
            throw TextCaptureError.screenCapturePermissionMissing
        }

        guard let selection = await screenRegionSelector.selectRegion() else {
            throw TextCaptureError.regionSelectionCancelled
        }

        try await Task.sleep(for: .milliseconds(120))

        let recognizedText: String?
        do {
            recognizedText = try await screenTextReader.text(in: selection)
        } catch ScreenTextReaderError.screenCapturePermissionMissing {
            throw TextCaptureError.screenCapturePermissionMissing
        }

        try Task.checkCancellation()
        guard let recognizedText,
              let text = nonEmptyText(recognizedText) else {
            throw TextCaptureError.noTextInRegion
        }

        // Keep the previous review actionable if the user pressed Escape.
        replacementTarget = nil
        return CapturedText(
            text: text,
            sourceProcessIdentifier: targetApplication?.processIdentifier,
            source: .screenRegion,
            sourceApplication: correctionSourceApplication(for: targetApplication)
        )
    }

    func replaceSelection(with text: String) async throws {
        guard let target = replacementTarget,
              let app = application(with: target.process), !app.isTerminated else { throw TextCaptureError.pasteFailed }
        replacementTarget = nil
        try Task.checkCancellation()
        guard selectedTextReader.replace(target.selection, in: target.process, with: text) else {
            throw TextCaptureError.pasteFailed
        }
    }

    func forgetSelection() {
        replacementTarget = nil
    }

    private func application(with processIdentifier: pid_t?) -> NSRunningApplication? {
        guard let processIdentifier else {
            return nil
        }

        return NSRunningApplication(processIdentifier: processIdentifier)
    }

    private func targetApplicationForCapture() -> NSRunningApplication? {
        let currentApplicationIdentifier = NSRunningApplication.current.processIdentifier
        let frontmostApplication = targetApplicationProvider()

        if let frontmostApplication,
           frontmostApplication.processIdentifier != currentApplicationIdentifier {
            lastExternalTargetProcessIdentifier = frontmostApplication.processIdentifier
            return frontmostApplication
        }

        if let lastExternalTargetProcessIdentifier,
           let previousApplication = application(with: lastExternalTargetProcessIdentifier),
           !previousApplication.isTerminated {
            return previousApplication
        }

        return frontmostApplication
    }

    private func nonEmptyText(_ text: String?) -> String? {
        guard let text else {
            return nil
        }

        let trimmedText = text.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmedText.isEmpty ? nil : text
    }

    private func correctionSourceApplication(
        for application: NSRunningApplication?
    ) -> CorrectionSourceApplication? {
        guard let application,
              let name = application.localizedName ?? application.bundleIdentifier else {
            return nil
        }

        return CorrectionSourceApplication(
            name: name,
            bundleIdentifier: application.bundleIdentifier
        )
    }
}
