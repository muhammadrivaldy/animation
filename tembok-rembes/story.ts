/**
 * Story clock of "Tembok Rembes & Lembab" (seconds, before the 1.14× PACE).
 *
 * Format: masalah → solusi ×5 on one wall of the same house in the rainy season, following the water from
 * below (tanah) → inside (pipa) → the finish (acian/cat) → outside (retak, hujan). Hook (fresh paint bubbling,
 * mould spreading by the lemari) → M1…S5 (rising damp/trasram, pipe leak/meteran, cat on wet acian,
 * exterior crack/filler, no waterproof coat) → rangkuman (dry wall) → CTA → back to shot 0.
 *
 * Until the VO exists, every line's words are spread evenly over its TURNS window (wAt), and the
 * events below are pinned to those estimated words. timing.ts later warps the real VO onto this clock.
 */
import {Easing} from 'remotion';

export const FPS = 60;

export const SEC = {
	hook: [0, 4.6],
	m1: [4.6, 10.2],
	s1: [10.2, 17.8],
	m2: [17.8, 23.9],
	s2: [23.9, 30.9],
	m3: [30.9, 36.4],
	s3: [36.4, 44.0],
	m4: [44.0, 49.6],
	s4: [49.6, 55.6],
	m5: [55.6, 61.7],
	s5: [61.7, 68.4],
	recap: [68.4, 72.8],
	cta: [72.8, 81.0],
	back: [81.0, 83.0],
} as const;
export type Sec = keyof typeof SEC;
export const ORDER = Object.keys(SEC) as Sec[];

export const secAt = (t: number): Sec => {
	for (const s of ORDER) if (t < SEC[s][1]) return s;
	return 'back';
};
export const inSec = (t: number, s: Sec) => t >= SEC[s][0] && t < SEC[s][1];
export const after = (t: number, s: Sec) => t >= SEC[s][0];

/** Hard cuts (white blink) at every section start, except the hook, the rewind into S1, the CTA overlay, the recap and the loop-back. */
export const CUTS = ORDER.filter((s) => s !== 'hook' && s !== 's1' && s !== 'cta' && s !== 'back' && s !== 'recap').map((s) => SEC[s][0]);

const IOC = Easing.inOut(Easing.cubic);
export const LIN = (x: number) => x;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 → 1 between a and b (eased). */
export const ramp = (t: number, a: number, b: number, ease: (x: number) => number = IOC) => ease(clamp01((t - a) / (b - a)));
/** Up a→b, hold, down c→d. */
export const win = (t: number, a: number, b: number, c: number, d: number) => Math.min(ramp(t, a, b), 1 - ramp(t, c, d));
/** Overshoot pop for something appearing at a. */
export const pop = (t: number, a: number, dur = 0.35) => ramp(t, a, a + dur, Easing.out(Easing.back(2.2)));

// ---------------------------------------------------------------------------
// The narration, one line per section (estimated windows until the VO is transcribed)
// ---------------------------------------------------------------------------

export type Turn = {sec: Sec; t0: number; t1: number; text: string};

/** Natural speech is about 2.1 words/s; a line starts 0.2 s into its section. */
const line = (sec: Sec, text: string, lead = 0.2): Turn => {
	const n = text.replace(/\[[^\]]*\]\s*/g, '').split(/\s+/).length;
	const t0 = SEC[sec][0] + lead;
	return {sec, t0, t1: Math.min(SEC[sec][1] - 0.2, t0 + n * 0.47), text};
};

export const TURNS: Turn[] = [
	line('hook', '[dramatically] Baru dicat ulang, temboknya udah menggelembung dan berjamur lagi.'),
	line('m1', 'Air tanah naik ke tembok, karena bagian bawahnya nggak dikasih trasram.', 0.25),
	line('s1', '[excited] Solusinya: pasang trasram, adukan kedap air di bawah tembok, sekitar tiga puluh senti dari lantai.', 0.35),
	line('m2', 'Nggak hujan tapi tetep basah? Bisa jadi pipa di dalam tembok bocor.'),
	line('s2', 'Tutup semua keran, cek meteran air. Kalau masih muter, bongkar dan ganti sambungannya.'),
	line('m3', 'Tembok dicat waktu acian masih basah. Airnya kejebak, catnya menggelembung.'),
	line('s3', 'Tunggu acian kering dulu, biasanya sekitar dua sampai empat minggu, baru pakai cat dasar.'),
	line('m4', 'Retak di tembok luar dibiarin aja, jadi jalan masuk air hujan.'),
	line('s4', 'Lebarin dikit retaknya, isi pakai filler yang lentur, baru dicat lagi.'),
	line('m5', 'Tembok luar cuma dicat biasa. Kena hujan terus, airnya meresap ke dalam.'),
	line('s5', 'Lapisi tembok luar pakai cat waterproof dua lapis, biar air hujan nggak meresap.'),
	line('recap', 'Lima hal kecil, tapi nentuin tembokmu kering atau nggak.'),
	line('cta', '[warmly] Butuh tukang yang ngerti cara yang bener? Cari aja di caritukang dot ko. Cek review-nya dulu sebelum memesan yaa.'),
];

/** Spoken words of a line (tags dropped). */
export const wordsOf = (tn: Turn) => tn.text.replace(/\[[^\]]*\]\s*/g, '').split(/\s+/);
const turnOf = (sec: Sec) => TURNS.find((x) => x.sec === sec)!;
/** Estimated story time of word k of a section's line. */
export const wAt = (sec: Sec, k: number) => {
	const tn = turnOf(sec);
	const n = wordsOf(tn).length;
	return tn.t0 + (k * (tn.t1 - tn.t0)) / n;
};

// ---------------------------------------------------------------------------
// Events (story seconds), pinned to the word they illustrate
// ---------------------------------------------------------------------------

const w = wAt;
export const EV = {
	// hook: "Baru dicat ulang" fresh paint, "menggelembung" → blisters, "berjamur" → mould, Bu Rina kaget
	blister: [w('hook', 4), w('hook', 5) + 0.2],
	mold: [w('hook', 6), w('hook', 7) + 0.6],
	kaget: w('hook', 6),
	// m1: the cut through the wall base; water climbs from the soil up the bata
	rise: [w('m1', 0), w('m1', 4) + 0.6], // "Air tanah naik ke tembok"
	noTras: w('m1', 7), // "bagian bawahnya"
	// s1: rewind, then kupas → trasram → meteran 30 cm
	rewind: [SEC.s1[0], SEC.s1[0] + 0.75],
	kupas: [w('s1', 1), w('s1', 2) + 0.35], // "pasang trasram": the old base plaster comes off
	tras: [w('s1', 3), w('s1', 8)], // "adukan kedap air di bawah tembok"
	dry1: [w('s1', 6), w('s1', 12)], // the water drops back under the trasram
	tape1: [w('s1', 9), w('s1', 12) + 0.2], // "sekitar tiga puluh senti"
	ok1: w('s1', 14) + 0.2,
	// m2: no rain, a round wet stain by the wastafel; x-ray to the pipe joint
	stain: [w('m2', 2), w('m2', 5)], // "tapi tetep basah"
	xray2: [w('m2', 7), w('m2', 8) + 0.3], // "pipa"
	joint: w('m2', 11), // "bocor"
	// s2: taps shut, the meter still turns, open the wall, swap the joint, close
	keran: [w('s2', 0), w('s2', 2) + 0.2], // "Tutup semua keran"
	meter: [w('s2', 3), w('s2', 8) + 0.3], // "cek meteran air … masih muter"
	bongkar: [w('s2', 9), w('s2', 10) + 0.3],
	ganti: [w('s2', 11), w('s2', 12) + 0.3],
	ok2: w('s2', 12) + 0.5,
	tutup2: [SEC.s2[1] - 0.6, SEC.s2[1] - 0.1],
	// m3: Jefri rolls paint over wet acian; the water is trapped, the paint blisters
	roll3: [w('m3', 0), w('m3', 5) + 0.2], // "Tembok dicat waktu acian masih basah": rolled over the wet acian
	basah: w('m3', 4), // "acian masih basah"
	trap: [w('m3', 6), w('m3', 7) + 0.3], // "Airnya kejebak"
	bubble3: [w('m3', 8), SEC.m3[1] - 0.3], // "catnya menggelembung"
	// s3: bare acian dries over weeks, then cat dasar
	weeks: [w('s3', 0), w('s3', 9) + 0.3], // "Tunggu acian kering … empat minggu"
	primer: [w('s3', 10), w('s3', 13) + 0.4], // "baru pakai cat dasar"
	ok3: w('s3', 13) + 0.5,
	// m4: hairline cracks on the outer face, rain runs in
	crack4: [w('m4', 0), w('m4', 3) + 0.3], // "Retak di tembok luar"
	leak4: [w('m4', 6), SEC.m4[1]], // "jadi jalan masuk air hujan"
	// s4: widen → filler → paint
	widen: [w('s4', 0), w('s4', 2) + 0.2],
	fill: [w('s4', 3), w('s4', 7) + 0.2],
	repaint: [w('s4', 8), w('s4', 10) + 0.3],
	ok4: w('s4', 10) + 0.4,
	// m5: plain paint soaks, the water goes through the wall
	soak: [w('m5', 5), w('m5', 8)], // "Kena hujan terus"
	through: [w('m5', 8), SEC.m5[1] - 0.2], // "airnya meresap ke dalam"
	// s5: two coats of waterproof, rain runs off
	coat1: [w('s5', 0), w('s5', 5) + 0.2],
	coat2: [w('s5', 6), w('s5', 7) + 0.4], // "dua lapis"
	runoff: [w('s5', 8), SEC.s5[1]],
	ok5: w('s5', 12) + 0.2,
} as const;

/** How hard it rains (0..1) per section: none in M2/S2 ("Nggak hujan"), full on the outer wall in M4/M5. */
export const RAIN: Record<Sec, number> = {hook: 0.7, m1: 0.6, s1: 0.45, m2: 0, s2: 0, m3: 0.3, s3: 0.3, m4: 1, s4: 0.6, m5: 1, s5: 0.85, recap: 0.5, cta: 0.5, back: 0.6};
