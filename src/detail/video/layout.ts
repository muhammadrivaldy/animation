/** House & site layout for the detailed video (1 unit = 1 m). Section plane: z = 0. */

export const LV = {
	grass: -0.03,
	humus: -0.28,
	clay: -1.3,
	hard: -9,
	pitBottom: -1.4,
	sandTop: -1.3,
	lkTop: -1.25,
	footTop: -1.0,
	pedTop: -0.05,
	sloofTop: 0.15,
	stekTop: 0.7,
	wallTop: 2.95,
	ringTop: 3.15,
};

export const PIT = {top: 0.98, bottom: 0.7};
export const pitHalfAt = (y: number) => PIT.bottom + ((y - LV.pitBottom) * (PIT.top - PIT.bottom)) / (0 - LV.pitBottom);

export const XS = [-3, 0, 3] as const;
export const ZS = [0, -3, -6] as const;

/** Front-row columns sit 5 cm behind the section plane so the cut runs through their front bars. */
export const colZ = (z: number) => (z === 0 ? -0.05 : z);

export type PitSpot = {x: number; z: number; cz: number; front: boolean; order: number};
export const PITS: PitSpot[] = XS.flatMap((x) => ZS.map((z) => ({x, z, cz: colZ(z), front: z === 0, order: 0})))
	// dig/build order: back row first, front-middle (the close-up) last
	.sort((a, b) => a.z - b.z || Math.abs(b.x) - Math.abs(a.x) || a.x - b.x)
	.map((p, i) => ({...p, order: i}));

export const SITE = {x: 11, zBack: -24};
/** Cleared building pad (no grass). */
export const PAD = {x0: -4.25, x1: 4.25, z0: -7.25, z1: 0};
/** Septic tank hole (front-right, sectioned). */
export const TANK = {x0: 4.4, x1: 5.6, z0: -0.8, y0: -1.45, y1: 0};

export const SLOOF = {w: 0.15};
export const KOLOM = 0.15;
export const WALL_T = 0.1;

export const R13 = 0.011; // D13 drawn ~1.7×
export const R10 = 0.0095;
export const R8 = 0.0075; // Ø8 drawn ~1.9×

export const BOUW = {off: 1.6, yTop: 0.9};
/** Rebar offsets from a column axis (stek, kolom). */
export const BAR_OFF = 0.05;
