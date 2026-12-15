/**
 * Where things are (metres). The house is kit HOUSE at the origin (5 × 6.1 m, section plane z = 0).
 *   · Left inner wall (x = XL): the meja with the stopkontak and the stacked adapters (hook, M1/S1).
 *   · Right inner wall, front pier (x = XR, z −1.4 … 0): AC split up high, panel MCB, a socket, the pompa
 *     on the floor (M2/S2, M5/S5).
 *   · Attic above the plafon (y ≈ 2.96), between the front truss (z −0.32) and the next (z −2.2): the bare
 *     cable and the rat (M3/S3), the twisted joint (M4/S4).
 * Shared by the camera, the scene and the cast.
 */
import {type V3} from './kit/lib/geometry';
import {HOUSE} from './kit/layout';

export const {x0: X0, x1: X1, z0: Z0, wallT: T} = HOUSE;
export const FL = HOUSE.slab + HOUSE.keramik;
export const WT = HOUSE.wallTop;
/** Inner faces of the left and right walls. */
export const XL = X0 + T;
export const XR = X1 - T;
/** Top of the gypsum plafon (the cables lie on it). */
export const PLAFON_TOP = WT - 0.04;

// ---------------------------------------------------------------------------
// Left wall: meja + stopkontak (hook, M1, S1)
// ---------------------------------------------------------------------------

export const MEJA = {x0: XL + 0.02, x1: XL + 0.55, z0: -1.75, z1: -0.8, h: 0.74};
export const TOP = FL + MEJA.h;
/** The wall socket and, in S1, the two new ones beside it. */
export const SOCK: V3 = [XL, TOP + 0.32, -1.25];
export const SOCKS_S1: V3[] = [
	[XL, TOP + 0.32, -1.6],
	[XL, TOP + 0.32, -1.25],
	[XL, TOP + 0.32, -0.9],
];
/** Appliances: rice cooker and setrika on the meja, dispenser on the floor in front of it. */
export const RICE: V3 = [XL + 0.3, TOP, -1.55];
export const IRON: V3 = [XL + 0.3, TOP, -1.0];
export const DISP: V3 = [XL + 0.22, FL, -0.45];
/** Where the socket's feed cable runs in the attic (the melted bit in the hook). */
export const ATTIC_FEED: V3[] = [
	[XL + 0.05, PLAFON_TOP + 0.02, -1.25],
	[-1.6, PLAFON_TOP + 0.02, -1.25],
	[-1.1, PLAFON_TOP + 0.02, -1.15],
	[-0.4, PLAFON_TOP + 0.02, -1.2],
];

// ---------------------------------------------------------------------------
// Right wall, front pier: AC, pompa, socket, panel MCB (M2, S2, M5, S5)
// ---------------------------------------------------------------------------

export const AC_IN = {z0: -1.25, z1: -0.4, y0: 2.3, y1: 2.6, d: 0.22};
export const PUMP: V3 = [XR - 0.22, FL, -0.4];
export const SOCK_R: V3 = [XR, FL + 0.35, -1.0];
export const PANEL = {z0: -1.2, z1: -0.82, y0: 1.35, y1: 1.8, d: 0.1};
export const PANEL_C: V3 = [XR - PANEL.d, (PANEL.y0 + PANEL.y1) / 2, (PANEL.z0 + PANEL.z1) / 2];

// ---------------------------------------------------------------------------
// Attic (M3/S3 cable + rat, M4/S4 joint)
// ---------------------------------------------------------------------------

const CY = PLAFON_TOP + 0.02;
/** The bare cable on the gypsum, running from the left wall towards the lamp. */
export const CABLE3: V3[] = [
	[-2.2, CY, -0.95],
	[-1.7, CY, -1.0],
	[-1.2, CY, -0.92],
	[-0.7, CY, -1.02],
	[-0.2, CY, -0.96],
];
/** Where the rat bites. */
export const BITE: V3 = [-1.2, CY, -0.92];
/** The joint (M4/S4), right of the cable run. */
export const JOINT: V3 = [0.75, CY, -1.1];

// ---------------------------------------------------------------------------
// Cast
// ---------------------------------------------------------------------------

export const HEIGHT_M = {rina: 1.58, jefri: 1.7, agus: 1.68} as const;
export type Who = keyof typeof HEIGHT_M;

/** Spots (feet). */
export const SPOT = {
	rinaHook: [-1.75, FL, -1.55] as V3,
	agusS1: [-2.2, FL, -2.45] as V3,
	jefriM2: [1.1, FL, -0.6] as V3,
	agusS2: [1.2, FL, -0.65] as V3,
	rinaRecap: [-0.6, FL, -1.9] as V3,
};
