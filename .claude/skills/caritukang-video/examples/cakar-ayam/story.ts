/** Full video timeline (seconds). Script v2: hook → MASALAH/SOLUSI ×4 → rangkuman → ajakan → kamera balik ke awal. */
import {Easing, interpolate} from 'remotion';

export const FPS = 60;
export const SEC = {
	hook: [0, 9.8],
	s1: [9.8, 15.6],
	m2: [15.6, 19.6],
	s2: [19.6, 25.6],
	m3: [25.6, 30.4],
	s3: [30.4, 36.4],
	m4: [36.4, 41.0],
	s4: [41.0, 48.0],
	recap: [48.0, 52.0],
	cta: [52.0, 58.5],
	back: [58.5, 60.5],
} as const;
export const TOTAL = SEC.back[1];
export const DURATION = Math.round(TOTAL * FPS);

export type SecId = keyof typeof SEC;
export const secAt = (t: number): SecId => {
	for (const k of Object.keys(SEC) as SecId[]) if (t >= SEC[k][0] && t < SEC[k][1]) return k;
	return 'back';
};

const C = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** 0→1 between a and b (eased). */
export const ramp = (t: number, a: number, b: number, ease: (x: number) => number = Easing.inOut(Easing.cubic)) => interpolate(t, [a, b], [0, 1], {...C, easing: ease});
/** Pop with overshoot (scale-in). */
export const pop = (t: number, a: number, d = 0.35) => interpolate(t, [a, a + d], [0, 1], {...C, easing: Easing.out(Easing.back(2.4))});

/** Site events (close-up cakar ayam). */
export const EV = {
	// MASALAH #2 — shallow footing sinks
	shallowSink: [16.3, 19.3],
	// SOLUSI #2 — dig in steps down to hard soil
	digSteps: [20.0, 20.9, 21.8, 22.7],
	digLevels: [-0.35, -0.7, -1.05, -1.45],
	tape: [23.2, 23.8],
	// MASALAH #3 — mat on wet soil → rust → swell → concrete cracks
	matIn: [25.7, 26.1],
	wet: [26.0, 26.6],
	rust: [26.8, 28.6],
	swell: [28.0, 29.0],
	crack: [28.8, 30.2],
	// SOLUSI #2 also sets out the bouwplank + benang as (stays up in the background)
	board: [19.7, 20.2],
	strings: [19.9, 20.5],
	// SOLUSI #3 — pasir, lantai kerja, decking, full cage lands (NOT poured yet)
	matOut: [30.4, 30.9],
	sand: [31.1, 31.7],
	lk: [32.0, 32.7],
	decking: [33.0, 33.6],
	matDrop: [33.9, 34.5],
	gap: [34.8, 36.2],
	// MASALAH #4 — stek tilted in the cage; "kalau langsung dicor" ghost pour → column leans
	tilt: [36.8, 37.5],
	ghost: [38.4, 39.2],
	// SOLUSI #4 — check (benang as + unting-unting), straighten, lock with skur, THEN pour
	stringsHi: [41.2, 42.2],
	plumb: [42.6, 43.4],
	snap: [43.5, 44.0],
	skur: [44.2, 44.8],
	hoops: [44.9, 45.3],
	plate: [45.5, 46.4],
	ped: [46.5, 47.4],
	// checklist ticks
	ticks: [14.6, 24.6, 36.2, 47.5],
};
