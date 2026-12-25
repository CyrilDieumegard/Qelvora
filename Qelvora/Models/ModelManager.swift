import Foundation

enum ModelReadiness: Equatable {
    case checking, offline, noModel, missing, ready
    case unavailable(String)

    var title: String {
        switch self {
        case .checking: "Checking Ollama…"
        case .offline: "Connect Ollama"
        case .noModel: "Add a local model"
        case .missing: "Model not installed"
        case .unavailable: "Choose a writing model"
        case .ready: "Ready on this Mac"
        }
    }

    var symbol: String {
        switch self {
        case .checking: "arrow.triangle.2.circlepath"
        case .offline: "power"
        case .noModel, .missing: "arrow.down.circle"
        case .unavailable: "exclamationmark.triangle"
        case .ready: "checkmark.circle.fill"
        }
    }
}

@MainActor
final class ModelManager: ObservableObject {
    let hardwareProfile: HardwareProfile
    @Published private(set) var availableModels: [LocalModel]
    @Published private(set) var installedModelNames: Set<String> = []
    @Published private(set) var isRefreshing = false
    @Published private(set) var downloadingModelName: String?
    @Published private(set) var downloadProgress: ModelDownloadProgress?
    @Published private(set) var statusMessage: String?
    @Published private(set) var selectedModelName: String
    @Published private(set) var readiness: ModelReadiness = .checking
    @Published private(set) var isOllamaAvailable = false

    private let registry: ModelRegistry
    private let userDefaults: UserDefaults
    private let selectedModelKey = "selectedModelName"
    private var refreshTask: Task<Void, Never>?
    private var downloadTask: Task<Void, Error>?
    private var selectionRevision = 0

    nonisolated static let ollamaDownloadURL = URL(string: "https://ollama.com/download/mac")!

    var hardwareSummary: String { hardwareProfile.summary }
    var selectedModel: LocalModel? { availableModels.first { $0.name == selectedModelName } }
    var selectedModelDisplayName: String { selectedModel?.displayName ?? selectedModelName }
    var installedModels: [LocalModel] { availableModels.filter { installedModelNames.contains($0.name) } }
    var missingModels: [LocalModel] { availableModels.filter { $0.isDownloadable && !installedModelNames.contains($0.name) } }
    var selectedModelIsInstalled: Bool { installedModelNames.contains(selectedModelName) }
    var isReady: Bool { readiness == .ready }
    var recommendedModel: LocalModel? {
        availableModels.first { $0.name == Self.preferredModelName(for: hardwareProfile) }
    }

    init(
        hardwareProfile: HardwareProfile = .current,
        registry: ModelRegistry = OllamaModelRegistry(),
        userDefaults: UserDefaults = .standard
    ) {
        self.hardwareProfile = hardwareProfile
        self.registry = registry
        self.userDefaults = userDefaults
        let stored = userDefaults.string(forKey: selectedModelKey).flatMap {
            Self.isValidOllamaModelName($0) && LocalModelCheck.isLocalName($0) ? $0 : nil
        }
        selectedModelName = stored ?? Self.preferredModelName(for: hardwareProfile) ?? "qwen2.5:3b"
        availableModels = Self.mergedModels(
            recommendedModels: Self.models(for: hardwareProfile), installedModelNames: [], selectedModelName: stored
        )
    }

    func selectModel(named name: String) {
        guard availableModels.contains(where: { $0.name == name }), LocalModelCheck.isLocalName(name) else { return }
        setSelection(name, explicit: true)
        if isOllamaAvailable && !selectedModelIsInstalled {
            readiness = .missing
            statusMessage = CorrectionEngineError.ollamaModelMissing(selectedModelDisplayName).localizedDescription
            return
        }
        readiness = .checking
        Task { await refreshInstalledModels() }
    }

    private func setSelection(_ name: String, explicit: Bool = false) {
        // Persisting the startup default isn't a new user choice. Reselecting
        // the current model manually, even mid-download, is.
        if explicit || selectedModelName != name { selectionRevision += 1 }
        selectedModelName = name
        userDefaults.set(name, forKey: selectedModelKey)
    }

    @discardableResult
    func addCustomModel(named rawName: String) -> Bool {
        let trimmed = rawName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard Self.isValidOllamaModelName(trimmed) else {
            statusMessage = "Enter an Ollama name such as qwen2.5:3b."
            return false
        }
        guard LocalModelCheck.isLocalName(trimmed) else {
            statusMessage = CorrectionEngineError.remoteModel.localizedDescription
            return false
        }
        let name = installedModelNames.contains(trimmed + ":latest") ? trimmed + ":latest" : trimmed
        if !availableModels.contains(where: { $0.name == name }) {
            availableModels.append(Self.customModel(named: name, isInstalled: installedModelNames.contains(name)))
            availableModels = Self.sortedModels(availableModels)
        }
        selectModel(named: name)
        return true
    }

    /// Coalesce menu, app activation and retry checks. A new selection while the
    /// request is in flight must never inherit the previous model's readiness.
    func refreshInstalledModels() async {
        if let refreshTask {
            await refreshTask.value
            return
        }
        isRefreshing = true
        let pendingAtStart = downloadingModelName
        let work = Task { @MainActor in
            defer { self.refreshTask = nil; self.isRefreshing = false }
            do {
                let names = try await self.registry.installedModels()
                self.isOllamaAvailable = true
                self.installedModelNames = Set(names)
                self.availableModels = Self.mergedModels(
                    recommendedModels: Self.models(for: self.hardwareProfile),
                    installedModelNames: names, selectedModelName: self.selectedModelName
                )
                // A pull can appear in /tags before it passes the cancellable
                // writing check. A shared refresh must not activate it first.
                let pending = self.downloadingModelName ?? pendingAtStart
                if let pending, self.selectedModelIsInstalled,
                   self.selectedModelName == pending || self.isReady { return }
                let stored = self.userDefaults.string(forKey: self.selectedModelKey)
                let firstRun = pending == nil && (stored == nil || stored.map {
                    !LocalModelCheck.isLocalName($0) || !Self.isValidOllamaModelName($0)
                } == true)
                if firstRun, !self.selectedModelIsInstalled, let installed = self.installedModels.first {
                    self.selectedModelName = installed.name
                }
                await self.verifySelection(findAlternative: firstRun)
            } catch {
                self.isOllamaAvailable = false
                self.installedModelNames = []
                self.readiness = .offline
                self.statusMessage = CorrectionEngineError.ollamaUnavailable.localizedDescription
            }
        }
        refreshTask = work
        await work.value
    }

    private func verifySelection(findAlternative: Bool) async {
        var remaining = findAlternative ? installedModels.map(\.name).filter { $0 != selectedModelName } : []
        while true {
            let revision = selectionRevision
            let name = selectedModelName
            guard selectedModelIsInstalled else {
                readiness = installedModelNames.isEmpty ? .noModel : .missing
                statusMessage = installedModelNames.isEmpty
                    ? "Ollama is running. Download a writing model or refresh after installing one."
                    : CorrectionEngineError.ollamaModelMissing(selectedModelDisplayName).localizedDescription
                return
            }
            do {
                try await registry.checkWritingModel(named: name)
                guard selectionRevision == revision else { remaining = []; continue }
                activateVerifiedModel(name)
                return
            } catch {
                guard selectionRevision == revision else { remaining = []; continue }
                if (error as? CorrectionEngineError) == .ollamaUnavailable {
                    isOllamaAvailable = false
                    readiness = .offline
                } else if !remaining.isEmpty {
                    selectedModelName = remaining.removeFirst()
                    continue
                } else {
                    readiness = .unavailable(error.localizedDescription)
                }
                statusMessage = error.localizedDescription
                return
            }
        }
    }

    private func activateVerifiedModel(_ name: String) {
        if selectedModelName != name || userDefaults.string(forKey: selectedModelKey) != name {
            setSelection(name)
        }
        readiness = .ready
        statusMessage = "\(selectedModelDisplayName) is ready on this Mac."
    }

    func modelForWriting() async throws -> String {
        if !isReady || isRefreshing { await refreshInstalledModels() }
        try Task.checkCancellation()
        guard isOllamaAvailable else { throw CorrectionEngineError.ollamaUnavailable }
        guard selectedModelIsInstalled else {
            throw CorrectionEngineError.ollamaModelMissing(selectedModelDisplayName)
        }
        guard isReady else { throw CorrectionEngineError.ollamaError(statusMessage ?? readiness.title) }
        return selectedModelName
    }

    func cancelDownload() {
        downloadTask?.cancel()
    }

    func download(model: LocalModel) async {
        guard downloadingModelName == nil, model.isDownloadable, !Task.isCancelled else { return }
        let revision = selectionRevision
        downloadingModelName = model.name
        downloadProgress = nil
        defer { downloadingModelName = nil; downloadProgress = nil; downloadTask = nil }

        let work = Task { @MainActor in
            try Task.checkCancellation()
            if !self.isOllamaAvailable { await self.refreshInstalledModels() }
            try Task.checkCancellation()
            guard self.isOllamaAvailable else { throw CorrectionEngineError.ollamaUnavailable }
            if !self.installedModelNames.contains(model.name) {
                self.statusMessage = "Downloading \(model.displayName)…"
                try await self.registry.pull(model: model) { [weak self] value in
                    self?.downloadProgress = value
                }
            }
            try Task.checkCancellation()
            if let refresh = self.refreshTask { await refresh.value }
            try Task.checkCancellation()
            await self.refreshInstalledModels()
            try Task.checkCancellation()
            guard self.selectionRevision == revision else { return }
            try self.requireInstalled(model.name)
            try await self.registry.checkWritingModel(named: model.name)
            try Task.checkCancellation()
        }
        downloadTask = work
        do {
            try await withTaskCancellationHandler {
                try await work.value
            } onCancel: {
                work.cancel()
            }
            // Commit once, with no suspension between the last checks and the
            // preference write. A newer explicit choice always takes priority.
            guard selectionRevision == revision else { return }
            guard !work.isCancelled, !Task.isCancelled else { throw CancellationError() }
            try requireInstalled(model.name)
            activateVerifiedModel(model.name)
        } catch {
            guard selectionRevision == revision else { return }
            let stopped = work.isCancelled || Task.isCancelled || error is CancellationError
            let message = stopped ? "Download stopped. Refresh to check installed models." : error.localizedDescription
            if !stopped && (error as? CorrectionEngineError) == .ollamaUnavailable {
                isOllamaAvailable = false
                readiness = .offline
            } else if selectedModelName == model.name && selectedModelIsInstalled && !isReady {
                readiness = .unavailable(message)
            }
            statusMessage = message
        }
    }

    private func requireInstalled(_ name: String) throws {
        guard isOllamaAvailable else { throw CorrectionEngineError.ollamaUnavailable }
        guard installedModelNames.contains(name) else {
            throw CorrectionEngineError.ollamaError("Couldn’t confirm the installation. Open Ollama and refresh.")
        }
    }

    nonisolated static func customModel(named name: String, isInstalled: Bool = false) -> LocalModel {
        LocalModel(
            name: name,
            displayName: name,
            tier: .standard,
            detail: isInstalled
                ? "Installed in Ollama. Added automatically from the local model list."
                : "Custom Ollama model. Qelvora will use this exact model name.",
            source: isInstalled ? .installed : .custom
        )
    }

    nonisolated static func isValidOllamaModelName(_ name: String) -> Bool {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard trimmed.count >= 2, trimmed.count <= 120 else {
            return false
        }

        return trimmed.range(of: #"^[A-Za-z0-9][A-Za-z0-9._/-]*(?::[A-Za-z0-9._-]+)?$"#, options: .regularExpression) != nil
    }

    nonisolated static func mergedModels(
        recommendedModels: [LocalModel],
        installedModelNames: [String],
        selectedModelName: String?
    ) -> [LocalModel] {
        var models = recommendedModels
        var knownNames = Set(recommendedModels.map(\.name))

        for name in installedModelNames where isValidOllamaModelName(name) && LocalModelCheck.isLocalName(name) && !knownNames.contains(name) {
            models.append(customModel(named: name, isInstalled: true))
            knownNames.insert(name)
        }

        if let selectedModelName,
           isValidOllamaModelName(selectedModelName), LocalModelCheck.isLocalName(selectedModelName),
           !knownNames.contains(selectedModelName) {
            models.append(customModel(named: selectedModelName))
        }

        return sortedModels(models)
    }

    nonisolated static func sortedModels(_ models: [LocalModel]) -> [LocalModel] {
        models.sorted { lhs, rhs in
            if lhs.source != rhs.source {
                return sourceRank(lhs.source) < sourceRank(rhs.source)
            }

            if lhs.tier != rhs.tier {
                return tierRank(lhs.tier) < tierRank(rhs.tier)
            }

            return lhs.displayName.localizedCaseInsensitiveCompare(rhs.displayName) == .orderedAscending
        }
    }

    private nonisolated static func sourceRank(_ source: LocalModel.Source) -> Int {
        switch source {
        case .recommended:
            return 0
        case .installed:
            return 1
        case .custom:
            return 2
        }
    }

    private nonisolated static func tierRank(_ tier: LocalModel.Tier) -> Int {
        switch tier {
        case .compact:
            return 0
        case .standard:
            return 1
        case .large:
            return 2
        }
    }

    nonisolated static func preferredModelName(for hardwareProfile: HardwareProfile) -> String? {
        hardwareProfile.recommendedTier == .compact ? "qwen2.5:3b" : "qwen3:4b-instruct"
    }

    nonisolated static func models(for hardwareProfile: HardwareProfile) -> [LocalModel] {
        let compact = [
            LocalModel(
                name: "qwen2.5:3b",
                displayName: "Qwen 2.5 3B",
                tier: .compact,
                detail: "A small download for everyday drafts and Macs with less than 16 GB of RAM."
            ),
            LocalModel(
                name: "gemma2:2b",
                displayName: "Gemma 2 2B",
                tier: .compact,
                detail: "A compact option for short messages."
            )
        ]

        let standard = [
            LocalModel(
                name: "qwen3:4b-instruct",
                displayName: "Qwen3 4B Instruct",
                tier: .standard,
                detail: "Try the model used for the French and English examples on qelvora.app."
            ),
            LocalModel(
                name: "gemma4:e4b",
                displayName: "Gemma 4 E4B",
                tier: .standard,
                detail: "Multilingual writing. A larger download for Macs with more memory."
            ),
            LocalModel(
                name: "qwen2.5:7b",
                displayName: "Qwen 2.5 7B",
                tier: .standard,
                detail: "A larger Qwen model for rewriting and translation."
            ),
            LocalModel(
                name: "mistral:7b",
                displayName: "Mistral 7B",
                tier: .standard,
                detail: "An alternative for French and English drafts."
            )
        ]

        let large = [
            LocalModel(
                name: "llama3.1:8b",
                displayName: "Llama 3.1 8B",
                tier: .large,
                detail: "Use this model for longer messages if you have memory to spare."
            ),
            LocalModel(
                name: "qwen2.5:14b",
                displayName: "Qwen 2.5 14B",
                tier: .large,
                detail: "The largest Qwen option here. Allow additional memory for long drafts."
            ),
            LocalModel(
                name: "mistral-nemo:12b",
                displayName: "Mistral Nemo 12B",
                tier: .large,
                detail: "A larger Mistral model for multilingual drafts."
            )
        ]

        switch hardwareProfile.recommendedTier {
        case .compact:
            return compact
        case .standard:
            return compact + standard
        case .large:
            return compact + standard + large
        }
    }
}
