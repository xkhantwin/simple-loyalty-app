#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
dir=$(mktemp -d "${TMPDIR:-/tmp}/simple-loyalty.XXXXXX")
# Run only on a new, empty database. Never reset the active demo.
export LOYALTY_TEST_DIR="$dir"
node node_modules/vite/bin/vite.js --mode mock --port 5297 --strictPort >"$dir/server.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
sleep 1
kill -0 "$pid" || { cat "$dir/server.log"; exit 1; }
TEST_URL=http://localhost:5297 node tests/browser.mjs
