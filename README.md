<p align="center">
  <img src="Qelvora/Resources/Assets.xcassets/QelvoraLogo.imageset/QelvoraLogo.png" width="84" alt="">
</p>
<h1 align="center">Qelvora</h1>
<p align="center">
  Proofread, rewrite and translate locally on your Mac.
  <br>
  <a href="https://qelvora.app/#download">Install on Mac</a> ·
  <a href="https://github.com/CyrilDieumegard/Qelvora/releases/tag/v0.1.28">Release notes</a> ·
  <a href="https://qelvora.app/blog/">Writing guides</a> ·
  <a href="https://qelvora.app/fr/" lang="fr">Qelvora en français</a>
</p>

Qelvora is a free, open-source macOS menu bar app. Write in the editor, highlight a sentence in another app or draw a rectangle around words on the screen. Qelvora uses a downloaded [Ollama](https://ollama.com/) model and shows the changes before you copy the result or replace a selection.

<p align="center">
  <img src="site/assets/qelvora-review-0.1.28.png" width="680" alt="Qelvora highlights a single change from start to starts, keeping the meeting time and the request to bring notes.">
</p>

## Make your first correction

1. On macOS 14 or later, [install Ollama](https://ollama.com/download/mac) and open it.
2. [Download Qelvora 0.1.28](https://github.com/CyrilDieumegard/Qelvora/releases/download/v0.1.28/Qelvora-0.1.28.dmg), open the disk image and drag Qelvora to Applications. Launch the app from there. The official download is free, signed and notarized.
3. Open the feather in the menu bar and choose **Start here**. Select an installed writing model or download the suggestion. Check the model’s license and available memory. [Qwen3 4B Instruct](https://ollama.com/library/qwen3:4b-instruct) takes about 2.5 GB to download. The smaller setup suggestion, [Qwen 2.5 3B](https://ollama.com/library/qwen2.5:3b), comes with a [research license](https://ollama.com/library/qwen2.5:3b/blobs/b5c0e5cf74cf) that calls for a license request for commercial use.
4. Choose **English** or **Français**, then **Correct sample**. Compare the highlighted words. The sample stays out of history. No Accessibility or Screen Recording access is needed for this step.

If the model list is empty, check that Ollama is running on this Mac and choose **Refresh**. See the [setup guide](https://qelvora.app/blog/ollama-setup-writing-assistant-macos/) and [connection checks](https://qelvora.app/blog/local-ollama-text-correction/).

## Work with your own text

| Task | How to use Qelvora |
| --- | --- |
| Fix a draft or change the tone | Choose **Write or translate**, type or paste a draft and select **Correct** or a rewrite mode. Review the result, then copy it or go back to edit. |
| Translate | Choose **Translate original** for the source, or **Translate** in a result to choose between the source and your correction. Targets include English, French, Spanish, German, Italian, Chinese and Japanese. |
| Edit a sentence in another app | Select the sentence and choose **Correct selection**. **Replace selection** is available in compatible editors when Qelvora can verify the selection. Otherwise copy the result yourself. |
| Read text in an image | Press **Option + Space** and draw a rectangle. macOS recognizes the text. Check the extracted words before using the result. Screen captures are review-only. |
| Use macOS Services | Choose **Correct with Qelvora** to review first. **Replace with Qelvora** is an explicit request to edit the selected text directly. |

Models can miss errors or change meaning. Qelvora flags some changes to numbers and links. Always read the result, especially names, dates, negations and commitments.

For a worked example, see [24 English and French corrections with Qwen3 4B](https://qelvora.app/blog/qwen3-4b-proofreading-test/) or [les résultats en français](https://qelvora.app/fr/guides/test-correction-qwen3-4b/). The [reproduction instructions](web/evaluation/) include the case where a correction changed languages and the follow-up that separated the sentences.

## Privacy and permissions

- The editor and translations work without access to other apps. Qelvora checks model metadata and sends writing requests to Ollama at `127.0.0.1:11434`. Use a local installation and a model you trust. Remote and embedding-only models are rejected.
- Accessibility lets Qelvora read a selection in supported apps. **Allow temporary Copy** in Capture settings is optional and off by default. Clipboard managers can retain copies. Screen Recording is only needed for screen capture.
- Saving corrections is off by default. Enable **Settings → History** to keep up to 20 corrections on this Mac. Turning it off leaves earlier entries in place. You can remove them individually or clear the history.
- Model downloads and Sparkle update checks use the network. The app has no DataFast telemetry. The public website measures visits and actions such as download clicks. Its interactive examples are recorded results.

## Check the recorded examples

[Compare two model sizes on 72 texts](https://qelvora.app/blog/best-local-llms-for-writing/#model-test) · [Essai en français](https://qelvora.app/fr/guides/modele-ia-local-correction-francais/#model-test) · [Run the comparison](web/evaluation/models/)

Qwen 2.5 **1.5B** is an additional 986 MB option with an Apache 2.0 license. It translated part of each of our four mixed-language messages during correction. Qwen3 4B Instruct did so once.

[Compare 24 proofreading results](https://qelvora.app/blog/qwen3-4b-proofreading-test/) or [see what a rewrite can change](https://qelvora.app/blog/best-prompts-local-llm-text-correction/#editing-modes). The second experiment tracks names, dates and language changes in three editing modes. The [French guide](https://qelvora.app/fr/guides/prompts-correction-reformulation-ollama/#french-prompt) includes the direct Ollama prompt used for the follow-up. The [test inputs, scoring and reproduction instructions](web/evaluation/README.md) use fictional examples.

The [English Mac checker comparison](https://qelvora.app/blog/offline-grammar-checkers-mac/#test) and [French comparison](https://qelvora.app/fr/guides/correcteurs-hors-ligne-mac/#test) test spelling alerts and full edits on 24 pairs. Each input has a clean control. [Reproduce the checks](web/evaluation/pairs) or review the [recorded JSON](site/data/mac-proofreading-pairs-0.1.28.json).

The [screenshot translation test](https://qelvora.app/blog/translate-screenshot-mac-offline/#ocr-test) and [French version](https://qelvora.app/fr/guides/traduire-capture-ecran-mac/#ocr-test) separate OCR errors from translation changes. [Reproduce the test](web/evaluation/screen) on 36 generated text images without reading the screen.

## Develop the Mac app

Use a current Xcode with the macOS SDK. The app uses SwiftUI, AppKit, Vision and Sparkle. Open `Qelvora.xcodeproj` and select the `Qelvora` scheme, or run the scripts from the repository root.

```sh
bash script/build_and_run.sh --test
bash script/build_and_run.sh --build
bash scripts/build-preview.sh
open "dist/Qelvora Preview.app"
```

The preview has its own bundle identifier. It skips update checks and Services registration. Use it to try changes alongside an installed copy. The regular run script without a flag relaunches the app under the production identifier.

## Edit the website

Use Node.js 22 or newer, npm and Python 3. Edit `web/home.mjs`, `web/guides.mjs`, `web/fr-guides.mjs` and `web/field-guides.mjs`. Each guide key needs both language versions. Preserve existing paths and update editorial dates only for substantial changes. Use the original publication timestamp for `date` and the last substantive revision for `modified`, in ISO 8601 format with the Swiss time zone offset. The build never inserts the current time. The styles and browser scripts live in `site/`. Every 2× screenshot in a guide has a lossless WebP next to its original PNG. Preserve the ICC profile, verify the decoded pixels and change both asset names for a new capture. Commit the generated pages with their source.

```sh
npm ci
npm run build:site
npm run check:site
npm run preview
```

Open [localhost](http://127.0.0.1:8787/). Tracking is disabled on local and branch previews. The website checks cover routes, language pairs, links, metadata, screenshots, recorded examples, download URLs and analytics behavior. Once the corresponding build is deployed, `npm run check:public` verifies production pages, linked assets, redirects, the sitemap and the update feed.

## Publish a release

1. Increment the version and build in `Qelvora/Resources/Info.plist`. Run the tests. Build with a Developer ID Application identity and set `NOTARY_PROFILE` to a stored notarytool profile when running `bash scripts/build-dmg.sh`. Use `QELVORA_DIST_DIR` to choose a fresh archive directory. Without the profile the script skips notarization.
2. Verify the stapled app and disk image. Place the final DMG, matching HTML release notes and previous signed DMGs in the archive directory. Run `bash scripts/generate-appcast.sh /path/to/archive` with the existing Sparkle signing key in Keychain. Keep the private key and notarization receipts out of the repository and release.
3. Copy the new appcast to `site/appcast.xml`. Update `web/release.json` with the final file size and SHA-256 digest, then regenerate the site. Run `npm run check:site` and `npm run check:release -- /path/to/archive`. The latter verifies the feed, pinned download URLs and signatures against the app’s public key.
4. Publish the DMG, checksum and referenced deltas to the corresponding versioned GitHub release. Verify each public file before deploying the feed. Preview and deploy the checked site with Cloudflare Pages. The production command is `npm run deploy -- --branch main`. Verify [the public feed](https://qelvora.app/appcast.xml) after deployment.

## License

[MIT](LICENSE). Each model has its own license.
