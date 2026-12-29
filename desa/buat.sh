#!/bin/bash
# buat.sh <script>[:<part>] …  builds models with Blender, up to 6 at a time: desa/source/<script>.py → desa/model/*.bin
# A script with a line "# bagian: a b c" is split: every named function runs in its own Blender.
cd "$(dirname "$0")/source"
for s in "$@"; do
	parts=$(grep -m1 '^# bagian:' "${s%%:*}.py" | cut -d: -f2)
	if [ "$s" = "${s%%:*}" ] && [ -n "$parts" ]; then for p in $parts; do echo "$s:$p"; done; else echo "$s"; fi
done | xargs -P "${P:-6}" -I{} sh -c 's=${1%%:*}; b=${1#"$s"}; BAGIAN=${b#:} blender -b --factory-startup --python-expr "import sys; sys.path.insert(0, \".\")" -P "$s.py" 2>&1 | grep -E "MODEL|Error|error|line [0-9]|^    |assert" | cut -c1-260 | sed "s|^|[$1] |"' _ {}
