#!/usr/bin/env bash
# Builds the Safari extension for download from our own website (outside the
# Mac App Store): Developer ID signed, notarized, stapled, packed in a DMG.
#
# One-time setup (see README "Direct download"):
#   1. A "Developer ID Application" certificate for team K49DULAR4B in the keychain.
#   2. xcrun notarytool store-credentials bulkpublish-notary \
#        --apple-id <apple id> --team-id K49DULAR4B --password <app-specific password>
#
# Usage: safari/build-direct.sh            -> safari/dist/BulkPublish-Extension-<version>.dmg
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
PROJECT="$HERE/BulkPublish for Safari/BulkPublish for Safari.xcodeproj"
SCHEME="BulkPublish for Safari"
TEAM="K49DULAR4B"
PROFILE="${NOTARY_PROFILE:-bulkpublish-notary}"
VERSION="$(node -p "require('$ROOT/package.json').version")"
OUT="$HERE/dist"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

if ! security find-identity -v -p codesigning | grep -q "Developer ID Application.*($TEAM)"; then
  echo "No 'Developer ID Application' certificate for team $TEAM in the keychain." >&2
  echo "Create one at developer.apple.com > Certificates (Account Holder only), then re-run." >&2
  exit 1
fi

echo "==> Building the Safari web extension (MV3)"
(cd "$ROOT" && npx wxt build -b safari --mv3)

echo "==> Archiving"
xcodebuild -project "$PROJECT" -scheme "$SCHEME" -configuration Release \
  -archivePath "$WORK/app.xcarchive" -allowProvisioningUpdates archive -quiet

cat > "$WORK/export.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>developer-id</string>
  <key>teamID</key><string>$TEAM</string>
  <key>signingStyle</key><string>automatic</string>
</dict></plist>
PLIST

echo "==> Exporting with Developer ID"
xcodebuild -exportArchive -archivePath "$WORK/app.xcarchive" \
  -exportOptionsPlist "$WORK/export.plist" -exportPath "$WORK/export" \
  -allowProvisioningUpdates -quiet

APP="$(find "$WORK/export" -maxdepth 1 -name '*.app' | head -1)"
[ -n "$APP" ] || { echo "Export produced no .app" >&2; exit 1; }

echo "==> Packing DMG"
mkdir -p "$OUT" "$WORK/dmg"
cp -R "$APP" "$WORK/dmg/"
ln -s /Applications "$WORK/dmg/Applications"
DMG="$OUT/BulkPublish-Extension-$VERSION.dmg"
rm -f "$DMG"
hdiutil create -volname "BulkPublish Extension" -srcfolder "$WORK/dmg" -ov -format UDZO "$DMG" -quiet
codesign --sign "Developer ID Application" --timestamp "$DMG"

echo "==> Notarizing (a few minutes)"
xcrun notarytool submit "$DMG" --keychain-profile "$PROFILE" --wait
xcrun stapler staple "$DMG"

echo "==> Verifying"
spctl -a -t open --context context:primary-signature -v "$DMG"
shasum -a 256 "$DMG" | tee "$DMG.sha256"
echo "Done: $DMG"
