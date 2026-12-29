/**
 * Sectioned ground block (z = 0 cut): grass / topsoil (tanah lunak) / clay / hard layers,
 * with gaps for the road + drains. Where the house sank, grass + topsoil are removed by a
 * 4-plane clip pocket that follows the house transform every frame (no per-frame CSG).
 * The strata under the sinking side dip as the load squeezes the soft soil.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Line} from '@react-three/drei';
import {INK} from './lib/ToonMaterial';
import {type V3, boxFromBounds, worldUV} from './lib/geometry';
import {TEX, mulberry32} from './lib/textures';
import {pressureTexture} from './lib/themes';
import {FOOT_XS, GROUND, HOUSE, L, ROAD, ROAD_Y, houseMatrix, slabBottomAt} from './layout';
import {type WM, paint} from './mats';
import {prism} from './Neighborhood';

const GX = GROUND.x;
const dip = (x: number, amp: number, w: number) => amp * Math.exp(-(((x - 1.6) / w) ** 2));
export const strata = (k: number) => ({
	b1: (x: number) => L.topsoil - k * dip(x, 0.42, 1.9) + 0.05 * Math.sin(x * 0.7) + 0.03 * Math.sin(x * 2.1 + 1),
	b2: (x: number) => L.clay - k * dip(x, 0.2, 2.6) + 0.12 * Math.sin(x * 0.31 + 2) + 0.05 * Math.sin(x * 1.3),
});

const xsBetween = (a: number, b: number, step = 0.1) => {
	const out: number[] = [];
	for (let x = a; x < b - 1e-6; x += step) out.push(x);
	out.push(b);
	return out;
};

/** Closed polygon between a top polyline and a bottom function (left → right). */
const band = (top: [number, number][], bot: (x: number) => number): [number, number][] => {
	const x0 = top[0][0];
	const x1 = top[top.length - 1][0];
	const bottom = xsBetween(x0, x1).map((x): [number, number] => [x, bot(x)]);
	return [...bottom, ...[...top].reverse()];
};

/** Topsoil top: under grass, under the road base, under the drains. */
const topsoilTop = (): [number, number][] => {
	const g = L.grass;
	return [
		...xsBetween(-GX, ROAD.drainL[0], 1).map((x): [number, number] => [x, g]),
		[ROAD.drainL[0], ROAD_Y.drainBot],
		[ROAD.drainL[1], ROAD_Y.drainBot],
		[ROAD.drainL[1], ROAD_Y.base],
		[ROAD.drainR[0], ROAD_Y.base],
		[ROAD.drainR[0], ROAD_Y.drainBot],
		[ROAD.drainR[1], ROAD_Y.drainBot],
		...xsBetween(ROAD.drainR[1], GX, 1).map((x): [number, number] => [x, g]),
	];
};

/** A region removed from the soil: 4 world planes (clipIntersection) + a matching 2D test for the section ink. */
const NO_FACE = new THREE.MeshBasicMaterial({visible: false});

export type Hole = {planes: THREE.Plane[]; inside: (x: number, y: number) => boolean; pit?: {x0: number; x1: number; zBack: number; bottom: number}};

export const housePocket = (tilt: number, drop: number): Hole => {
	const M = houseMatrix(tilt, drop);
	return {
		planes: [
			new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), // above slab underside
			new THREE.Plane(new THREE.Vector3(-1, 0, 0), HOUSE.x0), // right of left face
			new THREE.Plane(new THREE.Vector3(1, 0, 0), -HOUSE.x1), // left of right face
			new THREE.Plane(new THREE.Vector3(0, 0, -1), HOUSE.z0), // in front of back face
		].map((p) => p.applyMatrix4(M)),
		inside: (x, y) => x > HOUSE.x0 + 0.01 && x < HOUSE.x1 - 0.01 && y > slabBottomAt(x, tilt, drop),
	};
};

/** Open excavation (galian) with vertical walls; bottom >= 0 means no pit. */
export const pitHole = (x0: number, x1: number, zBack: number, bottom: number): Hole => ({
	planes: [
		new THREE.Plane(new THREE.Vector3(0, -1, 0), bottom),
		new THREE.Plane(new THREE.Vector3(-1, 0, 0), x0),
		new THREE.Plane(new THREE.Vector3(1, 0, 0), -x1),
		new THREE.Plane(new THREE.Vector3(0, 0, -1), zBack),
	],
	inside: (x, y) => x > x0 && x < x1 && y > bottom,
	pit: bottom < -0.001 ? {x0, x1, zBack, bottom} : undefined,
});

export const SoilSection: React.FC<{m: WM; hole: Hole; squeeze: number; bulb: number}> = ({m, hole, squeeze, bulb}) => {
	// ---- clip region (shared planes, updated in place from the frame-derived hole) ----
	const planes = useMemo(() => [new THREE.Plane(), new THREE.Plane(), new THREE.Plane(), new THREE.Plane()], []);
	hole.planes.forEach((p, i) => planes[i].copy(p));

	const mats = useMemo(() => {
		const clip = (base: THREE.Material, side?: THREE.Side) => {
			const c = base.clone();
			c.clippingPlanes = planes;
			c.clipIntersection = true;
			if (side !== undefined) c.side = side;
			return c;
		};
		return {
			grassTop: clip(m.grass),
			grassCap: clip(paint('#9DB46E', TEX.grass, 1)),
			humus: clip(m.humus),
			clay: clip(m.clay),
			hard: clip(m.hard),
			// pit walls (seen from inside the excavation)
			linerHumus: (() => {
				const c = m.humus.clone();
				c.side = THREE.BackSide;
				return c;
			})(),
			linerClay: (() => {
				const c = m.clay.clone();
				c.side = THREE.BackSide;
				return c;
			})(),
			linerHard: (() => {
				const c = m.hard.clone();
				c.side = THREE.BackSide;
				return c;
			})(),
		};
	}, [m, planes]);

	// ---- layers (rebuilt only when the squeeze changes) ----
	const q = Math.round(squeeze * 120) / 120;
	const geos = useMemo(() => {
		const {b1, b2} = strata(q);
		const grassL = band([[-GX, 0], [ROAD.drainL[0], 0]], () => L.grass);
		const grassR = band([[ROAD.drainR[1], 0], [GX, 0]], () => L.grass);
		const top = topsoilTop();
		const top2 = xsBetween(-GX, GX).map((x): [number, number] => [x, b1(x)]);
		const top3 = xsBetween(-GX, GX).map((x): [number, number] => [x, b2(x)]);
		return {
			grass: [prism(grassL), prism(grassR)],
			topsoil: prism(band(top, b1)),
			clay: prism(band(top2, b2)),
			hard: prism(band(top3, () => GROUND.bottom)),
		};
	}, [q]);

	// ---- section ink (z just in front of the cut) ----
	const Z = 0.004;
	const ink = useMemo(() => {
		const {b1, b2} = strata(q);
		const lines: V3[][] = [];
		const inPocket = hole.inside;
		const run = (xs: number[], f: (x: number) => number) => {
			let cur: V3[] = [];
			for (const x of xs) {
				const y = f(x);
				if (inPocket(x, y)) {
					if (cur.length > 1) lines.push(cur);
					cur = [];
				} else cur.push([x, y, Z]);
			}
			if (cur.length > 1) lines.push(cur);
		};
		run(xsBetween(-GX, ROAD.drainL[0], 0.05), () => 0);
		run(xsBetween(-GX, ROAD.drainL[0], 0.05), () => L.grass);
		run(xsBetween(ROAD.drainR[1], GX, 0.5), () => 0);
		run(xsBetween(ROAD.drainR[1], GX, 0.5), () => L.grass);
		run(xsBetween(-GX, GX, 0.05), b1);
		run(xsBetween(-GX, GX, 0.05), b2);
		lines.push([[-GX, 0, Z], [-GX, GROUND.bottom, Z], [GX, GROUND.bottom, Z], [GX, 0, Z]]);
		if (hole.pit) {
			const {x0, x1, bottom} = hole.pit;
			lines.push([[x0, 0, Z], [x0, bottom, Z], [x1, bottom, Z], [x1, 0, Z]]);
		}
		return lines;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [q, hole.inside, hole.pit?.bottom]);

	// ---- pit liner: inward-facing walls per stratum ----
	const liner = useMemo(() => {
		if (!hole.pit) return [];
		const {x0, x1, zBack, bottom} = hole.pit;
		const {b1, b2} = strata(q);
		const cx = (x0 + x1) / 2;
		const layers: [number, number, 'linerHumus' | 'linerClay' | 'linerHard'][] = [
			[0, b1(cx), 'linerHumus'],
			[b1(cx), b2(cx), 'linerClay'],
			[b2(cx), GROUND.bottom, 'linerHard'],
		];
		return layers
			.filter(([top, bot]) => bottom < top && bot < top)
			.map(([top, bot, key]) => ({geo: worldUV(boxFromBounds([x0, Math.max(bot, bottom), zBack], [x1, top, 0.0]), 1), key, isBottom: bot <= bottom}));
	}, [hole.pit?.bottom, hole.pit?.x0, q]);

	// ---- rocks, pebbles and roots drawn on the section face ----
	const deco = useMemo(() => {
		const rnd = mulberry32(42);
		const {b1, b2} = strata(0);
		const rocks: {shape: THREE.ShapeGeometry; outline: V3[]; mat: THREE.Material}[] = [];
		const rockMats = [paint('#9C948A'), paint('#B4ABA0'), paint('#857D74')];
		const addRock = (cx: number, cy: number, r: number) => {
			if (FOOT_XS.some((fx) => Math.abs(cx - fx) < 0.85) && cy > -1.75) return; // keep footing zones clean
			const n = 7 + Math.floor(rnd() * 4);
			const pts: THREE.Vector2[] = [];
			for (let i = 0; i < n; i++) {
				const a = (i / n) * Math.PI * 2;
				const rr = r * (0.7 + rnd() * 0.45);
				pts.push(new THREE.Vector2(cx + Math.cos(a) * rr * 1.35, cy + Math.sin(a) * rr));
			}
			const g = new THREE.ShapeGeometry(new THREE.Shape(pts));
			g.translate(0, 0, 0.002);
			rocks.push({shape: g, outline: [...pts, pts[0]].map((p): V3 => [p.x, p.y, Z]), mat: rockMats[Math.floor(rnd() * 3)]});
		};
		// pebbles in the topsoil, stones in clay, boulders in hard layer
		for (let i = 0; i < 70; i++) {
			const x = -14 + rnd() * 28;
			if (x > ROAD.drainL[0] - 0.1 && x < ROAD.drainR[1] + 0.1) continue;
			if (x > HOUSE.x0 - 0.2 && x < HOUSE.x1 + 0.2) continue; // keep the squeeze zone clean
			addRock(x, b1(x) + 0.08 + rnd() * (L.grass - b1(x) - 0.2), 0.025 + rnd() * 0.03);
		}
		for (let i = 0; i < 45; i++) {
			const x = -14 + rnd() * 28;
			const y = b2(x) + 0.15 + rnd() * (b1(x) - b2(x) - 0.3);
			if (x > -1.5 && x < 4.8 && y > b1(x) - 0.6) continue; // stays clear of the dipping boundary
			addRock(x, y, 0.04 + rnd() * 0.06);
		}
		for (let i = 0; i < 30; i++) {
			const x = -14 + rnd() * 28;
			addRock(x, b2(x) - 0.3 - rnd() * 4, 0.1 + rnd() * 0.18);
		}
		// roots: banana clump + bushes + tufts (grow down into the topsoil)
		const roots: V3[][] = [];
		const root = (x: number, depth: number, spread: number, n: number) => {
			for (let i = 0; i < n; i++) {
				const pts: V3[] = [];
				let px = x + (rnd() - 0.5) * 0.15;
				let py = L.grass;
				const dir = (rnd() - 0.5) * spread;
				for (let s = 0; s < 8; s++) {
					pts.push([px, py, Z + 0.001]);
					px += dir * 0.12 + (rnd() - 0.5) * 0.05;
					py -= (depth / 8) * (0.6 + rnd() * 0.6);
				}
				roots.push(pts);
			}
		};
		root(-3.7, 0.55, 2.4, 7);
		root(-6.0, 0.3, 1.6, 4);
		root(4.1, 0.28, 1.6, 4);
		root(11.0, 0.3, 1.6, 4);
		for (let i = 0; i < 40; i++) {
			const x = -12 + rnd() * 24;
			if ((x > HOUSE.x0 - 0.1 && x < HOUSE.x1 + 0.1) || (x > ROAD.drainL[0] - 0.1 && x < ROAD.drainR[1] + 0.1)) continue;
			root(x, 0.12 + rnd() * 0.1, 1.2, 1);
		}
		return {rocks, roots};
	}, []);

	const bulbMat = useMemo(() => new THREE.MeshBasicMaterial({map: pressureTexture('#E5383B'), transparent: true, depthWrite: false}), []);
	bulbMat.opacity = bulb;

	return (
		<group>
			{geos.grass.map((g, i) => (
				<mesh key={i} geometry={g} material={[mats.grassCap, mats.grassTop]} receiveShadow />
			))}
			<mesh geometry={geos.topsoil} material={[mats.humus, mats.humus]} receiveShadow />
			<mesh geometry={geos.clay} material={[mats.clay, mats.clay]} receiveShadow />
			<mesh geometry={geos.hard} material={[mats.hard, mats.hard]} receiveShadow />
			{liner.map((l, i) => (
				// only the lowest liner keeps its floor: upper strata must not cap the pit at their own base
				<mesh key={`l${i}`} geometry={l.geo} material={l.isBottom ? mats[l.key] : [mats[l.key], mats[l.key], mats[l.key], NO_FACE, mats[l.key], mats[l.key]]} receiveShadow />
			))}
			{deco.rocks.map((r, i) => (
				<group key={i}>
					<mesh geometry={r.shape} material={r.mat} />
					<Line points={r.outline} color={INK} lineWidth={1.4} />
				</group>
			))}
			{deco.roots.map((p, i) => (
				<Line key={i} points={p} color="#5B3F2C" lineWidth={1.6} />
			))}
			{ink.map((p, i) => (
				<Line key={i} points={p} color={INK} lineWidth={2.2} />
			))}
			{/* pressure bulb under the sinking side */}
			{bulb > 0.001 ? (
				<mesh position={[1.4, -1.15, 0.006]} scale={[4.4, 2.6, 1]} material={bulbMat} renderOrder={2}>
					<planeGeometry args={[1, 1]} />
				</mesh>
			) : null}
		</group>
	);
};
