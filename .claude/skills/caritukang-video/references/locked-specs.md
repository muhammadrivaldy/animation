# Locked specs (the user approved these on 2026-12-08)

Change these only when the user explicitly asks. Per topic, only the **content** fields marked ✎ change.

The reference implementation is `examples/cakar-ayam/CakarAyamVideo.tsx` together with the kit files in `templates/kit/` named below (paths are inside this skill).

---

## 1. Animation style: A · Site Cutaway

- **Format:** 1080×1920, 60 fps, h264 at crf 18, audio at 192k.
- **Materials:**
  - Every solid uses `paint(color, TEX.x)` from `mats.ts`: a 3-band `MeshToonMaterial` over procedural textures from `kit/lib/textures.ts`.
  - **Realistic assets (user, 2026-12-28):** in new videos, assets follow `realistic-assets.md`: modelled in Blender by our own scripts, loaded as GLB, with script-painted surfaces, under this same toon light and ink.
  - Never use PBR, never use downloaded models, never use photo or downloaded textures. Finished videos keep their old assets.
- **Section cut:**
  - The ground is cut at z = 0 with visible strata (`SoilSection.tsx`): humus, lempung, tanah keras.
  - Pits are clip-plane holes (`pitHole`).
  - Houses use the cutaway kit: `MainHouse.tsx`, plus `HouseKit.tsx` for doors, windows, roof, toren and AC.
- **Lively background (always on):** `Neighborhood.tsx` (neighbour houses, poles and sagging wires, road, washing lines) and `Nature.tsx` (trees, palms, grass, bushes). Never use a plain backdrop.
- **Look:**
  - Sky CSS gradient: `linear-gradient(180deg, #8FBFD9 0%, #BCD8E2 30%, #E2E5DA 55%, #E6E4D6 100%)`.
  - Fog: `FOG #E6E4D6`, from 50 to 330.
  - Lights: `ambientLight 1.15`, `hemisphereLight 0.45 (#E4EEF2 / #CDB894)`, `directionalLight [11,21,15] 1.75` with a 4096 shadow map.
  - Vignette: radial, `rgba(20,16,10,0.28)` at the edge.
- **Camera:**
  - `PerspectiveCamera` with keyed shots per section, fov 36–46.
  - Easings: `IO` (inOut cubic) and `WHIP` (inOut poly 5).
  - Sections hard-cut into each other, with a 2-frame white blink at 0.25 opacity.
  - Shake comes from `noise()` on impacts.
  - A white flash marks the hook impact.
- **Loop:** the last section (`back`, about 2 s) glides the camera back to `SHOTS[0]`, so the video loops seamlessly.
- **Colour language:**
  - Problem: red `#FF3B30` / `#E5383B`, including ghost or "what if" states (translucent red).
  - Solution: green `#2BB673`.
  - Terms and measures: yellow `#FFD23F`.
- **Load, pressure and force:** use `PressFrames` and `SoilRipples` from `Pressure.tsx` (descending footprint frames and semicircle ripples).
- **Never:**
  - 3D arrows.
  - Label or callout cards on the 3D scene.
  - MASALAH/SOLUSI chips.
- **Pemeran are occluded (HARD RULE, user 2026-12-21):** the 2D cast is an overlay, so every figure behind a wall, ceiling or shut door must be masked by it with `kit/Occlusion.ts` (`occlusionMask` + `maskStyle`, occluders listed per story time). A figure is visible only through the section cut, an open doorway or a window. Never let anyone show through a wall; if the mask hides someone a shot needs, move the camera or the figure.
- **Rewind transition** (MASALAH #1 → SOLUSI #1): use `RewindOverlay` (a VHS ◀◀). The house state reverses over about 0.7 s.
- **Detail over speed:** the user wants it "detail dan real". Show real construction steps in the correct order; for example, check verticality before pouring.

## 2. CC styling: `QuickCaptions` in `QuickCaptions.tsx`

- **Chunking:** 1–3 words per chunk, popping in on the spoken word. Chunk time = Scribe word start − 0.05 s. A chunk holds until the next one or its `end`.
- **Position:**
  - Block centre at y = 1380, horizontally centred (`left 0, width 1080`), `maxWidth 940`.
  - Size depends on the length of the text: 66 px, then 60 px above 13 characters, then 54 px above 18 characters.
- **Plain words:** white, weight 800, a 10 px ink stroke (`#141414`), and `textShadow 0 6px 0 rgba(0,0,0,0.3)`.
- **Key words (`key`) become pills:**
  - Size is +4 px, weight 900, with a 5 px ink border, radius 16, and a 6 px hard shadow.
  - The pill rotates ±1.5°, alternating between chunks.
  - Pill colours:

    | Colour | Meaning | Background | Text |
    |---|---|---|---|
    | red | masalah | `#FF3B30` | white |
    | yellow | istilah/angka | `#FFD23F` | ink |
    | green | solusi | `#3BE08A` | ink |

  - To highlight only part of a chunk, use `*word*` markup, e.g. `kolomnya ikut *MIRING*`.
- **Animation:** spring pop (damping 11, stiffness 320, mass 0.6). Pills scale from 0.6 and plain chunks from 0.8, with a 20 px lift.
- **Text rules:**
  - Never end a chunk with "." or ",".
  - "?" is fine.
  - Keep decimal commas ("1,5").
  - Captions show digits ("5 senti", "±1–1,5 meter") while the VO says the words.

## 3. caritukang.co badge: `BrandTag` in `QuickCaptions.tsx`

- **Position:** always on, at y = CAPTION_Y + 78, centred.
- **Look:** a dark `#141414` pill with yellow `#FFD23F` text and a 3 px yellow border, radius 40. It has a house SVG icon, the text "caritukang.co", 32 px, weight 800.
- **Pulse:** `pulse` scales it up to +18% (one sine bump) during `BRAND_PULSE`, the real-time window while the VO says "caritukang dot ko".

## 4. Topic header: `TopicHeader` in `BrandKit.tsx`

- **Position:** top 205, centred. It springs in at 0.1 s.
- **Look:**
  - A cream card `#FFFDF7` with a 4 px ink border (`#1E1E1E`), radius 16, and a 5 px hard shadow.
  - Inside the card: a yellow tag (26 px, weight 900) and the title (40 px, weight 900).
  - Under the card: the subtitle, white, 30 px, weight 800, with a 7 px ink stroke.
- ✎ **Content:** `tag` is the category (e.g. PONDASI). `title` is the topic (e.g. CAKAR AYAM). `subtitle` is the promise (e.g. "4 hal biar rumah nggak miring"). Keep each one short and in caps where it was in caps.
- **Hiding:** `hide={SEC.cta}` hides it while the CTA phone is up.

## 5. Voice over (ElevenLabs)

- **Voice:** "Jonathan Wiratama", `voice_id QC3gSHMyKh8m20lGyUNZ`, model `eleven_v4`. **One take per line** (`generations_count: 1`, user 2026-12-09); the 1.14× tempo is applied locally by `audio.sh vo`, not by ElevenLabs.
- **Files:** one generation per section (hook, m1, s1, m2, …, recap, cta). This lets a single line be redone.
- **Tags** (put the tag at the start of the line):
  - `[dramatically]` on the hook;
  - `[excited]` on SOLUSI #1;
  - `[warmly]` on the CTA;
  - no tag anywhere else.
- **Language:**
  - Casual Jakarta Indonesian ("nggak", "aja", "bener", "yaa"), and speak to the viewer as "kamu".
  - Write numbers as words ("satu sampai satu setengah meter", "lima senti").
  - Write the domain as "caritukang dot ko" (user, 2026-12-09: "dot", not "titik"). Write "ko", not "co": "co" gave an English reading, which was rejected.
  - Write acronyms that are said as a word in lowercase (e.g. "toa", not "TOA"): in capitals the voice spells them letter by letter, which the user rejected (menara-toa, 2026-12-09). Captions may still show the capitals.
- **Processing:** loudnorm `I=-15:TP=-1.5:LRA=11` at 44.1 kHz in mp3 at 192k (`scripts/audio.sh vo`).
- **Pace (locked, user 2026-12-08): `PACE = 1.14` for every video, picture and VO alike. One version only** (no natural-pace "Full" cut, no second VO folder):
  - Timing is written in VO-take seconds; the composition plays the whole edit at 1.14×, and `<slug>/vo/` holds the takes already tempo'd by 1.14 with `atempo` (pitch kept), so picture and voice stay in sync.
  - The length is **not** locked: `DURATION = REAL_TOTAL / PACE`. More content gives a longer video at the same pace.
  - SFX keep their own speed; only their cue times scale.
- **Pace (reference numbers from the cakar ayam video):**

  | | Cakar ayam (4 pairs) | Rule for new topics |
  |---|---|---|
  | VO words (numbers as words, "dot ko" = 2) | 130 | per-section budget × number of pairs (planning.md) |
  | Natural VO, sum of the 11 files | 62.0 s | about 2.1 words/s |
  | Natural edit `REAL_TOTAL` (VO + gaps + 2 s loop back) | 71.6 s | VO + the same short gaps (about 0.25 s between lines) |
  | `PACE` | 1.14× | **1.14×** (locked, picture and VO) |
  | Video | 62.8 s | `REAL_TOTAL / PACE` (follows the content) |

  - Speech in the video is about 2.4 words/s.
  - Never change the pace to hit a target duration. To change the length, add or drop pairs.

## 6. caritukang.co outro (locked)

- **VO** (`[warmly]`): "Butuh tukang yang ngerti cara yang bener? Cari aja di caritukang dot ko. Cek review-nya dulu sebelum memesan yaa."
- **Captions**, in order:
  1. Butuh tukang
  2. yang ngerti
  3. cara yang bener?
  4. Cari aja di
  5. **caritukang.co** (yellow pill)
  6. Cek review-nya dulu
  7. sebelum memesan yaa

  `end` falls just before the `back` section.
- **Visual:** `CtaPhone` from `BrandKit.tsx`.
  - The phone slides up over a dimmed scene and plays `public/caritukang-screen.mp4`, a 6.3 s clip (raw 0–12.6 s at 2×, status bar cropped).
  - The clip is stretched over the CTA (`screenAt`/`screenLen` on the real clock).
  - The header is hidden. The brand tag pulses on the domain.
- **SFX:** `swoosh` when the phone enters, `pop` on the domain, and a soft `swoosh` when the camera heads back.
- **Then** the `back` section: the camera returns to shot 1 (the loop).
- **Claims:** the only features ever claimed are finding a tukang online and checking or leaving reviews (positive or negative).
- **Privacy:** never use the raw recording past 12.6 s, because it shows Google account names and emails.

## 7. Instagram caption: `<slug>/caption.md` → `out/<slug>-caption.txt` (locked format, user 2026-12-09)

Every video ships with an Instagram caption. The tracked source is `<slug>/caption.md`: a `# Instagram caption — <topic>` heading, then the caption in one fenced block. The deliverable is `out/<slug>-caption.txt`, the same text without the heading or fence, ready to paste:

```bash
awk '/^```$/{f=!f; next} f' <slug>/caption.md > out/<slug>-caption.txt
```

A short summary, **not** a list. Five blocks, in this order, separated by blank lines:

1. **Hook line:** the video's hook, rewritten as one sentence, plus one emoji.
2. **Summary:** 1–2 sentences on the problem in broad terms, ending with the count, e.g. "Di video ini ada 4 kesalahan yang paling sering terjadi, plus cara benernya." Don't name the individual masalah or solusi, and give no numbers or sizes.
3. **Watch prompt:** "Tonton sampai habis …" with a short reason tied to the topic, plus 👆.
4. **CTA:** "Butuh tukang yang ngerti caranya? Cari di caritukang.co" (always this line).
5. **Hashtags:** about 6. Use 2–3 for the topic, then `#bangunrumah #renovasirumah`, and always end with `#caritukang`.

Casual Indonesian, addressing the viewer as "kamu". Use at most 3 emoji in total.

Example (cakar ayam):

```
Rumah bisa miring kalau pondasinya asal 😱

Masalahnya sering datang dari hal kecil pas bikin pondasi, dari galian sampai pengecoran. Di video ini ada 4 kesalahan yang paling sering terjadi, plus cara benernya.

Tonton sampai habis biar rumahmu nggak kena 👆

Butuh tukang yang ngerti caranya? Cari di caritukang.co

#pondasi #cakarayam #bangunrumah #renovasirumah #tipsrumah #caritukang
```

## 8. Thumbnail: `ThumbnailPoster` in `kit/Thumbnail.tsx` → `out/<slug>-thumbnail.png` (locked "Poster" style, user 2026-12-09)

Every video ships with a 1080×1920 cover, rendered as the `<Name>Thumbnail` still from `<slug>/Thumbnail.tsx`:

```bash
npx remotion still <slug>/index.ts <Name>Thumbnail out/<slug>-thumbnail.png
```

- **Background:** the video's own `Scene` (exported from `<Name>Video.tsx` with an optional `pose` camera override), frozen at the hook's worst moment, e.g. the peak tilt and cracks. The pose puts the subject in the upper ~55% of the frame and shows the problem clearly. For cakar ayam: head-on, so the sinking right side reads (`t` 9.6, `p` [1.5, 2.4, 17], `tg` [0.3, 0.2, −3], fov 40).
- **Title:** the hook, uppercase, in **Anton** (`@remotion/google-fonts`; fetched at render, so it needs internet). It sits bottom-left (x 70, top 1130, 940 px column) on a dark bottom gradient, in four parts:
  - `top`: small white line, up to 120 px ("RUMAH BISA");
  - `big`: the problem's key word, huge yellow `#FFD23F`, up to 300 px ("MIRING");
  - `bottom` + `pill`: white line plus a red `#FF3B30` label tilted −3° ("KALAU PONDASINYA" [ASAL]).

  Each line is measured with `@remotion/layout-utils` once Anton has loaded, then shrinks to fit the column; lines never wrap. Keep `big` to one short word (about 8 letters at most), because a long key word gets small. For banjir rumah the split was: `top` "Bukan hujannya yang salah", `big` "Rumahnya", `bottom` "yang", `pill` "nggak siap".
- **Brand:** the `BrandTag` under the title, at y 1700.
- **Crop:** the title stays inside the 3:4 grid crop (y 240–1680).
- Per video, only the frozen time, the pose and the four title strings change. Never restyle the kit component.
- Check the render at small size, as it shows in the feed, before sending.

## Default structure (the usual shape; it may change with the topic; any number of pairs)

```
hook (problem shown first)
→ MASALAH #1 → SOLUSI #1 (rewind)
→ MASALAH #2 → SOLUSI #2
→ …
→ rangkuman (RecapCards, one ✓ per solusi, ding SFX each)
→ CTA
→ back
```

`Disclaimer` sits at y 1540 while typical sizes are on screen ("Ukuran tipikal … · ikuti gambar struktur & saran ahli").

## Rejected (don't bring these back)

_Length is no longer a rejection rule (user, 2026-12-08). An early ~100 s draft felt too long at natural pace; the 1.14× pace is the fix, and the length now follows the number of pairs._

- Tilt-Shift Miniature (E) and 3D Construction Explainer (F) looks.
- Big captions, off-centre captions, trailing punctuation.
- MASALAH/SOLUSI corner chips.
- 3D load arrows.
- A U-shaped cakar ayam mat. It must be a full square double mat with stek and sengkang.
- Pouring before checking verticality.
- An English-sounding "dot co" or "co".
- Instagram captions that list every masalah and solusi with numbers, or a ❌ list of the problems. Keep the caption a short summary that sends people to the video.
- Thumbnail title centred near the top in Ubuntu Sans with red pills (the first draft). Also not picked: a title that leans with the house (Archivo Black), and a yellow top panel (Bebas Neue).
