/**
 * Story clock of "Pintu Buka ke Mana?" (seconds, before the 1.14× PACE).
 *
 * Hook: Mas Bima's first night in his new house — he locks the front door, morning comes, the door hangs off its
 * hinges, the TV is gone, the deadbolt is still out. M1 (night replay): the door opens outwards, so the hinges are
 * outside; the thief knocks the pins out and lifts the leaf off on the hinge side. S1: house doors open inwards,
 * the hinges go inside. M2/S2: a door that already opens outwards gets anti-maling hinges (hinge bolts). M3: the
 * aula — fire, the crowd rushes the exit, the door opens inwards and the crush slams it shut. S3: the exit opens
 * outwards with a panic bar, one push and it flies open. Rangkuman → CTA → back to shot 0.
 *
 * Until the VO exists, every line's words are spread evenly over its TURNS window (wAt), and the events below are
 * pinned to those estimated words. timing.ts later warps the real VO onto this clock.
 */
import {Easing} from 'remotion';

export const FPS = 60;

export const SEC = {
	hook: [0, 6.0],
	m1: [6.0, 15.6],
	s1: [15.6, 23.6],
	m2: [23.6, 30.0],
	s2: [30.0, 38.6],
	m3: [38.6, 50.4],
	s3: [50.4, 60.0],
	recap: [60.0, 66.2],
	cta: [66.2, 74.4],
	back: [74.4, 76.4],
} as const;
export type Sec = keyof typeof SEC;
export const ORDER = Object.keys(SEC) as Sec[];

export const secAt = (t: number): Sec => {
	for (const s of ORDER) if (t < SEC[s][1]) return s;
	return 'back';
};
export const inSec = (t: number, s: Sec) => t >= SEC[s][0] && t < SEC[s][1];

/** Hard cuts (white blink) at every section start, except the hook, the rewinds into S1/S3, the CTA overlay, the recap and the loop-back. */
export const CUTS = ORDER.filter((s) => !['hook', 's1', 's3', 'cta', 'back', 'recap'].includes(s)).map((s) => SEC[s][0] as number);

const IOC = Easing.inOut(Easing.cubic);
export const LIN = (x: number) => x;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 → 1 between a and b (eased). */
export const ramp = (t: number, a: number, b: number, ease: (x: number) => number = IOC) => ease(clamp01((t - a) / (b - a)));
/** Up a→b, hold, down c→d. */
export const win = (t: number, a: number, b: number, c: number, d: number) => Math.min(ramp(t, a, b), 1 - ramp(t, c, d));
/** Overshoot pop for something appearing at a. */
export const pop = (t: number, a: number, dur = 0.35) => ramp(t, a, a + dur, Easing.out(Easing.back(2.2)));
/** Pulse 0..1..0 with period p while inside [a, b). */
export const pulse = (t: number, a: number, b: number, p = 0.7) => (t >= a && t < b ? 0.55 + 0.45 * Math.sin(((t - a) / p) * Math.PI * 2 - Math.PI / 2) : 0);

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
	line('hook', '[dramatically] Baru semalam ditempatin, pintunya udah dikunci, tapi paginya kemalingan.', 0.3),
	line('m1', 'Ternyata pintunya buka ke luar, jadi engselnya ada di luar. Pen engselnya dicabut, pintunya diangkat. Kuncinya nggak ada gunanya.', 0.25),
	line('s1', '[excited] Solusinya: pintu rumah sebaiknya buka ke dalam. Engselnya ada di dalam, maling nggak bisa nyentuh.', 0.6),
	line('m2', 'Kalau pintunya terlanjur buka ke luar, engsel biasa pennya gampang dicabut dari luar.'),
	line('s2', 'Ganti pakai engsel anti maling. Ada pasak pengaman, jadi pintunya tetap nggak bisa diangkat walau pennya dicabut.'),
	line('m3', 'Tapi aula beda cerita. Waktu kebakaran, ratusan orang panik lari ke pintu. Kalau pintunya buka ke dalam, desakan orang malah bikin pintunya ketutup.', 0.25),
	line('s3', 'Makanya pintu ruang ramai wajib buka ke luar, searah orang menyelamatkan diri. Pasang palang dorong, sekali dorong langsung kebuka.', 0.6),
	line('recap', 'Pintu rumah ngelindungin dari yang mau masuk. Pintu aula nyelametin yang mau keluar.', 0.3),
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
	// hook: night, Bima locks up ("dikunci"), dawn ("tapi paginya"), the door hangs off ("kemalingan")
	lock0: [w('hook', 4), w('hook', 5) + 0.25] as const,
	dawn: [w('hook', 6) - 0.1, w('hook', 8) - 0.05] as const,
	robbed: w('hook', 8),
	// m1: night replay. busur outwards, hinges glow, pins out, leaf lifted, deadbolt still in
	arc1: [w('m1', 1), w('m1', 4) + 0.2] as const,
	hinge1: [w('m1', 5), w('m1', 10)] as const,
	pins1: [w('m1', 10), w('m1', 12) + 0.45] as const,
	lift1: [w('m1', 13), w('m1', 15) - 0.05] as const,
	bolt1: [w('m1', 15), SEC.m1[1]] as const,
	// s1: rewind, swap to an inward door, swing it inwards, hinges inside, the thief gives up
	rewind1: [SEC.s1[0], SEC.s1[0] + 0.75] as const,
	swap1: w('s1', 1),
	swing1: [w('s1', 4), w('s1', 7)] as const,
	arc1s: [w('s1', 4), w('s1', 6) + 0.2] as const,
	hingeIn: [w('s1', 7), w('s1', 11)] as const,
	nope1: w('s1', 11),
	ok1: w('s1', 14) + 0.2,
	// m2: macro on the top hinge, the pin is driven out
	pin2: [w('m2', 8), w('m2', 11)] as const,
	// s2: anti-maling hinge: open to show the bolts, shut, pins out, a lift attempt fails
	swap2: w('s2', 0),
	open2: [w('s2', 4), w('s2', 6)] as const,
	bolts2: w('s2', 6),
	shut2: [w('s2', 8), w('s2', 9) + 0.2] as const,
	pins2: [w('s2', 9) + 0.2, w('s2', 11)] as const,
	try2: [w('s2', 11), w('s2', 14)] as const,
	ok2: w('s2', 16) + 0.2,
	// m3: the aula. fire ("kebakaran"), the crowd rushes ("lari ke pintu"), the door opens inwards, the crush shuts it
	fire: w('m3', 5),
	rise: w('m3', 6),
	rush: [w('m3', 8), w('m3', 12)] as const,
	pull3: [w('m3', 12), w('m3', 15)] as const,
	arc3: [w('m3', 13), w('m3', 16)] as const,
	crush: [w('m3', 17), w('m3', 21)] as const,
	shut3: w('m3', 21),
	// s3: rewind, the exit opens outwards, panic bar, one push and everyone streams out
	rewind3: [SEC.s3[0], SEC.s3[0] + 0.75] as const,
	arc3s: [w('s3', 5), w('s3', 8)] as const,
	bar3: [w('s3', 12), w('s3', 15)] as const,
	push3: w('s3', 16),
	flow3: [w('s3', 16), SEC.s3[1] + 0.5] as const,
	ok3: w('s3', 18),
	// back: the light fades back to night for the loop
	night: [SEC.back[0], SEC.back[1]] as const,
} as const;
