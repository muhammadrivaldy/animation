/**
 * Vegetation + sky props for the neighbourhood: canopy trees (mangga / ketapang-like),
 * kelapa palms, pisang, bushes with flowers, grass tufts, clouds and far mountains.
 * All geometry is procedural and seeded (deterministic).
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Outlines} from '@react-three/drei';
import {INK} from './lib/ToonMaterial';
import {getToonGradient} from './lib/ToonMaterial';
import {type V3, worldUV} from './lib/geometry';
import {mulberry32} from './lib/textures';
import {Inst} from './lib/primitives';
import {type WM} from './mats';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Lumpy blob: icosphere with seeded low-frequency displacement, flattened underside. */
export const blobGeo = (r: number, seed: number, detail = 2, lump = 0.16, flatBottom = 0.55) => {
	const g = new THREE.IcosahedronGeometry(r, detail);
	const rnd = mulberry32(seed);
	const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
	const p = g.getAttribute('position');
	const v = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i);
		const n = v.clone().normalize();
		const d =
			1 +
			lump * (Math.sin(n.x * 3.1 + ph[0]) * Math.sin(n.y * 2.7 + ph[1]) + 0.6 * Math.sin(n.z * 4.3 + ph[2]) * Math.cos(n.x * 2.2 + ph[3]));
		v.multiplyScalar(d);
		if (v.y < -r * flatBottom) v.y = -r * flatBottom + (v.y + r * flatBottom) * 0.25;
		p.setXYZ(i, v.x, v.y, v.z);
	}
	g.computeVertexNormals();
	return g;
};

/** Curved strip (frond / banana leaf) along an arch in the local +x direction. */
const leafStrip = (o: {len: number; width: number; lift: number; droop: number; fold: number; teeth: number; seg?: number; tear?: number; seed?: number}) => {
	const seg = o.seg ?? 22;
	const rnd = mulberry32(o.seed ?? 1);
	const pos: number[] = [];
	const idx: number[] = [];
	for (let i = 0; i <= seg; i++) {
		const t = i / seg;
		const x = t * o.len;
		const y = Math.sin(t * Math.PI * 0.55) * o.lift - t * t * o.droop;
		let w = o.width * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.02)), 0.6);
		if (o.teeth > 0 && i % 2 === 1) w *= 1 - o.teeth; // serrated leaflets
		const tear = o.tear && rnd() < o.tear ? 0.35 : 1;
		// centre, left, right
		pos.push(x, y, 0);
		pos.push(x - w * 0.15, y - w * o.fold, -w * tear);
		pos.push(x - w * 0.15, y - w * o.fold, w);
	}
	for (let i = 0; i < seg; i++) {
		const a = i * 3;
		const b = (i + 1) * 3;
		idx.push(a, a + 1, b + 1, a, b + 1, b, a, b, b + 2, a, b + 2, a + 2);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
};

// ---------------------------------------------------------------------------
// Trees
// ---------------------------------------------------------------------------

export type TreeSpec = {at: V3; h: number; r: number; seed: number; tone?: 0 | 1 | 2};

/** Broad canopy tree: tapered trunk + 2 branches + 5–7 overlapping leaf blobs. */
export const CanopyTree: React.FC<{m: WM; s: TreeSpec}> = ({m, s}) => {
	const data = useMemo(() => {
		const rnd = mulberry32(s.seed);
		const trunkH = s.h * 0.48;
		const trunk = new THREE.CylinderGeometry(s.r * 0.07, s.r * 0.11, trunkH, 10, 4);
		trunk.translate(0, trunkH / 2, 0);
		const branches: THREE.BufferGeometry[] = [];
		for (let k = 0; k < 3; k++) {
			const ang = (k / 3) * Math.PI * 2 + rnd();
			const bl = s.r * (0.55 + rnd() * 0.25);
			const b = new THREE.CylinderGeometry(s.r * 0.03, s.r * 0.055, bl, 7);
			b.translate(0, bl / 2, 0);
			b.rotateZ(0.75);
			b.rotateY(ang);
			b.translate(0, trunkH * (0.82 + k * 0.05), 0);
			branches.push(b);
		}
		const wood = worldUV(mergeGeometries([trunk.toNonIndexed(), ...branches.map((b) => b.toNonIndexed())]), 1);
		const blobs: {geo: THREE.BufferGeometry; pos: V3; tone: number}[] = [];
		const n = 5 + Math.floor(rnd() * 3);
		for (let i = 0; i < n; i++) {
			const ang = (i / n) * Math.PI * 2 + rnd() * 0.6;
			const rr = i === 0 ? 0 : s.r * (0.42 + rnd() * 0.18);
			const br = i === 0 ? s.r * 0.72 : s.r * (0.48 + rnd() * 0.16);
			const y = s.h * 0.68 + (i === 0 ? s.r * 0.25 : (rnd() - 0.35) * s.r * 0.45);
			blobs.push({geo: blobGeo(br, s.seed * 31 + i, 2, 0.14), pos: [Math.cos(ang) * rr, y, Math.sin(ang) * rr], tone: (i + (s.tone ?? 0)) % 3});
		}
		return {wood, blobs};
	}, [s.h, s.r, s.seed, s.tone]);
	const tones = [m.leaf1, m.leaf2, m.leaf3];
	return (
		<group position={s.at}>
			<mesh geometry={data.wood} material={m.bark} castShadow>
				<Outlines thickness={0.018} color={INK} />
			</mesh>
			{data.blobs.map((b, i) => (
				<mesh key={i} geometry={b.geo} material={tones[b.tone]} position={b.pos} castShadow receiveShadow>
					<Outlines thickness={0.03} color={INK} />
				</mesh>
			))}
		</group>
	);
};

/** Kelapa: leaning, curved trunk with ring texture + drooping serrated fronds + coconuts. */
export const Palm: React.FC<{m: WM; at: V3; h: number; lean?: number; dir?: number; seed: number}> = ({m, at, h, lean = 0.9, dir = 0, seed}) => {
	const data = useMemo(() => {
		const rnd = mulberry32(seed);
		const top = new THREE.Vector3(Math.cos(dir) * lean, h, Math.sin(dir) * lean);
		const curve = new THREE.CubicBezierCurve3(
			new THREE.Vector3(0, 0, 0),
			new THREE.Vector3(Math.cos(dir) * lean * 0.05, h * 0.4, Math.sin(dir) * lean * 0.05),
			new THREE.Vector3(Math.cos(dir) * lean * 0.6, h * 0.75, Math.sin(dir) * lean * 0.6),
			top,
		);
		const tube = new THREE.TubeGeometry(curve, 24, 0.13, 10, false);
		// taper: shrink radius towards the top
		const p = tube.getAttribute('position');
		const v = new THREE.Vector3();
		const segs = 24;
		const rings = 11;
		for (let i = 0; i <= segs; i++) {
			const c = curve.getPointAt(i / segs);
			const k = 1 - 0.35 * (i / segs) + (i === 0 ? 0.25 : 0);
			for (let j = 0; j < rings; j++) {
				const id = i * rings + j;
				v.fromBufferAttribute(p, id).sub(c).multiplyScalar(k).add(c);
				p.setXYZ(id, v.x, v.y, v.z);
			}
		}
		tube.computeVertexNormals();
		const trunk = worldUV(tube.toNonIndexed(), 1);
		const fronds: {geo: THREE.BufferGeometry; rot: [number, number, number]}[] = [];
		const nF = 11;
		for (let i = 0; i < nF; i++) {
			const len = 2.1 + rnd() * 0.6;
			const up = i % 3 === 0;
			fronds.push({
				geo: leafStrip({len, width: 0.34, lift: up ? 0.75 : 0.45, droop: up ? 1.2 : 1.7, fold: 0.35, teeth: 0.55, seg: 26, seed: seed + i}),
				rot: [0, (i / nF) * Math.PI * 2 + rnd() * 0.3, (up ? 0.35 : 0.05) + rnd() * 0.15],
			});
		}
		const nuts: V3[] = [0, 1, 2, 3].map((k) => [Math.cos(k * 1.7) * 0.16, -0.18 - (k % 2) * 0.08, Math.sin(k * 1.7) * 0.16]);
		return {trunk, fronds, top: [top.x, top.y, top.z] as V3, nuts};
	}, [h, lean, dir, seed]);
	return (
		<group position={at}>
			<mesh geometry={data.trunk} material={m.palmBark} castShadow>
				<Outlines thickness={0.015} color={INK} />
			</mesh>
			<group position={data.top}>
				{data.fronds.map((f, i) => (
					<mesh key={i} geometry={f.geo} material={i % 2 ? m.leafPalm : m.leafBanana} rotation={f.rot} castShadow />
				))}
				{data.nuts.map((p, i) => (
					<mesh key={i} position={p} material={m.timberDark} castShadow>
						<sphereGeometry args={[0.11, 12, 10]} />
						<Outlines thickness={0.01} color={INK} />
					</mesh>
				))}
			</group>
		</group>
	);
};

/** Pohon pisang: short pseudo-stem clump + broad torn leaves. */
export const Banana: React.FC<{m: WM; at: V3; h?: number; seed: number}> = ({m, at, h = 2.2, seed}) => {
	const data = useMemo(() => {
		const rnd = mulberry32(seed);
		const stems = [0, 1].map((k) => ({pos: [k * 0.35 - 0.1, 0, k * 0.2] as V3, h: h * (k ? 0.7 : 1)}));
		const leaves = stems.flatMap((st, k) =>
			Array.from({length: k ? 4 : 6}, (_, i) => ({
				stem: k,
				geo: leafStrip({len: 1.5 + rnd() * 0.4, width: 0.32, lift: 0.5, droop: 1.0 + rnd() * 0.5, fold: 0.15, teeth: 0, seg: 16, tear: 0.35, seed: seed * 7 + i + k * 20}),
				rot: [0, (i / (k ? 4 : 6)) * Math.PI * 2 + rnd() * 0.4, 0.5 + rnd() * 0.3] as [number, number, number],
				y: st.h,
			})),
		);
		return {stems, leaves};
	}, [h, seed]);
	const stemMat = useMemo(() => {
		const mm = m.leaf3.clone() as THREE.MeshToonMaterial;
		mm.color = new THREE.Color('#7E9A54');
		mm.gradientMap = getToonGradient(3);
		return mm;
	}, [m.leaf3]);
	return (
		<group position={at}>
			{data.stems.map((st, i) => (
				<mesh key={i} position={[st.pos[0], st.h / 2, st.pos[2]]} material={stemMat} castShadow>
					<cylinderGeometry args={[0.09, 0.14, st.h, 10]} />
					<Outlines thickness={0.012} color={INK} />
				</mesh>
			))}
			{data.leaves.map((l, i) => (
				<mesh key={i} geometry={l.geo} material={m.leafBanana} position={[data.stems[l.stem].pos[0], l.y, data.stems[l.stem].pos[2]]} rotation={l.rot} castShadow />
			))}
		</group>
	);
};

/** Low bush (2–3 lumps) with optional flower dots. */
export const Bush: React.FC<{m: WM; at: V3; r?: number; seed: number; flowers?: 'red' | 'yellow' | 'pink' | null}> = ({m, at, r = 0.45, seed, flowers = null}) => {
	const data = useMemo(() => {
		const rnd = mulberry32(seed);
		const lumps = [0, 1, 2].map((i) => ({
			geo: blobGeo(r * (i ? 0.7 + rnd() * 0.2 : 1), seed * 13 + i, 2, 0.12, 0.4),
			pos: [i ? (rnd() - 0.5) * r * 1.6 : 0, r * (i ? 0.45 : 0.6), i ? (rnd() - 0.5) * r * 1.2 : 0] as V3,
		}));
		const dots: V3[] = [];
		if (flowers) {
			for (let i = 0; i < 14; i++) {
				const th = rnd() * Math.PI * 2;
				const ph = rnd() * 1.1;
				dots.push([Math.cos(th) * Math.sin(ph) * r * 1.02, r * 0.6 + Math.cos(ph) * r * 0.98, Math.sin(th) * Math.sin(ph) * r * 1.02]);
			}
		}
		return {lumps, dots};
	}, [r, seed, flowers]);
	const fm = flowers === 'red' ? m.flowerRed : flowers === 'yellow' ? m.flowerYellow : m.flowerPink;
	return (
		<group position={at}>
			{data.lumps.map((l, i) => (
				<mesh key={i} geometry={l.geo} material={i === 1 ? m.leaf2 : m.bush} position={l.pos} castShadow receiveShadow>
					<Outlines thickness={0.015} color={INK} />
				</mesh>
			))}
			{data.dots.map((p, i) => (
				<mesh key={i} position={p} material={fm}>
					<icosahedronGeometry args={[0.045, 0]} />
				</mesh>
			))}
		</group>
	);
};

/** Instanced grass tufts scattered by a caller-supplied predicate. */
export const Tufts: React.FC<{count: number; seed: number; sample: (rnd: () => number) => V3 | null; color?: string}> = ({count, seed, sample, color = '#86965C'}) => {
	const data = useMemo(() => {
		const rnd = mulberry32(seed);
		const blades = [0, 1, 2, 3].map((k) => {
			const h = 0.09 + (k % 3) * 0.03;
			const g = new THREE.ConeGeometry(0.014, h, 3);
			g.translate(0, h / 2, 0);
			g.rotateZ((k - 1.5) * 0.3);
			g.rotateY(k * 1.7);
			g.translate((k - 1.5) * 0.014, 0, (k % 2) * 0.012);
			return g;
		});
		const geo = mergeGeometries(blades);
		const out: THREE.Matrix4[] = [];
		let guard = 0;
		while (out.length < count && guard++ < count * 6) {
			const p = sample(rnd);
			if (!p) continue;
			const sc = 0.8 + rnd() * 0.9;
			out.push(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0)), new THREE.Vector3(sc, sc, sc)));
		}
		return {geo, out};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [count, seed]);
	const mat = useMemo(() => new THREE.MeshToonMaterial({color, gradientMap: getToonGradient(3)}), [color]);
	return <Inst geo={data.geo} mat={mat} mats={data.out} />;
};

// ---------------------------------------------------------------------------
// Sky + horizon
// ---------------------------------------------------------------------------

export const Cloud: React.FC<{at: V3; s?: number; seed: number}> = ({at, s = 1, seed}) => {
	const data = useMemo(() => {
		const rnd = mulberry32(seed);
		const n = 5;
		return Array.from({length: n}, (_, i) => {
			const r = (i === 2 ? 2.2 : 1.3 + rnd() * 0.7) * s;
			return {geo: blobGeo(r, seed * 5 + i, 2, 0.08, 0.3), pos: [(i - (n - 1) / 2) * 1.7 * s, (i === 2 ? 0.6 : rnd() * 0.4) * s, rnd() * 0.8 * s] as V3};
		});
	}, [s, seed]);
	const mat = useMemo(() => new THREE.MeshToonMaterial({color: '#FFFFFF', gradientMap: getToonGradient(2), fog: false}), []);
	return (
		<group position={at}>
			{data.map((b, i) => (
				<mesh key={i} geometry={b.geo} material={mat} position={b.pos}>
					<Outlines thickness={0.06 * s} color="#8A8F8C" />
				</mesh>
			))}
		</group>
	);
};

/** Ridge line of mountains: a displaced, extruded silhouette band (far away, fog tints it). */
export const Mountains: React.FC<{z: number; x0: number; x1: number; h: number; seed: number; mat: THREE.Material}> = ({z, x0, x1, h, seed, mat}) => {
	const geo = useMemo(() => {
		const rnd = mulberry32(seed);
		const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
		const s = new THREE.Shape();
		s.moveTo(x0, -2);
		const n = 160;
		for (let i = 0; i <= n; i++) {
			const x = x0 + ((x1 - x0) * i) / n;
			const y =
				h * (0.55 + 0.3 * Math.sin(x * 0.045 + ph[0]) + 0.18 * Math.sin(x * 0.11 + ph[1]) + 0.07 * Math.sin(x * 0.31 + ph[2])) +
				h * 0.35 * Math.exp(-(((x - (x0 + x1) * 0.5 - 12) / 22) ** 2));
			s.lineTo(x, Math.max(0, y));
		}
		s.lineTo(x1, -2);
		s.closePath();
		const g = new THREE.ExtrudeGeometry(s, {depth: 6, bevelEnabled: false, curveSegments: 1});
		g.translate(0, 0, z - 6);
		return g;
	}, [z, x0, x1, h, seed]);
	return <mesh geometry={geo} material={mat} />;
};
