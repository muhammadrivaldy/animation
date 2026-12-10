// from animation-bank: menara-toa v1 — do not edit here; update it in the bank (update_asset)
/**
 * Menara TOA — the outdoor speaker tower of an Indonesian masjid / musholla, local space, ground at y = 0,
 * tower axis on the origin, front (+z) is where the door / climbing side faces.
 *
 * Three common styles (prop `style`):
 *  - "menara": concrete minaret — stone plinth, base room with the amplifier rack, tapered round shaft
 *    with slit windows, corbelled balcony with railing, open lantern, small onion dome + crescent.
 *    Inside: tangga monyet (steel ladder) and the speaker cable running up.
 *  - "tiang": galvanised steel pipe pole in three stepped sections on a concrete pedestal with base
 *    plate, anchor bolts and gussets, climbing pegs, junction box, lightning rod.
 *  - "rangka": triangular steel lattice tower with zig-zag bracing, step bolts, top platform + mast.
 * TOA reflex horn speakers (1–6) sit at the top on brackets; `sound` shows rings leaving the horns.
 *
 * Cutaway (prop `cutaway`, 0..1): a vertical section sweeps in from the front to the axis. Round parts
 * are cut exactly (surfaces of revolution clipped at the plane, with section faces), boxes and bars are
 * clipped too. With `foundation` on, the footing below ground and the soil around it are shown and cut.
 */
import React, {createContext, useContext, useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Outlines} from '@react-three/drei';
import {INK} from '../lib/ToonMaterial';
import {type V3, boxFromBounds, worldUV} from '../lib/geometry';
import {TEX} from '../lib/textures';
import {type WM, paint, wallPaint} from '../mats';

// ===========================================================================
// Cut + transform contexts (keep box: y <= keep.y, z <= keep.z)
// ===========================================================================

const BIG = 1e6;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = THREE.MathUtils.lerp;
const q3 = (v: number) => Math.round(v * 1000) / 1000;

type Keep = {y: number; z: number};
const KeepCtx = createContext<Keep>({y: BIG, z: BIG});
type Xf = {o: V3; r: number};
const XfCtx = createContext<Xf>({o: [0, 0, 0], r: 0});
const rotP = (r: number, p: V3): V3 => {
	const rr = ((r % 4) + 4) % 4;
	const [x, y, z] = p;
	return rr === 0 ? [x, y, z] : rr === 1 ? [z, y, -x] : rr === 2 ? [-x, y, -z] : [-z, y, x];
};
const apply = (xf: Xf, p: V3): V3 => {
	const q = rotP(xf.r, p);
	return [xf.o[0] + q[0], xf.o[1] + q[1], xf.o[2] + q[2]];
};

/** Clipped box (local min/max). Faces on the cut get the section material. */
const CB: React.FC<{min: V3; max: V3; mat: THREE.Material; sec?: THREE.Material; edges?: boolean; uv?: number; lw?: number}> = ({
	min,
	max,
	mat,
	sec,
	edges = true,
	uv = 1,
	lw = 1.3,
}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const a = apply(xf, min);
	const b = apply(xf, max);
	const lo: V3 = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])];
	const hi: V3 = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])];
	const cy = hi[1] > k.y;
	const cz = hi[2] > k.z;
	const top = cy ? k.y : hi[1];
	const front = cz ? k.z : hi[2];
	const ok = top > lo[1] + 1e-4 && front > lo[2] + 1e-4;
	const key = `${lo.join(',')}|${hi[0]}|${top}|${front}|${uv}|${ok}`;
	const geo = useMemo(() => (ok ? worldUV(boxFromBounds(lo, [hi[0], top, front]), uv) : null), [key]); // eslint-disable-line react-hooks/exhaustive-deps
	const mats = useMemo(() => [mat, mat, cy ? (sec ?? mat) : mat, mat, cz ? (sec ?? mat) : mat, mat], [mat, sec, cy, cz]);
	if (!geo) return null;
	return (
		<mesh geometry={geo} material={mats} castShadow receiveShadow>
			{edges ? <Edges threshold={15} color={INK} lineWidth={lw} /> : null}
		</mesh>
	);
};

/** Show children at local point p while p is inside the keep box. */
const At: React.FC<{p: V3; rot?: number; children: React.ReactNode}> = ({p, rot = 0, children}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const w = apply(xf, p);
	if (w[1] > k.y + 1e-4 || w[2] > k.z + 1e-4) return null;
	return (
		<group position={w} rotation={[0, (xf.r * Math.PI) / 2 + rot, 0]}>
			{children}
		</group>
	);
};

/** Round bar a -> b (local), clipped to the keep box. */
const Rod: React.FC<{a: V3; b: V3; r: number; mat: THREE.Material; ol?: number; seg?: number}> = ({a, b, r, mat, ol = 0.003, seg = 8}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	let wa = apply(xf, a);
	let wb = apply(xf, b);
	const inK = (p: V3) => p[1] <= k.y + 1e-4 && p[2] <= k.z + 1e-4;
	if (!inK(wa) && inK(wb)) [wa, wb] = [wb, wa];
	if (!inK(wa)) return null;
	let tm = 1;
	if (wb[1] > k.y + 1e-6 && wb[1] - wa[1] > 1e-6) tm = Math.min(tm, Math.max(0, (k.y - wa[1]) / (wb[1] - wa[1])));
	if (wb[2] > k.z + 1e-6 && wb[2] - wa[2] > 1e-6) tm = Math.min(tm, Math.max(0, (k.z - wa[2]) / (wb[2] - wa[2])));
	const d = new THREE.Vector3(wb[0] - wa[0], wb[1] - wa[1], wb[2] - wa[2]).multiplyScalar(tm);
	const len = d.length();
	if (len < 0.004) return null;
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
	return (
		<mesh position={[wa[0] + d.x / 2, wa[1] + d.y / 2, wa[2] + d.z / 2]} quaternion={q} material={mat} castShadow>
			<cylinderGeometry args={[r, r, len, seg]} />
			{ol > 0 ? <Outlines thickness={ol} color={INK} /> : null}
		</mesh>
	);
};

// ===========================================================================
// Surface of revolution, cut exactly by the keep box.
// The profile is a closed polygon in (r, y), counter-clockwise; the third number of each point is the
// material index of the edge from that point to the next. Rings beyond the cut are trimmed, the plane
// z = keep.z gets a section face, and y = keep.y caps are added with the section material.
// ===========================================================================

type PP = [number, number] | [number, number, number];
type Pt = {r: number; y: number; m: number};

const clipHalf = (pts: Pt[], f: (p: Pt) => number, cutM: number): Pt[] => {
	const out: Pt[] = [];
	const n = pts.length;
	for (let i = 0; i < n; i++) {
		const a = pts[i];
		const b = pts[(i + 1) % n];
		const fa = f(a);
		const fb = f(b);
		if (fa >= 0) out.push({...a});
		if (fa >= 0 !== fb >= 0) {
			const t = fa / (fa - fb);
			out.push({r: a.r + (b.r - a.r) * t, y: a.y + (b.y - a.y) * t, m: fa >= 0 ? cutM : a.m});
		}
	}
	return out;
};

const revGeo = (P: Pt[], kz: number, seg: number, secM: number) => {
	const buckets = new Map<number, {p: number[]; n: number[]; u: number[]}>();
	const bucket = (mi: number) => {
		let b = buckets.get(mi);
		if (!b) {
			b = {p: [], n: [], u: []};
			buckets.set(mi, b);
		}
		return b;
	};
	const tri = (mi: number, v: V3[], nv: V3[], uv: [number, number][]) => {
		const e1 = new THREE.Vector3(v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]);
		const e2 = new THREE.Vector3(v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]);
		const c = e1.cross(e2);
		if (c.lengthSq() < 1e-14) return;
		const avg = nv[0][0] + nv[1][0] + nv[2][0];
		const dot = c.x * avg + c.y * (nv[0][1] + nv[1][1] + nv[2][1]) + c.z * (nv[0][2] + nv[1][2] + nv[2][2]);
		const order = dot >= 0 ? [0, 1, 2] : [0, 2, 1];
		const b = bucket(mi);
		for (const i of order) {
			b.p.push(...v[i]);
			b.n.push(...nv[i]);
			b.u.push(...uv[i]);
		}
	};
	const n = P.length;
	const en = P.map((a, i) => {
		const b = P[(i + 1) % n];
		const dr = b.r - a.r;
		const dy = b.y - a.y;
		const l = Math.hypot(dr, dy) || 1;
		return [dy / l, -dr / l] as [number, number];
	});
	const cosS = Math.cos((40 * Math.PI) / 180);
	const blend = (a: [number, number], b: [number, number]): [number, number] => {
		if (a[0] * b[0] + a[1] * b[1] < cosS) return b;
		const x = a[0] + b[0];
		const y = a[1] + b[1];
		const l = Math.hypot(x, y) || 1;
		return [x / l, y / l];
	};
	const ring = (r: number): [number, number] | null => {
		if (kz >= r - 1e-9) return [0, Math.PI * 2];
		if (kz <= -r) return null;
		const t0 = Math.acos(kz / r);
		return [t0, Math.PI * 2 - t0];
	};
	for (let i = 0; i < n; i++) {
		const a = P[i];
		const b = P[(i + 1) % n];
		if (a.r < 1e-6 && b.r < 1e-6) continue;
		if (Math.hypot(b.r - a.r, b.y - a.y) < 1e-6) continue;
		const e = en[i];
		const na = blend(en[(i - 1 + n) % n], e);
		const nbRaw = blend(en[(i + 1) % n], e);
		const ta = ring(a.r);
		const tb = ring(b.r);
		if (!ta && !tb) continue;
		const A = ta ?? tb!;
		const Bt = tb ?? ta!;
		for (let j = 0; j < seg; j++) {
			const u0 = j / seg;
			const u1 = (j + 1) / seg;
			const angA0 = A[0] + u0 * (A[1] - A[0]);
			const angA1 = A[0] + u1 * (A[1] - A[0]);
			const angB0 = Bt[0] + u0 * (Bt[1] - Bt[0]);
			const angB1 = Bt[0] + u1 * (Bt[1] - Bt[0]);
			const pt = (r: number, y: number, ok: boolean, t: number): V3 => (ok ? [r * Math.sin(t), y, r * Math.cos(t)] : [0, y, kz]);
			const nn = (nv: [number, number], t: number): V3 => [nv[0] * Math.sin(t), nv[1], nv[0] * Math.cos(t)];
			const a0 = pt(a.r, a.y, !!ta, angA0);
			const a1 = pt(a.r, a.y, !!ta, angA1);
			const b0 = pt(b.r, b.y, !!tb, angB0);
			const b1 = pt(b.r, b.y, !!tb, angB1);
			const na0 = nn(na, angA0);
			const na1 = nn(na, angA1);
			const nb0 = nn(nbRaw, angB0);
			const nb1 = nn(nbRaw, angB1);
			const uv = (r: number, t: number, y: number): [number, number] => [t * Math.max(r, 0.05), y];
			tri(a.m, [a0, a1, b1], [na0, na1, nb1], [uv(a.r, angA0, a.y), uv(a.r, angA1, a.y), uv(b.r, angB1, b.y)]);
			tri(a.m, [a0, b1, b0], [na0, nb1, nb0], [uv(a.r, angA0, a.y), uv(b.r, angB1, b.y), uv(b.r, angB0, b.y)]);
		}
	}
	// section face on z = kz
	const rmax = Math.max(...P.map((p) => p.r));
	if (kz < rmax) {
		const az = Math.abs(kz);
		const dense: Pt[] = [];
		for (let i = 0; i < n; i++) {
			const a = P[i];
			const b = P[(i + 1) % n];
			const k = 6;
			for (let s = 0; s < k; s++) dense.push({r: a.r + ((b.r - a.r) * s) / k, y: a.y + ((b.y - a.y) * s) / k, m: 0});
		}
		const cl = clipHalf(dense, (p) => p.r - az, 0);
		const pts: THREE.Vector2[] = [];
		for (const p of cl) {
			const v = new THREE.Vector2(Math.sqrt(Math.max(0, p.r * p.r - kz * kz)), p.y);
			if (!pts.length || pts[pts.length - 1].distanceTo(v) > 1e-5) pts.push(v);
		}
		if (pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-5) pts.pop();
		if (pts.length >= 3) {
			const tris = THREE.ShapeUtils.triangulateShape(pts, []);
			const nz: V3 = [0, 0, 1];
			for (const t of tris) {
				for (const side of [1, -1]) {
					const v = t.map((i) => [side * pts[i].x, pts[i].y, kz] as V3);
					tri(secM, v, [nz, nz, nz], t.map((i) => [side * pts[i].x, pts[i].y] as [number, number]));
				}
			}
		}
	}
	const g = new THREE.BufferGeometry();
	const pos: number[] = [];
	const nor: number[] = [];
	const uvs: number[] = [];
	[...buckets.keys()]
		.sort((x, y) => x - y)
		.forEach((mi) => {
			const b = buckets.get(mi)!;
			g.addGroup(pos.length / 3, b.p.length / 3, mi);
			pos.push(...b.p);
			nor.push(...b.n);
			uvs.push(...b.u);
		});
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
	return g;
};

const Rev: React.FC<{p: V3; prof: PP[]; mats: THREE.Material[]; sec?: THREE.Material; seg?: number; edges?: boolean; lw?: number}> = ({
	p,
	prof,
	mats,
	sec,
	seg = 28,
	edges = true,
	lw = 1.3,
}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const w = apply(xf, p);
	const kz = k.z >= BIG / 2 ? BIG : q3(k.z - w[2]);
	const ky = k.y >= BIG / 2 ? BIG : q3(k.y - w[1]);
	const secM = mats.length;
	const sig = JSON.stringify(prof);
	const geo = useMemo(() => {
		let pts: Pt[] = prof.map((v) => ({r: v[0], y: v[1], m: v[2] ?? 0}));
		let area = 0;
		for (let i = 0; i < pts.length; i++) {
			const a = pts[i];
			const b = pts[(i + 1) % pts.length];
			area += a.r * b.y - b.r * a.y;
		}
		if (area < 0) {
			const old = pts;
			const nn = old.length;
			pts = old.map((_, i) => ({...old[nn - 1 - i], m: old[(2 * nn - 2 - i) % nn].m}));
		}
		if (ky < BIG / 2) pts = clipHalf(pts, (v) => ky - v.y, secM);
		if (pts.length < 3) return null;
		const rmax = Math.max(...pts.map((v) => v.r));
		if (kz <= -rmax) return null;
		return revGeo(pts, kz >= rmax ? BIG : kz, seg, secM);
	}, [sig, kz, ky, seg, secM]); // eslint-disable-line react-hooks/exhaustive-deps
	const all = useMemo(() => [...mats, sec ?? mats[0]], [mats, sec]);
	if (!geo) return null;
	return (
		<mesh geometry={geo} material={all} position={w} castShadow receiveShadow>
			{edges ? <Edges threshold={28} color={INK} lineWidth={lw} /> : null}
		</mesh>
	);
};

/** Profile helpers. */
const ring = (r0: number, r1: number, y0: number, y1: number, m = 0): PP[] => [
	[r0, y0, m],
	[r1, y0, m],
	[r1, y1, m],
	[r0, y1, m],
];
const ballPts = (r: number, cy: number, n = 8, m = 0): PP[] => {
	const out: PP[] = [];
	for (let i = 0; i <= n; i++) {
		const a = -Math.PI / 2 + (Math.PI * i) / n;
		out.push([Math.max(0.004, r * Math.cos(a)), cy + r * Math.sin(a), m]);
	}
	return out;
};
/** Onion dome outer points from (r0, y0) to the tip at height h (solid, closed on the axis). */
const onion = (r0: number, y0: number, h: number, m = 0, n = 22): PP[] => {
	const out: PP[] = [[0, y0, m]];
	for (let i = 0; i <= n; i++) {
		const s = i / n;
		const g = Math.pow(1 - s, 0.7) * (1 + 1.6 * s);
		out.push([Math.max(0, r0 * g), y0 + s * h, m]);
	}
	return out;
};

/** Box minus box -> up to 6 boxes (to keep the soil block from overlapping the footing). */
type BB = [V3, V3];
const boxMinus = (a: BB, b: BB): BB[] => {
	const [amin, amax] = a;
	const [bmin, bmax] = b;
	for (let i = 0; i < 3; i++) if (bmin[i] >= amax[i] || bmax[i] <= amin[i]) return [a];
	const out: BB[] = [];
	const lo: V3 = [...amin];
	const hi: V3 = [...amax];
	for (let i = 0; i < 3; i++) {
		if (bmin[i] > lo[i]) {
			const h2: V3 = [...hi];
			h2[i] = bmin[i];
			out.push([[...lo], h2]);
			lo[i] = bmin[i];
		}
		if (bmax[i] < hi[i]) {
			const l2: V3 = [...lo];
			l2[i] = bmax[i];
			out.push([l2, [...hi]]);
			hi[i] = bmax[i];
		}
	}
	return out;
};
const soilAround = (block: BB, holes: BB[]) => holes.reduce<BB[]>((acc, h) => acc.flatMap((b) => boxMinus(b, h)), [block]);

// ===========================================================================
// Materials
// ===========================================================================

const hardTex = () => TEX.hard();
const keramikTex = () => TEX.keramik();

const makeTM = (m: WM, wallColor: string, domeColor: string, poleColor: string) => ({
	wall: wallPaint(wallColor),
	int: wallPaint('#E9E4D8'),
	stone: paint('#8E8578', hardTex, 2.4),
	keramik: paint('#E8E2D6', keramikTex, 2),
	trim: m.white,
	gold: paint('#D9B44A'),
	dome: paint(domeColor),
	secConc: m.section,
	secBrick: m.brickSection,
	soil: m.clay,
	concrete: m.concrete,
	steel: paint(poleColor),
	stripe: paint('#F4F2EC'),
	galv: paint('#B9BEC3'),
	steelDark: m.steelDark,
	rebar: paint('#7A5A44'),
	black: m.black,
	cable: paint('#1F2022'),
	wood: m.timberDark,
	frame: m.frameBrown,
	glassDark: m.glassDark,
	lamp: m.lamp,
	red: paint('#D2473B'),
	led: paint('#59E07A'),
	horn: paint('#ECEAE3'),
	hornIn: paint('#45484C', undefined, 1, {side: THREE.BackSide}),
	driver: paint('#C9CBC6'),
});
type TM = ReturnType<typeof makeTM>;

// ===========================================================================
// TOA reflex horn (local +z = where it points); origin = bracket point behind the driver.
// ===========================================================================

let hornGeoCache: THREE.LatheGeometry | null = null;
const hornGeo = () => {
	if (hornGeoCache) return hornGeoCache;
	const pts: THREE.Vector2[] = [];
	for (let i = 0; i <= 16; i++) {
		const s = i / 16;
		pts.push(new THREE.Vector2(0.05 + 0.15 * Math.pow(s, 2.3), s * 0.42));
	}
	pts.push(new THREE.Vector2(0.215, 0.425));
	hornGeoCache = new THREE.LatheGeometry(pts, 28);
	return hornGeoCache;
};

const Horn: React.FC<{tm: TM; p: V3; yaw: number; pitch?: number; sound: number; t: number; phase?: number}> = ({tm, p, yaw, pitch = 0.2, sound, t, phase = 0}) => {
	const rings = useMemo(() => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({color: '#F6E7A8', transparent: true, depthWrite: false, side: THREE.DoubleSide})), []);
	return (
		<At p={p} rot={yaw}>
			<group rotation={[pitch, 0, 0]}>
				{/* bracket: U strap + bolt */}
				<mesh position={[0, -0.02, 0.17]} material={tm.steelDark}>
					<boxGeometry args={[0.26, 0.02, 0.04]} />
					<Outlines thickness={0.003} color={INK} />
				</mesh>
				{[-1, 1].map((s) => (
					<mesh key={s} position={[s * 0.12, 0.03, 0.17]} material={tm.steelDark}>
						<boxGeometry args={[0.02, 0.1, 0.04]} />
					</mesh>
				))}
				{/* driver unit */}
				<mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]} material={tm.driver} castShadow>
					<cylinderGeometry args={[0.085, 0.075, 0.18, 20]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
				<mesh position={[0, 0, 0.005]} rotation={[Math.PI / 2, 0, 0]} material={tm.steelDark}>
					<cylinderGeometry args={[0.05, 0.05, 0.02, 16]} />
				</mesh>
				{/* bell */}
				<group position={[0, 0, 0.19]} rotation={[Math.PI / 2, 0, 0]}>
					<mesh geometry={hornGeo()} material={tm.horn} castShadow>
						<Outlines thickness={0.005} color={INK} />
					</mesh>
					<mesh geometry={hornGeo()} material={tm.hornIn} />
				</group>
				{/* sound rings */}
				{sound > 0.01
					? [0, 1, 2].map((i) => {
							const f = (((t * 0.9 + i / 3 + phase) % 1) + 1) % 1;
							rings[i].opacity = sound * 0.75 * (1 - f);
							return (
								<mesh key={i} position={[0, -f * 0.35, 0.65 + f * 1.8]} material={rings[i]}>
									<torusGeometry args={[0.22 + f * 0.7, 0.012 + f * 0.012, 6, 36, Math.PI * 1.2]} />
								</mesh>
							);
						})
					: null}
			</group>
		</At>
	);
};

const hornAngles = (n: number, off: number) => Array.from({length: n}, (_, i) => off + (Math.PI * 2 * i) / n);

// ===========================================================================
// Footings (below ground, only with `foundation`)
// ===========================================================================

const Footing: React.FC<{tm: TM; boxes: BB[]; soil: BB; bars?: {y: number; x: [number, number]; z: [number, number]; step: number}[]}> = ({tm, boxes, soil, bars = []}) => (
	<>
		{soilAround(soil, boxes).map(([a, b], i) => (
			<CB key={`s${i}`} min={a} max={b} mat={tm.soil} sec={tm.soil} edges={false} />
		))}
		{boxes.map(([a, b], i) => (
			<CB key={`f${i}`} min={a} max={b} mat={tm.concrete} sec={tm.secConc} />
		))}
		{bars.flatMap((bb, j) => {
			const out: React.ReactNode[] = [];
			for (let x = bb.x[0]; x <= bb.x[1] + 1e-6; x += bb.step) out.push(<Rod key={`bx${j}-${x}`} a={[x, bb.y, bb.z[0]]} b={[x, bb.y, bb.z[1]]} r={0.008} mat={tm.rebar} ol={0} />);
			for (let z = bb.z[0]; z <= bb.z[1] + 1e-6; z += bb.step) out.push(<Rod key={`bz${j}-${z}`} a={[bb.x[0], bb.y + 0.016, z]} b={[bb.x[1], bb.y + 0.016, z]} r={0.008} mat={tm.rebar} ol={0} />);
			return out;
		})}
	</>
);

// ===========================================================================
// Style 1: concrete minaret
// ===========================================================================

const Menara: React.FC<{tm: TM; H: number; n: number; sound: number; t: number; foundation: boolean}> = ({tm, H, n, sound, t, foundation}) => {
	const Hs = Math.max(3.6, H - 3.85); // top of the shaft = balcony floor level
	const Hu = Hs + 1.9; // underside of the lantern ring
	const rAt = (y: number) => lerp(0.56, 0.47, (y - 2.35) / (Hs - 2.35));
	const slits: [number, number][] = [];
	for (let y = 3.3, i = 0; y < Hs - 0.9; y += 1.15, i++) slits.push([y, (i % 2) * (Math.PI / 2)]);
	const rungs: number[] = [];
	for (let y = 0.6; y < Hs; y += 0.3) rungs.push(y);
	const posts = hornAngles(16, 0);
	const cols = hornAngles(6, Math.PI / 6);
	return (
		<>
			{foundation ? (
				<Footing
					tm={tm}
					soil={[[-1.7, -1.7, -1.7], [1.7, -0.004, 1.7]]}
					boxes={[
						[[-1.25, -1.7, -1.25], [1.25, -1.6, 1.25]],
						[[-1.15, -1.6, -1.15], [1.15, -1.25, 1.15]],
						[[-0.78, -1.25, -0.78], [0.78, 0, 0.78]],
					]}
					bars={[{y: -1.53, x: [-1.05, 1.05], z: [-1.05, 1.05], step: 0.15}]}
				/>
			) : null}
			{/* plinth + front step */}
			<CB min={[-0.8, 0, -0.8]} max={[0.8, 0.3, 0.8]} mat={tm.stone} sec={tm.secConc} />
			<CB min={[-0.42, 0, 0.8]} max={[0.42, 0.15, 1.08]} mat={tm.stone} sec={tm.secConc} />
			{/* base room */}
			<CB min={[-0.5, 0.3, -0.5]} max={[0.5, 0.32, 0.5]} mat={tm.keramik} sec={tm.trim} edges={false} />
			<CB min={[-0.65, 0.3, -0.65]} max={[0.65, 2.2, -0.5]} mat={tm.wall} sec={tm.secBrick} />
			<CB min={[-0.65, 0.3, -0.5]} max={[-0.5, 2.2, 0.5]} mat={tm.wall} sec={tm.secBrick} />
			<CB min={[0.5, 0.3, -0.5]} max={[0.65, 2.2, 0.5]} mat={tm.wall} sec={tm.secBrick} />
			<CB min={[-0.65, 0.3, 0.5]} max={[-0.33, 2.2, 0.65]} mat={tm.wall} sec={tm.secBrick} />
			<CB min={[0.33, 0.3, 0.5]} max={[0.65, 2.2, 0.65]} mat={tm.wall} sec={tm.secBrick} />
			<CB min={[-0.33, 1.95, 0.5]} max={[0.33, 2.2, 0.65]} mat={tm.wall} sec={tm.secConc} />
			{[
				[[0.65, 2.02, -0.67], [0.67, 2.12, 0.67]],
				[[-0.67, 2.02, -0.67], [-0.65, 2.12, 0.67]],
				[[-0.65, 2.02, 0.65], [0.65, 2.12, 0.67]],
				[[-0.65, 2.02, -0.67], [0.65, 2.12, -0.65]],
			].map(([a, b], i) => (
				<CB key={`gb${i}`} min={a as V3} max={b as V3} mat={tm.gold} edges={false} />
			))}
			{/* slab over the base room, with the ladder hatch */}
			<CB min={[-0.73, 2.2, -0.73]} max={[0.73, 2.35, -0.28]} mat={tm.trim} sec={tm.secConc} />
			<CB min={[-0.73, 2.2, 0.28]} max={[0.73, 2.35, 0.73]} mat={tm.trim} sec={tm.secConc} />
			<CB min={[-0.73, 2.2, -0.28]} max={[-0.28, 2.35, 0.28]} mat={tm.trim} sec={tm.secConc} />
			<CB min={[0.28, 2.2, -0.28]} max={[0.73, 2.35, 0.28]} mat={tm.trim} sec={tm.secConc} />
			{/* door */}
			<CB min={[-0.33, 0.32, 0.55]} max={[-0.29, 1.95, 0.62]} mat={tm.frame} />
			<CB min={[0.29, 0.32, 0.55]} max={[0.33, 1.95, 0.62]} mat={tm.frame} />
			<CB min={[-0.29, 1.91, 0.55]} max={[0.29, 1.95, 0.62]} mat={tm.frame} />
			<CB min={[-0.285, 0.33, 0.57]} max={[0.285, 1.905, 0.6]} mat={tm.wood} />
			<CB min={[-0.22, 0.5, 0.6]} max={[0.22, 1.05, 0.612]} mat={tm.wood} lw={0.9} />
			<CB min={[-0.22, 1.2, 0.6]} max={[0.22, 1.8, 0.612]} mat={tm.wood} lw={0.9} />
			<CB min={[0.2, 1.08, 0.6]} max={[0.24, 1.12, 0.66]} mat={tm.gold} edges={false} />
			{/* amplifier rack inside + wall light */}
			<CB min={[-0.3, 0.32, -0.5]} max={[0.15, 1.35, -0.18]} mat={tm.black} sec={tm.steelDark} />
			{[0.55, 0.8, 1.05].map((y) => (
				<CB key={y} min={[-0.27, y, -0.18]} max={[0.12, y + 0.18, -0.17]} mat={tm.steelDark} edges={false} />
			))}
			{[0.62, 0.87, 1.12].map((y) => (
				<CB key={`l${y}`} min={[0.05, y + 0.06, -0.17]} max={[0.08, y + 0.09, -0.16]} mat={tm.led} edges={false} />
			))}
			<Rod a={[0.1, 1.35, -0.3]} b={[0.25, 1.35, -0.3]} r={0.012} mat={tm.cable} ol={0} />
			<Rod a={[0.25, 1.35, -0.3]} b={[0.25, 1.35, -0.12]} r={0.012} mat={tm.cable} ol={0} />
			{/* shaft: tapered hollow cylinder */}
			<Rev
				p={[0, 0, 0]}
				prof={[
					[0.44, 2.35, 0],
					[0.56, 2.35, 0],
					[0.47, Hs, 0],
					[0.35, Hs, 1],
				]}
				mats={[tm.wall, tm.int]}
				sec={tm.secConc}
			/>
			{[2.35, (2.35 + Hs) / 2, Hs - 0.62].map((y) => (
				<Rev key={y} p={[0, 0, 0]} prof={ring(rAt(y) - 0.02, rAt(y) + 0.03, y, y + 0.09)} mats={[tm.gold]} sec={tm.secConc} lw={1} />
			))}
			{slits.flatMap(([y, a0]) =>
				[0, 1, 2, 3].map((i) => {
					const a = a0 + (i * Math.PI) / 2;
					const r = rAt(y) + 0.004;
					return (
						<At key={`${y}-${i}`} p={[r * Math.sin(a), y, r * Math.cos(a)]} rot={a}>
							<mesh position={[0, 0.2, 0]} material={tm.glassDark}>
								<boxGeometry args={[0.1, 0.4, 0.02]} />
								<Outlines thickness={0.004} color={INK} />
							</mesh>
							<mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} material={tm.glassDark}>
								<cylinderGeometry args={[0.05, 0.05, 0.02, 12, 1, false, -Math.PI / 2, Math.PI]} />
							</mesh>
						</At>
					);
				}),
			)}
			{/* tangga monyet + cable inside */}
			<Rod a={[-0.16, 0.32, -0.27]} b={[-0.16, Hs + 0.9, -0.27]} r={0.016} mat={tm.steelDark} ol={0.002} />
			<Rod a={[0.16, 0.32, -0.27]} b={[0.16, Hs + 0.9, -0.27]} r={0.016} mat={tm.steelDark} ol={0.002} />
			{rungs.map((y) => (
				<Rod key={y} a={[-0.16, y, -0.27]} b={[0.16, y, -0.27]} r={0.011} mat={tm.steelDark} ol={0} />
			))}
			<Rod a={[0.25, 1.35, -0.12]} b={[0.25, Hu - 0.2, -0.12]} r={0.012} mat={tm.cable} ol={0} />
			{/* corbelled balcony */}
			<Rev
				p={[0, 0, 0]}
				prof={[
					[0.36, Hs, 0],
					[0.44, Hs - 0.5, 1],
					[0.5, Hs - 0.5, 0],
					[1.02, Hs - 0.02, 2],
					[1.02, Hs + 0.15, 3],
					[0.36, Hs + 0.15, 4],
				]}
				mats={[tm.wall, tm.trim, tm.gold, tm.keramik, tm.int]}
				sec={tm.secConc}
			/>
			{posts.map((a) => (
				<Rod key={a} a={[0.95 * Math.sin(a), Hs + 0.15, 0.95 * Math.cos(a)]} b={[0.95 * Math.sin(a), Hs + 1.0, 0.95 * Math.cos(a)]} r={0.018} mat={tm.dome} ol={0.002} />
			))}
			<Rev p={[0, 0, 0]} prof={ring(0.92, 0.98, Hs + 0.98, Hs + 1.04)} mats={[tm.dome]} sec={tm.steelDark} lw={1} />
			<Rev p={[0, 0, 0]} prof={ring(0.935, 0.965, Hs + 0.55, Hs + 0.58)} mats={[tm.dome]} sec={tm.steelDark} lw={0.8} />
			{/* open lantern */}
			{cols.map((a) => (
				<Rod key={a} a={[0.4 * Math.sin(a), Hs + 0.15, 0.4 * Math.cos(a)]} b={[0.4 * Math.sin(a), Hu, 0.4 * Math.cos(a)]} r={0.055} mat={tm.wall} ol={0.004} seg={12} />
			))}
			<At p={[0, Hu - 0.12, 0]}>
				<mesh material={tm.lamp}>
					<sphereGeometry args={[0.07, 12, 8]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
			</At>
			<Rev
				p={[0, 0, 0]}
				prof={[
					[0, Hu, 0],
					[0.55, Hu, 1],
					[0.6, Hu + 0.06, 1],
					[0.6, Hu + 0.15, 0],
					[0, Hu + 0.15, 0],
				]}
				mats={[tm.trim, tm.gold]}
				sec={tm.secConc}
			/>
			{/* dome + mustaka */}
			<Rev p={[0, 0, 0]} prof={onion(0.52, Hu + 0.15, 1.05)} mats={[tm.dome]} sec={tm.secConc} seg={32} />
			<Rev
				p={[0, 0, 0]}
				prof={[[0, Hu + 1.15, 0], [0.035, Hu + 1.15, 0], [0.035, Hu + 1.25, 0], ...ballPts(0.08, Hu + 1.33), [0.025, Hu + 1.43, 0], ...ballPts(0.05, Hu + 1.5), [0.012, Hu + 1.6, 0], [0, Hu + 1.62, 0]]}
				mats={[tm.gold]}
				sec={tm.gold}
				seg={20}
				lw={0.9}
			/>
			<At p={[0, Hu + 1.82, 0]}>
				<mesh rotation={[0, 0, -1.15 * Math.PI]} material={tm.gold}>
					<torusGeometry args={[0.15, 0.03, 8, 28, Math.PI * 1.3]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
			</At>
			{/* speakers around the lantern */}
			{hornAngles(n, n === 4 ? Math.PI / 4 : 0).map((a, i) => (
				<React.Fragment key={i}>
					<Rod a={[0.4 * Math.sin(a), Hu - 0.3, 0.4 * Math.cos(a)]} b={[0.6 * Math.sin(a), Hu - 0.3, 0.6 * Math.cos(a)]} r={0.02} mat={tm.steelDark} />
					<Horn tm={tm} p={[0.6 * Math.sin(a), Hu - 0.28, 0.6 * Math.cos(a)]} yaw={a} sound={sound} t={t} phase={i * 0.17} />
				</React.Fragment>
			))}
		</>
	);
};

// ===========================================================================
// Style 2: steel pipe pole
// ===========================================================================

const Tiang: React.FC<{tm: TM; H: number; n: number; sound: number; t: number; foundation: boolean; stripes: boolean}> = ({tm, H, n, sound, t, foundation, stripes}) => {
	const y0 = 0.47;
	const y1 = Math.max(2.5, H * 0.45);
	const y2 = Math.max(y1 + 1.5, H * 0.78);
	const y3 = H - 0.2;
	const rAt = (y: number) => (y < y1 ? 0.085 : y < y2 ? 0.065 : 0.05);
	const pegs: number[] = [];
	for (let y = 2.2; y < y3 - 1.4; y += 0.38) pegs.push(y);
	const n1 = Math.min(n, 4);
	const n2 = n - n1;
	const bands: number[] = [];
	if (stripes) for (let y = y0 + 1; y < y3 - 0.3; y += 2) bands.push(y);
	return (
		<>
			{foundation ? (
				<Footing
					tm={tm}
					soil={[[-1.1, -1.4, -1.1], [1.1, -0.004, 1.1]]}
					boxes={[
						[[-0.7, -1.4, -0.7], [0.7, -1.3, 0.7]],
						[[-0.6, -1.3, -0.6], [0.6, -1.05, 0.6]],
						[[-0.3, -1.05, -0.3], [0.3, 0, 0.3]],
					]}
					bars={[{y: -1.24, x: [-0.5, 0.5], z: [-0.5, 0.5], step: 0.125}]}
				/>
			) : null}
			{/* pedestal, base plate, anchor bolts, gussets */}
			<CB min={[-0.3, 0, -0.3]} max={[0.3, 0.45, 0.3]} mat={tm.concrete} sec={tm.secConc} />
			<CB min={[-0.2, 0.45, -0.2]} max={[0.2, 0.47, 0.2]} mat={tm.galv} sec={tm.steelDark} lw={1} />
			{[
				[-0.15, -0.15],
				[0.15, -0.15],
				[-0.15, 0.15],
				[0.15, 0.15],
			].map(([x, z]) => (
				<React.Fragment key={`${x}${z}`}>
					<Rod a={[x, foundation ? -0.8 : 0.3, z]} b={[x, 0.53, z]} r={0.012} mat={tm.steelDark} ol={0.002} />
					<CB min={[x - 0.022, 0.47, z - 0.022]} max={[x + 0.022, 0.5, z + 0.022]} mat={tm.steelDark} lw={0.8} />
				</React.Fragment>
			))}
			{[0, 1, 2, 3].map((i) => {
				const a = (i * Math.PI) / 2;
				const s = Math.sin(a);
				const c = Math.cos(a);
				const lo: V3 = [s * 0.08 - Math.abs(c) * 0.005, y0, c * 0.08 - Math.abs(s) * 0.005];
				const hi: V3 = [s * 0.19 + Math.abs(c) * 0.005, y0 + 0.16, c * 0.19 + Math.abs(s) * 0.005];
				return <CB key={i} min={[Math.min(lo[0], hi[0]), lo[1], Math.min(lo[2], hi[2])]} max={[Math.max(lo[0], hi[0]), hi[1], Math.max(lo[2], hi[2])]} mat={tm.galv} lw={0.9} />;
			})}
			{/* stepped pipe, hollow */}
			<Rev
				p={[0, 0, 0]}
				prof={[
					[0.075, y0, 0],
					[0.085, y0, 0],
					[0.085, y1, 0],
					[0.065, y1 + 0.12, 0],
					[0.065, y2, 0],
					[0.05, y2 + 0.1, 0],
					[0.05, y3, 0],
					[0, y3, 1],
					[0, y3 - 0.012, 1],
					[0.04, y3 - 0.012, 1],
					[0.04, y2 + 0.1, 1],
					[0.055, y2, 1],
					[0.055, y1 + 0.12, 1],
					[0.075, y1, 1],
				]}
				mats={[tm.steel, tm.steelDark]}
				sec={tm.galv}
				seg={24}
			/>
			{bands.map((y) => (
				<Rev key={y} p={[0, 0, 0]} prof={ring(rAt(y) - 0.004, rAt(y) + 0.003, y, y + 1)} mats={[tm.stripe]} sec={tm.galv} seg={24} edges={false} />
			))}
			{[y1 - 0.03, y2 - 0.03].map((y) => (
				<Rev key={y} p={[0, 0, 0]} prof={ring(rAt(y) - 0.002, rAt(y) + 0.04, y, y + 0.03)} mats={[tm.galv]} sec={tm.steelDark} seg={24} lw={0.9} />
			))}
			{/* cable inside the pipe, junction box + conduit */}
			<Rod a={[0.02, 0.8, 0.02]} b={[0.02, y3 - 0.4, 0.02]} r={0.011} mat={tm.cable} ol={0} />
			<CB min={[-0.13, 1.3, 0.085]} max={[0.13, 1.68, 0.2]} mat={tm.galv} sec={tm.steelDark} />
			<CB min={[-0.11, 1.33, 0.2]} max={[0.11, 1.65, 0.205]} mat={tm.galv} lw={0.8} />
			<CB min={[0.07, 1.46, 0.205]} max={[0.09, 1.52, 0.215]} mat={tm.black} edges={false} />
			<Rod a={[0, 0.47, 0.15]} b={[0, 1.3, 0.15]} r={0.016} mat={tm.driver} />
			{/* climbing pegs */}
			{pegs.map((y, i) => {
				const s = i % 2 ? 1 : -1;
				const r = rAt(y);
				return (
					<React.Fragment key={y}>
						<Rod a={[s * r, y, 0]} b={[s * (r + 0.2), y, 0]} r={0.011} mat={tm.galv} />
						<Rod a={[s * (r + 0.2), y, 0]} b={[s * (r + 0.2), y + 0.05, 0]} r={0.011} mat={tm.galv} />
					</React.Fragment>
				);
			})}
			{/* speaker clamps + horns */}
			{[y3 - 0.7, ...(n2 > 0 ? [y3 - 1.3] : [])].map((y) => (
				<Rev key={y} p={[0, 0, 0]} prof={ring(0.045, 0.075, y - 0.05, y + 0.05)} mats={[tm.steelDark]} sec={tm.steelDark} seg={20} lw={0.9} />
			))}
			{hornAngles(n1, n1 >= 3 ? Math.PI / 4 : 0).map((a, i) => (
				<Horn key={`a${i}`} tm={tm} p={[0.07 * Math.sin(a), y3 - 0.68, 0.07 * Math.cos(a)]} yaw={a} pitch={0.15} sound={sound} t={t} phase={i * 0.17} />
			))}
			{hornAngles(n2, 0).map((a, i) => (
				<Horn key={`b${i}`} tm={tm} p={[0.07 * Math.sin(a), y3 - 1.28, 0.07 * Math.cos(a)]} yaw={a} pitch={0.25} sound={sound} t={t} phase={0.5 + i * 0.17} />
			))}
			{/* cap + lightning rod */}
			<Rev p={[0, 0, 0]} prof={[[0, y3, 0], [0.065, y3, 0], ...ballPts(0.065, y3 + 0.06, 6).slice(5), [0, y3 + 0.13, 0]]} mats={[tm.galv]} sec={tm.steelDark} seg={18} lw={0.9} />
			<Rod a={[0, y3 + 0.1, 0]} b={[0, y3 + 1.0, 0]} r={0.008} mat={tm.driver} ol={0.002} />
			<At p={[0, y3 + 1.0, 0]}>
				<mesh position={[0, 0.06, 0]} material={tm.driver}>
					<coneGeometry args={[0.018, 0.12, 8]} />
				</mesh>
			</At>
		</>
	);
};

// ===========================================================================
// Style 3: triangular lattice tower
// ===========================================================================

const Rangka: React.FC<{tm: TM; H: number; n: number; sound: number; t: number; foundation: boolean; stripes: boolean}> = ({tm, H, n, sound, t, foundation, stripes}) => {
	const yb = 0.25;
	const yt = H - 1.3;
	const R = (y: number) => lerp(0.52, 0.24, (y - yb) / (yt - yb));
	const legA = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
	const L = (i: number, y: number): V3 => [R(y) * Math.sin(legA[i]), y, R(y) * Math.cos(legA[i])];
	const nl = Math.max(4, Math.round((yt - yb) / 0.7));
	const lv = Array.from({length: nl + 1}, (_, k) => yb + ((yt - yb) * k) / nl);
	const legMat = (y: number) => (stripes && Math.floor((y - yb) / 1.4) % 2 === 1 ? tm.stripe : tm.steel);
	const n1 = Math.min(n, 4);
	const n2 = n - n1;
	const ym = yt + 0.04;
	const footBoxes: BB[] = legA.flatMap((a) => {
		const x = 0.52 * Math.sin(a);
		const z = 0.52 * Math.cos(a);
		return [
			[[x - 0.42, -1.1, z - 0.42], [x + 0.42, -0.85, z + 0.42]],
			[[x - 0.18, -0.85, z - 0.18], [x + 0.18, yb, z + 0.18]],
		] as BB[];
	});
	return (
		<>
			{foundation ? (
				<Footing tm={tm} soil={[[-1.3, -1.1, -1.0], [1.3, -0.004, 1.3]]} boxes={footBoxes.map(([a, b]) => [a, [b[0], Math.min(b[1], -0.004), b[2]]] as BB)} />
			) : null}
			{legA.map((a, i) => {
				const x = 0.52 * Math.sin(a);
				const z = 0.52 * Math.cos(a);
				return (
					<React.Fragment key={i}>
						<CB min={[x - 0.18, foundation ? -0.004 : 0, z - 0.18]} max={[x + 0.18, yb, z + 0.18]} mat={tm.concrete} sec={tm.secConc} />
						<CB min={[x - 0.1, yb, z - 0.1]} max={[x + 0.1, yb + 0.015, z + 0.1]} mat={tm.galv} lw={0.8} />
					</React.Fragment>
				);
			})}
			{/* legs (banded), horizontals, zig-zag diagonals */}
			{legA.flatMap((_, i) =>
				lv.slice(0, -1).map((y, k) => <Rod key={`l${i}-${k}`} a={L(i, y)} b={L(i, lv[k + 1])} r={0.026} mat={legMat(y)} seg={10} />),
			)}
			{lv.flatMap((y, k) =>
				legA.map((_, i) => <Rod key={`h${k}-${i}`} a={L(i, y)} b={L((i + 1) % 3, y)} r={0.013} mat={legMat(y)} ol={0.002} />),
			)}
			{lv.slice(0, -1).flatMap((y, k) =>
				legA.map((_, i) => {
					const up = lv[k + 1];
					const [a, b] = k % 2 ? [L(i, y), L((i + 1) % 3, up)] : [L((i + 1) % 3, y), L(i, up)];
					return <Rod key={`d${k}-${i}`} a={a} b={b} r={0.011} mat={legMat(y)} ol={0.002} />;
				}),
			)}
			{/* step bolts on leg 0 */}
			{lv.flatMap((y, k) =>
				k === 0
					? []
					: [0.23, 0.46].map((f) => {
							const yy = y - (lv[1] - lv[0]) * f;
							const p = L(0, yy);
							return <Rod key={`s${k}-${f}`} a={[p[0] - 0.09, yy, p[2]]} b={[p[0] + 0.09, yy, p[2]]} r={0.009} mat={tm.galv} ol={0} />;
						}),
			)}
			{/* platform + mast */}
			<At p={[0, yt, 0]}>
				<mesh position={[0, 0.02, 0]} material={tm.galv} castShadow>
					<cylinderGeometry args={[0.42, 0.42, 0.04, 3]} />
					<Edges threshold={20} color={INK} lineWidth={1} />
				</mesh>
			</At>
			<Rod a={[0, ym, 0]} b={[0, yt + 1.25, 0]} r={0.045} mat={tm.galv} seg={12} />
			{[yt + 0.95, ...(n2 > 0 ? [yt + 0.4] : [])].map((y) => (
				<Rev key={y} p={[0, 0, 0]} prof={ring(0.04, 0.07, y - 0.05, y + 0.05)} mats={[tm.steelDark]} sec={tm.steelDark} seg={20} lw={0.9} />
			))}
			{hornAngles(n1, n1 >= 3 ? Math.PI / 4 : 0).map((a, i) => (
				<Horn key={`a${i}`} tm={tm} p={[0.065 * Math.sin(a), yt + 0.97, 0.065 * Math.cos(a)]} yaw={a} pitch={0.15} sound={sound} t={t} phase={i * 0.17} />
			))}
			{hornAngles(n2, 0).map((a, i) => (
				<Horn key={`b${i}`} tm={tm} p={[0.065 * Math.sin(a), yt + 0.42, 0.065 * Math.cos(a)]} yaw={a} pitch={0.22} sound={sound} t={t} phase={0.5 + i * 0.17} />
			))}
			<Rod a={[0, yt + 1.25, 0]} b={[0, yt + 2.1, 0]} r={0.008} mat={tm.driver} ol={0.002} />
			<At p={[0, yt + 1.3, 0]}>
				<mesh material={tm.red}>
					<sphereGeometry args={[0.05, 12, 8]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
			</At>
			{/* cable down leg 1 to a junction box on a post */}
			<Rod a={L(1, yt)} b={L(1, 1.2)} r={0.011} mat={tm.cable} ol={0} />
			<Rod a={L(1, 1.2)} b={[L(1, 1.2)[0], 1.2, L(1, 1.2)[2] + 0.35]} r={0.011} mat={tm.cable} ol={0} />
			<Rod a={[L(1, 1.2)[0], 0, L(1, 1.2)[2] + 0.45]} b={[L(1, 1.2)[0], 1.2, L(1, 1.2)[2] + 0.45]} r={0.025} mat={tm.galv} />
			<CB min={[L(1, 1.2)[0] - 0.12, 0.95, L(1, 1.2)[2] + 0.35]} max={[L(1, 1.2)[0] + 0.12, 1.3, L(1, 1.2)[2] + 0.43]} mat={tm.galv} sec={tm.steelDark} />
		</>
	);
};

// ===========================================================================
// Asset
// ===========================================================================

export const MenaraToa: React.FC<{
	m: WM;
	t?: number;
	style?: 'menara' | 'tiang' | 'rangka';
	height?: number;
	speakers?: number;
	cutaway?: number;
	foundation?: boolean;
	sound?: number;
	stripes?: boolean;
	wallColor?: string;
	domeColor?: string;
	poleColor?: string;
}> = ({m, t = 0, style = 'menara', height = 11, speakers = 4, cutaway = 0, foundation = false, sound = 0, stripes = false, wallColor = '#F2EEE3', domeColor = '#3F8F6B', poleColor = '#B9BEC3'}) => {
	const tm = useMemo(() => makeTM(m, wallColor, domeColor, poleColor), [m, wallColor, domeColor, poleColor]);
	const c = clamp01(cutaway);
	const keepZ = c > 0 ? Math.round(lerp(2.0, 0, ease(c)) * 1000) / 1000 : BIG;
	const keep = useMemo(() => ({y: BIG, z: keepZ}), [keepZ]);
	const H = Math.max(6, height);
	const n = Math.max(1, Math.min(6, Math.round(speakers)));
	const s = clamp01(sound);
	return (
		<group>
			<KeepCtx.Provider value={keep}>
				{style === 'menara' ? <Menara tm={tm} H={Math.max(7.5, H)} n={n} sound={s} t={t} foundation={foundation} /> : null}
				{style === 'tiang' ? <Tiang tm={tm} H={H} n={n} sound={s} t={t} foundation={foundation} stripes={stripes} /> : null}
				{style === 'rangka' ? <Rangka tm={tm} H={H} n={n} sound={s} t={t} foundation={foundation} stripes={stripes} /> : null}
			</KeepCtx.Provider>
		</group>
	);
};
