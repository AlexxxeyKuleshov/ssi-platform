#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
password=$(sed -n 's/^SSI_STORAGE_PASSWORD=//p' database/.env.local)
bucket="ssi-check-$(openssl rand -hex 8)"
endpoint="http://127.0.0.1:9000"
curl -fsS --retry 8 --retry-connrefused --retry-delay 1 "$endpoint/minio/health/live"
s3() {
  printf 'user = "ssi_storage:%s"\n' "$password" |
    curl --config - --aws-sigv4 "aws:amz:us-east-1:s3" -fsS "$@"
}
s3 -X PUT "$endpoint/$bucket"
cleanup() {
  s3 -X DELETE "$endpoint/$bucket/test.txt"
  s3 -X DELETE "$endpoint/$bucket"
}
trap cleanup EXIT
s3 --data-binary "$bucket" -X PUT "$endpoint/$bucket/test.txt"
[[ $(s3 "$endpoint/$bucket/test.txt") == "$bucket" ]]
echo "MinIO S3 write/read OK"
