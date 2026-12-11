/**
 * Story clock of "Rumah Baru Udah Retak" (seconds, before the 1.14× PACE).
 *
 * Format: masalah → solusi ×6 on one front-corner column of the house, built "setahun lalu":
 * hook (finished house cracks) → ◀◀ the roof peels off, cut to the construction site → M1…S6 →
 * ▶▶ the finished house again (rangkuman) → CTA → back to shot 0.
 *
 * Until the VO exists, every line's words are spread evenly over its TURNS window (wAt), and the
 * events below are pinned to those estimated words. timing.ts later warps the real VO onto this clock
 * so each event lands on its spoken word.
 */
import {Easing} from 'remotion';

export const FPS = 60;

export const SEC = {
	hook: [0, 4.2],
	m1: [4.2, 9.6],
	s1: [9.6, 15.6],
	m2: [15.6, 21.4],
	s2: [21.4, 28.0],
	m3: [28.0, 34.0],
	s3: [34.0, 40.4],
	m4: [40.4, 45.4],
	s4: [45.4, 51.4],
	m5: [51.4, 56.8],
	s5: [56.8, 64.4],
	m6: [64.4, 70.0],
	s6: [70.0, 76.6],
	recap: [76.6, 81.2],
	cta: [81.2, 89.4],
	back: [89.4, 91.4],
} as const;
export type Sec = keyof typeof SEC;
export const ORDER = Object.keys(SEC) as Sec[];

export const secAt = (t: number): Sec => {
	for (const s of ORDER) if (t < SEC[s][1]) return s;
	return 'back';
};
export const inSec = (t: number, s: Sec) => t >= SEC[s][0] && t < SEC[s][1];
export const after = (t: number, s: Sec) => t >= SEC[s][0];

/** Hard cuts (white blink) at every section start, except the loop-back and the CTA overlay. */
export const CUTS = ORDER.filter((s) => s !== 'hook' && s !== 'm1' && s !== 'cta' && s !== 'back' && s !== 'recap').map((s) => SEC[s][0]);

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
	const n = text.split(/\s+/).length;
	const t0 = SEC[sec][0] + lead;
	return {sec, t0, t1: Math.min(SEC[sec][1] - 0.2, t0 + n * 0.47), text};
};

export const TURNS: Turn[] = [
	line('hook', '[dramatically] Baru setahun ditempatin, dindingnya udah retak di mana-mana.'),
	line('m1', 'Biasanya mulai dari besi kolom. Sambungannya cuma ditumpuk pendek, diikat asal.', 0.25),
	line('s1', '[excited] Solusinya: sambungan besi numpuk sekitar empat puluh kali diameternya. Cek sebelum dicor.', 0.25),
	line('m2', 'Kalau besinya nempel ke bekisting, nggak ada selimut beton. Besinya bakal karatan.'),
	line('s2', 'Ganjal pakai beton decking, biasanya sekitar dua setengah senti, biar besinya ketutup beton.'),
	line('m3', 'Kayu dan sampah ketinggalan di dalam bekisting, ikut kecor jadi titik lemah.'),
	line('s3', 'Bersihin dalam bekisting sebelum dicor. Foto dulu, biar ada bukti isinya bersih.'),
	line('m4', 'Habis dicor, beton dibiarin kering kena panas. Muncul retak susut.'),
	line('s4', 'Rawat betonnya: siram atau tutup karung basah, biasanya sekitar tujuh hari.'),
	line('m5', 'Dinding yang cuma nempel ke kolom bakal retak lurus di sambungannya.'),
	line('s5', 'Pasang stek, besi pendek dari kolom masuk ke dinding, biasanya tiap sekitar enam puluh senti.'),
	line('m6', 'Tanah urug yang nggak dipadatkan bikin lantai turun, keramiknya ikut retak.'),
	line('s6', 'Padatkan urugan per lapis, biasanya sekitar dua puluh senti, baru bikin lantai kerja.'),
	line('recap', 'Enam hal kecil, tapi nentuin rumahmu kuat atau nggak.'),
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
	// hook: cracks run on "retak … di mana-mana", Bu Rina startled
	crack: [w('hook', 4), w('hook', 7) + 0.6],
	kaget: w('hook', 5),
	// m1: ◀◀ "setahun lalu": the roof peels off (genteng → … → kuda-kuda), then cut to the site
	peel: [SEC.m1[0], SEC.m1[0] + 1.15],
	site: SEC.m1[0] + 1.2,
	splice: w('m1', 5), // "Sambungannya"
	short: w('m1', 7), // "ditumpuk pendek" → red
	tie: w('m1', 9), // "diikat asal": one loose twist
	slip: [w('m1', 10), w('m1', 10) + 1.0], // ghost: the bars slide apart
	// s1
	rewind: [SEC.s1[0], SEC.s1[0] + 0.55],
	lap: [w('s1', 1), w('s1', 3) + 0.3], // overlap grows on "sambungan besi numpuk"
	tape: [w('s1', 4), w('s1', 8)], // meteran on "sekitar empat puluh kali"
	ties: [w('s1', 9), w('s1', 10), w('s1', 11) - 0.1], // three ties on "Cek sebelum dicor"
	okLap: w('s1', 11), // green
	// m2
	formClose: [SEC.m2[0] + 0.05, SEC.m2[0] + 0.7],
	shift: [w('m2', 2), w('m2', 2) + 0.5], // "nempel"
	ghostFill: [w('m2', 5), w('m2', 8) + 0.2], // "nggak ada selimut beton"
	rust: [w('m2', 9), w('m2', 11) + 0.4], // "Besinya bakal karatan"
	spall: w('m2', 11),
	// s2
	decking: [w('s2', 2), w('s2', 2) + 0.25, w('s2', 2) + 0.5], // "beton decking" ×3
	center: [w('s2', 3), w('s2', 3) + 0.5],
	gap: [w('s2', 5), w('s2', 9)], // "sekitar dua setengah senti"
	cover: [w('s2', 10), w('s2', 12) + 0.4], // ghost concrete closes over the bars, green
	// m3
	junk: w('m3', 0), // "Kayu dan sampah"
	pour3: [w('m3', 7), w('m3', 9) + 0.2], // "ikut kecor"
	weak: w('m3', 10), // "titik lemah"
	// s3
	clean: [w('s3', 0), w('s3', 2) + 0.4], // "Bersihin dalam bekisting"
	foto: w('s3', 5), // "Foto dulu": flash
	pour: [w('s3', 9), w('s3', 11) + 0.8], // poured once it is clean
	okClean: w('s3', 11),
	// m4
	strip: [SEC.m4[0], SEC.m4[0] + 0.6], // bekisting off
	heat: [w('m4', 3), SEC.m4[1]], // "dibiarin kering kena panas"
	shrink: [w('m4', 7), w('m4', 9) + 0.5], // "Muncul retak susut"
	// s4
	siram: [w('s4', 2), w('s4', 4)], // "siram"
	wrap: [w('s4', 4), w('s4', 6) + 0.3], // "tutup karung basah"
	days: [w('s4', 7), w('s4', 10) + 0.6], // calendar 1 → 7 on "biasanya sekitar tujuh hari"
	okCure: w('s4', 10) + 0.6,
	// m5
	wallUp: [SEC.m5[0] + 0.05, w('m5', 3)], // hebel courses go up
	butt: w('m5', 3), // "nempel": the joint flashes red
	shake: [w('m5', 6), w('m5', 6) + 0.7], // "bakal"
	joint: [w('m5', 7), w('m5', 10) + 0.3], // "retak lurus di sambungannya"
	// s5
	xray: [SEC.s5[0], SEC.s5[0] + 0.4],
	stekWall: [w('s5', 0), w('s5', 11)], // wall rises with a stek every 3 courses
	stekCount: w('s5', 10), // "tiap sekitar enam puluh senti"
	shake2: [w('s5', 13), w('s5', 13) + 0.7],
	okStek: w('s5', 14) + 0.4,
	// m6
	sink: [w('m6', 5), w('m6', 7) + 0.5], // "bikin lantai turun"
	tiles: [w('m6', 8), w('m6', 10) + 0.4], // "keramiknya ikut retak"
	// s6
	layer1: [w('s6', 0), w('s6', 0) + 0.5], // "Padatkan urugan"
	tamp1: [w('s6', 1), w('s6', 4)],
	tape6: [w('s6', 4), w('s6', 8)], // "sekitar dua puluh senti"
	layer2: [w('s6', 8), w('s6', 8) + 0.45],
	tamp2: [w('s6', 8) + 0.45, w('s6', 11)],
	lk: [w('s6', 11), w('s6', 12) + 0.5], // "lantai kerja"
	okFill: w('s6', 12) + 0.5,
	// recap: ▶▶ a year later
	forward: [SEC.recap[0], SEC.recap[0] + 0.5],
} as const;

/** Midday heat (m4 / start of s4): warmer, harsher light. */
export const heatAt = (t: number) => {
	if (t < SEC.m4[0] || t >= SEC.s4[1]) return 0;
	if (t < SEC.s4[0]) return ramp(t, SEC.m4[0], SEC.m4[0] + 0.8);
	return 1 - ramp(t, EV.wrap[0], EV.wrap[1] + 0.4);
};
