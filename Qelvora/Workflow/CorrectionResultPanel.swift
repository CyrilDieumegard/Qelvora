import AppKit
import SwiftUI

/// Keep one keyboard-accessible window throughout editing, inference and review.
@MainActor
enum CorrectionResultPanel {
    private static var panel: WritingPanel?

    static func show(coordinator: CorrectionCoordinator) {
        if let panel {
            if panel.isMiniaturized { panel.deminiaturize(nil) }
            NSApp.activate(ignoringOtherApps: true)
            panel.makeKeyAndOrderFront(nil)
            return
        }

        let frame = (NSScreen.screens.first { $0.frame.contains(NSEvent.mouseLocation) } ?? NSScreen.main)?.visibleFrame
            ?? NSRect(x: 0, y: 0, width: 800, height: 600)
        let size = NSSize(width: min(frame.width - 28, 680), height: min(frame.height - 72, 466))
        let rect = NSRect(x: frame.midX - size.width / 2, y: frame.midY - size.height / 2, width: size.width, height: size.height)
        let window = WritingPanel(
            contentRect: rect, styleMask: [.titled, .closable, .resizable, .utilityWindow],
            backing: .buffered, defer: false
        )
        window.title = QelvoraRuntime.name
        window.isReleasedWhenClosed = false
        window.hidesOnDeactivate = false
        // Let the settings window come to the front to recover from a
        // missing model without hiding or discarding the current draft.
        window.level = .normal
        window.collectionBehavior = [.moveToActiveSpace, .fullScreenAuxiliary]
        window.tabbingMode = .disallowed
        window.contentViewController = NSHostingController(rootView:
            WritingSessionView(coordinator: coordinator, models: coordinator.modelManager)
        )
        window.setContentSize(size)
        window.contentMinSize = NSSize(width: 568, height: 385)
        window.shouldClose = { [weak coordinator] in
            coordinator?.hasUnsavedDraft != true || confirmDiscard(quitting: false)
        }
        window.onClose = { [weak coordinator] in coordinator?.close() }
        panel = window
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    static func confirmDiscard(quitting: Bool) -> Bool {
        let alert = NSAlert()
        alert.messageText = quitting ? "Quit \(QelvoraRuntime.name) and discard this draft?" : "Discard this draft?"
        alert.informativeText = "Your unsaved text will be lost."
        alert.addButton(withTitle: "Keep writing")
        alert.addButton(withTitle: quitting ? "Discard and quit" : "Discard").hasDestructiveAction = true
        NSApp.activate(ignoringOtherApps: true)
        return alert.runModal() == .alertSecondButtonReturn
    }

    static func showServiceNotice(_ message: String) {
        let alert = NSAlert()
        alert.messageText = "Selection not processed"
        alert.informativeText = message
        alert.addButton(withTitle: "OK")
        NSApp.activate(ignoringOtherApps: true)
        if let panel, panel.isVisible, panel.attachedSheet == nil {
            panel.makeKeyAndOrderFront(nil)
            alert.beginSheetModal(for: panel)
        } else {
            alert.runModal()
        }
    }

    static func requestClose() {
        panel?.performClose(nil)
    }

    static func hide() {
        panel?.onClose = nil
        panel?.orderOut(nil)
        panel = nil
    }
}

final class WritingPanel: NSPanel {
    var onClose: (() -> Void)?
    var shouldClose: (() -> Bool)?

    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { true }

    override func close() {
        guard shouldClose?() != false else { return }
        onClose?()
        super.close()
    }

    // A menu bar utility has no main Edit menu to route these shortcuts.
    override func performKeyEquivalent(with event: NSEvent) -> Bool {
        if event.modifierFlags.intersection(.deviceIndependentFlagsMask) == .command,
           let key = event.charactersIgnoringModifiers?.lowercased() {
            if key == "w" { performClose(nil); return true }
            if let editor = firstResponder as? NSTextView {
                switch key {
                case "a": editor.selectAll(nil)
                case "c": editor.copy(nil)
                case "x" where editor.isEditable: editor.cut(nil)
                case "v" where editor.isEditable: editor.pasteAsPlainText(nil)
                case "z": editor.undoManager?.undo()
                default: return super.performKeyEquivalent(with: event)
                }
                return true
            }
        }
        return super.performKeyEquivalent(with: event)
    }
}
