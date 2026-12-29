#!/bin/bash
# Check the layout, then render the map, the aerial view and the keliling desa preview into out/desa/.
set -euo pipefail
cd "$(dirname "$0")/.."
B=${BUNDLE_DIR:?set BUNDLE_DIR to a scratch folder}; O=out/desa; mkdir -p "$O"
desa/check.sh
npx tsc --noEmit -p desa/tsconfig.json
npx remotion bundle desa/index.ts --out-dir="$B" >/dev/null 2>&1
npx remotion still "$B" Peta "$O/peta.png" --log=error &
npx remotion still "$B" Aerial "$O/aerial.png" --log=error &
wait
[ "${1:-}" = stills ] || npx remotion render "$B" KelilingDesa "$O/keliling-desa.mp4" --crf=20 --concurrency=4 --log=error
