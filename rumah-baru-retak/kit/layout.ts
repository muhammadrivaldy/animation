/** Layout of the HOOK / MASALAH #1 scene (metres, section plane at z = 0, ground y = 0). */
import * as THREE from 'three';
import type {V3} from './lib/geometry';

/** Our house: 5 × 6.1 m, slab right on the ground (no foundation). Ridge along z. */
export const HOUSE = {x0: -2.5, x1: 2.5, z0: -6.1, slab: 0.15, wallT: 0.15, wallTop: 3.0, keramik: 0.02};
export const ROOF = {over: 0.6, pitch: Math.PI / 6, tile: 0.05};
export const RIDGE_Y = HOUSE.wallTop + (HOUSE.x1 + 0) * Math.tan(ROOF.pitch);

/** Ground block (sectioned at z = 0). */
export const GROUND = {x: 46, zBack: -46, bottom: -12};
export const L = {grass: -0.05, topsoil: -0.7, clay: -1.35};

/** Side road along z (to the right of our lot), with U-drains and black/white kerbs. */
export const ROAD = {drainL: [4.6, 5.2] as const, kerbL: [5.2, 5.4] as const, x0: 5.4, x1: 9.4, kerbR: [9.4, 9.6] as const, drainR: [9.6, 10.2] as const};
export const ROAD_Y = {asphalt: -0.07, base: -0.34, drainBot: -0.62, water: -0.48};

/** House transform at a given tilt (rad) and uniform settlement (m). Pivot = left slab corner. */
export const houseMatrix = (tilt: number, drop: number) =>
	new THREE.Matrix4()
		.makeTranslation(HOUSE.x0, -drop, 0)
		.multiply(new THREE.Matrix4().makeRotationZ(-tilt))
		.multiply(new THREE.Matrix4().makeTranslation(-HOUSE.x0, 0, 0));

export const applyM = (m: THREE.Matrix4, p: V3): V3 => {
	const v = new THREE.Vector3(...p).applyMatrix4(m);
	return [v.x, v.y, v.z];
};

/** World y of the slab underside at x for a given tilt/drop. */
export const slabBottomAt = (x: number, tilt: number, drop: number) => -drop - (x - HOUSE.x0) * Math.tan(tilt);

/** The cakar ayam we build in close-up: front-right column (under the right wall), centred just behind the cut. */
export const FOOT = {
	cx: HOUSE.x1 - HOUSE.wallT / 2,
	cz: -0.1,
	half: 0.45, // telapak 90 × 90 cm
	ped: 0.1, // pedestal 20 × 20 cm
	pitHalf: 0.65,
	pitBack: -0.85,
	bottom: -1.45,
	sandTop: -1.35,
	lkTop: -1.3,
	plateTop: -1.05,
	pedTop: -0.2,
	shallow: -0.55, // MASALAH #2: telapak only ±50 cm down, still in soft soil
};
/** Construction close-ups (SOLUSI #2…#4): the footing sits wholly behind the cut so the whole
 *  square telapak + rebar cage reads inside the open pit (the pit is open towards the camera). */
export const SITE = {cz: -0.62, pitBack: -1.32};
export const FOOT_XS = [HOUSE.x0 + HOUSE.wallT / 2, FOOT.cx];
