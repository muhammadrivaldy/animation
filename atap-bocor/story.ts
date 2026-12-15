/**
 * Story clock of "Atap Bocor Terus" (seconds, before the 1.14× PACE).
 *
 * Format: masalah → solusi ×6 on one house in the rain, "ikutin jalur airnya": every masalah follows the
 * water back up from where it drips to where it really gets in. Hook (bucket filling, third patch) →
 * M1…S6 (source tile, cracked/slipped genteng, flat lean-to, nok mortar, wall junction, talang) →
 * rangkuman (same rain, empty bucket) → CTA → back to shot 0.
 *
 * Until the VO exists, every line's words are spread evenly over its TURNS window (wAt), and the
 * events below are pinned to those estimated words. timing.ts later warps the real VO onto this clock.
 */
import {Easing} from 'remotion';

export const FPS = 60;

export const SEC = {
	hook: [0, 4.4],
	m1: [4.4, 10.0],
	s1: [10.0, 16.6],
	m2: [16.6, 22.2],
	s2: [22.2, 28.8],
	m3: [28.8, 34.4],
	s3: [34.4, 41.0],
	m4: [41.0, 46.2],
	s4: [46.2, 52.6],
	m5: [52.6, 57.8],
	s5: [57.8, 64.2],
	m6: [64.2, 69.4],
	s6: [69.4, 75.8],
	recap: [75.8, 80.0],
	cta: [80.0, 88.2],
	back: [88.2, 90.2],
} as const;
export type Sec = keyof typeof SEC;
export const ORDER = Object.keys(SEC) as Sec[];

export const secAt = (t: number): Sec => {
	for (const s of ORDER) if (t < SEC[s][1]) return s;
	return 'back';
};
export const inSec = (t: number, s: Sec) => t >= SEC[s][0] && t < SEC[s][1];
export const after = (t: number, s: Sec) => t >= SEC[s][0];

/** Hard cuts (white blink) at every section start, except the hook, the CTA overlay, the recap and the loop-back. */
export const CUTS = ORDER.filter((s) => s !== 'hook' && s !== 'cta' && s !== 'back' && s !== 'recap').map((s) => SEC[s][0]);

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
	line('hook', '[dramatically] Udah tiga kali ditambal, atapnya tetep bocor tiap hujan.'),
	line('m1', 'Yang ditambal cuma di atas tetesan. Padahal airnya masuk dari tempat lain.', 0.25),
	line('s1', '[excited] Solusinya: cari sumbernya dari atas. Ikutin bekas air di kayu, tambal di situ.', 0.25),
	line('m2', 'Genteng retak atau geser dikit aja, air hujan langsung masuk lewat celahnya.'),
	line('s2', 'Ganti genteng yang retak, terus susun ulang sampai kaitnya pas dan tumpangannya rapat.'),
	line('m3', 'Atap yang terlalu landai bikin air hujan balik masuk lewat sambungan genteng.'),
	line('s3', 'Ikutin kemiringan minimal gentengnya. Genteng keramik biasanya sekitar tiga puluh derajat ke atas.'),
	line('m4', 'Adukan semen di nok bisa retak, air masuk dari puncak atap.'),
	line('s4', 'Lapisi nok pakai pelapis yang lentur, biar nggak retak kena panas dan hujan.'),
	line('m5', 'Pertemuan atap sama tembok cuma ditutup adukan, lama-lama retak dan rembes.'),
	line('s5', 'Pasang flashing, lis seng yang masuk ke tembok, terus kunci pakai sealant.'),
	line('m6', 'Talang mampet daun bikin air meluap, balik masuk ke bawah genteng.'),
	line('s6', 'Bersihin talang sebelum musim hujan, dan pastiin miringnya ngalir ke pipa turun.'),
	line('recap', 'Enam hal kecil, tapi nentuin rumahmu kering atau nggak.'),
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
	// hook: drips fill the bucket; "tiga kali ditambal" → the third patch; "bocor" → it drips again
	patch3: w('hook', 1),
	bocor: w('hook', 6),
	kaget: w('hook', 6) + 0.1,
	// m1: x-ray, the path is drawn backwards from the drip to the real source
	xray: [SEC.m1[0], SEC.m1[0] + 0.5],
	patchRed: w('m1', 0), // "Yang ditambal"
	path: [w('m1', 6), w('m1', 10) + 0.4], // "Padahal airnya masuk dari tempat lain"
	srcRed: w('m1', 9),
	// s1: follow the stains up the usuk with the torch, patch the right tile
	trace: [w('s1', 1), w('s1', 9) + 0.3], // "cari sumbernya … di kayu"
	fix1: [w('s1', 10), w('s1', 12) + 0.3], // "tambal di situ"
	ok1: w('s1', 12) + 0.3,
	// m2
	crack2: w('m2', 1), // "retak"
	slip: [w('m2', 3), w('m2', 3) + 0.45], // "geser"
	leak2: [w('m2', 6), SEC.m2[1]], // "air hujan langsung masuk lewat celahnya"
	// s2
	out2: [w('s2', 0), w('s2', 0) + 0.6], // "Ganti": the cracked tile lifts out
	in2: [w('s2', 2), w('s2', 3) + 0.4], // the new one comes in
	reset: [w('s2', 5), w('s2', 8) + 0.3], // "susun ulang sampai kaitnya pas": the slipped tile goes back up
	lap: [w('s2', 10), w('s2', 12) + 0.3], // "tumpangannya rapat"
	ok2: w('s2', 12) + 0.4,
	// m3: the flat lean-to, rain splashing back up the joints
	angle3: w('m3', 3), // "landai"
	back3: [w('m3', 7), SEC.m3[1]], // "balik masuk"
	// s3: the rafters go up to ±30°
	raise: [w('s3', 1), w('s3', 4)], // "kemiringan minimal gentengnya"
	deg: w('s3', 7), // "sekitar tiga puluh derajat"
	ok3: w('s3', 12),
	// m4
	nokCrack: [w('m4', 4), w('m4', 5) + 0.4], // "bisa retak"
	nokLeak: [w('m4', 6), SEC.m4[1]], // "air masuk dari puncak atap"
	// s4
	coat: [w('s4', 0), w('s4', 5) + 0.2], // "Lapisi nok pakai pelapis yang lentur"
	cycle: [w('s4', 6), w('s4', 12) + 0.3], // "biar nggak retak kena panas dan hujan": heat ↔ rain, no crack
	ok4: w('s4', 12) + 0.3,
	// m5
	wallRun: [w('m5', 0), w('m5', 6)], // water runs down the wall onto the mortar fillet
	jointCrack: w('m5', 8), // "retak"
	rembes: [w('m5', 9), SEC.m5[1]], // "dan rembes": stain spreads inside
	// s5
	chase: [w('s5', 0), w('s5', 1) + 0.3], // groove in the wall
	flash: [w('s5', 1), w('s5', 7)], // "flashing, lis seng yang masuk ke tembok"
	seal: [w('s5', 8), w('s5', 11) + 0.3], // "terus kunci pakai sealant"
	ok5: w('s5', 11) + 0.4,
	// m6
	leaves: [SEC.m6[0], w('m6', 2)], // "Talang mampet daun"
	rise6: [w('m6', 3), w('m6', 5)], // "bikin air meluap"
	spill: [w('m6', 5), SEC.m6[1]], // overflows back under the genteng
	// s6
	scoop: [w('s6', 0), w('s6', 4)], // "Bersihin talang sebelum musim hujan"
	slope6: [w('s6', 6), w('s6', 8)], // "pastiin miringnya"
	flow6: [w('s6', 8), SEC.s6[1]], // "ngalir ke pipa turun"
	ok6: w('s6', 11),
} as const;

/** When each leak is fixed (its part looks right from then on). */
export const FIXED = {src: EV.fix1[1], m2: EV.reset[1], tb: EV.raise[1], nok: EV.coat[1], flashing: EV.seal[1], talang: EV.scoop[1]} as const;
