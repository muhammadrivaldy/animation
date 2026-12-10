/**
 * Story clock (seconds) for "Menara TOA bisa roboh kalau bangunnya asal".
 * hook → MASALAH/SOLUSI ×5 → rangkuman → ajakan → camera back to shot 1.
 * The scene is authored here; timing.ts warps the real (VO) clock onto it.
 */
import {Easing, interpolate} from 'remotion';

export const FPS = 60;
export const SEC = {
	hook: [0, 5.0],
	m1: [5.0, 11.0],
	s1: [11.0, 19.3],
	m2: [19.3, 25.9],
	s2: [25.9, 32.5],
	m3: [32.5, 38.0],
	s3: [38.0, 45.2],
	m4: [45.2, 50.7],
	s4: [50.7, 57.9],
	m5: [57.9, 64.5],
	s5: [64.5, 71.1],
	recap: [71.1, 76.1],
	cta: [76.1, 84.5],
	back: [84.5, 86.5],
} as const;
export const TOTAL = SEC.back[1];

export type SecId = keyof typeof SEC;
const ORDER = Object.keys(SEC) as SecId[];
export const secAt = (t: number): SecId => {
	for (const k of ORDER) if (t >= SEC[k][0] && t < SEC[k][1]) return k;
	return 'back';
};
export const inSec = (t: number, ...ids: SecId[]) => ids.includes(secAt(t));
/** Hard cuts (white blink): every section start except the rewind into s1 and the CTA/back glide. */
export const CUTS = (['m1', 'm2', 's2', 'm3', 's3', 'm4', 's4', 'm5', 's5', 'recap'] as SecId[]).map((k) => SEC[k][0]);

const C = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** 0→1 between a and b (eased). */
export const ramp = (t: number, a: number, b: number, ease: (x: number) => number = Easing.inOut(Easing.cubic)) => interpolate(t, [a, b], [0, 1], {...C, easing: ease});
/** Pop with overshoot (scale-in). */
export const pop = (t: number, a: number, d = 0.35) => interpolate(t, [a, a + d], [0, 1], {...C, easing: Easing.out(Easing.back(2.4))});
/** Trapezoid window: 0 before a, 1 between b and c, 0 after d. */
export const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], C);

export const EV = {
	// HOOK — wind, the tower rocks, cracks at the base and leans on "roboh"
	jolt: 1.3,
	railFall: [1.45, 2.6],
	// MASALAH #1 — shallow pad, wind keeps rocking it, the soft side gives, it leans
	m1Press: [5.6, 7.4],
	m1Pad: [7.7, 8.4], // pad flashes red on "dangkal"
	m1Ripple: [7.9, 9.2],
	m1Lean: [9.3, 10.8], // "lama-lama miring"
	// SOLUSI #1 — rewind, empty plot, dig to hard soil, tape, mat + stek, pour, backfill, tower back
	rewind: [11.0, 11.7],
	clear: [11.75, 12.05],
	digSteps: [12.2, 12.85, 13.5, 14.15],
	digLevels: [-0.45, -0.9, -1.35, -1.8],
	tape: [14.8, 16.0],
	mat: [16.1, 16.6],
	stek: [16.6, 17.1],
	pour: [17.2, 18.0],
	backfill: [18.05, 18.5],
	rise: [18.4, 19.2],
	// MASALAH #2 — short laps all at one height; gust; ghost bends and snaps at that line
	laps: [20.6, 21.3],
	gust: [22.2, 25.6],
	bend: [23.0, 23.9],
	snap: [24.2, 24.5],
	// SOLUSI #2 — laps grow long (yellow), 40×d, stagger, ties, green
	lapGrow: [26.5, 27.5],
	lapTape: [28.1, 29.6],
	stagger: [30.4, 31.3],
	ties: [31.3, 31.9],
	green2: [31.8, 32.5],
	// MASALAH #3 — full-height formwork poured in one go, stripped: honeycomb + rust
	bucket: [32.8, 35.0],
	strip: [35.3, 35.9],
	rust: [36.5, 37.8],
	// SOLUSI #3 — lifts of ±1.75 m: form, pour, vibrate (bubbles), next lift ×3
	lifts: [
		{form: [38.25, 38.6], fill: [38.6, 39.5], vib: [41.5, 42.7]},
		{form: [42.7, 42.95], fill: [42.95, 43.45], vib: [43.45, 43.95]},
		{form: [43.95, 44.2], fill: [44.2, 44.6], vib: [44.6, 45.0]},
	],
	liftTape: [39.6, 41.2],
	smooth: [44.6, 45.2],
	// MASALAH #4 — horn tied with wire: wobbles, wire snaps, ghost falls; rain, bare joint sparks
	wobble: [45.4, 47.3],
	wireSnap: 47.3,
	hornFall: [47.3, 48.4],
	rainIn: [47.7, 48.3],
	short: [49.5, 50.6],
	// SOLUSI #4 — galvanised bracket, through-bolts, conduit, closed box, green
	bracket: [51.1, 51.8],
	bolts: [52.5, 53.3],
	conduit: [53.7, 55.0],
	box: [55.4, 55.9],
	lid: [56.2, 56.6],
	green4: [56.6, 57.9],
	// MASALAH #5 — storm, strike on the crescent, current down the speaker cable, amp burns, dome cracks
	bolt1: 60.7,
	current1: [60.75, 61.4],
	smoke: [61.4, 64.5],
	domeCrack: [62.9, 63.4],
	// SOLUSI #5 — rod rises, down conductor to its own ground rod, second strike goes to ground (green)
	rod: [64.9, 65.6],
	down: [66.3, 67.6],
	ground: [67.6, 68.3],
	apart: [68.6, 69.6],
	bolt2: 69.7,
	current2: [69.75, 70.6],
	// rangkuman ticks
	ticks: [71.6, 72.2, 72.8, 73.4, 74.0],
} as const;

/** Wind strength 0..1. */
export const windK = (t: number) => {
	const s = secAt(t);
	if (s === 'hook') return 0.6 + 0.4 * ramp(t, 0, 1.2);
	if (s === 'm1') return 0.8;
	if (s === 's1') return 0.8 * (1 - ramp(t, EV.rewind[0], EV.rewind[1]));
	if (s === 'm2') return win(t, EV.gust[0], EV.gust[0] + 0.6, EV.gust[1] - 0.6, EV.gust[1]);
	if (s === 'm4') return 0.85;
	if (s === 's4') return 0.4;
	if (s === 'm5') return 0.7;
	if (s === 's5') return 0.5;
	return 0.15;
};

/** Overcast / storm overlay 0..1 (TOA + lightning sections). */
export const gloomK = (t: number) => {
	const s = secAt(t);
	if (s === 'm4') return 0.35 + 0.35 * ramp(t, SEC.m4[0], EV.rainIn[1]);
	if (s === 's4') return 0.55;
	if (s === 'm5') return 0.55 + 0.45 * ramp(t, SEC.m5[0], SEC.m5[0] + 1.2);
	if (s === 's5') return 1;
	if (s === 'recap') return 1 - ramp(t, SEC.recap[0], SEC.recap[0] + 0.8);
	return 0;
};

/** Rain strength 0..1. */
export const rainK = (t: number) => {
	const s = secAt(t);
	if (s === 'm4') return ramp(t, EV.rainIn[0], EV.rainIn[1]);
	if (s === 's4') return 0.55;
	if (s === 'm5') return 1;
	if (s === 's5') return 0.8;
	if (s === 'recap') return 0.8 * (1 - ramp(t, SEC.recap[0], SEC.recap[0] + 0.8));
	return 0;
};

/** Floor of the footing pit while it is being dug in S1 (0 before the first spade, FOOT.lk-ish at the end). */
export const digAt = (t: number) => {
	let dig = 0;
	EV.digSteps.forEach((s, i) => {
		const k = ramp(t, s, s + 0.45);
		dig = Math.min(dig, EV.digLevels[i] * k + (i ? EV.digLevels[i - 1] * (1 - k) : 0));
	});
	return dig;
};
