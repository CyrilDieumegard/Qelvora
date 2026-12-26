# Reproduce the bilingual writing sample

The [English results](https://qelvora.app/blog/qwen3-4b-proofreading-test/) and [French results](https://qelvora.app/fr/guides/test-correction-qwen3-4b/) use [one recorded run](../../site/data/qwen3-4b-qelvora-0.1.28.json). `cases.json` contains synthetic inputs and the correction references prepared before the run. The four translations have no reference and do not enter the count.

The December 26, 2026 run (Europe/Zurich) used Qelvora 0.1.28, macOS 26.6.2, Ollama 0.40.26 and `qwen3:4b-instruct`, digest `0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0`. The engine and model files came from [the release](https://github.com/CyrilDieumegard/Qelvora/tree/v0.1.28/Qelvora). The runner calls `OllamaEngine` once per input. It uses the app’s native prompts, response checks and cleanup. Temperature is 0 for correction and translation into French, 0.1 for translation into English. The run does not exercise the UI or OCR.

From the root of a current clone on a Mac with the Swift toolchain, Node.js and Ollama running locally, verify the installed model with `ollama list`. The runner does not download anything. To pin the engine while keeping the current runner, export the model and engine sources from the release into a temporary directory.

```sh
out="$(mktemp -d)"
git archive v0.1.28 Qelvora/CorrectionEngine Qelvora/Models | tar -x -C "$out"
swiftc -parse-as-library -module-cache-path "$out/swift-ollama" "$out"/Qelvora/CorrectionEngine/*.swift "$out"/Qelvora/Models/*.swift web/evaluation/Run.swift -o "$out/run"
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

## Rewrite modes

[English guide](https://qelvora.app/blog/best-prompts-local-llm-text-correction/#editing-modes) · [Guide français](https://qelvora.app/fr/guides/prompts-correction-reformulation-ollama/#editing-modes) · [Recorded results](../../site/data/qwen3-4b-rewrites-0.1.28.json)

The separate December 26 experiment used the same engine, model and Mac as the proofreading sample above. We prepared twelve fictional situations in English and French, with two strings to look for in each draft. Only the draft went to the model. The strings in [rewrite-cases.json](rewrite-cases.json) were set before the first pass. They were never shown to the model as instructions.

1. Run each of the 24 drafts in Correct, Shorter and More professional. The first pass groups by draft. The second reverses request order and the third groups by mode. Each call has its own context. The Qelvora engine uses a temperature of 0 for Correct and 0.15 for the other two. The 216 responses represent repeated measures on 24 drafts.
2. After seeing English replies to French requests, run the 12 French inputs three times in More natural (0.25), then three times with a French instruction sent directly to Ollama (0.15). Both follow-ups reverse the order for the second pass. The 72 follow-up outputs are separate from the main comparison. The direct [generate request](https://docs.ollama.com/api/generate) uses the pinned model on localhost, a fresh prompt, a blank line and the draft. This changes the whole prompt and skips Qelvora’s postprocessing. The experiment cannot isolate which change mattered.
3. A detail counts if the same characters occur in the result with word boundaries at word-like ends. A different punctuation style or date format can fail this check while preserving the meaning. Shorter means fewer Unicode code points, including spaces and punctuation. We manually labeled the language of the sentence or sentences, ignoring names, quoted labels and technical terms. A French sentence containing the button label “Connect” is still French. The files preserve edits that changed language or meaning. No response was selected as the best of three. Guide examples show the first pass for the mode named.
4. These figures describe the recorded texts and model digest. They do not establish a general accuracy rate. Check wording, modality, commitments and quoted strings yourself.

Use the compiled `"$out/run"` from the first section and Node.js 22 or newer. The commands write to the temporary directory. The follow-up calls use the same local installation and need no account.

```sh
for pass in 1 2 3
do
  node web/evaluation/rewrite-inputs.mjs "$pass" > "$out/inputs-$pass.json"
  "$out/run" < "$out/inputs-$pass.json" > "$out/results-$pass.json"
  node web/evaluation/rewrite-score.mjs "$out/results-$pass.json"
done
node web/evaluation/french-followup.mjs natural > "$out/natural-inputs.json"
"$out/run" < "$out/natural-inputs.json" > "$out/natural-results.json"
node web/evaluation/french-followup.mjs direct > "$out/direct-results.json"
node web/evaluation/recording.mjs
```

The last command scores the published file, including its reviewed language labels. For new runs, read the outputs before assigning language labels. Keep `.correction`, `.concise` and `.professional` separate and compare each run by ID. The JSON archive holds the exact draft, both chosen strings and an array of three outputs per mode in pass order. The additional keys `natural` and `direct` are present only on French drafts.

## Local checker comparisons

A [separate paired test](pairs/README.md) covers French and English spelling, agreement, word choice and changes to sentences that were already correct. It uses different inputs and a separate count.

## Model comparison

[Reproduce the 1.5B and 4B comparison](models/README.md) on 72 existing inputs, with two passes per model. The first pass checks exact matches. Reversing the order tests repeatability.
