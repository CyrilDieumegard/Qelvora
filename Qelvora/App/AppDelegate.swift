import AppKit
import CoreServices
#if !QELVORA_PREVIEW
import Sparkle
#endif

enum QelvoraRuntime {
    // The optional local preview has its own preferences and never competes
    // with the installed app for macOS Services, Sparkle or the global hotkey.
    static let isPreview = Bundle.main.bundleIdentifier == "io.qelvora.Qelvora.Preview"
    static let name = isPreview ? "Qelvora Preview" : "Qelvora"

    static var isTestHost: Bool {
        #if DEBUG
        ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil || NSClassFromString("XCTestCase") != nil
        #else
        false
        #endif
    }
}

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
    @MainActor private(set) lazy var appState = AppState()
    @MainActor private lazy var serviceProvider = QelvoraServiceProvider { [weak self] text, source in
        Task { @MainActor in
            await self?.appState.coordinator.receiveServiceText(text, sourceApplication: source)
        }
    }
    #if !QELVORA_PREVIEW
    private lazy var updaterController = SPUStandardUpdaterController(
        startingUpdater: true,
        updaterDelegate: nil,
        userDriverDelegate: nil
    )
    #endif
    private var didRegisterServicesProvider = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        guard !QelvoraRuntime.isTestHost else { return }
        _ = appState
        guard !QelvoraRuntime.isPreview else { return }
        #if !QELVORA_PREVIEW
        _ = updaterController
        registerUpdateHandler()
        #endif
        registerURLHandler()
        prepareServicesRegistration()
    }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        guard !QelvoraRuntime.isTestHost else { return .terminateNow }
        return Self.terminationReply(for: appState.coordinator) {
            CorrectionResultPanel.confirmDiscard(quitting: true)
        }
    }

    static func terminationReply(
        for coordinator: CorrectionCoordinator, confirmDiscard: () -> Bool
    ) -> NSApplication.TerminateReply {
        if coordinator.hasUnsavedDraft && !confirmDiscard() { return .terminateCancel }
        coordinator.close()
        return .terminateNow
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        guard !QelvoraRuntime.isTestHost else { return false }
        if appState.coordinator.session != nil {
            CorrectionResultPanel.show(coordinator: appState.coordinator)
        } else {
            appState.showSettingsWindow(tab: .setup)
        }
        return true
    }

    private func registerURLHandler() {
        NSAppleEventManager.shared().setEventHandler(
            self,
            andSelector: #selector(handleGetURLEvent(_:withReplyEvent:)),
            forEventClass: AEEventClass(kInternetEventClass),
            andEventID: AEEventID(kAEGetURL)
        )
    }

    @objc private func handleGetURLEvent(
        _ event: NSAppleEventDescriptor,
        withReplyEvent replyEvent: NSAppleEventDescriptor
    ) {
        guard let urlString = event.paramDescriptor(forKeyword: keyDirectObject)?.stringValue,
              let url = URL(string: urlString) else {
            return
        }

        NotificationCenter.default.post(name: .qelvoraOpenURL, object: url)
    }

    #if !QELVORA_PREVIEW
    private func registerUpdateHandler() {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(checkForUpdates(_:)),
            name: .qelvoraCheckForUpdates,
            object: nil
        )
    }

    @objc private func checkForUpdates(_ sender: Any?) {
        updaterController.checkForUpdates(sender)
    }

    #endif

    @MainActor private func prepareServicesRegistration() {
        let bundleURL = Bundle.main.bundleURL
        let bundleVersion = Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "unknown"
        let defaultsKey = "lastServiceRegistrationRepairBuild"

        registerServicesProviderIfNeeded()
        guard UserDefaults.standard.string(forKey: defaultsKey) != bundleVersion else { return }

        DispatchQueue.global(qos: .utility).async {
            ServiceRegistrationRepair.repair(currentBundleURL: bundleURL)
            // Avoid child processes, filesystem writes and a pasteboard server
            // refresh on every launch. A manual repair is available in Settings.
            if UserServicesInstaller.shouldInstallOnLaunch(UserServicesInstaller.diagnostics()) {
                _ = UserServicesInstaller.installOrRefresh()
            }

            DispatchQueue.main.async { [weak self] in
                UserDefaults.standard.set(bundleVersion, forKey: defaultsKey)
                self?.registerServicesProviderIfNeeded()
            }
        }
    }

    @MainActor private func registerServicesProviderIfNeeded() {
        guard !didRegisterServicesProvider else {
            NSUpdateDynamicServices()
            return
        }

        let bundleURL = Bundle.main.bundleURL

        _ = LSRegisterURL(bundleURL as CFURL, true)
        NSApp.servicesProvider = serviceProvider
        NSUnregisterServicesProvider("Qelvora")
        NSRegisterServicesProvider(serviceProvider, "Qelvora")
        NSUpdateDynamicServices()
        didRegisterServicesProvider = true
    }
}

enum ServiceRegistrationRepair {
    private static let bundleIdentifier = "io.qelvora.Qelvora"
    private static let appName = "Qelvora.app"
    private static let lsregisterPath = "/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister"
    private static let pasteboardServerPath = "/System/Library/CoreServices/pbs"

    static func repair(currentBundleURL: URL, fileManager: FileManager = .default) {
        for staleURL in staleBundleURLs(currentBundleURL: currentBundleURL, fileManager: fileManager) {
            run(lsregisterPath, arguments: ["-u", staleURL.path])
        }

        run(lsregisterPath, arguments: ["-f", currentBundleURL.path])
        run(pasteboardServerPath, arguments: ["-flush"])
        run(pasteboardServerPath, arguments: ["-update"])
    }

    static func staleBundleURLs(currentBundleURL: URL, fileManager: FileManager = .default) -> [URL] {
        let currentPath = currentBundleURL.resolvingSymlinksInPath().standardizedFileURL.path
        var candidates: [URL] = []

        candidates.append(contentsOf: mountedQelvoraBundleURLs(fileManager: fileManager))

        [
            "/private/tmp/qelvora-derived/Build/Products/Debug/\(appName)",
            "/tmp/qelvora-derived/Build/Products/Debug/\(appName)",
            "/tmp/QelvoraDerivedData/Build/Products/Debug/\(appName)",
            "/tmp/qelvora-dmg-derived/Build/Products/Release/\(appName)"
        ].forEach { path in
            candidates.append(URL(fileURLWithPath: path))
        }

        var seen = Set<String>()

        return candidates.compactMap { candidateURL in
            let standardizedURL = candidateURL.resolvingSymlinksInPath().standardizedFileURL
            let path = standardizedURL.path

            guard path != currentPath,
                  seen.insert(path).inserted,
                  isQelvoraBundle(at: standardizedURL, fileManager: fileManager) else {
                return nil
            }

            return standardizedURL
        }
    }

    private static func mountedQelvoraBundleURLs(fileManager: FileManager) -> [URL] {
        let volumesURL = URL(fileURLWithPath: "/Volumes", isDirectory: true)

        guard let volumeURLs = try? fileManager.contentsOfDirectory(
            at: volumesURL,
            includingPropertiesForKeys: [.isDirectoryKey],
            options: [.skipsHiddenFiles]
        ) else {
            return []
        }

        return volumeURLs.map { volumeURL in
            volumeURL.appendingPathComponent(appName, isDirectory: true)
        }
    }

    private static func isQelvoraBundle(at url: URL, fileManager: FileManager) -> Bool {
        var isDirectory: ObjCBool = false

        guard fileManager.fileExists(atPath: url.path, isDirectory: &isDirectory),
              isDirectory.boolValue,
              let bundle = Bundle(url: url),
              bundle.bundleIdentifier == bundleIdentifier else {
            return false
        }

        return true
    }

    @discardableResult
    private static func run(_ launchPath: String, arguments: [String]) -> Bool {
        let process = Process()
        process.executableURL = URL(fileURLWithPath: launchPath)
        process.arguments = arguments

        do {
            try process.run()
            process.waitUntilExit()
            return process.terminationStatus == 0
        } catch {
            return false
        }
    }
}
