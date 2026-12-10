# Script — "Ganti Rangka Atap Kayu ke Baja Ringan" (v1)

> Composition: `AtapBajaRingan` → `out/atap-baja-ringan.mp4`. Waktu nanti mengikuti panjang VO (pace 1.14× terkunci).
> **Format baru (user, 2026-12-09):** bukan loop masalah→solusi, tapi **urutan proses tahap demi tahap**, dibungkus cerita 3 pemeran yang **bersuara**. Look, CC, BrandTag, TopicHeader, pace, CTA, caption IG dan thumbnail tetap locked.

**Format:** Reels/TikTok 9:16 · ±2:10–2:20 · narator + dialog 3 tokoh, caption cepat, sapaan "kamu".
**Header:** tag **RENOVASI ATAP** · judul **GANTI KE BAJA RINGAN** · subjudul "Urutan kerja dari awal sampai beres".
**Chip hari (baru, disetujui):** chip kecil "HARI 1", "HARI 2", … di bawah TopicHeader; ganti tiap pindah hari.
**Warna:** merah = kayu rapuh / cara salah · kuning = istilah, angka, bagian yang dibahas · hijau = cara benar / hasil baru.

## Pemeran & suara (terkunci di animation-bank, export `VOICE`)

| Tokoh | Peran di video | Suara ElevenLabs (eleven_v4) |
|---|---|---|
| Narator | Hook, judul + info tiap tahap, rangkuman, CTA | Jonathan Wiratama `QC3gSHMyKh8m20lGyUNZ` (locked) |
| Pak Darmo (`pak-darmo` v2) | Pemilik rumah, ketua RT, banyak nanya | Arthur `tX4zpyB6s34no1FgD0Mm` |
| Pak Joko (`pak-joko` v2) | Tukang senior, ngejelasin | Rudi `eNhgT85TrqoNsbRMRksy` |
| Jefri (`jefri` v2) | Kenek: selingan lucu + pengingat keselamatan | Hary `IrYd4UHXbHwNdmPDOwLF` |

Mulut tokoh: prop `talk={mouthOpen(t, words)}` dari timestamp kata Scribe (`tokoh-stickman` v5).

**Aturan kamera dialog (user):** waktu tokoh ngobrol → **close-up**. Ganti pembicara → kamera **digeser** (truck/pan halus) ke yang ngomong, **tanpa cut / refresh**. Tokoh dipaku ke titik 3D (billboard, seperti `menara-toa/Cast.tsx`), jadi ikut bergeser bareng latar. Hard cut hanya antar tahap.

## A2 · Naskah

| # | Siapa | Kalimat (VO) | Caption (per potong) |
|---|---|---|---|
| **0 Hook** | Narator `[dramatically]` | Mau ganti rangka atap kayu ke baja ringan? Ini urutan kerjanya, dari awal sampai beres. | Mau ganti · **rangka atap kayu** (merah) · ke · **BAJA RINGAN?** (hijau) · Ini urutan kerjanya · dari awal · sampai beres |
| **1 Masjid** | Darmo | Pak Joko, atap rumah saya dimakan rayap. Mau ganti baja ringan, tapi saya harus siapin apa aja? | Pak Joko · atap rumah saya · dimakan **RAYAP** (merah) · Mau ganti baja ringan · tapi saya harus · siapin apa aja? |
| | Joko | Pertama, hitung biaya: rangka, reng, plafon, sama ongkos tukang. Kedua, kerjain pas musim kemarau. | Pertama · hitung **BIAYA** (kuning) · rangka · reng · plafon · sama ongkos tukang · Kedua · kerjain pas · **MUSIM KEMARAU** (kuning) |
| | Darmo | Tetangga perlu dikabarin? | Tetangga · perlu dikabarin? |
| | Joko | Perlu, Pak. Bakal bising, genteng juga numpuk di depan rumah. | Perlu Pak · bakal bising · genteng juga numpuk · di depan rumah |
| | Darmo | Waduh, saya kan ketua erte-nya. Masa saya yang lupa. | Waduh · saya kan · ketua RT-nya · Masa saya · yang lupa |
| **2 Kosongin rumah** | Narator | Tahap satu: kosongin rumah. Barang dikeluarin atau ditutup terpal. Em ce be dimatiin, lampu dilepas. | Tahap satu · **KOSONGIN RUMAH** (kuning) · barang dikeluarin · atau ditutup **TERPAL** (kuning) · **MCB** (kuning) dimatiin · lampu dilepas |
| | Jefri | Sofa biar saya angkat sendiri, Pak! | Sofa biar · saya angkat · sendiri Pak! |
| | Joko | Berdua, Jef! | **BERDUA** (hijau) Jef! |
| **3 Genteng** | Narator | Tahap dua: turunin genteng. | Tahap dua · **TURUNIN GENTENG** (kuning) |
| | Joko | Jef! Helm! Genteng jangan dilempar, yang utuh kita pakai lagi. | Jef! · **HELM!** (merah) · genteng jangan · **DILEMPAR** (merah) · yang utuh · kita **PAKAI LAGI** (hijau) |
| | Narator | Genteng disusun berdiri, yang pecah dipisah. | Genteng · **DISUSUN BERDIRI** (hijau) · yang pecah · dipisah |
| **4 Bongkar** | Narator | Tahap tiga: bongkar dari atas ke bawah. Reng, usuk, plafon, gording, terakhir kuda-kuda. | Tahap tiga · bongkar · **DARI ATAS** (kuning) · ke bawah · **RENG** · **USUK** · **PLAFON** · **GORDING** · terakhir · **KUDA-KUDA** (semua kuning, satu-satu) |
| | Joko | Lihat, Pak, dalamnya udah kopong. | Lihat Pak · dalamnya udah · **KOPONG** (merah) |
| **5 Ring balok** | Narator | Tahap empat: cek ring balok. Rangka baja ringan harus duduk di ring balok yang utuh, dikunci angkur. | Tahap empat · cek **RING BALOK** (kuning) · rangka baja ringan · harus duduk di · ring balok yang **UTUH** (hijau) · dikunci **ANGKUR** (hijau) |
| **6 Rangka** | Narator | Tahap lima: kuda-kuda dirakit di bawah, terus dinaikin satu-satu. Jaraknya biasanya sekitar satu meter, dikunci bracing. | Tahap lima · kuda-kuda · **DIRAKIT DI BAWAH** (hijau) · terus dinaikin · satu-satu · jaraknya biasanya · **±1 meter** (kuning) · dikunci **BRACING** (hijau) |
| | Jefri | Enteng banget, Pak! | Enteng · banget Pak! |
| | Joko | Enteng, tapi kuat. Asal sekrupnya lengkap. | Enteng · tapi **KUAT** (hijau) · asal **SEKRUPNYA LENGKAP** (hijau) |
| **7 Tutup atap** | Narator | Tahap enam: pasang reng, jaraknya ikut ukuran genteng. Genteng naik lagi, bubungan dirapiin. | Tahap enam · pasang **RENG** (kuning) · jaraknya ikut · **UKURAN GENTENG** (kuning) · genteng naik lagi · bubungan dirapiin |
| **8 Plafon** | Narator | Tahap tujuh: plafon dipasang paling akhir, setelah atap tertutup. | Tahap tujuh · **PLAFON** (kuning) dipasang · **PALING AKHIR** (hijau) · setelah atap · tertutup |
| **9 Beres** | Darmo | Wah, kayak rumah baru. | Wah · kayak rumah baru |
| | Joko | Baja ringan nggak dimakan rayap, Pak. | Baja ringan · **NGGAK DIMAKAN RAYAP** (hijau) · Pak |
| **Rangkuman** | Narator | Siapin biaya, kosongin rumah, bongkar dari atas, cek ring balok, pasang rangka, tutup atap, terakhir plafon. | (RecapCards) |
| **Ajakan** | Narator `[warmly]` | Butuh tukang yang ngerti cara yang bener? Cari aja di caritukang dot ko. Cek review-nya dulu sebelum memesan yaa. | locked |
| **Penutup** | — | — | kamera kembali ke shot 0 (loop) |

**Kartu rangkuman (6 poin):**
1. Siapin biaya, pilih kemarau
2. Kosongin rumah, matiin MCB
3. Bongkar dari atas ke bawah
4. Ring balok utuh + angkur
5. Rangka dirakit, pakai bracing
6. Genteng dulu, plafon terakhir

**Disclaimer (tahap 5–6, selama angka tampil):** Ukuran tipikal · ikuti gambar kerja & saran aplikator baja ringan

**Catatan VO:**
- ±380 kata. Angka ditulis sebagai kata; akronim yang dieja ditulis sesuai bunyinya ("erte", "em ce be"); domain "caritukang dot ko".
- Satu file per baris (per pembicara per giliran), **1 take** per baris (`generations_count: 1`); tempo 1.14× dipasang lokal oleh `audio.sh vo`.

## A3 · Visual per tahap

| # | Shot & kamera | Yang bergerak (di kata apa) |
|---|---|---|
| 0 Hook | Wide 3/4 rumah Pak Darmo, push-in pelan ke atap | "rangka atap kayu": genteng tembus pandang, rangka kayu kelihatan (merah). "baja ringan": wipe jadi rangka baja ringan perak (hijau). TopicHeader masuk. |
| 1 Masjid | Close-up 2 tokoh di serambi musholla (Darmo kiri, Joko kanan) | Kamera geser ke yang ngomong. Darmo "bingung" waktu nanya → "kaget" → "senang" (lelucon RT). Joko "menunjuk" di "pertama"/"kedua". |
| 2 Kosongin | Kamera naik dari serambi, meluncur di atas jalan ke rumah Darmo (tanpa cut) → cutaway interior | Sofa, rak, kursi keluar lewat pintu satu-satu; yang tinggal ditutup terpal biru. Push ke kotak MCB: saklar turun, lampu padam. Gag Jefri: sofa goyang → Joko bantu, berdua. |
| 3 Genteng | Naik ke level atap, samping | Jefri tanpa helm (merah) lempar genteng → pecah (merah). Geser ke Joko di tangga: "Jef! Helm!" → helm pop di kepala Jefri. Genteng diestafet turun, disusun berdiri di halaman (hijau). Genteng hilang per baris dari bubungan ke bawah. |
| 4 Bongkar | Cutaway dari sisi gable, sepanjang bubungan | Tiap lapis nyala kuning di namanya lalu diangkat: reng → usuk → plafon (jatuh) → gording → kuda-kuda. Kayu bertekstur jalur rayap (merah). Insert potongan kayu kopong di "kopong". |
| 5 Ring balok | Rumah tanpa atap, kamera tinggi 3/4 | Ring balok nyala hijau keliling dinding; satu titik retak (merah) ditambal → hijau. Close-up bor: angkur masuk (SFX bor). |
| 6 Rangka | Halaman → naik ke atas dinding | Kuda-kuda dirakit batang demi batang di tanah, sekrup pop di "sekrup"; dinaikin satu-satu, berjajar ±1 m; bracing diagonal masuk. Gag Jefri angkat kuda-kuda satu tangan → geser ke Joko. |
| 7 Tutup atap | Samping atap (seperti tahap 3) | Reng baja ringan berjarak rata (hijau); genteng balik per baris dari bawah ke bubungan; bubungan + listplang. |
| 8 Plafon | Cutaway interior | Rangka hollow digantung ke rangka atap, panel gypsum geser masuk, dicat putih; lampu dipasang dan nyala; saklar MCB naik. |
| 9 Beres | Interior → close-up Darmo + Joko | Barang balik (kebalikan tahap 2). Kamera geser Darmo → Joko. Rangkuman (kit recap), CTA locked, kamera kembali ke shot 0. |

## A4 · Latar tempat

- Musim kemarau di semua tahap: langit cerah, rumput agak kuning, sedikit debu.
- Satu lingkungan: musholla di ujung jalan ±40 m dari rumah Darmo; kubah kelihatan dari atap.
- Pergantian hari lewat cahaya langit (pagi kebiruan, siang terang bayangan pendek, sore oranye) + chip "HARI n". Pembuka dan penutup sore → loop mulus.

| # | Tempat | Waktu | Isi latar |
|---|---|---|---|
| 0 Hook | Jalan depan rumah Darmo | Hari 0 sore | Pohon mangga, tiang listrik, jemuran, motor, kucing di pagar |
| 1 Masjid | Serambi musholla | Hari 0 sore habis ashar | Beduk, rak sandal, jamaah pulang, anak-anak main sepeda |
| 2 Kosongin | Meluncur di atas jalan → halaman + ruang tamu | Sore → pagi selama meluncur; Hari 1 pagi | Tetangga melambai ke Darmo (udah dikabarin), perabot di teras di bawah terpal biru |
| 3 Genteng | Atap + halaman | Hari 1 siang | Atap tetangga, kubah musholla, tumpukan genteng berdiri, tangga |
| 4 Bongkar | Cutaway samping | Hari 1 sore | Kayu bekas + genteng di halaman; opsional: terpal menutup rumah tanpa atap waktu senja |
| 5 Ring balok | Atas dinding | Hari 2 pagi | Langit terbuka, ruang tamu kosong |
| 6 Rangka | Halaman → atas dinding | Hari 2 siang | Ikatan batangan baja ringan, meja kerja, bor, tetangga ngintip |
| 7 Tutup atap | Atap | Hari 3 sore | Tumpukan genteng makin habis |
| 8 Plafon | Ruang tamu | Hari 4 siang | Cahaya jendela, plastik penutup lantai, lampu baru |
| 9 Beres | Ruang tamu → jalan depan | Hari 4 sore | Perabot balik, halaman bersih |

**Dari bank / kit:** `musholla`, `main-house`, `pak-darmo`/`pak-joko`/`jefri` v2, `tokoh-stickman` v5, Neighborhood, Nature, kit (CC, header, recap, CTA).
**Perlu dibuat:** `main-house` v3 (atap per lapis, kayu rayapan, perabot per item, terpal, MCB), `rangka-atap-baja-ringan` (kuda-kuda C, sekrup, bracing, nok, reng, angkur), `plafon-gypsum` (rangka hollow, panel, lampu), properti (tangga, tumpukan genteng, bor, potongan kayu kopong, meja kerja, ikatan baja), cahaya langit per waktu (di scene video, bukan kit), chip hari.

## Aset

**Rekaman layar caritukang.co:** `public/caritukang-screen.mp4` (detik 0–12,6 rekaman asli, 2×, status bar di-crop). Bagian setelah detik ±14 tidak dipakai (data akun Google).

**VO (ElevenLabs eleven_v4, 1 take per baris, total 1.561 kredit, 2026-12-09):**
- 24 file, satu per baris di TURNS: `atap-baja-ringan/vo/01-hook-narr.mp3` … `24-cta-narr.mp3` (−15 LUFS, sudah 1,14×), di-import lewat `vo.ts`.
- Take mentah: `assets/audio/atap-baja-ringan/vo-takes/` (lokal, tidak di git). Flow ElevenLabs: "atap-baja-ringan VO".
- Timestamp kata (Scribe): `assets/audio/atap-baja-ringan/words/*.json` → digenerate jadi `words.ts`. Transkrip semua 24 baris cocok dengan naskah ("em ce be", "ketua erte", "caritukang dot ko" kebaca benar).
- Ganti satu baris: proses take baru dengan `audio.sh vo <take> atap-baja-ringan/vo/<nama>.mp3`, update JSON-nya di `words/`, generate ulang `words.ts`. `timing.ts` menyesuaikan sendiri.

**Timing (`timing.ts`):**
- Tiap baris VO ditaruh berurutan di jam nyata dengan jeda cerita aslinya (min 0,3 s). Warp memetakan rentang bicara tiap baris ke jendela TURNS-nya.
- `PINS` memaku kejadian ke katanya, misalnya rangka kayu x-ray di "rangka", tiap lapis atap di namanya ("reng", "usuk", …), helm di "Helm!", bor angkur di "angkur", bracing di "bracing".
- Caption dari timestamp kata, pill warna sesuai tabel A2. Mulut tokoh (`SPOKEN`) juga dari timestamp kata.
- Total edit 145,2 s → video **127,3 detik** di pace 1,14×.

**SFX:** semua dari library `public/sfx/` (tidak ada SFX baru): swoosh, ting, clank, pop, creak, crack, slump, sand, buzz (bor), hammer, ding (kartu rangkuman). Jadwal dan volume di `SFX` dalam `timing.ts`.

**Hasil:** `out/atap-baja-ringan.mp4`, `out/atap-baja-ringan-thumbnail.png`, `out/atap-baja-ringan-caption.txt`.
