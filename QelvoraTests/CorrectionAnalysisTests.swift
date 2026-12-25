import XCTest
@testable import Qelvora

final class CorrectionAnalysisTests: XCTestCase {
    func testReviewChecksWarnWhenNumbersLinksOrRecipientsChange() {
        XCTAssertNotNil(WritingChecks.warning(original: "Send 3.15", output: "Send 315"))
        XCTAssertNotNil(WritingChecks.warning(original: "Ref 55 at 8", output: "Ref 58 at 5"))
        XCTAssertNotNil(WritingChecks.warning(original: "https://example.com/path", output: "https://example.com/new"))
        XCTAssertNotNil(WritingChecks.warning(original: "hello@example.com", output: "new@example.com"))
        XCTAssertNotNil(WritingChecks.warning(original: "@person", output: "@reader"))
        XCTAssertNil(WritingChecks.warning(original: "Go to https://example.com", output: "See https://example.com."))
        XCTAssertNil(WritingChecks.warning(original: "Je vous envoi avant 14 h.", output: "Je vous envoie avant 14 h."))
    }

    func testEquivalentClockFormatsDoNotTriggerFalseWarnings() {
        XCTAssertNil(WritingChecks.warning(original: "À 14 h.", output: "At 2 p.m."))
        XCTAssertNil(WritingChecks.warning(original: "at 2 pm", output: "à 14 heures"))
        XCTAssertNil(WritingChecks.warning(original: "At 2:30 PM.", output: "À 14 h 30."))
        XCTAssertNil(WritingChecks.warning(original: "at 12 am", output: "à 0 h"))
        XCTAssertNil(WritingChecks.warning(original: "at 12 pm", output: "à 12 h"))
        XCTAssertNotNil(WritingChecks.warning(original: "At 2 pm", output: "At 2 am"))
        XCTAssertNotNil(WritingChecks.warning(original: "At 2 pm", output: "À 15 heures"))
        XCTAssertNotNil(WritingChecks.warning(original: "24 boxes at 2 pm", output: "42 boîtes à 14 h"))
    }

    func testCountsWordsFromCorrectedText() {
        let analysis = CorrectionAnalysis(
            sourceText: "je repousse le moment d'ecrire",
            correctedText: "Je repousse le moment d'écrire."
        )

        XCTAssertEqual(analysis.wordCount, 5)
    }

    func testDetectsFrenchSourceLanguage() {
        let analysis = CorrectionAnalysis(
            sourceText: "Bonjour à tous, je prépare une petite mise à jour du logiciel.",
            correctedText: "Bonjour à tous, je prépare une petite mise à jour du logiciel."
        )

        XCTAssertEqual(analysis.detectedLanguage?.code, "FR")
        XCTAssertEqual(analysis.detectedLanguage?.name, "French")
    }

    func testDetectsJapaneseSourceLanguage() {
        let analysis = CorrectionAnalysis(
            sourceText: "こんにちは、今日はとても良い日です。",
            correctedText: "こんにちは、今日はとても良い日です。"
        )

        XCTAssertEqual(analysis.detectedLanguage?.code, "JA")
        XCTAssertEqual(analysis.detectedLanguage?.name, "Japanese")
    }

    func testHighlightsChangedSourceWords() {
        let analysis = CorrectionAnalysis(
            sourceText: "on pourrait afficher les erreurs souligner",
            correctedText: "On pourrait afficher les erreurs soulignées"
        )

        XCTAssertEqual(analysis.correctionCount, 1)
        XCTAssertEqual(analysis.correctnessPercentage, 83)
        XCTAssertTrue(
            analysis.highlightedSourceRuns.contains {
                $0.text == "souligner" && $0.isError
            }
        )
    }

    func testDoesNotHighlightUnchangedWords() {
        let analysis = CorrectionAnalysis(
            sourceText: "Je suis aussi sec qu'un champ de blé.",
            correctedText: "Je suis aussi sec qu'un champ de blé."
        )

        XCTAssertEqual(analysis.correctionCount, 0)
        XCTAssertEqual(analysis.correctnessPercentage, 100)
        XCTAssertFalse(analysis.hasHighlightedErrors)
    }

    func testKeepsAccentCorrectionsVisible() {
        let analysis = CorrectionAnalysis(
            sourceText: "Je connais ca par coeur",
            correctedText: "Je connais ça par cœur"
        )

        XCTAssertEqual(analysis.correctionCount, 2)
        XCTAssertEqual(analysis.correctnessPercentage, 60)
        XCTAssertTrue(
            analysis.highlightedSourceRuns.contains {
                $0.text == "ca" && $0.isError
            }
        )
        XCTAssertTrue(
            analysis.highlightedSourceRuns.contains {
                $0.text == "coeur" && $0.isError
            }
        )
    }

    func testCountsInsertedGrammarCorrectionsInScore() {
        let analysis = CorrectionAnalysis(
            sourceText: "je sais pas",
            correctedText: "Je ne sais pas"
        )

        XCTAssertEqual(analysis.correctionCount, 1)
        XCTAssertEqual(analysis.correctnessPercentage, 67)
        XCTAssertFalse(analysis.hasHighlightedErrors)
    }
}
