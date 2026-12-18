#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
if [[ ! -e .env ]]; then
  token=$(openssl rand -hex 32)
  printf 'SSI_API_TOKEN=%s\n' "$token" >.env
fi
export SSI_API_TOKEN="$(sed -n 's/^SSI_API_TOKEN=//p' .env)"
export SSI_APP_PASSWORD="$(sed -n 's/^SSI_APP_PASSWORD=//p' ../../database/.env.local)"
[[ -n "$SSI_APP_PASSWORD" ]]
exec target/debug/ssi-api
