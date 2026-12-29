#!/bin/bash
# Rebuild beringin, bambu and pisang from their Blender sources, then render for each one:
#   <plant>-before-after.png  the animation-bank tree next to the new one     <plant>-close.png  three close-ups
#   <plant>-move.mp4          pop-in, wind, and what it can do (roots grow, fruit ripens)
# NOBUILD=1 skips Blender. Names after the command limit it to those plants.
set -euo pipefail
cd "$(dirname "$0")/.."
B=${BUNDLE_DIR:?set BUNDLE_DIR to a scratch folder}; O=out/blender-pilot; M=$PWD/blender-pilot/models; mkdir -p "$O"
PLANTS=${*:-beringin bambu pisang}
if [ -z "${NOBUILD:-}" ]; then
	for p in $PLANTS; do /snap/bin/blender -b --factory-startup -P blender-pilot/source/pohon_$p.py -- "$M/pohon-$p.glb" "$M/pohon-$p.blend" | grep TREE & done; wait
fi
npx tsc --noEmit -p blender-pilot/tsconfig.json
npx remotion bundle blender-pilot/index.ts --out-dir="$B/bundle" >/dev/null 2>&1
still() { npx remotion still "$B/bundle" Plant "$B/$1.png" --props="$2" --log=error; }
for p in $PLANTS; do
	still "$p-was" "{\"plant\":\"$p\",\"was\":true}" &
	for v in full trunk under crown; do still "$p-$v" "{\"plant\":\"$p\",\"view\":\"$v\"}" & done
	wait
	ffmpeg -y -v error -i "$B/$p-was.png" -i "$B/$p-full.png" -filter_complex hstack -frames:v 1 "$O/$p-before-after.png"
	ffmpeg -y -v error -i "$B/$p-trunk.png" -i "$B/$p-under.png" -i "$B/$p-crown.png" -filter_complex hstack=3 -frames:v 1 "$O/$p-close.png"
	npx remotion render "$B/bundle" PlantMove "$O/$p-move.mp4" --props="{\"plant\":\"$p\",\"move\":true,\"look\":{\"wind\":0.6}}" --log=error
done
