# Example: Pondasi Cakar Ayam (the reference video)

The video that defined every locked item. It is shown here as a per-video folder at the repo root would look,
**minus `kit/`**. `scripts/scaffold.sh` copies `templates/kit/` in next to these files.

| File | Role |
|---|---|
| `script.md` | Approved plan: A1 topic, A2 VO script, A3 section visuals, A4 setting, plus VO/SFX/timing notes |
| `story.ts` | Story clock: `SEC` windows (hook, m1…s4, recap, cta) and `EV` beats, 0–60.5 s |
| `timing.ts` | Real clock: `SLUG`, the `WARP` real→story map, `VO` starts, `SFX` cues, `CAPTIONS` (Scribe word times), `FAST_SPEED` |
| `CakarAyamVideo.tsx` | Composition: sky, `ThreeCanvas`, camera `SHOTS` per section, overlays (TopicHeader, RecapCards, CtaPhone, Disclaimer, QuickCaptions, BrandTag), VO and SFX `Sequence`s |
| `Footing.tsx` | Topic-specific 3D (footings, rebar cage, pour, load spread). Each new topic replaces this with its own scene file(s). |
| `Root.tsx` / `index.ts` | `CakarAyamFast` (final, 63 s) and `CakarAyamFull` (71.6 s), registered for `npx remotion render cakar-ayam/index.ts …` |

Audio it expects (from the repo root):

- `public/cakar-ayam/vo/01-hook.mp3 … 11-cta.mp3` and `public/cakar-ayam/vo-fast/`, the per-video VO.
- `public/sfx/*.mp3` and `public/caritukang-screen.mp4`, which are shared by every video.

Final render: `out/cakar-ayam-fast-63s.mp4`.
