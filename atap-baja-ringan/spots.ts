/**
 * Where things stand in the world (metres; Pak Darmo's house = kit HOUSE at the origin, section plane z = 0,
 * the musholla at the end of the street, see Kampung.tsx). Shared by the camera, the scene and the cast.
 */
import {type V3} from './kit/lib/geometry';
import {HOUSE} from './kit/layout';
import {ROOF_TOP} from './kit/bank/main-house';
import {SERAMBI_Z} from './Kampung';
import {type Speaker} from './story';

export const FL = HOUSE.slab + HOUSE.keramik;
export const WT = HOUSE.wallTop;

/** Body heights in metres (crown of the head). */
export const HEIGHT_M: Record<Exclude<Speaker, 'narr'>, number> = {darmo: 1.62, jefri: 1.7, joko: 1.66};

/** Ladder against the right wall (genteng / tutup): foot in the side yard, top at the eave. */
export const LADDER = {foot: [4.1, 0, -3.0] as V3, h: 3.4, lean: 0.28};
/** A point on the ladder at height y (for whoever stands on it). */
export const onLadder = (y: number): V3 => [LADDER.foot[0] - y * Math.tan(LADDER.lean), y, LADDER.foot[2]];

/** Genteng stack in the side yard, broken tiles a bit behind it. */
export const STACK: V3 = [3.55, 0, -4.55];
export const BROKEN: V3 = [3.7, 0, -6.4];

/** Speaker spots per dialogue (feet). */
export const SPOT = {
	masjid: {darmo: [-0.75, 0, SERAMBI_Z + 0.95] as V3, joko: [0.75, 0, SERAMBI_Z + 0.95] as V3},
	kosong: {jefri: [0.3, FL, -4.75] as V3, joko: [-1.75, FL, -4.4] as V3}, // either end of the sofa
	genteng: {jefri: [1.35, ROOF_TOP(1.35) - 0.02, -2.0] as V3, joko: onLadder(1.75)},
	bongkar: {joko: [-0.55, FL, -1.1] as V3, darmo: [0.95, FL, -1.35] as V3},
	rangka: {jefri: [HOUSE.x1 - 0.08, WT + 0.0, -0.6] as V3, joko: [HOUSE.x0 + 0.08, WT + 0.0, -0.6] as V3},
	beres: {darmo: [-0.65, FL, -1.4] as V3, joko: [0.7, FL, -1.4] as V3},
};

/** The truss is screwed together flat on the street (it does not fit in the side yard). */
export const RAKIT: V3 = [7.4, 0, -3.5];

/** The kayu kopong piece Pak Joko shows (bongkar close-up): held at chest height beside him. */
export const KOPONG: V3 = [0.05, FL + 1.05, -0.95];
