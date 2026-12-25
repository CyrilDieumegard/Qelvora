import AppKit
import SwiftUI

struct CorrectionHistoryView: View {
    @ObservedObject var coordinator: CorrectionCoordinator
    @State private var selectedApplicationID: String?
    @State private var confirmingClear = false

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            header

            Toggle(isOn: Binding(
                get: { coordinator.keepsHistory },
                set: { coordinator.setHistoryEnabled($0) }
            )) {
                Text("Save the last 20 corrections on this Mac")
                    .font(.system(size: 13, weight: .medium))
                Text(coordinator.keepsHistory
                     ? "Stores the draft, result and source app when available. Translations and setup examples are excluded."
                     : "New corrections won’t be saved. You can still review or delete earlier entries.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            .toggleStyle(.switch)
            .padding(12)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(.quaternary.opacity(0.4), in: RoundedRectangle(cornerRadius: 12))

            if coordinator.historyNeedsRecovery {
                Label("Saved history could not be read. New saves are paused to preserve your data. Clear history only if you want to discard those records.", systemImage: "exclamationmark.triangle")
                    .fixedSize(horizontal: false, vertical: true)
                    .foregroundStyle(.secondary)
                    .padding(12)
            } else if coordinator.historyItems.isEmpty {
                emptyHistoryCard
            } else {
                historyCard
            }
        }
    }

    private var header: some View {
        HStack(alignment: .top, spacing: 16) {
            VStack(alignment: .leading, spacing: 4) {
                Text("History")
                    .font(.system(size: 22, weight: .semibold))

                Text("Original and corrected versions stay local on this Mac.")
                    .font(.system(size: 12))
                    .foregroundStyle(.secondary)
            }

            Spacer()

            if !coordinator.historyItems.isEmpty {
                Picker("Application", selection: $selectedApplicationID) {
                    Text("All apps").tag(String?.none)

                    ForEach(sourceApplications) { application in
                        Text(application.name).tag(Optional(application.id))
                    }

                    if hasItemsWithoutApplication {
                        Text("Unknown app").tag(Optional(Self.unknownApplicationID))
                    }
                }
                .labelsHidden()
                .frame(width: 180)
            }

            if !coordinator.historyItems.isEmpty || coordinator.historyNeedsRecovery {
                Button(role: .destructive) {
                    confirmingClear = true
                } label: {
                    Label("Clear history", systemImage: "trash")
                }
                .buttonStyle(.bordered)
                .alert("Clear all saved corrections?", isPresented: $confirmingClear) {
                    Button("Cancel", role: .cancel) {}
                    Button("Clear all", role: .destructive) {
                        coordinator.clearHistory()
                        selectedApplicationID = nil
                    }
                } message: {
                    Text("This deletes the original and corrected texts for every app from Qelvora history.")
                }
            }
        }
    }

    private var historyCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Label(historyCountTitle, systemImage: "clock.arrow.circlepath")
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(.secondary)

            if filteredItems.isEmpty {
                Text("No corrections for this application.")
                    .font(.system(size: 13))
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, minHeight: 120)
            } else {
                VStack(alignment: .leading, spacing: 10) {
                    ForEach(filteredItems) { item in
                        historyRow(item)
                    }
                }
            }
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .topLeading)
        .background(Color(nsColor: .controlBackgroundColor), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .stroke(Color(nsColor: .separatorColor).opacity(0.55), lineWidth: 1)
        }
    }

    private func historyRow(_ item: CorrectionHistoryItem) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 8) {
                Label(item.sourceApplication?.name ?? "Unknown app", systemImage: "app")
                    .font(.system(size: 12, weight: .semibold))
                    .lineLimit(1)

                Label(item.mode.title, systemImage: item.mode.systemImage)
                    .font(.caption)
                    .foregroundStyle(.secondary)

                Text("\(item.wordCount) \(item.wordCount == 1 ? "word" : "words")")
                    .font(.caption)
                    .foregroundStyle(.secondary)

                if item.correctionCount > 0 {
                    Text("\(item.correctionCount) \(item.correctionCount == 1 ? "change" : "changes")")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.red)
                }

                Spacer()

                Text(item.date.formatted(date: .abbreviated, time: .shortened))
                    .font(.caption)
                    .foregroundStyle(.tertiary)

                Button(role: .destructive) {
                    coordinator.removeHistoryItem(id: item.id)
                    if filteredItems.isEmpty { selectedApplicationID = nil }
                } label: {
                    Label("Remove from history", systemImage: "trash").labelStyle(.iconOnly)
                }
                .buttonStyle(.borderless)
                .help("Remove this correction")
            }

            HStack(alignment: .top, spacing: 10) {
                versionCard(
                    title: "Original",
                    text: item.sourceText,
                    tint: .orange,
                    copyLabel: "Copy original",
                    reuseLabel: "Reuse original"
                ) {
                    coordinator.showComposer(initialText: item.sourceText)
                }

                Image(systemName: "arrow.right")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(.tertiary)
                    .padding(.top, 34)

                versionCard(
                    title: "Corrected",
                    text: item.correctedText,
                    tint: .green,
                    copyLabel: "Copy corrected",
                    reuseLabel: "Reuse corrected"
                ) {
                    coordinator.showComposer(initialText: item.correctedText)
                }
            }
        }
        .padding(12)
        .background(Color(nsColor: .windowBackgroundColor), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .stroke(Color(nsColor: .separatorColor).opacity(0.55), lineWidth: 1)
        }
    }

    private func versionCard(
        title: String,
        text: String,
        tint: Color,
        copyLabel: String,
        reuseLabel: String,
        onReuse: @escaping () -> Void
    ) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(title)
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(tint)

                Spacer()

                Button {
                    copyToPasteboard(text)
                } label: {
                    Label("Copy", systemImage: "doc.on.doc")
                }
                .buttonStyle(.borderless)
                .controlSize(.small)
                .help(copyLabel)

                Button(action: onReuse) {
                    Label("Reuse", systemImage: "arrow.uturn.left")
                }
                .buttonStyle(.borderless)
                .controlSize(.small)
                .help(reuseLabel)
            }

            Text(text)
                .font(.system(size: 13))
                .lineLimit(5)
                .textSelection(.enabled)
                .frame(maxWidth: .infinity, minHeight: 48, alignment: .topLeading)
        }
        .padding(10)
        .frame(maxWidth: .infinity, alignment: .topLeading)
        .background(tint.opacity(0.07), in: RoundedRectangle(cornerRadius: 8, style: .continuous))
    }

    private var emptyHistoryCard: some View {
        VStack(spacing: 12) {
            Image(systemName: "clock.badge.questionmark")
                .font(.system(size: 32, weight: .semibold))
                .foregroundStyle(.secondary)

            Text("No saved corrections")
                .font(.system(size: 16, weight: .semibold))

            Text(coordinator.keepsHistory ? "Make a correction in Write or from a selection to see it here." : "History is off. You can use every writing feature without saving drafts.")
                .font(.caption)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity, minHeight: 210)
        .background(Color(nsColor: .controlBackgroundColor), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .stroke(Color(nsColor: .separatorColor).opacity(0.55), lineWidth: 1)
        }
    }

    private var sourceApplications: [CorrectionSourceApplication] {
        let uniqueApplications = Dictionary(
            coordinator.historyItems.compactMap(\.sourceApplication).map { ($0.id, $0) },
            uniquingKeysWith: { first, _ in first }
        )

        return uniqueApplications.values.sorted {
            $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending
        }
    }

    private var hasItemsWithoutApplication: Bool {
        coordinator.historyItems.contains { $0.sourceApplication == nil }
    }

    private var filteredItems: [CorrectionHistoryItem] {
        guard let selectedApplicationID else {
            return coordinator.historyItems
        }

        if selectedApplicationID == Self.unknownApplicationID {
            return coordinator.historyItems.filter { $0.sourceApplication == nil }
        }

        return coordinator.historyItems.filter { $0.sourceApplication?.id == selectedApplicationID }
    }

    private var historyCountTitle: String {
        if selectedApplicationID == nil {
            return "\(coordinator.historyItems.count) recent corrections"
        }

        return "\(filteredItems.count) of \(coordinator.historyItems.count) recent corrections"
    }

    private func copyToPasteboard(_ text: String) {
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(text, forType: .string)
    }

    private static let unknownApplicationID = "io.qelvora.history.unknown-application"
}
