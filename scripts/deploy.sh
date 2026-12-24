#!/usr/bin/env bash
# Builds the game and publishes it. Browser files go to the folder of the web server, the game server
# into its Docker Compose folder. Restarting the server ends running online games.
#   ROTBOX_WEB     folder the web server delivers
#   ROTBOX_SERVER  folder with the docker-compose.yml of the game server
set -euo pipefail
cd "$(dirname "$0")/.."
web="${ROTBOX_WEB:-$HOME/.local/share/boards/rotbox}"
server="${ROTBOX_SERVER:-$HOME/homelab/docker/rotbox}"

# Browser and server refuse to talk to each other unless they come from the same build
ROTBOX_BUILD="$(git rev-parse --short HEAD)-$(date +%s)"
export ROTBOX_BUILD
npm run build

mkdir -p "$server/app" "$web"
cp dist-server/server.mjs "$server/app/server.mjs"
docker compose --project-directory "$server" up -d --wait --force-recreate
rsync -a --delete dist/ "$web/"
echo "Published build $ROTBOX_BUILD"
