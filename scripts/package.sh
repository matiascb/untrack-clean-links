#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
version="$(node -p "require('./manifest.json').version")"
mkdir -p .release
package=".release/untrack-chrome-extension-v${version}.zip"
rm -f "$package"
zip -q "$package" \
  manifest.json rules.json \
  popup.html popup.css popup.js \
  options.html options.css options.js \
  background.js offscreen.html offscreen.js \
  quick-clean.js \
  cleaner.js storage.js \
  icons/icon16.png icons/icon32.png icons/icon48.png icons/icon128.png
unzip -tq "$package"
echo "$package"
