#!/usr/bin/env bash
# Builds an UNSIGNED .ipa (no Apple Developer account needed).
# Runs on macOS with Xcode 15+ (tested target: Xcode 16.2). Output: dist/Tareas-unsigned.ipa
# To install it on a real iPhone it must be re-signed (Xcode with a free Apple ID,
# Sideloadly/AltStore, or an Apple Developer account). It runs as-is in the Simulator build below.
set -euo pipefail
cd "$(dirname "$0")/.."

APP_NAME="Tareas"
npm run build
npx cordova platform add ios --nosave 2>/dev/null || true
npx cordova prepare ios

# cordova-ios generates a workspace (CocoaPods) or only a project (no pods / SPM).
if WS="$(ls -d platforms/ios/*.xcworkspace 2>/dev/null | head -1)" && [ -n "$WS" ]; then
  TARGET=(-workspace "$WS"); SCHEME="$(basename "$WS" .xcworkspace)"
else
  PRJ="$(ls -d platforms/ios/*.xcodeproj | head -1)"
  TARGET=(-project "$PRJ"); SCHEME="$(basename "$PRJ" .xcodeproj)"
fi
ARCHIVE="build/ios/${APP_NAME}.xcarchive"

xcodebuild "${TARGET[@]}" -scheme "$SCHEME" -configuration Release \
  -sdk iphoneos -destination 'generic/platform=iOS' -archivePath "$ARCHIVE" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" \
  archive

APP_PATH="$(find "$ARCHIVE/Products/Applications" -maxdepth 1 -name '*.app' | head -1)"
rm -rf build/ios/Payload && mkdir -p build/ios/Payload dist
cp -R "$APP_PATH" build/ios/Payload/
(cd build/ios && zip -qry "../../dist/${APP_NAME}-unsigned.ipa" Payload)
echo "IPA: dist/${APP_NAME}-unsigned.ipa"
