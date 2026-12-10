// from animation-bank: musholla v1 — do not edit here; update it in the bank (update_asset)
/**
 * Musholla — detailed Indonesian musholla / small masjid with a cutaway, local space, ground at y = 0,
 * entrance (serambi) facing +z, qibla wall + mihrab at -z. Modelled on the musholla in the cakar ayam
 * video (cream walls, green dome, minaret beside it, three doors on the front) and on the standard
 * Indonesian layout:
 *  - ruang sholat 8 x 8 m on a raised floor, 4 soko guru (ornate round pillars) carrying the ring of
 *    balok under the drum + onion dome (hollow, painted inside, chandelier hanging from the apex),
 *  - qibla wall with an arched mihrab niche (tiled, gold band, small dome outside), mimbar with stairs
 *    and canopy, imam's sajadah, microphone, jadwal sholat board, clock, kaligrafi frames,
 *  - carpet with shaf rows, Al-Qur'an shelves, lemari, rehal, kotak amal, ceiling fans, speakers,
 *    women's area behind a hijab screen with mukena on a rack,
 *  - arched doors with fanlights, arched windows with teralis, serambi arcade on engaged pillars,
 *    beduk, kentongan, rak sandal, notice board, lanterns, steps, name board on the parapet,
 *  - wudhu area with a row of taps, gutter, mirror, roster; two toilets (kloset jongkok, bak mandi),
 *    water tank on the annex roof,
 *  - menara TOA beside it (concrete minaret / steel pole / lattice tower with horn speakers).
 * Structure: sand fill, floor slab, sloof, kolom praktis, ring balok, roof slab with parapet.
 *
 * Cutaway (prop `cutaway`, 0..1, two `mode`s):
 *  - "section": a vertical cut sweeps in from the front to `cutDepth` (dome, pillars, chandelier and
 *    walls are cut exactly, with section faces).
 *  - "plan": the dome lifts off, then the walls are cut down to sill height (architect's plan cut).
 */
import React, {createContext, useContext, useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Outlines} from '@react-three/drei';
import {INK, getToonGradient} from '../lib/ToonMaterial';
import {type V3, boxFromBounds, worldUV} from '../lib/geometry';
import {TEX, mulberry32} from '../lib/textures';
import {type WM, paint, wallPaint} from '../mats';
import {TorenDetail} from './toren-detail';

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

const MenaraToa: React.FC<{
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

// ===========================================================================
// ===========================================================================
// MUSHOLLA
// ===========================================================================
// ===========================================================================

/** Local frame for a piece of furniture: origin o (in the parent frame), turned r x 90deg. */
const Furn: React.FC<{o: V3; r?: number; children: React.ReactNode}> = ({o, r = 0, children}) => {
	const parent = useContext(XfCtx);
	const xf = useMemo(() => ({o: apply(parent, o), r: parent.r + r}), [parent, o[0], o[1], o[2], r]); // eslint-disable-line react-hooks/exhaustive-deps
	return <XfCtx.Provider value={xf}>{children}</XfCtx.Provider>;
};

/** Upright cylinder standing on p, clipped in height by the cut, hidden when p is beyond it. */
const Cyl: React.FC<{p: V3; r: number; r2?: number; h: number; mat: THREE.Material; seg?: number; ol?: number; sx?: number; sz?: number}> = ({
	p,
	r,
	r2,
	h,
	mat,
	seg = 18,
	ol = 0.004,
	sx = 1,
	sz = 1,
}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const w = apply(xf, p);
	const hh = Math.min(h, k.y - w[1]);
	if (hh < 0.005) return null;
	const rt = r + ((r2 ?? r) - r) * (hh / h);
	return (
		<At p={p}>
			<mesh position={[0, hh / 2, 0]} scale={[sx, 1, sz]} material={mat} castShadow>
				<cylinderGeometry args={[rt, r, hh, seg]} />
				{ol > 0 ? <Outlines thickness={ol} color={INK} /> : null}
			</mesh>
		</At>
	);
};

// ===========================================================================
// Dimensions (metres). Front (serambi, entrance) faces +z, qibla wall + mihrab at -z.
// ===========================================================================

const HX = 4; // prayer hall half width (outer face)
const ZF = 4; // hall front wall outer face
const ZQ = -4; // qibla wall outer face
const T = 0.15;
const H2 = T / 2;
const FILL = 0.45; // top of the sand fill
const S1 = 0.55; // top of the floor slab
const FL = 0.6; // finished floor of hall + serambi
const RB = 3.6; // underside of the ring balok
const WT = 3.9; // top of the walls = underside of the roof slab
const RT = 4.05; // top of the roof slab
const PT = 4.6; // top of the parapet
const SZ = 6.6; // serambi front face
const MZ = -4.9; // mihrab back face
const MX = 1.0; // mihrab half width
const MT = 3.3; // mihrab roof slab underside
const AX0 = -6.9; // wudhu / toilet annex outer face (left side)
const AZ0 = -1.6; // annex back face
const AW = 3.05; // annex wall top
const ART = 3.2; // annex roof top
const S1W = 0.4; // annex slab top
const FLW = 0.45; // annex floor
const SG = 1.6; // soko guru grid (4 main pillars at +-SG)
const HOLE = 1.45; // half size of the opening under the dome
const FC = ZF - H2;
const QC = ZQ + H2;
const LC = -HX + H2;
const RC = HX - H2;

// ===========================================================================
// Canvas textures (procedural)
// ===========================================================================

const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d')!);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.anisotropy = 4;
	return t;
};
const GOLD = '#D9B44A';
const star8 = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
	g.beginPath();
	for (let i = 0; i < 16; i++) {
		const a = (Math.PI * i) / 8;
		const rr = i % 2 ? r * 0.55 : r;
		const x = cx + rr * Math.cos(a);
		const y = cy + rr * Math.sin(a);
		if (i) g.lineTo(x, y);
		else g.moveTo(x, y);
	}
	g.closePath();
};
const carpetTex = () =>
	canvasTex(160, 240, (g) => {
		g.fillStyle = '#7E1F22';
		g.fillRect(0, 0, 160, 240);
		g.fillStyle = '#A3302F';
		g.fillRect(6, 10, 148, 224);
		g.strokeStyle = GOLD;
		g.lineWidth = 4;
		g.strokeRect(14, 18, 132, 208);
		g.fillStyle = '#6A181B';
		g.beginPath();
		g.moveTo(34, 120);
		g.lineTo(34, 66);
		g.quadraticCurveTo(34, 30, 80, 28);
		g.quadraticCurveTo(126, 30, 126, 66);
		g.lineTo(126, 120);
		g.closePath();
		g.fill();
		g.stroke();
		g.fillStyle = GOLD;
		star8(g, 80, 80, 14);
		g.fill();
		for (let x = 30; x <= 130; x += 20) {
			g.beginPath();
			g.arc(x, 190, 4, 0, Math.PI * 2);
			g.fill();
		}
		g.fillStyle = '#2F6E55';
		g.fillRect(0, 0, 160, 5);
	});
const qiblaTex = () =>
	canvasTex(128, 128, (g) => {
		g.fillStyle = '#F2ECDC';
		g.fillRect(0, 0, 128, 128);
		g.strokeStyle = '#4E8C72';
		g.lineWidth = 3;
		for (const [x, y] of [
			[64, 64],
			[0, 0],
			[128, 0],
			[0, 128],
			[128, 128],
		]) {
			star8(g, x, y, 30);
			g.stroke();
		}
		g.strokeStyle = '#C9A44A';
		g.lineWidth = 2;
		g.strokeRect(32, 32, 64, 64);
		g.fillStyle = '#C9A44A';
		for (const [x, y] of [
			[0, 64],
			[64, 0],
			[128, 64],
			[64, 128],
		]) {
			g.beginPath();
			g.arc(x, y, 5, 0, Math.PI * 2);
			g.fill();
		}
	});
const mihrabTex = () =>
	canvasTex(64, 64, (g) => {
		g.fillStyle = '#1F5F4A';
		g.fillRect(0, 0, 64, 64);
		g.strokeStyle = GOLD;
		g.lineWidth = 3;
		g.beginPath();
		g.moveTo(32, 6);
		g.lineTo(58, 32);
		g.lineTo(32, 58);
		g.lineTo(6, 32);
		g.closePath();
		g.stroke();
		g.fillStyle = GOLD;
		star8(g, 32, 32, 9);
		g.fill();
		g.strokeStyle = '#E8E0C8';
		g.lineWidth = 2;
		g.strokeRect(0, 0, 64, 64);
	});
const kaligrafiTex = () =>
	canvasTex(256, 128, (g) => {
		g.fillStyle = '#1E4C3C';
		g.fillRect(0, 0, 256, 128);
		g.strokeStyle = GOLD;
		g.lineWidth = 3;
		g.strokeRect(6, 6, 244, 116);
		g.lineWidth = 1.5;
		g.strokeRect(12, 12, 232, 104);
		const rnd = mulberry32(17);
		g.lineCap = 'round';
		for (let i = 0; i < 16; i++) {
			const x = 30 + rnd() * 196;
			const y = 38 + rnd() * 52;
			g.lineWidth = 2 + rnd() * 4;
			g.beginPath();
			g.moveTo(x, y);
			g.bezierCurveTo(x + 20 * (rnd() - 0.2), y - 30 * rnd(), x + 40 * rnd(), y + 26 * (rnd() - 0.4), x + 18 + 30 * rnd(), y + 10 * (rnd() - 0.5));
			g.stroke();
		}
		g.fillStyle = GOLD;
		for (let i = 0; i < 10; i++) {
			g.beginPath();
			g.arc(30 + rnd() * 196, 30 + rnd() * 70, 2.5, 0, Math.PI * 2);
			g.fill();
		}
	});
const signTex = () =>
	canvasTex(512, 96, (g) => {
		g.fillStyle = '#1E4C3C';
		g.fillRect(0, 0, 512, 96);
		g.strokeStyle = GOLD;
		g.lineWidth = 4;
		g.strokeRect(6, 6, 500, 84);
		g.fillStyle = GOLD;
		g.font = 'bold 46px sans-serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText('MUSHOLLA AN-NUR', 256, 50);
	});
const jadwalTex = () =>
	canvasTex(256, 160, (g) => {
		g.fillStyle = '#121314';
		g.fillRect(0, 0, 256, 160);
		g.fillStyle = '#E2413A';
		g.font = 'bold 46px monospace';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText('04:35', 128, 34);
		g.font = 'bold 15px monospace';
		const rows = [
			['SUBUH', '04:35'],
			['DZUHUR', '11:52'],
			['ASHAR', '15:14'],
			['MAGHRIB', '17:58'],
			['ISYA', '19:09'],
		];
		rows.forEach(([a, b], i) => {
			g.fillStyle = '#F2C14E';
			g.textAlign = 'left';
			g.fillText(a, 22, 74 + i * 18);
			g.fillStyle = '#59E07A';
			g.textAlign = 'right';
			g.fillText(b, 234, 74 + i * 18);
		});
	});
const clockTex = () =>
	canvasTex(128, 128, (g) => {
		g.fillStyle = '#F7F5F0';
		g.fillRect(0, 0, 128, 128);
		g.strokeStyle = '#2B2C2E';
		for (let i = 0; i < 12; i++) {
			const a = (Math.PI * 2 * i) / 12;
			g.lineWidth = i % 3 ? 2 : 4;
			g.beginPath();
			g.moveTo(64 + 50 * Math.sin(a), 64 - 50 * Math.cos(a));
			g.lineTo(64 + 58 * Math.sin(a), 64 - 58 * Math.cos(a));
			g.stroke();
		}
		g.lineWidth = 5;
		g.beginPath();
		g.moveTo(64, 64);
		g.lineTo(64 + 26, 64 - 15);
		g.stroke();
		g.lineWidth = 3;
		g.beginPath();
		g.moveTo(64, 64);
		g.lineTo(64 - 8, 64 - 44);
		g.stroke();
	});
const noticeTex = () =>
	canvasTex(128, 96, (g) => {
		g.fillStyle = '#B98B5E';
		g.fillRect(0, 0, 128, 96);
		const rnd = mulberry32(5);
		for (let i = 0; i < 7; i++) {
			g.fillStyle = ['#F4F1E8', '#F2D57A', '#CFE6F2', '#F4F1E8'][i % 4];
			const x = 6 + rnd() * 80;
			const y = 6 + rnd() * 52;
			g.fillRect(x, y, 30 + rnd() * 10, 26 + rnd() * 10);
			g.fillStyle = '#7A7A7A';
			for (let l = 0; l < 4; l++) g.fillRect(x + 4, y + 6 + l * 5, 22, 1.5);
		}
	});

// ===========================================================================
// Materials
// ===========================================================================

const keramikTexM = () => TEX.keramik();
const concreteTexM = () => TEX.concrete();
const hardTexM = () => TEX.hard();

let glassCache: THREE.MeshToonMaterial | null = null;
const glassMat = () =>
	(glassCache ??= new THREE.MeshToonMaterial({color: '#9FD0E3', transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide, gradientMap: getToonGradient(3)}));
let stainedCache: THREE.MeshToonMaterial | null = null;
const stainedMat = () =>
	(stainedCache ??= new THREE.MeshToonMaterial({color: '#7FC7B0', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, gradientMap: getToonGradient(3)}));
const ds = {side: THREE.DoubleSide};

const makeMM = (m: WM, wallColor: string, domeColor: string, trimColor: string) => ({
	// shell
	int: wallPaint('#F7F2E6'),
	ext: wallPaint(wallColor),
	plinth: paint('#8E8578', hardTexM, 2.4),
	secBrick: m.brickSection,
	secConc: m.section,
	secSand: m.sand,
	secTile: m.white,
	keramik: paint('#EFE9DC', keramikTexM, 1.4),
	keramikKM: paint('#BFD4D8', keramikTexM, 2.4),
	kmWall: paint('#DDEBEA', keramikTexM, 1.6),
	dado: paint('#D9C9A8', keramikTexM, 1.6),
	qibla: paint('#FFFFFF', qiblaTex, 1.2),
	mihrab: paint('#FFFFFF', mihrabTex, 2.5),
	ceiling: m.white,
	roofTop: paint('#B4B1A9', concreteTexM, 2),
	fascia: m.white,
	trim: m.white,
	// finishes
	gold: paint(trimColor),
	dome: paint(domeColor),
	domeIn: paint('#EEF3EC'),
	marble: paint('#F3EDE0'),
	wood: m.timber,
	woodDark: m.timberDark,
	frame: m.frameBrown,
	steel: m.steel,
	steelDark: m.steelDark,
	black: m.black,
	white: m.white,
	glass: glassMat(),
	stained: stainedMat(),
	glassDark: m.glassDark,
	chrome: paint('#DDE2E6'),
	porcelain: paint('#F8F8F4'),
	lamp: m.lamp,
	water: paint('#9FD3E6'),
	carpet: paint('#FFFFFF', carpetTex, 1),
	sajadah: paint('#9E2B2B'),
	green: paint('#2F6E55'),
	fabricW: paint('#F4F2EC', undefined, 1, ds),
	kaligrafi: paint('#FFFFFF', kaligrafiTex, 1),
	sign: paint('#FFFFFF', signTex, 1),
	jadwal: paint('#FFFFFF', jadwalTex, 1),
	clock: paint('#FFFFFF', clockTex, 1),
	notice: paint('#FFFFFF', noticeTex, 1),
	skin: paint('#EBDDBE'),
	pvc: paint('#C9D3D6'),
	pipe: paint('#8FA3AD'),
	paving: m.paving,
	leaf1: m.leaf1,
	leaf2: m.leaf2,
	pot: m.pot,
	red: m.flowerRed,
	yellow: m.flowerYellow,
	sandalA: paint('#3D5A80'),
	sandalB: paint('#8A5A3B'),
	sandalC: paint('#2B2C2E'),
	book1: paint('#2F6E55'),
	book2: paint('#7A2E2E'),
	book3: paint('#2E4A6E'),
	book4: paint('#C9A44A'),
});
type MM = ReturnType<typeof makeMM>;

// ===========================================================================
// Openings: arched doors / windows / mihrab niche / serambi arcade, and plain rectangular ones
// ===========================================================================

type AK = 'door' | 'door2' | 'win' | 'niche' | 'open';
type Arch = {ax: 'z' | 'x'; c: number; th: number; a0: number; a1: number; y0: number; ys: number; kind: AK; out: 1 | -1; fl: number};
const arch = (ax: 'z' | 'x', c: number, th: number, a0: number, a1: number, y0: number, ys: number, kind: AK, out: 1 | -1, fl = FL): Arch => ({ax, c, th, a0, a1, y0, ys, kind, out, fl});
const ARCHES: Arch[] = [
	// hall front (entrances from the serambi)
	arch('z', FC, T, -0.6, 0.6, S1, 2.65, 'door2', 1),
	arch('z', FC, T, -3.0, -2.0, S1, 2.55, 'door', 1),
	arch('z', FC, T, 2.0, 3.0, S1, 2.55, 'door', 1),
	// qibla wall: two windows + the mihrab niche
	arch('z', QC, T, -3.05, -2.15, 1.4, 2.5, 'win', -1),
	arch('z', QC, T, 2.15, 3.05, 1.4, 2.5, 'win', -1),
	arch('z', QC, T, -0.8, 0.8, S1, 2.3, 'niche', -1),
	// side walls
	arch('x', RC, T, -3.05, -2.15, 1.4, 2.5, 'win', 1),
	arch('x', RC, T, -0.45, 0.45, 1.4, 2.5, 'win', 1),
	arch('x', RC, T, 2.15, 3.05, 1.4, 2.5, 'win', 1),
	arch('x', LC, T, -3.05, -2.15, 1.4, 2.5, 'win', -1),
	arch('x', LC, T, 2.4, 3.3, S1, 2.5, 'door', -1), // from the wudhu area
	// serambi arcade
	arch('z', SZ - 0.15, 0.3, -3.6, -1.5, S1, 2.4, 'open', 1),
	arch('z', SZ - 0.15, 0.3, -1.1, 1.1, S1, 2.4, 'open', 1),
	arch('z', SZ - 0.15, 0.3, 1.5, 3.6, S1, 2.4, 'open', 1),
	arch('x', -HX + 0.15, 0.3, 4.25, 6.1, S1, 2.4, 'open', -1),
	arch('x', HX - 0.15, 0.3, 4.25, 6.1, S1, 2.4, 'open', 1),
];
const aR = (o: Arch) => (o.a1 - o.a0) / 2;
const aTop = (o: Arch) => o.ys + aR(o) + 0.1;
const archHole = (o: Arch): [V3, V3] =>
	o.ax === 'z' ? [[o.a0, o.y0, o.c - o.th / 2 - 0.01], [o.a1, aTop(o), o.c + o.th / 2 + 0.01]] : [[o.c - o.th / 2 - 0.01, o.y0, o.a0], [o.c + o.th / 2 + 0.01, aTop(o), o.a1]];

type RK = 'nako' | 'roster' | 'kmdoor';
type RectOp = {ax: 'z' | 'x'; c: number; a0: number; a1: number; y0: number; y1: number; kind: RK; out: 1 | -1; fl: number};
const RECTS: RectOp[] = [
	{ax: 'z', c: 0.9, a0: -6.45, a1: -5.75, y0: S1W, y1: FLW + 2.0, kind: 'kmdoor', out: 1, fl: FLW},
	{ax: 'z', c: 0.9, a0: -5.05, a1: -4.35, y0: S1W, y1: FLW + 2.0, kind: 'kmdoor', out: 1, fl: FLW},
	{ax: 'z', c: AZ0 + H2, a0: -6.4, a1: -5.9, y0: FLW + 1.6, y1: FLW + 2.2, kind: 'nako', out: -1, fl: FLW},
	{ax: 'z', c: AZ0 + H2, a0: -5.0, a1: -4.5, y0: FLW + 1.6, y1: FLW + 2.2, kind: 'nako', out: -1, fl: FLW},
	{ax: 'x', c: AX0 + H2, a0: 1.4, a1: 3.6, y0: FLW + 1.95, y1: FLW + 2.45, kind: 'roster', out: -1, fl: FLW},
];
const rectHole = (o: RectOp): [V3, V3] =>
	o.ax === 'z' ? [[o.a0, o.y0, o.c - H2 - 0.01], [o.a1, o.y1, o.c + H2 + 0.01]] : [[o.c - H2 - 0.01, o.y0, o.a0], [o.c + H2 + 0.01, o.y1, o.a1]];

// ===========================================================================
// Wall shell on a grid (union of boxes minus holes, clipped to the keep box; faces only towards empty
// cells, so ink edges show real corners only)
// ===========================================================================

const K = {wall: 0, col: 1, beam: 2, slab: 3, fill: 4, tile: 5, tileKM: 6, step: 7, cap: 8, floor: 9} as const;
type GB = {min: V3; max: V3; k: number};
type ShellDef = {boxes: GB[]; holes: [V3, V3][]; after: GB[]; extra: {x: number[]; y: number[]; z: number[]}};
const KEYS = [
	'int', 'ext', 'plinth', 'secBrick', 'secConc', 'secSand', 'secTile', 'keramik', 'keramikKM', 'kmWall', 'dado', 'qibla', 'mihrab', 'ceiling', 'roofTop', 'fascia', 'trim',
] as const;
type MatKey = (typeof KEYS)[number];

const gb = (k: number, min: V3, max: V3): GB => ({min, max, k});
const wX = (z: number, xa: number, xb: number, y0: number, y1: number, th = T) => gb(K.wall, [xa, y0, z - th / 2], [xb, y1, z + th / 2]);
const wZ = (x: number, za: number, zb: number, y0: number, y1: number, th = T) => gb(K.wall, [x - th / 2, y0, za], [x + th / 2, y1, zb]);

const HALL_WALLS: GB[] = [
	wX(FC, -HX, HX, S1, WT),
	wX(QC, -HX, HX, S1, WT),
	wZ(LC, ZQ, ZF, S1, WT),
	wZ(RC, ZQ, ZF, S1, WT),
	wX(SZ - 0.15, -HX, HX, S1, WT, 0.3),
	wZ(-HX + 0.15, ZF, SZ, S1, WT, 0.3),
	wZ(HX - 0.15, ZF, SZ, S1, WT, 0.3),
	wX(MZ + H2, -MX, MX, S1, MT),
	wZ(-MX + H2, MZ + T, ZQ, S1, MT),
	wZ(MX - H2, MZ + T, ZQ, S1, MT),
];
const ANNEX_WALLS: GB[] = [wZ(AX0 + H2, AZ0, ZF, S1W, AW), wX(AZ0 + H2, AX0 + T, -HX, S1W, AW), wX(0.9, AX0 + T, -HX, S1W, AW), wZ(-5.375, AZ0 + T, 0.825, S1W, AW)];
const PARAPETS: GB[] = [
	wX(SZ - H2, -HX, HX, RT, PT),
	wX(QC, -HX, HX, RT, PT),
	wZ(LC, ZQ + T, SZ - T, RT, PT),
	wZ(RC, ZQ + T, SZ - T, RT, PT),
	wX(ZF - H2, AX0, -HX, ART, ART + 0.3),
	wX(AZ0 + H2, AX0, -HX, ART, ART + 0.3),
	wZ(AX0 + H2, AZ0 + T, ZF - T, ART, ART + 0.3),
];
const COLS: [number, number, number][] = [
	[LC, FC, WT], [RC, FC, WT], [LC, QC, WT], [RC, QC, WT], [LC, SG, WT], [LC, -SG, WT], [RC, SG, WT], [RC, -SG, WT],
	[SG, FC, WT], [-SG, FC, WT], [SG, QC, WT], [-SG, QC, WT],
	[AX0 + H2, AZ0 + H2, AW], [AX0 + H2, ZF - H2, AW], [AX0 + H2, 0.9, AW],
];
const ALL_WALLS = [...HALL_WALLS, ...ANNEX_WALLS];

const SHELL: ShellDef = {
	boxes: [
		gb(K.tileKM, [AX0 + T, S1W, AZ0 + T], [-HX, FLW, 0.825]),
		...COLS.map(([x, z, top]) => gb(K.col, [x - H2, 0.1, z - H2], [x + H2, top, z + H2])),
		...ALL_WALLS.map((w) => gb(K.beam, [w.min[0], w.max[1] - 0.3, w.min[2]], [w.max[0], w.max[1], w.max[2]])), // ring balok
		...ALL_WALLS.map((w) => gb(K.beam, [w.min[0], 0.1, w.min[2]], [w.max[0], w.min[1], w.max[2]])), // sloof
		...PARAPETS.map((w) => gb(K.cap, [w.min[0], w.max[1], w.min[2]], [w.max[0], w.max[1] + 0.05, w.max[2]])),
		// balok under the roof slab, framing the dome opening
		gb(K.beam, [-SG - 0.15, 3.5, ZQ + T], [-SG + 0.15, WT, ZF - T]),
		gb(K.beam, [SG - 0.15, 3.5, ZQ + T], [SG + 0.15, WT, ZF - T]),
		gb(K.beam, [-HX + T, 3.5, -SG - 0.15], [HX - T, WT, -SG + 0.15]),
		gb(K.beam, [-HX + T, 3.5, SG - 0.15], [HX - T, WT, SG + 0.15]),
		...ALL_WALLS,
		...PARAPETS,
		gb(K.slab, [-HX, WT, ZQ], [HX, RT, SZ]),
		gb(K.slab, [-MX, MT, MZ], [MX, MT + 0.15, ZQ]),
		gb(K.slab, [AX0, AW, AZ0], [-HX, ART, ZF]),
		gb(K.tile, [-HX + T, S1, ZQ + T], [HX - T, FL, ZF - T]),
		gb(K.tile, [-MX + T, S1, MZ + T], [MX - T, FL, ZQ]),
		gb(K.tile, [-HX + 0.3, S1, ZF], [HX - 0.3, FL, SZ - 0.3]),
		gb(K.tile, [-6.5, S1W, 0.975], [-HX, FLW, ZF]),
		gb(K.floor, [-HX, FILL, ZQ], [HX, S1, SZ]),
		gb(K.floor, [-MX, FILL, MZ], [MX, S1, ZQ]),
		gb(K.floor, [AX0, 0.3, AZ0], [-HX, S1W, ZF]),
		gb(K.fill, [-HX, 0, ZQ], [HX, FILL, SZ]),
		gb(K.fill, [-MX, 0, MZ], [MX, FILL, ZQ]),
		gb(K.fill, [AX0, 0, AZ0], [-HX, 0.3, ZF]),
		gb(K.step, [-1.5, 0, SZ], [1.5, 0.45, SZ + 0.3]),
		gb(K.step, [-1.5, 0, SZ + 0.3], [1.5, 0.3, SZ + 0.6]),
		gb(K.step, [-1.5, 0, SZ + 0.6], [1.5, 0.15, SZ + 0.9]),
	],
	holes: [...ARCHES.map(archHole), ...RECTS.map(rectHole), [[-HOLE, WT - 0.01, -HOLE], [HOLE, RT + 0.01, HOLE]]],
	after: [
		...ARCHES.filter((o) => o.y0 <= S1 + 1e-3).map((o) => {
			const [a, b] = archHole(o);
			return gb(K.tile, [a[0], S1, a[2]], [b[0], FL, b[2]]);
		}),
		...RECTS.filter((o) => o.kind === 'kmdoor').map((o) => {
			const [a, b] = rectHole(o);
			return gb(K.tileKM, [a[0], S1W, a[2]], [b[0], FLW, b[2]]);
		}),
	],
	extra: {x: [], y: [FL + 1.1, FLW + 1.6], z: []},
};

type Region = 'hall' | 'niche' | 'wc' | 'wudhu' | 'serambi' | null;
const region = (p: V3): Region => {
	const [x, y, z] = p;
	if (y <= 0) return null;
	if (y < WT && Math.abs(x) < HX - T && z > ZQ + T && z < ZF - T) return 'hall';
	if (y < MT && Math.abs(x) < MX - T && z > MZ + T && z < ZQ + 0.02) return 'niche';
	if (y < AW && x > AX0 + T && x < -HX && z > AZ0 + T && z < 0.825) return 'wc';
	if (y < AW && x > AX0 + T && x < -HX && z > 0.975 && z < ZF) return 'wudhu';
	if (y < WT && Math.abs(x) < HX - 0.3 && z > ZF && z < SZ - 0.3) return 'serambi';
	return null;
};

const faceKey = (kind: number, axis: number, dir: number, c: V3, cut: boolean, o: V3): MatKey => {
	if (cut) return kind === K.wall ? 'secBrick' : kind === K.fill ? 'secSand' : kind === K.tile || kind === K.tileKM ? 'secTile' : 'secConc';
	if (kind === K.tile || kind === K.tileKM || kind === K.step) {
		if (axis === 1 && dir > 0) return kind === K.tileKM ? 'keramikKM' : 'keramik';
		return kind === K.step ? 'plinth' : 'trim';
	}
	if (kind === K.cap) return 'trim';
	if (kind === K.fill || kind === K.floor) return 'plinth';
	const r = region(o);
	if (kind === K.slab) {
		if (axis === 1) return dir < 0 ? 'ceiling' : 'roofTop';
		return 'fascia';
	}
	const y = c[1];
	if (r === 'hall') {
		if (axis === 2 && dir > 0 && Math.abs(c[2] - (ZQ + T)) < 0.003) return 'qibla';
		return y < FL + 1.1 ? 'dado' : 'int';
	}
	if (r === 'niche') return 'mihrab';
	if (r === 'wc') return y < FLW + 1.6 ? 'kmWall' : 'int';
	if (r === 'wudhu') return y < FLW + 1.6 ? 'kmWall' : 'ext';
	if (r === 'serambi') return y < FL + 1.1 ? 'dado' : 'ext';
	return y < FL - 0.001 ? 'plinth' : 'ext';
};

const buildShell = (S: ShellDef, keepY: number, keepZ: number) => {
	const sx = new Set<number>(S.extra.x.map(q3));
	const sy = new Set<number>(S.extra.y.map(q3));
	const sz = new Set<number>(S.extra.z.map(q3));
	const add = (a: V3, b: V3) => {
		sx.add(q3(a[0])).add(q3(b[0]));
		sy.add(q3(a[1])).add(q3(b[1]));
		sz.add(q3(a[2])).add(q3(b[2]));
	};
	S.boxes.forEach((b) => add(b.min, b.max));
	S.after.forEach((b) => add(b.min, b.max));
	S.holes.forEach(([a, b]) => add(a, b));
	const sorted = (s: Set<number>) => [...s].sort((a, b) => a - b);
	const X = sorted(sx);
	let Y = sorted(sy);
	let Z = sorted(sz);
	const qy = q3(keepY);
	const qz = q3(keepZ);
	if (qy > Y[0] && qy < Y[Y.length - 1]) Y = sorted(new Set([...Y, qy]));
	if (qz > Z[0] && qz < Z[Z.length - 1]) Z = sorted(new Set([...Z, qz]));
	const nx = X.length - 1;
	const ny = Y.length - 1;
	const nz = Z.length - 1;
	const kinds = new Int8Array(nx * ny * nz).fill(-1);
	const I = (i: number, j: number, k: number) => (i * ny + j) * nz + k;
	const at = (arr: number[], v: number) => {
		const t = q3(v);
		let lo = 0;
		let hi = arr.length - 1;
		while (lo < hi) {
			const mid = (lo + hi) >> 1;
			if (arr[mid] < t - 1e-6) lo = mid + 1;
			else hi = mid;
		}
		return lo;
	};
	const fill = (a: V3, b: V3, val: number, onlyEmpty = false) => {
		const i0 = at(X, a[0]);
		const i1 = at(X, b[0]);
		const j0 = at(Y, a[1]);
		const j1 = at(Y, b[1]);
		const k0 = at(Z, a[2]);
		const k1 = at(Z, b[2]);
		for (let i = i0; i < i1; i++)
			for (let j = j0; j < j1; j++)
				for (let k = k0; k < k1; k++) {
					const id = I(i, j, k);
					if (!onlyEmpty || kinds[id] < 0) kinds[id] = val;
				}
	};
	for (let b = S.boxes.length - 1; b >= 0; b--) fill(S.boxes[b].min, S.boxes[b].max, S.boxes[b].k);
	for (const [a, b] of S.holes) fill(a, b, -1);
	for (const b of S.after) fill(b.min, b.max, b.k, true);
	if (qy < Y[ny]) {
		const j0 = at(Y, qy);
		for (let i = 0; i < nx; i++) for (let j = j0; j < ny; j++) for (let k = 0; k < nz; k++) kinds[I(i, j, k)] = -1;
	}
	if (qz < Z[nz]) {
		const k0 = at(Z, qz);
		for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = k0; k < nz; k++) kinds[I(i, j, k)] = -1;
	}
	const buckets: number[][] = KEYS.map(() => []);
	const uvs: number[][] = KEYS.map(() => []);
	const nrm: number[][] = KEYS.map(() => []);
	const keyIdx = new Map<MatKey, number>(KEYS.map((k, i) => [k, i]));
	const Bx = [X, Y, Z];
	const P = (axis: number, w: number, u: number, v: number): V3 => (axis === 0 ? [w, u, v] : axis === 1 ? [v, w, u] : [u, v, w]);
	const UV = (axis: number, p: V3): [number, number] => (axis === 0 ? [p[2], p[1]] : axis === 1 ? [p[0], -p[2]] : [p[0], p[1]]);
	for (let i = 0; i < nx; i++)
		for (let j = 0; j < ny; j++)
			for (let k = 0; k < nz; k++) {
				const kind = kinds[I(i, j, k)];
				if (kind < 0) continue;
				const idx = [i, j, k];
				for (let axis = 0; axis < 3; axis++)
					for (const dir of [-1, 1]) {
						const nn = [i, j, k];
						nn[axis] += dir;
						const inside = nn[0] >= 0 && nn[0] < nx && nn[1] >= 0 && nn[1] < ny && nn[2] >= 0 && nn[2] < nz;
						if (inside && kinds[I(nn[0], nn[1], nn[2])] >= 0) continue;
						const arr = Bx[axis];
						const w = dir > 0 ? arr[idx[axis] + 1] : arr[idx[axis]];
						const ua = (axis + 1) % 3;
						const va = (axis + 2) % 3;
						const u0 = Bx[ua][idx[ua]];
						const u1 = Bx[ua][idx[ua] + 1];
						const v0 = Bx[va][idx[va]];
						const v1 = Bx[va][idx[va] + 1];
						const c: V3 = [0, 0, 0];
						c[axis] = w;
						c[ua] = (u0 + u1) / 2;
						c[va] = (v0 + v1) / 2;
						const cut = dir > 0 && ((axis === 1 && Math.abs(w - qy) < 1e-6) || (axis === 2 && Math.abs(w - qz) < 1e-6));
						const o: V3 = [c[0], c[1], c[2]];
						o[axis] += dir * 0.02;
						const bi = keyIdx.get(faceKey(kind, axis, dir, c, cut, o))!;
						const a = P(axis, w, u0, v0);
						const b = P(axis, w, u1, v0);
						const cc = P(axis, w, u1, v1);
						const d = P(axis, w, u0, v1);
						const quad = dir > 0 ? [a, b, cc, a, cc, d] : [a, d, cc, a, cc, b];
						for (const p of quad) {
							buckets[bi].push(p[0], p[1], p[2]);
							const t = UV(axis, p);
							uvs[bi].push(t[0], t[1]);
							nrm[bi].push(axis === 0 ? dir : 0, axis === 1 ? dir : 0, axis === 2 ? dir : 0);
						}
					}
			}
	const g = new THREE.BufferGeometry();
	const pos: number[] = [];
	const uv: number[] = [];
	const nn: number[] = [];
	buckets.forEach((bk, bi) => {
		if (!bk.length) return;
		g.addGroup(pos.length / 3, bk.length / 3, bi);
		for (let q = 0; q < bk.length; q++) pos.push(bk[q]);
		for (let q = 0; q < uvs[bi].length; q++) uv.push(uvs[bi][q]);
		for (let q = 0; q < nrm[bi].length; q++) nn.push(nrm[bi][q]);
	});
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	return g;
};

const Shell: React.FC<{mm: MM}> = ({mm}) => {
	const k = useContext(KeepCtx);
	const ky = Math.round(k.y * 100) / 100;
	const kz = Math.round(k.z * 100) / 100;
	const geo = useMemo(() => buildShell(SHELL, ky, kz), [ky, kz]);
	const mats = useMemo(() => KEYS.map((key) => mm[key]), [mm]);
	return (
		<mesh geometry={geo} material={mats} castShadow receiveShadow>
			<Edges threshold={20} color={INK} lineWidth={1.7} />
		</mesh>
	);
};

// ===========================================================================
// Arch infill (the spandrels above each arch, inside the rectangular wall hole), cut exactly
// ===========================================================================

const clip2 = (pts: [number, number][], f: (p: [number, number]) => number): [number, number][] => {
	const out: [number, number][] = [];
	for (let i = 0; i < pts.length; i++) {
		const a = pts[i];
		const b = pts[(i + 1) % pts.length];
		const fa = f(a);
		const fb = f(b);
		if (fa >= 0) out.push(a);
		if (fa >= 0 !== fb >= 0) {
			const t = fa / (fa - fb);
			out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
		}
	}
	return out;
};

const archGeo = (o: Arch, kz: number, ky: number) => {
	const R = aR(o);
	const mid = (o.a0 + o.a1) / 2;
	const top = aTop(o);
	const N = 12;
	const left: [number, number][] = [
		[o.a0, o.ys],
		[o.a0, top],
		[mid, top],
		[mid, o.ys + R],
	];
	for (let i = 1; i < N; i++) {
		const th = Math.PI / 2 + ((Math.PI / 2) * i) / N;
		left.push([mid + R * Math.cos(th), o.ys + R * Math.sin(th)]);
	}
	const right = left.map(([u, v]) => [2 * mid - u, v] as [number, number]).reverse();
	const w0 = o.c - o.th / 2;
	let w1 = o.c + o.th / 2;
	if (o.ax === 'z') w1 = Math.min(w1, kz);
	if (w1 <= w0 + 1e-4) return null;
	const geos: THREE.BufferGeometry[] = [];
	for (const half of [left, right]) {
		let p = half;
		if (ky < BIG / 2) p = clip2(p, (q) => ky - q[1]);
		if (o.ax === 'x' && kz < BIG / 2) p = clip2(p, (q) => kz - q[0]);
		if (p.length < 3) continue;
		const s = new THREE.Shape(p.map(([u, v]) => new THREE.Vector2(u, v)));
		const g = new THREE.ExtrudeGeometry(s, {depth: w1 - w0, bevelEnabled: false, curveSegments: 1});
		if (o.ax === 'z') g.translate(0, 0, w0);
		else {
			g.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.PI / 2));
			g.translate(w1, 0, 0);
		}
		geos.push(g.index ? g.toNonIndexed() : g);
	}
	if (!geos.length) return null;
	// regroup: 0 = outer face, 1 = inner face, 2 = intrados / sides, 3 = section
	const wA = o.ax === 'z' ? 2 : 0;
	const uA = o.ax === 'z' ? 0 : 2;
	const buckets: number[][] = [[], [], [], []];
	const nb: number[][] = [[], [], [], []];
	const ub: number[][] = [[], [], [], []];
	const va = new THREE.Vector3();
	const vb = new THREE.Vector3();
	const vc = new THREE.Vector3();
	for (const g of geos) {
		const pos = g.getAttribute('position');
		for (let t = 0; t < pos.count; t += 3) {
			va.fromBufferAttribute(pos, t);
			vb.fromBufferAttribute(pos, t + 1);
			vc.fromBufferAttribute(pos, t + 2);
			const n = new THREE.Vector3().subVectors(vb, va).cross(new THREE.Vector3().subVectors(vc, va));
			if (n.lengthSq() < 1e-14) continue;
			n.normalize();
			const cen = new THREE.Vector3().add(va).add(vb).add(vc).multiplyScalar(1 / 3);
			const na = [n.x, n.y, n.z];
			const ca = [cen.x, cen.y, cen.z];
			let bi = 2;
			if (na[1] > 0.99 && Math.abs(ca[1] - ky) < 1e-3) bi = 3;
			else if (na[2] > 0.99 && Math.abs(ca[2] - kz) < 1e-3) bi = 3;
			else if (Math.abs(na[wA]) > 0.99) bi = Math.sign(na[wA]) === o.out ? 0 : 1;
			else if (Math.abs(na[uA]) > 0.99 && o.ax === 'x' && Math.abs(ca[2] - kz) < 1e-3) bi = 3;
			for (const v of [va, vb, vc]) {
				buckets[bi].push(v.x, v.y, v.z);
				nb[bi].push(n.x, n.y, n.z);
				ub[bi].push(wA === 2 ? v.x : v.z, v.y);
			}
		}
	}
	const out = new THREE.BufferGeometry();
	const P: number[] = [];
	const Nn: number[] = [];
	const U: number[] = [];
	buckets.forEach((b, i) => {
		if (!b.length) return;
		out.addGroup(P.length / 3, b.length / 3, i);
		P.push(...b);
		Nn.push(...nb[i]);
		U.push(...ub[i]);
	});
	out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
	out.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
	out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
	return out;
};

const ArchFill: React.FC<{mm: MM; o: Arch}> = ({mm, o}) => {
	const k = useContext(KeepCtx);
	const kz = k.z >= BIG / 2 ? BIG : q3(k.z);
	const ky = k.y >= BIG / 2 ? BIG : q3(k.y);
	const geo = useMemo(() => archGeo(o, kz, ky), [o, kz, ky]);
	const inner = o.kind === 'open' ? mm.ext : o.kind === 'niche' ? mm.qibla : o.c === QC ? mm.qibla : mm.int;
	const outer = o.kind === 'niche' ? mm.mihrab : mm.ext;
	const mats = useMemo(() => [outer, inner, o.kind === 'niche' ? mm.mihrab : mm.int, mm.secBrick], [outer, inner, o.kind, mm]);
	if (!geo) return null;
	return (
		<mesh geometry={geo} material={mats} castShadow receiveShadow>
			<Edges threshold={20} color={INK} lineWidth={1.5} />
		</mesh>
	);
};

// ---- arch frames, leaves, fanlights, decorative bands ----

const annulusCache = new Map<string, THREE.ExtrudeGeometry>();
const halfAnnulus = (R: number, bw: number, d: number) => {
	const key = `${R}|${bw}|${d}`;
	const hit = annulusCache.get(key);
	if (hit) return hit;
	const s = new THREE.Shape();
	const N = 24;
	s.moveTo(R + bw, 0);
	for (let i = 1; i <= N; i++) s.lineTo((R + bw) * Math.cos((Math.PI * i) / N), (R + bw) * Math.sin((Math.PI * i) / N));
	for (let i = N; i >= 0; i--) s.lineTo(R * Math.cos((Math.PI * i) / N), R * Math.sin((Math.PI * i) / N));
	const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false, curveSegments: 1});
	annulusCache.set(key, g);
	return g;
};

const ArchFrame: React.FC<{mm: MM; o: Arch}> = ({mm, o}) => {
	const {a0, a1, ys, kind, out, th, fl} = o;
	const R = aR(o);
	const mid = (a0 + a1) / 2;
	const parts: React.ReactNode[] = [];
	let n = 0;
	const B = (u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, mat: THREE.Material, edges = true, lw = 1.1) => {
		const wa = Math.min(w0, w1);
		const wb = Math.max(w0, w1);
		const [mn, mx]: [V3, V3] = o.ax === 'z' ? [[u0, v0, o.c + wa], [u1, v1, o.c + wb]] : [[o.c + wa, v0, u0], [o.c + wb, v1, u1]];
		parts.push(<CB key={n++} min={mn} max={mx} mat={mat} edges={edges} lw={lw} />);
	};
	const s = o.ax === 'z' ? 1 : -1; // local z of the arc frame = s * w
	const arcAt = (kids: React.ReactNode) =>
		parts.push(
			<At key={n++} p={o.ax === 'z' ? [mid, ys, o.c] : [o.c, ys, mid]} rot={o.ax === 'z' ? 0 : -Math.PI / 2}>
				{kids}
			</At>,
		);
	const band = (face: 1 | -1, mat: THREE.Material, bw: number, yb: number) => {
		const w = (face * th) / 2;
		B(a0 - bw, a0, yb, ys, w, w + face * 0.02, mat, true, 0.9);
		B(a1, a1 + bw, yb, ys, w, w + face * 0.02, mat, true, 0.9);
		const z0 = s * face > 0 ? s * w : s * w - 0.02;
		arcAt(
			<mesh geometry={halfAnnulus(R, bw, 0.02)} position={[0, 0, z0]} material={mat} castShadow>
				<Edges threshold={20} color={INK} lineWidth={1} />
			</mesh>,
		);
	};
	const fan = (wz: number, spokes: number, glass: THREE.Material) =>
		arcAt(
			<group position={[0, 0, s * wz]}>
				<mesh material={glass}>
					<circleGeometry args={[R - 0.02, 24, 0, Math.PI]} />
				</mesh>
				<mesh material={mm.frame}>
					<torusGeometry args={[R - 0.03, 0.03, 6, 24, Math.PI]} />
					<Outlines thickness={0.003} color={INK} />
				</mesh>
				{Array.from({length: spokes}, (_, i) => {
					const a = (Math.PI * (i + 1)) / (spokes + 1);
					return (
						<mesh key={i} position={[(Math.cos(a) * R) / 2, (Math.sin(a) * R) / 2, 0]} rotation={[0, 0, a]} material={mm.frame}>
							<boxGeometry args={[R - 0.04, 0.025, 0.03]} />
						</mesh>
					);
				})}
				<mesh position={[0, 0.06, 0.005]} material={mm.gold}>
					<circleGeometry args={[0.1, 16, 0, Math.PI]} />
				</mesh>
			</group>,
		);
	if (kind === 'win') {
		const f = 0.05;
		B(a0, a0 + f, o.y0, ys, -0.035, 0.035, mm.frame);
		B(a1 - f, a1, o.y0, ys, -0.035, 0.035, mm.frame);
		B(a0 + f, a1 - f, o.y0, o.y0 + f, -0.035, 0.035, mm.frame);
		B(a0, a1, ys - 0.03, ys + 0.02, -0.035, 0.035, mm.frame);
		const lw = (a1 - a0 - 2 * f) / 2;
		for (let l = 0; l < 2; l++) {
			const u0 = a0 + f + l * lw + 0.004;
			const u1 = u0 + lw - 0.008;
			B(u0, u0 + 0.035, o.y0 + f, ys - 0.03, -0.02, 0.025, mm.frame, true, 0.9);
			B(u1 - 0.035, u1, o.y0 + f, ys - 0.03, -0.02, 0.025, mm.frame, true, 0.9);
			B(u0 + 0.035, u1 - 0.035, o.y0 + f, o.y0 + f + 0.035, -0.02, 0.025, mm.frame, true, 0.9);
			B(u0 + 0.035, u1 - 0.035, ys - 0.065, ys - 0.03, -0.02, 0.025, mm.frame, true, 0.9);
			B(u0 + 0.035, u1 - 0.035, o.y0 + f + 0.035, ys - 0.065, -0.004, 0.004, mm.glass, false);
			B(u0 + 0.035, u1 - 0.035, (o.y0 + ys) / 2 - 0.015, (o.y0 + ys) / 2 + 0.015, -0.01, 0.01, mm.frame, false);
		}
		for (let u = a0 + 0.12; u < a1 - 0.08; u += 0.13) B(u - 0.008, u + 0.008, o.y0 + f, ys - 0.03, -out * 0.06, -out * 0.045, mm.steelDark, false); // teralis
		fan(0, 3, mm.stained);
		B(a0 - 0.06, a1 + 0.06, o.y0 - 0.05, o.y0, (out * th) / 2, out * (th / 2 + 0.07), mm.trim);
		B(a0 - 0.03, a1 + 0.03, o.y0 - 0.03, o.y0, (-out * th) / 2, -out * (th / 2 + 0.04), mm.trim);
		band(out, mm.trim, 0.07, o.y0 - 0.05);
	} else if (kind === 'door' || kind === 'door2') {
		const kt = 0.06;
		B(a0, a0 + kt, fl, ys, -0.065, 0.065, mm.woodDark);
		B(a1 - kt, a1, fl, ys, -0.065, 0.065, mm.woodDark);
		B(a0, a1, ys - 0.01, ys + 0.05, -0.065, 0.065, mm.woodDark);
		const leaves = kind === 'door2' ? 2 : a1 - a0 > 0.95 ? 2 : 1;
		const lw = (a1 - a0 - 2 * kt) / leaves;
		const leafMat = kind === 'door2' ? mm.wood : mm.woodDark;
		for (let l = 0; l < leaves; l++) {
			const u0 = a0 + kt + l * lw + 0.004;
			const u1 = u0 + lw - 0.008;
			B(u0, u1, fl + 0.008, ys - 0.014, -0.022, 0.022, leafMat, true, 1.1);
			for (const sd of [-1, 1]) {
				const h = ys - fl;
				B(u0 + 0.07, u1 - 0.07, fl + 0.15, fl + 0.15 + h * 0.3, sd * 0.022, sd * 0.034, mm.woodDark, true, 0.8);
				B(u0 + 0.07, u1 - 0.07, fl + 0.3 + h * 0.3, ys - 0.15, sd * 0.022, sd * 0.034, mm.woodDark, true, 0.8);
				const hu = leaves === 2 ? (l === 0 ? u1 - 0.06 : u0 + 0.06) : u1 - 0.08;
				B(hu - 0.012, hu + 0.012, fl + 0.85, fl + 1.15, sd * 0.034, sd * 0.06, mm.gold, false);
			}
		}
		fan(0, 5, mm.stained);
		band(out, kind === 'door2' ? mm.gold : mm.trim, kind === 'door2' ? 0.1 : 0.07, fl);
	} else if (kind === 'niche') {
		band(-out as 1 | -1, mm.gold, 0.1, fl);
	} else if (kind === 'open') {
		band(out, mm.trim, 0.08, ys - 0.25);
	}
	return <>{parts}</>;
};

const RectFrame: React.FC<{mm: MM; o: RectOp}> = ({mm, o}) => {
	const {a0, a1, y0, y1} = o;
	const parts: React.ReactNode[] = [];
	let n = 0;
	const B = (u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, mat: THREE.Material, edges = true, lw = 1.0) => {
		const wa = Math.min(w0, w1);
		const wb = Math.max(w0, w1);
		const [mn, mx]: [V3, V3] = o.ax === 'z' ? [[u0, v0, o.c + wa], [u1, v1, o.c + wb]] : [[o.c + wa, v0, u0], [o.c + wb, v1, u1]];
		parts.push(<CB key={n++} min={mn} max={mx} mat={mat} edges={edges} lw={lw} />);
	};
	if (o.kind === 'nako') {
		const f = 0.04;
		B(a0, a0 + f, y0, y1, -0.03, 0.03, mm.steelDark);
		B(a1 - f, a1, y0, y1, -0.03, 0.03, mm.steelDark);
		B(a0 + f, a1 - f, y0, y0 + f, -0.03, 0.03, mm.steelDark);
		B(a0 + f, a1 - f, y1 - f, y1, -0.03, 0.03, mm.steelDark);
		for (let i = 0; i < 5; i++) {
			const v = y0 + f + ((i + 0.5) * (y1 - y0 - 2 * f)) / 5;
			B(a0 + f, a1 - f, v - 0.006, v + 0.006, -0.04, 0.04, mm.glass, true, 0.7);
		}
	} else if (o.kind === 'roster') {
		for (let u = a0; u <= a1 + 1e-6; u += 0.2) B(Math.max(a0, u - 0.025), Math.min(a1, u + 0.025), y0, y1, -H2, H2, mm.trim, true, 0.9);
		for (let v = y0; v <= y1 + 1e-6; v += 0.25) B(a0, a1, Math.max(y0, v - 0.025), Math.min(y1, v + 0.025), -H2, H2, mm.trim, true, 0.9);
	} else {
		const kt = 0.05;
		B(a0, a0 + kt, o.fl, y1, -0.06, 0.06, mm.pvc);
		B(a1 - kt, a1, o.fl, y1, -0.06, 0.06, mm.pvc);
		B(a0, a1, y1 - kt, y1, -0.06, 0.06, mm.pvc);
		B(a0 + kt + 0.004, a1 - kt - 0.004, o.fl + 0.01, y1 - kt - 0.004, -0.02, 0.02, mm.pvc, true, 1.1);
		for (let sIdx = 0; sIdx < 4; sIdx++) B(a0 + 0.15, a1 - 0.15, o.fl + 0.12 + sIdx * 0.05, o.fl + 0.14 + sIdx * 0.05, -0.026, 0.026, mm.steelDark, false);
		for (const sd of [-1, 1]) B(a1 - 0.16, a1 - 0.08, o.fl + 1.0, o.fl + 1.025, sd * 0.02, sd * 0.06, mm.chrome, false);
	}
	return <>{parts}</>;
};

// ===========================================================================
// Pillars
// ===========================================================================

/** Ornate round mosque pillar profile from y = 0 to H: moulded base, cladding, gold rings, flared capital. Mats: 0 shaft, 1 gold, 2 base/capital, 3 cladding. */
const pillarProf = (H: number, r: number): PP[] => [
	[0, 0, 2],
	[r + 0.14, 0, 2],
	[r + 0.14, 0.08, 2],
	[r + 0.1, 0.12, 2],
	[r + 0.1, 0.2, 2],
	[r + 0.05, 0.24, 1],
	[r + 0.05, 0.29, 3],
	[r + 0.025, 0.31, 3],
	[r + 0.025, Math.min(0.95, H * 0.35), 1],
	[r + 0.045, Math.min(0.97, H * 0.35 + 0.02), 1],
	[r + 0.045, Math.min(1.03, H * 0.35 + 0.08), 0],
	[r, Math.min(1.05, H * 0.35 + 0.1), 0],
	[r, H - 0.6, 1],
	[r + 0.035, H - 0.58, 1],
	[r + 0.035, H - 0.52, 2],
	[r + 0.01, H - 0.5, 2],
	[r + 0.06, H - 0.34, 2],
	[r + 0.14, H - 0.2, 1],
	[r + 0.14, H - 0.14, 2],
	[r + 0.18, H - 0.12, 2],
	[r + 0.18, H, 2],
	[0, H, 2],
];

const Pillar: React.FC<{mm: MM; p: V3; H: number; r: number; umpak?: boolean}> = ({mm, p, H, r, umpak = false}) => {
	const y0 = umpak ? 0.14 : 0;
	return (
		<>
			{umpak ? <CB min={[p[0] - 0.36, p[1], p[2] - 0.36]} max={[p[0] + 0.36, p[1] + y0, p[2] + 0.36]} mat={mm.dome} sec={mm.secConc} /> : null}
			<Rev p={[p[0], p[1] + y0, p[2]]} prof={pillarProf(H - y0, r)} mats={[mm.marble, mm.gold, mm.white, mm.dome]} sec={mm.secConc} seg={32} lw={1.3} />
		</>
	);
};

// ===========================================================================
// Hall interior
// ===========================================================================

const Carpet: React.FC<{mat: THREE.Material; x0: number; x1: number; z0: number; z1: number; y: number}> = ({mat, x0, x1, z0, z1, y}) => {
	const k = useContext(KeepCtx);
	const zz = Math.min(z1, k.z);
	const ok = zz > z0 + 1e-3 && k.y > y;
	const geo = useMemo(() => {
		if (!ok) return null;
		const g = new THREE.BufferGeometry();
		const v = [
			[x0, y, z0],
			[x1, y, z0],
			[x1, y, zz],
			[x0, y, zz],
		];
		g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
		g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
		g.setAttribute('uv', new THREE.Float32BufferAttribute(v.flatMap(([x, , z]) => [(x - x0) / 0.8, (-z + z1) / 1.2]), 2));
		g.setIndex([0, 3, 2, 0, 2, 1]);
		return g;
	}, [ok, x0, x1, z0, zz, y, z1]);
	if (!geo) return null;
	return <mesh geometry={geo} material={mat} receiveShadow />;
};

/** Flat picture panel on a wall (plane with its own UVs), facing the room. */
const Panel: React.FC<{p: V3; rot: number; w: number; h: number; mat: THREE.Material; frame?: THREE.Material; d?: number}> = ({p, rot, w, h, mat, frame, d = 0.03}) => (
	<At p={p} rot={rot}>
		{frame ? (
			<mesh position={[0, 0, d / 2]} material={frame} castShadow>
				<boxGeometry args={[w + 0.08, h + 0.08, d]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
		) : null}
		<mesh position={[0, 0, d + 0.002]} material={mat}>
			<planeGeometry args={[w, h]} />
		</mesh>
	</At>
);

const Mimbar: React.FC<{mm: MM}> = ({mm}) => (
	<Furn o={[1.45, FL, ZQ + T]}>
		<CB min={[-0.45, 0, 0]} max={[0.45, 1.0, 0.62]} mat={mm.woodDark} sec={mm.wood} />
		{[-1, 1].map((sd) => (
			<React.Fragment key={sd}>
				<CB min={[sd > 0 ? 0.45 : -0.462, 0.15, 0.08]} max={[sd > 0 ? 0.462 : -0.45, 0.85, 0.54]} mat={mm.wood} lw={0.9} />
				<Rod a={[sd * 0.4, 0, 1.46]} b={[sd * 0.4, 1.0, 1.46]} r={0.03} mat={mm.woodDark} />
				<Rod a={[sd * 0.4, 1.0, 1.46]} b={[sd * 0.4, 1.75, 0.62]} r={0.025} mat={mm.woodDark} />
				<Rod a={[sd * 0.4, 0.75, 0.9]} b={[sd * 0.4, 1.75, 0.9]} r={0.018} mat={mm.woodDark} />
				<Rod a={[sd * 0.4, 0.5, 1.18]} b={[sd * 0.4, 1.4, 1.18]} r={0.018} mat={mm.woodDark} />
				<Rod a={[sd * 0.42, 1.0, 0.58]} b={[sd * 0.42, 2.35, 0.58]} r={0.03} mat={mm.woodDark} />
				<Rod a={[sd * 0.42, 1.0, 0.04]} b={[sd * 0.42, 2.35, 0.04]} r={0.03} mat={mm.woodDark} />
				<Cyl p={[sd * 0.4, 1.0, 1.46]} r={0.045} h={0.08} mat={mm.gold} />
			</React.Fragment>
		))}
		<CB min={[-0.34, 0, 0.62]} max={[0.34, 0.75, 0.9]} mat={mm.wood} sec={mm.wood} />
		<CB min={[-0.34, 0, 0.9]} max={[0.34, 0.5, 1.18]} mat={mm.wood} sec={mm.wood} />
		<CB min={[-0.34, 0, 1.18]} max={[0.34, 0.25, 1.46]} mat={mm.wood} sec={mm.wood} />
		{[0.75, 0.5, 0.25].map((y, i) => (
			<CB key={y} min={[-0.25, y, 0.64 + i * 0.28]} max={[0.25, y + 0.012, 0.88 + i * 0.28]} mat={mm.green} edges={false} />
		))}
		<CB min={[-0.36, 1.0, 0.08]} max={[0.36, 1.09, 0.52]} mat={mm.green} />
		<CB min={[-0.45, 1.0, 0]} max={[0.45, 2.35, 0.06]} mat={mm.woodDark} />
		<CB min={[-0.3, 1.3, 0.06]} max={[0.3, 2.1, 0.07]} mat={mm.mihrab} lw={0.9} />
		<CB min={[-0.48, 2.35, 0]} max={[0.48, 2.45, 0.62]} mat={mm.wood} />
		<CB min={[-0.5, 2.45, -0.02]} max={[0.5, 2.5, 0.64]} mat={mm.gold} lw={0.9} />
		<Rev p={[0, 2.5, 0.31]} prof={onion(0.3, 0, 0.42)} mats={[mm.dome]} sec={mm.wood} seg={24} lw={1} />
		<Rev p={[0, 2.92, 0.31]} prof={[[0, 0, 0], [0.02, 0, 0], ...ballPts(0.04, 0.06, 6), [0, 0.12, 0]]} mats={[mm.gold]} seg={12} lw={0.8} />
	</Furn>
);

const MicStand: React.FC<{mm: MM; p: V3}> = ({mm, p}) => (
	<>
		<Cyl p={p} r={0.13} h={0.02} mat={mm.black} />
		<Rod a={[p[0], p[1], p[2]]} b={[p[0], p[1] + 1.25, p[2]]} r={0.012} mat={mm.black} />
		<Rod a={[p[0], p[1] + 1.25, p[2]]} b={[p[0] - 0.12, p[1] + 1.42, p[2] + 0.12]} r={0.008} mat={mm.black} />
		<At p={[p[0] - 0.12, p[1] + 1.42, p[2] + 0.12]}>
			<mesh rotation={[0.8, 0, 0.6]} material={mm.steelDark}>
				<cylinderGeometry args={[0.022, 0.016, 0.13, 10]} />
				<Outlines thickness={0.003} color={INK} />
			</mesh>
		</At>
	</>
);

const Bookcase: React.FC<{mm: MM; o: V3; r: number; w: number; h: number; d?: number; seed: number}> = ({mm, o, r, w, h, d = 0.32, seed}) => {
	const rnd = mulberry32(seed);
	const shelves = [0.06, h / 2];
	const mats = [mm.book1, mm.book2, mm.book3, mm.book1, mm.book4];
	const books: React.ReactNode[] = [];
	shelves.forEach((y0, si) => {
		let x = -w / 2 + 0.05;
		while (x < w / 2 - 0.08) {
			const bw = 0.03 + rnd() * 0.025;
			const bh = (h / 2 - 0.12) * (0.6 + rnd() * 0.35);
			books.push(<CB key={`${si}-${x}`} min={[x, y0 + 0.02, 0.04]} max={[x + bw, y0 + 0.02 + bh, d - 0.05]} mat={mats[Math.floor(rnd() * mats.length)]} lw={0.6} />);
			x += bw + 0.004;
		}
	});
	return (
		<Furn o={o} r={r}>
			<CB min={[-w / 2, 0, 0]} max={[w / 2, h, 0.02]} mat={mm.wood} />
			<CB min={[-w / 2, 0, 0]} max={[-w / 2 + 0.025, h, d]} mat={mm.woodDark} />
			<CB min={[w / 2 - 0.025, 0, 0]} max={[w / 2, h, d]} mat={mm.woodDark} />
			<CB min={[-w / 2, 0, 0]} max={[w / 2, 0.06, d]} mat={mm.woodDark} />
			<CB min={[-w / 2, h / 2, 0]} max={[w / 2, h / 2 + 0.02, d]} mat={mm.woodDark} />
			<CB min={[-w / 2 - 0.02, h, -0.0]} max={[w / 2 + 0.02, h + 0.03, d + 0.02]} mat={mm.woodDark} />
			{books}
			{/* folded sajadah pile on top */}
			{[0, 1, 2, 3].map((i) => (
				<CB key={`s${i}`} min={[-w / 2 + 0.08, h + 0.03 + i * 0.03, 0.04]} max={[-w / 2 + 0.5, h + 0.06 + i * 0.03, d - 0.02]} mat={[mm.sajadah, mm.green, mm.book3, mm.sajadah][i]} lw={0.7} />
			))}
		</Furn>
	);
};

const Lemari: React.FC<{mm: MM; o: V3; r: number}> = ({mm, o, r}) => (
	<Furn o={o} r={r}>
		<CB min={[-0.6, 0, 0]} max={[0.6, 1.9, 0.5]} mat={mm.wood} sec={mm.woodDark} />
		<CB min={[-0.62, 1.9, -0.0]} max={[0.62, 1.96, 0.53]} mat={mm.woodDark} />
		<CB min={[-0.57, 0.08, 0.5]} max={[-0.01, 1.85, 0.52]} mat={mm.wood} lw={1} />
		<CB min={[0.01, 0.08, 0.5]} max={[0.57, 1.85, 0.52]} mat={mm.wood} lw={1} />
		{[-1, 1].map((sd) => (
			<React.Fragment key={sd}>
				<CB min={[sd * 0.06 - 0.012, 0.85, 0.52]} max={[sd * 0.06 + 0.012, 1.15, 0.55]} mat={mm.gold} edges={false} />
				<CB min={[sd > 0 ? 0.1 : -0.47, 0.25, 0.52]} max={[sd > 0 ? 0.47 : -0.1, 0.75, 0.53]} mat={mm.woodDark} lw={0.7} />
				<CB min={[sd > 0 ? 0.1 : -0.47, 1.1, 0.52]} max={[sd > 0 ? 0.47 : -0.1, 1.75, 0.53]} mat={mm.woodDark} lw={0.7} />
			</React.Fragment>
		))}
	</Furn>
);

const Hijab: React.FC<{mm: MM; z: number; x0: number; x1: number}> = ({mm, z, x0, x1}) => {
	const nP = Math.max(1, Math.round((x1 - x0) / 1.0));
	const pw = (x1 - x0) / nP;
	const parts: React.ReactNode[] = [];
	for (let i = 0; i < nP; i++) {
		const a = x0 + i * pw + 0.01;
		const b = a + pw - 0.02;
		parts.push(
			<React.Fragment key={i}>
				<CB min={[a, FL + 0.08, z - 0.025]} max={[a + 0.05, FL + 1.6, z + 0.025]} mat={mm.woodDark} />
				<CB min={[b - 0.05, FL + 0.08, z - 0.025]} max={[b, FL + 1.6, z + 0.025]} mat={mm.woodDark} />
				<CB min={[a + 0.05, FL + 1.53, z - 0.025]} max={[b - 0.05, FL + 1.6, z + 0.025]} mat={mm.woodDark} />
				<CB min={[a + 0.05, FL + 0.08, z - 0.025]} max={[b - 0.05, FL + 0.18, z + 0.025]} mat={mm.woodDark} />
				<CB min={[a + 0.05, FL + 0.18, z - 0.006]} max={[b - 0.05, FL + 0.7, z + 0.006]} mat={mm.green} lw={0.8} />
				{Array.from({length: 7}, (_, j) => {
					const u = a + 0.05 + ((b - a - 0.1) * (j + 1)) / 8;
					return <CB key={`v${j}`} min={[u - 0.008, FL + 0.7, z - 0.012]} max={[u + 0.008, FL + 1.53, z + 0.012]} mat={mm.wood} edges={false} />;
				})}
				{Array.from({length: 5}, (_, j) => {
					const v = FL + 0.7 + (0.83 * (j + 1)) / 6;
					return <CB key={`h${j}`} min={[a + 0.05, v - 0.008, z - 0.012]} max={[b - 0.05, v + 0.008, z + 0.012]} mat={mm.wood} edges={false} />;
				})}
				{[a + 0.03, b - 0.03].map((x) => (
					<CB key={`f${x}`} min={[x - 0.04, FL, z - 0.2]} max={[x + 0.04, FL + 0.08, z + 0.2]} mat={mm.woodDark} />
				))}
			</React.Fragment>,
		);
	}
	return <>{parts}</>;
};

const KotakAmal: React.FC<{mm: MM; o: V3; r?: number}> = ({mm, o, r = 0}) => (
	<Furn o={o} r={r}>
		{[
			[-0.17, -0.13],
			[0.17, -0.13],
			[-0.17, 0.13],
			[0.17, 0.13],
		].map(([x, z]) => (
			<CB key={`${x}${z}`} min={[x - 0.02, 0, z - 0.02]} max={[x + 0.02, 0.55, z + 0.02]} mat={mm.woodDark} />
		))}
		<CB min={[-0.21, 0.55, -0.17]} max={[0.21, 0.95, 0.17]} mat={mm.green} sec={mm.wood} />
		<CB min={[-0.23, 0.95, -0.19]} max={[0.23, 0.98, 0.19]} mat={mm.woodDark} />
		<CB min={[-0.08, 0.98, -0.012]} max={[0.08, 0.981, 0.012]} mat={mm.black} edges={false} />
		<CB min={[-0.03, 0.7, 0.17]} max={[0.03, 0.78, 0.18]} mat={mm.gold} edges={false} />
		<CB min={[-0.15, 0.8, 0.17]} max={[0.15, 0.9, 0.175]} mat={mm.white} edges={false} />
	</Furn>
);

const Rehal: React.FC<{mm: MM; p: V3; rot: number}> = ({mm, p, rot}) => (
	<At p={p} rot={rot}>
		{[-1, 1].map((sd) => (
			<mesh key={sd} position={[0, 0.1, sd * 0.06]} rotation={[sd * 0.75, 0, 0]} material={mm.wood} castShadow>
				<boxGeometry args={[0.32, 0.28, 0.012]} />
				<Edges threshold={20} color={INK} lineWidth={0.8} />
			</mesh>
		))}
		<mesh position={[0, 0.2, 0.01]} rotation={[-0.75, 0, 0]} material={mm.book1} castShadow>
			<boxGeometry args={[0.24, 0.17, 0.035]} />
			<Edges threshold={20} color={INK} lineWidth={0.8} />
		</mesh>
	</At>
);

const Fan: React.FC<{mm: MM; p: V3; a: number}> = ({mm, p, a}) => (
	<>
		<Rod a={[p[0], p[1], p[2]]} b={[p[0], p[1] - 0.4, p[2]]} r={0.015} mat={mm.white} />
		<At p={[p[0], p[1] - 0.48, p[2]]} rot={a}>
			<mesh material={mm.white} castShadow>
				<cylinderGeometry args={[0.11, 0.09, 0.1, 18]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
			{[0, 1, 2].map((i) => (
				<mesh key={i} position={[0.36 * Math.cos((i * 2 * Math.PI) / 3), -0.02, 0.36 * Math.sin((i * 2 * Math.PI) / 3)]} rotation={[0, (-i * 2 * Math.PI) / 3, 0.06]} material={mm.white} castShadow>
					<boxGeometry args={[0.55, 0.012, 0.11]} />
					<Edges threshold={20} color={INK} lineWidth={0.8} />
				</mesh>
			))}
		</At>
	</>
);

const Chandelier: React.FC<{mm: MM}> = ({mm}) => {
	const lamps1 = hornAngles(10, 0);
	const lamps2 = hornAngles(6, Math.PI / 6);
	return (
		<>
			<Rod a={[0, 7.45, 0]} b={[0, 4.72, 0]} r={0.012} mat={mm.gold} ol={0.002} />
			<Rev
				p={[0, 0, 0]}
				prof={[[0, 3.92, 1], [0.05, 3.95, 1], [0.11, 4.1, 1], [0.07, 4.3, 0], [0.05, 4.6, 0], [0.1, 4.64, 0], [0.1, 4.7, 0], [0, 4.73, 0]]}
				mats={[mm.gold, mm.lamp]}
				sec={mm.gold}
				seg={20}
				lw={1}
			/>
			<Rev p={[0, 0, 0]} prof={ring(0.66, 0.71, 4.26, 4.31)} mats={[mm.gold]} sec={mm.gold} seg={36} lw={1} />
			<Rev p={[0, 0, 0]} prof={ring(0.41, 0.45, 4.55, 4.59)} mats={[mm.gold]} sec={mm.gold} seg={30} lw={1} />
			{lamps1.map((a) => (
				<React.Fragment key={`a${a}`}>
					<Rod a={[0, 4.18, 0]} b={[0.685 * Math.sin(a), 4.28, 0.685 * Math.cos(a)]} r={0.009} mat={mm.gold} ol={0} />
					<Cyl p={[0.685 * Math.sin(a), 4.31, 0.685 * Math.cos(a)]} r={0.025} h={0.08} mat={mm.white} ol={0.002} />
					<At p={[0.685 * Math.sin(a), 4.43, 0.685 * Math.cos(a)]}>
						<mesh material={mm.lamp}>
							<sphereGeometry args={[0.045, 10, 8]} />
							<Outlines thickness={0.003} color={INK} />
						</mesh>
					</At>
				</React.Fragment>
			))}
			{lamps2.map((a) => (
				<React.Fragment key={`b${a}`}>
					<Rod a={[0, 4.45, 0]} b={[0.43 * Math.sin(a), 4.57, 0.43 * Math.cos(a)]} r={0.008} mat={mm.gold} ol={0} />
					<At p={[0.43 * Math.sin(a), 4.65, 0.43 * Math.cos(a)]}>
						<mesh material={mm.lamp}>
							<sphereGeometry args={[0.04, 10, 8]} />
							<Outlines thickness={0.003} color={INK} />
						</mesh>
					</At>
				</React.Fragment>
			))}
		</>
	);
};

const HallInterior: React.FC<{mm: MM}> = ({mm}) => {
	const IX = HX - T;
	const IZQ = ZQ + T;
	const IZF = ZF - T;
	return (
		<>
			<Carpet mat={mm.carpet} x0={-IX + 0.02} x1={IX - 0.02} z0={IZQ + 0.02} z1={IZF - 0.02} y={FL + 0.012} />
			{/* soko guru: the 4 main pillars carrying the ring of balok under the dome */}
			{[
				[-SG, -SG],
				[SG, -SG],
				[-SG, SG],
				[SG, SG],
			].map(([x, z]) => (
				<Pillar key={`${x}${z}`} mm={mm} p={[x, FL, z]} H={3.5 - FL} r={0.17} umpak />
			))}
			<Chandelier mm={mm} />
			{/* mihrab: imam's sajadah, mic, niche lamp */}
			<CB min={[-0.42, FL + 0.012, IZQ + 0.25]} max={[0.42, FL + 0.02, IZQ + 1.45]} mat={mm.gold} edges={false} />
			<CB min={[-0.38, FL + 0.02, IZQ + 0.29]} max={[0.38, FL + 0.026, IZQ + 1.41]} mat={mm.sajadah} lw={0.7} />
			<MicStand mm={mm} p={[0.62, FL + 0.012, IZQ + 0.55]} />
			<Rod a={[0, MT, -4.45]} b={[0, MT - 0.45, -4.45]} r={0.008} mat={mm.gold} ol={0} />
			<At p={[0, MT - 0.55, -4.45]}>
				<mesh material={mm.lamp}>
					<cylinderGeometry args={[0.07, 0.1, 0.16, 8]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
			</At>
			<Mimbar mm={mm} />
			{/* qibla wall: prayer-time board, clock */}
			<Panel p={[-1.5, 2.5, IZQ]} rot={0} w={0.9} h={0.56} mat={mm.jadwal} frame={mm.black} d={0.05} />
			<Panel p={[-1.5, 3.2, IZQ]} rot={0} w={0.34} h={0.34} mat={mm.clock} frame={mm.woodDark} d={0.04} />
			{/* kaligrafi frames on the side walls */}
			<Panel p={[IX, 2.3, -1.3]} rot={-Math.PI / 2} w={0.8} h={0.45} mat={mm.kaligrafi} frame={mm.gold} />
			<Panel p={[IX, 2.3, 1.3]} rot={-Math.PI / 2} w={0.8} h={0.45} mat={mm.kaligrafi} frame={mm.gold} />
			<Panel p={[-IX, 2.3, -0.6]} rot={Math.PI / 2} w={1.1} h={0.55} mat={mm.kaligrafi} frame={mm.gold} />
			{/* Al-Qur'an shelf under the back-right window, lemari for sajadah + sarung on the left wall */}
			<Bookcase mm={mm} o={[IX, FL, -2.6]} r={3} w={1.2} h={0.9} seed={11} />
			<Lemari mm={mm} o={[-IX, FL, 0.9]} r={1} />
			{/* women's area at the front right, behind a hijab screen */}
			<Hijab mm={mm} z={2.3} x0={0.7} x1={IX} />
			<Bookcase mm={mm} o={[IX, FL, 3.15]} r={3} w={1.0} h={0.8} seed={23} />
			{[1.2, 1.5, 1.8].map((x) => (
				<React.Fragment key={x}>
					<Cyl p={[x, FL + 0.95, 3.45]} r={0.05} r2={0.02} h={0.12} mat={mm.fabricW} />
					<Cyl p={[x, FL + 0.18, 3.45]} r={0.2} r2={0.07} h={0.8} mat={mm.fabricW} />
				</React.Fragment>
			))}
			<Rod a={[1.0, FL, 3.45]} b={[1.0, FL + 1.12, 3.45]} r={0.015} mat={mm.steel} />
			<Rod a={[2.0, FL, 3.45]} b={[2.0, FL + 1.12, 3.45]} r={0.015} mat={mm.steel} />
			<Rod a={[1.0, FL + 1.1, 3.45]} b={[2.0, FL + 1.1, 3.45]} r={0.012} mat={mm.steel} />
			<KotakAmal mm={mm} o={[-1.0, FL, 3.45]} r={2} />
			{/* rehal with Al-Qur'an */}
			<Rehal mm={mm} p={[-1.1, FL + 0.012, -1.0]} rot={0} />
			<Rehal mm={mm} p={[0.9, FL + 0.012, -0.6]} rot={0.3} />
			<Rehal mm={mm} p={[-2.6, FL + 0.012, 0.6]} rot={-0.4} />
			{/* ceiling fans + wall speakers */}
			{[
				[-2.7, -2.7],
				[2.7, -2.7],
				[-2.7, 2.7],
				[2.7, 2.7],
			].map(([x, z], i) => (
				<Fan key={i} mm={mm} p={[x, WT, z]} a={i * 0.5} />
			))}
			{[-1, 1].map((sd) => (
				<At key={sd} p={[sd * (IX - 0.12), 3.2, IZF - 0.12]} rot={sd * 0.75 + Math.PI}>
					<mesh material={mm.white} castShadow>
						<boxGeometry args={[0.2, 0.3, 0.14]} />
						<Edges threshold={20} color={INK} lineWidth={0.9} />
					</mesh>
					<mesh position={[0, 0, 0.071]} material={mm.steelDark}>
						<planeGeometry args={[0.16, 0.24]} />
					</mesh>
				</At>
			))}
		</>
	);
};

// ===========================================================================
// Serambi (front porch)
// ===========================================================================

const Beduk: React.FC<{mm: MM; p: V3}> = ({mm, p}) => (
	<>
		{[-0.5, 0.5].map((dx) => (
			<React.Fragment key={dx}>
				<Rod a={[p[0] + dx, FL, p[2] - 0.35]} b={[p[0] + dx, FL + 1.05, p[2]]} r={0.04} mat={mm.woodDark} />
				<Rod a={[p[0] + dx, FL, p[2] + 0.35]} b={[p[0] + dx, FL + 1.05, p[2]]} r={0.04} mat={mm.woodDark} />
			</React.Fragment>
		))}
		<Rod a={[p[0] - 0.55, FL + 0.25, p[2]]} b={[p[0] + 0.55, FL + 0.25, p[2]]} r={0.035} mat={mm.woodDark} />
		<At p={[p[0], FL + 1.05, p[2]]}>
			<mesh rotation={[0, 0, Math.PI / 2]} material={mm.wood} castShadow>
				<cylinderGeometry args={[0.38, 0.38, 0.88, 28]} />
				<Outlines thickness={0.008} color={INK} />
			</mesh>
			{[-1, 1].map((sd) => (
				<React.Fragment key={sd}>
					<mesh position={[sd * 0.442, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mm.skin}>
						<cylinderGeometry args={[0.37, 0.37, 0.006, 28]} />
					</mesh>
					{Array.from({length: 14}, (_, i) => {
						const a = (Math.PI * 2 * i) / 14;
						return (
							<mesh key={i} position={[sd * 0.4, 0.36 * Math.sin(a), 0.36 * Math.cos(a)]} material={mm.woodDark}>
								<boxGeometry args={[0.06, 0.03, 0.03]} />
							</mesh>
						);
					})}
				</React.Fragment>
			))}
			<mesh position={[0.25, 0.5, 0.25]} rotation={[0.3, 0, -0.9]} material={mm.woodDark}>
				<cylinderGeometry args={[0.025, 0.03, 0.55, 8]} />
				<Outlines thickness={0.003} color={INK} />
			</mesh>
		</At>
	</>
);

const Kentongan: React.FC<{mm: MM; p: V3}> = ({mm, p}) => (
	<>
		<Rod a={[p[0], WT, p[2]]} b={[p[0], p[1] + 0.75, p[2]]} r={0.008} mat={mm.woodDark} ol={0} />
		<Cyl p={p} r={0.11} h={0.75} mat={mm.wood} seg={14} />
		<CB min={[p[0] - 0.02, p[1] + 0.15, p[2] + 0.07]} max={[p[0] + 0.02, p[1] + 0.6, p[2] + 0.112]} mat={mm.black} edges={false} />
	</>
);

const RakSandal: React.FC<{mm: MM; x0: number; x1: number; z: number}> = ({mm, x0, x1, z}) => {
	const sandals = [mm.sandalA, mm.sandalB, mm.sandalC];
	const rnd = mulberry32(9);
	return (
		<>
			<CB min={[x0, FL, z]} max={[x0 + 0.03, FL + 0.75, z + 0.35]} mat={mm.woodDark} />
			<CB min={[x1 - 0.03, FL, z]} max={[x1, FL + 0.75, z + 0.35]} mat={mm.woodDark} />
			{[0.05, 0.3, 0.55, 0.75].map((y) => (
				<CB key={y} min={[x0, FL + y - 0.02, z]} max={[x1, FL + y, z + 0.35]} mat={mm.wood} />
			))}
			{[0.05, 0.3, 0.55].flatMap((y) =>
				[0, 1, 2, 3].map((i) => {
					const x = x0 + 0.08 + i * ((x1 - x0 - 0.16) / 4);
					const m = sandals[Math.floor(rnd() * 3)];
					return (
						<React.Fragment key={`${y}-${i}`}>
							<CB min={[x, FL + y, z + 0.05]} max={[x + 0.09, FL + y + 0.03, z + 0.31]} mat={m} lw={0.6} />
							<CB min={[x + 0.11, FL + y, z + 0.05]} max={[x + 0.2, FL + y + 0.03, z + 0.31]} mat={m} lw={0.6} />
						</React.Fragment>
					);
				}),
			)}
		</>
	);
};

const Lantern: React.FC<{mm: MM; p: V3}> = ({mm, p}) => (
	<>
		<Rod a={[p[0], WT, p[2]]} b={[p[0], p[1] + 0.32, p[2]]} r={0.008} mat={mm.black} ol={0} />
		<Cyl p={[p[0], p[1] + 0.26, p[2]]} r={0.05} r2={0.02} h={0.08} mat={mm.black} seg={6} />
		<Cyl p={p} r={0.13} r2={0.16} h={0.26} mat={mm.lamp} seg={6} />
		<Cyl p={[p[0], p[1] - 0.04, p[2]]} r={0.08} r2={0.13} h={0.04} mat={mm.black} seg={6} />
	</>
);

const Serambi: React.FC<{mm: MM}> = ({mm}) => (
	<>
		{/* engaged pillars on the arcade piers */}
		{[-3.8, -1.3, 1.3, 3.8].map((x) => (
			<Pillar key={x} mm={mm} p={[x, FL, SZ - 0.15]} H={2.4 - FL} r={0.15} />
		))}
		<Beduk mm={mm} p={[2.7, FL, 5.05]} />
		<Kentongan mm={mm} p={[3.45, FL + 1.3, 5.9]} />
		<RakSandal mm={mm} x0={-1.85} x1={-0.75} z={ZF} />
		<Panel p={[1.35, 1.95, ZF]} rot={0} w={0.9} h={0.65} mat={mm.notice} frame={mm.woodDark} />
		{[-2.5, 0, 2.5].map((x) => (
			<Lantern key={x} mm={mm} p={[x, 3.0, 5.25]} />
		))}
		{[
			[-0.55, 0.55],
			[-2.95, -2.05],
			[2.05, 2.95],
		].map(([a, b]) => (
			<CB key={a} min={[a, FL, ZF + 0.05]} max={[b, FL + 0.012, ZF + 0.6]} mat={mm.green} edges={false} />
		))}
	</>
);

// ===========================================================================
// Wudhu area + toilets (annex on the left)
// ===========================================================================

const Wudhu: React.FC<{mm: MM}> = ({mm}) => {
	const xw = AX0 + T;
	const taps = [1.45, 1.95, 2.45, 2.95, 3.45];
	return (
		<>
			<Rod a={[xw + 0.04, FLW + 0.98, 1.15]} b={[xw + 0.04, FLW + 0.98, 3.75]} r={0.016} mat={mm.pipe} />
			<Rod a={[xw + 0.04, FLW + 0.98, 1.15]} b={[xw + 0.04, AW, 1.15]} r={0.016} mat={mm.pipe} />
			{taps.map((z) => (
				<React.Fragment key={z}>
					<Rod a={[xw + 0.04, FLW + 0.98, z]} b={[xw + 0.04, FLW + 0.82, z]} r={0.012} mat={mm.pipe} ol={0} />
					<Rod a={[xw + 0.04, FLW + 0.82, z]} b={[xw + 0.17, FLW + 0.8, z]} r={0.011} mat={mm.chrome} />
					<CB min={[xw + 0.06, FLW + 0.85, z - 0.03]} max={[xw + 0.1, FLW + 0.87, z + 0.03]} mat={mm.red} edges={false} />
					<CB min={[xw + 0.25, FLW, z - 0.17]} max={[xw + 0.47, FLW + 0.2, z + 0.17]} mat={mm.keramik} />
				</React.Fragment>
			))}
			<CB min={[xw, FLW + 1.25, 1.3]} max={[xw + 0.012, FLW + 1.75, 3.6]} mat={mm.glassDark} lw={1} />
			<CB min={[xw, FLW + 1.22, 1.27]} max={[xw + 0.01, FLW + 1.78, 3.63]} mat={mm.white} edges={false} />
			<CB min={[-6.66, S1W - 0.005, 2.4]} max={[-6.58, S1W + 0.002, 2.6]} mat={mm.steelDark} edges={false} />
			<At p={[-5.35, AW, 2.4]}>
				<mesh position={[0, -0.02, 0]} material={mm.lamp}>
					<cylinderGeometry args={[0.1, 0.1, 0.04, 16]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
			</At>
			<Panel p={[-HX, 1.95, 1.4]} rot={-Math.PI / 2} w={0.6} h={0.4} mat={mm.kaligrafi} frame={mm.white} d={0.02} />
		</>
	);
};

const Toilet: React.FC<{mm: MM; x0: number; x1: number; bakLeft: boolean}> = ({mm, x0, x1, bakLeft}) => {
	const zb = AZ0 + T;
	const bx0 = bakLeft ? x0 : x1 - 0.6;
	const bx1 = bx0 + 0.6;
	const kx = bakLeft ? (x0 + 0.6 + x1) / 2 + 0.05 : (x0 + x1 - 0.6) / 2 - 0.05;
	return (
		<>
			{/* bak mandi */}
			<CB min={[bx0, FLW, zb]} max={[bx1, FLW + 0.8, zb + 0.08]} mat={mm.kmWall} sec={mm.secBrick} />
			<CB min={[bx0, FLW, zb + 0.52]} max={[bx1, FLW + 0.8, zb + 0.6]} mat={mm.kmWall} sec={mm.secBrick} />
			<CB min={[bakLeft ? bx1 - 0.08 : bx0, FLW, zb + 0.08]} max={[bakLeft ? bx1 : bx0 + 0.08, FLW + 0.8, zb + 0.52]} mat={mm.kmWall} sec={mm.secBrick} />
			<CB min={[bx0, FLW, zb + 0.08]} max={[bx1, FLW + 0.12, zb + 0.52]} mat={mm.kmWall} sec={mm.secBrick} />
			<CB min={[bakLeft ? bx0 : bx0 + 0.08, FLW + 0.12, zb + 0.08]} max={[bakLeft ? bx1 - 0.08 : bx1, FLW + 0.68, zb + 0.52]} mat={mm.water} edges={false} />
			<Rod a={[(bx0 + bx1) / 2, FLW + 1.15, zb]} b={[(bx0 + bx1) / 2, FLW + 1.15, zb + 0.12]} r={0.012} mat={mm.chrome} />
			<Cyl p={[(bx0 + bx1) / 2 + 0.1, FLW + 0.68, zb + 0.3]} r={0.08} r2={0.09} h={0.1} mat={mm.sandalA} />
			<Rod a={[(bx0 + bx1) / 2 + 0.17, FLW + 0.76, zb + 0.3]} b={[(bx0 + bx1) / 2 + 0.32, FLW + 0.83, zb + 0.3]} r={0.012} mat={mm.sandalA} ol={0} />
			{/* kloset jongkok on a tiled step */}
			<CB min={[kx - 0.25, FLW, -0.7]} max={[kx + 0.25, FLW + 0.1, 0.0]} mat={mm.keramikKM} sec={mm.secTile} />
			<CB min={[kx - 0.21, FLW + 0.1, -0.62]} max={[kx + 0.21, FLW + 0.13, -0.08]} mat={mm.porcelain} lw={0.9} />
			<Cyl p={[kx, FLW + 0.125, -0.38]} r={0.11} h={0.008} mat={mm.steelDark} ol={0} sz={1.7} />
			<CB min={[kx - 0.2, FLW + 0.13, -0.2]} max={[kx - 0.08, FLW + 0.145, -0.1]} mat={mm.porcelain} edges={false} />
			<CB min={[kx + 0.08, FLW + 0.13, -0.2]} max={[kx + 0.2, FLW + 0.145, -0.1]} mat={mm.porcelain} edges={false} />
			<At p={[(x0 + x1) / 2, AW, -0.3]}>
				<mesh position={[0, -0.02, 0]} material={mm.lamp}>
					<cylinderGeometry args={[0.08, 0.08, 0.04, 14]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
			</At>
		</>
	);
};

// ===========================================================================
// Dome, drum, mihrab dome, crescent (lifts off in plan mode)
// ===========================================================================

const DOME_Y0 = 5.05;
const DOME_H = 2.6;
const DOME_PROF: PP[] = (() => {
	const outs: [number, number][] = [];
	const n = 28;
	for (let i = 0; i <= n; i++) {
		const s = i / n;
		const g = Math.pow(1 - s, 0.7) * (1 + 1.6 * s);
		outs.push([Math.max(0, 2.05 * g), DOME_Y0 + s * DOME_H]);
	}
	const ins = outs.map(([r, y]) => [r - 0.1, y] as [number, number]).filter(([r]) => r > 0.03);
	const innerTop = ins[ins.length - 1][1] + 0.03;
	return [[ins[0][0], DOME_Y0, 0], ...outs.map(([r, y]) => [r, y, 0] as PP), [0, innerTop, 1], ...ins.slice(1).reverse().map(([r, y]) => [r, y, 1] as PP)];
})();
const DOME_TOP = DOME_Y0 + DOME_H;

const DomeGroup: React.FC<{mm: MM}> = ({mm}) => {
	const wins = hornAngles(12, Math.PI / 12);
	return (
		<>
			{/* drum */}
			<Rev
				p={[0, 0, 0]}
				prof={[
					[1.9, RT, 0],
					[2.12, RT, 1],
					[2.12, RT + 0.12, 1],
					[2.08, RT + 0.15, 0],
					[2.08, 4.9, 1],
					[2.2, 4.95, 1],
					[2.2, DOME_Y0, 0],
					[1.9, DOME_Y0, 2],
				]}
				mats={[mm.ext, mm.gold, mm.domeIn]}
				sec={mm.secConc}
				seg={48}
			/>
			{wins.map((a) => (
				<At key={a} p={[2.085 * Math.sin(a), RT + 0.25, 2.085 * Math.cos(a)]} rot={a}>
					<mesh position={[0, 0.17, 0]} material={mm.stained}>
						<boxGeometry args={[0.24, 0.34, 0.01]} />
						<Edges threshold={20} color={INK} lineWidth={0.9} />
					</mesh>
					<mesh position={[0, 0.34, 0]} material={mm.stained}>
						<circleGeometry args={[0.12, 12, 0, Math.PI]} />
					</mesh>
					<mesh position={[0, 0.34, 0.006]} material={mm.white}>
						<torusGeometry args={[0.13, 0.015, 5, 14, Math.PI]} />
					</mesh>
				</At>
			))}
			{/* onion dome (hollow), gold band, mustaka + crescent */}
			<Rev p={[0, 0, 0]} prof={DOME_PROF} mats={[mm.dome, mm.domeIn]} sec={mm.secConc} seg={48} lw={1.6} />
			<Rev p={[0, 0, 0]} prof={ring(2.04, 2.14, DOME_Y0 + 0.02, DOME_Y0 + 0.12)} mats={[mm.gold]} sec={mm.secConc} seg={48} lw={1} />
			<Rev
				p={[0, 0, 0]}
				prof={[[0, DOME_TOP - 0.06, 0], [0.06, DOME_TOP - 0.06, 0], [0.06, DOME_TOP + 0.1, 0], ...ballPts(0.14, DOME_TOP + 0.25), [0.04, DOME_TOP + 0.41, 0], ...ballPts(0.09, DOME_TOP + 0.52), [0.02, DOME_TOP + 0.65, 0], [0, DOME_TOP + 0.68, 0]]}
				mats={[mm.gold]}
				sec={mm.gold}
				seg={20}
				lw={1}
			/>
			<At p={[0, DOME_TOP + 0.95, 0]}>
				<mesh rotation={[0, 0, -1.15 * Math.PI]} material={mm.gold}>
					<torusGeometry args={[0.24, 0.05, 8, 28, Math.PI * 1.3]} />
					<Outlines thickness={0.005} color={INK} />
				</mesh>
			</At>
			{/* small dome over the mihrab */}
			<Rev p={[0, 0, -4.45]} prof={onion(0.48, MT + 0.15, 0.72)} mats={[mm.dome]} sec={mm.secConc} seg={28} />
			<Rev p={[0, 0, -4.45]} prof={[[0, MT + 0.85, 0], [0.025, MT + 0.85, 0], ...ballPts(0.05, MT + 0.95, 6), [0.01, MT + 1.05, 0], [0, MT + 1.06, 0]]} mats={[mm.gold]} seg={12} lw={0.8} />
		</>
	);
};

// ===========================================================================
// Exterior details
// ===========================================================================

const Exterior: React.FC<{mm: MM}> = ({mm}) => (
	<>
		<CB min={[-7.8, -0.04, -5.8]} max={[7.4, 0, 8.6]} mat={mm.paving} edges={false} />
		{/* name board on the front parapet */}
		<At p={[0, (RT + PT) / 2 + 0.02, SZ]}>
			<mesh position={[0, 0, 0.02]} material={mm.green} castShadow>
				<boxGeometry args={[3.3, 0.5, 0.04]} />
				<Edges threshold={20} color={INK} lineWidth={1} />
			</mesh>
			<mesh position={[0, 0, 0.041]} material={mm.sign}>
				<planeGeometry args={[3.2, 0.42]} />
			</mesh>
		</At>
		{/* parapet pinnacles */}
		{[
			[-HX + H2, SZ - H2],
			[HX - H2, SZ - H2],
			[-HX + H2, ZQ + H2],
			[HX - H2, ZQ + H2],
			[-1.3, SZ - H2],
			[1.3, SZ - H2],
		].map(([x, z]) => (
			<React.Fragment key={`${x}${z}`}>
				<CB min={[x - 0.11, PT + 0.05, z - 0.11]} max={[x + 0.11, PT + 0.25, z + 0.11]} mat={mm.trim} sec={mm.secConc} />
				<Rev p={[x, PT + 0.25, z]} prof={onion(0.1, 0, 0.32)} mats={[mm.dome]} sec={mm.secConc} seg={16} lw={1} />
				<Rev p={[x, PT + 0.56, z]} prof={[[0, 0, 0], [0.012, 0, 0], ...ballPts(0.03, 0.04, 5), [0, 0.08, 0]]} mats={[mm.gold]} seg={10} edges={false} />
			</React.Fragment>
		))}
		{/* downpipes at the back corners */}
		{[-1, 1].map((sd) => (
			<React.Fragment key={sd}>
				<Rod a={[sd * (HX + 0.06), 0.1, ZQ + 0.35]} b={[sd * (HX + 0.06), RT + 0.05, ZQ + 0.35]} r={0.04} mat={mm.pvc} />
				<Rod a={[sd * (HX + 0.06), RT + 0.05, ZQ + 0.35]} b={[sd * (HX - 0.1), RT + 0.05, ZQ + 0.35]} r={0.04} mat={mm.pvc} />
			</React.Fragment>
		))}
		{/* potted plants beside the steps */}
		{[-1.85, 1.85].map((x) => (
			<React.Fragment key={x}>
				<Cyl p={[x, 0, SZ + 0.45]} r={0.2} r2={0.26} h={0.42} mat={mm.pot} seg={14} />
				<At p={[x, 0.75, SZ + 0.45]}>
					<mesh material={mm.leaf1} castShadow>
						<icosahedronGeometry args={[0.36, 1]} />
						<Outlines thickness={0.008} color={INK} />
					</mesh>
					<mesh position={[0.12, 0.22, 0.05]} material={mm.leaf2} castShadow>
						<icosahedronGeometry args={[0.24, 1]} />
						<Outlines thickness={0.006} color={INK} />
					</mesh>
				</At>
			</React.Fragment>
		))}
	</>
);

// ===========================================================================
// Asset
// ===========================================================================

export const Musholla: React.FC<{
	m: WM;
	t?: number;
	cutaway?: number;
	mode?: 'section' | 'plan';
	cutDepth?: number;
	menara?: boolean;
	menaraStyle?: 'menara' | 'tiang' | 'rangka';
	sound?: number;
	toren?: boolean;
	wallColor?: string;
	domeColor?: string;
	trimColor?: string;
}> = ({
	m,
	t = 0,
	cutaway = 1,
	mode = 'section',
	cutDepth = 0.5,
	menara = true,
	menaraStyle = 'menara',
	sound = 0,
	toren = true,
	wallColor = '#F2EEE3',
	domeColor = '#3F8F6B',
	trimColor = '#D9B44A',
}) => {
	const mm = useMemo(() => makeMM(m, wallColor, domeColor, trimColor), [m, wallColor, domeColor, trimColor]);
	const c = clamp01(cutaway);
	const q = (v: number) => Math.round(v * 100) / 100;
	let keepZ = BIG;
	let keepY = BIG;
	let domeLift = 0;
	let domeShow = true;
	if (mode === 'section') {
		if (c > 0) keepZ = q(lerp(SZ + 1.6, ZF - clamp01(cutDepth) * (ZF - MZ), ease(c)));
	} else {
		domeLift = ease(clamp01(c / 0.3)) * 6;
		domeShow = c < 0.3;
		if (c > 0.3) keepY = q(lerp(PT + 0.4, FL + 1.25, ease(clamp01((c - 0.3) / 0.7))));
	}
	const keep = useMemo(() => ({y: keepY, z: keepZ}), [keepY, keepZ]);
	const keepDome = useMemo(() => ({y: BIG, z: keepZ}), [keepZ]);
	const showToren = toren && keepZ > -0.1 && keepY > ART + 1.6;
	return (
		<group>
			<KeepCtx.Provider value={keep}>
				<Shell mm={mm} />
				{ARCHES.map((o, i) => (
					<React.Fragment key={i}>
						<ArchFill mm={mm} o={o} />
						<ArchFrame mm={mm} o={o} />
					</React.Fragment>
				))}
				{RECTS.map((o, i) => (
					<RectFrame key={i} mm={mm} o={o} />
				))}
				<HallInterior mm={mm} />
				<Serambi mm={mm} />
				<Wudhu mm={mm} />
				<Toilet mm={mm} x0={AX0 + T} x1={-5.45} bakLeft />
				<Toilet mm={mm} x0={-5.3} x1={-HX} bakLeft={false} />
				<Exterior mm={mm} />
			</KeepCtx.Provider>
			{domeShow ? (
				<group position={[0, domeLift, 0]}>
					<KeepCtx.Provider value={keepDome}>
						<DomeGroup mm={mm} />
					</KeepCtx.Provider>
				</group>
			) : null}
			{showToren ? (
				<group position={[-6.0, ART, -0.8]}>
					<TorenDetail m={m} t={t} color="#3E7CC0" standHeight={0.6} label={false} />
				</group>
			) : null}
			{menara ? (
				<group position={[5.7, 0, 2.6]}>
					<MenaraToa m={m} t={t} style={menaraStyle} height={11} speakers={4} sound={sound} wallColor={wallColor} domeColor={domeColor} />
				</group>
			) : null}
		</group>
	);
};
