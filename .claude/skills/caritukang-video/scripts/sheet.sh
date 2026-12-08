#!/bin/bash
# Contact sheet of stills from a composition (uses an existing bundle; pass BUNDLE=1 to rebuild it).
#   ENTRY=<slug>/index.ts sheet.sh <CompositionId> <sheetName> <sec> [sec…]
#   env: ENTRY (entry file, relative to the repo root), OUT (dir, default /tmp/caritukang-sheets), SCALE (0.3)
set -euo pipefail
cd "$(dirname "$0")/../../../.."   # repo root (skill lives in <root>/.claude/skills/caritukang-video)
ENTRY=${ENTRY:?set ENTRY=<slug>/index.ts}
comp=$1; name=$2; shift 2
OUT=${OUT:-/tmp/caritukang-sheets}; mkdir -p "$OUT"
B="$OUT/bundle-${ENTRY%%/*}"
[ -n "${BUNDLE:-}" ] || [ ! -d "$B" ] && npx remotion bundle "$ENTRY" --out-dir="$B" >/dev/null 2>&1
files=()
for s in "$@"; do
	f=$(awk "BEGIN{printf \"%d\", $s*60}")
	npx remotion still "$B" "$comp" "$OUT/$name-$f.png" --frame="$f" --scale="${SCALE:-0.3}" --log=error
	files+=("$OUT/$name-$f.png")
done
python3 - "$OUT/$name.png" "${files[@]}" <<'PY'
import sys
from PIL import Image
ims=[Image.open(p) for p in sys.argv[2:]]
w,h=ims[0].size; s=Image.new('RGB',(w*len(ims),h))
for i,im in enumerate(ims): s.paste(im,(i*w,0))
s.save(sys.argv[1]); print(sys.argv[1])
PY
