/**
 * Where things are (metres). Two sets in one kampung, both sectioned at z = 0:
 *   · Mas Bima's new house = kit HOUSE at the origin (5 × 6.1 m). Its front door is in the RIGHT wall (x = 2.5),
 *     z −2.4 … −1.4, hinged at the front jamb (z −1.4). The main-house door is clipped away and pintu-rumah sits
 *     in its place (hook, M1–S2, recap).
 *   · The gedung aula (12 × 14 m) left of the kampung, in front of the lapangan: local origin at AULA, exit
 *     double door in its right wall at world x = AULA_X + 6, z −3.9 … −2.1, opening onto a paved yard (M3/S3).
 * Shared by the camera, the scene and the cast.
 */
import {type V3} from './kit/lib/geometry';
import {HOUSE} from './kit/layout';
import {DOOR} from './kit/bank/main-house';
import {EXIT, FL as AULA_FL} from './kit/bank/gedung-aula';

export const {x0: X0, x1: X1, wallT: T} = HOUSE;
export const FL = HOUSE.slab + HOUSE.keramik;
export {DOOR};

// ---------------------------------------------------------------------------
// House door (pintu-rumah placed into the main-house doorway)
// ---------------------------------------------------------------------------

/** pintu-rumah's local frame in the world: origin = doorway centre on the outside wall face at floor level,
 *  local x → world −z (hinge side, local −x, is the front jamb z = −1.4), local +z → world +x (outside). */
export const DOOR_C: V3 = [X1, FL, (DOOR.z0 + DOOR.z1) / 2];
export const DOOR_ROT = Math.PI / 2;
export const DOOR_W = DOOR.z1 - DOOR.z0;
/** door-local → world */
export const doorW = (lx: number, ly: number, lz: number): V3 => [DOOR_C[0] + lz, DOOR_C[1] + ly, DOOR_C[2] - lx];
/** Hinge line (front jamb), outside face; hinge heights as in pintu-rumah (bottom of each hinge + 5 cm). */
export const HINGE_Z = DOOR.z1 - 0.055;
export const HINGE_YS = [0.22, 2.1 / 2 - 0.05 + 0.02, 2.1 - 0.055 - 0.27].map((y) => FL + y + 0.05);
export const HINGE_TOP: V3 = [X1 + 0.0, HINGE_YS[2], HINGE_Z];
export const HINGE_MID: V3 = [X1 + 0.0, HINGE_YS[1], HINGE_Z];
/** Lock edge (back jamb), deadbolt height. */
export const LOCK: V3 = [X1 - 0.03, FL + 0.93, DOOR.z0 + 0.055];

/** Clip box that removes the main-house's own door + kusen (world). */
export const DOOR_CLIP = {x0: X1 - T - 0.09, x1: X1 + 0.09, y0: FL + 0.004, y1: DOOR.y1 + 0.002, z0: DOOR.z0 + 0.003, z1: DOOR.z1 - 0.003};

// ---------------------------------------------------------------------------
// Living room dressing (hook): kardus pindahan + the TV that gets stolen
// ---------------------------------------------------------------------------

export const TV_TABLE = {x0: X0 + T + 0.02, x1: X0 + T + 0.45, z0: -1.75, z1: -0.55, h: 0.48};
export const BOXES: {at: V3; s: V3; rot: number; open?: boolean}[] = [
	{at: [0.55, FL, -0.65], s: [0.5, 0.42, 0.4], rot: 0.08},
	{at: [0.6, FL + 0.42, -0.65], s: [0.42, 0.34, 0.36], rot: -0.12},
	{at: [1.15, FL, -0.55], s: [0.45, 0.38, 0.38], rot: 0.3, open: true},
	{at: [0.0, FL, -0.45], s: [0.6, 0.3, 0.42], rot: -0.2},
	{at: [-1.55, FL, -4.5], s: [0.5, 0.45, 0.45], rot: 0.15},
];

// ---------------------------------------------------------------------------
// Aula
// ---------------------------------------------------------------------------

export const AULA_X = -32;
export const AULA: V3 = [AULA_X, 0, 0];
export {AULA_FL, EXIT};
export const EXIT_X = AULA_X + 6;
export const EXIT_C: V3 = [EXIT_X, AULA_FL, EXIT.zc];
/** Inside the hall (world). */
export const HALL = {x0: AULA_X - 5.8, x1: AULA_X + 5.8, z0: -13.8, z1: 0};
/** Where the fire starts: the decoration behind the left wing of the pelaminan. */
export const FIRE: V3 = [AULA_X - 2.5, AULA_FL + 0.4, -12.0];
/** Yard outside the exit (paved). */
export const YARD = {x0: EXIT_X, x1: EXIT_X + 6.5, z0: -9.5, z1: -0.3};

// ---------------------------------------------------------------------------
// Cast
// ---------------------------------------------------------------------------

export const HEIGHT_M = {bima: 1.7, joko: 1.7, bambang: 1.72, maling: 1.68, tamu: 1.62} as const;
export type Who = keyof typeof HEIGHT_M;

export const SPOT = {
	/** hook: Bima inside by the door, locking it */
	bimaLock: [X1 - T - 0.55, FL, -2.85] as V3,
	/** hook morning: Bima at the doorway outside, Pak Bambang on the path */
	bimaPagi: [X1 + 0.7, 0.02, -2.3] as V3,
	bambangPagi: [X1 + 0.7, 0.02, -0.1] as V3,
	/** M1 night replay: the thief at the hinge side, outside */
	maling: [X1 + 0.7, 0.02, -0.6] as V3,
	/** S1: Pak Joko outside by the door, Bima inside */
	jokoS1: [X1 + 1.25, 0.02, -1.6] as V3,
	bimaS1: [X1 - 0.6, FL, -3.25] as V3,
	/** recap: Bima on the path, waving */
	bimaRecap: [X1 + 0.5, 0.02, -0.3] as V3,
};
