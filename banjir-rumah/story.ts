/**
 * Story clock (seconds) for "Bukan hujannya yang salah, rumahnya yang nggak siap".
 * Hook → 3 pairs for a house that is about to be built → bridge → 4 pairs for a finished house
 * → rangkuman → ajakan → camera back to the first shot. timing.ts warps real (VO) time onto this.
 */
import {Easing, interpolate} from 'remotion';

export const FPS = 60;
export const SEC = {
	hook: [0, 4.2],
	m1: [4.2, 10.0],
	s1: [10.0, 17.0],
	m2: [17.0, 22.0],
	s2: [22.0, 29.0],
	m3: [29.0, 34.0],
	s3: [34.0, 41.0],
	bridge: [41.0, 44.0],
	m4: [44.0, 50.0],
	s4: [50.0, 57.0],
	m5: [57.0, 61.0],
	s5: [61.0, 67.0],
	m6: [67.0, 72.0],
	s6: [72.0, 79.0],
	m7: [79.0, 84.0],
	s7: [84.0, 89.0],
	recap: [89.0, 94.0],
	cta: [94.0, 103.0],
	back: [103.0, 105.0],
} as const;
export const TOTAL = SEC.back[1];
export const DURATION = Math.round(TOTAL * FPS);

export type SecId = keyof typeof SEC;
const ORDER = Object.keys(SEC) as SecId[];
export const secAt = (t: number): SecId => {
	for (const k of ORDER) if (t >= SEC[k][0] && t < SEC[k][1]) return k;
	return 'back';
};
export const inSec = (t: number, ...ids: SecId[]) => ids.includes(secAt(t));
/** Section boundaries after the hook (hard cuts get a 2-frame blink). */
export const CUTS = ORDER.slice(1).map((k) => SEC[k][0]);

const C = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** 0→1 between a and b (eased). */
export const ramp = (t: number, a: number, b: number, ease: (x: number) => number = Easing.inOut(Easing.cubic)) => interpolate(t, [a, b], [0, 1], {...C, easing: ease});
/** Pop with overshoot (scale-in). */
export const pop = (t: number, a: number, d = 0.35) => interpolate(t, [a, a + d], [0, 1], {...C, easing: Easing.out(Easing.back(2.4))});
/** 0→1→0: in over [a,b], hold, out over [c,d]. */
export const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], C);

/** Events, pinned (roughly) to the spoken words. timing.ts warps them onto the real VO. */
export const EV = {
	// HOOK: "Bukan hujannya" freezes the rain, "nggak siap" lets it go and water bursts in (3 points)
	freeze: [0.45, 2.85],
	burst: 2.85,
	// M1: floor level = road level; road gets re-cast twice; water runs in
	m1Mark: 5.0,
	roadRise: [[6.6, 7.1], [7.3, 7.8]],
	m1Flow: [8.0, 9.8],
	// S1: rewind, waterpass hose from the road stake, house rises to the green peil line
	rewind: [10.0, 10.7],
	hose: [11.2, 12.2],
	hoseLevel: [12.2, 13.0],
	peil: [13.2, 13.8],
	lift: [14.2, 15.4],
	s1Tape: [14.9, 15.5],
	// M2: loose fill with voids, floor sinks + cracks
	dump: [17.2, 18.4],
	m2Sink: [19.8, 20.9],
	// S2: two layers, sprayed, compacted by the stamper, then lantai kerja + cor
	layers: [[22.3, 22.9], [23.3, 23.9]],
	s2Tape: [23.95, 24.5], // after layer 2, on "dua puluh senti"
	spray: [24.9, 25.8],
	stamp: [26.1, 27.6],
	lk: [27.8, 28.3],
	cor: [28.3, 28.9],
	// M3: carport slopes to the house, drain covered, water pools at the teras
	m3Slope: 29.6,
	cover: [31.2, 31.7],
	m3Pool: [32.0, 34.0],
	// S3: slope reversed (bubble level), cover becomes a grate, water runs into the got
	reslope: [35.0, 36.0],
	bubble: [35.3, 37.6],
	grate: [38.6, 39.2],
	s3Drain: [39.2, 41.0],
	// BRIDGE: house is "finished" (old, low floor), yard fully cast, road raised again
	reset: [41.0, 41.35],
	road2: [41.9, 42.8],
	grow: [41.4, 43.4],
	// M4: rain sits on the cast yard, soil stays dry, puddle creeps to the teras
	m4Pool: [44.8, 49.6],
	// S4: sumur resapan dug + rings, biopori, water soaks into the soil
	dig: [50.5, 51.4],
	rings: [51.4, 52.3],
	biopori: [53.0, 54.0],
	s4Tape: [53.9, 54.6],
	soak: [55.2, 57.0],
	// M5: puddle reaches the door, seeps under it
	m5Rise: [57.1, 59.0],
	seep: [59.2, 61.0],
	// S5: threshold grows, flood board drops into its rails, lifted out + back in
	ambang: [61.6, 62.3],
	board: [63.5, 64.3],
	boardOut: [64.9, 65.5],
	boardIn: [65.8, 66.4],
	// M6: drain fills, water runs back up the pipe and out of the floor drain
	gotRise: [67.0, 68.0],
	back: [68.2, 69.9],
	spurt: [70.0, 72.0],
	// S6: check valve pops in, its flap shuts the push-back, floor drain lid, floor untouched
	valve: [72.4, 72.8],
	push: [73.4, 74.9],
	lid: [75.8, 76.3],
	floorOk: [77.4, 79.0],
	// M7: indoor water rises to the low socket, sparks, lamp flickers
	m7Rise: [79.2, 81.6],
	spark: [82.0, 83.7],
	// S7: water gone, socket up to ±1 m (tape), its own fuse line lights green
	s7Drain: [84.0, 84.5],
	socketUp: [84.6, 85.6],
	s7Tape: [85.4, 86.2],
	cable: [87.0, 88.0],
} as const;

/** Rain strength 0..1 (problems pour, fixes ease off). */
export const rainK = (t: number) => {
	const s = secAt(t);
	switch (s) {
		case 'hook':
		case 'm1':
			return 1;
		case 's1':
			return 1 - ramp(t, EV.rewind[0], EV.rewind[1]);
		case 'm2':
		case 's2':
			return 0;
		case 'm3':
			return 1;
		case 's3':
			return 1 - 0.5 * ramp(t, EV.s3Drain[0], EV.s3Drain[1]);
		case 'bridge':
			return 0.3;
		case 'm4':
		case 'm5':
		case 'm6':
			return 1;
		case 's4':
			return 1 - 0.55 * ramp(t, EV.soak[0], EV.soak[1]);
		case 's5':
			return 1 - 0.45 * ramp(t, EV.boardIn[0], EV.boardIn[1]);
		case 's6':
			return 1 - 0.5 * ramp(t, EV.floorOk[0], EV.floorOk[1]);
		case 'm7':
			return 0.85;
		case 's7':
			return 0.5;
		case 'recap':
		case 'cta':
			return 0.35;
		case 'back':
			return 0.35 + 0.65 * ramp(t, SEC.back[0], SEC.back[1]);
	}
};

/** Gloomy overlay strength 0..1 (on during problems, fades with each fix). */
export const gloomK = (t: number) => {
	const s = secAt(t);
	if (s === 'hook' || s === 'm1' || s === 'm3' || s === 'm4' || s === 'm5' || s === 'm6' || s === 'm7') return 1;
	if (s === 's1') return 1 - ramp(t, EV.rewind[0], EV.rewind[1]);
	if (s === 's3') return 1 - ramp(t, EV.s3Drain[0], EV.s3Drain[1]);
	if (s === 's4') return 1 - ramp(t, EV.soak[0], EV.soak[1]);
	if (s === 's5') return 1 - ramp(t, EV.boardIn[0], EV.boardIn[1]);
	if (s === 's6') return 1 - ramp(t, EV.floorOk[0], EV.floorOk[1]);
	if (s === 's7') return 1 - ramp(t, EV.cable[0], EV.cable[1]);
	if (s === 'back') return ramp(t, SEC.back[0], SEC.back[1]);
	return 0;
};
