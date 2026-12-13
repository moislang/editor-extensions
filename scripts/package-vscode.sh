#!/bin/sh
# Build dist/snovalang.vsix from vscode/. The VSIX is what
# install-vscode.sh and `code --install-extension` install.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
mkdir -p "$ROOT/dist"
cd "$ROOT/vscode"
npm ci
npm test
npx --yes @vscode/vsce package -o "$ROOT/dist/snovalang.vsix"

if ! unzip -l "$ROOT/dist/snovalang.vsix" | grep -q "extension/out/extension.js"; then
  echo "snovalang.vsix is missing extension/out/extension.js" >&2
  exit 1
fi
listing=$(unzip -Z1 "$ROOT/dist/snovalang.vsix")
if printf '%s\n' "$listing" | grep -q '^extension/server/'; then
  echo "Unexpected language server in VSIX" >&2
  exit 1
fi
for asset in language-configuration.json syntaxes/snovalang.tmLanguage.json syntaxes/snovalang-manifest.tmLanguage.json snippets/snovalang.json; do
  printf '%s\n' "$listing" | grep -qx "extension/generated/$asset" || exit 1
done
for icon in snovalang-light.png snovalang-dark.png; do
  printf '%s\n' "$listing" | grep -qx "extension/icons/$icon" || {
    echo "snovalang.vsix is missing extension/icons/$icon" >&2
    exit 1
  }
done

echo "Built $ROOT/dist/snovalang.vsix"
