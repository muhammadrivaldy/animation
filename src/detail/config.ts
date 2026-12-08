/** Shared dimensions & camera for the cakar ayam detail scene (1 unit = 1 m). */
import type {V3} from './geometry';

export const L = {
	grass: -0.03,
	humus: -0.28,
	clay: -1.3,
	hard: -9,
	pitBottom: -1.4,
	sandTop: -1.3,
	lkTop: -1.25,
	footTop: -1.0,
	pedTop: -0.1,
	stekTop: 0.78,
};
export const PIT = {top: 1.15, bottom: 0.8}; // half-sizes at y = 0 and y = pitBottom
export const pitHalfAt = (y: number) => PIT.bottom + ((y - L.pitBottom) * (PIT.top - PIT.bottom)) / (0 - L.pitBottom);
export const BLOCK = {x: 7, zBack: -18};

export const MAIN_PIT: [number, number] = [0, 0];
export const BACK_PITS: [number, number][] = [
	[-3, -3],
	[0, -3],
	[3, -3],
];

export const CAMERA = {
	position: [4.35, 4.75, 7.35] as V3,
	target: [0.05, -0.78, -0.75] as V3,
	fov: 31,
};

