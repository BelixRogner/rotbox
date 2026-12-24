#!/usr/bin/env bash
# Publishes the current main branch on GitHub, not the local working copy. Needs the GitHub CLI and permission to deploy.
set -euo pipefail
cd "$(dirname "$0")/.."

git fetch -q origin main
if [ -n "$(git status --porcelain)" ] || [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
  echo "Note: your working copy differs from origin/main. Only origin/main ($(git rev-parse --short origin/main)) gets published."
fi

last=$(gh run list --workflow deploy.yml --limit 1 --json databaseId -q '.[0].databaseId // 0')
gh workflow run deploy.yml --ref main
for _ in $(seq 1 20); do
  run=$(gh run list --workflow deploy.yml --limit 1 --json databaseId -q '.[0].databaseId // 0')
  [ "$run" != "$last" ] && exec gh run watch "$run" --exit-status --interval 10
  sleep 2
done
echo "The run did not show up. See: gh run list --workflow deploy.yml" >&2
exit 1
