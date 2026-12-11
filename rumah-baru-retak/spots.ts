/**
 * Where things stand on the plot (metres). The house is kit HOUSE at the origin (5 × 6.1 m, section
 * plane z = 0, ridge along z, side road on the right). "Setahun lalu" the same plot is a building site:
 * sloof, columns in bekisting, hebel walls going up. Shared by the camera, the scene and the cast.
 */
import {type V3} from './kit/lib/geometry';
import {HOUSE} from './kit/layout';

export const FL = HOUSE.slab + HOUSE.keramik;
export const WT = HOUSE.wallTop;

/** The hero column: front-right corner, 20 × 20 cm, its front face on the section plane (z = 0). */
export const K = {cx: HOUSE.x1 - 0.1, cz: -0.1, half: 0.1, y0: 0, top: WT};
/** Main bars sit 6 cm off the column axis (2.5 cm cover + sengkang + bar). */
export const BAR = {off: 0.06, r: 0.0075, hoopR: 0.0035, hoop: 0.135};
/** Splice height (middle of the lap) and the two laps. */
export const SPLICE = {y: 1.25, short: 0.1, long: 0.4};
/** Bekisting boards: 2 cm thick, around the column. */
export const FORM_T = 0.02;
/** Shift of the cage towards +x in M2 (bars touch the right board). */
export const SHIFT = K.half - BAR.off - BAR.r - 0.0005;

/** The other columns (corners + door jamb): built alongside, never in close-up. */
export const COLS: [number, number][] = [
	[HOUSE.x0 + 0.1, -0.1],
	[HOUSE.x0 + 0.1, HOUSE.z0 + 0.1],
	[HOUSE.x1 - 0.1, HOUSE.z0 + 0.1],
	[HOUSE.x1 - 0.1, -2.5],
];

/** Hebel wall beside the hero column (M5/S5): along -z from the column's back face to the door. */
export const HEBEL = {x: K.cx, t: 0.1, z0: K.cz - K.half, z1: -1.4, course: 0.2, block: 0.6, courses: 14};
/** Stek every 3 courses (±60 cm), reaching 40 cm into the wall. */
export const STEK_Y = [0.6, 1.2, 1.8, 2.4];
export const STEK_LEN = 0.4;

/** Floor fill (M6/S6): inside the sloof, 45 cm deep, two layers of ±20 cm, lantai kerja on top. */
export const FILL = {x0: HOUSE.x0 + 0.2, x1: HOUSE.x1 - 0.2, z0: HOUSE.z0 + 0.2, bottom: -0.45, mid: -0.25, top: -0.05, lk: 0.0};
/** Where the stamper works (front middle of the floor, just behind the cut). */
export const STAMPER: V3 = [0.55, 0, -0.75];

/** Body heights in metres (crown of the head). */
export const HEIGHT_M = {rina: 1.58, jefri: 1.7, joko: 1.66} as const;
export type Who = keyof typeof HEIGHT_M;

/** Spots (feet) per section. Everyone stays behind the section plane (z < 0). */
export const SPOT = {
	rinaHome: [0.55, FL, -2.7] as V3,
	rinaSite: [1.6, 0, -2.4] as V3,
	jefriCol: [1.6, 0, -2.4] as V3,
	jokoCol: [1.65, 0, -2.45] as V3,
	jefriWall: [3.3, 0, -2.2] as V3,
	jokoWall: [3.3, 0, -2.25] as V3,
	jefriFloor: [-1.0, 0.17, -2.4] as V3,
};

/** Site props in the right side yard (between the house and the road drain). */
export const YARD = {
	sand: [3.95, 0, -7.0] as V3,
	bags: [4.05, 0, -3.95] as V3,
	gerobak: [3.95, 0, -6.2] as V3,
	molen: [-3.55, 0, -4.7] as V3,
	rebar: [-0.4, 0, -8.7] as V3,
	ember: [3.05, 0, -1.05] as V3,
};
