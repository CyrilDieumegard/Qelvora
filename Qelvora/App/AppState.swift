import AppKit
import Combine
import Foundation
import SwiftUI

@MainActor
final class AppState: ObservableObject {
    let modelManager: ModelManager
    let coordinator: CorrectionCoordinator
    let hotkeyManager: HotkeyManager
    private let targetApplicationTracker: TargetApplicationTracker
    @Published private(set) var canControlComputer = AccessibilityPermission.canControlComputer
    @Published private(set) var canCaptureScreen = ScreenCapturePermission.canCaptureScreen
    @Published private(set) var runningAppPath = AccessibilityPermission.runningAppPath

    private var settingsWindow: NSWindow?
    private var cancellables: Set<AnyCancellable> = []
    @Published var selectedSettingsTab: SettingsTab = .general
    @Published private(set) var hasCompletedFirstDraft: Bool
    private let userDefaults: UserDefaults
    private static let firstDraftKey = "hasCompletedFirstDraft"
    private static let shownSetupKey = "hasSeenSetupGuide"

    var isOllamaInstalled: Bool { Self.ollamaApplicationURL != nil }

    init(userDefaults: UserDefaults = .standard, modelManager: ModelManager? = nil) {
        self.userDefaults = userDefaults
        hasCompletedFirstDraft = userDefaults.bool(forKey: Self.firstDraftKey)
        let modelManager = modelManager ?? ModelManager(userDefaults: userDefaults)
        let targetApplicationTracker = TargetApplicationTracker()
        let textCapture = TextCaptureService(
            targetApplicationProvider: {
                targetApplicationTracker.targetApplicationForCorrection()
            }
        )
        let correctionEngine = OllamaEngine()
        let coordinator = CorrectionCoordinator(
            textCapture: textCapture,
            correctionEngine: correctionEngine,
            modelManager: modelManager,
            historyStore: CorrectionHistoryStore(userDefaults: userDefaults)
        )
        let hotkeyManager = HotkeyManager(userDefaults: userDefaults)

        hotkeyManager.onPressed = { [weak coordinator] in
            Task { @MainActor in
                await coordinator?.correctScreenRegion()
            }
        }
        if !QelvoraRuntime.isTestHost && !QelvoraRuntime.isPreview { hotkeyManager.start() }

        self.modelManager = modelManager
        self.coordinator = coordinator
        self.hotkeyManager = hotkeyManager
        self.targetApplicationTracker = targetApplicationTracker

        coordinator.onOpenSetup = { [weak self] in self?.showSettingsWindow(tab: .setup) }
        coordinator.onOpenCaptureSettings = { [weak self] in self?.showSettingsWindow(tab: .capture) }
        coordinator.onServiceNotice = { CorrectionResultPanel.showServiceNotice($0) }
        coordinator.onFirstResult = { [weak self] in
            guard let self, !self.hasCompletedFirstDraft else { return }
            self.hasCompletedFirstDraft = true
            userDefaults.set(true, forKey: Self.firstDraftKey)
        }
        bridgeNestedObjectChanges()
        guard !QelvoraRuntime.isTestHost else { return }
        startPermissionMonitoring()
        if !QelvoraRuntime.isPreview { observeIncomingServiceURLs() }

        if QelvoraRuntime.isPreview || !userDefaults.bool(forKey: Self.shownSetupKey) {
            userDefaults.set(true, forKey: Self.shownSetupKey)
            showSettingsWindow(tab: .setup)
        }
        Task { await modelManager.refreshInstalledModels() }
    }

    func requestAccessibilityPermission() {
        AccessibilityPermission.requestAndOpenSettings()
        refreshAccessibilityPermission()
    }

    func refreshAccessibilityPermission() {
        canControlComputer = AccessibilityPermission.canControlComputer
        canCaptureScreen = ScreenCapturePermission.canCaptureScreen
        runningAppPath = AccessibilityPermission.runningAppPath
        coordinator.permissionsRefreshed(accessibility: canControlComputer, screen: canCaptureScreen)
    }

    func requestScreenCapturePermission() {
        ScreenCapturePermission.requestAndOpenSettings()
        refreshAccessibilityPermission()
    }

    func showSettingsWindow(tab: SettingsTab? = nil) {
        if let tab { selectedSettingsTab = tab }
        let contentSize = NSSize(width: 920, height: 690)
        let minimumSize = NSSize(width: 840, height: 600)

        if let settingsWindow {
            if settingsWindow.frame.width < minimumSize.width || settingsWindow.frame.height < minimumSize.height {
                settingsWindow.setContentSize(contentSize)
            }
            if settingsWindow.isMiniaturized { settingsWindow.deminiaturize(nil) }
            settingsWindow.contentMinSize = minimumSize
            settingsWindow.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            return
        }

        let hostingController = NSHostingController(
            rootView: SettingsView()
                .environmentObject(self)
        )
        let window = NSWindow(
            contentRect: NSRect(origin: .zero, size: contentSize),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )

        window.title = QelvoraRuntime.name + " Settings"
        window.contentViewController = hostingController
        window.setContentSize(contentSize)
        window.contentMinSize = minimumSize
        window.isReleasedWhenClosed = false
        window.tabbingMode = .disallowed
        window.collectionBehavior = [.moveToActiveSpace]
        window.center()

        settingsWindow = window
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    func checkForUpdates() {
        NotificationCenter.default.post(name: .qelvoraCheckForUpdates, object: nil)
    }

    func openOllamaDownloadPage() {
        NSWorkspace.shared.open(ModelManager.ollamaDownloadURL)
    }

    func openOllamaOrDownloadPage() {
        guard let url = Self.ollamaApplicationURL else {
            openOllamaDownloadPage()
            return
        }

        let configuration = NSWorkspace.OpenConfiguration()
        NSWorkspace.shared.openApplication(at: url, configuration: configuration) { _, error in
            if error != nil {
                NSWorkspace.shared.open(ModelManager.ollamaDownloadURL)
            }
        }
    }

    private func observeIncomingServiceURLs() {
        NotificationCenter.default.publisher(for: .qelvoraOpenURL)
            .compactMap { $0.object as? URL }
            .sink { [weak self] url in
                Task { @MainActor in
                    await self?.handleIncomingServiceURL(url)
                }
            }
            .store(in: &cancellables)
    }

    func connectOllama() async {
        if !modelManager.isOllamaAvailable { openOllamaOrDownloadPage() }
        guard isOllamaInstalled else { return }
        for delay in [0, 1, 2, 3] {
            if delay > 0 { try? await Task.sleep(for: .seconds(delay)) }
            if Task.isCancelled || modelManager.isOllamaAvailable { break }
            await modelManager.refreshInstalledModels()
        }
    }

    private static var ollamaApplicationURL: URL? {
        let fileManager = FileManager.default
        let candidates = [
            URL(fileURLWithPath: "/Applications/Ollama.app"),
            fileManager.homeDirectoryForCurrentUser
                .appendingPathComponent("Applications")
                .appendingPathComponent("Ollama.app")
        ]

        return candidates.first { fileManager.fileExists(atPath: $0.path) }
    }

    private func handleIncomingServiceURL(_ url: URL) async {
        guard url.scheme == "qelvora", url.host == "correct-file" else { return }
        // Consume the one-use file even if the current draft prevents opening it.
        await coordinator.receiveServiceText(ServiceHandoff.consume(url), sourceApplication: nil)
    }

    private func bridgeNestedObjectChanges() {
        modelManager.objectWillChange
            .sink { [weak self] _ in
                self?.objectWillChange.send()
            }
            .store(in: &cancellables)

        coordinator.objectWillChange
            .sink { [weak self] _ in
                self?.objectWillChange.send()
            }
            .store(in: &cancellables)

        hotkeyManager.objectWillChange
            .sink { [weak self] _ in
                self?.objectWillChange.send()
            }
            .store(in: &cancellables)
    }

    private func startPermissionMonitoring() {
        refreshAccessibilityPermission()

        NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)
            .sink { [weak self] _ in
                guard let self else { return }
                self.refreshAccessibilityPermission()
                if !self.modelManager.isReady && self.modelManager.downloadingModelName == nil {
                    Task { await self.modelManager.refreshInstalledModels() }
                }
            }
            .store(in: &cancellables)
    }
}

extension Notification.Name {
    static let qelvoraOpenURL = Notification.Name("io.qelvora.open-url")
    static let qelvoraCheckForUpdates = Notification.Name("io.qelvora.check-for-updates")
}

@MainActor
private final class TargetApplicationTracker {
    private var lastUserApplication: NSRunningApplication?
    private var activationObserver: NSObjectProtocol?

    init(
        workspace: NSWorkspace = .shared,
        notificationCenter: NotificationCenter = NSWorkspace.shared.notificationCenter
    ) {
        rememberIfUserApplication(workspace.frontmostApplication)

        activationObserver = notificationCenter.addObserver(
            forName: NSWorkspace.didActivateApplicationNotification,
            object: nil,
            queue: .main
        ) { [weak self] notification in
            Task { @MainActor in
                let application = notification.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication
                self?.rememberIfUserApplication(application)
            }
        }
    }

    func targetApplicationForCorrection() -> NSRunningApplication? {
        let frontmostApplication = NSWorkspace.shared.frontmostApplication

        if isUserApplication(frontmostApplication) {
            lastUserApplication = frontmostApplication
            return frontmostApplication
        }

        return lastUserApplication
    }

    private func rememberIfUserApplication(_ application: NSRunningApplication?) {
        guard isUserApplication(application) else {
            return
        }

        lastUserApplication = application
    }

    private func isUserApplication(_ application: NSRunningApplication?) -> Bool {
        guard let application else {
            return false
        }

        guard application.processIdentifier != NSRunningApplication.current.processIdentifier else {
            return false
        }

        if let bundleIdentifier = application.bundleIdentifier,
           bundleIdentifier == Bundle.main.bundleIdentifier {
            return false
        }

        return true
    }
}
