#!/usr/bin/env bash
# Builds the music of the game: src/music/<track>.ogg and src/music/tracks.json, and writes docs/credits.md.
#
#   tools/music/build.sh <folder> [menu] [wave[=number]] [boss[=number]]
#
# <folder> holds the sources. Only what is named is built, the rest stays as it is. Without a name everything is.
#
# menu: the pieces that take turns in the menus, listed in tools/music/menu.json in their order. Each plays through
#   once, without a loop. "file" is the original inside of <folder>, "to" the second where it is cut off (none: whole),
#   "fade" the seconds of its fade-out. Silence at both ends is removed. Author and licence may be given as well, see
#   COMMON in build.mjs. A piece that is taken off the list leaves its .ogg behind: delete it.
# wave, boss: loops (WAV). <folder>/tracks.json is a list of { slot, n, loop, title, author, licence, licence_url,
#   page_url, favourite }, "loop" names the WAV file. The favourite is taken, "wave=2" takes number 2.
set -euo pipefail
folder=$(realpath "$1"); shift
root=$(cd "$(dirname "$0")/../.." && pwd)
exec node "$root/tools/music/build.mjs" "$folder" "$root/src/music" "$@"
