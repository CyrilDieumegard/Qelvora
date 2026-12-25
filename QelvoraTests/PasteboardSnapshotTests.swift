import AppKit
import XCTest
@testable import Qelvora

final class PasteboardSnapshotTests: XCTestCase {
    func testRestoresStringAndHTMLPasteboardItems() {
        let pasteboard = NSPasteboard(name: NSPasteboard.Name("QelvoraTests.\(UUID().uuidString)"))
        pasteboard.clearContents()

        let item = NSPasteboardItem()
        item.setString("bonjour", forType: .string)
        item.setString("<strong>bonjour</strong>", forType: .html)
        pasteboard.writeObjects([item])

        let snapshot = PasteboardSnapshot.capture(from: pasteboard)

        pasteboard.clearContents()
        pasteboard.setString("au revoir", forType: .string)

        snapshot.restore(to: pasteboard)

        XCTAssertEqual(pasteboard.string(forType: .string), "bonjour")
        XCTAssertEqual(pasteboard.string(forType: .html), "<strong>bonjour</strong>")
    }

    func testRestoresEmptyPasteboard() {
        let pasteboard = NSPasteboard(name: NSPasteboard.Name("QelvoraTests.\(UUID().uuidString)"))
        pasteboard.clearContents()

        let snapshot = PasteboardSnapshot.capture(from: pasteboard)
        pasteboard.setString("temporary", forType: .string)

        snapshot.restore(to: pasteboard)

        XCTAssertNil(pasteboard.string(forType: .string))
    }

    @MainActor
    func testTemporaryCopyNeverReadsOldClipboardWhenNoCommandWasSent() async throws {
        let board = NSPasteboard.withUniqueName()
        defer { board.releaseGlobally() }
        board.setString("Already here", forType: .string)
        let generation = board.changeCount
        do {
            _ = try await PasteboardSnapshot.temporaryCopy(from: board, stillInTarget: { true }, copy: { false })
            XCTFail("Cannot return an old clipboard as the selection")
        } catch {
            XCTAssertEqual(error as? TextCaptureError, .noSelection)
        }
        XCTAssertEqual(board.changeCount, generation)
        XCTAssertEqual(board.string(forType: .string), "Already here")
    }

    @MainActor
    func testTemporaryCopyRestoresOriginalOnceAndReturnsOnlyNewText() async throws {
        let board = NSPasteboard.withUniqueName()
        defer { board.releaseGlobally() }
        board.setString("Before", forType: .string)
        let text = try await PasteboardSnapshot.temporaryCopy(from: board, stillInTarget: { true }) {
            board.clearContents()
            return board.setString("  Selection\n", forType: .string)
        }
        XCTAssertEqual(text, "  Selection\n")
        XCTAssertEqual(board.string(forType: .string), "Before")
    }

    @MainActor
    func testConcurrentCopySurvivesAndIsNeverReturnedAsWriting() async {
        let board = NSPasteboard.withUniqueName()
        defer { board.releaseGlobally() }
        board.setString("Original", forType: .string)
        let saved = PasteboardSnapshot.capture(from: board)
        var generation = 0
        do {
            _ = try await PasteboardSnapshot.temporaryCopy(from: board, stillInTarget: { true }) {
                board.clearContents()
                board.setString("Selection", forType: .string)
                generation = board.changeCount
                board.clearContents()
                return board.setString("User copy", forType: .string)
            }
            XCTFail("Ambiguous pasteboard")
        } catch {
            XCTAssertEqual(error as? TextCaptureError, .noSelection)
        }
        XCTAssertFalse(saved.restoreIfUnchanged(to: board, expectedChangeCount: generation))
        XCTAssertEqual(board.string(forType: .string), "User copy")
    }

    @MainActor
    func testConcealedClipboardSkipsCopyAction() async {
        let board = NSPasteboard.withUniqueName()
        defer { board.releaseGlobally() }
        board.setString("Marker", forType: .init("org.nspasteboard.ConcealedType"))
        let value = try? await PasteboardSnapshot.temporaryCopy(from: board, stillInTarget: { true }) {
            XCTFail("Protected data must be left alone")
            return true
        }
        XCTAssertNil(value)
    }

    func testOnlyTheCopyMenuCommandIsAllowed() {
        XCTAssertTrue(KeyboardSimulator.isCopyCommand("Copier"))
        XCTAssertTrue(KeyboardSimulator.isCopyCommand("Copy"))
        XCTAssertFalse(KeyboardSimulator.isCopyCommand("Copy link"))
        XCTAssertFalse(KeyboardSimulator.isCopyCommand("Paste"))
    }
}

@MainActor
final class MacServiceTests: XCTestCase {
    private struct TestEngine: CorrectionEngine {
        var wait: Duration = .zero

        func correct(text: String, model: String, mode: CorrectionMode) async throws -> String {
            try await Task.sleep(for: wait)
            return "Fixed."
        }

        func translate(text: String, model: String, targetLanguage: TranslationLanguage) async throws -> String {
            XCTFail("A service request cannot translate")
            return text
        }
    }

    func testReviewLeavesTextAndHistoryAlone() async {
        let board = NSPasteboard.withUniqueName()
        let suite = "io.qelvora.tests.\(UUID())"
        let defaults = UserDefaults(suiteName: suite)!
        defer { board.releaseGlobally(); defaults.removePersistentDomain(forName: suite) }
        let original = "  Draft.\r\n"
        board.setString(original, forType: .string)
        let generation = board.changeCount
        var reviewed: String?
        let service = QelvoraServiceProvider(correctionEngine: TestEngine(), userDefaults: defaults) { text, _ in
            reviewed = text
        }
        var failure: NSString?
        service.showCorrectionPanel(board, userData: nil, error: &failure)
        XCTAssertNil(failure)
        XCTAssertEqual(board.changeCount, generation)
        XCTAssertEqual(reviewed, original)
        XCTAssertTrue(CorrectionHistoryStore(userDefaults: defaults).load().isEmpty)
    }

    func testExplicitReplacementRespectsLineBreaksAndOptIn() async {
        let board = NSPasteboard.withUniqueName()
        let suite = "io.qelvora.tests.\(UUID())"
        let defaults = UserDefaults(suiteName: suite)!
        defer { board.releaseGlobally(); defaults.removePersistentDomain(forName: suite) }
        defaults.set("qwen2.5:3b", forKey: "selectedModelName")
        let history = CorrectionHistoryStore(userDefaults: defaults)
        let service = QelvoraServiceProvider(correctionEngine: TestEngine(), userDefaults: defaults) { _, _ in
            XCTFail("Unexpected review")
        }
        for save in [false, true] {
            history.isEnabled = save
            board.clearContents()
            board.setString("\tFix.\r\n", forType: .string)
            var failure: NSString?
            service.correctSelection(board, userData: nil, error: &failure)
            XCTAssertNil(failure)
            XCTAssertEqual(board.string(forType: .string), "\tFixed.\r\n")
            XCTAssertEqual(history.load().count, save ? 1 : 0)
        }
    }

    func testDirectServiceRejectsChangedNumbersInsteadOfOverwriting() async {
        let board = NSPasteboard.withUniqueName()
        let suite = "io.qelvora.tests.\(UUID())"
        let defaults = UserDefaults(suiteName: suite)!
        defer { board.releaseGlobally(); defaults.removePersistentDomain(forName: suite) }
        defaults.set("qwen2.5:3b", forKey: "selectedModelName")
        let service = QelvoraServiceProvider(correctionEngine: TestEngine(), userDefaults: defaults) { _, _ in }
        board.setString("Ticket 1396", forType: .string)
        var failure: NSString?
        service.correctSelection(board, userData: nil, error: &failure)
        XCTAssertTrue(failure?.contains("review") == true)
        XCTAssertEqual(board.string(forType: .string), "Ticket 1396")
    }

    func testTimeoutAndMissingModelDoNotReplaceInput() async {
        let board = NSPasteboard.withUniqueName()
        let suite = "io.qelvora.tests.\(UUID())"
        let defaults = UserDefaults(suiteName: suite)!
        defer { board.releaseGlobally(); defaults.removePersistentDomain(forName: suite) }
        let service = QelvoraServiceProvider(
            correctionEngine: TestEngine(wait: .seconds(4)), userDefaults: defaults, replacementTimeout: 0.025
        ) { _, _ in XCTFail("Unexpected review") }
        board.setString("Original", forType: .string)
        let generation = board.changeCount
        for model in ["test:cloud", "qwen2.5:3b"] {
            defaults.set(model, forKey: "selectedModelName")
            var failure: NSString?
            service.correctSelection(board, userData: nil, error: &failure)
            XCTAssertNotNil(failure)
            XCTAssertEqual(board.changeCount, generation)
            XCTAssertEqual(board.string(forType: .string), "Original")
        }
    }
}
