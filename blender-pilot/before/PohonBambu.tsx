/**
 * Rumpun bambu (bamboo clump), standalone, local space, ground at y = 0.
 *  - 4-30 culms (batang) rising from a rhizome mound and arching outwards, tapered, with swollen node
 *    rings (ruas), a dark band at each node and a pale waxy band just below it
 *  - alternate side branches from the upper 60% with fans of narrow lanceolate leaves, a leaf plume at
 *    every tip; young culms still wear brown papery sheaths (pelepah) on the lower nodes
 *  - cut stumps in the clump, and rebung (young shoots) at the edge (prop `shoots`)
 *  - `variant`: "hijau" (green) or "kuning" (bambu kuning: yellow culms with green stripes)
 * Wind (prop `wind`, driven by `t`) sways every culm from its base, taller culms more.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Outlines} from '@react-three/drei';
import {INK, getToonGradient} from '../kit/lib/ToonMaterial';
import {TEX, mulberry32} from '../kit/lib/textures';
import {mound} from '../kit/lib/geometry';
import {Inst} from '../kit/lib/primitives';
import {paint} from '../kit/mats';

type V3 = [number, number, number];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutBack = (x: number) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const growScale = (g: number) => Math.max(0.001, easeOutBack(clamp01(g)));
const toon = (color: string, opts: {side?: THREE.Side; vertexColors?: boolean} = {}) =>
	new THREE.MeshToonMaterial({
		color,
		vertexColors: opts.vertexColors ?? false,
		gradientMap: getToonGradient(3),
		side: opts.side ?? THREE.FrontSide,
		polygonOffset: true,
		polygonOffsetFactor: 1,
		polygonOffsetUnits: 1,
	});

/** Tube along a curve at explicit params ts: radius r(t, angle), parallel-transport frames, optional vertex colours. */
const tube = (curve: THREE.Curve<THREE.Vector3>, r: (t: number, a: number) => number, ts: number[], radial: number, col: (t: number, a: number) => THREE.Color) => {
	const pos: number[] = [];
	const colors: number[] = [];
	const idx: number[] = [];
	let prev = curve.getTangentAt(0);
	const n = Math.abs(prev.y) < 0.9 ? V(0, 1, 0).cross(prev).normalize() : V(1, 0, 0).cross(prev).normalize();
	const b = V();
	const q = new THREE.Quaternion();
	ts.forEach((t, i) => {
		const tan = curve.getTangentAt(t);
		if (i > 0) {
			q.setFromUnitVectors(prev, tan);
			n.applyQuaternion(q).normalize();
			prev = tan;
		}
		b.crossVectors(tan, n).normalize();
		const P = curve.getPointAt(t);
		for (let j = 0; j <= radial; j++) {
			const a = (j / radial) * Math.PI * 2;
			const rr = r(t, a);
			const c = -Math.cos(a);
			const s = Math.sin(a);
			pos.push(P.x + (n.x * c + b.x * s) * rr, P.y + (n.y * c + b.y * s) * rr, P.z + (n.z * c + b.z * s) * rr);
			const cc = col(t, a);
			colors.push(cc.r, cc.g, cc.b);
		}
	});
	for (let i = 0; i < ts.length - 1; i++)
		for (let j = 0; j < radial; j++) {
			const a = i * (radial + 1) + j;
			const c = a + radial + 1;
			idx.push(a, c, a + 1, c, c + 1, a + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
	g.setIndex(idx);
	return g;
};
const uniform = (n: number) => Array.from({length: n + 1}, (_, i) => i / n);

const mergeIndexed = (geos: THREE.BufferGeometry[]) => {
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	let off = 0;
	for (const g of geos) {
		const p = g.getAttribute('position');
		const c = g.getAttribute('color');
		for (let i = 0; i < p.count; i++) {
			pos.push(p.getX(i), p.getY(i), p.getZ(i));
			col.push(c.getX(i), c.getY(i), c.getZ(i));
		}
		const ix = g.getIndex()!;
		for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + off);
		off += p.count;
	}
	const out = new THREE.BufferGeometry();
	out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	out.setIndex(idx);
	out.computeVertexNormals();
	return out;
};

/** Narrow lanceolate bamboo leaf along +x (length 1), with a short stalk and a slight droop. */
const leafGeo = (() => {
	let g: THREE.BufferGeometry | null = null;
	return () => {
		if (g) return g;
		const pos: number[] = [];
		const idx: number[] = [];
		const N = 7;
		for (let i = 0; i <= N; i++) {
			const u = i / N;
			const w = u < 0.08 ? 0.012 : 0.075 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.85)), 0.7) * (1 - 0.3 * u);
			const y = -0.22 * u * u;
			pos.push(u, y, 0, u, y - w * 0.25, -w, u, y - w * 0.25, w);
		}
		for (let i = 0; i < N; i++) {
			const a = i * 3;
			const b = a + 3;
			idx.push(a, a + 1, b + 1, a, b + 1, b, a, b, b + 2, a, b + 2, a + 2);
		}
		g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		g.setIndex(idx);
		g.computeVertexNormals();
		return g;
	};
})();

const leafM = (p: THREE.Vector3, dir: THREE.Vector3, roll: number, s: number) => {
	const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), roll));
	return new THREE.Matrix4().compose(p, q, V(s, s, s));
};

// ---------------------------------------------------------------------------
// Clump
// ---------------------------------------------------------------------------

type Culm = {base: V3; geo: THREE.BufferGeometry; sheath: THREE.BufferGeometry | null; leaves: THREE.Matrix4[]; tone: number; hRel: number; ph: number; swayDir: number};

const GREENS = ['#6E9C3C', '#7BAA47', '#5F8C36', '#8FA44C'];
const KUNING = ['#E4C34B', '#EBCB57', '#D9B53F', '#E7C24C'];
const STRIPE = new THREE.Color('#5E9238');

const buildClump = (H: number, count: number, seed: number, kuning: boolean) => {
	const rnd = mulberry32(seed);
	const k = H / 9;
	const culms: Culm[] = [];
	for (let i = 0; i < count; i++) {
		const rr = Math.sqrt(rnd()) * 0.55 * k;
		const ba = rnd() * 6.28;
		const base = V(Math.cos(ba) * rr, 0.12 * k * (1 - rr / (0.6 * k)), Math.sin(ba) * rr);
		const az = (rr > 0.1 * k ? ba : rnd() * 6.28) + (rnd() - 0.5) * 0.6;
		const dir = V(Math.cos(az), 0, Math.sin(az));
		const young = i % 5 === 4;
		const h = H * (young ? 0.55 + rnd() * 0.2 : 0.8 + rnd() * 0.2);
		const lean = (0.14 + rnd() * 0.24) * (0.55 + (rr / (0.55 * k)) * 0.9);
		const spine = uniform(8).map((s) => dir.clone().multiplyScalar(lean * h * Math.pow(s, 2.1)).add(V(0, h * s * (1 + lean * 0.35) - lean * h * 0.35 * Math.pow(s, 3), 0)));
		const curve = new THREE.CatmullRomCurve3(spine);
		const L = curve.getLength();
		const R0 = (0.056 + rnd() * 0.022) * k * (young ? 0.85 : 1);
		// nodes (internodes longest mid-culm)
		const nodes: number[] = [];
		for (let d = 0.12 * k; d < L - 0.3 * k; ) {
			nodes.push(d);
			d += k * (0.2 + 0.26 * Math.pow(Math.sin(Math.PI * Math.min(1, d / L)), 0.7));
		}
		const ts = new Set<number>(uniform(Math.ceil(L / (0.3 * k))));
		for (const d of nodes) for (const o of [-0.05, -0.014, -0.007, 0, 0.007, 0.014]) ts.add(clamp01((d + o * k) / L));
		const T = [...ts].sort((a, b) => a - b);
		const nearest = (d: number) => {
			let best = 1e9;
			let idx = 0;
			nodes.forEach((n, j) => {
				if (Math.abs(d - n) < Math.abs(best)) {
					best = d - n;
					idx = j;
				}
			});
			return {dn: best, idx};
		};
		const palette = kuning ? KUNING : GREENS;
		const c0 = new THREE.Color(palette[young ? 1 : Math.floor(rnd() * palette.length)]);
		const dark = c0.clone().multiplyScalar(0.62);
		const wax = c0.clone().lerp(new THREE.Color('#E6EBCF'), 0.45);
		const stripeSeed = Math.floor(rnd() * 1000);
		const radial = 10;
		const geo = [
			tube(
				curve,
				(t) => {
					const {dn} = nearest(t * L);
					return R0 * (1 - 0.72 * Math.pow(t, 1.3)) * (1 + 0.16 * Math.exp(-Math.pow(dn / (0.01 * k), 2))) + 0.002;
				},
				T,
				radial,
				(t, a) => {
					const {dn, idx} = nearest(t * L);
					if (Math.abs(dn) < 0.008 * k) return dark;
					if (dn < 0 && dn > -0.05 * k) return wax;
					if (kuning) {
						const sec = Math.floor((a / (Math.PI * 2)) * radial) % radial;
						const internode = dn > 0 ? idx : idx - 1;
						if (mulberry32(stripeSeed + internode * 31 + sec)() < 0.22) return STRIPE;
					}
					return c0.clone().multiplyScalar(0.85 + 0.15 * Math.min(1, t * 3));
				},
			),
		];
		// branches + leaves
		const leaves: THREE.Matrix4[] = [];
		const twig = c0.clone().lerp(new THREE.Color('#6B8A3A'), kuning ? 0.5 : 0.2);
		nodes.forEach((d, j) => {
			const t = d / L;
			if (t < 0.3 || j === nodes.length - 1) return;
			const P = curve.getPointAt(t);
			const Tg = curve.getTangentAt(t);
			for (let bi = 0; bi < (t > 0.45 ? 2 : 1); bi++) {
			const side = dir.clone().applyAxisAngle(V(0, 1, 0), j * Math.PI + bi * 2.2 + 1.3 + (rnd() - 0.5) * 0.8);
			const bdir = side.sub(Tg.clone().multiplyScalar(side.dot(Tg))).normalize().add(V(0, 0.45, 0)).normalize();
			const lb = k * (0.55 + rnd() * 0.6) * (1.2 - 0.55 * t);
			const end = P.clone().addScaledVector(bdir, lb).add(V(0, -0.18 * k, 0));
			const bc = new THREE.CatmullRomCurve3([P, P.clone().addScaledVector(bdir, lb * 0.5).add(V(0, 0.03 * k, 0)), end]);
			geo.push(tube(bc, (tt) => R0 * 0.16 * (1 - 0.6 * tt) + 0.0025, uniform(4), 5, () => twig));
			const fan = 8 + Math.floor(rnd() * 4);
			for (let f = 0; f < fan; f++) {
				const spread = (f / (fan - 1) - 0.5) * 2.8;
				const ld = bdir.clone().applyAxisAngle(V(0, 1, 0), spread).add(V(0, -0.55 - rnd() * 0.5, 0)).normalize();
				leaves.push(leafM(end, ld, rnd() * 1.2 - 0.6, k * (0.3 + rnd() * 0.1)));
			}
			for (let f = 0; f < 4; f++) {
				const p = bc.getPointAt(0.3 + f * 0.17);
				leaves.push(leafM(p, bdir.clone().applyAxisAngle(V(0, 1, 0), f % 2 ? 1.0 : -1.0).add(V(0, -0.6, 0)).normalize(), rnd() - 0.5, k * 0.27));
			}
			}
		});
		// tip plume
		const tip = curve.getPointAt(1);
		const tipT = curve.getTangentAt(1);
		for (let f = 0; f < 10; f++) {
			const a = (f / 10) * 6.28;
			const ld = tipT.clone().multiplyScalar(0.5).add(V(Math.cos(a) * 0.8, -0.6, Math.sin(a) * 0.8)).normalize();
			leaves.push(leafM(tip, ld, rnd() - 0.5, k * (0.28 + rnd() * 0.08)));
		}
		// papery sheaths on the lower nodes of young culms
		let sheath: THREE.BufferGeometry | null = null;
		if (young) {
			const sc = new THREE.Color('#B08E5C');
			const parts = nodes.slice(0, 4).map((d, j) => {
				const t0 = d / L;
				const t1 = Math.min(1, (d + (nodes[j + 1] - d) * 0.75) / L);
				return tube(curve, (t) => R0 * (1 - 0.72 * Math.pow(t, 1.3)) * 1.14 + 0.004, uniform(4).map((u) => t0 + (t1 - t0) * u), radial, (t) => sc.clone().multiplyScalar(t > t1 - 0.004 ? 0.75 : 1));
			});
			sheath = mergeIndexed(parts);
		}
		culms.push({base: base.toArray() as V3, geo: mergeIndexed(geo), sheath, leaves, tone: i % 3, hRel: h / H, ph: rnd() * 6.28, swayDir: az});
	}
	// cut stumps + rebung
	const stumps = [0, 1, 2].map((j) => {
		const a = rnd() * 6.28;
		const r = (0.2 + rnd() * 0.3) * k;
		return {p: [Math.cos(a) * r, 0, Math.sin(a) * r] as V3, h: (0.3 + rnd() * 0.3) * k, r: (0.06 + rnd() * 0.015) * k, tilt: (rnd() - 0.5) * 0.3, j};
	});
	const shoots = [0, 1, 2].map(() => {
		const a = rnd() * 6.28;
		const r = (0.75 + rnd() * 0.3) * k;
		return {p: [Math.cos(a) * r, 0, Math.sin(a) * r] as V3, h: (0.45 + rnd() * 0.3) * k, r: (0.1 + rnd() * 0.04) * k};
	});
	return {culms, stumps, shoots, mound: mound(0.95 * k, 0.28 * k, seed + 5)};
};

export const PohonBambu: React.FC<{
	t?: number;
	height?: number;
	culms?: number;
	seed?: number;
	variant?: 'hijau' | 'kuning';
	shoots?: boolean;
	wind?: number;
	grow?: number;
}> = ({t = 0, height = 10, culms = 16, seed = 5, variant = 'hijau', shoots = true, wind = 0.3, grow = 1}) => {
	const S = Math.round(seed);
	const N = Math.max(4, Math.min(30, Math.round(culms)));
	const clump = useMemo(() => buildClump(height, N, S, variant === 'kuning'), [height, N, S, variant]);
	const mats = useMemo(
		() => ({
			culm: toon('#FFFFFF', {vertexColors: true}),
			leaves: [toon('#6E9E43', {side: THREE.DoubleSide}), toon('#82B150', {side: THREE.DoubleSide}), toon('#5B8A38', {side: THREE.DoubleSide})],
			soil: paint('#FFFFFF', () => TEX.humus(), 1.5),
			stump: toon('#9DA35A'),
			cut: toon('#E3D9AE'),
			rebung: toon('#8A6A45'),
			rebungTip: toon('#6F8A3F'),
		}),
		[],
	);
	const w = clamp01(wind);
	const k = height / 9;
	return (
		<group scale={growScale(grow)}>
			<mesh geometry={clump.mound} material={mats.soil} receiveShadow castShadow>
				<Outlines thickness={0.012} color={INK} />
			</mesh>
			{clump.culms.map((c, i) => {
				const amp = w * 0.035 * c.hRel;
				const sw = Math.sin(t * 1.25 + c.ph) * amp;
				return (
					<group key={i} position={c.base} rotation={[Math.sin(c.swayDir) * sw, 0, -Math.cos(c.swayDir) * sw + amp * 0.4 * Math.sin(t * 0.9 + c.ph)]}>
						<mesh geometry={c.geo} material={mats.culm} castShadow receiveShadow>
							<Outlines thickness={0.006} color={INK} />
						</mesh>
						{c.sheath ? (
							<mesh geometry={c.sheath} material={mats.culm} castShadow>
								<Outlines thickness={0.006} color={INK} />
							</mesh>
						) : null}
						<Inst geo={leafGeo()} mat={mats.leaves[c.tone]} mats={c.leaves} />
					</group>
				);
			})}
			{clump.stumps.map((s) => (
				<group key={s.j} position={s.p} rotation={[s.tilt, 0, s.tilt * 0.5]}>
					<mesh position={[0, s.h / 2, 0]} material={mats.stump} castShadow>
						<cylinderGeometry args={[s.r, s.r * 1.05, s.h, 12]} />
						<Outlines thickness={0.006} color={INK} />
					</mesh>
					<mesh position={[0, s.h + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.cut}>
						<ringGeometry args={[s.r * 0.65, s.r, 16]} />
					</mesh>
				</group>
			))}
			{shoots
				? clump.shoots.map((s, i) => (
						<group key={i} position={s.p}>
							{[0, 1, 2].map((l) => (
								<mesh key={l} position={[0, s.h * (0.2 + l * 0.27), 0]} material={l === 2 ? mats.rebungTip : mats.rebung} castShadow>
									<coneGeometry args={[s.r * (1 - l * 0.28), s.h * (0.55 - l * 0.1), 10]} />
									<Outlines thickness={0.006 * k} color={INK} />
								</mesh>
							))}
						</group>
					))
				: null}
		</group>
	);
};
