#!/usr/bin/env bash
# Turns loops (WAV) into the music of the game: src/music/<slot>.ogg and src/music/tracks.json, and writes docs/credits.md.
#
#   tools/music/build.sh <folder> [slot=number ...]
#
# <folder> holds tracks.json, a list of { slot, n, loop, title, author, licence, licence_url, page_url, favourite },
# and the WAV files that "loop" names. Slots are menu, wave and boss.
# Without slot=number the favourites are taken. "wave=2" exchanges only that track, the others stay as they are.
set -euo pipefail
folder=$(realpath "$1"); shift
root=$(cd "$(dirname "$0")/../.." && pwd)
exec node "$root/tools/music/build.mjs" "$folder" "$root/src/music" "$@"
