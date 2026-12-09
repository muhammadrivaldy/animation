#!/usr/bin/env bash
# Scaffold a new caritukang video as its own folder at the repo root.
#
#   scaffold.sh <slug> <Name> [repo_root]
#     slug  kebab-case folder + public/ audio namespace, e.g. pondasi-batu-kali
#     Name  PascalCase component/composition name, e.g. BatuKali  → BatuKaliVideo, composition BatuKali
#
# Result (nothing outside <root>/<slug>/ is touched, apart from adding <slug> to tsconfig include):
#   <slug>/index.ts  Root.tsx  <Name>Video.tsx  Thumbnail.tsx  story.ts  timing.ts  Footing.tsx  script.md  caption.md  vo.ts
#   <slug>/kit/      locked kit (copied from templates/kit — do not edit per video)
#   <slug>/vo        per-video VO, already at the 1.14× pace, bundled via vo.ts (public/sfx + public/caritukang-screen.mp4 stay shared)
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

mkdir -p "$DEST/vo"
cp -r "$SK/templates/kit" "$DEST/kit"
EX="$SK/examples/cakar-ayam"
for f in index.ts Root.tsx story.ts timing.ts Footing.tsx Thumbnail.tsx; do cp "$EX/$f" "$DEST/$f"; done
cp "$EX/CakarAyamVideo.tsx" "$DEST/${NAME}Video.tsx"
sed -i "s#cakar-ayam/index.ts CakarAyam out/cakar-ayam.mp4#${SLUG}/index.ts ${NAME} out/${SLUG}.mp4#g; s#cakar-ayam/index.ts CakarAyamThumbnail out/cakar-ayam-thumbnail.png#${SLUG}/index.ts ${NAME}Thumbnail out/${SLUG}-thumbnail.png#g; s/CakarAyamVideo/${NAME}Video/g; s/CakarAyamThumbnail/${NAME}Thumbnail/g; s/id=\"CakarAyam\"/id=\"${NAME}\"/g" "$DEST/Root.tsx" "$DEST/${NAME}Video.tsx" "$DEST/Thumbnail.tsx"
# empty VO index until the first VO lands in vo/; rerun `audio.sh index <slug>` after every VO change
"$SK/scripts/audio.sh" index "$DEST" >/dev/null
cat > "$DEST/script.md" <<EOF
# ${NAME} — plan & script

<!-- Paste the approved A1–A4 plan here (see the skill's references/planning.md). -->
EOF
cat > "$DEST/caption.md" <<EOF
# Instagram caption — ${NAME}

<!-- Write it after the render, in the locked format (references/locked-specs.md §7), then copy the text to out/${SLUG}-caption.txt. -->
EOF
# register the folder in tsconfig "include" so `npm run typecheck` covers it
python3 - "$ROOT/tsconfig.json" "$SLUG" <<'PY'
import json,sys
p,slug=sys.argv[1:]; c=json.load(open(p)); inc=c.setdefault('include',[])
if slug not in inc: inc.insert(len(inc)-1 if 'remotion.config.ts' in inc else len(inc), slug); json.dump(c,open(p,'w'),indent=2); open(p,'a').write('\n')
PY
echo "scaffolded $DEST"
echo "studio: npx remotion studio $SLUG/index.ts"
echo "render: npx remotion render $SLUG/index.ts ${NAME} out/${SLUG}.mp4 --codec=h264 --crf=18"
echo "cover:  npx remotion still $SLUG/index.ts ${NAME}Thumbnail out/${SLUG}-thumbnail.png"
