#!/usr/bin/env bash
# Scaffold a new caritukang video as its own folder at the repo root.
#
#   scaffold.sh <slug> <Name> [repo_root]
#     slug  kebab-case folder + public/ audio namespace, e.g. pondasi-batu-kali
#     Name  PascalCase component/composition prefix, e.g. BatuKali  → BatuKaliVideo, BatuKaliFast, BatuKaliFull
#
# Result (nothing outside <root>/<slug>/ and <root>/public/<slug>/ is touched):
#   <slug>/index.ts  Root.tsx  <Name>Video.tsx  story.ts  timing.ts  Footing.tsx  script.md
#   <slug>/kit/      locked kit (copied from templates/kit — do not edit per video)
#   public/<slug>/vo  public/<slug>/vo-fast   (per-video VO; sfx/ + caritukang-screen.mp4 stay shared)
#
# The files start as a copy of examples/cakar-ayam (a working, rendered video), so the locked look,
# captions, BrandTag, TopicHeader, recap and CTA come along. Replace story/timing/scenes per the plan.
set -euo pipefail
SLUG=${1:?slug}; NAME=${2:?Name}
SK="$(cd "$(dirname "$0")/.." && pwd)"
ROOT=${3:-$(cd "$SK/../../.." && pwd)}   # default: the repo root that holds .claude/
DEST="$ROOT/$SLUG"
[[ -e "$DEST" ]] && { echo "exists: $DEST" >&2; exit 1; }
[[ -d "$ROOT/public/sfx" && -f "$ROOT/public/caritukang-screen.mp4" ]] || echo "warn: shared public/sfx or public/caritukang-screen.mp4 missing in $ROOT" >&2

mkdir -p "$DEST" "$ROOT/public/$SLUG/vo" "$ROOT/public/$SLUG/vo-fast"
cp -r "$SK/templates/kit" "$DEST/kit"
EX="$SK/examples/cakar-ayam"
for f in index.ts Root.tsx story.ts timing.ts Footing.tsx; do cp "$EX/$f" "$DEST/$f"; done
cp "$EX/CakarAyamVideo.tsx" "$DEST/${NAME}Video.tsx"
sed -i "s/CakarAyamVideo/${NAME}Video/g; s/CakarAyamFast/${NAME}Fast/g; s/CakarAyamFull/${NAME}Full/g; s#cakar-ayam/index.ts#${SLUG}/index.ts#g; s#out/cakar-ayam-fast-63s.mp4#out/${SLUG}-fast.mp4#g; s#public/cakar-ayam/#public/${SLUG}/#g" "$DEST/Root.tsx" "$DEST/${NAME}Video.tsx"
sed -i "s/export const SLUG = 'cakar-ayam';/export const SLUG = '${SLUG}';/" "$DEST/timing.ts"
sed -i "s#public/cakar-ayam/#public/${SLUG}/#g" "$DEST/timing.ts"
cat > "$DEST/script.md" <<EOF
# ${NAME} — plan & script

<!-- Paste the approved A1–A4 plan here (see the skill's references/planning.md). -->
EOF
# register the folder in tsconfig "include" so `npm run typecheck` covers it
python3 - "$ROOT/tsconfig.json" "$SLUG" <<'PY'
import json,sys
p,slug=sys.argv[1:]; c=json.load(open(p)); inc=c.setdefault('include',[])
if slug not in inc: inc.insert(len(inc)-1 if 'remotion.config.ts' in inc else len(inc), slug); json.dump(c,open(p,'w'),indent=2); open(p,'a').write('\n')
PY
echo "scaffolded $DEST"
echo "studio: npx remotion studio $SLUG/index.ts"
echo "render: npx remotion render $SLUG/index.ts ${NAME}Fast out/${SLUG}-fast.mp4 --codec=h264 --crf=18"
