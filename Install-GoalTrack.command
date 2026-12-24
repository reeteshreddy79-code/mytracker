#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ "$(uname -s)" != Darwin ]]; then
  echo "This installer is for macOS. Open GoalTrack.html in a browser to use the offline version."
  exit 1
fi
if ! /usr/bin/xcrun --find swiftc >/dev/null 2>&1; then
  echo "Apple Command Line Tools are required to build the private Mac app."
  echo "Run: xcode-select --install"
  echo "After installation, run this installer again."
  exit 1
fi
BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT
APP="$BUILD/GoalTrack.app"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "GoalTrack.html" "$APP/Contents/Resources/GoalTrack.html"
cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
<key>CFBundleName</key><string>GoalTrack</string>
<key>CFBundleDisplayName</key><string>GoalTrack</string>
<key>CFBundleExecutable</key><string>GoalTrack</string>
<key>CFBundleIdentifier</key><string>local.goaltrack.mac</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.1.0</string>
<key>CFBundleVersion</key><string>3</string>
<key>LSMinimumSystemVersion</key><string>12.3</string>
<key>NSHighResolutionCapable</key><true/>
</dict>
</plist>
PLIST
echo "Building GoalTrack locally on your Mac…"
/usr/bin/xcrun swiftc -O -framework Cocoa -framework WebKit main.swift -o "$APP/Contents/MacOS/GoalTrack"
/usr/bin/plutil -lint "$APP/Contents/Info.plist"
/usr/bin/codesign --force --sign - "$APP"
/usr/bin/codesign --verify "$APP"
DEST="$HOME/Applications/GoalTrack.app"
mkdir -p "$HOME/Applications"
if [[ -e "$DEST" ]]; then
  echo "GoalTrack is already installed. Keeping a copy of the previous version."
  BACKUP="$HOME/Applications/GoalTrack.previous-$(date +%Y%m%d-%H%M%S)-$$.app"
  mv "$DEST" "$BACKUP"
fi
/usr/bin/ditto "$APP" "$DEST"
echo "Installed: $DEST"
echo "Your tracking data stays in ~/Library/Application Support/GoalTrack/goals.json."
/usr/bin/open "$DEST"
