import XCTest
@testable import Qelvora

final class CorrectionHistoryTests: XCTestCase {
    private var suiteName: String!
    private var userDefaults: UserDefaults!

    override func setUp() {
        super.setUp()
        suiteName = "QelvoraTests.CorrectionHistory.\(UUID().uuidString)"
        userDefaults = UserDefaults(suiteName: suiteName)
    }

    override func tearDown() {
        userDefaults.removePersistentDomain(forName: suiteName)
        userDefaults = nil
        suiteName = nil
        super.tearDown()
    }

    func testPersistsBothVersionsAndSourceApplication() {
        let store = CorrectionHistoryStore(userDefaults: userDefaults)
        let sourceApplication = CorrectionSourceApplication(
            name: "Discord",
            bundleIdentifier: "com.hnc.Discord"
        )
        let item = makeItem(index: 1, sourceApplication: sourceApplication)

        store.save([item])

        XCTAssertEqual(store.load(), [item])
        XCTAssertEqual(store.load().first?.sourceText, "original 1")
        XCTAssertEqual(store.load().first?.correctedText, "corrected 1")
        XCTAssertEqual(store.load().first?.sourceApplication?.name, "Discord")
    }

    func testLoadsLegacyHistoryWithoutSourceApplication() throws {
        let legacyJSON = """
        [{
          "id": "A9CBF9BB-C4CA-4AB4-8C72-4B4D9254ED22",
          "date": 0,
          "mode": "correction",
          "sourceText": "old wording",
          "correctedText": "new wording",
          "wordCount": 2,
          "correctionCount": 1
        }]
        """
        userDefaults.set(Data(legacyJSON.utf8), forKey: "correctionHistoryItems")

        let item = try XCTUnwrap(CorrectionHistoryStore(userDefaults: userDefaults).load().first)

        XCTAssertEqual(item.sourceText, "old wording")
        XCTAssertEqual(item.correctedText, "new wording")
        XCTAssertNil(item.sourceApplication)
    }

    func testKeepsOnlyTwentyMostRecentItems() {
        let store = CorrectionHistoryStore(userDefaults: userDefaults)
        let items = (0..<25).map { makeItem(index: $0) }

        store.save(items)

        XCTAssertEqual(store.load().count, 20)
        XCTAssertEqual(store.load().first?.sourceText, "original 0")
        XCTAssertEqual(store.load().last?.sourceText, "original 19")
    }

    func testMixedArchiveRecoversInOrderAndRepairsOnlyTheOriginalKey() throws {
        let store = CorrectionHistoryStore(userDefaults: userDefaults)
        store.isEnabled = true
        let valid = (1...19).map { makeItem(index: $0) }
        var records = try XCTUnwrap(JSONSerialization.jsonObject(
            with: JSONEncoder().encode(valid)
        ) as? [[String: Any]])
        var incompatible = records[0]
        incompatible["mode"] = "unknown-mode"
        incompatible["sourceText"] = "unreadable draft"
        records.insert(incompatible, at: 4)
        let archive = try JSONSerialization.data(withJSONObject: records)
        userDefaults.set(archive, forKey: "correctionHistoryItems")

        XCTAssertEqual(store.load(), valid)
        XCTAssertFalse(store.requiresRecovery)
        XCTAssertEqual(userDefaults.data(forKey: "correctionHistoryItems"), archive)
        let newest = makeItem(index: 20)
        store.add(newest)
        let saved = try XCTUnwrap(userDefaults.data(forKey: "correctionHistoryItems"))
        XCTAssertEqual(try JSONDecoder().decode([CorrectionHistoryItem].self, from: saved), [newest] + valid)
        let domain = try XCTUnwrap(userDefaults.persistentDomain(forName: suiteName))
        XCTAssertEqual(Set(domain.keys), ["correctionHistoryItems", "saveCorrectionHistory"])

        store.remove(id: valid[0].id)
        let reopened = CorrectionHistoryStore(userDefaults: userDefaults)
        XCTAssertEqual(reopened.load(), [newest] + Array(valid.dropFirst()))
        reopened.clear()
        XCTAssertNil(userDefaults.object(forKey: "correctionHistoryItems"))
        XCTAssertTrue(store.load().isEmpty)
    }

    func testUnreadableHistorySurvivesReopeningUntilExplicitClear() throws {
        let store = CorrectionHistoryStore(userDefaults: userDefaults)
        store.isEnabled = true
        let item = makeItem(index: 1)
        for raw in [#"[{"sourceText":"draft"}]"#, "[null]", "[{", "{}"] {
            let data = Data(raw.utf8)
            userDefaults.set(data, forKey: "correctionHistoryItems")
            XCTAssertTrue(store.load().isEmpty)
            XCTAssertTrue(store.requiresRecovery)
            store.add(item)
            store.remove(id: item.id)
            store.save([])
            let reopened = CorrectionHistoryStore(userDefaults: try XCTUnwrap(UserDefaults(suiteName: suiteName)))
            XCTAssertTrue(reopened.requiresRecovery)
            reopened.add(item)
            XCTAssertEqual(userDefaults.data(forKey: "correctionHistoryItems"), data)
            reopened.clear()
            XCTAssertFalse(store.requiresRecovery)
            let domain = try XCTUnwrap(userDefaults.persistentDomain(forName: suiteName))
            XCTAssertEqual(Set(domain.keys), ["saveCorrectionHistory"])
            store.add(item)
            XCTAssertEqual(reopened.load(), [item])
        }
    }

    func testEmptyHistoryAcceptsWritesAndRemovingLastItemLeavesNoCopy() {
        let store = CorrectionHistoryStore(userDefaults: userDefaults)
        userDefaults.set(Data("[]".utf8), forKey: "correctionHistoryItems")
        let item = makeItem(index: 1)
        store.add(item)
        XCTAssertTrue(store.load().isEmpty)
        store.isEnabled = true
        store.add(item)
        store.add(item)
        XCTAssertEqual(store.load(), [item])
        store.isEnabled = false
        store.remove(id: item.id)
        XCTAssertNil(userDefaults.object(forKey: "correctionHistoryItems"))
        XCTAssertFalse(store.isEnabled)
    }

    private func makeItem(
        index: Int,
        sourceApplication: CorrectionSourceApplication? = nil
    ) -> CorrectionHistoryItem {
        let sourceText = "original \(index)"
        let correctedText = "corrected \(index)"
        return CorrectionHistoryItem(
            date: Date(timeIntervalSince1970: TimeInterval(index)),
            mode: .correction,
            sourceText: sourceText,
            correctedText: correctedText,
            analysis: CorrectionAnalysis(sourceText: sourceText, correctedText: correctedText),
            sourceApplication: sourceApplication
        )
    }
}
