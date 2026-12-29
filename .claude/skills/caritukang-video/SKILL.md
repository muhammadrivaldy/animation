---
name: caritukang-video
description: Plan and produce a caritukang.co explainer video (Indonesian, 9:16, masalah→solusi, ElevenLabs VO + SFX, Site Cutaway 3D in Remotion + R3F) for a new home-building / renovation topic, reusing the locked look of the "Pondasi Cakar Ayam" video. Use when the user mentions this skill, "video caritukang", "video topik baru kayak cakar ayam", "bikin video masalah solusi", or asks for a new topic video that ends with the caritukang.co invitation. Use it for any new construction explainer video in this repo.
---

# caritukang explainer video

A repeatable pipeline. This skill folder is self-contained:

| Path (inside this skill) | What |
|---|---|
| `templates/kit/` | The locked kit: captions, BrandTag, TopicHeader, recap, CTA phone, Poster thumbnail (`Thumbnail.tsx`), stage/camera helpers, neighbourhood, house, soil, materials (`lib/`). Copied into every video, never edited per video. |
| `examples/cakar-ayam/` | The finished reference video **Pondasi Cakar Ayam**: `script.md` (approved plan), `caption.md` (Instagram caption), `Thumbnail.tsx` (cover) + all its code. Render `out/cakar-ayam.mp4` (4 pairs, 62.8 s at 1.14×). |
| `scripts/scaffold.sh` | Creates a new video folder at the repo root from the kit + example. |
| `scripts/audio.sh`, `scripts/sheet.sh` | VO/SFX processing, still contact sheets. |
| `references/` | Locked specs, the realistic asset standard, planning templates, production steps. |

**Repo layout: one video per root folder.** Each video lives in `<repo root>/<slug>/` with its own `index.ts`, `Root.tsx`, scenes, `Thumbnail.tsx`, `script.md`, `caption.md` and a copy of `kit/`. Only `public/` is shared:
`public/sfx/` (SFX library) and `public/caritukang-screen.mp4` serve every video. A video's own VO lives inside its folder (`<slug>/vo`, already at the 1.14× pace) and is bundled through the generated `<slug>/vo.ts`.
Render with `npx remotion render <slug>/index.ts <Name> out/<slug>.mp4 …` from the repo root. Each video has **one** composition and one output; never build a second "full"/"fast" version.

**Deliverables in `out/` (gitignored), three per video:** `out/<slug>.mp4` (the video), `out/<slug>-thumbnail.png` (the cover) and `out/<slug>-caption.txt` (the caption, plain text ready to paste). The caption's tracked source is `<slug>/caption.md`.

Talk to the user in casual Indonesian ("gue/lu"). The narration speaks to the viewer as "kamu".

## Locked: do not change unless the user explicitly asks

Exact values and code live in **`references/locked-specs.md`**. Read it before writing any code.

1. **Animation style.** Site Cutaway 3D. Toon materials. **Every asset in a new video must be as realistic as the approved Blender mango tree: read `references/realistic-assets.md` before planning or modelling any asset.** The soil is a section cut. The background is a lively neighbourhood. The camera moves actively, with hard cuts between sections and a loop back to the first shot. There are no callout cards and no 3D arrows.
2. **CC styling.** `QuickCaptions`: 1–3 words per chunk, timed to the VO words. Key words get coloured pills (red = masalah, yellow = istilah/angka, green = solusi). No trailing "." or ",".
3. **caritukang.co badge.** `BrandTag`, always on, right under the CC. It pulses while the VO says the domain.
4. **Topic header.** `TopicHeader` at the top centre: a yellow category tag, a title, and a one-line promise subtitle. It is hidden during the CTA.
5. **Voice over.**
   - Voice and model: ElevenLabs "Jonathan Wiratama" (`QC3gSHMyKh8m20lGyUNZ`), `eleven_v4`.
   - Fixed tags: `[dramatically]` on the hook, `[excited]` on the first solusi, `[warmly]` on the CTA.
   - Write numbers as words. Write the domain as **"caritukang dot ko"**. Write spoken acronyms in lowercase ("toa") so they are not spelled out.
   - **Pace is locked at 1.14×, length is not.** Time everything from the VO takes, then the one composition plays the whole edit, VO included, at 1.14× (`PACE`), with `vo/` pre-tempo'd by the same factor so picture and VO always match. The video's length follows the content.
6. **caritukang.co outro.** Locked CTA lines plus the phone showing `public/caritukang-screen.mp4`, then the camera glides back to shot 1. Mention only these features: finding a tukang online and reviews.
7. **Instagram caption.** Every video ships with a caption (`<slug>/caption.md`, copied to `out/<slug>-caption.txt`): a hook line, a short summary with the count of masalah (no list, no numbers), "Tonton sampai habis", the fixed caritukang.co line, and about 6 hashtags ending in `#caritukang`.
8. **Thumbnail.** Every video ships with `out/<slug>-thumbnail.png`, the locked **Poster** style (`kit/Thumbnail.tsx`): the video's own 3D scene frozen at the hook's worst moment, the house in the upper half, and the hook as a big Anton title at the bottom left (small white line, huge yellow key word, white line + red label).

Per topic, only the **content** changes: the header text, the script, the scenes and setting, the recap items, the topic-specific SFX, the caption text, and the thumbnail's title words and frozen frame.

## Phase A: planning (discussion, text only, no code)

Go one phase at a time. End each phase with a short question and wait for the user's approval or edits before moving on. Templates and the worked example are in **`references/planning.md`**.

1. **Pendalaman topik.**
   - Who the viewer is, and the one core message.
   - Real, common problems, each paired with its fix. There is no fixed number of pairs: use as many as the topic needs, and give the estimated length (planning.md).
   - Typical numbers, always phrased with "biasanya/sekitar".
   - Myths, and the safety disclaimer line.
   - A proposed header: tag, title, subtitle.
   - Close by asking which pairs to keep.
2. **Script.**
   - Format: the table `# | Waktu | Visual | Caption | Narasi (VO) | SFX`.
   - Structure: hook (problem first) → MASALAH/SOLUSI ×N → rangkuman → the locked CTA.
   - Keep each line inside its per-section word budget (planning.md) and state the estimated video length.
3. **Visual per section (teks).** For each section, describe:
   - the shot and camera move;
   - what moves, and on which spoken word;
   - the colour state (red = problem, green = fix);
   - which existing kit parts are reused and what must be modelled new, including parts that still lack a realistic version (`references/realistic-assets.md`, Status).
4. **Latar tempat.** For each section, describe the place: street, inside a room, roof, site pit, and so on.
   - Note the time of day and the continuity between sections.
   - Keep the background lively: neighbours, trees, poles, washing lines.
   - Say what the kit already has and what must be built.

When all four are approved, scaffold the folder (Phase B step 1) and save the plan to `<slug>/script.md`. Use the same layout as `examples/cakar-ayam/script.md`.

## Phase B: production (after the plan is approved)

Follow **`references/production.md`** step by step. In short:

1. **Scaffold the topic folder.**
   - Run `scripts/scaffold.sh <slug> <Name>`. It creates `<root>/<slug>/` (a working copy of the cakar ayam example, renamed, plus `kit/`) with an empty `vo/` and an empty `vo.ts`.
   - Then rewrite `story.ts`, `timing.ts`, `<Name>Video.tsx` and replace `Footing.tsx` with the topic's own scene files. Import the kit only through `./kit/…`; never edit `kit/` per video.
   - `Root.tsx` already registers the one composition, `<Name>`.
2. **Build and check the scenes.** Build the scenes on the story clock. Check them with still contact sheets before any audio.
3. **Make the VO.**
   - Tell the user the estimated ElevenLabs credits in one line first.
   - Generate one file per line with **one take** (`generations_count: 1`). The 1.14× pace is added locally afterwards, for free.
   - Transcribe the picks with Scribe (free) to get word timestamps.
   - Normalise loudness with `scripts/audio.sh`.
4. **Add SFX.** Reuse the shared `public/sfx/` library first. Generate only the missing sounds: short prompts, one sound each.
5. **Write `timing.ts`.**
   - Warp anchors that pin story events to spoken words.
   - VO start times.
   - Captions built from the word starts.
   - SFX cues and the brand pulse.
6. **Render the video.**
   - Render `<Name>` to `out/<slug>.mp4` (one render, one deliverable).
   - Verify duration, loudness (about −15 LUFS) and frames.
   - Send `out/<slug>.mp4`.
7. **Write the Instagram caption.** Write `<slug>/caption.md` in the locked format (`references/locked-specs.md` §7), copy the text to `out/<slug>-caption.txt`, and show it in chat too.
8. **Render the thumbnail.** Fill in `<slug>/Thumbnail.tsx` (frozen story time, camera pose, title words; `references/locked-specs.md` §8), render it to `out/<slug>-thumbnail.png`, check it, and send it.

A video is not finished until all three are in `out/`: the mp4, the thumbnail and the caption.

## Rules that bite

- **Private data in the recording.** Never use more than the first 12.6 s of the raw recording `assets/recordings/video-caritukang.mp4`. After about 14 s it shows Google account data.
- **ElevenLabs credits.**
  - Generations spend the user's credits. Never re-call a generation to retry.
  - One take per line: always pass `generations_count: 1` (the tool defaults to 2).
  - Don't poll a run; one `creative_get_flow_run_status` call after transcription is fine.
- **Time.** All motion comes from `useCurrentFrame()`. Scenes run on the story clock `storyT(real)`. Captions, VO and SFX run on the real clock.
- **Rendering.** Render on the local AMD GPU (`angle-egl` is set in `remotion.config.ts`). Run long renders in the background.
- **Dimensions.** Treat sizes as typical values, never as engineering advice. Keep the disclaimer on screen while sizes are shown.
- **Feedback first.** Before inventing anything new, check the past feedback in `references/locked-specs.md` (the "Rejected" list).
