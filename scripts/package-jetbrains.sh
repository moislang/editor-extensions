#!/bin/sh
# Build dist/snovalang-jetbrains.zip from jetbrains/. The zip is what
# install-jetbrains.sh unpacks and what "Install Plugin from Disk..." accepts.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
mkdir -p "$ROOT/dist"

cd "$ROOT/jetbrains"
./gradlew --no-daemon --console=plain clean buildPlugin

zip=$(ls build/distributions/*.zip | head -n 1)
[ -n "$zip" ] || { echo "buildPlugin produced no zip" >&2; exit 1; }
cp "$zip" "$ROOT/dist/snovalang-jetbrains.zip"

listing=$(unzip -Z1 "$ROOT/dist/snovalang-jetbrains.zip")
if printf '%s\n' "$listing" | grep -q '/server/'; then
  echo "Unexpected language server in JetBrains package" >&2
  exit 1
fi
top=$(printf '%s\n' "$listing" | head -n 1 | cut -d/ -f1)
for relative in \
  textmate/snovalang/package.json \
  textmate/snovalang/language-configuration.json \
  textmate/snovalang/syntaxes/snovalang.tmLanguage.json \
  textmate/snovalang/syntaxes/snovalang-manifest.tmLanguage.json \
  textmate/snovalang/snippets/snovalang.json; do
  printf '%s\n' "$listing" | grep -qx "$top/$relative" || {
    echo "snovalang-jetbrains.zip is missing $top/$relative" >&2
    exit 1
  }
done
printf '%s\n' "$listing" | grep -q "^$top/lib/.*\.jar$" || {
  echo "snovalang-jetbrains.zip has no plugin jar under $top/lib/" >&2
  exit 1
}

echo "Built $ROOT/dist/snovalang-jetbrains.zip"
