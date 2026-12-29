#!/bin/bash
# uji.sh <bundle|-> <outdir> <name>='<props json>' …  test pictures of desa models, four at a time. "-" bundles afresh into $B.
cd "$(dirname "$0")/.."
B=${B:-/tmp/desa-uji}; O=$2
[ "$1" = "-" ] && { npx remotion bundle desa/index.ts --config=desa/remotion.config.ts --out-dir="$B" 2>&1 | grep -iE "error|warn|cannot" | head; }
shift 2; mkdir -p "$O"
for a in "$@"; do
	npx remotion still "$B" "${C:-Uji}" "$O/${a%%=*}.png" --config=desa/remotion.config.ts --props="${a#*=}" --gl=angle-egl --log=error 2>&1 | head -12 &
	while [ "$(jobs -r | wc -l)" -ge 4 ]; do sleep 0.2; done
done; wait
