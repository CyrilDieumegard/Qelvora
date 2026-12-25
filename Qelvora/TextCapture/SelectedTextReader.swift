import ApplicationServices
import Foundation

struct SelectedTextReader {
    struct Selection {
        let text: String
        let element: AXUIElement
        let range: CFRange?
        let isEditable: Bool
    }

    func selection(in process: pid_t) -> Selection? {
        for (index, element) in focusedTextCandidates(processIdentifier: process).enumerated() {
            guard !isSecure(element), let text = selectedText(in: element) else { continue }
            var settable = DarwinBoolean(false)
            let check = AXUIElementIsAttributeSettable(element, kAXSelectedTextAttribute as CFString, &settable)
            let range = selectedTextRange(in: element)
            return Selection(text: text, element: element, range: range,
                             isEditable: index == 0 && check == .success && settable.boolValue
                                && range?.length == text.utf16.count)
        }
        return nil
    }

    // Never send a delayed paste or select the entire field. Only the exact
    // range captured in the same focused control is eligible for replacement.
    func replace(_ selection: Selection, in process: pid_t, with text: String) -> Bool {
        guard selection.isEditable, let range = selection.range, !text.isEmpty,
              let current = self.selection(in: process),
              CFEqual(current.element, selection.element),
              current.range?.location == range.location, current.range?.length == range.length,
              current.isEditable, current.text.utf16.elementsEqual(selection.text.utf16) else { return false }
        return AXUIElementSetAttributeValue(
            selection.element, kAXSelectedTextAttribute as CFString, text as CFTypeRef
        ) == .success
    }

    func allowsMenuCopy(in process: pid_t) -> Bool {
        let application = AXUIElementCreateApplication(process)
        guard let focused = elementAttribute(kAXFocusedUIElementAttribute, from: application) else { return false }
        return !isSecure(focused)
    }

    private func isSecure(_ element: AXUIElement) -> Bool {
        stringAttribute(kAXSubroleAttribute, from: element) == kAXSecureTextFieldSubrole
            || (attribute("AXProtectedContent", from: element) as? Bool == true)
    }

    /// Validate ranges from other applications before bridging to NSString.
    static func selectionText(in text: String, range: CFRange) -> String? {
        let length = text.utf16.count
        guard range.location >= 0, range.length > 0, range.location < length,
              range.length <= length - range.location,
              let selection = Range(NSRange(location: range.location, length: range.length), in: text)
        else { return nil }
        let value = String(text[selection])
        return value.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : value
    }

    private func selectedText(in element: AXUIElement) -> String? {
        if let selectedText = stringAttribute(kAXSelectedTextAttribute, from: element),
           !selectedText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            return selectedText
        }

        guard let selectedRange = selectedTextRange(in: element),
              selectedRange.location != kCFNotFound,
              selectedRange.length > 0,
              let currentText = stringAttribute(kAXValueAttribute, from: element) else {
            return nil
        }

        return Self.selectionText(in: currentText, range: selectedRange)
    }

    private func focusedTextCandidates(processIdentifier: pid_t) -> [AXUIElement] {
        let application = AXUIElementCreateApplication(processIdentifier)
        AXUIElementSetMessagingTimeout(application, 0.5)
        guard let focused = elementAttribute(kAXFocusedUIElementAttribute, from: application),
              !isSecure(focused) else { return [] }
        // Descendant selections may be readable in web views. Only the actual
        // focused control can ever be written to.
        return [focused] + descendants(of: focused, maxDepth: 2, limit: 20)
    }

    private func descendants(of element: AXUIElement, maxDepth: Int, limit: Int) -> [AXUIElement] {
        guard maxDepth > 0, limit > 0 else {
            return []
        }

        let children = childElements(of: element)
        var result = Array(children.prefix(limit))

        for child in children where result.count < limit {
            let remainingLimit = limit - result.count
            result.append(contentsOf: descendants(of: child, maxDepth: maxDepth - 1, limit: remainingLimit))
        }

        return result
    }

    private func childElements(of element: AXUIElement) -> [AXUIElement] {
        var children: [AXUIElement] = []

        for attributeName in [kAXChildrenAttribute, kAXVisibleChildrenAttribute, kAXContentsAttribute] {
            if let elements = elementArrayAttribute(attributeName, from: element) {
                children.append(contentsOf: elements)
            }
        }

        return children
    }

    private func selectedTextRange(in element: AXUIElement) -> CFRange? {
        guard let rangeAttribute = attribute(kAXSelectedTextRangeAttribute, from: element),
              CFGetTypeID(rangeAttribute) == AXValueGetTypeID() else {
            return nil
        }

        let rangeValue = rangeAttribute as! AXValue
        var selectedRange = CFRange()
        guard AXValueGetValue(rangeValue, .cfRange, &selectedRange),
              selectedRange.location >= 0, selectedRange.length > 0,
              selectedRange.length <= Int.max - selectedRange.location else {
            return nil
        }

        return selectedRange
    }

    private func elementAttribute(_ attributeName: String, from element: AXUIElement) -> AXUIElement? {
        var focusedElementValue: CFTypeRef?
        let focusResult = AXUIElementCopyAttributeValue(
            element,
            attributeName as CFString,
            &focusedElementValue
        )

        guard focusResult == .success, let focusedElement = focusedElementValue else {
            return nil
        }

        guard CFGetTypeID(focusedElement) == AXUIElementGetTypeID() else {
            return nil
        }

        return (focusedElement as! AXUIElement)
    }

    private func elementArrayAttribute(_ attributeName: String, from element: AXUIElement) -> [AXUIElement]? {
        guard let value = attribute(attributeName, from: element) else {
            return nil
        }

        if CFGetTypeID(value) == AXUIElementGetTypeID() {
            return [(value as! AXUIElement)]
        }

        guard let values = value as? [CFTypeRef] else {
            return nil
        }

        return values.compactMap { value in
            guard CFGetTypeID(value) == AXUIElementGetTypeID() else {
                return nil
            }

            return (value as! AXUIElement)
        }
    }

    private func stringAttribute(_ attributeName: String, from element: AXUIElement) -> String? {
        attribute(attributeName, from: element) as? String
    }

    private func attribute(_ attributeName: String, from element: AXUIElement) -> CFTypeRef? {
        var value: CFTypeRef?
        let result = AXUIElementCopyAttributeValue(element, attributeName as CFString, &value)

        guard result == .success else {
            return nil
        }

        return value
    }
}
