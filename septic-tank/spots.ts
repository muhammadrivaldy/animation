/**
 * Where things are (metres). The house is kit HOUSE at the origin (5 × 6.1 m, section plane z = 0).
 *
 * The lot is wider than the kit lot so the "±10 m" reads in the section itself:
 *   · the road (and everything across it) is shifted DX = +3 m, so the front yard runs x 2.5 … 7.6;
 *   · our left boundary wall moves from x −4.75 to LOT_L = −6.4 (the left neighbours move 2 m left).
 *
 * Under the section (z = 0) from left to right:
 *   bidang resapan (S2+) · septic tank in the left yard (S1+, 1.5 m from the house) · house (bathroom in the
 *   front-left corner) · M1's septic tank in the front yard (later the sumur resapan air hujan) · the well.
 * Shared by the camera, the scene, the soil, the cast and the labels.
 */
import {type V3} from './kit/lib/geometry';
import {HOUSE, ROAD as KIT_ROAD} from './kit/layout';

export const {x0: X0, x1: X1, wallT: T} = HOUSE;
export const FL = HOUSE.slab + HOUSE.keramik;
export const WT = HOUSE.wallTop;

/** Road shift (everything east of the front yard). */
export const DX = 3.0;
const sh = (r: readonly [number, number]) => [r[0] + DX, r[1] + DX] as const;
export const ROAD = {drainL: sh(KIT_ROAD.drainL), kerbL: sh(KIT_ROAD.kerbL), x0: KIT_ROAD.x0 + DX, x1: KIT_ROAD.x1 + DX, kerbR: sh(KIT_ROAD.kerbR), drainR: sh(KIT_ROAD.drainR)};
/** Our left boundary wall (inner face). */
export const LOT_L = -6.4;

// ---------------------------------------------------------------------------
// Underground (all cut by the z = 0 section)
// ---------------------------------------------------------------------------

/** Groundwater: the saturated zone starts here (wavy top drawn on the section). */
export const GW_TOP = -2.5;
export const GW_BOT = -4.8;

/** The dug well (sumur gali): concrete rings, centre x, outer radius, bottom; the lip stands above ground. */
export const WELL = {x: 6.2, r: 0.5, wall: 0.07, bottom: -3.7, lip: 0.7, water: -2.6};
/** The septic tank box (outer). `front` = M1 (too close to the well), `side` = S1 on (left yard). */
export const TANK_FRONT = {x0: 3.4, x1: 4.8, top: 0.05, bottom: -1.5, zBack: -0.9};
export const TANK_SIDE = {x0: -5.4, x1: -4.0, top: 0.05, bottom: -1.5, zBack: -0.9};
export type TankBox = typeof TANK_SIDE;
/** Bidang resapan (S2): a gravel trench left of the side tank. */
export const BED = {x0: -6.3, x1: -5.55, bottom: -1.3, zBack: -0.9};

/** Pipe depth under the slab (centre line) and the pipes' radius. */
export const PIPE_Y = -0.32;
export const PIPE_R = 0.05;

// ---------------------------------------------------------------------------
// Bathroom: front-left corner of the house
// ---------------------------------------------------------------------------

export const BATH = {x0: X0 + T, x1: -0.95, z0: -2.1, z1: 0};
/** Kloset duduk against the left wall, facing +x. */
export const KLOSET: V3 = [X0 + T + 0.32, FL, -1.0];
/** Where the kloset's drain drops through the slab. */
export const DROP_X = KLOSET[0];

// ---------------------------------------------------------------------------
// Above ground: pompa + keran by the well, vent pipe
// ---------------------------------------------------------------------------

export const PUMP: V3 = [5.25, 0, -0.55];
/** The keran (garden tap) the glass is filled from, on a short riser beside the pump. */
export const KERAN: V3 = [5.0, 0.42, -0.15];
export const GLASS: V3 = [5.0, 0.1, -0.15];
/** Eave line of the left roof edge (outer x) and its height. */
export const EAVE_X = X0 - 0.6;
/** Vent pipe route (S3): up from the tank lid, across to the house wall, up the wall, out past the eave, above the roof. */
export const VENT: V3[] = [
	[-4.25, 0.05, -0.45],
	[-4.25, 0.35, -0.45],
	[X0 - 0.12, 0.35, -0.45],
	[X0 - 0.12, 2.35, -0.45],
	[EAVE_X - 0.18, 2.35, -0.45],
	[EAVE_X - 0.18, 4.75, -0.45],
];
// ---------------------------------------------------------------------------
// Cast
// ---------------------------------------------------------------------------

export const HEIGHT_M = {darmo: 1.64, jefri: 1.7, joko: 1.68} as const;
export type Who = keyof typeof HEIGHT_M;

/** Spots (feet). */
export const SPOT = {
	darmoHook: [5.55, 0, -1.2] as V3,
	jefriM1: [3.6, 0, -1.4] as V3,
	jokoS1: [-3.3, 0, -1.6] as V3,
	jefriM2: [-3.3, 0, -1.5] as V3,
	jokoS2: [-3.3, 0, -1.6] as V3,
	darmoBath: [-1.35, FL, -1.55] as V3,
	jokoS4: [-3.35, 0, -1.3] as V3,
	darmoRecap: [3.2, 0, -2.0] as V3,
};
