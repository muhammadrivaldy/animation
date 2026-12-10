// from animation-bank: plafon-gypsum v1 — do not edit here; update it in the bank (update_asset)
/**
 * plafon-gypsum — a new gypsum ceiling for the main-house living room (world space, same HOUSE
 * layout, cut at z = 0). Built in the real order, each step with its own 0..1 progress:
 *   rangka  hollow (galvalum 40/40) grid + hanger rods up to the roof frame
 *   panel   gypsum boards (1.2 × 2.4 m) lifted up and fixed one by one, front first
 *   cat     joints compounded and painted: grey seams fade into one clean white ceiling
 */
import React from 'react';
import * as THREE from 'three';
import {Block} from '../lib/primitives';
import {HOUSE} from '../layout';
import {paint} from '../mats';

const {x0, x1, z0, wallT: T, wallTop: WT} = HOUSE;
const IX0 = x0 + T;
const IX1 = x1 - T;
const IZ0 = z0 + T;
const IZ1 = 0;
const Y_BOT = WT - 0.07; // underside of the boards (same as the old plafon)
const BOARD = 0.009;
const GRID_B = Y_BOT + BOARD; // underside of the hollow grid
const HOLLOW = 0.04;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const pres = (a: number, k: number, n: number) => clamp01(a * n - k);
const smooth = (x: number) => x * x * (3 - 2 * x);

/** Main runners along z (every 0.6 m in x) and cross members along x (every 0.6 m in z). */
const RUN_X = (() => {
	const out: number[] = [];
	for (let x = IX0 + 0.05; x < IX1; x += 0.6) out.push(x);
	return out;
})();
const CROSS_Z = (() => {
	const out: number[] = [];
	for (let z = IZ1 - 0.05; z > IZ0; z -= 0.6) out.push(z);
	return out;
})();

/** Boards: 1.2 m across x, 2.4 m along z, front row first. */
const BOARDS: {min: [number, number]; max: [number, number]}[] = (() => {
	const out: {min: [number, number]; max: [number, number]}[] = [];
	for (let z = IZ1; z > IZ0 + 0.01; z -= 2.4)
		for (let x = IX0; x < IX1 - 0.01; x += 1.2) out.push({min: [x, Math.max(IZ0, z - 2.4)], max: [Math.min(IX1, x + 1.2), z]});
	return out;
})();

export type PlafonGypsumProps = {rangka?: number; panel?: number; cat?: number; highlight?: boolean};

export const PlafonGypsum: React.FC<PlafonGypsumProps> = ({rangka = 1, panel = 1, cat = 1, highlight = false}) => {
	const hollow = paint('#B8BEC4');
	const rod = paint('#7E858C');
	const seam = clamp01(cat);
	const board = highlight ? paint('#FFE27A') : paint(seam > 0.999 ? '#F7F5F0' : new THREE.Color('#D9D6CF').lerp(new THREE.Color('#F7F5F0'), seam).getStyle());
	const nGrid = RUN_X.length + CROSS_Z.length;
	return (
		<group>
			{/* hollow grid: runners first, then the cross members, then the hangers */}
			{RUN_X.map((x, i) => {
				const p = pres(rangka, i, nGrid);
				if (p <= 0.002) return null;
				const zEnd = IZ1 - (IZ1 - IZ0) * smooth(p);
				return (
					<group key={`r${x}`}>
						<Block min={[x - HOLLOW / 2, GRID_B, zEnd]} max={[x + HOLLOW / 2, GRID_B + HOLLOW, IZ1]} mat={hollow} />
						{p > 0.999
							? CROSS_Z.filter((_, j) => j % 2 === 0).map((z) => (
									<Block key={z} min={[x - 0.004, GRID_B + HOLLOW, z - 0.004]} max={[x + 0.004, WT + 0.02, z + 0.004]} mat={rod} edges={false} />
								))
							: null}
					</group>
				);
			})}
			{CROSS_Z.map((z, j) => {
				const p = pres(rangka, RUN_X.length + j, nGrid);
				if (p <= 0.002) return null;
				const xEnd = IX0 + (IX1 - IX0) * smooth(p);
				return <Block key={`c${z}`} min={[IX0, GRID_B, z - HOLLOW / 2]} max={[xEnd, GRID_B + HOLLOW * 0.75, z + HOLLOW / 2]} mat={hollow} />;
			})}
			{/* gypsum boards pushed up into place */}
			{BOARDS.map((b, k) => {
				const p = pres(panel, k, BOARDS.length);
				if (p <= 0.002) return null;
				const drop = (1 - smooth(p)) * 1.4;
				return (
					<group key={k} position={[0, -drop, 0]}>
						<Block min={[b.min[0], Y_BOT, b.min[1]]} max={[b.max[0], Y_BOT + BOARD, b.max[1]]} mat={board} sectionMat={board} edges={seam < 0.6} />
					</group>
				);
			})}
			{/* once painted, one clean underside with no seams */}
			{seam >= 0.6 && panel >= 0.999 ? <Block min={[IX0, Y_BOT - 0.0015, IZ0]} max={[IX1, Y_BOT, IZ1]} mat={board} sectionMat={board} /> : null}
		</group>
	);
};
