#!/usr/bin/env bash
# Make a local, ad-hoc signed app without changing the installed app's settings or Services.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${QELVORA_PREVIEW_DIR:-$ROOT/dist}"
OUTPUT="$OUT/Qelvora Preview.app"
if [[ -e "$OUTPUT" ]]; then
  printf 'Already exists: %s\nSet QELVORA_PREVIEW_DIR to a new directory for another build.\n' "$OUTPUT" >&2
  exit 1
fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/qelvora-preview.XXXXXXXX")"
trap 'rm -rf "$WORK"' EXIT
PREVIEW_PLIST="$WORK/Preview-Info.plist"
cp "$ROOT/Qelvora/Resources/Info.plist" "$PREVIEW_PLIST"
for key in CFBundleURLTypes NSServices SUEnableInstallerLauncherService SUFeedURL SUPublicEDKey; do
  /usr/bin/plutil -remove "$key" "$PREVIEW_PLIST"
done
/usr/bin/plutil -replace CFBundleDisplayName -string "Qelvora Preview" "$PREVIEW_PLIST"

BUILD=(xcodebuild -project "$ROOT/Qelvora.xcodeproj" -scheme Qelvora
  -configuration Release -destination "generic/platform=macOS"
  -derivedDataPath "$WORK/Derived" -disableAutomaticPackageResolution)
if [[ -n "${QELVORA_SOURCE_PACKAGES:-}" ]]; then
  BUILD+=(-clonedSourcePackagesDirPath "$QELVORA_SOURCE_PACKAGES" -skipPackageUpdates)
fi
# No updater is needed here. Hardened runtime rejects dynamic frameworks
# without a team ID even when both binaries are signed ad hoc.
"${BUILD[@]}" 'SWIFT_ACTIVE_COMPILATION_CONDITIONS=$(inherited) QELVORA_PREVIEW' \
  'OTHER_LDFLAGS=$(inherited) -Wl,-dead_strip_dylibs' INFOPLIST_FILE="$PREVIEW_PLIST" PRODUCT_BUNDLE_IDENTIFIER=io.qelvora.Qelvora.Preview \
  PRODUCT_NAME="Qelvora Preview" CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual ONLY_ACTIVE_ARCH=NO build

BUNDLE="$WORK/Derived/Build/Products/Release/Qelvora Preview.app"
PLIST="$BUNDLE/Contents/Info.plist"
[[ "$(/usr/bin/plutil -extract CFBundleIdentifier raw "$PLIST")" == "io.qelvora.Qelvora.Preview" ]]
for key in CFBundleURLTypes NSServices SUFeedURL; do
  if /usr/bin/plutil -extract "$key" json -o - "$PLIST" &>/dev/null; then
    echo "Unexpected integration in preview: $key" >&2
    exit 1
  fi
done
if otool -L "$BUNDLE/Contents/MacOS/Qelvora Preview" | grep -q 'Sparkle.framework'; then
  echo "Unexpected Sparkle dependency in ad-hoc preview" >&2
  exit 1
fi
/usr/bin/codesign --verify --deep --strict "$BUNDLE"
mkdir -p "$OUT"
/usr/bin/ditto "$BUNDLE" "$OUTPUT"
/usr/bin/codesign --verify --deep --strict "$OUTPUT"
printf 'Local preview: %s\n' "$OUTPUT"
