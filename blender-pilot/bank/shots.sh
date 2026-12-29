#!/bin/bash
# shots.sh <bundle> <outdir> <name>=<json> …   renders stills side by side, four at a time
B=$1; O=$2; shift 2; mkdir -p "$O"; n=0
for a in "$@"; do
	npx remotion still "$B" Asset "$O/${a%%=*}.png" --props="${a#*=}" --gl=angle-egl --log=error 2>&1 | grep -iE "error|warn" | head -8 &
	n=$((n+1)); [ $((n%4)) = 0 ] && wait
done; wait
