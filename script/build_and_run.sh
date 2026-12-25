#!/usr/bin/env bash
set -euo pipefail

MODE="${1:-run}"
APP_NAME="Qelvora"
BUNDLE_ID="io.qelvora.Qelvora"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DERIVED_DATA="${QELVORA_DERIVED_DATA:-/private/tmp/QelvoraDerivedData}"
BUILD_WORKSPACE="${QELVORA_BUILD_WORKSPACE:-/private/tmp/QelvoraBuildWorkspace}"
STAGED_PROJECT="$BUILD_WORKSPACE/Qelvora.xcodeproj"
APP_BUNDLE="$DERIVED_DATA/Build/Products/Debug/$APP_NAME.app"
APP_BINARY="$APP_BUNDLE/Contents/MacOS/$APP_NAME"

case "$MODE" in
  run|--debug|debug|--logs|logs|--telemetry|telemetry|--verify|verify)
    pkill -x "$APP_NAME" >/dev/null 2>&1 || true
    ;;
esac

# Xcode coordinates recursive reads of the .xcodeproj directory. When this
# script is launched from Codex, that can conflict with the workspace file
# presenter and leave xcodebuild waiting forever. Stage only the project
# metadata in /private/tmp and keep the source directories linked to the live
# checkout so every build still compiles the current files.
mkdir -p "$STAGED_PROJECT"
/usr/bin/rsync -a --delete "$ROOT_DIR/Qelvora.xcodeproj/" "$STAGED_PROJECT/"

for source_directory in Qelvora QelvoraTests; do
  staged_source="$BUILD_WORKSPACE/$source_directory"
  if [[ -e "$staged_source" && ! -L "$staged_source" ]]; then
    echo "Refusing to replace non-symlinked staging path: $staged_source" >&2
    exit 1
  fi
  ln -sfn "$ROOT_DIR/$source_directory" "$staged_source"
done

XCODEBUILD_COMMAND=(
  xcodebuild
  -project "$STAGED_PROJECT"
  -scheme "$APP_NAME"
  -configuration Debug
  -destination "platform=macOS"
  -derivedDataPath "$DERIVED_DATA"
)

if [[ -n "${QELVORA_SOURCE_PACKAGES:-}" ]]; then
  XCODEBUILD_COMMAND+=(
    -clonedSourcePackagesDirPath "$QELVORA_SOURCE_PACKAGES"
    -disableAutomaticPackageResolution
    -skipPackageUpdates
  )
fi

XCODEBUILD_ACTION="build"
if [[ "$MODE" == "--test" || "$MODE" == "test" ]]; then
  XCODEBUILD_ACTION="test"
fi

"${XCODEBUILD_COMMAND[@]}" "$XCODEBUILD_ACTION"

open_app() {
  /usr/bin/open -n "$APP_BUNDLE"
}

case "$MODE" in
  --build|build|--test|test)
    ;;
  run)
    open_app
    ;;
  --debug|debug)
    lldb -- "$APP_BINARY"
    ;;
  --logs|logs)
    open_app
    /usr/bin/log stream --info --style compact --predicate "process == \"$APP_NAME\""
    ;;
  --telemetry|telemetry)
    open_app
    /usr/bin/log stream --info --style compact --predicate "subsystem == \"$BUNDLE_ID\""
    ;;
  --verify|verify)
    open_app
    sleep 2
    pgrep -x "$APP_NAME" >/dev/null
    ;;
  *)
    echo "usage: $0 [run|--build|--test|--debug|--logs|--telemetry|--verify]" >&2
    exit 2
    ;;
esac
