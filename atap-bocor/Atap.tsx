/**
 * The roof of "Atap Bocor Terus": our own genteng layer on top of main-house v2 (whose genteng is switched
 * off), so single tiles can crack, slip and be swapped; the nok with its mortar bed; the talang + downpipe;
 * the teras belakang (lean-to on the back wall) whose pitch changes and whose wall junction gets flashing;
 * and the water: leak paths, drips, stains and the bucket. All driven by the story clock `t`.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Line, Outlines} from '@react-three/drei';
import {INK} from './kit/lib/ToonMaterial';
import {type V3, worldUV} from './kit/lib/geometry';
import {TEX, mulberry32} from './kit/lib/textures';
import {Block} from './kit/lib/primitives';
import {type WM, paint} from './kit/mats';
import {FOOT, FOOT_XS, HOUSE} from './kit/layout';
import {type FX, Flow, Pulse, WaterBox, partial} from './fx';
import {
	BUCKET,
	DRIP,
	EAVE,
	FL,
	G_H,
	GZ0,
	M2,
	NOK,
	PATCH,
	R_H,
	SRC,
	TALANG,
	TB,
	TILE,
	TILE_ROWS,
	UNDER,
	WT,
	X1,
	ZB,
	tbY,
	tileTop,
	tileZ,
	usukTop,
	yl,
} from './spots';
import {EV, FIXED, SEC, clamp01, ramp, secAt} from './story';

const WATER = '#2C7FB8';
const RED = '#FF8A7A';
const GREEN = '#7FD9A6';

// ---------------------------------------------------------------------------
// Prism helpers (shape in a plane, extruded along the third axis)
// ---------------------------------------------------------------------------

type Pts = [number, number][];

/** Shape in (x, y), extruded z ∈ [za, zb]. */
const zGeo = (pts: Pts, za: number, zb: number) => {
	const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
	const g = new THREE.ExtrudeGeometry(s, {depth: zb - za, bevelEnabled: false, curveSegments: 1});
	g.translate(0, 0, za);
	return worldUV(g, 1);
};
/** Shape in (z, y), extruded x ∈ [xa, xb]. */
const xGeo = (pts: Pts, xa: number, xb: number) => {
	const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
	const g = new THREE.ExtrudeGeometry(s, {depth: xb - xa, bevelEnabled: false, curveSegments: 1});
	g.rotateY(-Math.PI / 2);
	g.translate(xb, 0, 0);
	return worldUV(g, 1);
};

const Prism: React.FC<{pts: Pts; a: number; b: number; axis?: 'z' | 'x'; mat: THREE.Material; cap?: THREE.Material; edges?: boolean; lw?: number}> = ({
	pts,
	a,
	b,
	axis = 'z',
	mat,
	cap,
	edges = true,
	lw = 1.6,
}) => {
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const geo = useMemo(() => (axis === 'z' ? zGeo(pts, a, b) : xGeo(pts, a, b)), [JSON.stringify(pts), a, b, axis]);
	return (
		<mesh geometry={geo} material={[cap ?? mat, mat]} castShadow receiveShadow>
			{edges ? <Edges threshold={20} color={INK} lineWidth={lw} /> : null}
		</mesh>
	);
};

/** Strip on the main roof: between |x| = ua..ub on side s, from yl+off to +off+h. */
const onSlope = (s: number, ua: number, ub: number, off: number, h: number): Pts => {
	const a = s * ua;
	const b = s * ub;
	const pts: Pts = [
		[a, yl(a) + off],
		[b, yl(b) + off],
		[b, yl(b) + off + h],
		[a, yl(a) + off + h],
	];
	return s > 0 ? pts : (pts.reverse() as Pts);
};

const zig = (a: V3, b: V3, n: number, amp: number, seed: number, axis: 0 | 1 | 2 = 2): V3[] => {
	const rnd = mulberry32(seed);
	const out: V3[] = [];
	for (let i = 0; i <= n; i++) {
		const k = i / n;
		const p: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
		if (i > 0 && i < n) p[axis] += (rnd() - 0.5) * amp;
		out.push(p);
	}
	return out;
};
const cut = (pts: V3[], k: number) => (k <= 0.001 ? [] : partial(pts, k));
/** The last `k` of a polyline (drawn from its end backwards, still pointing the same way). */
const tail = (pts: V3[], k: number) => cut([...pts].reverse(), k).reverse();

const mix = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k));
/** Red while a problem is shown, a short green flash when fixed. */
const tone = (t: number, red: [number, number], ok?: number) => {
	const r = red[0] < red[1] ? Math.min(ramp(t, red[0], red[0] + 0.3), 1 - ramp(t, red[1] - 0.2, red[1])) : 0;
	const g = ok === undefined ? 0 : Math.min(ramp(t, ok - 0.05, ok + 0.15), 1 - ramp(t, ok + 1.0, ok + 1.5));
	return {r, g};
};
const toned = (base: string, k: {r: number; g: number}) => mix(mix(base, RED, k.r * 0.85).getStyle(), GREEN, k.g * 0.85);

// ---------------------------------------------------------------------------
// State at story time t
// ---------------------------------------------------------------------------

export const roofAt = (t: number) => {
	const s = secAt(t);
	const xray = s === 'm1' ? ramp(t, EV.xray[0], EV.xray[1]) : s === 's1' ? 1 - ramp(t, EV.fix1[0] - 0.6, EV.fix1[0]) : 0;
	return {
		s,
		xray,
		/** lean-to pitch (rad) */
		pitch: TB.flat + (TB.good - TB.flat) * ramp(t, EV.raise[0], EV.raise[1]),
		srcFixed: t >= FIXED.src,
		leaking: t < FIXED.src,
	};
};
export type RoofState = ReturnType<typeof roofAt>;

// ---------------------------------------------------------------------------
// Genteng (both sides), with single hero tiles where things happen
// ---------------------------------------------------------------------------

type GMats = {tile: THREE.MeshToonMaterial; cap: THREE.MeshToonMaterial; lip: THREE.MeshToonMaterial};
const gentengMats = (m: WM, color = '#FFFFFF'): GMats => ({
	tile: paint(color, () => TEX.genteng(), 1).clone(),
	cap: m.roofSection.clone(),
	lip: paint('#C9C3BD', () => TEX.genteng(), 1).clone(),
});
const setOpacity = (g: GMats, op: number) => {
	for (const mat of [g.tile, g.cap, g.lip]) {
		mat.transparent = op < 0.999;
		mat.opacity = op;
		mat.depthWrite = op >= 0.999;
	}
};

/** One course piece (or one tile) on the right (s = 1) or left (s = -1) slope. `slide` moves it down-slope. */
const Course: React.FC<{s: number; ua: number; ub: number; za: number; zb: number; g: GMats; slide?: number; lift?: number}> = ({s, ua, ub, za, zb, g, slide = 0, lift = 0}) => (
	<group position={[s * Math.sin(Math.PI / 6) * lift, Math.cos(Math.PI / 6) * lift, 0]}>
		<Prism pts={onSlope(s, ua + slide, ub + slide, UNDER, TILE)} a={za} b={zb} mat={g.tile} cap={g.cap} lw={1.5} />
		<Prism pts={onSlope(s, Math.max(ua, ub - 0.035) + slide, ub + slide, UNDER + TILE, 0.014)} a={za} b={zb} mat={g.lip} cap={g.cap} lw={1} />
	</group>
);

/** Hero tiles on the right slope: [row, j]. */
const HEROES: [number, number][] = [
	[SRC.row, SRC.j],
	[PATCH.row, PATCH.j],
	[M2.row, M2.crack],
	[M2.row, M2.slip],
	[M2.row, M2.crack + 1],
	[M2.row, M2.slip - 1],
];
const isHero = (row: number, j: number) => HEROES.some(([r, jj]) => r === row && jj === j);

/** z-gaps of a course on the right slope left for hero tiles. */
const piecesOf = (row: number): [number, number][] => {
	const js = HEROES.filter(([r]) => r === row)
		.map(([, j]) => j)
		.sort((a, b) => a - b);
	const out: [number, number][] = [];
	let hi = 0;
	for (const j of js) {
		const [zlo, zhi] = tileZ(j);
		if (zhi < hi - 0.001) out.push([zhi, hi]);
		hi = zlo;
	}
	out.push([GZ0, hi]);
	return out;
};

const TileCrack: React.FC<{row: number; j: number; k: number; seed: number; slide?: number}> = ({row, j, k, seed, slide = 0}) => {
	const [ua, ub] = TILE_ROWS[row];
	const [za, zb] = tileZ(j);
	const x = (u: number) => u + slide;
	const pts = useMemo(() => {
		const a: V3 = [x(ua + 0.04), tileTop(x(ua + 0.04)) + 0.004, za + 0.07];
		const b: V3 = [x(ub - 0.05), tileTop(x(ub - 0.05)) + 0.004, zb - 0.09];
		return zig(a, b, 6, 0.05, seed);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [row, j, seed, slide]);
	const p = cut(pts, k);
	return p.length > 1 ? <Line points={p} color="#141414" lineWidth={3} /> : null;
};

export const Genteng: React.FC<{t: number; m: WM; st: RoofState}> = ({t, m, st}) => {
	const base = useMemo(() => gentengMats(m), [m]);
	const hero = useMemo(() => HEROES.map(() => gentengMats(m)), [m]);
	const fresh = useMemo(() => gentengMats(m, '#FFE6D8'), [m]);
	const op = 1 - 0.85 * st.xray;
	setOpacity(base, op);
	hero.forEach((g) => setOpacity(g, op));
	setOpacity(fresh, op);
	// hero tones
	const src = tone(t, [EV.srcRed, SEC.s1[0]], EV.ok1);
	hero[0].tile.color.copy(toned('#FFFFFF', src));
	hero[1].tile.color.copy(toned('#FFFFFF', tone(t, [EV.patchRed, EV.srcRed])));
	const red2 = tone(t, [EV.crack2, SEC.m2[1]], EV.ok2);
	hero[2].tile.color.copy(toned('#FFFFFF', red2));
	hero[3].tile.color.copy(toned('#FFFFFF', tone(t, [EV.slip[0], SEC.m2[1]], EV.ok2)));
	fresh.tile.color.copy(toned('#FFE6D8', tone(t, [0, 0], EV.ok2)));

	// M2: the slipped tile slides down-slope, S2 pushes it back up; the cracked one is swapped
	const slip = 0.08 * (ramp(t, EV.slip[0], EV.slip[1]) - ramp(t, EV.reset[0], EV.reset[1]));
	const outK = ramp(t, EV.out2[0], EV.out2[1]);
	const inK = ramp(t, EV.in2[0], EV.in2[1]);
	const [m2a] = TILE_ROWS[M2.row];

	return (
		<group>
			{[-1, 1].flatMap((s) =>
				TILE_ROWS.map(([ua, ub], row) =>
					(s < 0 ? ([[GZ0, 0]] as [number, number][]) : piecesOf(row)).map(([za, zb]) => (
						<Course key={`${s}${row}${za}`} s={s} ua={ua} ub={ub} za={za} zb={zb} g={base} />
					)),
				),
			)}
			{/* plain hero neighbours */}
			{HEROES.map(([row, j], i) => {
				const [ua, ub] = TILE_ROWS[row];
				const [za, zb] = tileZ(j);
				if (i === 2) {
					// the cracked tile: lifts out, a new one comes down
					return (
						<group key={i}>
							{outK < 0.999 ? <Course s={1} ua={ua} ub={ub} za={za + 0.004} zb={zb - 0.004} g={hero[2]} lift={outK * 0.55} /> : null}
							{inK > 0.001 ? <Course s={1} ua={ua} ub={ub} za={za + 0.004} zb={zb - 0.004} g={fresh} lift={(1 - inK) * 0.55} /> : null}
						</group>
					);
				}
				return <Course key={i} s={1} ua={ua} ub={ub} za={za + 0.004} zb={zb - 0.004} g={hero[i]} slide={i === 3 ? slip : 0} />;
			})}
			{/* cracks: the real source (M1), the M2 tile */}
			<TileCrack row={SRC.row} j={SRC.j} k={t < FIXED.src ? 1 : 0} seed={3} />
			{outK < 0.05 ? <TileCrack row={M2.row} j={M2.crack} k={ramp(t, EV.crack2, EV.crack2 + 0.5)} seed={5} /> : null}
			{/* hairline on the M2 row edge so the slipped tile's gap reads */}
			{slip > 0.005 ? (
				<Line
					points={[
						[m2a, yl(m2a) + UNDER + 0.002, tileZ(M2.slip)[0] + 0.01],
						[m2a, yl(m2a) + UNDER + 0.002, tileZ(M2.slip)[1] - 0.01],
					]}
					color="#141414"
					lineWidth={2}
				/>
			) : null}
			<Nok t={t} m={m} op={op} />
			<Patches t={t} />
			<SealSrc t={t} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Patches: Jefri's three dark blobs right above the bucket (the wrong spot), and the right fix (S1)
// ---------------------------------------------------------------------------

const SLOPE_Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.sin(Math.PI / 6), Math.cos(Math.PI / 6), 0));
const blobGeo = (seed: number) => {
	const rnd = mulberry32(seed);
	const n = 22;
	const ph = [rnd() * 6, rnd() * 6];
	const shape = new THREE.Shape();
	for (let i = 0; i <= n; i++) {
		const a = (i / n) * Math.PI * 2;
		const r = 1 + 0.18 * Math.sin(a * 3 + ph[0]) + 0.1 * Math.sin(a * 5 + ph[1]);
		const p = new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r * 0.8);
		if (i === 0) shape.moveTo(p.x, p.y);
		else shape.lineTo(p.x, p.y);
	}
	return new THREE.ShapeGeometry(shape);
};

const Blob: React.FC<{at: V3; r: number; color: string; seed: number; k?: number}> = ({at, r, color, seed, k = 1}) => {
	const geo = useMemo(() => blobGeo(seed), [seed]);
	const mat = useMemo(() => new THREE.MeshBasicMaterial({color, polygonOffset: true, polygonOffsetFactor: -2}), [color]);
	if (k <= 0.01) return null;
	return (
		<mesh geometry={geo} material={mat} position={at} quaternion={SLOPE_Q} scale={[r * k, r * k, 1]} renderOrder={4}>
			<Edges threshold={15} color={INK} lineWidth={1.4} />
		</mesh>
	);
};

const Patches: React.FC<{t: number}> = ({t}) => {
	const x = DRIP.x;
	const z = (tileZ(PATCH.j)[0] + tileZ(PATCH.j)[1]) / 2;
	const third = ramp(t, EV.patch3 - 0.15, EV.patch3 + 0.15);
	return (
		<group>
			<Blob at={[x - 0.03, tileTop(x - 0.03) + 0.006, z + 0.02]} r={0.11} color="#4A4744" seed={1} />
			<Blob at={[x + 0.04, tileTop(x + 0.04) + 0.008, z - 0.03]} r={0.09} color="#3B3936" seed={2} />
			<Blob at={[x, tileTop(x) + 0.01, z]} r={0.08} color="#2B2A28" seed={3} k={third} />
		</group>
	);
};

/** S1: the source tile's crack gets sealed (grey coat swept over it). */
const SealSrc: React.FC<{t: number}> = ({t}) => {
	const k = ramp(t, EV.fix1[0], EV.fix1[1]);
	const x = SRC.x;
	const z = (tileZ(SRC.j)[0] + tileZ(SRC.j)[1]) / 2;
	return <Blob at={[x + 0.02, tileTop(x + 0.02) + 0.007, z]} r={0.12} color="#8C8F93" seed={9} k={k} />;
};

// ---------------------------------------------------------------------------
// Nok: ridge tiles on a mortar bed (M4 cracks, S4 flexible coating)
// ---------------------------------------------------------------------------

const RIDGE_Y = tileTop(0) + 0.02;
const RIDGE_H = 0.141;
const NOK_PTS: Pts = [
	[-0.21, tileTop(0.21) - 0.01],
	[0.21, tileTop(0.21) - 0.01],
	[RIDGE_H + 0.005, RIDGE_Y],
	[-RIDGE_H - 0.005, RIDGE_Y],
];
const COAT_PTS: Pts = [
	[-0.225, tileTop(0.225) - 0.005],
	[0.225, tileTop(0.225) - 0.005],
	[RIDGE_H + 0.02, RIDGE_Y + 0.01],
	[0, RIDGE_Y + RIDGE_H + 0.02],
	[-RIDGE_H - 0.02, RIDGE_Y + 0.01],
];
/** A point on the right mortar face at height fraction f (0 tile, 1 ridge corner). */
const mortarAt = (f: number, z: number): V3 => {
	const a = NOK_PTS[1];
	const b = NOK_PTS[2];
	return [a[0] + (b[0] - a[0]) * f + 0.004, a[1] + (b[1] - a[1]) * f, z];
};
export const NOK_LEAK: V3 = mortarAt(0.45, -0.9);

const Nok: React.FC<{t: number; m: WM; op: number}> = ({t, m, op}) => {
	const mortar = useMemo(() => paint('#BDB6A8').clone(), []);
	const ridge = useMemo(() => m.ridge.clone(), [m]);
	const coat = useMemo(() => paint('#6A7079').clone(), []);
	const red = tone(t, [EV.nokCrack[0], SEC.m4[1]], EV.ok4);
	mortar.color.copy(toned('#BDB6A8', red));
	coat.color.copy(toned('#6A7079', {r: 0, g: red.g}));
	for (const mat of [mortar, ridge, coat]) {
		mat.transparent = op < 0.999;
		mat.opacity = op;
		mat.depthWrite = op >= 0.999;
	}
	const crackK = ramp(t, EV.nokCrack[0], EV.nokCrack[1]);
	const coatK = ramp(t, EV.coat[0], EV.coat[1]);
	const cracks = useMemo(
		() => [
			zig(mortarAt(0.15, NOK.z0), mortarAt(0.7, NOK.z1), 16, 0.5, 21, 1).map((p): V3 => [p[0], p[1], p[2]]),
			zig(mortarAt(0.2, -0.6), mortarAt(0.85, -0.68), 3, 0.02, 22),
			zig(mortarAt(0.1, -1.3), mortarAt(0.9, -1.38), 3, 0.02, 23),
		],
		[],
	);
	// keep crack points on the face: re-project y from the fraction
	const onFace = (pts: V3[]) =>
		pts.map((p): V3 => {
			const f = clamp01((p[1] - NOK_PTS[1][1]) / (NOK_PTS[2][1] - NOK_PTS[1][1]));
			const q = mortarAt(f, p[2]);
			return [q[0] + 0.002, q[1], q[2]];
		});
	const len = NOK.z0 - ZB;
	return (
		<group>
			<Prism pts={NOK_PTS} a={ZB - 0.05} b={0} mat={mortar} cap={mortar} lw={1.4} />
			<mesh position={[0, RIDGE_Y, (ZB - 0.05) / 2]} rotation={[0, 0, Math.PI / 4]} material={ridge} castShadow>
				<boxGeometry args={[0.2, 0.2, -(ZB - 0.05)]} />
				<Edges threshold={15} color={INK} lineWidth={2} />
			</mesh>
			{coatK < 0.02
				? cracks.map((c, i) => {
						const p = cut(onFace(c), crackK);
						return p.length > 1 ? <Line key={i} points={p} color="#141414" lineWidth={2.6} /> : null;
					})
				: null}
			{coatK > 0.01 ? <Prism pts={COAT_PTS} a={-coatK * (len + 0.3)} b={0.002} mat={coat} cap={coat} lw={1.6} /> : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Water: leak paths, drips, stains, bucket
// ---------------------------------------------------------------------------

/** M1: from the cracked tile, under it, down along the usuk, off at DRIP onto the plafon. */
export const PATH1: V3[] = [
	[SRC.x, tileTop(SRC.x) + 0.01, SRC.z],
	[SRC.x + 0.03, yl(SRC.x + 0.03) + UNDER - 0.01, SRC.z],
	[SRC.x + 0.08, usukTop(SRC.x + 0.08) + 0.006, SRC.z],
	[DRIP.x, usukTop(DRIP.x) + 0.006, SRC.z],
	[DRIP.x + 0.01, yl(DRIP.x) + G_H - 0.01, SRC.z],
	[DRIP.x + 0.01, WT - 0.035, SRC.z],
];
/** M4: from the nok crack, down through the roof space onto the plafon (middle of the room). */
const PATH4: V3[] = [NOK_LEAK, [NOK_LEAK[0] + 0.02, tileTop(0.2) - TILE - 0.02, NOK_LEAK[2]], [0.3, WT - 0.035, NOK_LEAK[2]]];
/** M6: over the talang's inner lip, under the eave tile, onto the wall top and down the inner face. */
const PATH6 = (z: number): V3[] => [
	[TALANG.x0 + 0.03, TALANG.y1 + 0.005, z],
	[TALANG.x0 - 0.03, yl(EAVE - 0.1) + UNDER - 0.012, z],
	[X1 - 0.05, usukTop(X1 - 0.05) - 0.03, z],
	[X1 - 0.155, WT - 0.01, z],
	[X1 - 0.156, WT - 0.5, z],
];

/** Leak water: white halo + marching blue dashes, drawn on top so it reads through the roof. */
const WaterLine: React.FC<{pts: V3[]; t: number; width?: number; dash?: number}> = ({pts, t, width = 6, dash}) =>
	pts.length < 2 ? null : (
		<>
			<Line points={pts} color="#FFFFFF" lineWidth={width + 5} transparent opacity={0.9} depthTest={false} renderOrder={10} />
			<Flow pts={pts} t={t} color="#1E88E5" width={width} onTop dash={dash} />
		</>
	);

const Drops: React.FC<{from: V3; to: number; t: number; fx: FX; on: boolean; period?: number; seed?: number}> = ({from, to, t, fx, on, period = 0.45, seed = 0}) => {
	if (!on) return null;
	const h = from[1] - to;
	const fall = Math.sqrt((2 * h) / 9.8);
	return (
		<>
			{[0, 1, 2].map((i) => {
				const ph = ((t + seed * 0.37 + i * period) % (period * 3)) / (period * 3);
				const tt = ph * period * 3;
				if (tt > fall) return null;
				const y = from[1] - 0.5 * 9.8 * tt * tt;
				return (
					<mesh key={i} position={[from[0], y, from[2]]} material={fx.drop} scale={[1, 1.4, 1]} renderOrder={6}>
						<sphereGeometry args={[0.022, 10, 8]} />
					</mesh>
				);
			})}
		</>
	);
};

/** Dark wet stain on a surface; `normal` picks the plane (y: plafon underside, z / x: walls). */
const Stain: React.FC<{at: V3; rx: number; ry: number; k: number; normal: 'down' | '+z' | '-x' | '-z'; fx: FX}> = ({at, rx, ry, k, normal, fx}) => {
	if (k <= 0.01) return null;
	const rot: [number, number, number] = normal === 'down' ? [Math.PI / 2, 0, 0] : normal === '-x' ? [0, -Math.PI / 2, 0] : normal === '-z' ? [0, Math.PI, 0] : [0, 0, 0];
	return (
		<mesh position={at} rotation={rot} scale={[rx * k, ry * k, 1]} material={fx.wet} renderOrder={3}>
			<circleGeometry args={[1, 40]} />
		</mesh>
	);
};

const Bucket: React.FC<{t: number; fx: FX; level: number}> = ({fx, level}) => {
	const blue = useMemo(() => paint('#3E7CC0', undefined, 1, {side: THREE.DoubleSide}), []);
	const h = 0.3;
	return (
		<group position={BUCKET}>
			<mesh position={[0, h / 2, 0]} material={blue} castShadow>
				<cylinderGeometry args={[0.19, 0.15, h, 28, 1, true]} />
				<Outlines thickness={0.01} color={INK} />
			</mesh>
			<mesh position={[0, 0.005, 0]} material={blue}>
				<cylinderGeometry args={[0.15, 0.15, 0.01, 28]} />
			</mesh>
			<mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]} material={blue}>
				<torusGeometry args={[0.19, 0.012, 8, 28]} />
			</mesh>
			{level > 0.02 ? (
				<mesh position={[0, h * level, 0]} rotation={[-Math.PI / 2, 0, 0]} material={fx.water} renderOrder={5}>
					<circleGeometry args={[0.15 + 0.04 * level, 28]} />
				</mesh>
			) : null}
		</group>
	);
};

export const Water: React.FC<{t: number; fx: FX; st: RoofState}> = ({t, fx, st}) => {
	const s = st.s;
	// bucket fills during the hook, keeps catching drips until S1; empty again in the rangkuman
	const level = s === 'recap' || s === 'cta' || s === 'back' ? 0 : 0.35 + 0.45 * ramp(t, 0, SEC.m1[1]);
	const dripOn = t < FIXED.src + 0.4 && s !== 'm3' && s !== 'm5';
	const path1 = s === 'm1' ? tail(PATH1, ramp(t, EV.path[0], EV.path[1])) : s === 's1' && t < FIXED.src ? PATH1 : [];
	const stain1 = (s === 'hook' || s === 'm1' || s === 's1') ? 1 - ramp(t, FIXED.src, FIXED.src + 1.5) : 0;
	const nokOn = s === 'm4' && t >= EV.nokLeak[0];
	const p4 = nokOn ? cut(PATH4, ramp(t, EV.nokLeak[0], EV.nokLeak[0] + 1.2)) : [];
	const talangOn = s === 'm6' && t >= EV.spill[0];
	const spillK = ramp(t, EV.spill[0], EV.spill[0] + 1.4);
	return (
		<group>
			<Bucket t={t} fx={fx} level={level} />
			<Stain at={[DRIP.x, WT - 0.072, DRIP.z]} rx={0.32} ry={0.22} k={stain1} normal="down" fx={fx} />
			<Drops from={[DRIP.x, WT - 0.08, DRIP.z]} to={FL + 0.3 * level} t={t} fx={fx} on={dripOn} />
			<WaterLine pts={path1} t={t} width={8} />
			{s === 'm1' && t >= EV.srcRed ? <Pulse at={[SRC.x, tileTop(SRC.x) + 0.05, SRC.z]} t={t} t0={EV.srcRed} r={0.2} /> : null}
			{s === 'm1' && t >= EV.patchRed && t < EV.srcRed ? <Pulse at={[DRIP.x, tileTop(DRIP.x) + 0.05, DRIP.z]} t={t} t0={EV.patchRed} r={0.2} /> : null}
			{s === 's1' ? <Pulse at={[SRC.x, tileTop(SRC.x) + 0.05, SRC.z]} t={t} t0={EV.ok1} color="#2BB673" r={0.2} /> : null}
			{/* M2: rain finds the gap under the slipped tile */}
			{s === 'm2' && t >= EV.leak2[0] ? (
				<>
					<Drops from={[TILE_ROWS[M2.row][0] + 0.03, yl(TILE_ROWS[M2.row][0]) + UNDER + 0.15, (tileZ(M2.slip)[0] + tileZ(M2.slip)[1]) / 2]} to={usukTop(TILE_ROWS[M2.row][0]) - 0.6} t={t} fx={fx} on period={0.3} />
					<Pulse at={[TILE_ROWS[M2.row][0] + 0.04, tileTop(TILE_ROWS[M2.row][0] + 0.04) + 0.04, (tileZ(M2.slip)[0] + tileZ(M2.slip)[1]) / 2]} t={t} t0={EV.leak2[0]} r={0.16} />
				</>
			) : null}
			{/* M4 */}
			{nokOn ? (
				<>
					<Pulse at={[NOK_LEAK[0] + 0.05, NOK_LEAK[1] + 0.03, NOK_LEAK[2]]} t={t} t0={EV.nokLeak[0]} r={0.16} />
					<Drops from={[NOK_LEAK[0] + 0.03, NOK_LEAK[1] + 0.35, NOK_LEAK[2]]} to={NOK_LEAK[1]} t={t} fx={fx} on period={0.25} />
					<WaterLine pts={p4} t={t} />
				</>
			) : null}
			{/* M6: talang overflow */}
			{talangOn
				? [-0.35, -1.2, -2.1].map((z, i) => {
						const p = cut(PATH6(z), clamp01(spillK * 1.3 - i * 0.15));
						return <WaterLine key={z} pts={p} t={t} width={5} />;
					})
				: null}
			<Stain at={[X1 - 0.156, WT - 0.42, -0.6]} rx={0.5} ry={0.38} k={s === 'm6' ? ramp(t, EV.spill[0] + 0.8, SEC.m6[1]) : 0} normal="-x" fx={fx} />
			<Stain at={[0.3, WT - 0.072, NOK_LEAK[2]]} rx={0.3} ry={0.2} k={s === 'm4' ? ramp(t, EV.nokLeak[0] + 0.9, SEC.m4[1]) : 0} normal="down" fx={fx} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Talang (gutter) + downpipe: leaves (M6), cleaned + flowing to the pipe (S6)
// ---------------------------------------------------------------------------

const LEAVES = (() => {
	const r = mulberry32(61);
	return Array.from({length: 70}, (_, i) => ({
		z: -0.05 - r() * 6.3,
		x: TALANG.x0 + 0.04 + r() * (TALANG.x1 - TALANG.x0 - 0.08),
		y: r(),
		rot: r() * Math.PI,
		s: 0.05 + r() * 0.04,
		c: ['#6F9A4B', '#8A7A3A', '#A0662E', '#5C8540'][i % 4],
	}));
})();

export const Talang: React.FC<{t: number; m: WM; fx: FX}> = ({t, m, fx}) => {
	const mat = useMemo(() => paint('#A9B6BF').clone(), []);
	const red = tone(t, [EV.leaves[0] + 0.3, SEC.m6[1]], EV.ok6);
	mat.color.copy(toned('#A9B6BF', red));
	const leafMats = useMemo(() => ['#6F9A4B', '#8A7A3A', '#A0662E', '#5C8540'].map((c) => paint(c, undefined, 1, {side: THREE.DoubleSide})), []);
	const {x0, x1, y0, y1} = TALANG;
	const w = 0.014;
	const U: Pts = [
		[x0, y1],
		[x0, y0],
		[x1, y0],
		[x1, y1],
		[x1 - w, y1],
		[x1 - w, y0 + w],
		[x0 + w, y0 + w],
		[x0 + w, y1],
	];
	// leaves: there from the start (unseen), shown full in M6, scooped out in S6
	const leafK = t < EV.scoop[0] ? 1 : 1 - ramp(t, EV.scoop[0], EV.scoop[1], (x) => x);
	const s = secAt(t);
	const fill = s === 'm6' ? ramp(t, EV.rise6[0], EV.rise6[1]) : 0;
	const water = s === 'm6' ? 0.35 + 0.65 * fill : s === 's6' && t >= EV.flow6[0] ? 0.25 : 0;
	const flowOn = (s === 's6' && t >= EV.flow6[0]) || s === 'recap';
	const pipeX = (x0 + x1) / 2;
	return (
		<group>
			<Prism pts={U} a={TALANG.z0} b={TALANG.z1} mat={mat} cap={m.white} lw={1.5} />
			{/* end cap at the back + downpipe */}
			<Block min={[x0, y0, TALANG.z0 - 0.012]} max={[x1, y1, TALANG.z0]} mat={mat} />
			<mesh position={[pipeX, y0 / 2, TALANG.pipeZ]} material={mat} castShadow>
				<cylinderGeometry args={[0.045, 0.045, y0, 14]} />
				<Outlines thickness={0.008} color={INK} />
			</mesh>
			{/* brackets */}
			{[-0.3, -1.3, -2.3, -3.3, -4.3, -5.3].map((z) => (
				<Block key={z} min={[x0 - 0.04, y0 - 0.012, z - 0.015]} max={[x1 + 0.005, y0, z + 0.015]} mat={m.steelDark} edges={false} />
			))}
			{water > 0.01 ? <WaterBox min={[x0 + w, y0 + w, TALANG.z0]} max={[x1 - w, y0 + w + (y1 - y0 - w - 0.002) * water, -0.004]} mat={fx.water} /> : null}
			{LEAVES.map((l, i) => {
				if (i / LEAVES.length > leafK) return null;
				const yy = y0 + w + 0.01 + l.y * 0.11 * (0.6 + 0.4 * fill);
				return (
					<mesh key={i} position={[l.x, yy, l.z]} rotation={[-Math.PI / 2 + 0.3 * (l.y - 0.5), 0, l.rot]} material={leafMats[i % 4]} scale={[l.s, l.s * 0.55, 1]}>
						<circleGeometry args={[1, 10]} />
					</mesh>
				);
			})}
			{flowOn ? (
				<>
					<Flow pts={[[pipeX, y0 + 0.03, -0.1], [pipeX, y0 + 0.03, TALANG.pipeZ]]} t={t} color={WATER} width={5} speed={1.6} />
					<Flow pts={[[pipeX + 0.06, y0, TALANG.pipeZ], [pipeX + 0.06, 0.1, TALANG.pipeZ]]} t={t} color={WATER} width={4} speed={2.4} />
				</>
			) : null}
			{s === 's6' && t >= EV.slope6[0] && t < SEC.s6[1] ? (
				<Line points={[[pipeX, y0 + 0.02, -0.15], [pipeX, y0 + 0.02 - 0.0, TALANG.pipeZ + 0.1]]} color="#F2C14E" lineWidth={4} dashed dashSize={0.12} gapSize={0.06} />
			) : null}
			{s === 'm6' && t >= EV.rise6[1] ? <Pulse at={[x0 + 0.02, y1 + 0.05, -0.4]} t={t} t0={EV.rise6[1]} r={0.16} /> : null}
			{s === 's6' ? <Pulse at={[pipeX, y1 + 0.08, -0.4]} t={t} t0={EV.ok6} color="#2BB673" r={0.16} /> : null}
		</group>
	);
};

/** S6: a bamboo-ish ladder leaning on the talang. */
export const Ladder: React.FC<{m: WM}> = ({m}) => {
	const foot = 4.05;
	const top = TALANG.x1 + 0.02;
	const ys = [0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4];
	const xAt = (y: number) => foot + (top - foot) * (y / TALANG.y0);
	return (
		<group>
			{[-1.35, -1.85].map((z) => (
				<mesh key={z} position={[(foot + top) / 2, TALANG.y0 / 2, z]} rotation={[0, 0, Math.atan2(foot - top, TALANG.y0)]} material={m.timber} castShadow>
					<boxGeometry args={[0.05, Math.hypot(foot - top, TALANG.y0), 0.05]} />
					<Edges threshold={15} color={INK} lineWidth={1.4} />
				</mesh>
			))}
			{ys.map((y) => (
				<Block key={y} min={[xAt(y) - 0.02, y - 0.015, -1.85]} max={[xAt(y) + 0.02, y + 0.015, -1.35]} mat={m.timber} />
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Teras samping: lean-to on the right wall, cut at z = 0 (M3/S3 pitch, M5/S5 wall junction)
// ---------------------------------------------------------------------------

export const TerasSamping: React.FC<{t: number; m: WM; fx: FX; st: RoofState}> = ({t, m, fx, st}) => {
	const a = st.pitch;
	const {xw, zb, depth, over, top} = TB;
	const zf = 0;
	const cos = Math.cos(a);
	const sin = Math.sin(a);
	/** Point on the rafter top at slope distance d from the wall, lifted `off` (vertical). */
	const P = (d: number, off = 0): [number, number] => [xw + d * cos, top - d * sin + off];
	const L = (depth + over) / cos;
	const gm = useMemo(() => gentengMats(m), [m]);
	const red3 = tone(t, [EV.angle3, SEC.m3[1]], EV.ok3);
	gm.tile.color.copy(toned('#FFFFFF', red3));
	const rows: [number, number][] = [];
	for (let d = L; d > 0.001; d -= 0.3) rows.push([Math.max(0, d - 0.3), d]);
	const rafterZs = [-0.05, -0.55, -1.05, zb + 0.05];
	const xBeam = xw + depth - 0.08;
	const yBeam = tbY(xBeam, a) - 0.08;
	// junction (M5/S5)
	const yj = top + R_H + TILE;
	const junction = tone(t, [EV.wallRun[0], SEC.m5[1]], EV.ok5);
	const mortar = useMemo(() => paint('#BDB6A8').clone(), []);
	mortar.color.copy(toned('#BDB6A8', junction));
	const flashMat = useMemo(() => paint('#C9D0D6').clone(), []);
	flashMat.color.copy(toned('#C9D0D6', {r: 0, g: junction.g}));
	const flashK = ramp(t, EV.flash[0], EV.flash[1]);
	const sealK = ramp(t, EV.seal[0], EV.seal[1]);
	const chaseK = ramp(t, EV.chase[0], EV.chase[1]);
	const flashed = flashK > 0.01;
	const s = st.s;
	const crackPts = useMemo(() => zig([xw + 0.035, yj + 0.05, zf - 0.02], [xw + 0.04, yj + 0.045, zb + 0.05], 18, 0.025, 41, 1), [xw, yj, zb]);
	const crackK = s === 'm5' ? ramp(t, EV.jointCrack - 0.3, EV.jointCrack + 0.3) : t >= SEC.m5[0] && t < FIXED.flashing ? 1 : 0;
	const runK = s === 'm5' ? ramp(t, EV.wallRun[0], EV.wallRun[1]) : 0;
	const zFl = zf + (zb - zf) * flashK; // flashing slides in from the cut towards the back
	const wood = m.timber;
	return (
		<group>
			{/* wall plate + rafters (cut at z = 0 shows their section) + eave beam + posts */}
			<Block min={[xw, top - 0.16, zb]} max={[xw + 0.08, top - 0.06, zf]} mat={m.timberDark} sectionMat={m.timberDark} />
			{rafterZs.map((z) => (
				<Prism key={z} pts={[P(0, -0.08), P(L, -0.08), P(L), P(0)]} a={z - 0.025} b={Math.min(z + 0.025, zf)} mat={wood} />
			))}
			<Block min={[xBeam - 0.05, yBeam - 0.12, zb]} max={[xBeam + 0.05, yBeam, zf]} mat={m.timberDark} sectionMat={m.timberDark} />
			{[-0.1, zb + 0.08].map((z) => (
				<Block key={z} min={[xBeam - 0.05, 0.12, z - 0.05]} max={[xBeam + 0.05, yBeam - 0.12, Math.min(z + 0.05, zf)]} mat={wood} sectionMat={wood} />
			))}
			{/* reng + genteng courses along z */}
			{rows.map(([d0, d1], i) => (
				<group key={i}>
					<Prism pts={[P(d1 - 0.04), P(d1), P(d1, R_H), P(d1 - 0.04, R_H)]} a={zb} b={zf} mat={m.timberDark} lw={1} />
					<Prism pts={[P(d1, R_H), P(d0, R_H), P(d0, R_H + TILE), P(d1, R_H + TILE)].reverse() as Pts} a={zb - 0.03} b={zf} mat={gm.tile} cap={gm.cap} lw={1.4} />
					<Prism pts={[P(d1, R_H + TILE), P(d1 - 0.035, R_H + TILE), P(d1 - 0.035, R_H + TILE + 0.014), P(d1, R_H + TILE + 0.014)].reverse() as Pts} a={zb - 0.03} b={zf} mat={gm.lip} cap={gm.cap} lw={1} />
				</group>
			))}
			{/* junction with the wall: mortar fillet (M5) or flashing + sealant (S5) */}
			{flashK < 1 ? <Prism pts={[[xw, yj - 0.01], [xw + 0.09, yj - 0.01], [xw, yj + 0.1]]} a={zb - 0.03} b={flashed ? zFl : zf} mat={mortar} lw={1.3} /> : null}
			{crackK > 0.01 && !flashed ? <Line points={cut(crackPts, crackK)} color="#141414" lineWidth={2.6} /> : null}
			{chaseK > 0.01 ? <Block min={[xw, yj + 0.14, zf + (zb - zf) * chaseK]} max={[xw + 0.004, yj + 0.16, zf]} mat={m.black} edges={false} /> : null}
			{flashed ? (
				<group>
					<Block min={[xw + 0.002, yj, zFl]} max={[xw + 0.007, yj + 0.16, zf]} mat={flashMat} sectionMat={flashMat} />
					<Prism pts={[[xw, yj + 0.002], [xw + 0.22 * cos, yj + 0.002 - 0.22 * sin], [xw + 0.22 * cos, yj + 0.008 - 0.22 * sin], [xw, yj + 0.008]].reverse() as Pts} a={zFl} b={zf} mat={flashMat} lw={1.2} />
				</group>
			) : null}
			{sealK > 0.01 ? (
				<mesh position={[xw + 0.012, yj + 0.16, (zb * sealK) / 2]} rotation={[Math.PI / 2, 0, 0]} material={m.white}>
					<cylinderGeometry args={[0.013, 0.013, -zb * sealK, 8]} />
					<Outlines thickness={0.005} color={INK} />
				</mesh>
			) : null}
			{/* M3: rain bounces back up the flat joints (drawn on the cut so it reads) */}
			{s === 'm3' && t >= EV.back3[0]
				? [-0.05, -0.5, -0.95].flatMap((z, i) =>
						rows.slice(1, 4).map(([, d1], j) => {
							const [x, y] = P(d1 - 0.02, R_H + TILE + 0.02);
							return <WaterLine key={`${i}${j}`} pts={[[x + 0.16, y + 0.16, z], [x + 0.02, y + 0.02, z], [x - 0.06, y - 0.02, z], [x - 0.05, y - 0.12, z]]} t={t + i * 0.2} width={4} dash={0.06} />;
						}),
					)
				: null}
			{s === 'm3' && t >= EV.back3[0] ? <Pulse at={[P(rows[2][1])[0], P(rows[2][1])[1] + 0.12, 0.02]} t={t} t0={EV.back3[0]} r={0.16} /> : null}
			{/* M5: rain runs down the wall onto the fillet, through the crack, stain on the inner face */}
			{runK > 0.01
				? [-0.15, -0.55, -0.95].map((z, i) => (
						<WaterLine key={z} pts={cut([[xw + 0.006, WT - 0.05, z], [xw + 0.006, yj + 0.12, z], [xw + 0.03, yj + 0.05, z], [xw - 0.05, yj, z], [xw - 0.15, yj - 0.08, z]], clamp01(runK * 1.3 - i * 0.1))} t={t} width={5} />
					))
				: null}
			{s === 'm5' && t >= EV.jointCrack ? <Pulse at={[xw + 0.05, yj + 0.08, 0.02]} t={t} t0={EV.jointCrack} r={0.14} /> : null}
			<Stain at={[X1 - 0.156, yj - 0.35, -0.6]} rx={0.55} ry={0.4} k={s === 'm5' ? ramp(t, EV.rembes[0], SEC.m5[1]) : 0} normal="-x" fx={fx} />
		</group>
	);
};

/** M3/S3: yellow protractor on the cut face (horizontal reference + arc down to the roof line). */
export const Protractor: React.FC<{a: number}> = ({a}) => {
	const z = 0.02;
	const R = 0.55;
	const arc: V3[] = Array.from({length: 17}, (_, i) => {
		const th = (a * i) / 16;
		return [TB.xw + R * Math.cos(th), TB.top + R_H + TILE + 0.02 - R * Math.sin(th), z];
	});
	const y0 = TB.top + R_H + TILE + 0.02;
	return (
		<group>
			<Line points={[[TB.xw, y0, z], [TB.xw + 0.95, y0, z]]} color="#F2C14E" lineWidth={4} dashed dashSize={0.06} gapSize={0.04} depthTest={false} renderOrder={12} />
			<Line points={arc} color="#F2C14E" lineWidth={6} depthTest={false} renderOrder={12} />
		</group>
	);
};


// ---------------------------------------------------------------------------
// Cakar ayam under every corner column (the front ones show in the soil cut), umpak under the teras posts
// ---------------------------------------------------------------------------

const ZF = 0.003;
const CakarAyam: React.FC<{m: WM; cx: number; cz: number}> = ({m, cx, cz}) => {
	const {half, ped, bottom, sandTop, lkTop, plateTop, pedTop} = FOOT;
	const zc = (z: number) => Math.min(z, ZF);
	return (
		<group>
			<Block min={[cx - half - 0.1, bottom, cz - half - 0.1]} max={[cx + half + 0.1, sandTop, zc(cz + half + 0.1)]} mat={m.sand} sectionMat={m.sand} />
			<Block min={[cx - half - 0.05, sandTop, cz - half - 0.05]} max={[cx + half + 0.05, lkTop, zc(cz + half + 0.05)]} mat={m.concrete} sectionMat={m.section} />
			<Block min={[cx - half, lkTop, cz - half]} max={[cx + half, plateTop, zc(cz + half)]} mat={m.concrete} sectionMat={m.section} />
			<Block min={[cx - ped, plateTop, cz - ped]} max={[cx + ped, pedTop, zc(cz + ped)]} mat={m.concrete} sectionMat={m.section} />
		</group>
	);
};

export const Footings: React.FC<{m: WM}> = ({m}) => (
	<>
		{FOOT_XS.flatMap((x) => [-0.1, HOUSE.z0 + 0.1].map((z) => <CakarAyam key={`${x}${z}`} m={m} cx={x} cz={z} />))}
		{[-0.1, TB.zb + 0.08].map((z) => (
			<Block key={z} min={[TB.xw + TB.depth - 0.2, -0.02, z - 0.12]} max={[TB.xw + TB.depth + 0.04, 0.12, Math.min(z + 0.12, ZF)]} mat={m.concrete} sectionMat={m.section} />
		))}
	</>
);
