import AppKit
import SwiftUI

struct WritingSessionView: View {
    @ObservedObject var coordinator: CorrectionCoordinator
    @ObservedObject var models: ModelManager
    @State private var copyState: String?
    @State private var copyReset: Task<Void, Never>?
    @FocusState private var editing: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            if let session = coordinator.session {
                header(session)
                if let result = session.output {
                    review(session, result: result)
                } else {
                    editor
                }
                if case .failed(let message) = coordinator.status {
                    notice(message, symbol: "exclamationmark.triangle.fill", color: .orange)
                } else if let note = session.note {
                    notice(note, symbol: "checkmark.circle.fill", color: .green)
                } else if let warning = session.reviewWarning, !coordinator.isProcessing {
                    notice(warning, symbol: "exclamationmark.triangle.fill", color: .orange)
                } else if !models.isReady && !coordinator.isProcessing {
                    notice(models.statusMessage ?? models.readiness.title, symbol: models.readiness.symbol, color: .orange)
                }
                controls(session)
            }
        }
        .padding(20)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .background(Color(nsColor: .windowBackgroundColor))
        .onAppear { editing = coordinator.session?.output == nil && !coordinator.isProcessing }
        .onChange(of: coordinator.session?.output) {
            editing = coordinator.session?.output == nil && !coordinator.isProcessing
            copyState = nil
        }
        .onChange(of: coordinator.isProcessing) {
            if !coordinator.isProcessing && coordinator.session?.output == nil { editing = true }
        }
        .onDisappear { copyReset?.cancel() }
        .onExitCommand {
            if coordinator.isProcessing { coordinator.cancel() } else { CorrectionResultPanel.requestClose() }
        }
    }

    private func header(_ session: WritingSession) -> some View {
        HStack(spacing: 12) {
            QelvoraLogoMark(size: 38)
            VStack(alignment: .leading, spacing: 2) {
                Text(title(session))
                    .font(.system(size: 18, weight: .semibold))
                Text(subtitle(session))
                    .font(.callout)
                    .lineLimit(1)
                    .truncationMode(.middle)
                    .foregroundStyle(.secondary)
            }
            Spacer()
            if session.output == nil && !coordinator.isProcessing {
                Picker("Writing mode", selection: $coordinator.selectedMode) {
                    ForEach(CorrectionMode.allCases) { mode in
                        Label(mode.title, systemImage: mode.systemImage).tag(mode)
                    }
                }
                .labelsHidden()
                .fixedSize()
                .help(coordinator.selectedMode.description)
            } else if session.output != nil, !coordinator.isProcessing {
                Button {
                    coordinator.editOriginal()
                } label: {
                    Label("Edit original", systemImage: "square.and.pencil")
                }
                .keyboardShortcut("e", modifiers: .command)
            }
        }
    }

    private var editor: some View {
        VStack(alignment: .leading, spacing: 9) {
            Text(editorDescription)
                .font(.callout)
                .foregroundStyle(.secondary)
            ZStack(alignment: .topLeading) {
                TextEditor(text: $coordinator.draftText)
                    .font(.system(size: 16))
                    .lineSpacing(4)
                    .scrollContentBackground(.hidden)
                    .accessibilityLabel("Your draft")
                    .focused($editing)
                    .disabled(coordinator.isProcessing)
                if coordinator.draftText.isEmpty {
                    Text("Type or paste your text here…")
                        .font(.system(size: 16))
                        .foregroundStyle(.secondary)
                        .padding(.leading, 6)
                        .allowsHitTesting(false)
                }
            }
            .padding(12)
            .background(Color(nsColor: .textBackgroundColor), in: RoundedRectangle(cornerRadius: 10))
            .overlay {
                RoundedRectangle(cornerRadius: 10)
                    .stroke(editing ? Color.accentColor.opacity(0.8) : Color(nsColor: .separatorColor), lineWidth: 1)
            }
            HStack {
                Text(wordCount(coordinator.draftText))
                Spacer()
                Text(coordinator.keepsHistory && !coordinator.historyNeedsRecovery && (coordinator.session?.isExample != true || coordinator.hasUnsavedDraft)
                    ? "Corrections saved on this Mac" : "History off for this draft")
            }
            .font(.caption)
            .foregroundStyle(.secondary)
        }
    }

    private func review(_ session: WritingSession, result: String) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            if let translation = session.translation {
                let sourceTitle = session.mode == .correction ? "Corrected text" : "Rewritten text"
                passage(translation.usesOriginal ? "Original" : sourceTitle, text: Text(session.translationInput))
                passage(translation.language.promptName, text: Text(result), primary: true)
            } else if let analysis = session.analysis {
                let original = analysis.highlightedSourceRuns.isEmpty
                    ? Text(session.original) : highlighted(analysis.highlightedSourceRuns)
                let label = session.isScreenText ? "Screen text" : "Original"
                passage(label, text: original, detail: analysis.detectedLanguage?.name)
                let edited = analysis.highlightedResultRuns.isEmpty
                    ? Text(result) : highlighted(analysis.highlightedResultRuns, isResult: true)
                passage(session.mode == .correction ? "Corrected" : "Rewritten",
                        text: edited, detail: changeDescription(session, result: result), primary: true)
            }
        }
    }

    private func passage(_ title: String, text: Text, detail: String? = nil, primary: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: 7) {
            HStack {
                Text(title).fontWeight(.semibold)
                Spacer()
                if let detail { Text(detail).foregroundStyle(.secondary) }
            }
            .font(.callout)
            ScrollView {
                text.font(.system(size: 16))
                    .lineSpacing(3)
                    .textSelection(.enabled)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .padding(13)
        .background(primary ? Color.accentColor.opacity(0.075) : Color(nsColor: .textBackgroundColor),
                    in: RoundedRectangle(cornerRadius: 10))
        .overlay { RoundedRectangle(cornerRadius: 10).stroke(primary ? Color.accentColor.opacity(0.35) : Color(nsColor: .separatorColor)) }
    }

    private func highlighted(_ runs: [CorrectionHighlightRun], isResult: Bool = false) -> Text {
        var content = AttributedString()
        for run in runs {
            var part = AttributedString(run.text)
            if run.isError {
                if isResult { part.inlinePresentationIntent = .stronglyEmphasized }
                else { part.underlineStyle = .single }
                part.backgroundColor = (isResult ? Color.accentColor : Color.orange).opacity(0.20)
            }
            content += part
        }
        return Text(content)
    }

    private func notice(_ message: String, symbol: String, color: Color) -> some View {
        HStack(spacing: 8) {
            Image(systemName: symbol).foregroundStyle(color).accessibilityHidden(true)
            Text(message).font(.callout).lineLimit(3).help(message)
            Spacer()
            if coordinator.needsCapturePermission {
                Button("Capture settings") { coordinator.onOpenCaptureSettings?() }
            } else if !models.isReady {
                Button("Set up") { coordinator.onOpenSetup?() }
            }
        }
    }

    private func controls(_ session: WritingSession) -> some View {
        HStack(spacing: 10) {
            if coordinator.isProcessing {
                ProgressView().controlSize(.small)
                Text(workingLabel).foregroundStyle(.secondary)
                Spacer()
                Button("Stop") { coordinator.cancel() }
                    .keyboardShortcut(.cancelAction)
            } else {
                if session.translation != nil {
                    Button {
                        coordinator.backToCorrection()
                    } label: {
                        let reviewTitle = session.mode == .correction ? "Correction" : "Rewrite"
                        Label(session.corrected == nil ? "Draft" : reviewTitle, systemImage: "chevron.backward")
                    }
                }
                translationMenu(session)
                Spacer()
                if let output = session.output {
                    if session.canReplace {
                        Button("Replace selection") {
                            Task { await coordinator.replaceReviewedSelection() }
                        }
                        .help("Replace only the original selection, if it is still selected.")
                    }
                    Button {
                        copyReset?.cancel()
                        NSPasteboard.general.clearContents()
                        copyState = NSPasteboard.general.setString(output, forType: .string) ? "Copied" : "Try again"
                        copyReset = Task { @MainActor in
                            try? await Task.sleep(for: .seconds(2))
                            if !Task.isCancelled { copyState = nil }
                        }
                    } label: {
                        Label(copyState ?? "Copy", systemImage: copyState == "Copied" ? "checkmark" : "doc.on.doc")
                    }
                    .buttonStyle(.borderedProminent)
                    .keyboardShortcut(.return, modifiers: .command)
                } else {
                    Button {
                        Task { await coordinator.run(.rewrite(coordinator.selectedMode)) }
                    } label: {
                        Label(coordinator.selectedMode.title, systemImage: coordinator.selectedMode.systemImage)
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(draftIsEmpty)
                    .keyboardShortcut(.return, modifiers: .command)
                }
            }
        }
        .controlSize(session.translation != nil && session.canReplace ? .regular : .large)
    }

    private func translationMenu(_ session: WritingSession) -> some View {
        Menu {
            if session.corrected != nil {
                Menu(session.mode == .correction ? "Translate corrected text" : "Translate rewritten text") {
                    languages(original: false)
                }
                Menu("Translate original") { languages(original: true) }
            } else {
                languages(original: true)
            }
        } label: {
            Label(session.corrected == nil ? "Translate original" : "Translate", systemImage: "translate")
        }
        .fixedSize()
        .disabled(draftIsEmpty && session.output == nil)
    }

    private func languages(original: Bool) -> some View {
        ForEach(TranslationLanguage.allCases) { language in
            Button(language.promptName) {
                Task { await coordinator.run(original ? .translateOriginal(language) : .translate(language)) }
            }
        }
    }

    private var draftIsEmpty: Bool {
        coordinator.draftText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    private var editorDescription: String {
        switch coordinator.action {
        case .rewrite(let mode): mode.description
        case .translate, .translateOriginal: "Translating the original text without rewriting it."
        case nil: coordinator.selectedMode.description
        }
    }

    private var workingLabel: String {
        switch coordinator.action {
        case .translateOriginal(let language): "Translating original to \(language.promptName)…"
        case .translate(let language): "Translating to \(language.promptName)…"
        case .rewrite(let mode): mode == .correction ? "Correcting on this Mac…" : "Rewriting on this Mac…"
        case nil: coordinator.status.menuTitle
        }
    }

    private func title(_ session: WritingSession) -> String {
        if session.translation != nil { return "Translation" }
        if session.corrected != nil { return session.mode == .correction ? "Review correction" : "Review rewrite" }
        return session.isScreenText ? "Screen text" : "Write"
    }

    private func subtitle(_ session: WritingSession) -> String {
        if let model = session.model { return "Local · \(model)" }
        return models.isReady ? "Local · \(models.selectedModelDisplayName)" : models.readiness.title
    }

    private func changeDescription(_ session: WritingSession, result: String) -> String {
        if session.original == result { return "No changes" }
        guard let analysis = session.analysis, analysis.correctionCount > 0 else { return wordCount(result) }
        let n = analysis.correctionCount
        return "\(n) word \(n == 1 ? "change" : "changes")"
    }

    private func wordCount(_ text: String) -> String {
        let count = CorrectionAnalysis.wordCount(in: text)
        return "\(count) \(count == 1 ? "word" : "words")"
    }
}
