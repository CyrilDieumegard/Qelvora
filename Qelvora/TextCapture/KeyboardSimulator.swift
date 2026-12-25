import AppKit
import ApplicationServices

/// Uses a single enabled Copy menu item in the active app. Never posts a
/// keystroke, opens a menu, selects all, or sends an event to a guessed target.
struct KeyboardSimulator {
    static let copyPreference = "allowTemporaryCopy"

    @MainActor
    func copyViaMenu(processIdentifier pid: pid_t) -> Bool {
        guard pid != NSRunningApplication.current.processIdentifier else { return false }
        let app = AXUIElementCreateApplication(pid)
        AXUIElementSetMessagingTimeout(app, 0.5)
        guard let bar = attribute(kAXMenuBarAttribute, app),
              CFGetTypeID(bar) == AXUIElementGetTypeID() else { return false }

        for section in children(of: bar as! AXUIElement, limit: 24) {
            for menu in children(of: section, limit: 1) {
                for item in children(of: menu, limit: 80) {
                    guard let key = attribute(kAXMenuItemCmdCharAttribute, item) as? String,
                          key.uppercased() == "C",
                          attribute(kAXMenuItemCmdModifiersAttribute, item) as? Int == 0,
                          attribute(kAXEnabledAttribute, item) as? Bool == true,
                          let title = attribute(kAXTitleAttribute, item) as? String,
                          Self.isCopyCommand(title) else { continue }
                    guard NSWorkspace.shared.frontmostApplication?.processIdentifier == pid else { return false }
                    return AXUIElementPerformAction(item, kAXPressAction as CFString) == .success
                }
            }
        }
        return false
    }

    static func isCopyCommand(_ title: String) -> Bool {
        ["copy", "copier", "kopieren", "copiar", "copia", "kopieer", "コピー", "복사", "复制", "拷貝"]
            .contains(title.trimmingCharacters(in: .whitespacesAndNewlines).lowercased())
    }

    private func attribute(_ name: String, _ item: AXUIElement) -> CFTypeRef? {
        var value: CFTypeRef?
        guard AXUIElementCopyAttributeValue(item, name as CFString, &value) == .success else { return nil }
        return value
    }

    private func children(of element: AXUIElement, limit: Int) -> [AXUIElement] {
        var elements: CFArray?
        guard AXUIElementCopyAttributeValues(element, kAXChildrenAttribute as CFString, 0, limit, &elements) == .success
        else { return [] }
        return elements as? [AXUIElement] ?? []
    }
}
