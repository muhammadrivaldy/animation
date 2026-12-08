# Phase A: planning templates

Work through the four steps in order. Each step is a chat message with the proposal plus one short question.

Wait for the user's OK or edits before moving to the next step. Keep it tight: bullets and tables, no essays.

The worked example for every template is `examples/cakar-ayam/script.md` (inside this skill). Read it when unsure.

---

## A1 · Pendalaman topik

```
**Topik:** <nama>, untuk <siapa: pemilik rumah yang mau bangun/renovasi>
**Pesan inti:** <1 kalimat, contoh "Cakar ayam yang benar = rumah nggak miring">
**Masalah umum → solusi** (sebanyak yang topiknya butuh; tiap pasangan menambah sekitar 11 detik):
1. <masalah nyata, terlihat jelas di animasi> → <solusi konkret, bisa dicek pemilik rumah>
2. …
**Angka tipikal:** <ukuran/jarak/waktu, selalu "biasanya/sekitar">
**Mitos / salah kaprah:** <opsional>
**Disclaimer:** "Ukuran tipikal … · ikuti gambar struktur & saran ahli"
**Header:** tag <KATEGORI> · judul <TOPIK> · subjudul "<N hal biar …>"
Pertanyaan: pasangan mana yang dipakai / ada yang mau ditambah?
```

**How to pick the pairs:**
- Each problem must be *visible*: something tilts, sinks, cracks, rusts, leaks or shorts out.
- Each solution must be a *step a homeowner can check on site*.
- Order the pairs the way the work happens on site.
- Avoid claims that need engineering calculation. Phrase numbers as typical values.

## A2 · Script

Use the same columns as the cakar ayam file:

| # | Waktu | Visual | Caption (per potong) | Narasi (VO) | SFX |
|---|---|---|---|---|---|

**Section budget.** Keep every line as tight as in the cakar ayam video (locked-specs §5 "Pace"). At natural pace the VO runs about 2.1 words/s; the video plays it at the locked 1.14×. The length is not fixed: it follows the number of pairs.

| Section | VO words | Natural length |
|---|---|---|
| Hook (`[dramatically]`, problem first, ends on "…kalau <X>-nya asal") | ≈ 8 | ≈ 4 s |
| MASALAH | 8–12 | 4–6 s |
| SOLUSI #1 (`[excited]`, starts "Solusinya: …") | 12–15 | ≈ 6–7.5 s |
| Other SOLUSI | 12–15 | ≈ 6–7.5 s |
| Rangkuman ("<N> hal kecil, tapi nentuin rumahmu <kuat/aman> atau nggak.") | ≈ 9 | ≈ 4 s |
| CTA (locked text, see locked-specs §6; "titik ko" counts as 2 words) | 19 | ≈ 7 s |

- **Estimate the length** and tell the user in A1 and A2: video seconds ≈ VO words × 0.485 (cakar ayam: 130 words → about 63 s at 1.14×).

  | Pairs | VO words (hook + pairs + recap + CTA) | Video at 1.14× |
  |---|---|---|
  | 3 | ≈ 105 | ≈ 51 s |
  | 4 | ≈ 130 | ≈ 63 s |
  | 5 | ≈ 152 | ≈ 74 s |
  | 6 | ≈ 175 | ≈ 85 s |

- More pairs means a longer video, never a faster VO and never shorter lines. If the user wants it shorter, drop a pair.
- `RecapCards` fits up to about 8 items; the recap line names the count ("<N> hal kecil, …").
- **Caption column:** split the VO into 1–3-word chunks separated by ` · `.
  - Bold the key chunk and give its colour: red = masalah, yellow = istilah/angka, green = solusi.
  - No trailing "." or ",".
- **Narasi column:**
  - Numbers as words; the domain is "caritukang titik ko".
  - Casual language: nggak, aja, bener.
  - Speak to the viewer as "kamu".
- **SFX column:** one short sound per action, named plainly (e.g. "sekop ×4", "retak beton").
- Add the **Kartu rangkuman** list: one line per solusi, ≤ 32 characters each.

## A3 · Visual per section (text)

One block per section:

```
**<Section> (<waktu>)**
- Shot: <wide / close-up / potongan tanah>, kamera <dolly in / whip / orbit pelan>, fov ~40
- Gerak: <apa yang terjadi> → dipasang di kata "<kata VO>"
- Warna: <merah = masalah / hijau = solusi / kuning = ukuran>
- Pakai kit: <MainHouse, SoilSection, Pressure, FootingSite, …> · Baru: <yang harus dimodel>
- Transisi: <hard cut + blink / rewind ◀◀ / lanjut dari shot sebelumnya>
```

**Visual rules:**
- No callout cards and no 3D arrows. Explain force and load with PressFrames/SoilRipples, colour and motion.
- Show a problem as a "kalau langsung …" ghost (translucent red), then the fix in green.
- Show real construction order and real parts: full cages, stek, sengkang, bekisting, skur, and so on.
- Pin every key event to a spoken word. These become the warp anchors in `timing.ts`.

## A4 · Latar tempat (setting per section)

One row per section:

| Section | Tempat | Waktu & suasana | Isi latar (ramai) | Kontinuitas | Kit ada / perlu dibuat |
|---|---|---|---|---|---|

- **Tempat** is where the camera is: the street in front of the house (cutaway), the site pit behind the cut, inside a room (bathroom, kitchen), the roof, the yard, and so on.
- **Waktu & suasana:** keep one time of day for the whole video (bright late morning) unless the story needs a change. The weather can tell part of the story, for example rain for a leak.
- **Isi latar:** the background is always lively. Use neighbour houses, poles and wires, trees and palms, washing lines, a toren, an AC unit, a fence and the road. Inside rooms, the scene can be seen through a cutaway wall.
- **Kontinuitas:** the same house and neighbourhood carry through all sections. The site or close-up sits behind the section cut. The end shot returns to shot 1.

**What the kit already has:**
- `Neighborhood` (street, neighbours, poles)
- `Nature` (trees, palms, grass)
- `HouseKit` (Window, Door, GableRoof, Toren, ACUnit, Dish, Fence, NeighborHouse)
- `MainHouse` (cutaway house with living-room interior, lamp, cracks)
- `SoilSection` (strata plus clip holes)
- `Footing` (cakar ayam, site pit, bouwplank, benang, unting-unting, skur)
- `Pressure`

Anything else (bathroom fixtures, roof truss, wiring) is built new, in the same toon and texture style.

---

## Saving the plan

Once A1–A4 are approved, run `scripts/scaffold.sh <slug> <Name>` and write the plan into `<slug>/script.md` with:
- a header line: the composition name and the output file;
- the format and style line;
- the script table;
- the Kartu rangkuman list;
- the disclaimer;
- the VO notes;
- the A3 and A4 sections;
- an "Aset" section.

Production then follows `production.md`.
