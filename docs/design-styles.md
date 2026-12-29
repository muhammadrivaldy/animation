# Katalog Gaya Desain (Design Styles)

Panggil gaya dengan **nama** atau **kode**-nya, misalnya: *"pakai style Blueprint X-Ray"* atau *"style D"*.
Semua gaya memakai scene dan geometri yang sama; yang berubah cuma material, garis, cahaya, dan tampilan teks.
Definisinya ada di `cakar-ayam/kit/lib/themes.ts` (`THEMES[id]`, salinan yang sama di skill `caritukang-video/templates/kit/lib/themes.ts`).

Contoh render (scene *Masalah #1 — rumah tanpa pondasi*): `out/styles/<id>.png`

Scene preview `Masalah1` (dulu di `src/detail/problem/SinkingHouse.tsx`) sudah dihapus. Kodenya masih ada di git commit `6f33314`:

```bash
git show 6f33314:src/detail/problem/SinkingHouse.tsx
```

---

## A · Site Cutaway (`site-cutaway`)

**Kesan:** detail, realistis tapi tetap ilustrasi, seperti gambar potongan di buku teknik bangunan yang diwarnai.

- **Latar:** kertas krem hangat `#E9E2D3` dengan kabut tipis di kejauhan.
- **Material:** cel-shading 3 tingkat dengan tekstur prosedural (tanah humus berakar, lempung berkerikil, tanah keras berbatu, genteng, plester, beton dengan arsiran potongan).
- **Garis:** tinta hitam 2 px di semua tepi.
- **Cahaya:** matahari kiri atas, bayangan tegas.
- **Detail lingkungan:** rumput 3D dan kerikil.
- **Teks:** kartu putih bergaris tinta, strip warna di kiri kartu, font Noto Sans tebal.
- **Warna bahaya:** merah `#E5383B`; kuning `#FFD166` untuk titik callout.

**Standar aset (28-12-2026):** untuk video baru, semua aset harus serealistis pohon mangga Blender (`blender-pilot/`). Aturannya ada di skill `caritukang-video/references/realistic-assets.md`. Video lama tidak diubah.

**Cocok untuk:** penjelasan teknis yang perlu dipercaya (gaya yang sudah dipakai di video detail dan sudah kamu setujui). Paling kaya detail, tapi file render-nya paling berat.

## B · Blueprint X-Ray (`blueprint`)

**Kesan:** gambar kerja arsitek / pemindaian sinar-X; serius, "investigasi", sangat teknis.

- **Latar:** biru tua `#0D2742` dengan gradasi.
- **Material:** isian biru datar tanpa bayangan. Potongan tanah memakai arsiran teknik yang beda per lapisan: titik = tanah lunak, garis miring = lempung, silang = tanah keras.
- **Garis:** putih kebiruan tipis (1,7 px), seperti garis CAD.
- **Aksen:** merah neon `#FF4D5E` untuk bahaya, hijau `#3DDC97` untuk solusi.
- **Teks:** monospace HURUF BESAR, kartu transparan dengan siku di pojok (bracket), garis callout putus-putus, penanda titik berbentuk crosshair.

**Cocok untuk:** bagian *MASALAH*, analisa kerusakan, dan momen "kita bedah apa yang salah". Kontras tinggi di layar HP; aksen merah langsung menarik mata.

## C · Clay Diorama (`clay-diorama`)

**Kesan:** maket mainan dari tanah liat, lembut, ramah, tidak menakutkan.

- **Latar:** gradasi peach `#F4E2D1` → `#EBCDB8`.
- **Material:** matte pastel (Lambert), tanpa garis tinta, bayangan lembut, ditambah semak bulat.
- **Warna:** pastel hangat; tanah coklat susu dan terakota muda, genteng koral.
- **Teks:** kartu putih sangat membulat (radius 26) dengan bayangan lembut, tanpa garis tepi, dan titik warna sebagai penanda.

**Cocok untuk:** konten edukasi untuk pemula/keluarga, bagian *SOLUSI*, dan penutup brand (caritukang.co) yang perlu terasa ramah dan bisa dipercaya. Kurang tajam untuk detail kecil seperti besi.

## D · Bold Poster (`bold-poster`)

**Kesan:** poster peringatan / komik; keras, berani, bikin berhenti scroll.

- **Latar:** kuning `#FFD23F`.
- **Material:** blok warna jenuh dengan shading 2 tingkat dan tekstur halftone (titik-titik) di potongan tanah.
- **Garis:** tinta hitam tebal (±4 px).
- **Warna:** merah `#E63946` untuk bahaya dan atap, hijau untuk rumput.
- **Teks:** Nimbus Sans Narrow HURUF BESAR, kartu kotak bergaris hitam 4 px dengan bayangan blok hitam 8 px, label tanah berupa blok hitam.

**Cocok untuk:** HOOK di 3 detik pertama, judul masalah, dan thumbnail. Paling "nendang", tapi kalau dipakai sepanjang video bisa melelahkan mata.

## E · Tilt-Shift Miniature (`tiltshift`)

**Kesan:** foto kampung beneran yang kelihatan seperti maket mini di atas meja; lucu, "satisfying", bikin penasaran.

- **Scene:** kampung yang sama dengan HookScene (`cakar-ayam/`, kit di `cakar-ayam/kit/HookScene.tsx`). Ini sebuah *look*, bukan theme: prop `look: 'tiltshift'`, composition `HookTiltShift`.
- **Kamera:** tinggi dan agak jauh (seperti motret dari balkon), lensa sempit (fov 30), geraknya pelan.
- **Blur tilt-shift:** bagian atas dan bawah layar diblur bertahap (4 lapis `backdrop-filter`), dengan pita tajam di 44–74% tinggi layar tempat rumah utama berada.
- **Material:** shading halus (Lambert), **tanpa garis tinta**, warna lebih jenuh (`saturate 1.3`, `contrast 1.1`).
- **Cahaya:** matahari hangat dari kanan depan, bayangan lembut.
- **Teks:** caption quick-cut, digeser ke bawah (y ≈ 1600) supaya nggak nutup rumah.

**Cocok untuk:** opening/establishing shot, transisi antar MASALAH → SOLUSI, dan penutup. Kurang cocok untuk close-up detail teknis, karena blur-nya makan banyak area layar.

Contoh: `out/styles/tilt-shift.png`

```bash
npx remotion still cakar-ayam/index.ts HookTiltShift out/styles/tilt-shift.png --frame=570
```

## F · 3D Construction Explainer (`explainer`)

**Kesan:** video edukasi konstruksi ala channel YouTube arsitektur/teknik sipil: semi-realistis, bersih, "profesional", seperti render dari software arsitek.

- **Scene:** sama dengan HookScene. *Look*: prop `look: 'explainer'`, composition `HookExplainer`.
- **Material:** physically-based (MeshStandard). Plester, tanah, dan keramik dibuat matte; kaca mengkilap; besi semi-metal. **Tanpa garis tinta.**
- **Cahaya:** matahari hangat + pantulan lingkungan prosedural (RoomEnvironment), tone mapping ACES, bayangan lembut.
- **Kamera:** sudut tiga-perempat yang tenang, orbit pelan (kesan "product shot" bangunan).
- **Teks:** header langkah di atas: chip nomor oranye `01` + judul + sub-judul teknis + garis progres. Caption quick-cut di y ≈ 1480.

**Cocok untuk:** video yang ingin terasa kredibel/"ahli", tahapan SOLUSI langkah demi langkah, dan konten yang mirip tutorial. Kurang "nendang" dibanding D untuk hook.

Contoh: `out/styles/construction-explainer.png`

```bash
npx remotion still cakar-ayam/index.ts HookExplainer out/styles/construction-explainer.png --frame=570
```

---

## Kombinasi yang disarankan

| Bagian video | Gaya |
|---|---|
| Hook + MASALAH | **D Bold Poster** atau **B Blueprint X-Ray** |
| SOLUSI | **A Site Cutaway** (detail teknis yang meyakinkan) |
| Penutup / ajakan caritukang.co | **C Clay Diorama** atau tetap **A** |

Satu video sebaiknya memakai **satu gaya utama**. Kalau mau beda suasana antara MASALAH dan SOLUSI, cukup ganti warna aksen (merah ↔ hijau) dan latarnya; jangan ganti seluruh gaya di tengah video.
