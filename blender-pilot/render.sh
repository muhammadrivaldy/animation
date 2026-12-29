#!/bin/bash
# Rebuild the model and skins from the Blender source, then render the stills:
#   compare.png  the two current trees next to the Blender tree      close.png, trunk.png  the Blender tree close up
set -euo pipefail
cd "$(dirname "$0")/.."
B=${BUNDLE_DIR:?set BUNDLE_DIR to a scratch folder}; O=out/blender-pilot; M=$PWD/blender-pilot/models; mkdir -p "$O"
/snap/bin/blender -b --factory-startup -P blender-pilot/source/pohon_mangga.py -- "$M/pohon-mangga.glb" "$M/pohon-mangga.blend" | grep TREE
npx tsc --noEmit -p blender-pilot/tsconfig.json
npx remotion bundle blender-pilot/index.ts --out-dir="$B/bundle" >/dev/null 2>&1
npx remotion still "$B/bundle" TreeBlender "$O/tree-blender.png" --log=error &
npx remotion still "$B/bundle" TreeBlender "$O/close.png" --props='{"tree":"blender","view":"crown","ripe":0.55}' --log=error &
npx remotion still "$B/bundle" TreeBlender "$O/trunk.png" --props='{"tree":"blender","view":"trunk","ripe":0.55}' --log=error &
wait
ffmpeg -y -v error -i "$O/tree-kit.png" -i "$O/tree-bank.png" -i "$O/tree-blender.png" -filter_complex hstack=3,scale=1800:-1 -frames:v 1 "$O/compare.png"
