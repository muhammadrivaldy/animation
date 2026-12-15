/**
 * Story clock of "Septic Tank & Sumur" (seconds, before the 1.14× PACE).
 *
 * Format: masalah → solusi ×4 around one septic tank, in the order the work happens:
 * where it sits (jarak ke sumur) → what it is (dasar terbuka / tangki kedap) → the vent (pipa udara) →
 * upkeep (sedot berkala). Hook (a clear glass of well water, the
 * camera dives into the section: the tank's seep reaches the well) → M1…S5 → rangkuman → CTA → back to shot 0.
 *
 * Until the VO exists, every line's words are spread evenly over its TURNS window (wAt), and the events
 * below are pinned to those estimated words. timing.ts later warps the real VO onto this clock.
 */
import {Easing} from 'remotion';

export const FPS = 60;

export const SEC = {
	hook: [0, 5.8],
	m1: [5.8, 11.8],
	s1: [11.8, 18.4],
	m2: [18.4, 24.2],
	s2: [24.2, 30.8],
	m3: [30.8, 37.0],
	s3: [37.0, 43.8],
	m4: [43.8, 49.0],
	s4: [49.0, 55.0],
	recap: [55.0, 59.8],
	cta: [59.8, 68.2],
	back: [68.2, 70.2],
} as const;
export type Sec = keyof typeof SEC;
export const ORDER = Object.keys(SEC) as Sec[];

export const secAt = (t: number): Sec => {
	for (const s of ORDER) if (t < SEC[s][1]) return s;
	return 'back';
};
export const inSec = (t: number, s: Sec) => t >= SEC[s][0] && t < SEC[s][1];
export const after = (t: number, s: Sec) => t >= SEC[s][0];

/** Sections that open with a rewind (◀◀ overlay) instead of a hard cut. */
export const REWINDS = ['s1', 's2'] as const;
/** Hard cuts (white blink) at every section start, except the hook, the rewinds, the recap, the CTA overlay and the loop-back. */
export const CUTS = ORDER.filter((s) => s !== 'hook' && !(REWINDS as readonly string[]).includes(s) && s !== 'cta' && s !== 'back' && s !== 'recap').map((s) => SEC[s][0]);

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
	line('hook', '[dramatically] Air sumurmu bening, tapi bisa kecampur kotoran kalau septic tank-nya asal.'),
	line('m1', 'Septic tank-nya cuma beberapa meter dari sumur. Rembesannya merambat lewat tanah.', 0.25),
	line('s1', '[excited] Solusinya: jauhin septic tank dari sumur, biasanya sekitar sepuluh meter.', 0.4),
	line('m2', 'Dasarnya cuma tanah, tanpa lantai. Kotorannya langsung meresap ke air tanah.'),
	line('s2', 'Pakai tangki kedap yang dasarnya tertutup. Air olahannya baru dialirin ke resapan.', 0.4),
	line('m3', 'Tangkinya nggak dikasih pipa udara. Gasnya numpuk, WC bau, bahkan bisa meledak.'),
	line('s3', 'Pasang pipa udara dari tangki, naik sampai di atas atap, biar gasnya keluar.'),
	line('m4', 'Bertahun-tahun nggak pernah disedot. Lumpurnya penuh, WC jadi mampet.'),
	line('s4', 'Sedot berkala, biasanya dua sampai tiga tahun sekali, sebelum lumpurnya penuh.'),
	line('recap', 'Empat hal kecil, tapi nentuin air sumurmu aman atau nggak.'),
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
	// hook: the glass fills with clear water ("bening"), the camera dives into the section ("kecampur"),
	// the seep from the tank reaches the well ("kotoran … asal")
	fill0: [0.1, w('hook', 2) + 0.3],
	dive0: [w('hook', 3), w('hook', 6)],
	seep0: [w('hook', 4), w('hook', 10)],
	kaget0: w('hook', 5),
	dirty0: [w('hook', 9), SEC.hook[1]],
	// m1: the distance label, then the seep creeps through the soil into the well
	dist1: w('m1', 3), // "beberapa meter"
	seep1: [w('m1', 7), w('m1', 10) + 0.6], // "Rembesannya merambat lewat tanah"
	dirty1: [w('m1', 9), SEC.m1[1]],
	// s1: rewind; the tank moves to the left yard, the tape runs from the well to it
	rewind1: [SEC.s1[0], SEC.s1[0] + 0.75],
	move1: [w('s1', 1), w('s1', 3) + 0.4], // "jauhin septic tank"
	tape1: [w('s1', 6), w('s1', 8) + 0.3], // "biasanya sekitar sepuluh"
	ten1: w('s1', 8),
	ok1: w('s1', 9) + 0.3,
	// m2: the open bottom flashes, the sewage drips down to the groundwater, which turns brown
	floor2: w('m2', 1), // "cuma tanah"
	seep2: [w('m2', 5), w('m2', 10) + 0.6], // "Kotorannya langsung meresap ke air tanah"
	// s2: rewind; brick → sealed concrete, the floor is cast, the treated water runs to the bed
	rewind2: [SEC.s2[0], SEC.s2[0] + 0.75],
	kedap2: [w('s2', 1), w('s2', 2) + 0.4], // "tangki kedap"
	floor2b: [w('s2', 4), w('s2', 5) + 0.4], // "dasarnya tertutup"
	out2: [w('s2', 6), w('s2', 11) + 0.3], // "Air olahannya … resapan"
	ok2: w('s2', 11) + 0.3,
	// m3: gas builds under the lid, the kloset burps and stinks, the lid jumps
	gas3: [w('m3', 5), w('m3', 6) + 0.6], // "Gasnya numpuk"
	smell3: [w('m3', 7), w('m3', 9)], // "WC bau"
	boom3: w('m3', 11), // "meledak"
	// s3: the vent grows from the tank up past the eave, the cap, the gas leaves
	vent3: [w('s3', 1), w('s3', 9) + 0.2], // "pipa udara … atas atap"
	cap3: w('s3', 9),
	out3: [w('s3', 10), w('s3', 12) + 0.6], // "biar gasnya keluar"
	ok3: w('s3', 12) + 0.4,
	// m4: years tick, the sludge rises, the kloset clogs
	years4: [w('m4', 0), w('m4', 5)], // "Bertahun-tahun … penuh"
	clog4: w('m4', 6), // "WC jadi mampet"
	// s4: the hose drops into the lubang kontrol, the sludge goes down
	hose4: [SEC.s4[0] + 0.1, w('s4', 0) + 0.2],
	suck4: [w('s4', 1), w('s4', 9)],
	label4: w('s4', 3), // "dua sampai tiga tahun"
	ok4: w('s4', 10) + 0.3,
} as const;
