#!/bin/sh
# Build the Chrome Web Store and Firefox Add-ons (AMO) zips from src/.
# Usage: ./build.sh
# Output: dist/chrome/amazing-amazon-2.4.0.zip
#         dist/firefox/amazing-amazon-2.4.0-firefox.zip
# The zips are release artifacts and are not committed (see .gitignore).
# Requires: zip. No build step, no minification — the shipped code is
# the readable source.
set -e
cd "$(dirname "$0")"

VERSION=$(python3 -c "import json; print(json.load(open('src/manifest.chrome.json'))['version'])")
CHROME_DIR="dist/chrome"
FIREFOX_DIR="dist/firefox"
rm -rf dist
mkdir -p "$CHROME_DIR" "$FIREFOX_DIR"

# Icons are stored in src/icons/ as base64 text (*.png.b64) because
# this repo was first pushed through a text-only channel. If real
# PNGs are present in src/icons/ (e.g. committed later via git or
# the GitHub web UI), those are used instead; the .b64 files are
# then redundant — delete the matching .b64 file when you replace
# an icon with a real PNG.
copy_icons() {
  local dest="$1"
  for size in 16 48 128; do
    if [ -f "src/icons/icon$size.png" ]; then
      cp "src/icons/icon$size.png" "$dest/icon$size.png"
    else
      base64 -d "src/icons/icon$size.png.b64" > "$dest/icon$size.png"
    fi
  done
}

# Chrome: manifest + content script + icons + extension README.
cp src/manifest.chrome.json "$CHROME_DIR/manifest.json"
cp src/content.js "$CHROME_DIR/content.js"
mkdir -p "$CHROME_DIR/icons"
copy_icons "$CHROME_DIR/icons"
cp src/README.md "$CHROME_DIR/README.md"

# Firefox: same content script and icons, Firefox manifest only.
# (No README inside the Firefox zip, matching the 2.4.0 build.)
cp src/manifest.firefox.json "$FIREFOX_DIR/manifest.json"
cp src/content.js "$FIREFOX_DIR/content.js"
mkdir -p "$FIREFOX_DIR/icons"
copy_icons "$FIREFOX_DIR/icons"

# Sanity checks before zipping.
python3 -c "import json; json.load(open('$CHROME_DIR/manifest.json')); json.load(open('$FIREFOX_DIR/manifest.json'))"
node --check "$CHROME_DIR/content.js"
if grep -qiE "fetch\(|XMLHttpRequest|WebSocket|sendBeacon|eval\(" "$CHROME_DIR/content.js"; then
  echo "ERROR: forbidden network/eval pattern in content.js" >&2
  exit 1
fi

(cd "$CHROME_DIR" && zip -r -X "../amazing-amazon-$VERSION.zip" manifest.json content.js icons README.md >/dev/null)
(cd "$FIREFOX_DIR" && zip -r -X "../amazing-amazon-$VERSION-firefox.zip" manifest.json content.js icons >/dev/null)

ls -l "dist/amazing-amazon-$VERSION.zip" "dist/amazing-amazon-$VERSION-firefox.zip"
sha256sum "dist/amazing-amazon-$VERSION.zip" "dist/amazing-amazon-$VERSION-firefox.zip"
