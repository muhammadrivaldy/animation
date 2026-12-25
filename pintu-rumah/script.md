# Pintu Rumah — plan & script

**Topik:** kenapa pintu rumah sebaiknya buka ke dalam, tapi pintu aula wajib buka ke luar.
**Sumber:** Permen PUPR 14/2017 (Lampiran: pintu ayun satu arah di ruang dengan banyak pengguna harus membuka ke arah jalur evakuasi / ke luar) · IBC 1010.1.2.1 (≥ 50 orang). Pintu rumah buka ke dalam = anjuran keamanan, bukan aturan SNI → VO pakai "sebaiknya".

**Pemeran:** Mas Bima (pemilik rumah baru, asset `mas-bima`), maling (Tokoh: kupluk + bandana + jaket hitam), Pak Bambang (polisi), Pak Joko (tukang senior), tamu resepsi di aula.
**Set:** `main-house` v4 (pintu bawaan di-clip) + `pintu-rumah` v1 di kusen kanan · `gedung-aula` v1 di kampung (x = −32).

| Section | Story (s) | VO (estimasi, belum direkam) | Gambar |
|---|---|---|---|
| hook | 0–6 | [dramatically] Baru semalam ditempatin, pintunya udah dikunci, tapi paginya kemalingan. | Malam, Bima ngunci pintu → fajar → pintu kebuka nyangkut di sisi kunci, TV hilang, Pak Bambang nyatat |
| m1 | 6–15.6 | Ternyata pintunya buka ke luar, jadi engselnya ada di luar. Pen engselnya dicabut, pintunya diangkat. Kuncinya nggak ada gunanya. | Replay malam: busur merah ke luar, engsel nyala merah, maling cabut pen, daun diangkat, x-ray grendel masih nancap |
| s1 | 15.6–23.6 | [excited] Solusinya: pintu rumah sebaiknya buka ke dalam. Engselnya ada di dalam, maling nggak bisa nyentuh. | Rewind → pintu jadi buka ke dalam, busur hijau, engsel hijau di dalam, maling bingung, Pak Joko jempol |
| m2 | 23.6–30 | Kalau pintunya terlanjur buka ke luar, engsel biasa pennya gampang dicabut dari luar. | Makro engsel atas, pen kedorong keluar |
| s2 | 30–38.6 | Ganti pakai engsel anti maling. Ada pasak pengaman, jadi pintunya tetap nggak bisa diangkat walau pennya dicabut. | Engsel anti-maling, x-ray, pen dicabut, maling coba angkat → cuma goyang, nyerah |
| m3 | 38.6–50.4 | Tapi aula beda cerita. Waktu kebakaran, ratusan orang panik lari ke pintu. Kalau pintunya buka ke dalam, desakan orang malah bikin pintunya ketutup. | Resepsi di aula, api di pelaminan + asap, alarm merah, tamu lari ke exit, pintu buka ke dalam → desakan bikin ketutup |
| s3 | 50.4–60 | Makanya pintu ruang ramai wajib buka ke luar, searah orang menyelamatkan diri. Pasang palang dorong, sekali dorong langsung kebuka. | Rewind → pintu buka ke luar, busur hijau, palang dorong, sekali dorong, tamu ngalir ke halaman |
| recap | 60–66.2 | Pintu rumah ngelindungin dari yang mau masuk. Pintu aula nyelametin yang mau keluar. | 3 kartu rangkuman, Bima + Pak Joko di depan rumah |
| cta | 66.2–74.4 | (CTA terkunci) | CtaPhone caritukang.co |
| back | 74.4–76.4 | — | Balik ke malam, shot 0 (loop) |

## Aset

- **VO:** eleven_v4, Jonathan Wiratama (`QC3gSHMyKh8m20lGyUNZ`), satu take per line (9 line, 504 kredit, 2026-12-21). Take mentah di `assets/audio/pintu-rumah/vo-takes/`, versi loudnorm −15 LUFS + atempo 1.14 di `pintu-rumah/vo/`. Transkrip Scribe cocok sama script (termasuk "caritukang dot ko") → `words.ts`.
- **SFX:** semua dari `public/sfx` (ting, clank, swoosh, slump, buzz, hammer, creak, rewind, ding, pop, spark), nggak generate baru. Cue yang lebih keras dari VO (slump, buzz alarm, swoosh, ding rangkuman) udah diturunin; integrated −15.7 LUFS.
- **Durasi:** REAL_TOTAL 77.1 s take → 67.6 s video di PACE 1.14.
