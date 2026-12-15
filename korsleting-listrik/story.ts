/**
 * Story clock of "Korsleting Listrik" (seconds, before the 1.14× PACE).
 *
 * Format: masalah → solusi ×5 in the same house, following the power from the socket back to the panel:
 * stopkontak (colokan numpuk) → kabel (kekecilan) → plafon (tanpa pipa, tikus) → sambungan (lilit + isolasi)
 * → panel MCB (satu MCB besar). Hook (stacked plugs spark, smoke from the plafon, a melted cable in the
 * attic) → M1…S5 → rangkuman → CTA → back to shot 0.
 *
 * Until the VO exists, every line's words are spread evenly over its TURNS window (wAt), and the
 * events below are pinned to those estimated words. timing.ts later warps the real VO onto this clock.
 */
import {Easing} from 'remotion';

export const FPS = 60;

export const SEC = {
	hook: [0, 4.0],
	m1: [4.0, 11.2],
	s1: [11.2, 17.6],
	m2: [17.6, 22.9],
	s2: [22.9, 30.6],
	m3: [30.6, 36.0],
	s3: [36.0, 41.9],
	m4: [41.9, 47.8],
	s4: [47.8, 53.7],
	m5: [53.7, 63.3],
	s5: [63.3, 71.0],
	recap: [71.0, 75.6],
	cta: [75.6, 83.8],
	back: [83.8, 85.8],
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
	line('hook', '[dramatically] Colokannya numpuk, tiba-tiba asap keluar dari plafon.'),
	line('m1', 'Satu colokan buat setrika, rice cooker, sama dispenser. Bebannya kebanyakan, kontaknya panas sampai meleleh.', 0.25),
	line('s1', '[excited] Solusinya: alat yang dayanya besar colok langsung ke stopkontak sendiri, jangan ditumpuk.', 0.35),
	line('m2', 'Kabel kecil dipakai buat AC dan pompa air. Kabelnya panas.'),
	line('s2', 'Ukuran kabel ikutin bebannya: biasanya dua setengah mili buat stopkontak, AC pakai yang lebih besar.'),
	line('m3', 'Kabel di atas plafon nggak dipipain. Digigit tikus, terus korslet.'),
	line('s3', 'Masukin kabel ke pipa konduit, klem rapi, biar aman dari tikus.'),
	line('m4', 'Sambungan kabel cuma dililit dan diisolasi. Lama-lama longgar, terus percik api.'),
	line('s4', 'Sambung pakai konektor, terus taruh di dalam kotak sambung yang tertutup.'),
	line('m5', 'Satu MCB besar buat serumah. Batasnya jauh di atas kemampuan kabel kecil, jadi kabelnya kepanasan, tapi MCB-nya nggak turun.'),
	line('s5', 'Pisah jalur per grup, MCB-nya sesuai ukuran kabel. Korslet satu, yang mati cuma jalur itu.'),
	line('recap', 'Lima hal kecil, tapi nentuin rumahmu aman atau nggak.'),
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
	// hook: the stacked adapters spark ("numpuk"), smoke rises from the plafon ("asap"), the attic cable glows ("plafon")
	spark0: [w('hook', 1), SEC.hook[1]],
	smoke0: [w('hook', 2), SEC.m1[0] + 0.6],
	tilt0: w('hook', 3),
	kaget: w('hook', 3),
	melt0: w('hook', 5),
	// m1: three plugs go into the stack, the load builds, the contact melts
	plugs: [w('m1', 3), w('m1', 4), w('m1', 7)], // "setrika", "rice cooker", "dispenser"
	heat1: [w('m1', 8), w('m1', 11) + 0.3], // "Bebannya kebanyakan, kontaknya panas"
	melt1: [w('m1', 12), w('m1', 13) + 0.5], // "sampai meleleh"
	// s1: rewind; the stack goes, two more sockets appear, each appliance gets its own
	rewind: [SEC.s1[0], SEC.s1[0] + 0.75],
	unstack: [w('s1', 1), w('s1', 4) + 0.2], // "alat yang dayanya besar"
	replug: [w('s1', 5), w('s1', 9) + 0.2], // "colok langsung ke stopkontak sendiri"
	ok1: w('s1', 11) + 0.2,
	// m2: x-ray the right wall: a thin cable feeds the AC and the pompa, it glows
	xray2: [SEC.m2[0] + 0.1, w('m2', 1) + 0.2],
	ac2: w('m2', 4),
	pump2: w('m2', 6),
	hot2: [w('m2', 8), w('m2', 9) + 0.5], // "Kabelnya panas"
	// s2: the cable is swapped for a thicker one; size labels
	swap2: [w('s2', 0), w('s2', 3) + 0.3],
	size2: w('s2', 5), // "dua setengah mili"
	acBig: w('s2', 10), // "AC pakai yang lebih besar"
	ok2: w('s2', 14) + 0.2,
	// m3: the attic: a bare cable on the gypsum, a rat walks in and bites, sparks
	rat3: [w('m3', 3), w('m3', 7)], // walks in on "plafon … Digigit"
	bite3: [w('m3', 6), SEC.m3[1]],
	spark3: [w('m3', 8), SEC.m3[1]], // "terus korslet"
	// s3: conduit grows over the cable, clamps, the rat backs off
	conduit: [w('s3', 0), w('s3', 4) + 0.4],
	klem: [w('s3', 5), w('s3', 6) + 0.4],
	ratOut: [w('s3', 7), w('s3', 10)],
	ok3: w('s3', 10) + 0.3,
	// m4: a twisted joint taped up, loosening, sparking
	twist: [w('m4', 0), w('m4', 3) + 0.3], // "Sambungan kabel cuma dililit"
	tape4: [w('m4', 4), w('m4', 5) + 0.3], // "dan diisolasi"
	loose: [w('m4', 6), w('m4', 7) + 0.4], // "Lama-lama longgar"
	spark4: [w('m4', 9), SEC.m4[1]], // "percik api"
	// s4: cut the tape, connector, kotak sambung, lid
	cut4: [w('s4', 0), w('s4', 1) + 0.1],
	conn: [w('s4', 1), w('s4', 2) + 0.4], // "pakai konektor"
	box4: [w('s4', 4), w('s4', 8) + 0.2], // "taruh di dalam kotak sambung"
	lid4: [w('s4', 9), w('s4', 10) + 0.4], // "yang tertutup"
	ok4: w('s4', 10) + 0.5,
	// m5: one big MCB; the current climbs past the cable's limit, the cable glows, the lever stays up
	mcb5: w('m5', 1), // "MCB"
	big5: w('m5', 5), // "Batasnya" → ±25 A label
	cap5: w('m5', 9), // "kemampuan kabel kecil" → kuat ±10 A label
	amp5: [w('m5', 5), w('m5', 14)], // current 5 → 18 A
	hot5: [w('m5', 13), SEC.m5[1]], // "kabelnya kepanasan"
	stay5: w('m5', 16), // "MCB-nya nggak turun"
	// s5: four breakers, each sized to its cable; one circuit shorts, only it trips, the lamp stays on
	panel5: [w('s5', 0), w('s5', 3) + 0.4], // "Pisah jalur per grup"
	labels5: [w('s5', 4), w('s5', 7)], // "MCB-nya sesuai ukuran kabel"
	fault5: w('s5', 8), // "Korslet satu"
	trip5: w('s5', 10), // "yang mati"
	lit5: w('s5', 12), // "cuma jalur itu"
	ok5: w('s5', 14) + 0.2,
} as const;
