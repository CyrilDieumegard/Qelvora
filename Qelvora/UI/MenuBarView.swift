import AppKit
import SwiftUI

struct MenuBarView: View {
    @EnvironmentObject private var state: AppState
    private var models: ModelManager { state.modelManager }
    private var busy: Bool { state.coordinator.isProcessing }

    var body: some View {
        VStack(alignment: .leading, spacing: 13) {
            HStack(spacing: 10) {
                QelvoraLogoMark(size: 36)
                Text(QelvoraRuntime.name).font(.system(size: 18, weight: .semibold))
                Spacer()
                switch state.coordinator.action {
                case .translate, .translateOriginal:
                    QelvoraStatusBadge(title: "Translating…", systemImage: "translate", tint: .accentColor)
                default:
                    ReadinessBadge(models: models, coordinator: state.coordinator)
                }
            }

            if !models.isReady && models.downloadingModelName == nil {
                VStack(alignment: .leading, spacing: 9) {
                    Text(models.statusMessage ?? "Checking your local writing model…")
                        .font(.callout)
                        .fixedSize(horizontal: false, vertical: true)
                    HStack {
                        Button("Set up Qelvora") { state.showSettingsWindow(tab: .setup) }
                            .buttonStyle(.borderedProminent)
                        RefreshModelsButton(models: models)
                    }
                }
                .padding(12)
                .background(Color.orange.opacity(0.09), in: RoundedRectangle(cornerRadius: 11))
            }

            VStack(spacing: 6) {
                Button { state.coordinator.showComposer() } label: {
                    row("Write or translate", symbol: "square.and.pencil", tip: "Type or paste", prominent: true)
                }
                .buttonStyle(.borderedProminent)
                action("Correct selection", symbol: "text.cursor",
                       tip: state.canControlComputer ? "Review first" : "Set up") {
                    guard state.canControlComputer else { state.showSettingsWindow(tab: .capture); return }
                    Task { await state.coordinator.correctSelection() }
                }
                action("Select screen area", symbol: "viewfinder",
                       tip: state.canCaptureScreen ? (QelvoraRuntime.isPreview || state.hotkeyManager.registrationError != nil ? "Capture" : state.hotkeyManager.hotkey.displayString) : "Set up") {
                    guard state.canCaptureScreen else { state.showSettingsWindow(tab: .capture); return }
                    Task { await state.coordinator.correctScreenRegion() }
                }
                Menu {
                    translationSource("Selected text", allowed: state.canControlComputer) { language in
                        await state.coordinator.translateSelection(to: language)
                    }
                    translationSource("Screen area", allowed: state.canCaptureScreen) { language in
                        await state.coordinator.translateScreenRegion(to: language)
                    }
                } label: {
                    row("Translate original", symbol: "character.bubble", tip: "Choose source")
                        .padding(.horizontal, 6)
                }
                .menuStyle(.borderlessButton)
                .frame(maxWidth: .infinity, minHeight: 34)
                .padding(.trailing, 8)
                .background(.quaternary.opacity(0.65), in: RoundedRectangle(cornerRadius: 7))
                .help("Translate a selection or screen area without correcting it first.")
            }
            .disabled(busy)
            if busy {
                Button("Stop") { state.coordinator.cancel() }
                    .keyboardShortcut(.cancelAction)
            }

            Divider()
            if let name = models.downloadingModelName {
                ModelProgressView(models: models, name: name)
            } else if !models.installedModels.isEmpty {
                HStack {
                    Text("Model").foregroundStyle(.secondary)
                    Spacer()
                    Picker("Active model", selection: Binding(
                        get: { models.selectedModelName },
                        set: { models.selectModel(named: $0) }
                    )) {
                        if !models.selectedModelIsInstalled {
                            Text("Select a model").tag(models.selectedModelName).disabled(true)
                        }
                        ForEach(models.installedModels) { model in
                            Text(model.displayName).tag(model.name)
                        }
                    }
                    .labelsHidden()
                    .frame(maxWidth: 205)
                    .disabled(busy || models.isRefreshing)
                    Button { state.showSettingsWindow(tab: .model) } label: {
                        Label("Manage models", systemImage: "slider.horizontal.3").labelStyle(.iconOnly)
                    }
                    .help("Manage local models")
                }
            }

            HStack {
                Button { state.showSettingsWindow(tab: .history) } label: {
                    Label(state.coordinator.keepsHistory ? "History on" : "History off",
                          systemImage: state.coordinator.keepsHistory ? "clock.arrow.circlepath" : "lock")
                }
                Spacer()
                Button("Start here") { state.showSettingsWindow(tab: .setup) }
            }
            .buttonStyle(.borderless)
            .font(.callout)
            .foregroundStyle(.secondary)

            Divider()
            HStack(spacing: 15) {
                Button { state.showSettingsWindow(tab: .general) } label: {
                    Label("Settings", systemImage: "gearshape")
                }
                .keyboardShortcut(",", modifiers: .command)
                if QelvoraRuntime.isPreview {
                    Text("Preview").foregroundStyle(.secondary)
                } else {
                    Button("Updates") { state.checkForUpdates() }
                }
                Spacer()
                Button("Quit") { NSApp.terminate(nil) }
                    .keyboardShortcut("q", modifiers: .command)
            }
            .buttonStyle(.borderless)
        }
        .frame(width: 326)
        .padding(16)
        .task {
            state.refreshAccessibilityPermission()
            if !models.isRefreshing && models.downloadingModelName == nil {
                await models.refreshInstalledModels()
            }
        }
    }

    @ViewBuilder
    private func translationSource(
        _ title: String, allowed: Bool, translate: @escaping @MainActor (TranslationLanguage) async -> Void
    ) -> some View {
        if allowed {
            Menu(title) {
                ForEach(TranslationLanguage.allCases) { language in
                    Button(language.promptName) { Task { await translate(language) } }
                }
            }
        } else {
            Button("\(title) · Set up…") { state.showSettingsWindow(tab: .capture) }
        }
    }

    private func action(_ title: String, symbol: String, tip: String, perform: @escaping () -> Void) -> some View {
        Button(action: perform) { row(title, symbol: symbol, tip: tip) }
            .buttonStyle(.bordered)
    }

    private func row(_ title: String, symbol: String, tip: String, prominent: Bool = false) -> some View {
        HStack(spacing: 10) {
            Image(systemName: symbol)
                .foregroundStyle(prominent ? Color.white : Color.accentColor)
                .frame(width: 20)
            Text(title).fontWeight(.medium)
            Spacer(minLength: 4)
            Text(tip)
                .foregroundStyle(prominent ? Color.white : Color.secondary)
                .font(.caption)
                .lineLimit(1)
                .truncationMode(.middle)
        }
        .frame(maxWidth: .infinity, minHeight: 30)
        .contentShape(Rectangle())
    }
}
