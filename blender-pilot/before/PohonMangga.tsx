/**
 * Pohon mangga (Mangifera indica), standalone, local space, ground at y = 0.
 *  - short stout trunk with root flare, forking into 3-4 main limbs and secondary branches (bark texture)
 *  - dense dark dome canopy: lumpy leaf masses painted with a mango-leaf foliage texture, ringed with
 *    rosettes of instanced leaves (pointed blade, pale midrib, dark rim, glossy top / pale underside)
 *  - copper-red young-leaf flush (pucuk) tufts on top (prop `flush`)
 *  - mangoes hanging on long stalks under the canopy: `fruit` reveals them one by one, `ripe` turns them
 *    from green to yellow-orange
 * Wind (prop `wind`, driven by `t`) rocks the crown on the trunk and swings the fruit.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Outlines} from '@react-three/drei';
import {INK, getToonGradient} from '../kit/lib/ToonMaterial';
import {TEX, mulberry32} from '../kit/lib/textures';
import {worldUV} from '../kit/lib/geometry';
import {Inst} from '../kit/lib/primitives';
import {paint} from '../kit/mats';

type V3 = [number, number, number];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutBack = (x: number) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const growScale = (g: number) => Math.max(0.001, easeOutBack(clamp01(g)));
const toon = (color: string, opts: {side?: THREE.Side; vertexColors?: boolean; map?: THREE.Texture} = {}) =>
	new THREE.MeshToonMaterial({
		color,
		map: opts.map ?? null,
		vertexColors: opts.vertexColors ?? false,
		gradientMap: getToonGradient(3),
		side: opts.side ?? THREE.FrontSide,
		polygonOffset: true,
		polygonOffsetFactor: 1,
		polygonOffsetUnits: 1,
	});

/** Tube along a Catmull-Rom spine: radius r(t, angle), parallel-transport frames. */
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

/** Lumpy leaf mass with a matching surface function (so leaves and fruit sit exactly on it). */
const makeBlob = (r: number, seed: number, lump = 0.15, flat = 0.6) => {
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

/**
 * Mango leaf along +x (length 1), up-facing: short petiole, long lanceolate blade with a pointed tip,
 * halves folded up from the midrib, a slightly wavy margin. Vertex colours draw a pale midrib and a
 * darker rim (the leaf's ink edge); top and underside get separate materials (Front/BackSide).
 */
const leafGeo = (() => {
	let g: THREE.BufferGeometry | null = null;
	return () => {
		if (g) return g;
		const pos: number[] = [];
		const col: number[] = [];
		const idx: number[] = [];
		const N = 12;
		const cols = [-1, -0.55, -0.1, 0, 0.1, 0.55, 1];
		const shade = [0.6, 0.86, 0.95, 1.18, 0.95, 0.86, 0.6];
		for (let i = 0; i <= N; i++) {
			const u = i / N;
			const w = u < 0.07 ? 0.01 : 0.105 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + (u - 0.07) * 1.03)), 0.75) * (1 - 0.18 * u);
			const yc = -0.2 * u * u;
			cols.forEach((c, j) => {
				const z = c * w;
				const wave = Math.abs(c) === 1 ? 0.012 * Math.sin(u * 23) : 0;
				pos.push(u - Math.abs(c) * w * 0.12, yc + Math.abs(c) * w * 0.32 + wave, z);
				const k = shade[j];
				col.push(Math.min(1, k), Math.min(1, k), Math.min(1, k * (k > 1 ? 0.78 : 1)));
			});
		}
		const C = cols.length;
		for (let i = 0; i < N; i++)
			for (let j = 0; j < C - 1; j++) {
				const a = i * C + j;
				const b = a + C;
				idx.push(a, a + 1, b, a + 1, b + 1, b);
			}
		g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
		g.setIndex(idx);
		g.computeVertexNormals();
		return g;
	};
})();

/** Foliage texture for the leaf masses: overlapping lanceolate mango leaves with pale midribs and dark gaps. */
let foliageTex: THREE.Texture | null = null;
const foliage = () => {
	if (foliageTex) return foliageTex;
	const S = 512;
	const c = document.createElement('canvas');
	c.width = S;
	c.height = S;
	const g = c.getContext('2d')!;
	const rnd = mulberry32(91);
	g.fillStyle = '#3A6229';
	g.fillRect(0, 0, S, S);
	const tones = ['#355C27', '#447331', '#53863B', '#629545', '#4A7B35'];
	for (let i = 0; i < 620; i++) {
		const x = rnd() * S;
		const y = rnd() * S;
		const ang = Math.PI / 2 + (rnd() - 0.5) * 2.2; // mostly hanging
		const L = 30 + rnd() * 26;
		const W = 6 + rnd() * 4;
		const tone = tones[Math.floor(rnd() * tones.length)];
		for (const dx of [-S, 0, S])
			for (const dy of [-S, 0, S]) {
				const cx = x + dx;
				const cy = y + dy;
				if (cx < -60 || cx > S + 60 || cy < -60 || cy > S + 60) continue;
				g.save();
				g.translate(cx, cy);
				g.rotate(ang);
				g.beginPath();
				g.moveTo(0, 0);
				g.quadraticCurveTo(L * 0.45, -W, L, 0);
				g.quadraticCurveTo(L * 0.45, W, 0, 0);
				g.fillStyle = tone;
				g.fill();
				g.lineWidth = 1;
				g.strokeStyle = 'rgba(30,52,22,0.55)';
				g.stroke();
				g.beginPath();
				g.moveTo(2, 0);
				g.lineTo(L * 0.9, 0);
				g.strokeStyle = 'rgba(190,214,130,0.55)';
				g.stroke();
				g.restore();
			}
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(3, 1.6);
	t.anisotropy = 8;
	return (foliageTex = t);
};

const mangoGeo = () => {
	const g = new THREE.SphereGeometry(1, 18, 14);
	const p = g.getAttribute('position');
	for (let i = 0; i < p.count; i++) {
		let x = p.getX(i) * 0.072;
		const y = p.getY(i) * 0.115;
		const z = p.getZ(i) * 0.064;
		const k = (0.115 - y) / 0.23; // 0 at the stalk, 1 at the bottom
		x += 0.03 * k * k; // kidney curve, beak to one side
		p.setXYZ(i, x * (1 + 0.15 * (1 - k)), y, z);
	}
	g.translate(0, -0.11, 0);
	g.scale(1.3, 1.3, 1.3);
	g.computeVertexNormals();
	return g;
};

const leafMatrix = (pos: THREE.Vector3, dir: THREE.Vector3, roll: number, s: number) => {
	const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir.clone().normalize());
	q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), roll));
	return new THREE.Matrix4().compose(pos, q, V(s, s, s));
};

// ---------------------------------------------------------------------------
// Tree
// ---------------------------------------------------------------------------

const buildTree = (H: number, seed: number) => {
	const rnd = mulberry32(seed);
	const R = H * 0.045; // trunk radius
	const fork = H * 0.26;
	const leanA = rnd() * 6.28;
	const top = V(Math.cos(leanA) * H * 0.02, fork, Math.sin(leanA) * H * 0.02);
	const C = V(0, H * 0.6, 0); // canopy centre
	const Rc = H * 0.47;
	const Ry = H * 0.34;
	const onShell = (az: number, el: number, k: number) => V(Math.cos(az) * Math.cos(el) * Rc * k, C.y + Math.sin(el) * Ry * k, Math.sin(az) * Math.cos(el) * Rc * k);
	const wood: THREE.BufferGeometry[] = [];
	// trunk with root flare (5 lobes)
	wood.push(
		tube(
			[V(0, -0.05, 0), V(top.x * 0.3, fork * 0.45, top.z * 0.3), top],
			(t, a) => R * (1 - 0.2 * t) + R * 0.8 * Math.exp(-t * 9) * (0.6 + 0.4 * Math.sin(a * 5 + seed)),
			14,
			14,
		),
	);
	// leaf masses: a filled core + a shell of overlapping lumps (fibonacci spread over the upper 3/4)
	const blobs: {c: THREE.Vector3; r: number; seed: number}[] = [{c: C.clone().add(V(0, Ry * 0.05, 0)), r: Rc * 0.72, seed: seed * 5 + 3}];
	const nShell = 17;
	const ga = Math.PI * (3 - Math.sqrt(5));
	for (let i = 0; i < nShell; i++) {
		const yy = 1 - (i + 0.5) / nShell * 1.45; // 1 .. -0.45
		const el = Math.asin(Math.max(-1, Math.min(1, yy)));
		const az = i * ga + seed;
		blobs.push({c: onShell(az, el, 0.66 + rnd() * 0.06), r: Rc * (0.36 + rnd() * 0.07) * (yy < -0.1 ? 0.9 : 1), seed: seed * 31 + i});
	}
	const masses = blobs.map((b, i) => ({...b, ...makeBlob(b.r, b.seed, 0.12, i === 0 ? 0.55 : 0.72)}));
	// limbs: 4 main limbs to low/mid shell masses, each with 2 secondary branches
	const nMain = 4;
	for (let k = 0; k < nMain; k++) {
		const az = (k / nMain) * Math.PI * 2 + seed * 0.7 + (rnd() - 0.5) * 0.4;
		const el = -0.05 + rnd() * 0.25;
		const target = onShell(az, el, 0.62);
		const mid = top.clone().lerp(target, 0.45).add(V(0, H * 0.035, 0));
		wood.push(tube([top.clone(), mid, target], (t) => R * (0.66 - 0.4 * t), 10, 9));
		for (let s = 0; s < 2; s++) {
			const from = top.clone().lerp(target, 0.5 + s * 0.2).add(V(0, H * 0.03, 0));
			const tgt = onShell(az + (s ? 0.6 : -0.6) + (rnd() - 0.5) * 0.3, 0.35 + rnd() * 0.4, 0.6);
			wood.push(tube([from, from.clone().lerp(tgt, 0.5).add(V(0, H * 0.02, 0)), tgt], (t) => R * (0.3 - 0.18 * t), 8, 7));
		}
	}

	// leaf rosettes on the masses (mango leaves cluster at twig ends)
	const leafA: THREE.Matrix4[] = [];
	const leafB: THREE.Matrix4[] = [];
	const flush: THREE.Matrix4[] = [];
	masses.forEach((m, bi) => {
		if (bi === 0) return;
		const out = m.c.clone().sub(C).setY(0).normalize();
		const rosettes = 15;
		for (let i = 0; i < rosettes; i++) {
			const n = out.clone().multiplyScalar(0.6).add(V(rnd() * 2 - 1, rnd() * 1.7 - 0.95, rnd() * 2 - 1)).normalize();
			const p = m.c.clone().add(m.surf(n).multiplyScalar(0.96));
			const leaves = 6 + Math.floor(rnd() * 4);
			const sz = H * (0.06 + rnd() * 0.018);
			const tang = V(0, 1, 0).cross(n);
			if (tang.lengthSq() < 1e-4) tang.set(1, 0, 0);
			tang.normalize();
			const bit = n.clone().cross(tang).normalize();
			for (let j = 0; j < leaves; j++) {
				const a = (j / leaves) * 6.28 + rnd() * 0.4;
				const dir = n.clone().multiplyScalar(0.55).addScaledVector(tang, Math.cos(a)).addScaledVector(bit, Math.sin(a)).add(V(0, -0.35, 0)).normalize();
				(j % 2 ? leafA : leafB).push(leafMatrix(p, dir, rnd() - 0.5, sz));
			}
		}
		// pucuk merah: bronze tufts on top of the upper masses
		if (m.c.y > C.y + Ry * 0.3) {
			for (let k = 0; k < 2; k++) {
				const n0 = V(rnd() - 0.5, 1.4, rnd() - 0.5).normalize();
				const p0 = m.c.clone().add(m.surf(n0).multiplyScalar(0.97));
				for (let j = 0; j < 6; j++) {
					const a = (j / 6) * 6.28 + rnd() * 0.3;
					flush.push(leafMatrix(p0, V(Math.cos(a) * 0.7, 0.55, Math.sin(a) * 0.7).normalize(), rnd() - 0.5, H * 0.06));
				}
			}
		}
	});

	// fruit: hanging just under the outer lower masses, spread around, in reveal order
	const low = masses.filter((m, i) => i > 0 && m.c.y < C.y + Ry * 0.15).sort((a, b) => Math.atan2(a.c.z, a.c.x) - Math.atan2(b.c.z, b.c.x));
	const fruits: {anchor: THREE.Vector3; len: number; yaw: number; ph: number}[] = [];
	for (let i = 0; i < 22; i++) {
		const m = low[(i * 3) % low.length];
		const out = m.c.clone().sub(C).setY(0).normalize();
		const n = out.multiplyScalar(0.75).add(V((rnd() - 0.5) * 0.7, -0.9, (rnd() - 0.5) * 0.7)).normalize();
		fruits.push({anchor: m.c.clone().add(m.surf(n).multiplyScalar(0.92)), len: 0.16 + rnd() * 0.24, yaw: rnd() * 6.28, ph: rnd() * 6.28});
	}

	const merged = worldUV(mergePositions(wood), 1.2);
	return {top, wood: merged, masses, leafA, leafB, flush, fruits};
};

export const PohonMangga: React.FC<{
	t?: number;
	height?: number;
	seed?: number;
	fruit?: number;
	ripe?: number;
	flush?: boolean;
	wind?: number;
	grow?: number;
}> = ({t = 0, height = 6, seed = 2, fruit = 0.6, ripe = 0, flush = true, wind = 0.3, grow = 1}) => {
	const S = Math.round(seed);
	const tree = useMemo(() => buildTree(height, S), [height, S]);
	const mats = useMemo(
		() => ({
			bark: paint('#B4A799', () => TEX.bark(), 1.2),
			mass: [toon('#FFFFFF', {map: foliage()}), toon('#E9F2DF', {map: foliage()}), toon('#D3DEC8', {map: foliage()})],
			// leaves: glossy dark top, pale underside
			leafA: toon('#4B7E35', {vertexColors: true}),
			leafB: toon('#5E9442', {vertexColors: true}),
			leafUnder: toon('#9DBD72', {vertexColors: true, side: THREE.BackSide}),
			flush: toon('#C66A44', {vertexColors: true}),
			flushUnder: toon('#D99A6A', {vertexColors: true, side: THREE.BackSide}),
			stalk: toon('#6B7A3A'),
			mango: toon('#7DA23E'),
		}),
		[],
	);
	const fruitG = useMemo(mangoGeo, []);
	const r = clamp01(ripe);
	mats.mango.color.set('#7DA23E').lerp(new THREE.Color('#E8C547'), Math.min(1, r * 1.6)).lerp(new THREE.Color('#F09A3A'), Math.max(0, r - 0.6) * 1.6);
	const nFruit = Math.round(clamp01(fruit) * tree.fruits.length);
	const w = clamp01(wind);
	const top = tree.top;

	return (
		<group scale={growScale(grow)}>
			<mesh geometry={tree.wood} material={mats.bark} castShadow receiveShadow>
				<Outlines thickness={0.02} color={INK} />
			</mesh>
			{/* crown rocks about the fork */}
			<group position={top} rotation={[w * 0.012 * Math.sin(t * 0.9 + 1), 0, w * 0.018 * Math.sin(t * 0.7)]}>
				<group position={[-top.x, -top.y, -top.z]}>
					{tree.masses.map((m, i) => (
						<mesh key={i} geometry={m.geo} material={mats.mass[i % 3]} position={m.c} castShadow receiveShadow>
							<Outlines thickness={0.035} color={INK} />
						</mesh>
					))}
					<Inst geo={leafGeo()} mat={mats.leafA} mats={tree.leafA} />
					<Inst geo={leafGeo()} mat={mats.leafUnder} mats={tree.leafA} />
					<Inst geo={leafGeo()} mat={mats.leafB} mats={tree.leafB} />
					<Inst geo={leafGeo()} mat={mats.leafUnder} mats={tree.leafB} />
					{flush ? <Inst geo={leafGeo()} mat={mats.flush} mats={tree.flush} /> : null}
					{flush ? <Inst geo={leafGeo()} mat={mats.flushUnder} mats={tree.flush} /> : null}
					{tree.fruits.slice(0, nFruit).map((f, i) => (
						<group key={i} position={f.anchor} rotation={[w * 0.12 * Math.sin(t * 2.1 + f.ph), f.yaw, w * 0.12 * Math.sin(t * 1.7 + f.ph * 1.3)]}>
							<mesh position={[0, -f.len / 2, 0]} material={mats.stalk}>
								<cylinderGeometry args={[0.006, 0.008, f.len, 5]} />
							</mesh>
							<mesh geometry={fruitG} material={mats.mango} position={[0, -f.len, 0]} castShadow>
								<Outlines thickness={0.006} color={INK} />
							</mesh>
						</group>
					))}
				</group>
			</group>
		</group>
	);
};
