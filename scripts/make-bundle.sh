#!/usr/bin/env bash
# Build an exportable snapshot of the project: a git bundle (full history) and a
# ZIP of the tracked files. Both are written to dist/ and are independent of
# Freebuff: clone the bundle with `git clone celestyria.bundle`.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

NAME="${1:-celestyria}"
STAMP="$(date +%Y%m%d-%H%M)"
OUT="$ROOT/dist"
mkdir -p "$OUT"

if ! git rev-parse --git-dir >/dev/null 2>&1; then
  echo "No git repository found in $ROOT" >&2
  exit 1
fi

BUNDLE="$OUT/$NAME-$STAMP.bundle"
ZIP="$OUT/$NAME-$STAMP.zip"

git bundle create "$BUNDLE" --all
git archive --format=zip --prefix="$NAME/" -o "$ZIP" HEAD

echo "Bundle: $BUNDLE"
echo "Zip:    $ZIP"
echo "Restore: git clone $BUNDLE $NAME && cd $NAME && pnpm install"
