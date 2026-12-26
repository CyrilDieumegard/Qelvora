# Reproduce the bilingual writing sample

The [English results](https://qelvora.app/blog/qwen3-4b-proofreading-test/) and [French results](https://qelvora.app/fr/guides/test-correction-qwen3-4b/) use [one recorded run](../../site/data/qwen3-4b-qelvora-0.1.28.json). `cases.json` contains synthetic inputs and the correction references prepared before the run. The four translations have no reference and do not enter the count.

The December 26, 2026 run (Europe/Zurich) used Qelvora 0.1.28, macOS 26.6.2, Ollama 0.40.26 and `qwen3:4b-instruct`, digest `0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0`. The engine and model files came from [the release](https://github.com/CyrilDieumegard/Qelvora/tree/v0.1.28/Qelvora). The runner calls `OllamaEngine` once per input. It uses the app’s native prompts, response checks and cleanup. Temperature is 0 for correction and translation into French, 0.1 for translation into English. The run does not exercise the UI or OCR.

From the root of a current clone on a Mac with the Swift toolchain, Node.js and Ollama running locally, verify the installed model with `ollama list`. The runner does not download anything. To pin the engine while keeping the current runner, export the model and engine sources from the release into a temporary directory.

```sh
out="$(mktemp -d)"
git archive v0.1.28 Qelvora/CorrectionEngine Qelvora/Models | tar -x -C "$out"
swiftc -parse-as-library "$out"/Qelvora/CorrectionEngine/*.swift "$out"/Qelvora/Models/*.swift web/evaluation/Run.swift -o "$out/run"
"$out/run" < web/evaluation/cases.json > "$out/my-results.json"
node web/evaluation/score.mjs "$out/my-results.json"
node web/evaluation/score.mjs site/data/qwen3-4b-qelvora-0.1.28.json
```

The first count requires identical strings. The second isolates cases that differ only in the use of curly or straight apostrophes. Other differences and errors are printed for review. This is a small illustration of possible edits, including an unwanted language switch. It does not establish general accuracy or a ranking. Keep new runs separate from the published recording.

## Follow-up on the same four mixed-language cases

After the initial run, we tested whether separating the two languages helped with the translation in `mix1`. With the same runner still available in `$out`, generate the eight input sentences from the original cases. Run each sentence separately and compare the joined outputs with the reference for the corresponding original message. The join preserves its original separator.

```sh
node web/evaluation/split.mjs > "$out/split.json"
"$out/run" < "$out/split.json" > "$out/split-results.json"
node web/evaluation/split.mjs "$out/split-results.json"
node web/evaluation/split.mjs site/data/qwen3-4b-split-0.1.28.json
```

In the [recorded follow-up](../../site/data/qwen3-4b-split-0.1.28.json), eight sentences and four rejoined messages matched exactly. The follow-up reuses the initial cases. It is excluded from the original count.
