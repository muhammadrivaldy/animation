/**
 * Pohon pisang (Musa), standalone, local space, ground at y = 0.
 *  - pseudo-stem of overlapping leaf sheaths (procedural streaks + dark blotches) on a flared corm
 *  - 8-10 big oblong leaves on long petioles, pale midrib, halves folded down; older (lower) leaves
 *    are torn into strips along the lateral veins and brown at the margins, the youngest is a rolled "pucuk"
 *  - optional klaras (dry brown leaves hanging against the stem) and anakan (suckers)
 *  - optional fruit: tandan arching out of the crown, sisir of pentagonal bananas pointing up, jantung at the end
 * Wind (prop `wind`, driven by `t`) flaps each leaf and rocks the bunch; `grow` pops the plant in.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Line, Outlines} from '@react-three/drei';
import {INK, getToonGradient} from '../kit/lib/ToonMaterial';
import {mulberry32} from '../kit/lib/textures';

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

/** Tube along a Catmull-Rom spine: radius r(t, angle), parallel-transport frames, optional vertex colours. */
const tube = (spine: THREE.Vector3[], r: (t: number, a: number) => number, ts: number | number[], radial = 8, col?: (t: number, a: number) => THREE.Color) => {
	const curve = new THREE.CatmullRomCurve3(spine);
	const T = typeof ts === 'number' ? Array.from({length: ts + 1}, (_, i) => i / ts) : ts;
	const pos: number[] = [];
	const colors: number[] = [];
	const idx: number[] = [];
	let prev = curve.getTangentAt(0);
	const n = Math.abs(prev.y) < 0.9 ? V(0, 1, 0).cross(prev).normalize() : V(1, 0, 0).cross(prev).normalize();
	const b = V();
	const q = new THREE.Quaternion();
	T.forEach((t, i) => {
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
			if (col) {
				const cc = col(t, a);
				colors.push(cc.r, cc.g, cc.b);
			}
		}
	});
	for (let i = 0; i < T.length - 1; i++)
		for (let j = 0; j < radial; j++) {
			const a = i * (radial + 1) + j;
			const c = a + radial + 1;
			idx.push(a, c, a + 1, c, c + 1, a + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
};

// ---------------------------------------------------------------------------
// Pseudo-stem texture (sheath streaks + the dark blotches of pisang batu / kepok)
// ---------------------------------------------------------------------------

let stemTex: THREE.Texture | null = null;
const stemTexture = () => {
	if (stemTex) return stemTex;
	const S = 256;
	const c = document.createElement('canvas');
	c.width = S;
	c.height = S;
	const g = c.getContext('2d')!;
	const rnd = mulberry32(41);
	g.fillStyle = '#A3B866';
	g.fillRect(0, 0, S, S);
	for (let x = 0; x < S; x += 3 + rnd() * 9) {
		g.fillStyle = rnd() < 0.5 ? 'rgba(104,132,58,0.38)' : 'rgba(200,212,138,0.32)';
		g.fillRect(x, 0, 1.5 + rnd() * 4, S);
	}
	for (let i = 0; i < 46; i++) {
		g.fillStyle = rnd() < 0.6 ? 'rgba(86,58,40,0.55)' : 'rgba(126,84,52,0.42)';
		g.beginPath();
		g.ellipse(rnd() * S, rnd() * S, 1.5 + rnd() * 5, 5 + rnd() * 16, 0, 0, Math.PI * 2);
		g.fill();
	}
	g.strokeStyle = 'rgba(64,84,38,0.7)';
	g.lineWidth = 2;
	for (let i = 0; i < 4; i++) {
		const x = rnd() * S;
		g.beginPath();
		g.moveTo(x, 0);
		g.lineTo(x + (rnd() - 0.5) * 24, S);
		g.stroke();
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(1, 2);
	t.anisotropy = 8;
	return (stemTex = t);
};

// ---------------------------------------------------------------------------
// Leaf: petiole + oblong blade along an arching midrib, optionally torn into strips
// ---------------------------------------------------------------------------

type LeafSpec = {
	len: number; // blade length
	petiole: number;
	width: number; // half-width of the blade
	elev: number; // start angle of the petiole above horizontal (rad)
	bend: number; // how much the midrib curls down towards the tip (rad)
	fold: number; // halves dip down from the midrib (fraction of width)
	tears: number; // tears per side
	seed: number;
	color: string;
	edge?: string; // margin colour (browning) for old leaves
	rib: string;
};

type LeafData = {blade: THREE.BufferGeometry; rib: THREE.BufferGeometry; ink: V3[]};

const buildLeaf = (s: LeafSpec): LeafData => {
	const rnd = mulberry32(s.seed);
	const N = 48;
	const total = s.petiole + s.len;
	const mid: THREE.Vector3[] = [];
	let x = 0;
	let y = 0;
	for (let i = 0; i <= N; i++) {
		mid.push(V(x, y, 0));
		const ang = s.elev - s.bend * Math.pow(i / N, 1.5);
		x += (Math.cos(ang) * total) / N;
		y += (Math.sin(ang) * total) / N;
	}
	const at = (u: number) => {
		const f = clamp01(u) * N;
		const i = Math.min(N - 1, Math.floor(f));
		return mid[i].clone().lerp(mid[i + 1], f - i);
	};
	const up = (u: number) => {
		const i = Math.min(N - 1, Math.floor(clamp01(u) * N));
		const d = mid[i + 1].clone().sub(mid[i]).normalize();
		return V(-d.y, d.x, 0);
	};
	const sp = s.petiole / total;
	const halfW = (b: number) => s.width * Math.sqrt(Math.max(0, 1 - Math.pow(2 * b - 1, 6)));
	const cBase = new THREE.Color(s.color);
	const cMid = cBase.clone().offsetHSL(0, -0.04, 0.1);
	const cEdge = new THREE.Color(s.edge ?? s.color);
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	const ink: V3[] = [];
	const Z = V(0, 0, 1);
	for (const side of [-1, 1]) {
		const cuts = [0, 1];
		for (let k = 0; k < s.tears; k++) cuts.push(0.1 + rnd() * 0.86);
		cuts.sort((a, b) => a - b);
		const torn = cuts.length > 2;
		for (let k = 0; k < cuts.length - 1; k++) {
			const b0 = cuts[k];
			const b1 = cuts[k + 1];
			if (b1 - b0 < 0.025) continue;
			const droop = torn ? (0.25 + rnd() * 0.55) * (0.4 + b0) : 0.06;
			const g0 = k > 0 ? 0.014 : 0;
			const g1 = k < cuts.length - 2 ? 0.014 : 0;
			const nb = Math.max(2, Math.ceil((b1 - b0) * 32));
			const nv = 4;
			const base = pos.length / 3;
			const P = (ib: number, iv: number) => {
				const v = iv / nv;
				const b = THREE.MathUtils.lerp(b0 + g0 * v, b1 - g1 * v, ib / nb);
				const u = sp + b * (1 - sp);
				const w = halfW(b);
				return at(u)
					.addScaledVector(Z, side * v * w)
					.addScaledVector(up(u), -s.fold * v * w - droop * v * v * w);
			};
			for (let iv = 0; iv <= nv; iv++)
				for (let ib = 0; ib <= nb; ib++) {
					const p = P(ib, iv);
					pos.push(p.x, p.y, p.z);
					const v = iv / nv;
					const c = cMid.clone().lerp(cBase, Math.min(1, v * 1.6));
					if (s.edge && v > 0.6) c.lerp(cEdge, (v - 0.6) * 2.2 * (0.5 + 0.5 * Math.sin(ib * 1.7 + k)));
					col.push(c.r, c.g, c.b);
				}
			for (let iv = 0; iv < nv; iv++)
				for (let ib = 0; ib < nb; ib++) {
					const a = base + iv * (nb + 1) + ib;
					const c = a + nb + 1;
					idx.push(a, a + 1, c, a + 1, c + 1, c);
				}
			// ink: the margin, plus both sides of each tear
			for (let ib = 0; ib < nb; ib++) ink.push(P(ib, nv).toArray() as V3, P(ib + 1, nv).toArray() as V3);
			if (k > 0) for (let iv = 0; iv < nv; iv++) ink.push(P(0, iv).toArray() as V3, P(0, iv + 1).toArray() as V3);
			if (k < cuts.length - 2) for (let iv = 0; iv < nv; iv++) ink.push(P(nb, iv).toArray() as V3, P(nb, iv + 1).toArray() as V3);
		}
	}
	const blade = new THREE.BufferGeometry();
	blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	blade.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	blade.setIndex(idx);
	blade.computeVertexNormals();
	const ribR = s.width * 0.07;
	const rib = tube(
		mid.filter((_, i) => i % 3 === 0),
		(t) => (t < sp ? ribR * (1.25 - 0.3 * (t / sp)) : ribR * (1 - 0.85 * ((t - sp) / (1 - sp)))) + 0.002,
		30,
		6,
	);
	return {blade, rib, ink};
};

// ---------------------------------------------------------------------------
// Fruit: tandan + sisir + jantung
// ---------------------------------------------------------------------------

/** One banana finger along +x, curving up; pentagonal section, dark tip, thin pedicel. */
const fingerGeo = (() => {
	let g: THREE.BufferGeometry | null = null;
	return () => {
		if (g) return g;
		const tip = new THREE.Color('#4A3A26');
		const ped = new THREE.Color('#C9D49A');
		const body = new THREE.Color('#FFFFFF');
		g = tube(
			[V(0, 0, 0), V(0.05, -0.012, 0), V(0.12, 0.012, 0), V(0.17, 0.07, 0), V(0.185, 0.1, 0)],
			(t) => (t < 0.12 ? 0.008 : t > 0.93 ? 0.022 * (1 - (t - 0.93) / 0.07) * 0.7 + 0.004 : 0.022 * Math.min(1, 0.45 + (t - 0.12) * 4) * (1 - Math.max(0, t - 0.7) * 1.2)),
			[0, 0.06, 0.12, 0.18, 0.26, 0.36, 0.48, 0.6, 0.7, 0.8, 0.88, 0.93, 0.97, 1],
			5,
			(t) => (t < 0.13 ? ped : t > 0.92 ? tip : body),
		);
		return g;
	};
})();

const buildBunch = (seed: number, hs: number) => {
	const rnd = mulberry32(seed * 3 + 7);
	const top = hs + 0.05;
	const stalk = [V(0, top, 0), V(0.16, top + 0.34, 0), V(0.42, top + 0.34, 0), V(0.56, top + 0.02, 0), V(0.6, top - 0.4, 0), V(0.61, top - 0.86, 0), V(0.6, top - 1.1, 0)];
	const peduncle = tube(stalk, (t) => 0.034 - t * 0.012, 40, 8);
	const hands: THREE.BufferGeometry[] = [];
	const nH = 6;
	for (let h = 0; h < nH; h++) {
		const y = top - 0.12 - h * 0.115;
		const az0 = h * 2.15 + rnd() * 0.3;
		const nF = 10 - Math.floor(h / 2);
		const scale = (1 - h * 0.05) * 1.4;
		for (let f = 0; f < nF; f++) {
			const phi = az0 - 1.25 + (2.5 * f) / (nF - 1);
			const row = f % 2;
			const m = new THREE.Matrix4().compose(
				V(0.6 + Math.cos(phi) * 0.038, y + row * 0.04, -Math.sin(phi) * 0.038),
				new THREE.Quaternion().setFromEuler(new THREE.Euler(0, phi, 0.25 + row * 0.15 + (rnd() - 0.5) * 0.15)),
				V(scale, scale, scale),
			);
			hands.push(fingerGeo().clone().applyMatrix4(m));
		}
	}
	const merged = mergeAll(hands);
	return {peduncle, fingers: merged, heart: [0.6, top - 1.1, 0] as V3};
};

const mergeAll = (geos: THREE.BufferGeometry[]) => {
	let vCount = 0;
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	for (const g of geos) {
		const p = g.getAttribute('position');
		const c = g.getAttribute('color');
		for (let i = 0; i < p.count; i++) {
			pos.push(p.getX(i), p.getY(i), p.getZ(i));
			if (c) col.push(c.getX(i), c.getY(i), c.getZ(i));
			else col.push(1, 1, 1);
		}
		const ix = g.getIndex()!;
		for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + vCount);
		vCount += p.count;
	}
	const out = new THREE.BufferGeometry();
	out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	out.setIndex(idx);
	out.computeVertexNormals();
	return out;
};

const heartGeo = () => {
	const pts: THREE.Vector2[] = [];
	for (let i = 0; i <= 16; i++) {
		const t = i / 16;
		pts.push(new THREE.Vector2(0.085 * Math.sin(Math.PI * Math.pow(t, 0.8)) * (1 - 0.25 * t) + 0.001, -0.3 * t));
	}
	return new THREE.LatheGeometry(pts.reverse(), 14); // bottom-up profile so the faces point outwards
};

// ---------------------------------------------------------------------------
// Plant (main stem or sucker)
// ---------------------------------------------------------------------------

type Plant = {
	key: string;
	pos: V3;
	scale: number;
	lean: number;
	leanDir: number;
	hs: number; // pseudo-stem height (unscaled)
	leaves: (LeafData & {az: number; y: number; r: number; age: number; dry: boolean; ph: number})[];
	pucuk: boolean;
};

const buildPlant = (key: string, H: number, seed: number, nLeaves: number, tearAmt: number, dry: number, young: boolean): Plant => {
	const rnd = mulberry32(seed);
	const hs = H * 0.52;
	const leaves: Plant['leaves'] = [];
	for (let i = 0; i < nLeaves; i++) {
		const age = nLeaves === 1 ? 0 : i / (nLeaves - 1); // 0 = youngest (upright), 1 = oldest (drooping)
		const len = H * (0.5 + rnd() * 0.1) * (1 - age * 0.08);
		const old = age > 0.55;
		const spec: LeafSpec = {
			len,
			petiole: len * (0.2 + (young ? 0.06 : 0)),
			width: len * 0.165,
			elev: THREE.MathUtils.lerp(young ? 1.35 : 1.25, young ? 0.75 : 0.25, age) + (rnd() - 0.5) * 0.15,
			bend: THREE.MathUtils.lerp(0.7, 2.0, age) + rnd() * 0.3,
			fold: 0.18 + age * 0.12,
			tears: Math.round((age * 5 + rnd() * 2.5) * tearAmt),
			seed: seed * 101 + i,
			color: i % 3 === 0 ? '#7FAE4C' : i % 3 === 1 ? '#8DBB57' : '#74A445',
			edge: old ? '#B9A55A' : undefined,
			rib: '#D2DA96',
		};
		leaves.push({...buildLeaf(spec), az: i * 2.4 + rnd() * 0.35, y: hs - 0.02 - age * 0.12, r: 0.05, age, dry: false, ph: rnd() * 6.28});
	}
	for (let i = 0; i < dry; i++) {
		const len = H * (0.22 + rnd() * 0.08);
		const spec: LeafSpec = {
			len,
			petiole: len * 0.12,
			width: len * 0.07,
			elev: -1.35 - rnd() * 0.12,
			bend: -0.2,
			fold: 0.8,
			tears: 4 + Math.floor(rnd() * 3),
			seed: seed * 211 + i,
			color: i % 2 ? '#8F7550' : '#A3875C',
			edge: '#6E5233',
			rib: '#A88A5E',
		};
		leaves.push({...buildLeaf(spec), az: 0.9 + i * 2.3 + rnd() * 0.5, y: hs - 0.1, r: 0.095, age: 1, dry: true, ph: rnd() * 6.28});
	}
	return {key, pos: [0, 0, 0], scale: 1, lean: 0.03 + rnd() * 0.04, leanDir: rnd() * 6.28, hs, leaves, pucuk: true};
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const PohonPisang: React.FC<{
	t?: number;
	height?: number;
	seed?: number;
	suckers?: number;
	fruit?: boolean;
	ripe?: number;
	dryLeaves?: boolean;
	tattered?: number;
	wind?: number;
	grow?: number;
}> = ({t = 0, height = 3.4, seed = 3, suckers = 2, fruit = true, ripe = 0, dryLeaves = true, tattered = 0.7, wind = 0.3, grow = 1}) => {
	const S = Math.round(seed);
	const nSuck = Math.max(0, Math.min(3, Math.round(suckers)));
	const tear = Math.round(clamp01(tattered) * 20) / 20;

	const plants = useMemo(() => {
		const rnd = mulberry32(S * 13 + 5);
		const out: Plant[] = [buildPlant('main', height, S, 9, tear, dryLeaves ? 2 : 0, false)];
		for (let k = 0; k < nSuck; k++) {
			const a = 2.2 + k * 2.1 + rnd() * 0.5;
			const r = 0.42 + rnd() * 0.25;
			const p = buildPlant(`s${k}`, height, S * 7 + k * 31 + 1, 5, tear * 0.35, k === 0 && dryLeaves ? 1 : 0, true);
			p.pos = [Math.cos(a) * r, 0, -Math.sin(a) * r];
			p.scale = [0.55, 0.38, 0.3][k];
			out.push(p);
		}
		return out;
	}, [height, S, nSuck, tear, dryLeaves]);

	const bunch = useMemo(() => (fruit ? buildBunch(S, height * 0.52) : null), [fruit, S, height]);

	const mats = useMemo(
		() => ({
			stem: toon('#FFFFFF', {map: stemTexture()}),
			corm: toon('#8D7550'),
			leaf: toon('#FFFFFF', {side: THREE.DoubleSide, vertexColors: true}),
			rib: toon('#D2DA96'),
			ribDry: toon('#A88A5E'),
			pucuk: toon('#B5CF72'),
			peduncle: toon('#7E9A4A'),
			fingers: toon('#6F9A35', {vertexColors: true}),
			heart: toon('#A8445A'),
			bract: toon('#7E3042', {side: THREE.DoubleSide}),
		}),
		[],
	);
	mats.fingers.color.set('#6F9A35').lerp(new THREE.Color('#EDC444'), clamp01(ripe));
	const heartG = useMemo(heartGeo, []);

	const w = clamp01(wind);
	const sway = (f: number, ph: number) => Math.sin(t * f + ph);

	return (
		<group scale={growScale(grow)}>
			{plants.map((p, pi) => {
				const rTop = 0.085;
				const rBot = 0.135;
				return (
					<group key={p.key} position={p.pos} scale={p.scale}>
						<group rotation={[Math.sin(p.leanDir) * p.lean + w * 0.012 * sway(0.9, pi), 0, Math.cos(p.leanDir) * p.lean + w * 0.02 * sway(0.7, pi + 1)]}>
							{/* corm + pseudo-stem */}
							<mesh position={[0, 0.06, 0]} material={mats.corm} castShadow>
								<cylinderGeometry args={[rBot * 1.05, rBot * 1.35, 0.12, 14]} />
								<Outlines thickness={0.01} color={INK} />
							</mesh>
							<mesh position={[0, p.hs / 2 + 0.06, 0]} material={mats.stem} castShadow receiveShadow>
								<cylinderGeometry args={[rTop, rBot, p.hs - 0.12, 16, 4]} />
								<Outlines thickness={0.012} color={INK} />
							</mesh>
							{/* sheath collar where the petioles leave the stem */}
							<mesh position={[0, p.hs - 0.02, 0]} material={mats.stem}>
								<cylinderGeometry args={[rTop * 1.12, rTop, 0.1, 16, 1, true]} />
								<Outlines thickness={0.008} color={INK} />
							</mesh>
							{/* rolled young leaf */}
							{p.pucuk ? (
								<mesh position={[0, p.hs + 0.32, 0]} rotation={[0, 0, w * 0.05 * sway(1.9, pi)]} material={mats.pucuk} castShadow>
									<cylinderGeometry args={[0.006, 0.03, 0.72, 10]} />
									<Outlines thickness={0.006} color={INK} />
								</mesh>
							) : null}
							{/* leaves */}
							{p.leaves.map((l, i) => {
								const flap = l.dry ? 0.03 : 0.05 + 0.1 * l.age;
								return (
									<group key={i} position={[0, l.y, 0]} rotation={[0, l.az, 0]}>
										<group position={[l.r, 0, 0]} rotation={[w * 0.1 * sway(2.3, l.ph + 1), 0, w * flap * sway(1.7 + l.age, l.ph)]}>
											<mesh geometry={l.blade} material={mats.leaf} castShadow receiveShadow />
											<mesh geometry={l.rib} material={l.dry ? mats.ribDry : mats.rib} castShadow>
												<Outlines thickness={0.004} color={INK} />
											</mesh>
											<Line points={l.ink} segments color={INK} lineWidth={1.1} />
										</group>
									</group>
								);
							})}
							{/* tandan */}
							{pi === 0 && bunch ? (
								<group rotation={[0, -0.55 + (S - 3) * 1.3, 0]}>
									<group position={[0, p.hs, 0]} rotation={[w * 0.03 * sway(1.1, 2), 0, w * 0.04 * sway(1.3, 0.5)]}>
										<group position={[0, -p.hs, 0]}>
											<mesh geometry={bunch.peduncle} material={mats.peduncle} castShadow>
												<Outlines thickness={0.006} color={INK} />
											</mesh>
											<mesh geometry={bunch.fingers} material={mats.fingers} castShadow receiveShadow>
												<Outlines thickness={0.004} color={INK} />
											</mesh>
											<group position={bunch.heart}>
												<mesh geometry={heartG} material={mats.heart} castShadow>
													<Outlines thickness={0.006} color={INK} />
												</mesh>
												{[0, 2.1, 4.2].map((a) => (
													<mesh key={a} position={[Math.cos(a) * 0.05, -0.02, -Math.sin(a) * 0.05]} rotation={[0, a, -0.9]} material={mats.bract}>
														<planeGeometry args={[0.12, 0.07]} />
													</mesh>
												))}
											</group>
										</group>
									</group>
								</group>
							) : null}
						</group>
					</group>
				);
			})}
		</group>
	);
};
