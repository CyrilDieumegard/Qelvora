#!/usr/bin/env bash
# Build only. With NOTARY_PROFILE set, notarize and staple both layers.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
INFO="$ROOT_DIR/Qelvora/Resources/Info.plist"
VERSION="$(plutil -extract CFBundleShortVersionString raw "$INFO")"
BUILD_NUMBER="$(plutil -extract CFBundleVersion raw "$INFO")"
DIST_DIR="${QELVORA_DIST_DIR:-$ROOT_DIR/dist}"
DEVELOPMENT_TEAM="${DEVELOPMENT_TEAM:-923MBLC4X4}"
CODE_SIGN_IDENTITY="${CODE_SIGN_IDENTITY:-Developer ID Application: Cyril Dieumegard (923MBLC4X4)}"
DMG_PATH="$DIST_DIR/Qelvora-$VERSION.dmg"
if [[ -e "$DMG_PATH" ]]; then
  echo "Release already exists. Set QELVORA_DIST_DIR to an empty directory to build again." >&2
  exit 1
fi
mkdir -p "$DIST_DIR"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/qelvora-distribution.XXXXXXXX")"
trap 'if [[ $? == 0 ]]; then rm -rf "$WORK"; else echo "Build files retained in $WORK" >&2; fi' EXIT
STAGE="$WORK/Contents"
APP="$STAGE/Qelvora.app"
ARCHIVE="$WORK/Qelvora-$VERSION.dmg"
mkdir "$STAGE"

notarize() {
  local path="$1" label="$2" target="$3" receipt status
  receipt="$DIST_DIR/Qelvora-$VERSION-$label-notary.json"
  echo "Submitting $label to Apple..."
  if ! xcrun notarytool submit "$path" --keychain-profile "$NOTARY_PROFILE" --output-format json \
      --wait --timeout 45m > "$receipt"; then
    echo "Check the submission before resubmitting. Receipt: $receipt" >&2
    exit 1
  fi
  status="$(plutil -extract status raw "$receipt")"
  echo "$label notarization: $status"
  [[ "$status" == "Accepted" ]] || { echo "Check $receipt for the submission ID" >&2; exit 1; }
  xcrun stapler staple "$target"
  xcrun stapler validate "$target"
}

echo "Building Qelvora $VERSION ($BUILD_NUMBER)..."
BUILD=(xcodebuild -project "$ROOT_DIR/Qelvora.xcodeproj" -scheme Qelvora
  -configuration Release -derivedDataPath "$WORK/Derived" -disableAutomaticPackageResolution
  -destination "generic/platform=macOS" ONLY_ACTIVE_ARCH=NO)
if [[ -n "${QELVORA_SOURCE_PACKAGES:-}" ]]; then
  BUILD+=(-clonedSourcePackagesDirPath "$QELVORA_SOURCE_PACKAGES" -skipPackageUpdates)
fi
"${BUILD[@]}" CODE_SIGN_IDENTITY="$CODE_SIGN_IDENTITY" CODE_SIGN_STYLE=Manual \
  DEVELOPMENT_TEAM="$DEVELOPMENT_TEAM" CODE_SIGN_INJECT_BASE_ENTITLEMENTS=NO \
  OTHER_CODE_SIGN_FLAGS="--timestamp" build

ditto "$WORK/Derived/Build/Products/Release/Qelvora.app" "$APP"
ln -s /Applications "$STAGE/Applications"
[[ "$(plutil -extract CFBundleIdentifier raw "$APP/Contents/Info.plist")" == io.qelvora.Qelvora ]]
[[ "$(plutil -extract CFBundleVersion raw "$APP/Contents/Info.plist")" == "$BUILD_NUMBER" ]]
lipo "$APP/Contents/MacOS/Qelvora" -verify_arch arm64 x86_64
SPARKLE="$APP/Contents/Frameworks/Sparkle.framework"
FRAMEWORK="$SPARKLE/Versions/Current"
# Sign inside out. A missing Sparkle component is a build error.
for item in "$FRAMEWORK/Autoupdate" "$FRAMEWORK/Updater.app" \
            "$FRAMEWORK/XPCServices/Downloader.xpc" "$FRAMEWORK/XPCServices/Installer.xpc" \
            "$SPARKLE" "$APP"; do
  codesign --force --sign "$CODE_SIGN_IDENTITY" --options runtime --timestamp \
    --preserve-metadata=identifier,entitlements "$item"
done
codesign --verify --deep --strict "$APP"
if [[ -n "${NOTARY_PROFILE:-}" ]]; then
  ditto -c -k --sequesterRsrc --keepParent "$APP" "$WORK/Qelvora-$VERSION.zip"
  notarize "$WORK/Qelvora-$VERSION.zip" app "$APP"
  codesign --verify --deep --strict "$APP"
  spctl --assess --type execute --verbose=2 "$APP"
fi

echo "Building disk image..."
hdiutil create -volname Qelvora -srcfolder "$STAGE" -format UDZO "$ARCHIVE"
codesign --sign "$CODE_SIGN_IDENTITY" --timestamp "$ARCHIVE"
if [[ -n "${NOTARY_PROFILE:-}" ]]; then
  notarize "$ARCHIVE" dmg "$ARCHIVE"
  spctl --assess --type open --context context:primary-signature --verbose=2 "$ARCHIVE"
else
  echo "No NOTARY_PROFILE. Local build only. Do not distribute." >&2
fi
codesign --verify --strict "$ARCHIVE"
mv -n "$ARCHIVE" "$DMG_PATH"
[[ ! -e "$ARCHIVE" ]] || { echo "Could not save $DMG_PATH" >&2; exit 1; }
shasum -a 256 "$DMG_PATH"
echo "DMG ready: $DMG_PATH"
