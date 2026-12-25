import SwiftUI

struct SetupView: View {
    @EnvironmentObject private var state: AppState
    @State private var french = false
    @State private var connecting = false
    private var models: ModelManager { state.modelManager }

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            VStack(alignment: .leading, spacing: 5) {
                Text(state.hasCompletedFirstDraft ? "Your writing setup" : "Make your first correction")
                    .font(.title2.weight(.semibold))
                Text("Start with a sample. You can write and translate without giving access to other apps.")
                    .foregroundStyle(.secondary)
            }
            HStack(alignment: .top, spacing: 18) {
                VStack(alignment: .leading, spacing: 16) {
                    connection
                    Divider()
                    model
                }
                .padding(18)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color(nsColor: .controlBackgroundColor), in: RoundedRectangle(cornerRadius: 14))
                .overlay { RoundedRectangle(cornerRadius: 14).stroke(.separator) }

                sample.frame(maxWidth: .infinity, alignment: .topLeading)
            }
            HStack(spacing: 16) {
                Image(systemName: "viewfinder").font(.title2).foregroundStyle(.secondary)
                VStack(alignment: .leading, spacing: 4) {
                    Text("Use text from other apps").font(.headline)
                    Text(captureHint)
                        .font(.callout)
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
                Spacer()
                Button("Capture settings") { state.selectedSettingsTab = .capture }
            }
            .padding(.horizontal, 2)
            Divider()
            HStack {
                Label(state.coordinator.keepsHistory
                      ? "Saving the 20 most recent corrections on this Mac."
                      : "History is off. New drafts won’t be saved.", systemImage: "lock")
                    .foregroundStyle(.secondary).font(.callout)
                Spacer()
                Button("Manage history") { state.selectedSettingsTab = .history }.buttonStyle(.link)
            }
        }
        .task {
            if !models.isReady && !models.isRefreshing { await models.refreshInstalledModels() }
        }
    }

    private var captureHint: String {
        if QelvoraRuntime.isPreview {
            return "Select screen area reads text in an image. This preview leaves your installed app’s shortcut and Services unchanged."
        }
        if let conflict = state.hotkeyManager.registrationError {
            return "\(conflict) Use Select screen area from the menu or change your shortcut in General."
        }
        return "Accessibility reads selected text. Press \(state.hotkeyManager.hotkey.displayString) to draw an area with Screen Recording. Writing here needs neither permission."
    }

    private var connection: some View {
        VStack(alignment: .leading, spacing: 8) {
            step(1, "Ollama", done: models.isOllamaAvailable)
            if models.isOllamaAvailable {
                HStack {
                    Text("Connected on this Mac").foregroundStyle(.secondary)
                    Spacer()
                    RefreshModelsButton(models: models)
                }
            } else if models.isRefreshing || connecting {
                HStack {
                    ProgressView().controlSize(.small)
                    Text("Looking for Ollama on this Mac…").foregroundStyle(.secondary)
                }
            } else {
                Text("Ollama runs the model that checks your writing. Open it once, then return here.")
                    .foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                HStack {
                    Button(state.isOllamaInstalled ? "Open Ollama" : "Get Ollama for Mac") {
                        connecting = true
                        Task {
                            await state.connectOllama()
                            connecting = false
                        }
                    }
                    .buttonStyle(.borderedProminent)
                    RefreshModelsButton(models: models)
                }
            }
        }
    }

    private var model: some View {
        VStack(alignment: .leading, spacing: 9) {
            step(2, "Local writing model", done: models.isReady)
            if let downloading = models.downloadingModelName {
                ModelProgressView(models: models, name: downloading)
            } else {
                if !models.installedModels.isEmpty {
                    Picker("Installed model", selection: Binding(
                        get: { models.selectedModelName },
                        set: { models.selectModel(named: $0) }
                    )) {
                        if !models.selectedModelIsInstalled {
                            Text("Choose an installed model").tag(models.selectedModelName).disabled(true)
                        }
                        ForEach(models.installedModels) { model in Text(model.displayName).tag(model.name) }
                    }
                    .labelsHidden()
                    .disabled(models.isRefreshing || state.coordinator.isProcessing)
                }
                if !models.isReady, let recommendation = models.recommendedModel,
                   !models.installedModelNames.contains(recommendation.name) {
                    Text("\(recommendation.displayName) · \(recommendation.downloadSize ?? "See model details")")
                        .font(.callout.weight(.medium))
                    Button {
                        Task { await models.download(model: recommendation) }
                    } label: {
                        Label("Download model", systemImage: "arrow.down.circle")
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(!models.isOllamaAvailable || models.isRefreshing || state.coordinator.isProcessing)
                }
                Text(models.isReady ? "Ready for writing · \(models.hardwareSummary)" :
                     (models.isOllamaAvailable ? models.statusMessage ?? models.readiness.title : "Already have a model? It will appear when Ollama connects."))
                    .font(.callout)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                Button("All models and downloads") { state.selectedSettingsTab = .model }.buttonStyle(.link)
            }
        }
    }

    private var example: String {
        french ? "Je vous envoi les documents avant 14 h." : "The meeting start at 2 pm. Please bring your notes."
    }

    private var sample: some View {
        VStack(alignment: .leading, spacing: 15) {
            step(3, "Try a draft", done: state.hasCompletedFirstDraft)
            Picker("Sample language", selection: $french) {
                Text("English").tag(false)
                Text("Français").tag(true)
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            Text(example)
                .font(.system(size: 18, weight: .medium))
                .lineSpacing(3)
                .frame(maxWidth: .infinity, minHeight: 68, alignment: .topLeading)
                .padding(12)
                .background(Color(nsColor: .textBackgroundColor), in: RoundedRectangle(cornerRadius: 9))
            HStack {
                Button {
                    Task {
                        await state.coordinator.correctTypedText(example, mode: .correction, isExample: true)
                    }
                } label: {
                    Label("Correct sample", systemImage: "wand.and.stars")
                }
                .buttonStyle(.borderedProminent)
                .keyboardShortcut(.return, modifiers: .command)
                .disabled(!models.isReady || state.coordinator.isProcessing)
                Button("Write my own") { state.coordinator.showComposer() }
                    .disabled(state.coordinator.isProcessing)
            }
            Text("The sample runs on your selected model and stays out of history. Choose Translate in the result to try another language.")
                .font(.callout)
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(18)
        .background(Color.accentColor.opacity(0.075), in: RoundedRectangle(cornerRadius: 14))
        .overlay { RoundedRectangle(cornerRadius: 14).stroke(Color.accentColor.opacity(0.25)) }
    }

    private func step(_ number: Int, _ title: String, done: Bool) -> some View {
        HStack(spacing: 8) {
            Image(systemName: done ? "checkmark.circle.fill" : "\(number).circle.fill")
                .font(.title2)
                .foregroundStyle(done ? .green : Color.accentColor)
                .accessibilityHidden(true)
            Text(title).font(.headline)
        }
        .accessibilityElement(children: .combine)
        .accessibilityValue(done ? "Complete" : "Step \(number)")
    }
}

struct RefreshModelsButton: View {
    @ObservedObject var models: ModelManager

    var body: some View {
        Button {
            Task { await models.refreshInstalledModels() }
        } label: { Label("Refresh", systemImage: "arrow.clockwise") }
            .disabled(models.isRefreshing || models.downloadingModelName != nil)
    }
}

struct ModelProgressView: View {
    @ObservedObject var models: ModelManager
    let name: String

    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            HStack {
                Text(name).lineLimit(1).truncationMode(.middle)
                Spacer()
                Button("Stop") { models.cancelDownload() }
                    .controlSize(.small)
            }
            ProgressView(value: models.downloadProgress?.fraction)
                .progressViewStyle(.linear)
            Text(models.downloadProgress?.message ?? "Starting download…")
                .font(.caption).foregroundStyle(.secondary)
        }
    }
}

struct ReadinessBadge: View {
    @ObservedObject var models: ModelManager
    @ObservedObject var coordinator: CorrectionCoordinator

    var body: some View {
        if coordinator.isProcessing {
            QelvoraStatusBadge(title: coordinator.status.menuTitle,
                               systemImage: coordinator.status.systemImageName, tint: .accentColor)
        } else {
            QelvoraStatusBadge(title: models.readiness.title, systemImage: models.readiness.symbol,
                               tint: models.isReady ? .green : .orange)
        }
    }
}
