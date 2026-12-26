# Spell checking, suggestions and unsolicited changes

[French examples](https://qelvora.app/fr/guides/correcteurs-hors-ligne-mac/#test) · [English examples](https://qelvora.app/blog/offline-grammar-checkers-mac/#test) · [Recorded data](../../../site/data/mac-proofreading-pairs-0.1.28.json)

We wrote 12 French and 12 English pairs. Each group contains four typing errors, four agreement errors and four word choices that depend on context. Only one span differs between an input and its reference. Every tool also received the reference in a separate request to see whether a clean sentence was left alone. The 48 inputs and the rules for scoring were fixed before the first run. The first 24 requests use the faulty versions. The other 24 use their controls. No tool was given both sentences in one request.

The December 26, 2026 run used macOS 26.6.2 (25G83), Python 3.9.6 and Node.js 26.12.1. The archived file includes every model output, the flagged ranges and an indicator for a matching suggestion. It excludes user dictionary entries and the text of third-party suggestions.

## Interpret a result

* **Flag at target** counts a sentence once if a returned range overlaps at least one character of the intended span. Adjacent ranges do not count. Other alerts are retained. A flag can cover more text than the intended span. This describes the location of feedback, not whether an explanation was correct.
* **Matching suggestion** counts a sentence once if applying one of the suggestions for a flag at the target gives the exact reference. Position in the suggestion list does not matter. A broader rewrite, a valid alternative and a suggestion requiring two edits can all miss this check.
* **Complete output** uses the single string returned by the Qelvora engine. We compare it with the full reference, including case, punctuation and spaces. Qelvora does not return the same kind of alert list. Do not rank it by the number of flags.
* **Controls** use the corresponding corrected span or the complete sentence for Qelvora. We also count controls with any alert elsewhere. A changed control can be grammatically fine. It still represents an edit the author may wish to review.

All offsets are zero-based and the end is exclusive. The inputs are NFC text without supplementary characters, so scalar and UTF-16 offsets coincide. These are hand-picked examples on one computer. The two language groups are different tests. These figures do not establish a general accuracy rate or a product ranking.

## Check the recording

From the repository root with Node.js 22 or later, run the following command. No models or third-party libraries are needed for this step.

```sh
node web/evaluation/pairs/summarize.mjs
```

## Reproduce the measurements on a Mac

Use a temporary directory, the Swift toolchain, Python, Node and the model already installed for the [first study](../README.md). Use the build instructions from that study with the v0.1.28 sources to create `"$out/run"`. The model and engine are the same as in that study. The engine uses Correct with temperature zero, including Qelvora's output checks. The UI, OCR and clipboard are outside the test.

```sh
pairs=web/evaluation/pairs
node "$pairs/run.mjs" inputs > "$out/input.json"
shasum -a 256 "$out/input.json"
"$out/run" < "$out/input.json" > "$out/qelvora.json"
swiftc -parse-as-library -module-cache-path "$out/swift-mac" "$pairs/Check.swift" -o "$out/check-mac"
"$out/check-mac" < "$out/input.json" > "$out/mac.json"
```

The input hash should be `6adeb3570db5ca94d66ac01f7904070c42f96743737122d912a20f468269621d`. The Swift helper calls [NSSpellChecker](https://developer.apple.com/documentation/appkit/nsspellchecker) with `fr` or `en` and a new document tag for each sentence. The service must be available. Check the console for connection failures. A separate spelling probe must succeed in both languages. Grammar ranges were available on a separate English probe. We could not confirm French grammar support on this system. The native results are those of this configuration. Dictionaries and language support can differ. No Apple Intelligence, editor integration or automatic replacement was tested.

For English install [Harper](https://writewithharper.com/docs/harperjs/node) only in the temporary directory. The script uses its local WebAssembly binary with the American dialect and the plaintext parser.

```sh
cp "$pairs/harper.mjs" "$out/harper.mjs"
npm install --prefix "$out" --ignore-scripts --no-audit --no-fund --save-exact harper.js@3.2.0
node "$out/harper.mjs" < "$out/input.json" > "$out/en.json"
```

For French download the **CLI & Serveur** archive from [Grammalecte](https://www.grammalecte.net/). The recorded version was 2.3.0 with its Python defaults for France and spelling suggestions enabled. The SHA-256 of `Grammalecte-fr-v2.3.0.zip` was `aaa4219704857778038ecc1db18f6a907994c0125b8e762dcecc69130280684f`. Unpack the archive into `"$out/gramma"` so that `"$out/gramma/grammalecte"` is the Python module. No server or document editor is required.

```sh
PYTHONPATH="$out/gramma" python3 -B "$pairs/gramma.py" < "$out/input.json" > "$out/fr.json"
node "$pairs/run.mjs" combine "$out" > "$out/cases.json"
node "$pairs/summarize.mjs" "$out/cases.json"
```

Use distinct module caches for the Swift executables. A shared cache on our Mac produced a Foundation module conflict. With separate caches, a second run on the same machine reproduced the 48 full Qelvora outputs and the recorded flag data for the 48 native checks, 24 Harper checks and 24 Grammalecte checks. That repeat verifies the procedure and adds no new sentences to the sample.

Keep each new run separate from the recording and note the actual machine, language services and versions. These commands compare language output. They do not measure network traffic, latency or the quality of a particular app's interface.
