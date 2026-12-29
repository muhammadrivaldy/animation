# Realistic assets: the standard (user, 2026-12-28)

The user approved the Blender mango tree and set it as the standard: **every asset in a new video must be as realistic as that tree.** Lights, ink, captions, camera and everything else in `locked-specs.md` stay as they are. Only how assets are modelled and surfaced changes.

- **Applies to:** new videos and new assets.
- **Does not apply to:** finished videos and their `kit/` copies. Never update those.
- **Reference asset:** `blender-pilot/` at the repo root. Look at `out/blender-pilot/tree-blender.png`, `trunk.png` and `close.png` before modelling; if they are missing, make them with `BUNDLE_DIR=<scratch folder> blender-pilot/render.sh`.
- **For another plant:** start from the shared parts, `plantKit.tsx` (wind, wood, leaves, painted skins, ink) and `source/plant.py`, `skeleton.py`, `paint.py`, `viewer.py`. `PlantShot.tsx` shows it next to its animation-bank version.
- **For a built thing** (steel, concrete, plastic, board): start from `source/solid.py` (sweeps, folded sheet, bolts, screws, baked shade), `source/surfaces.py` (painted surfaces) and `@bank/core/lib/solid` (toon light, relief, sky reflection, section cut, ink). Work in `blender-pilot/assets/<id>/` (`asset.tsx`, `meta.json`, `files/`). `bank/` renders any bank asset, or `v: "new"` for yours: bundle it, then `bank/shots.sh`. Send it with `node blender-pilot/bank/submit.mjs <id>`.
- Traps: vertex colours are clipped to 0..1, so variants must stay in that range. Ceilings need `bounce` and `receive={false}`, or they turn dark and show the frame's shadow through the boards.

## What "as realistic as the tree" means

1. **Built the way the real thing is built or grows.** The tree has a grown skeleton, leaves in whorls at the twig ends and fruit on stalks. A house needs real tiles overlapping on battens, frames set into walls, gutters with brackets. Start from photos of the real Indonesian version, not from memory.
2. **Real sizes in metres.** For structure, the project's structural rules still win: correct order, sloof ≥ column width, and so on.
3. **Irregular where the real thing is.** Slight bends, uneven spacing, varied sizes. No perfect cylinders, no exact repeats.
4. **Painted surfaces with several layers.** Base colour, variation, wear, dirt near the ground, stains, plus relief that catches the light. A single flat colour or one obvious repeating pattern is not enough.
5. **Depth from light.** Creases, undersides and inner parts are darker (baked open-air shading); edges and wet or waxy parts catch a soft highlight.
6. **Small life details.** Fallen leaves, lichen, an old pruning scar. Two or three per asset, not clutter.
7. **Still our look.** Ink on the outline and gaps only, thinner on thin parts; soft three-step toon light; the locked scene lights. It is a realistic illustration, not a photo, and not PBR.

## How to make one

| Step | Where | Notes |
|---|---|---|
| Model script | `source/<asset>.py` | Run headless: `blender -b --factory-startup -P … -- out.glb out.blend`. Blender 5.2 LTS. Blender's Python has numpy but no PIL. |
| Painted surfaces | script-made PNGs | Seamless where they tile, real size known in metres (`source/bark.py`, `source/skins.py`). No downloaded photos or textures. |
| Model file | `models/<asset>.glb` | Shapes only, no materials. Extra data (open air, dirt, branch coordinates) goes in vertex colours and UV layers. |
| Component | `<Asset>Blender.tsx` | Loads through `useGlb.ts` (it suspends, so no frame renders before the model arrives), adds toon light, ink, wind and state. |
| Viewing file | `models/<asset>.blend` | So the user can open it. If they edit it by hand, it becomes the master: stop running the script. |

- Bundle files with `new URL('./models/x.glb', import.meta.url).href`; no config change needed.
- Moving parts (doors, wheels, fruit) stay separate objects, driven by 0..1 props or `t`. Never an internal clock.
- Many copies of one small thing (leaves, tiles, bricks) use instancing.
- Things that belong together share one motion function, so they never come apart (`SWAY`).
- Section cuts must show solid material. Cut faces are modelled, never an open hollow mesh.
- To use a finished asset in a video, get it from animation-bank: `get_asset` with `target: "kit"` gives the code and the commands that copy its models, surfaces and missing core files. Drafts the user has not approved are not in the bank yet.
- To send one to the bank, call `create_asset`/`update_asset` with `files` (absolute paths of the `.glb` and `.png`). In the bank, `plantKit.tsx` is `@bank/core/lib/plants` and `useGlb.ts` is `@bank/core/lib/glb`; keep the copies the same.

## Checks before showing the user

- [ ] Full view, one close-up per material, and one view from below or behind, looked at **full size**, next to photos of the real thing.
- [ ] Each state at 0, middle and 1. Nothing left floating (the tree once kept bare fruit stalks at `fruit: 0`).
- [ ] The motion clip, looking for flicker, jumps and parts that separate, and for wind moving things that stand or lie on the ground.
- [ ] The render log has no `ERROR:` line. A broken shader does not stop the render; it only draws black.
- [ ] Render time against the old version. The tree costs 6.0 s against 5.2 s for 180 frames.
- [ ] File size. The tree is about 22 MB with its surfaces. Small props should be far smaller.
- [ ] `tsc` passes, and `git status` shows no finished video changed.

Show the user a before/after. An asset only counts as done after they approve it.

## Status

| Asset | Realistic version |
|---|---|
| Mango tree | ✅ approved 2026-12-28, `blender-pilot/PohonManggaBlender.tsx` (one shape; can be turned and scaled). In animation-bank: `pohon-mangga` v2 |
| Pohon beringin, bambu, pisang | ✅ approved 2026-12-28, `blender-pilot/Pohon{Beringin,Bambu,Pisang}Blender.tsx` (one shape each, no `seed`; pictures from `render-plants.sh`). In animation-bank: v2 of `pohon-{beringin,bambu,pisang}` |
| Cakar ayam cage, rangka baja ringan, toren, plafon gypsum, drill (`bor` in properti-renovasi) | ✅ approved 2026-12-29: `cakar-ayam-rebar-cage` v2, `rangka-atap-baja-ringan` v2, `toren-detail` v3, `plafon-gypsum` v2, `properti-renovasi` v3 |
| Tembok bata merah, tembok bata ringan, menara TOA, musholla, pintu rumah, the other six properti-renovasi items | Kept: judged realistic enough on 2026-12-29. They are PBR without ink, so check them beside the inked ones in a shot |
| Main house, furniture and yard included | ✅ approved 2026-12-29: `main-house` v5 (five models, scripts `blender-pilot/source/rumah*.py`; **whole house by default**, `potong: 1` = the cut view, `potong` 0 → 1 opens it; other props as in v4, `m` no longer needed; fits `rangka-atap-baja-ringan` and `plafon-gypsum`, both with `potong: 1`) |
| Gedung aula / serbaguna, resepsi dressing included | ⏳ submitted 2026-12-29, awaiting approval: `gedung-aula` v2 (five models, scripts `blender-pilot/source/aula*.py`; **whole hall by default**, `potong: 1` = the cut view v1 always was, `potong` 0 → 1 opens it; `jendela` 0 → 1 opens the windows; same exports, exit door and other props as v1). Windows as the user asked: no tralis, sashes open outwards on casement stays inside the frame |
| Gedung Koperasi Desa Merah Putih | ⏳ submitted 2026-12-29, awaiting approval: `kopdes-merah-putih` v1 (30 × 20 m, script `blender-pilot/source/kopdes.py`, sizes and sources in `blender-pilot/docs/kopdes-merah-putih.md`; props `doors` 0–6, `gate`, `roof`, `village`, `stock`, `yard`, `acSpeed`; its AC units are `ac-outdoor` v1) |
| AC outdoor unit | ✅ approved 2026-12-29: `ac-outdoor` v1 (scripts `blender-pilot/source/ac_outdoor.py` + `ac.py`; wall face at z = 0, feet at y = 0; props `speed` with `t`, `bracket`, `pipes`, `dirt`, `color`) |
| Other plants, neighbourhood, soil | not yet |
| Pemeran (characters) | not yet. The 2D cast stays until the user approves a 3D look; Pak Joko first |

When planning a new video, list the assets it needs and which still lack a realistic version. Tell the user that list in the plan, and rebuild what is on screen the most first. Don't silently mix in old-style assets.
