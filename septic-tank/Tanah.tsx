/**
 * LOCAL soil for this video, after kit/SoilSection.tsx (the kit stays untouched). Same strata, textures and
 * section ink, plus what this story needs:
 *   · the road gap follows the shifted road (spots.ROAD);
 *   · SEVERAL pits at once (well, septic tank, bidang resapan, sumur resapan). One material can clip one box,
 *     so the ground left of the road is cut into x segments and each segment clips its own pit;
 *   · pits switch on / off with the story (an inactive pit clips nothing).
 * The objects that sit in the pits (Septik.tsx) fill them to their walls.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Line} from '@react-three/drei';
import {INK} from './kit/lib/ToonMaterial';
import {type V3, boxFromBounds, worldUV} from './kit/lib/geometry';
import {TEX, mulberry32} from './kit/lib/textures';
import {GROUND, L, ROAD_Y} from './kit/layout';
import {type WM, paint} from './kit/mats';
import {prism} from './kit/Neighborhood';
import {strata} from './kit/SoilSection';
import {ROAD} from './spots';

const GX = GROUND.x;
const Z = 0.004;

export type Pit = {x0: number; x1: number; zBack: number; bottom: number};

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
const flat = (a: number, b: number, y: number) => xsBetween(a, b, 0.5).map((x): [number, number] => [x, y]);

/** Topsoil top right of the left drain: under the road base and the drains, then grass. */
const topsoilRight = (): [number, number][] => {
	const g = L.grass;
	return [
		[ROAD.drainL[0], g],
		[ROAD.drainL[0], ROAD_Y.drainBot],
		[ROAD.drainL[1], ROAD_Y.drainBot],
		[ROAD.drainL[1], ROAD_Y.base],
		[ROAD.drainR[0], ROAD_Y.base],
		[ROAD.drainR[0], ROAD_Y.drainBot],
		[ROAD.drainR[1], ROAD_Y.drainBot],
		...xsBetween(ROAD.drainR[1], GX, 1).map((x): [number, number] => [x, g]),
	];
};

const NO_FACE = new THREE.MeshBasicMaterial({visible: false});
const pitPlanes = (p: Pit | null) =>
	p
		? [
				new THREE.Plane(new THREE.Vector3(0, -1, 0), p.bottom),
				new THREE.Plane(new THREE.Vector3(-1, 0, 0), p.x0),
				new THREE.Plane(new THREE.Vector3(1, 0, 0), -p.x1),
				new THREE.Plane(new THREE.Vector3(0, 0, -1), p.zBack),
			]
		: // clips nothing: a "box" entirely above the ground
			[new THREE.Plane(new THREE.Vector3(0, -1, 0), 50), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];

/**
 * @param bounds   x where one segment ends and the next starts (left of the road), ascending.
 * @param pits     one pit (or null) per segment: bounds.length + 1 entries; the last segment runs to the road.
 * @param keepOut  x ranges (with a depth) where no decorative rocks are drawn (all pits that ever open).
 */
export const Tanah: React.FC<{m: WM; bounds: number[]; pits: (Pit | null)[]; keepOut: Pit[]}> = ({m, bounds, pits, keepOut}) => {
	const edges = useMemo(() => [-GX, ...bounds, ROAD.drainL[0]], [bounds]);
	const nSeg = edges.length - 1;
	// ---- one clip-plane set + material set per segment, updated in place every frame ----
	const segPlanes = useMemo(() => Array.from({length: nSeg}, () => [new THREE.Plane(), new THREE.Plane(), new THREE.Plane(), new THREE.Plane()]), [nSeg]);
	segPlanes.forEach((ps, i) => pitPlanes(pits[i] ?? null).forEach((p, k) => ps[k].copy(p)));
	const segMats = useMemo(
		() =>
			segPlanes.map((planes) => {
				const clip = (base: THREE.Material) => {
					const c = base.clone();
					c.clippingPlanes = planes;
					c.clipIntersection = true;
					return c;
				};
				return {grassTop: clip(m.grass), grassCap: clip(paint('#9DB46E', TEX.grass, 1)), humus: clip(m.humus), clay: clip(m.clay), hard: clip(m.hard)};
			}),
		[m, segPlanes],
	);
	const liners = useMemo(() => {
		const back = (b: THREE.Material) => {
			const c = b.clone();
			c.side = THREE.BackSide;
			return c;
		};
		return {linerHumus: back(m.humus), linerClay: back(m.clay), linerHard: back(m.hard)};
	}, [m]);

	// ---- static geometry ----
	const geos = useMemo(() => {
		const {b1, b2} = strata(0);
		const seg = Array.from({length: nSeg}, (_, i) => {
			const a = edges[i];
			const b = edges[i + 1];
			return {
				grass: prism(band(flat(a, b, 0), () => L.grass)),
				topsoil: prism(band(flat(a, b, L.grass), b1)),
				clay: prism(band(xsBetween(a, b).map((x): [number, number] => [x, b1(x)]), b2)),
				hard: prism(band(xsBetween(a, b).map((x): [number, number] => [x, b2(x)]), () => GROUND.bottom)),
			};
		});
		const right = {
			grass: prism(band([[ROAD.drainR[1], 0], [GX, 0]], () => L.grass)),
			topsoil: prism(band(topsoilRight(), b1)),
			clay: prism(band(xsBetween(ROAD.drainL[0], GX).map((x): [number, number] => [x, b1(x)]), b2)),
			hard: prism(band(xsBetween(ROAD.drainL[0], GX).map((x): [number, number] => [x, b2(x)]), () => GROUND.bottom)),
		};
		return {seg, right};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [nSeg]);

	// ---- section ink (z just in front of the cut), broken where a pit is open ----
	const openKey = pits.map((p) => (p ? `${p.x0},${p.bottom}` : '-')).join('|');
	const ink = useMemo(() => {
		const {b1, b2} = strata(0);
		const open = pits.filter((p): p is Pit => !!p);
		const inPit = (x: number, y: number) => open.some((p) => x > p.x0 && x < p.x1 && y > p.bottom);
		const lines: V3[][] = [];
		const run = (xs: number[], f: (x: number) => number) => {
			let cur: V3[] = [];
			for (const x of xs) {
				const y = f(x);
				if (inPit(x, y)) {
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
		for (const p of open) lines.push([[p.x0, 0, Z], [p.x0, p.bottom, Z], [p.x1, p.bottom, Z], [p.x1, 0, Z]]);
		return lines;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [openKey]);

	// ---- pit liners: inward-facing walls per stratum ----
	const liner = useMemo(() => {
		const {b1, b2} = strata(0);
		return pits
			.filter((p): p is Pit => !!p)
			.flatMap((p) => {
				const cx = (p.x0 + p.x1) / 2;
				const layers: [number, number, keyof typeof liners][] = [
					[0, b1(cx), 'linerHumus'],
					[b1(cx), b2(cx), 'linerClay'],
					[b2(cx), GROUND.bottom, 'linerHard'],
				];
				return layers
					.filter(([top, bot]) => p.bottom < top && bot < top)
					.map(([top, bot, key]) => ({geo: worldUV(boxFromBounds([p.x0, Math.max(bot, p.bottom), p.zBack], [p.x1, top, 0.0]), 1), key, isBottom: bot <= p.bottom}));
			});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [openKey]);

	// ---- rocks, pebbles and roots on the section face (kept out of every pit) ----
	const deco = useMemo(() => {
		const rnd = mulberry32(42);
		const {b1, b2} = strata(0);
		const blocked = (x: number, y: number, r: number) => keepOut.some((p) => x > p.x0 - r - 0.08 && x < p.x1 + r + 0.08 && y > p.bottom - r - 0.08);
		const rocks: {shape: THREE.ShapeGeometry; outline: V3[]; mat: THREE.Material}[] = [];
		const rockMats = [paint('#9C948A'), paint('#B4ABA0'), paint('#857D74')];
		const addRock = (cx: number, cy: number, r: number) => {
			if (blocked(cx, cy, r * 1.4)) return;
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
		const inRoad = (x: number) => x > ROAD.drainL[0] - 0.1 && x < ROAD.drainR[1] + 0.1;
		for (let i = 0; i < 80; i++) {
			const x = -14 + rnd() * 30;
			if (inRoad(x)) continue;
			addRock(x, b1(x) + 0.08 + rnd() * (L.grass - b1(x) - 0.2), 0.025 + rnd() * 0.03);
		}
		for (let i = 0; i < 50; i++) {
			const x = -14 + rnd() * 30;
			addRock(x, b2(x) + 0.15 + rnd() * (b1(x) - b2(x) - 0.3), 0.04 + rnd() * 0.06);
		}
		for (let i = 0; i < 34; i++) {
			const x = -14 + rnd() * 30;
			addRock(x, b2(x) - 0.3 - rnd() * 4, 0.1 + rnd() * 0.18);
		}
		const roots: V3[][] = [];
		const root = (x: number, depth: number, spread: number, n: number) => {
			if (blocked(x, -0.1, 0.3)) return;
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
		root(-7.3, 0.3, 1.6, 4);
		root(7.0, 0.28, 1.6, 4);
		root(14.0, 0.3, 1.6, 4);
		for (let i = 0; i < 40; i++) {
			const x = -12 + rnd() * 26;
			if ((x > -2.6 && x < 2.6) || inRoad(x)) continue;
			root(x, 0.12 + rnd() * 0.1, 1.2, 1);
		}
		return {rocks, roots};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return (
		<group>
			{geos.seg.map((g, i) => (
				<group key={i}>
					<mesh geometry={g.grass} material={[segMats[i].grassCap, segMats[i].grassTop]} receiveShadow />
					<mesh geometry={g.topsoil} material={[segMats[i].humus, segMats[i].humus]} receiveShadow />
					<mesh geometry={g.clay} material={[segMats[i].clay, segMats[i].clay]} receiveShadow />
					<mesh geometry={g.hard} material={[segMats[i].hard, segMats[i].hard]} receiveShadow />
				</group>
			))}
			<mesh geometry={geos.right.grass} material={[segMats[0].grassCap, segMats[0].grassTop]} receiveShadow />
			<mesh geometry={geos.right.topsoil} material={[m.humus, m.humus]} receiveShadow />
			<mesh geometry={geos.right.clay} material={[m.clay, m.clay]} receiveShadow />
			<mesh geometry={geos.right.hard} material={[m.hard, m.hard]} receiveShadow />
			{liner.map((l, i) => (
				<mesh key={`l${i}`} geometry={l.geo} material={l.isBottom ? liners[l.key] : [liners[l.key], liners[l.key], liners[l.key], NO_FACE, liners[l.key], liners[l.key]]} receiveShadow />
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
		</group>
	);
};
