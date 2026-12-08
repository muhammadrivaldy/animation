# Phase B: production

The reference implementation is `examples/cakar-ayam/` in this skill (`CakarAyamVideo.tsx`, `story.ts`, `timing.ts`, `Footing.tsx`).

This skill's folder is `.claude/skills/caritukang-video/`. Below, that path is written as `$SK`. Run every command from the repo root.

---

## B1 · Scaffold

```bash
$SK/scripts/scaffold.sh <slug> <Name>      # e.g. pondasi-batu-kali BatuKali
```

It creates (and refuses to overwrite an existing folder):

```
<slug>/                                  one folder per video at the repo root
  index.ts        registerRoot(Root)
  Root.tsx        <Name>Fast (final, ~63 s) + <Name>Full
  <Name>Video.tsx Scene (3D) + overlays + audio  (starts as the cakar ayam composition, renamed)
  story.ts        FPS = 60, SEC {hook, m1, s1, …, recap, cta, back} + EV (story seconds), ramp/pop
  timing.ts       SLUG, WARP, VO, SFX, BRAND_PULSE, CAPTIONS, DURATION, FAST_*
  Footing.tsx     cakar ayam scene parts: replace with the topic's own files (paint() from kit/mats.ts)
  script.md       the approved A1–A4 plan
  kit/            locked kit copied from $SK/templates/kit (do not edit per video)
public/<slug>/vo/, public/<slug>/vo-fast/        per-video VO (staticFile(`${SLUG}/vo/...`))
public/sfx/, public/caritukang-screen.mp4        shared by every video (reuse, don't copy)
assets/audio/<slug>/vo-takes/, sfx-raw/          raw downloads (not bundled)
```

Remotion resolves `public/` from the repo root, so `staticFile()` works from any `<slug>/index.ts`.
The scaffold adds `<slug>` to `tsconfig.json` `include`, so `npm run typecheck` covers it. Preview with `npx remotion studio <slug>/index.ts`.
The first video, `cakar-ayam/`, already lives at the repo root in this layout (its raw takes are in `assets/audio/cakar-ayam/vo-takes/`).

The scaffold already wires the locked pieces; keep them exactly as `CakarAyamVideo` does:

```tsx
const real = (frame / fps) * speed;
const t = storyT(real);                       // scene + BrandKit overlays use story t
const captions = useMemo(() => CAPTIONS.map((c) => ({...c, t: c.t / speed, end: c.end === undefined ? undefined : c.end / speed})), [speed]);
…
<RewindOverlay t={t} at={REWIND} />
<TopicHeader t={t} fps={fps} tag="…" title="…" subtitle="…" hide={SEC.cta} />
<RecapCards t={t} fps={fps} items={RECAP} win={SEC.recap} />
<CtaPhone t={t} fps={fps} speed={speed} win={SEC.cta} screenAt={realT(SEC.cta[0] + 0.15)} screenLen={realT(SEC.cta[1] - 0.15) - realT(SEC.cta[0] + 0.15)} />
<Disclaimer t={t} win={[…]} text="Ukuran tipikal … · ikuti gambar struktur & saran ahli" />
<QuickCaptions chunks={captions} />
<BrandTag pulse={real >= BRAND_PULSE[0] && real < BRAND_PULSE[1] ? Math.sin(((real - BRAND_PULSE[0]) / (BRAND_PULSE[1] - BRAND_PULSE[0])) * Math.PI) : 0} />
{VO.map((v) => <Sequence key={v.file} from={Math.round((v.at / speed) * fps)} layout="none"><Html5Audio src={staticFile(`${voDir}/${v.file}.mp3`)} /></Sequence>)}
{SFX.map((x, i) => <Sequence key={i} from={Math.round((x.at / speed) * fps)} layout="none"><Html5Audio src={staticFile(`sfx/${x.file}.mp3`)} volume={x.vol} /></Sequence>)}
```

`voDir` is `` `${SLUG}/${speed === 1 ? 'vo' : 'vo-fast'}` ``. `<slug>/Root.tsx` registers both cuts:
- `<Name>Full` with `durationInFrames={DURATION}`;
- `<Name>Fast` with `durationInFrames={FAST_DURATION}` and `defaultProps={{speed: FAST_SPEED}}`.

## B2 · Build scenes on the story clock

- Before any audio exists, lay out `SEC` from the script's planned times, then key `EV` and the camera keys per section.
- Check frames with contact sheets. Set `OUT` to the session scratchpad:

  ```bash
  ENTRY=<slug>/index.ts OUT=<scratchpad> $SK/scripts/sheet.sh <Name>Full name 1.4 8.3 12.0
  ```

  The times are in seconds. The sheet is written to `$OUT/name.png`. Read it. Pass `BUNDLE=1` after code changes to rebuild the bundle.
- Before showing the user, check:
  - ink and toon look;
  - captions centred and inside the frame;
  - nothing hidden by soil faces (see the `NO_FACE` trick in `kit/SoilSection.tsx`);
  - real construction order.

## B3 · VO (ElevenLabs MCP, `plugin:elevenlabs:elevenlabs`)

1. Call `creative_create_flow` once and reuse its `flow_id` for every call.
2. Call `account_get_usage` and tell the user the estimate in one line. The cost is about 15 credits per second of speech × 2 takes, so about 1,800 credits for a full video.
3. Make one `creative_generate_speech` call per section, run in parallel:
   - `model_id: eleven_v4`, `voice_id: QC3gSHMyKh8m20lGyUNZ`, with the tags from locked-specs §5;
   - leave `generations_count` at its default of 2.
4. Call `creative_get_generations` (up to 4 ids per call, free) and use the `preview_url`s to download:

   ```bash
   curl -sfL -o NN-sec-a.mp3 "<url>"
   ```

   Save the files into `assets/audio/<slug>/vo-takes/`, then check their lengths with ffprobe.
5. Pick a take per section. By default take A, unless B fits the slot better.
6. Get word timestamps:
   - Call `creative_add_flow_asset_node` with the take's `generation_id`. If it returns the original TTS node, use that node.
   - Call `creative_transcribe_audio` with `model_id eleven_scribe_v1` and `connect_from: [node]`. It costs 0 credits.
   - Make one `creative_get_flow_run_status` call with all the session ids. It returns `transcripts[].words[]` with start and end times in seconds.
   - Check that the transcript matches the script, including "titik ko".
7. Normalise into the topic's `vo/` folder:

   ```bash
   $SK/scripts/audio.sh vo <in.mp3> <public/<slug>/vo/NN-sec.mp3>
   ```

Never re-call a generation to retry. Ask the user before regenerating a line, and say what it costs.

## B4 · SFX

- **Reuse first.** The shared `public/sfx/` already has these sounds, each peak-normalised to −1 dBFS and trimmed:

  | File | Sound |
  |---|---|
  | slump | heavy thud and crack |
  | creak | ground creak |
  | rewind | tape rewind |
  | pop | UI pop |
  | shovel | one scoop |
  | drip | water drip |
  | crack | concrete crack |
  | sand | sand pour |
  | clank | rebar set down |
  | buzz | error buzz |
  | twang | string pluck |
  | ting | small metal ting |
  | hammer | two knocks on wood |
  | pour | wet concrete |
  | ding | positive chime |
  | swoosh | airy transition |

- **New sounds.** Call `creative_generate_in_flow` with `node_type 'sfx'` and `model_id eleven_text_to_sound_v3`. Default count is 4, which costs about 70 credits.
  - Write one short prompt per sound, describing only the sound, with no visual words (e.g. "Water pipe bursting, sudden hiss and splash").
  - Download the result to `assets/audio/sfx-raw/<name>.mp3`, then process it:

    ```bash
    $SK/scripts/audio.sh sfx <raw.mp3> public/sfx/<name>.mp3 <seconds>
    ```

    This strips leading silence, trims, fades out and peak-normalises the sound.
- **Volumes in the mix:**
  - impacts 0.6–0.85;
  - actions 0.5–0.6;
  - UI pop or ding 0.3–0.45;
  - ambient or creak 0.3–0.55.

## B5 · `timing.ts` (real clock)

- **`VO`:** `{file, at}`. Start each line about 0.15 s after its section starts. Leave a gap of at least 0.25 s after the previous line ends.
- **`WARP`:** `[real, story]` anchors, strictly increasing.
  - Add one at every section boundary.
  - Add one per key event, at the moment the VO says its word. For example, `[1.25, 1.0]` puts the jolt on "miring".
  - The final anchor is `[REAL_TOTAL, SEC.back[1]]`.
  - Exports: `storyT(real)` and `realT(story)`.
- **`CAPTIONS`:** each chunk `t` = VO `at` + the Scribe start of the chunk's first word (the 0.05 s lead is applied automatically).
  - Set `end` on the last chunk of each section, just before the next VO line.
  - Captions follow the script's caption column exactly.
- **`SFX`:** cues in real seconds, pinned to the events. Use `realT(storyEvent)` when an event sits between anchors.
- **`BRAND_PULSE`:** from the start of "caritukang" to the end of "ko", in real seconds.
- **`FAST_TARGET = 63`** and **`FAST_SPEED = REAL_TOTAL / FAST_TARGET`**.

## B6 · Render and verify

```bash
npx remotion bundle <slug>/index.ts --out-dir=<scratch>/bundle
```

```bash
npx remotion render <scratch>/bundle <Name>Full out/<slug>-full.mp4 --codec=h264 --crf=18 --audio-bitrate=192k --log=error
```

```bash
$SK/scripts/audio.sh fast public/<slug>/vo public/<slug>/vo-fast <FAST_SPEED>
```

```bash
npx remotion render <scratch>/bundle <Name>Fast out/<slug>-fast-63s.mp4 --codec=h264 --crf=18 --audio-bitrate=192k --log=error
```

- Run renders in the background (`run_in_background`); each takes about 3–4 min on the RX 6600.
- Verify each output:
  - duration, with `ffprobe`;
  - loudness about −15 LUFS:

    ```bash
    ffmpeg -i out.mp4 -af ebur128 -f null - 2>&1 | grep -A3 Summary
    ```

  - 4–6 frames pulled with `ffmpeg -ss <t>` and combined into a sheet. In the fast cut, check that captions still land on their words.
- Send the **fast cut** with `SendUserFile`, and mention the full cut path.
- Tell the user what could not be verified. I can't listen to audio, so take choice and SFX levels need their ear.
- Update `<slug>/script.md`'s "Aset" section with the VO, SFX and timing notes.
