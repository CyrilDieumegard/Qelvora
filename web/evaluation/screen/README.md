# Does the text change during recognition or translation?

[English guide](https://qelvora.app/blog/translate-screenshot-mac-offline/#ocr-test) · [Guide en français](https://qelvora.app/fr/guides/traduire-capture-ecran-mac/#ocr-test) · [Recorded data](../../../site/data/mac-screen-translation-0.1.28.json)

We prepared [six English and six French lines](lines.json) with two literal details per line. Each line was rendered three times with Core Text, using Helvetica Neue, black on white, with a 16 pixel margin. One typographic unit maps to one bitmap pixel. The sizes of 10, 16 and 24 describe the font in the bitmap, not the height of an individual letter. Each image is a new rendering, never an enlargement of a previous bitmap. No screen, clipboard, document or personal message was accessed.

[Read.swift](Read.swift) uses the private `SelectionTextRecognizer.recognizeVisibleText` and `cleanedSelectionOCRText` code from [Qelvora 0.1.28](https://github.com/CyrilDieumegard/Qelvora/blob/v0.1.28/Qelvora/TextCapture/ScreenTextReader.swift). This is the step after cropping an area of the screen. The app compares two candidate reads with Vision, one at the original resolution and another scaled internally by 1.5. The runner only includes the recognizer and helper definitions at the end of the source file. It does not compile the code that requests screen access or takes a screenshot. It does not exercise selection capture, window scaling, the menu or the clipboard.

First we translated the 12 typed strings individually with `OllamaEngine.translate`. Then we translated the 36 recognized strings individually, in order by size and by input. Each request contained one string and a target language. Neither the prescribed details nor the other variant of the string was passed to the model. The OCR reads and the typed controls share the same translation settings. The outputs are the strings returned after the engine's processing. English inputs have a French target (temperature 0) and French inputs have an English target (0.1). Model outputs can change between runs.

## What is counted

- **Identical line** requires the entire OCR result to match the source in NFC, including punctuation and spaces. The recognizer replacing a curly apostrophe with a straight one is a mismatch here.
- **Both details** requires each predefined token verbatim, with matching case, bounded by the start or end of the string or a character other than a letter or number. A missing read or output fails the relevant check. A change from `07:40` to `07h40` can represent the same time but fails the literal test.
- **Meaning** needs a separate review. For example, `lift` became `escalier` even when the original string was given directly to the translation engine. The two details survived this mistranslation.
- The same 12 lines occur in each condition. These are deliberately short examples with specific identifiers on one Mac. They cannot predict recognition in a scan, a complex background, a different font or another language. There is no translation quality score.

An initial invocation under a restricted execution environment returned no text for any of the 36 images and reported a system access error. The published run used the working macOS Vision service on the same inputs. No missing cases were discarded from that run.

We also reran the procedure once on the same Mac using the instructions below. All 36 reads matched the first working run. One of 48 translation strings changed. For the typed French control `fr05`, “Place parcel Z02 in bin I1.” became “Place parcel Z02 in shelf I1.” The two details and the aggregate counts stayed the same. The JSON contains the first working run only. The replay adds no new independent examples.

## Check or repeat the experiment

The December 26, 2026 recording used macOS 26.6.2 (25G83), the Qelvora 0.1.28 engine, Ollama 0.40.26 and `qwen3:4b-instruct`, digest `0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0`. No new model is downloaded. A working local Vision service and the named model already installed in Ollama are required to repeat the experiment.

To check only the published data, run `node web/evaluation/screen/run.mjs score` with Node.js 22 or later from the repository root. For the full run on a Mac with the Swift toolchain, use the same working directory. The separate module caches prevent cross-framework definition conflicts.

```sh
set -eu
out="$(mktemp -d)"
screen=web/evaluation/screen
git archive v0.1.28 Qelvora/CorrectionEngine Qelvora/Models | tar -x -C "$out"
git show v0.1.28:Qelvora/TextCapture/ScreenTextReader.swift > "$out/reader.swift"
shasum -a 256 "$out/reader.swift" "$screen/lines.json"
cat "$screen/Read.swift" > "$out/Measure.swift"
sed -n '/^private struct SelectionTextRecognizer {$/,$p' "$out/reader.swift" >> "$out/Measure.swift"
swiftc -parse-as-library -module-cache-path "$out/swift-vision" "$out/Measure.swift" -o "$out/read"
swiftc -parse-as-library -module-cache-path "$out/swift-translation" "$out"/Qelvora/CorrectionEngine/*.swift "$out"/Qelvora/Models/*.swift web/evaluation/Run.swift -o "$out/run"
"$out/read" < "$screen/lines.json" > "$out/reads.json"
node "$screen/run.mjs" inputs "$out/reads.json" > "$out/requests.json"
"$out/run" < "$out/requests.json" > "$out/responses.json"
node "$screen/run.mjs" combine "$out/reads.json" "$out/responses.json" > "$out/results.json"
node "$screen/run.mjs" score "$out/results.json"
```

The SHA-256 digests should be `1f600683d669344f7bd397335b533f190f5e8329997ef16f7758f2fa3a9513e8` for the release reader and `3706b00214430ec0c69650804c336eb8ba10cbd04939f8b1eaec443b653a5ec1` for the fixture. A run with no reads on every image may signal an unavailable service. Check system errors before interpreting that case. The program retains missing reads as null and skips their translation requests. Inspect `"$out/results.json"` separately from the publication. The project license covers the fixture and the scripts. The operating system, fonts and model have their own licenses.
