#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)
tmp=$(mktemp -d "${TMPDIR:-/tmp}/fjell-fs-consumer.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cd "$root"
npm run build
npm pack --ignore-scripts --pack-destination "$tmp" > "$tmp/pack-name"
archive="$tmp/$(<"$tmp/pack-name")"
mkdir "$tmp/consumer"
cp tests/packed-consumer/crud.mjs "$tmp/consumer/crud.mjs"
cd "$tmp/consumer"
npm init -y >/dev/null
npm install --ignore-scripts --no-audit --no-fund "$archive"
timeout 15s node crud.mjs | tee "$tmp/output"
grep -Fx 'PACKED_FS_CRUD_COMPLETE' "$tmp/output"
npm audit --omit=dev --audit-level=info
