#!/bin/sh
# Builds redlines, packs it into one file, and installs that file into another project.
# Usage (from this repo):  corepack pnpm install-redlines "/path/to/other/project"
set -e
TARGET="$1"
if [ -z "$TARGET" ] || [ ! -f "$TARGET/package.json" ]; then
  echo "Give the folder of the project to install into (the one with its package.json)." >&2
  echo "Example: corepack pnpm install-redlines \"$HOME/conductor/repos/portfolio-v3\"" >&2
  exit 1
fi
HERE="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$HOME/redlines-builds"
mkdir -p "$OUT"

echo "1/3 Building redlines…"
(cd "$HERE/packages/inspector" && corepack pnpm build >/dev/null)

echo "2/3 Packing it into $OUT…"
rm -f "$OUT"/redlines-*.tgz
(cd "$HERE/packages/inspector" && corepack pnpm pack --pack-destination "$OUT" >/dev/null)
FILE="$(ls "$OUT"/redlines-*.tgz)"

echo "3/3 Installing into $TARGET…"
cd "$TARGET"
if [ -f pnpm-lock.yaml ]; then corepack pnpm add -D "$FILE"
elif [ -f yarn.lock ]; then yarn add -D "$FILE"
else npm install -D --force "$FILE"
fi
echo "Done. Restart that project's dev server to pick up the new version."
