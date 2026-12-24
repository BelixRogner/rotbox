#!/usr/bin/env bash
# Baut das Spiel und kopiert es in den Ordner, den der Webserver ausliefert.
# Ziel ändern: ROTBOX_TARGET=/pfad npm run deploy
set -euo pipefail
cd "$(dirname "$0")/.."
target="${ROTBOX_TARGET:-$HOME/.local/share/boards/rotbox}"
npm run build
mkdir -p "$target"
rsync -a --delete dist/ "$target/"
echo "Veröffentlicht nach $target"
