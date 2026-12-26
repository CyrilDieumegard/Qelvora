# Compare two local models with Qelvora’s Correct mode

[English guide](https://qelvora.app/blog/best-local-llms-for-writing/#model-test) · [Guide français](https://qelvora.app/fr/guides/modele-ia-local-correction-francais/#model-test) · [Recorded results](../../../site/data/qwen-local-comparison-0.1.28.json)

How much does a smaller download change proofreading on these examples? On 26 December 2026, we ran Qelvora 0.1.28 on one Mac with macOS 26.6.2 and Ollama 0.40.26. Both local models were Q4_K_M. The 1.5B tag is a separate, sub-1 GB option. The app’s smaller setup suggestion, Qwen 2.5 **3B**, was outside the experiment.

| Model tag | Size reported by Ollama, bytes | Digest |
| --- | ---: | --- |
| [qwen2.5:1.5b](https://ollama.com/library/qwen2.5:1.5b) | 986061892 | `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b` |
| [qwen3:4b-instruct](https://ollama.com/library/qwen3:4b-instruct) | 2497293803 | `0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0` |

## What was held constant

The 72 inputs and their references come from two previously published sets. The first 24 are the 10 English, 10 French and four bilingual correction examples in [cases.json](../cases.json). The four translation requests are excluded. The next 24 are faulty sentences with a single intended edit from [pairs.mjs](../pairs/pairs.mjs). The final 24 are their already correct counterparts. Only the draft enters the prompt. Qwen3 had already been evaluated on these examples. This limits the value of the comparison for predicting results on new text.

Each item was submitted individually to the unmodified [Qelvora 0.1.28 engine](https://github.com/CyrilDieumegard/Qelvora/tree/v0.1.28/Qelvora/CorrectionEngine) with `.correction`, temperature 0 and top P 0.85. The engine validates the local model and processes the response. The two local Ollama processes ran on separate loopback ports, the compact model in an isolated temporary cache and the 4B model in the existing installation. Each model completed an entire run in the stated order and another in reverse order. There were 288 responses to 72 distinct inputs. Each draft, reference and both returned texts are available in the JSON. No personal writing was used.

## How to reproduce

Use a Mac with Swift, Node.js 22 or later, a running local Ollama installation and the two named models already installed. Check the tags and digests first. Tags can change over time. From a clone of Qelvora containing these test files, run the following commands with the release tag available. Keep the output in a temporary directory.

```sh
ollama list
out="$(mktemp -d)"
git archive v0.1.28 Qelvora/CorrectionEngine Qelvora/Models | tar -x -C "$out"
swiftc -parse-as-library -module-cache-path "$out/swift-cache" "$out"/Qelvora/CorrectionEngine/*.swift "$out"/Qelvora/Models/*.swift web/evaluation/models/Compare.swift -o "$out/compare"
node web/evaluation/models/trials.mjs fingerprint
for pass in 1 2
do
  node web/evaluation/models/trials.mjs inputs "$pass" > "$out/input-$pass.json"
done
for tag in qwen2.5:1.5b qwen3:4b-instruct
do
  for pass in 1 2
  do
    "$out/compare" "$tag" < "$out/input-$pass.json" > "$out/$tag-$pass.json"
  done
done
node web/evaluation/models/trials.mjs score "$out/qwen2.5:1.5b-1.json" "$out/qwen2.5:1.5b-2.json" "$out/qwen3:4b-instruct-1.json" "$out/qwen3:4b-instruct-2.json"
```

The runner accepts an optional second argument for a local port other than 11434. It does not install a model, start a server or write history. The SHA-256 of the serialized cases including their references is `05cdf0b0fe95b36baed70533967164fb8c614887fd021e4d8c22155dc1e9c534`. Check the published recording with `node web/evaluation/models/recording.mjs`.

## Reading the counts

The first pass is scored by exact JavaScript string equality. Differences that disappear after replacing right single quotation marks with straight apostrophes are counted separately. A blocked response stays in the denominator. An unchanged control is an exact match. An acceptable alternative like “May 12” in place of “12 May” still differs. The second pass checks whether each returned string or rejection is repeated. The recorded second passes repeated all 144 first-pass responses. Other installations may differ.

The results describe these short cases, two specific model builds and one prompt. We did not measure speed or working memory. Both model family and size change between builds, so the effect of size alone cannot be isolated. Review proper names, dates, negations and languages before using an edit.
