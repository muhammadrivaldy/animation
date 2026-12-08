/** Static site: soil strata with all pits cut (CSG once), ink, grass, props, bouwplank. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {useCurrentFrame} from 'remotion';
import {type V3, boxFromBounds, csgSubtract, mound, squareFrustum, worldUV} from '../geometry';
import {mulberry32} from '../textures';
import {Bar, Block, CementBags, Ember, Gerobak, Ink, Inst, RebarBundle, type Mats} from '../primitives';
import {Outlines} from '@react-three/drei';
import {INK} from '../../components/materials/ToonMaterial';
import {BOUW, LV, PAD, PIT, PITS, SITE, TANK, XS, ZS, colZ, pitHalfAt} from './layout';
import {PH, s} from './timeline';
import {Leave, ramp} from './anim';

export const pitCutter = (x: number, z: number) => {
	const extra = 0.6;
	return squareFrustum([x, z], LV.pitBottom, PIT.bottom, extra, pitHalfAt(extra));
};
export const tankCutter = () => boxFromBounds([TANK.x0, TANK.y0, TANK.z0], [TANK.x1, 1, 1]);

const Z = 0.002; // ink sits just in front of the section face

/** Horizontal intervals of the section face at height y that are solid soil. */
export const solidSpansFor = (y: number): [number, number][] => {
	const holes: [number, number][] = [];
	if (y >= LV.pitBottom) for (const x of XS) holes.push([x - pitHalfAt(y), x + pitHalfAt(y)]);
	if (y >= TANK.y0) holes.push([TANK.x0, TANK.x1]);
	holes.sort((a, b) => a[0] - b[0]);
	const out: [number, number][] = [];
	let cur = -SITE.x;
	for (const [a, b] of holes) {
		if (a > cur) out.push([cur, a]);
		cur = Math.max(cur, b);
	}
	out.push([cur, SITE.x]);
	return out;
};

export const Ground: React.FC<{m: Mats}> = ({m}) => {
	const layers = useMemo(() => {
		const cut = [...PITS.map((p) => pitCutter(p.x, p.z)), tankCutter()];
		const padBox = boxFromBounds([PAD.x0, LV.grass - 0.01, PAD.z0], [PAD.x1, 0.01, 0.5]);
		const slab = (top: number, bottom: number, extra: THREE.BufferGeometry[] = []) =>
			worldUV(csgSubtract(boxFromBounds([-SITE.x, bottom, SITE.zBack], [SITE.x, top, 0]), [...cut, ...extra]), 1);
		return {
			grass: slab(0, LV.grass, [padBox]),
			pad: worldUV(csgSubtract(boxFromBounds([PAD.x0, LV.grass, PAD.z0], [PAD.x1, 0, 0]), cut), 1),
			humus: slab(LV.grass, LV.humus),
			clay: slab(LV.humus, LV.clay),
			hard: slab(LV.clay, LV.hard),
		};
	}, []);

	// Section-face strata (solid soil only) and the tank hole; pit ink is drawn by <Dig> as it opens.
	const ink = useMemo(() => {
		const lines: V3[][] = [];
		for (const y of [0, LV.humus, LV.clay]) for (const [a, b] of solidSpansFor(y)) lines.push([[a, y, Z], [b, y, Z]]);
		return lines;
	}, []);

	return (
		<group>
			<mesh geometry={layers.grass} material={m.grass} receiveShadow />
			<mesh geometry={layers.pad} material={m.humus} receiveShadow />
			<mesh geometry={layers.humus} material={m.humus} receiveShadow />
			<mesh geometry={layers.clay} material={m.clay} receiveShadow />
			<mesh geometry={layers.hard} material={m.hard} receiveShadow />
			<Ink lines={ink} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Spoil heaps: grow while digging, shrink during backfill
// ---------------------------------------------------------------------------

const HEAPS: {at: V3; r: number; h: number; seed: number}[] = [
	{at: [-6.0, 0, -2.2], r: 1.25, h: 0.75, seed: 5},
	{at: [-1.6, 0, -9.2], r: 1.35, h: 0.7, seed: 12},
	{at: [6.3, 0, -4.6], r: 1.1, h: 0.65, seed: 21},
];

export const SpoilHeaps: React.FC<{m: Mats}> = ({m}) => {
	const frame = useCurrentFrame();
	const geos = useMemo(() => HEAPS.map((h) => mound(h.r, h.h, h.seed)), []);
	const grow = ramp(frame, PH.galian.from + s(2.1), PH.galian.from + s(6.2));
	const shrink = 1 - ramp(frame, PH.sloof.from + s(0.4), PH.sloof.from + s(2.8));
	const k = Math.max(0.001, grow * shrink);
	return (
		<>
			{HEAPS.map((h, i) => (
				<mesh key={i} geometry={geos[i]} material={m.spoil} position={h.at} scale={[0.3 + 0.7 * k, k, 0.3 + 0.7 * k]} visible={k > 0.04} castShadow receiveShadow>
					<Outlines thickness={0.02} color={INK} />
				</mesh>
			))}
		</>
	);
};

// ---------------------------------------------------------------------------
// Bouwplank & benang as (removed when the walls start)
// ---------------------------------------------------------------------------

export const Bouwplank: React.FC<{m: Mats}> = ({m}) => {
	const xL = XS[0] - BOUW.off;
	const xR = XS[2] + BOUW.off;
	const zB = ZS[2] - BOUW.off;
	const y = BOUW.yTop;
	const stake = (x: number, z: number) => <Block key={`${x},${z}`} min={[x - 0.025, -0.3, z - 0.025]} max={[x + 0.025, y, z + 0.025]} mat={m.timber} uvScale={3} />;
	const R = 0.006;
	return (
		<Leave at={PH.dinding.from + s(0.2)} dur={s(0.8)}>
			{/* boards */}
			<Block min={[xL - 0.15, y - 0.14, zB - 0.045]} max={[xR + 0.15, y, zB - 0.025]} mat={m.timber} uvScale={3} />
			<Block min={[xL - 0.045, y - 0.14, zB - 0.15]} max={[xL - 0.025, y, -0.02]} mat={m.timber} uvScale={3} />
			<Block min={[xR + 0.025, y - 0.14, zB - 0.15]} max={[xR + 0.045, y, -0.02]} mat={m.timber} uvScale={3} />
			{[xL, -1.5, 1.5, xR].map((x) => stake(x, zB))}
			{[-0.12, -2.0, -4.0, zB + 0.2].map((z) => stake(xL, z))}
			{[-0.12, -2.0, -4.0, zB + 0.2].map((z) => stake(xR, z))}
			{/* strings along x through each column row, along z through each column line */}
			{ZS.map((z) => (
				<Bar key={`sx${z}`} a={[xL, y + 0.006, colZ(z)]} b={[xR, y + 0.006, colZ(z)]} r={R} mat={m.string} outline={0} cast={false} />
			))}
			{XS.map((x) => (
				<Bar key={`sz${x}`} a={[x, y + 0.006, zB]} b={[x, y + 0.006, 0]} r={R} mat={m.string} outline={0} cast={false} />
			))}
		</Leave>
	);
};

// ---------------------------------------------------------------------------
// Grass & pebbles, outside the pad / pits / tank / heaps
// ---------------------------------------------------------------------------

export const Scatter: React.FC<{m: Mats}> = ({m}) => {
	const data = useMemo(() => {
		const rnd = mulberry32(4242);
		const blades = [0, 1, 2].map((k) => {
			const hgt = 0.075 + k * 0.025;
			const g = new THREE.ConeGeometry(0.011, hgt, 3);
			g.translate(0, hgt / 2, 0);
			g.rotateZ((k - 1) * 0.35);
			g.rotateY(k * 2.1);
			g.translate((k - 1) * 0.012, 0, (k % 2) * 0.01);
			return g;
		});
		const tuftGeo = mergeGeometries(blades);
		const stoneGeo = new THREE.DodecahedronGeometry(0.04, 0);
		const blocked = (x: number, z: number) => {
			if (x > PAD.x0 - 0.1 && x < PAD.x1 + 0.1 && z > PAD.z0 - 0.1) return true;
			if (x > TANK.x0 - 0.15 && x < TANK.x1 + 0.15 && z > TANK.z0 - 0.15) return true;
			if (HEAPS.some((h) => Math.hypot(x - h.at[0], z - h.at[2]) < h.r + 0.1)) return true;
			if (Math.hypot(x - 6.0, z + 8.6) < 1.4) return true; // sand pile
			if (Math.abs(x + 5.6) < 1.9 && Math.abs(z + 6.4) < 0.5) return true; // rebar bundle
			return false;
		};
		const mk = (n: number, scale: [number, number], seedOffset: number) => {
			const out: THREE.Matrix4[] = [];
			let guard = 0;
			for (let i = 0; i < seedOffset; i++) rnd();
			while (out.length < n && guard++ < n * 30) {
				const x = (rnd() - 0.5) * 2 * (SITE.x - 0.3);
				const z = -0.04 - rnd() ** 1.25 * 17;
				if (blocked(x, z)) continue;
				const sc = scale[0] + rnd() * (scale[1] - scale[0]);
				out.push(
					new THREE.Matrix4().compose(
						new THREE.Vector3(x, 0, z),
						new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.3, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.3)),
						new THREE.Vector3(sc, sc * (0.8 + rnd() * 0.5), sc),
					),
				);
			}
			return out;
		};
		return {tuftGeo, stoneGeo, a: mk(5200, [0.8, 1.6], 0), b: mk(4200, [0.7, 1.4], 7), c: mk(520, [0.4, 1.4], 3)};
	}, []);
	return (
		<>
			<Inst geo={data.tuftGeo} mat={m.grassBlade} mats={data.a} />
			<Inst geo={data.tuftGeo} mat={m.grassBlade2} mats={data.b} />
			<Inst geo={data.stoneGeo} mat={m.pebble} mats={data.c} outline={0.006} />
		</>
	);
};

export const SiteProps: React.FC<{m: Mats}> = ({m}) => {
	const sand = useMemo(() => mound(1.2, 0.7, 9), []);
	return (
		<>
			<mesh geometry={sand} material={m.sandPile} position={[6.0, 0, -8.6]} castShadow receiveShadow>
				<Outlines thickness={0.02} color={INK} />
			</mesh>
			<RebarBundle m={m} at={[-5.6, 0, -6.4]} />
			<CementBags m={m} at={[-5.4, 0, -0.6]} />
			<CementBags m={m} at={[-4.7, 0, -0.75]} />
			<Gerobak m={m} at={[6.6, 0, -1.9]} rot={-0.7} />
			<Ember m={m} at={[4.15, 0, -1.6]} />
		</>
	);
};
