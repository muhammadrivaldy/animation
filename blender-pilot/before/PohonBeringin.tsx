/**
 * Pohon beringin (Ficus benjamina / banyan), standalone, local space, ground at y = 0.
 *  - massive braided trunk: a core plus 8 twisting stems fused together, flared base and surface roots
 *    snaking out over the ground
 *  - 7 wide, low limbs reaching out and up, with secondary branches into the crown
 *  - broad umbrella canopy of overlapping dark leaf masses, speckled with small leaves
 *  - akar gantung: curtains of aerial roots hanging from the limbs and the canopy underside; some reach
 *    the ground as thick pillar roots. Prop `roots` grows them down (0 = none, 1 = full).
 * Wind (prop `wind`, driven by `t`) gently rocks the crown and the hanging roots.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Outlines} from '@react-three/drei';
import {INK, getToonGradient} from '../kit/lib/ToonMaterial';
import {mulberry32} from '../kit/lib/textures';
import {worldUV} from '../kit/lib/geometry';
import {Inst} from '../kit/lib/primitives';
import {paint} from '../kit/mats';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutBack = (x: number) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const growScale = (g: number) => Math.max(0.001, easeOutBack(clamp01(g)));
const toon = (color: string, opts: {side?: THREE.Side} = {}) =>
	new THREE.MeshToonMaterial({color, gradientMap: getToonGradient(3), side: opts.side ?? THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1});

/** Tube along a Catmull-Rom spine: radius r(t, angle), parallel-transport frames; returns non-indexed. */
const tube = (spine: THREE.Vector3[], r: (t: number, a: number) => number, segs: number, radial = 10) => {
	const curve = new THREE.CatmullRomCurve3(spine);
	const pos: number[] = [];
	const idx: number[] = [];
	let prev = curve.getTangentAt(0);
	const n = Math.abs(prev.y) < 0.9 ? V(0, 1, 0).cross(prev).normalize() : V(1, 0, 0).cross(prev).normalize();
	const b = V();
	const q = new THREE.Quaternion();
	for (let i = 0; i <= segs; i++) {
		const t = i / segs;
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
		}
	}
	for (let i = 0; i < segs; i++)
		for (let j = 0; j < radial; j++) {
			const a = i * (radial + 1) + j;
			const c = a + radial + 1;
			idx.push(a, c, a + 1, c, c + 1, a + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setIndex(idx);
	return g.toNonIndexed();
};

const mergePositions = (geos: THREE.BufferGeometry[]) => {
	const n = geos.reduce((s, g) => s + g.getAttribute('position').count, 0);
	const arr = new Float32Array(n * 3);
	let o = 0;
	for (const g of geos) {
		const p = g.getAttribute('position').array as Float32Array;
		arr.set(p, o);
		o += p.length;
	}
	const out = new THREE.BufferGeometry();
	out.setAttribute('position', new THREE.BufferAttribute(arr, 3));
	return out;
};

/** Lumpy leaf mass with a matching surface function. */
const makeBlob = (r: number, seed: number, lump = 0.13, flat = 0.5) => {
	const rnd = mulberry32(seed);
	const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
	const surf = (n: THREE.Vector3) => {
		const d = 1 + lump * (Math.sin(n.x * 3.1 + ph[0]) * Math.sin(n.y * 2.7 + ph[1]) + 0.6 * Math.sin(n.z * 4.3 + ph[2]) * Math.cos(n.x * 2.2 + ph[3]));
		const v = n.clone().multiplyScalar(r * d);
		if (v.y < -r * flat) v.y = -r * flat + (v.y + r * flat) * 0.25;
		return v;
	};
	const g = new THREE.IcosahedronGeometry(1, 3);
	const p = g.getAttribute('position');
	const v = V();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i).normalize();
		const s = surf(v);
		p.setXYZ(i, s.x, s.y, s.z);
	}
	g.computeVertexNormals();
	return {geo: g, surf};
};

/** Small elliptic ficus leaf along +x (length 1) with a drip tip. */
const leafGeo = (() => {
	let g: THREE.BufferGeometry | null = null;
	return () => {
		if (g) return g;
		const pos: number[] = [];
		const idx: number[] = [];
		const N = 5;
		for (let i = 0; i <= N; i++) {
			const u = i / N;
			const w = 0.26 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)), 0.9);
			const y = -0.12 * u * u;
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

// ---------------------------------------------------------------------------
// Pale grey fig bark (vertical fissures + lenticels)
// ---------------------------------------------------------------------------

let barkTex: THREE.Texture | null = null;
const greyBark = () => {
	if (barkTex) return barkTex;
	const S = 256;
	const c = document.createElement('canvas');
	c.width = S;
	c.height = S;
	const g = c.getContext('2d')!;
	const rnd = mulberry32(77);
	g.fillStyle = '#A9A397';
	g.fillRect(0, 0, S, S);
	for (let i = 0; i < 60; i++) {
		g.fillStyle = rnd() < 0.5 ? 'rgba(196,190,178,0.45)' : 'rgba(140,132,120,0.35)';
		g.fillRect(rnd() * S, 0, 2 + rnd() * 10, S);
	}
	g.strokeStyle = 'rgba(92,84,74,0.75)';
	for (let i = 0; i < 26; i++) {
		g.lineWidth = 1 + rnd() * 2;
		let x = rnd() * S;
		g.beginPath();
		g.moveTo(x, 0);
		for (let y = 0; y <= S; y += 16) {
			x += (rnd() - 0.5) * 8;
			g.lineTo(x, y);
		}
		g.stroke();
	}
	g.fillStyle = 'rgba(110,100,88,0.6)';
	for (let i = 0; i < 120; i++) g.fillRect(rnd() * S, rnd() * S, 3 + rnd() * 3, 1.5);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	t.name = 'greyBark';
	return (barkTex = t);
};

// ---------------------------------------------------------------------------
// Tree skeleton
// ---------------------------------------------------------------------------

type Hang = {top: THREE.Vector3; full: number; r: number; delay: number; ph: number; pillar: boolean};

const buildTree = (H: number, spread: number, seed: number) => {
	const rnd = mulberry32(seed);
	const k = H / 11; // proportions tuned at 11 m
	const wood: THREE.BufferGeometry[] = [];
	const coreTop = 4.3 * k;
	// core + flare
	wood.push(tube([V(0, -0.1, 0), V(0, coreTop * 0.5, 0), V(0.05 * k, coreTop, 0)], (t, a) => k * (0.62 + 0.75 * Math.exp(-t * 7) * (0.65 + 0.35 * Math.sin(a * 6 + seed))), 14, 16));
	// braided stems fused around the core
	const nStem = 8;
	for (let i = 0; i < nStem; i++) {
		const a0 = (i / nStem) * Math.PI * 2 + rnd() * 0.3;
		const r0 = k * (0.95 + rnd() * 0.35);
		const tw = 0.8 + rnd() * 0.4;
		const yTop = k * (3 + rnd() * 1.3);
		const pts = [0, 0.25, 0.5, 0.75, 1].map((f) => {
			const a = a0 + tw * f;
			const rr = THREE.MathUtils.lerp(r0, k * 0.42, Math.pow(f, 0.6));
			return V(Math.cos(a) * rr, -0.05 + f * yTop, Math.sin(a) * rr);
		});
		wood.push(tube(pts, (t) => k * (0.3 - 0.1 * t) * (i % 3 === 0 ? 1.15 : 0.9), 12, 8));
	}
	// surface roots snaking over the ground
	for (let i = 0; i < 7; i++) {
		const a = (i / 7) * Math.PI * 2 + rnd() * 0.5;
		const L = k * (2.4 + rnd() * 1.6);
		const side = (rnd() - 0.5) * 0.6;
		const pts = [0.6, 1.4, 2.4, 3.4].map((d, j) => {
			const dd = (d / 3.4) * L + k * 0.6;
			const aa = a + side * Math.sin(j * 1.3);
			return V(Math.cos(aa) * dd, [0.35, 0.18, 0.06, -0.04][j] * k, Math.sin(aa) * dd);
		});
		wood.push(tube(pts, (t) => k * (0.3 - 0.24 * t), 10, 7));
	}

	// canopy shell
	const C = V(0, H * 0.7, 0);
	const Rc = H * 0.62 * spread;
	const Ry = H * 0.24;
	const onShell = (az: number, el: number, s: number) => V(Math.cos(az) * Math.cos(el) * Rc * s, C.y + Math.sin(el) * Ry * s, Math.sin(az) * Math.cos(el) * Rc * s);

	// limbs + secondaries; collect hanging-root sources along them
	const hangs: Hang[] = [];
	const nLimb = 7;
	for (let i = 0; i < nLimb; i++) {
		const az = (i / nLimb) * Math.PI * 2 + seed * 0.5 + (rnd() - 0.5) * 0.35;
		const y0 = k * (3.2 + rnd() * 1.1);
		const dir = V(Math.cos(az), 0, Math.sin(az));
		const len = Rc * (0.62 + rnd() * 0.18);
		const p0 = V(0, y0, 0).addScaledVector(dir, k * 0.35);
		const p1 = p0.clone().addScaledVector(dir, len * 0.35).add(V(0, k * (0.9 + rnd() * 0.5), 0));
		const p2 = p0.clone().addScaledVector(dir, len * 0.7).add(V(0, k * (1.4 + rnd() * 0.6), 0));
		const p3 = p0.clone().addScaledVector(dir, len).add(V(0, k * (2.3 + rnd() * 0.8), 0));
		const rL = (t: number) => k * (0.46 - 0.34 * t);
		wood.push(tube([p0, p1, p2, p3], rL, 16, 10));
		const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
		for (let s = 0; s < 2; s++) {
			const from = curve.getPointAt(0.45 + s * 0.25);
			const tgt = onShell(az + (s ? 0.45 : -0.45), 0.35 + rnd() * 0.5, 0.62);
			wood.push(tube([from, from.clone().lerp(tgt, 0.5).add(V(0, k * 0.4, 0)), tgt], (t) => k * (0.2 - 0.13 * t), 10, 7));
		}
		// aerial root clusters under the limb
		for (let c = 0; c < 4; c++) {
			const tt = 0.2 + c * 0.22 + rnd() * 0.08;
			const P = curve.getPointAt(tt);
			const rr = rL(tt);
			const pillar = c === 1 && i % 2 === 0;
			const n = pillar ? 1 : 2 + Math.floor(rnd() * 4);
			for (let j = 0; j < n; j++) {
				const top = P.clone().add(V((rnd() - 0.5) * 0.4 * k, -rr * 0.6, (rnd() - 0.5) * 0.4 * k));
				hangs.push({top, full: pillar ? top.y - 0.01 : Math.min(top.y - 0.6 * k, top.y * (0.25 + rnd() * 0.55)), r: pillar ? k * (0.1 + rnd() * 0.05) : k * (0.018 + rnd() * 0.02), delay: rnd() * 0.5, ph: rnd() * 6.28, pillar});
			}
		}
	}

	const blobs: {c: THREE.Vector3; r: number; seed: number}[] = [
		{c: C.clone(), r: Rc * 0.55, seed: seed * 3},
		{c: C.clone().add(V(Rc * 0.35, -Ry * 0.1, 0)), r: Rc * 0.38, seed: seed * 3 + 1},
		{c: C.clone().add(V(-Rc * 0.3, -Ry * 0.1, Rc * 0.2)), r: Rc * 0.38, seed: seed * 3 + 2},
	];
	const nShell = 26;
	const ga = Math.PI * (3 - Math.sqrt(5));
	for (let i = 0; i < nShell; i++) {
		const yy = 1 - ((i + 0.5) / nShell) * 1.3; // 1 .. -0.3
		const el = Math.asin(Math.max(-1, Math.min(1, yy)));
		blobs.push({c: onShell(i * ga + seed, el, 0.72 + rnd() * 0.06), r: Rc * (0.27 + rnd() * 0.06), seed: seed * 41 + i});
	}
	const masses = blobs.map((b) => ({...b, ...makeBlob(b.r, b.seed, 0.13, 0.48)}));
	// aerial roots from the canopy underside (outer ring)
	masses.forEach((m, i) => {
		if (i < 3 || m.c.y > C.y) return;
		for (let j = 0; j < 3; j++) {
			const n = V((rnd() - 0.5) * 0.8, -1, (rnd() - 0.5) * 0.8).normalize();
			const top = m.c.clone().add(m.surf(n).multiplyScalar(0.9));
			hangs.push({top, full: Math.min(top.y - 0.6 * k, k * (0.8 + rnd() * 2.2)), r: k * (0.014 + rnd() * 0.012), delay: rnd() * 0.5, ph: rnd() * 6.28, pillar: false});
		}
	});

	// speckle of small leaves on the masses
	const leafA: THREE.Matrix4[] = [];
	const leafB: THREE.Matrix4[] = [];
	masses.forEach((m, i) => {
		if (i < 3) return;
		for (let j = 0; j < 80; j++) {
			const n = V(rnd() * 2 - 1, rnd() * 1.8 - 0.9, rnd() * 2 - 1).normalize();
			const p = m.c.clone().add(m.surf(n).multiplyScalar(0.985));
			const dir = n.clone().add(V(0, -0.5, 0)).normalize();
			const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), rnd() * 6.28));
			const s = k * (0.36 + rnd() * 0.14);
			(j % 2 ? leafA : leafB).push(new THREE.Matrix4().compose(p, q, V(s, s, s)));
		}
	});

	return {wood: worldUV(mergePositions(wood), 1), masses, hangs, leafA, leafB, pivot: V(0, coreTop, 0)};
};

const buildRoots = (hangs: Hang[], grow: number) => {
	const geos: THREE.BufferGeometry[] = [];
	for (const h of hangs) {
		const f = clamp01((grow - h.delay) / 0.5);
		const L = h.full * f;
		if (L < 0.05) continue;
		const pts = [0, 0.25, 0.5, 0.75, 1].map((s) => h.top.clone().add(V(Math.sin(s * 5 + h.ph) * 0.05, -L * s, Math.cos(s * 4 + h.ph) * 0.05)));
		const reach = h.pillar && f >= 0.999;
		geos.push(tube(pts, (t) => h.r * (reach ? 1 + 2.4 * Math.pow(t, 5) : 1 - 0.85 * t), 8, h.pillar ? 8 : 5));
		if (reach) geos.push(tube([V(h.top.x, 0.12, h.top.z), V(h.top.x, 0.04, h.top.z), V(h.top.x, -0.02, h.top.z)], (t) => h.r * (2.6 + 1.6 * t), 2, 8));
	}
	return geos.length ? worldUV(mergePositions(geos), 2) : null;
};

export const PohonBeringin: React.FC<{
	t?: number;
	height?: number;
	spread?: number;
	seed?: number;
	roots?: number;
	wind?: number;
	grow?: number;
}> = ({t = 0, height = 11, spread = 1, seed = 4, roots = 1, wind = 0.3, grow = 1}) => {
	const S = Math.round(seed);
	const tree = useMemo(() => buildTree(height, spread, S), [height, spread, S]);
	const rq = Math.round(clamp01(roots) * 50) / 50;
	const rootGeo = useMemo(() => buildRoots(tree.hangs, rq), [tree, rq]);
	const mats = useMemo(
		() => ({
			bark: paint('#FFFFFF', greyBark, 0.9),
			roots: paint('#C9BBA6', greyBark, 2),
			mass: [toon('#3F6B35'), toon('#4B7B3D'), toon('#365F2E')],
			leafA: toon('#5B8E45', {side: THREE.DoubleSide}),
			leafB: toon('#2F5628', {side: THREE.DoubleSide}),
		}),
		[],
	);
	const w = clamp01(wind);
	const p = tree.pivot;
	return (
		<group scale={growScale(grow)}>
			<mesh geometry={tree.wood} material={mats.bark} castShadow receiveShadow>
				<Outlines thickness={0.03} color={INK} />
			</mesh>
			<group position={p} rotation={[w * 0.006 * Math.sin(t * 0.6 + 1), 0, w * 0.008 * Math.sin(t * 0.5)]}>
				<group position={[-p.x, -p.y, -p.z]}>
					{tree.masses.map((m, i) => (
						<mesh key={i} geometry={m.geo} material={mats.mass[i % 3]} position={m.c} castShadow receiveShadow>
							<Outlines thickness={0.05} color={INK} />
						</mesh>
					))}
					<Inst geo={leafGeo()} mat={mats.leafA} mats={tree.leafA} />
					<Inst geo={leafGeo()} mat={mats.leafB} mats={tree.leafB} />
				</group>
			</group>
			{rootGeo ? (
				<mesh geometry={rootGeo} material={mats.roots} castShadow>
					<Outlines thickness={0.012} color={INK} />
				</mesh>
			) : null}
		</group>
	);
};
