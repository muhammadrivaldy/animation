/**
 * Story clock of "Ganti Rangka Atap Kayu ke Baja Ringan" (seconds, before the 1.14× PACE).
 *
 * Format: a step-by-step process (not masalah→solusi), told by the narrator plus three speaking pemeran.
 * Sections: hook → masjid (dialogue) → tahap 1…7 → beres (dialogue) → rangkuman → CTA → back to shot 0.
 * Hard cuts only between sections (CUTS); the masjid → rumah move is one continuous glide.
 *
 * Until the VO exists, TURNS holds estimated line windows; timing.ts later warps the real clock onto
 * this one so every event below lands on its spoken word.
 */
import {Easing} from 'remotion';

export const FPS = 60;

export const SEC = {
	hook: [0, 6.0],
	masjid: [6.0, 31.5],
	kosong: [31.5, 45.5],
	genteng: [45.5, 57.0],
	bongkar: [57.0, 68.5],
	ring: [68.5, 77.0],
	rangka: [77.0, 91.0],
	tutup: [91.0, 99.0],
	plafon: [99.0, 105.0],
	beres: [105.0, 112.0],
	recap: [112.0, 119.5],
	cta: [119.5, 127.5],
	back: [127.5, 129.5],
} as const;
export type Sec = keyof typeof SEC;
const ORDER = Object.keys(SEC) as Sec[];

export const secAt = (t: number): Sec => {
	for (const s of ORDER) if (t < SEC[s][1]) return s;
	return 'back';
};
export const inSec = (t: number, s: Sec) => t >= SEC[s][0] && t < SEC[s][1];

/** Hard cuts (white blink): every section start except the glide (masjid → kosong) and the loop-back. */
export const CUTS = ORDER.filter((s) => s !== 'hook' && s !== 'kosong' && s !== 'back' && s !== 'cta').map((s) => SEC[s][0]);

const IOC = Easing.inOut(Easing.cubic);
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 → 1 between a and b (eased). */
export const ramp = (t: number, a: number, b: number, ease: (x: number) => number = IOC) => ease(clamp01((t - a) / (b - a)));
/** Up a→b, hold, down c→d. */
export const win = (t: number, a: number, b: number, c: number, d: number) => Math.min(ramp(t, a, b), 1 - ramp(t, c, d));
/** Overshoot pop for something appearing at a. */
export const pop = (t: number, a: number, dur = 0.35) => ramp(t, a, a + dur, Easing.out(Easing.back(2.2)));

// ---------------------------------------------------------------------------
// Who speaks when (story seconds). Narrator lines are `narr`. Estimated until the VO is transcribed.
// ---------------------------------------------------------------------------

export type Speaker = 'narr' | 'darmo' | 'joko' | 'jefri';
export type Turn = {sec: Sec; who: Speaker; t0: number; t1: number; text: string};

export const TURNS: Turn[] = [
	{sec: 'hook', who: 'narr', t0: 0.2, t1: 5.2, text: 'Mau ganti rangka atap kayu ke baja ringan? Ini urutan kerjanya, dari awal sampai beres.'},
	{sec: 'masjid', who: 'darmo', t0: 6.3, t1: 12.3, text: 'Pak Joko, atap rumah saya dimakan rayap. Mau ganti baja ringan, tapi saya harus siapin apa aja?'},
	{sec: 'masjid', who: 'joko', t0: 12.8, t1: 20.0, text: 'Pertama, hitung biaya: rangka, reng, plafon, sama ongkos tukang. Kedua, kerjain pas musim kemarau.'},
	{sec: 'masjid', who: 'darmo', t0: 20.5, t1: 22.0, text: 'Tetangga perlu dikabarin?'},
	{sec: 'masjid', who: 'joko', t0: 22.5, t1: 26.5, text: 'Perlu, Pak. Bakal bising, genteng juga numpuk di depan rumah.'},
	{sec: 'masjid', who: 'darmo', t0: 27.0, t1: 31.0, text: 'Waduh, saya kan ketua erte-nya. Masa saya yang lupa.'},
	{sec: 'kosong', who: 'narr', t0: 32.0, t1: 39.5, text: 'Tahap satu: kosongin rumah. Barang dikeluarin atau ditutup terpal. Em ce be dimatiin, lampu dilepas.'},
	{sec: 'kosong', who: 'jefri', t0: 40.0, t1: 42.2, text: 'Sofa biar saya angkat sendiri, Pak!'},
	{sec: 'kosong', who: 'joko', t0: 42.6, t1: 43.6, text: 'Berdua, Jef!'},
	{sec: 'genteng', who: 'narr', t0: 45.7, t1: 47.5, text: 'Tahap dua: turunin genteng.'},
	{sec: 'genteng', who: 'joko', t0: 48.0, t1: 52.5, text: 'Jef! Helm! Genteng jangan dilempar, yang utuh kita pakai lagi.'},
	{sec: 'genteng', who: 'narr', t0: 53.0, t1: 56.3, text: 'Genteng disusun berdiri, yang pecah dipisah.'},
	{sec: 'bongkar', who: 'narr', t0: 57.2, t1: 64.8, text: 'Tahap tiga: bongkar dari atas ke bawah. Reng, usuk, plafon, gording, terakhir kuda-kuda.'},
	{sec: 'bongkar', who: 'joko', t0: 65.4, t1: 67.6, text: 'Lihat, Pak, dalamnya udah kopong.'},
	{sec: 'ring', who: 'narr', t0: 68.7, t1: 76.3, text: 'Tahap empat: cek ring balok. Rangka baja ringan harus duduk di ring balok yang utuh, dikunci angkur.'},
	{sec: 'rangka', who: 'narr', t0: 77.2, t1: 85.2, text: 'Tahap lima: kuda-kuda dirakit di bawah, terus dinaikin satu-satu. Jaraknya biasanya sekitar satu meter, dikunci bracing.'},
	{sec: 'rangka', who: 'jefri', t0: 85.7, t1: 87.0, text: 'Enteng banget, Pak!'},
	{sec: 'rangka', who: 'joko', t0: 87.5, t1: 90.3, text: 'Enteng, tapi kuat. Asal sekrupnya lengkap.'},
	{sec: 'tutup', who: 'narr', t0: 91.2, t1: 98.4, text: 'Tahap enam: pasang reng, jaraknya ikut ukuran genteng. Genteng naik lagi, bubungan dirapiin.'},
	{sec: 'plafon', who: 'narr', t0: 99.2, t1: 104.2, text: 'Tahap tujuh: plafon dipasang paling akhir, setelah atap tertutup.'},
	{sec: 'beres', who: 'darmo', t0: 106.0, t1: 107.8, text: 'Wah, kayak rumah baru.'},
	{sec: 'beres', who: 'joko', t0: 108.3, t1: 110.8, text: 'Baja ringan nggak dimakan rayap, Pak.'},
	{sec: 'recap', who: 'narr', t0: 112.2, t1: 119.0, text: 'Siapin biaya, kosongin rumah, bongkar dari atas, cek ring balok, pasang rangka, tutup atap, terakhir plafon.'},
	{sec: 'cta', who: 'narr', t0: 119.7, t1: 127.0, text: 'Butuh tukang yang ngerti cara yang bener? Cari aja di caritukang dot ko. Cek review-nya dulu sebelum memesan yaa.'},
];

/** Turns of one section spoken by pemeran (the dialogue shots slide between these). */
export const dialogue = (s: Sec) => TURNS.filter((x) => x.sec === s && x.who !== 'narr');

// ---------------------------------------------------------------------------
// Events (story seconds), grouped per section, pinned to the spoken word they illustrate
// ---------------------------------------------------------------------------

export const EV = {
	// hook: the wood frame shows through the tiles, then turns into baja ringan
	xray: [1.0, 1.6], // "rangka atap kayu"
	woodOut: [2.5, 3.1], // "baja ringan"
	bajaWipe: [2.6, 3.9],
	// masjid
	pertama: 13.0,
	kedua: 17.6,
	rtJoke: 27.0, // "Waduh"
	// kosong: glide from the musholla to the house, sky turns from sore to pagi on the way
	glide: [31.5, 34.4],
	perabotA: [34.2, 36.0], // meja + kursi go out ("barang dikeluarin")
	terpal: [36.0, 36.9], // "ditutup terpal"
	mcb: [37.4, 37.8], // "em ce be dimatiin"
	lampOff: 38.0,
	lampOut: 39.1, // "lampu dilepas"
	sofaGag: [40.0, 42.4], // Jefri tries the sofa alone, it barely budges
	sofa: [43.8, 45.3], // "Berdua": both carry it out
	perabotB: [45.3, 45.45],
	// genteng
	throwTile: [46.6, 47.3], // Jefri throws a tile down, it shatters
	helm: 48.6, // "Helm!"
	gentengOff: [49.4, 56.6], // courses come off, ridge first
	stack: [49.8, 56.8], // tumpukan genteng grows in the yard ("disusun berdiri")
	// bongkar: one layer per spoken name
	atasBawah: 58.4,
	layers: {reng: 60.0, usuk: 61.0, plafon: 62.0, gording: 63.0, kudaKuda: 64.2},
	kopong: 66.6, // "kopong"
	// ring balok
	ringGlow: [69.8, 70.6], // "ring balok"
	crack: [72.0, 72.6], // a cracked spot shows up red
	patch: [73.2, 74.0], // patched, turns green ("utuh")
	angkur: [74.8, 76.6], // "dikunci angkur": drill + brackets
	// rangka
	rakit: [77.8, 80.6], // "dirakit di bawah"
	naik: [81.0, 84.0], // "dinaikin satu-satu"
	jarak: [83.4, 85.0], // "sekitar satu meter"
	bracing: [84.6, 85.6], // "dikunci bracing"
	nok: [86.0, 87.0],
	sekrup: 89.2, // "sekrupnya lengkap"
	// tutup
	reng: [91.6, 93.8], // "pasang reng"
	rengJarak: [93.8, 95.2], // "ukuran genteng"
	gentengOn: [95.2, 97.8], // "genteng naik lagi"
	listplang: [97.6, 98.6], // "bubungan dirapiin"
	// plafon
	hollow: [99.3, 100.8],
	panel: [100.8, 102.6],
	cat: [102.6, 103.5],
	lampOn: 104.0,
	// beres
	perabotBack: [105.0, 107.2],
	rewind: [0, 0], // unused (kit RewindOverlay)
} as const;

// ---------------------------------------------------------------------------
// Days and time of day
// ---------------------------------------------------------------------------

/** "HARI n" chip per section (0 = no chip). */
export const DAY: Record<Sec, number> = {
	hook: 0,
	masjid: 0,
	kosong: 1,
	genteng: 1,
	bongkar: 1,
	ring: 2,
	rangka: 2,
	tutup: 3,
	plafon: 4,
	beres: 4,
	recap: 0,
	cta: 0,
	back: 0,
};
export const dayAt = (t: number) => (t < EV.glide[1] - 0.6 ? 0 : DAY[secAt(t)]);

export type Waktu = 'pagi' | 'siang' | 'sore';
const WAKTU: Record<Sec, Waktu> = {
	hook: 'sore',
	masjid: 'sore',
	kosong: 'pagi',
	genteng: 'siang',
	bongkar: 'sore',
	ring: 'pagi',
	rangka: 'siang',
	tutup: 'sore',
	plafon: 'siang',
	beres: 'sore',
	recap: 'sore',
	cta: 'sore',
	back: 'sore',
};
/** Weights of pagi / siang / sore at t (they sum to 1); the glide blends sore → pagi. */
export const waktuAt = (t: number): Record<Waktu, number> => {
	const w = {pagi: 0, siang: 0, sore: 0};
	const s = secAt(t);
	if (s === 'kosong') {
		const k = ramp(t, EV.glide[0], EV.glide[1]);
		w.sore = 1 - k;
		w.pagi = k;
		return w;
	}
	w[WAKTU[s]] = 1;
	return w;
};
