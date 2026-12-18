#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .build
target="$PWD/.build/minio"
release=RELEASE.2025-10-15T17-29-55Z
src=$(go mod download -json github.com/minio/minio@"$release" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["Dir"] if "Dir" in d else sys.exit(d["Error"]))')
(cd "$src" && CGO_ENABLED=0 go build -p 4 -trimpath -ldflags "-s -w -X github.com/minio/minio/cmd.Version=2025-10-15T17:29:55Z -X github.com/minio/minio/cmd.ReleaseTag=$release" -o "$target" .)
docker --context desktop-linux build -t ssi-minio:"$release" -f Dockerfile .build
