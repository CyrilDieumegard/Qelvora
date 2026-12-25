import SwiftUI

struct ModelPickerView: View {
    @EnvironmentObject private var appState: AppState
    @State private var customModelName = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if !appState.modelManager.isOllamaAvailable {
                ollamaSetupNotice
            }

            HStack {
                ReadinessBadge(models: appState.modelManager, coordinator: appState.coordinator)
                Spacer()
                RefreshModelsButton(models: appState.modelManager)
            }
            if let name = appState.modelManager.downloadingModelName {
                ModelProgressView(models: appState.modelManager, name: name)
            }
            Picker("Active model", selection: modelSelection) {
                ForEach(appState.modelManager.availableModels) { model in
                    Text(model.menuTitle(installedModelNames: appState.modelManager.installedModelNames)).tag(model.name)
                }
            }
            .disabled(appState.modelManager.downloadingModelName != nil || appState.coordinator.isProcessing)

            Text("\(appState.modelManager.hardwareSummary) · Download sizes are estimates and can vary with the Ollama version.")
                .font(.caption)
                .foregroundStyle(.secondary)

            HStack(spacing: 8) {
                TextField("Custom Ollama model, e.g. llama3.1:8b", text: $customModelName)
                    .textFieldStyle(.roundedBorder)

                Button("Use") {
                    if appState.modelManager.addCustomModel(named: customModelName) { customModelName = "" }
                }
                .disabled(customModelName.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || appState.modelManager.downloadingModelName != nil || appState.coordinator.isProcessing)
            }

            Divider()

            ForEach(appState.modelManager.availableModels) { model in
                HStack(spacing: 12) {
                    VStack(alignment: .leading, spacing: 2) {
                        HStack(spacing: 6) {
                            Text(model.displayName)
                                .font(.system(size: 13, weight: .medium))
                            if model.name == appState.modelManager.selectedModelName && appState.modelManager.isReady {
                                Text("Active").font(.caption.weight(.semibold)).foregroundStyle(Color.accentColor)
                            } else if model.name == appState.modelManager.recommendedModel?.name {
                                Text("Suggested").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                            }
                        }
                        Text(model.detail)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }

                    Spacer()

                    if appState.modelManager.installedModelNames.contains(model.name) {
                        if model.name == appState.modelManager.selectedModelName {
                            Label("Installed", systemImage: "checkmark.circle")
                                .font(.caption.weight(.semibold))
                                .foregroundStyle(.green)
                        } else {
                            Button("Use") { appState.modelManager.selectModel(named: model.name) }
                                .accessibilityLabel("Use \(model.displayName)")
                                .disabled(appState.modelManager.downloadingModelName != nil || appState.coordinator.isProcessing)
                        }
                    } else if model.isDownloadable {
                        if let size = model.downloadSize {
                            Text(size).font(.caption).foregroundStyle(.secondary)
                        }
                        Button {
                            Task {
                                await appState.modelManager.download(model: model)
                            }
                        } label: {
                            Label("Download", systemImage: "arrow.down.circle")
                        }
                        .disabled(appState.modelManager.downloadingModelName != nil || !appState.modelManager.isOllamaAvailable || appState.coordinator.isProcessing)
                    } else {
                        Text("Custom")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(.secondary)
                    }
                }
                .padding(.vertical, 2)
            }

            if let statusMessage = appState.modelManager.statusMessage {
                Text(statusMessage)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
        }
    }

    private var ollamaSetupNotice: some View {
        VStack(alignment: .leading, spacing: 10) {
            Label("Ollama is required", systemImage: "exclamationmark.triangle.fill")
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(.orange)

            Text("Install Ollama, launch it once, then refresh Qelvora. Model downloads use the local Ollama API on localhost:11434.")
                .font(.caption)
                .foregroundStyle(.secondary)

            HStack(spacing: 8) {
                Button {
                    appState.openOllamaDownloadPage()
                } label: {
                    Label("Download Ollama", systemImage: "arrow.down.circle")
                }
                .buttonStyle(.borderedProminent)

                Button {
                    Task { await appState.connectOllama() }
                } label: {
                    Label("Open Ollama", systemImage: "play.circle")
                }


            }
            .controlSize(.small)
        }
        .padding(12)
        .background(Color.orange.opacity(0.12), in: RoundedRectangle(cornerRadius: 10))
    }

    private var modelSelection: Binding<String> {
        Binding(
            get: { appState.modelManager.selectedModelName },
            set: { appState.modelManager.selectModel(named: $0) }
        )
    }
}
