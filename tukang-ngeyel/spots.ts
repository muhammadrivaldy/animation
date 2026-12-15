/**
 * Where things are (metres). The house is the bank main-house at the origin (5 × 6.1 m, section plane z = 0),
 * its door on the right wall (x = 2.5) facing the road. Like septic-tank, the road is shifted DX = +3 m so the
 * front yard (x 2.5 … 7.6) has room for the argument, the crowd and the police car.
 *
 * Final act: the bank rumah-2-lantai replaces the main house on the same lot, its facade facing the camera
 * (+z) at z = R2.z, carport + kanopi in front of it reaching the section edge.
 */
import {type V3} from './kit/lib/geometry';
import {HOUSE, ROAD as KIT_ROAD} from './kit/layout';
import {BF} from './kit/bank/main-house';

export const {x0: X0, x1: X1} = HOUSE;
export const FL = HOUSE.slab + HOUSE.keramik;

/** Road shift (everything east of the front yard). */
export const DX = 3.0;
const sh = (r: readonly [number, number]) => [r[0] + DX, r[1] + DX] as const;
export const ROAD = {drainL: sh(KIT_ROAD.drainL), kerbL: sh(KIT_ROAD.kerbL), x0: KIT_ROAD.x0 + DX, x1: KIT_ROAD.x1 + DX, kerbR: sh(KIT_ROAD.kerbR), drainR: sh(KIT_ROAD.drainR)};
/** Our left boundary wall (inner face). */
export const LOT_L = -6.4;
/** Back boundary wall: behind the main house, then pushed back for the two-storey house. */
export const LOT_BACK = -10.25;
export const LOT_BACK_FINAL = -17.9;

/** The terbalik roof (house space = world space, the house never moves). */
export const ROOF = BF;
/** Is a point under the terbalik roof (rain stops there)? */
export const underRoof = (x: number, z: number, y: number) => Math.abs(x) < BF.eave + 0.1 && z > BF.back - 0.1 && y < BF.tileTop(x) + 0.05;

/** Two-storey house (rumah-2-lantai, local front face z = 0): its group position. Footprint x −3.6 … 3.6 (+0.2). */
export const R2: V3 = [0.2, 0, -5.8];

// ---------------------------------------------------------------------------
// Police car: parked on the near lane, nose to +z
// ---------------------------------------------------------------------------

export const CAR = {x: 9.75, park: -2.6, from: -42};

// ---------------------------------------------------------------------------
// Cast spots (feet)
// ---------------------------------------------------------------------------

export const HEIGHT_M = {rina: 1.58, jefri: 1.7, joko: 1.68, bambang: 1.74} as const;
export type Who = keyof typeof HEIGHT_M;

export const SPOT = {
	/** hook: in the living room, by the meja samping */
	rinaIn: [1.05, FL, -1.25] as V3,
	/** the door step */
	door: [2.75, 0, -1.9] as V3,
	/** the argument on the path */
	rina: [3.95, 0, -1.7] as V3,
	jefri: [5.35, 0, -2.25] as V3,
	/** after the police arrive */
	bambang: [6.55, 0, -1.35] as V3,
	joko: [7.3, 0, -3.2] as V3,
	jokoFrom: [8.45, 0, -14.5] as V3,
	/** police car's rear door (near side) */
	carDoor: [CAR.x - 1.05, 0, CAR.park - 0.55] as V3,
	/** fix + lamaran in front of the two-storey house */
	rinaR2: [2.55, 0, -2.35] as V3,
	jokoR2: [1.25, 0, -2.55] as V3,
};
