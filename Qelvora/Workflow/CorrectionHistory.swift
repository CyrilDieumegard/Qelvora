import Foundation

struct CorrectionSourceApplication: Codable, Identifiable, Equatable, Hashable {
    let name: String
    let bundleIdentifier: String?

    var id: String {
        bundleIdentifier ?? "name:\(name.lowercased())"
    }

    static let qelvoraEditor = CorrectionSourceApplication(
        name: "Qelvora editor",
        bundleIdentifier: "io.qelvora.Qelvora.editor"
    )
}

struct CorrectionHistoryItem: Codable, Identifiable, Equatable {
    let id: UUID
    let date: Date
    let mode: CorrectionMode
    let sourceText: String
    let correctedText: String
    let wordCount: Int
    let correctionCount: Int
    let sourceApplication: CorrectionSourceApplication?

    init(
        id: UUID = UUID(),
        date: Date = Date(),
        mode: CorrectionMode,
        sourceText: String,
        correctedText: String,
        analysis: CorrectionAnalysis,
        sourceApplication: CorrectionSourceApplication? = nil
    ) {
        self.id = id
        self.date = date
        self.mode = mode
        self.sourceText = sourceText
        self.correctedText = correctedText
        self.wordCount = analysis.wordCount
        self.correctionCount = analysis.correctionCount
        self.sourceApplication = sourceApplication
    }
}

final class CorrectionHistoryStore {
    static let didChangeNotification = Notification.Name("io.qelvora.correction-history-did-change")

    // The editor and the macOS service use different stores for the same preferences.
    private static let lock = NSRecursiveLock()
    private let userDefaults: UserDefaults
    private let key = "correctionHistoryItems"
    private let encoder = JSONEncoder()
    private let decoder = JSONDecoder()
    private let limit = 20
    private let enabledKey = "saveCorrectionHistory"

    // Reading previous entries and saving new ones are separate decisions.
    var isEnabled: Bool {
        get { userDefaults.bool(forKey: enabledKey) }
        set {
            Self.lock.withLock { userDefaults.set(newValue, forKey: enabledKey) }
            NotificationCenter.default.post(name: Self.didChangeNotification, object: self)
        }
    }

    init(userDefaults: UserDefaults = .standard) {
        self.userDefaults = userDefaults
    }

    // Skipping one incompatible record must not abort decoding its siblings.
    private struct Record: Decodable {
        let item: CorrectionHistoryItem?

        init(from decoder: Decoder) {
            item = try? CorrectionHistoryItem(from: decoder)
        }
    }

    // A nonempty, wholly unreadable archive stays in its original key until
    // an explicit clear, including across restarts. Never copy drafts to a backup key.
    var requiresRecovery: Bool {
        Self.lock.withLock { readItems() == nil }
    }

    func load() -> [CorrectionHistoryItem] {
        Self.lock.withLock { readItems() ?? [] }
    }

    private func readItems() -> [CorrectionHistoryItem]? {
        guard let value = userDefaults.object(forKey: key) else { return [] }
        guard let data = value as? Data,
              let records = try? decoder.decode([Record].self, from: data) else { return nil }
        let items = records.compactMap(\.item)
        guard records.isEmpty || !items.isEmpty else { return nil }
        return limited(items)
    }

    private func limited(_ items: [CorrectionHistoryItem]) -> [CorrectionHistoryItem] {
        var seen = Set<UUID>()
        return Array(items.filter { seen.insert($0.id).inserted }.prefix(limit))
    }

    func save(_ items: [CorrectionHistoryItem]) {
        update { _ in items }
    }

    func add(_ item: CorrectionHistoryItem) {
        update { items in isEnabled ? [item] + items : nil }
    }

    func remove(id: UUID) {
        update { items in items.filter { $0.id != id } }
    }

    // Repair a partially readable archive in place on the next successful mutation.
    private func update(_ transform: ([CorrectionHistoryItem]) -> [CorrectionHistoryItem]?) {
        let changed = Self.lock.withLock {
            guard let current = readItems(), let next = transform(current) else { return false }
            if next.isEmpty {
                userDefaults.removeObject(forKey: key)
            } else {
                guard let data = try? encoder.encode(limited(next)) else { return false }
                userDefaults.set(data, forKey: key)
            }
            return true
        }
        if changed {
            NotificationCenter.default.post(name: Self.didChangeNotification, object: self)
        }
    }

    func clear() {
        Self.lock.withLock { userDefaults.removeObject(forKey: key) }
        NotificationCenter.default.post(name: Self.didChangeNotification, object: self)
    }
}
