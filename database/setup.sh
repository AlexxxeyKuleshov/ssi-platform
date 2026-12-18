#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
file=database/.env.local
if [[ ! -e "$file" ]]; then
  set -C
  admin=$(openssl rand -hex 24)
  app=$(openssl rand -hex 24)
  storage=$(openssl rand -hex 24)
  printf 'MONGO_ADMIN_PASSWORD=%s\nSSI_APP_PASSWORD=%s\nSSI_STORAGE_PASSWORD=%s\n' "$admin" "$app" "$storage" > "$file"
fi
docker --context desktop-linux compose --env-file "$file" "$@"
