/**
 * Where things are (metres). The house is kit HOUSE at the origin (5 × 6.1 m, section plane z = 0). The
 * "tembok" of this video is the LEFT wall (x −2.5 … −2.35): its cut at z = 0 shows the wall in section
 * (plaster · bata · plaster on the sloof), its inner face holds the lemari and the wastafel, its outer face
 * takes the rain (the neighbour is ~4 m away, room for the camera). The back wall's left panel is the
 * acian/cat wall of M3/S3. Shared by the camera, the scene and the cast.
 */
import {type V3} from './kit/lib/geometry';
import {HOUSE} from './kit/layout';

export const {x0: X0, x1: X1, z0: Z0, wallT: T} = HOUSE;
/** Outer and inner face of the left wall. */
export const XO = X0;
export const XI = X0 + T;
export const FL = HOUSE.slab + HOUSE.keramik;
export const WT = HOUSE.wallTop;
/** Wall bottom (the bank house starts its walls 2 cm under the floor finish). */
export const WB = FL - 0.02;
/** Plaster thickness each side (bata in between). */
export const PL = 0.018;

/** Sloof 15/20 under the walls. */
export const SLOOF = {y0: -0.2, y1: 0};
/** Trasram: kedap-air bata + plaster from the sloof up to ±30 cm above the floor. */
export const TRAS = FL + 0.3;
/** Highest point of the rising damp (M1). */
export const DAMP_TOP = 1.1;

/** Lemari against the inner left wall (hook). */
export const LEMARI = {x0: XI + 0.01, x1: XI + 0.56, z0: -3.4, z1: -2.45, h: 1.85};
/** Wastafel on the inner left wall, with its supply pipe inside the wall (M2/S2). */
export const SINK = {z: -0.72, y: FL + 0.8, out: 0.42, w: 0.5};
export const PIPE_X = X0 + 0.07;
/** The leaking sambungan in the wall (M2). */
export const JOINT: V3 = [PIPE_X, 0.58, SINK.z];
/** Water meter outside the left wall, near the front. */
export const METER: V3 = [X0 - 0.42, 0.42, -0.4];

/** M3/S3: the back wall's left panel (left of the window), inner face. */
export const PANEL = {x0: XI, x1: 0.33, y0: FL + 0.1, y1: WT - 0.08, z: Z0 + T};

/** M4/S4: the crack on the outer face, reaching the cut at y = CRACK_Y. */
export const CRACK_Y = 1.55;

// ---------------------------------------------------------------------------
// Cast
// ---------------------------------------------------------------------------

/** Body heights in metres (crown of the head). */
export const HEIGHT_M = {rina: 1.58, jefri: 1.7, joko: 1.66} as const;
export type Who = keyof typeof HEIGHT_M;

/** Spots (feet). */
export const SPOT = {
	rinaHome: [-1.05, FL, -3.05] as V3,
	rinaSink: [-1.35, FL, -1.85] as V3,
	jokoBase: [-1.55, FL, -1.95] as V3,
	jokoMeter: [-3.35, 0, -1.05] as V3,
	jokoSink: [-1.5, FL, -1.6] as V3,
	jefriPanel: [0.25, FL, -4.95] as V3,
	jokoPanel: [0.25, FL, -4.95] as V3,
	jefriOut: [-2.95, 0, -1.65] as V3,
	jokoOut: [-2.95, 0, -1.6] as V3,
	jokoCoat: [-2.95, 0, -1.9] as V3,
	rinaRecap: [-1.1, FL, -1.9] as V3,
};
