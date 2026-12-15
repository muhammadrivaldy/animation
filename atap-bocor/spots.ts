/**
 * Where things are (metres). The house is kit HOUSE at the origin (5 × 6.1 m, section plane z = 0, ridge
 * along z, side road on the right). The roof geometry repeats main-house v2's numbers so our own genteng
 * layer (individual hero tiles, nok, talang) sits exactly where the bank house puts its courses.
 * Shared by the camera, the scene and the cast.
 */
import {type V3} from './kit/lib/geometry';
import {HOUSE, ROOF} from './kit/layout';

export const {x0: X0, x1: X1, z0: Z0} = HOUSE;
export const FL = HOUSE.slab + HOUSE.keramik;
export const WT = HOUSE.wallTop;
export const TAN = Math.tan(ROOF.pitch);
/** main-house v2 roof numbers. */
export const TIE = WT + 0.12;
export const G_H = 0.12;
export const U_H = 0.07;
export const R_H = 0.03;
export const TILE = 0.06;
export const EAVE = X1 + ROOF.over;
export const ZB = Z0 - 0.45;
/** Underside of the genteng above the roof line (gording + usuk + reng). */
export const UNDER = G_H + U_H + R_H;
/** Top of the kuda-kuda line, extended past the walls. */
export const yl = (x: number) => TIE + (X1 - Math.abs(x)) * TAN;
/** Top of the genteng at |x|. */
export const tileTop = (x: number) => yl(x) + UNDER + TILE;
/** Top of the usuk (where leaking water runs). */
export const usukTop = (x: number) => yl(x) + G_H + U_H;
/** A point on the roof skin (right slope for x > 0), lifted by `lift` along the vertical. */
export const onRoof = (x: number, z: number, lift = 0): V3 => [x, tileTop(x) + lift, z];

/** Genteng courses per side, [ua, ub] in |x|, index 0 = the eave course (same as main-house). */
export const TILE_ROWS: [number, number][] = (() => {
	const out: [number, number][] = [];
	let ub = EAVE + 0.05;
	while (ub > 0.001) {
		const ua = Math.max(0, ub - 0.3);
		out.push([ua, ub]);
		ub = ua;
	}
	return out;
})();
export const rowAt = (x: number) => TILE_ROWS.findIndex(([a, b]) => Math.abs(x) >= a && Math.abs(x) < b);
/** One genteng is 25 cm wide along z; tile j spans z ∈ [-(j+1)·TW, -j·TW]. */
export const TW = 0.25;
export const GZ0 = ZB - 0.05;
export const tileZ = (j: number): [number, number] => [-(j + 1) * TW, -j * TW];
/** Usuk along z (main-house): -0.06, -0.56, … */
export const USUK_Z = [-0.06, -0.56, -1.06, -1.56, -2.06, -2.56];

// ---------------------------------------------------------------------------
// The six leak sources
// ---------------------------------------------------------------------------

/** M1/S1: the real source (cracked tile up the slope) vs. the drip right above the bucket. */
export const SRC = {row: rowAt(0.9), j: 2, x: 0.9, z: -0.56};
export const DRIP = {x: 2.0, z: -0.56};
export const PATCH = {row: rowAt(2.0), j: 2};
export const BUCKET: V3 = [DRIP.x, FL, DRIP.z];
/** M2/S2: a cracked tile and a slipped one a little further back. */
export const M2 = {row: rowAt(1.8), crack: 6, slip: 5, x: 1.8};
/** M4/S4: the nok mortar cracks near the front. */
export const NOK = {z0: -0.25, z1: -2.2};
/** M6/S6: the talang along the right eave (U profile, cut at z = 0), downpipe at the back. */
export const TALANG = {x0: EAVE + 0.01, x1: EAVE + 0.27, y0: yl(EAVE) + UNDER - 0.24, y1: yl(EAVE) + UNDER - 0.02, z0: GZ0, z1: 0, pipeZ: ZB + 0.12};

// ---------------------------------------------------------------------------
// Teras samping (lean-to on the right wall, cut by the section plane): M3/S3 pitch, M5/S5 flashing
// ---------------------------------------------------------------------------

/** Rafter top meets the wall at (xw, top); it runs out to xw + depth (+ overhang); z from zb to the cut. */
export const TB = {xw: X1, zf: 0, zb: -1.3, depth: 1.4, over: 0.15, top: 2.65, flat: (12 * Math.PI) / 180, good: (30 * Math.PI) / 180};
/** y of the lean-to rafter top at x for pitch a (rad). */
export const tbY = (x: number, a: number) => TB.top - (x - TB.xw) * Math.tan(a);

// ---------------------------------------------------------------------------
// Cast
// ---------------------------------------------------------------------------

/** Body heights in metres (crown of the head). */
export const HEIGHT_M = {rina: 1.58, jefri: 1.7, joko: 1.66} as const;
export type Who = keyof typeof HEIGHT_M;

/** Spots (feet). People on the roof stand on the tile tops. */
export const SPOT = {
	rinaHome: [0.75, FL, -1.5] as V3,
	jefriPatch: onRoof(2.25, -1.45),
	jokoSrc: onRoof(0.55, -1.35),
	jefriM2: onRoof(1.25, -2.75),
	jokoM2: onRoof(1.2, -2.6),
	jefriNok: onRoof(0.7, -2.7),
	jokoNok: onRoof(0.65, -2.6),
	jefriTb: [1.25, 0, -7.0] as V3,
	jokoTb: [1.25, 0, -6.9] as V3,
	jokoTalang: [3.75, 1.25, -1.6] as V3,
	jefriTalang: [3.85, 0, -2.2] as V3,
};
