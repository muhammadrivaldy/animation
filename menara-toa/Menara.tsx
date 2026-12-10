/**
 * Menara TOA video: the parts built for this topic, around the bank assets (kit/bank/menara-toa,
 * kit/bank/musholla). World layout: ground y = 0, section cut z = 0, menara axis at (MX, MZ).
 *  - Tower: the finished bank minaret, sectioned exactly at z = 0, on a tilt pivot, with cracks.
 *  - Footings: the shallow pad (masalah) and the deep spread footing built step by step (solusi).
 *  - Construction: shaft rebar cage with lap splices, bamboo scaffold, formwork, pours, honeycomb,
 *    rust, vibrator bubbles.
 *  - Top: a featured TOA horn tied with wire vs. on a galvanised bracket, conduit + closed box.
 *  - Lightning: bolt, current paths (speaker cable / down conductor), rod, ground rod, smoke.
 * Everything is a pure function of the story time / progress props.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Line, Outlines} from '@react-three/drei';
import {INK, getToonGradient} from './kit/lib/ToonMaterial';
import {type V3} from './kit/lib/geometry';
import {mulberry32} from './kit/lib/textures';
import {Bar, Block} from './kit/lib/primitives';
import {type WM, paint} from './kit/mats';
import {type Hole, pitHole} from './kit/SoilSection';
import {MenaraToa} from './kit/bank/menara-toa';

// ===========================================================================
// Layout
// ===========================================================================

export const MX = 1.6; // menara axis x
export const MZ = -0.35; // menara axis z (the z = 0 cut passes 35 cm in front of the axis)
export const H = 12; // tower height
export const HS = H - 3.85; // top of the shaft = balcony floor
export const HU = HS + 1.9; // underside of the lantern ring
export const CRESCENT_Y = HU + 1.82;
export const KZ = -MZ; // the cut in tower-local z
/** Musholla origin: its own menara is switched off; ours stands in the yard to its right, clear of
 *  the musholla's front paving (local x ≤ 7.4), so the footing pit stays open. */
export const MUSH: V3 = [-7.5, 0, -7.0];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = THREE.MathUtils.lerp;
export const rAt = (y: number) => lerp(0.56, 0.47, clamp01((y - 2.35) / (HS - 2.35)));
/** Tower-local → world (untilted). */
export const W = (p: V3): V3 => [p[0] + MX, p[1], p[2] + MZ];

/** cutaway value for the bank tower whose keep plane lands at tower-local z = KZ (i.e. world z = 0). */
const easeIO = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const TOWER_CUT = (() => {
	let a = 0;
	let b = 1;
	for (let i = 0; i < 40; i++) {
		const c = (a + b) / 2;
		if (lerp(2.0, 0, easeIO(c)) > KZ) a = c;
		else b = c;
	}
	return (a + b) / 2;
})();

/** cutaway value for the bank musholla (section mode, cutDepth 0) whose keep plane lands at world z = 0
 *  (local z = -MUSH.z): trims the front paving and steps at the soil cut, the hall stays whole. */
export const MUSH_CUT = (() => {
	const want = -MUSH[2];
	let a = 0;
	let b = 1;
	for (let i = 0; i < 40; i++) {
		const c = (a + b) / 2;
		if (lerp(6.6 + 1.6, 4, easeIO(c)) > want) a = c;
		else b = c;
	}
	return (a + b) / 2;
})();

/** Pad sizes. */
export const PAD = {half: 0.75, top: -0.3, bottom: -0.6, ped: 0.6}; // masalah: ±50 cm in soft soil
export const FOOT = {half: 1.25, top: -1.45, bottom: -1.8, lk: -1.86, ped: 0.6, pit: 1.5}; // solusi: hard soil

// ===========================================================================
// Materials
// ===========================================================================

const ghost = (color: string, opacity: number) =>
	new THREE.MeshToonMaterial({color, gradientMap: getToonGradient(3), transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide});

export const useParts = (m: WM) =>
	useMemo(
		() => ({
			conc: m.concrete,
			sec: m.section,
			wet: paint('#8F8A82'),
			wetSec: paint('#7D776E'),
			lk: paint('#A8A39A'),
			rebar: paint('#7A5A44'),
			rust: new THREE.MeshBasicMaterial({color: '#B4532A', transparent: true, depthWrite: false}),
			hole: new THREE.MeshBasicMaterial({color: '#3A332C'}),
			hole2: new THREE.MeshBasicMaterial({color: '#5C544A'}),
			bamboo: paint('#C9B26B'),
			bambooDark: paint('#A88E4E'),
			plank: paint('#B98C5A'),
			form: paint('#9C5A3C'),
			formIn: paint('#B87252', undefined, 1, {side: THREE.BackSide}),
			formSec: paint('#7E4630'),
			clamp: paint('#4A4F55'),
			galv: paint('#C3C8CD'),
			pvc: paint('#9AA0A6'),
			box: paint('#D8DBDE'),
			horn: paint('#ECEAE3'),
			hornIn: paint('#45484C', undefined, 1, {side: THREE.BackSide}),
			driver: paint('#C9CBC6'),
			wire: paint('#8E8A84'),
			cable: paint('#1F2022'),
			copper: paint('#D9833A'),
			copperDown: paint('#B87333'),
			backfill: m.humus,
			red: ghost('#E5383B', 0.4),
			redSolid: paint('#E5383B'),
			green: ghost('#2BB673', 0.35),
			yellow: paint('#FFD23F'),
			greenSolid: paint('#2BB673'),
			smoke: new THREE.MeshToonMaterial({color: '#3B3A38', gradientMap: getToonGradient(3), transparent: true, depthWrite: false}),
			bubble: new THREE.MeshBasicMaterial({color: '#F4F1EA', transparent: true, depthWrite: false}),
			bucket: paint('#3E4A55'),
		}),
		[m],
	);
export type Parts = ReturnType<typeof useParts>;

// ===========================================================================
// Cut tube: hollow (or solid) round part, kept where tower-local z <= kz, with section faces
// ===========================================================================

const arcFor = (r: number, kz: number): [number, number] | null => {
	if (kz >= r) return [0, Math.PI * 2];
	if (kz <= -r) return null;
	const a = Math.acos(kz / r);
	return [a, Math.PI * 2 - 2 * a];
};

/** Annulus (or disk) cap shape in the xz plane, kept where z <= kz; returned as a horizontal geometry at y = 0. */
const capGeo = (r0: number, r1: number, kz: number) => {
	const pts = (r: number, a: number, len: number, n: number) => Array.from({length: n + 1}, (_, i) => {
		const th = a + (len * i) / n;
		return new THREE.Vector2(r * Math.sin(th), -r * Math.cos(th));
	});
	const o = arcFor(r1, kz);
	if (!o) return null;
	let shape: THREE.Shape;
	if (o[1] >= Math.PI * 2 - 1e-6) {
		shape = new THREE.Shape(pts(r1, 0, Math.PI * 2, 48));
		if (r0 > 0) shape.holes.push(new THREE.Path(pts(r0, 0, Math.PI * 2, 40).reverse()));
	} else {
		const outer = pts(r1, o[0], o[1], 40);
		const i = r0 > 0 ? arcFor(r0, kz) : null;
		if (r0 <= 0 || !i) {
			shape = new THREE.Shape(outer);
		} else if (i[1] >= Math.PI * 2 - 1e-6) {
			shape = new THREE.Shape(outer);
			shape.holes.push(new THREE.Path(pts(r0, 0, Math.PI * 2, 40).reverse()));
		} else {
			shape = new THREE.Shape([...outer, ...pts(r0, i[0], i[1], 32).reverse()]);
		}
	}
	const g = new THREE.ShapeGeometry(shape);
	g.rotateX(-Math.PI / 2);
	return g;
};

export const CutTube: React.FC<{
	r0: number;
	r1: number;
	y0: number;
	y1: number;
	kz?: number;
	mat: THREE.Material;
	inner?: THREE.Material;
	sec?: THREE.Material;
	edges?: boolean;
	seg?: number;
}> = ({r0, r1, y0, y1, kz = KZ, mat, inner, sec, edges = true, seg = 40}) => {
	const h = y1 - y0;
	const key = [r0, r1, y0, y1, kz].map((v) => v.toFixed(3)).join();
	const g = useMemo(() => {
		if (h <= 0.002) return null;
		const o = arcFor(r1, kz);
		if (!o) return null;
		const i = r0 > 0 ? arcFor(r0, kz) : null;
		const outer = new THREE.CylinderGeometry(r1, r1, h, seg, 1, true, o[0], o[1]);
		const inn = i ? new THREE.CylinderGeometry(r0, r0, h, seg, 1, true, i[0], i[1]) : null;
		const cap = capGeo(r0, r1, kz);
		const strips: {x: number; w: number}[] = [];
		if (kz < r1) {
			const xo = Math.sqrt(r1 * r1 - kz * kz);
			const xi = r0 > Math.abs(kz) ? Math.sqrt(r0 * r0 - kz * kz) : 0;
			if (xi > 0) strips.push({x: (xo + xi) / 2, w: xo - xi}, {x: -(xo + xi) / 2, w: xo - xi});
			else strips.push({x: 0, w: 2 * xo});
		}
		return {outer, inn, cap, strips};
	}, [key]); // eslint-disable-line react-hooks/exhaustive-deps
	// the inner wall is seen from inside the tube: render its back faces
	const innerMat = useMemo(() => {
		const m = (inner ?? mat).clone();
		m.side = THREE.BackSide;
		return m;
	}, [inner, mat]);
	if (!g) return null;
	const cy = (y0 + y1) / 2;
	return (
		<group>
			<mesh geometry={g.outer} material={mat} position={[0, cy, 0]} castShadow receiveShadow>
				{edges ? <Edges threshold={20} color={INK} lineWidth={1.2} /> : null}
			</mesh>
			{g.inn ? <mesh geometry={g.inn} material={innerMat} position={[0, cy, 0]} /> : null}
			{g.cap ? (
				<>
					<mesh geometry={g.cap} material={sec ?? mat} position={[0, y1, 0]}>
						{edges ? <Edges threshold={20} color={INK} lineWidth={1.2} /> : null}
					</mesh>
					<mesh geometry={g.cap} material={sec ?? mat} position={[0, y0, 0]} rotation={[Math.PI, 0, 0]} />
				</>
			) : null}
			{g.strips.map((s, j) => (
				<mesh key={j} position={[s.x, cy, kz]} material={sec ?? mat}>
					<planeGeometry args={[s.w, h]} />
					{edges ? <Edges threshold={20} color={INK} lineWidth={1.4} /> : null}
				</mesh>
			))}
		</group>
	);
};

// ===========================================================================
// Tower (finished bank minaret) on a tilt pivot
// ===========================================================================

export type Tilt = {a: number; drop: number; pivot: [number, number]};
export const NO_TILT: Tilt = {a: 0, drop: 0, pivot: [MX - PAD.half, PAD.bottom]};

/** World matrix of the tilting tower (pivot in world x, y; rotation about z, leaning to +x). */
export const tiltMatrix = (tl: Tilt) =>
	new THREE.Matrix4()
		.makeTranslation(tl.pivot[0], tl.pivot[1] - tl.drop, 0)
		.multiply(new THREE.Matrix4().makeRotationZ(-tl.a))
		.multiply(new THREE.Matrix4().makeTranslation(-tl.pivot[0], -tl.pivot[1], 0));

export const Tilted: React.FC<{tl: Tilt; children: React.ReactNode}> = ({tl, children}) => (
	<group position={[tl.pivot[0], tl.pivot[1] - tl.drop, 0]} rotation={[0, 0, -tl.a]}>
		<group position={[-tl.pivot[0], -tl.pivot[1], 0]}>{children}</group>
	</group>
);

/** Jagged crack polyline growing with k (deterministic). */
const crackPts = (a: V3, dir: [number, number], len: number, seed: number, k: number): V3[] => {
	const r = mulberry32(seed);
	const n = 9;
	const out: V3[] = [a];
	let [x, y] = [a[0], a[1]];
	for (let i = 1; i <= Math.ceil(n * clamp01(k)); i++) {
		const s = len / n;
		x += dir[0] * s + (r() - 0.5) * s * 0.9;
		y += dir[1] * s + (r() - 0.5) * s * 0.9;
		out.push([x, y, a[2]]);
	}
	return out;
};

export const Crack: React.FC<{a: V3; dir: [number, number]; len: number; seed: number; k: number; color?: string; width?: number}> = ({a, dir, len, seed, k, color = '#E5383B', width = 4}) => {
	if (k <= 0.01) return null;
	const pts = crackPts(a, dir, len, seed, k);
	if (pts.length < 2) return null;
	return (
		<>
			<Line points={pts} color={INK} lineWidth={width + 3} />
			<Line points={pts} color={color} lineWidth={width} />
		</>
	);
};

/** Finished tower: bank minaret cut at z = 0, plus base cracks, dome crack and the optional rod. */
export const Tower: React.FC<{
	m: WM;
	t: number;
	sound?: number;
	baseCrack?: number;
	domeCrack?: number;
	grow?: number;
}> = ({m, t, sound = 0, baseCrack = 0, domeCrack = 0, grow = 1}) => (
	<group position={[MX, 0, MZ]} scale={[1, Math.max(0.001, grow), 1]}>
		<MenaraToa m={m} t={t} style="menara" height={H} speakers={4} cutaway={TOWER_CUT} sound={sound} />
		{/* cracks drawn just in front of the section face */}
		<Crack a={[0.3, 0.32, KZ + 0.004]} dir={[0.25, 1]} len={1.6} seed={3} k={baseCrack} />
		<Crack a={[-0.45, 0.32, KZ + 0.004]} dir={[-0.1, 1]} len={1.2} seed={7} k={baseCrack * 0.9} />
		<Crack a={[0.42, 2.5, KZ + 0.004]} dir={[0.05, 1]} len={1.8} seed={11} k={baseCrack * 0.8} />
		<Crack a={[0.12, HU + 0.25, KZ + 0.006]} dir={[0.3, 1]} len={0.85} seed={21} k={domeCrack} />
		<Crack a={[-0.15, HU + 0.3, KZ + 0.006]} dir={[-0.35, 1]} len={0.7} seed={23} k={domeCrack * 0.9} />
	</group>
);

/** A piece of the balcony railing that breaks off and falls (world space, straight down). */
export const FallingRail: React.FC<{p: Parts; m: WM; t: number; t0: number; t1: number; from: V3}> = ({m, t, t0, t1, from}) => {
	if (t < t0) return null;
	const k = clamp01((t - t0) / (t1 - t0));
	const y = from[1] - 9.8 * 0.5 * ((t - t0) * 0.95) ** 2;
	if (y < 0.15 || k >= 1) return null;
	return (
		<group position={[from[0] + k * 0.8, y, from[2]]} rotation={[k * 2.2, 0.4, k * 3.1]}>
			<mesh material={m.danger} castShadow>
				<torusGeometry args={[0.95, 0.02, 6, 12, 0.9]} />
				<Outlines thickness={0.01} color={INK} />
			</mesh>
		</group>
	);
};

// ===========================================================================
// Footings
// ===========================================================================

/** Shallow pad + pedestal under the plinth (tower-tilt group), cut at z = 0. */
export const ShallowPad: React.FC<{p: Parts; flash: number}> = ({p, flash}) => (
	<group>
		<Block min={[MX - PAD.half, PAD.bottom, MZ - PAD.half]} max={[MX + PAD.half, PAD.top, 0]} mat={flash > 0.5 ? p.redSolid : p.conc} sectionMat={flash > 0.5 ? p.redSolid : p.sec} />
		<Block min={[MX - PAD.ped, PAD.top, MZ - PAD.ped]} max={[MX + PAD.ped, 0.0, 0]} mat={p.conc} sectionMat={p.sec} />
		{/* backfill strips beside the pedestal */}
		<Block min={[MX - PAD.half, PAD.top, MZ - PAD.half]} max={[MX - PAD.ped, -0.04, 0]} mat={p.backfill} sectionMat={p.backfill} edges={false} />
		<Block min={[MX + PAD.ped, PAD.top, MZ - PAD.half]} max={[MX + PAD.half, -0.04, 0]} mat={p.backfill} sectionMat={p.backfill} edges={false} />
	</group>
);

/** Soil hole that follows the tilting shallow pad. */
export const padHole = (tl: Tilt): Hole => {
	const M = tiltMatrix(tl);
	const planes = [
		new THREE.Plane(new THREE.Vector3(0, -1, 0), PAD.bottom),
		new THREE.Plane(new THREE.Vector3(-1, 0, 0), MX - PAD.half),
		new THREE.Plane(new THREE.Vector3(1, 0, 0), -(MX + PAD.half)),
		new THREE.Plane(new THREE.Vector3(0, 0, -1), MZ - PAD.half),
	].map((pl) => pl.applyMatrix4(M));
	const inv = M.clone().invert();
	return {
		planes,
		inside: (x, y) => {
			const v = new THREE.Vector3(x, y, 0).applyMatrix4(inv);
			return v.x > MX - PAD.half + 0.01 && v.x < MX + PAD.half - 0.01 && v.y > PAD.bottom;
		},
	};
};

/** Pit for the deep footing (open to the front), bottom >= 0 = no pit. */
export const footHole = (bottom: number) => pitHole(MX - FOOT.pit, MX + FOOT.pit, MZ - FOOT.pit, bottom);

/** Deep spread footing built step by step: lantai kerja, mat, stek, pour, backfill. */
export const DeepFooting: React.FC<{p: Parts; lk: number; mat: number; stek: number; pour: number; backfill: number; green?: number}> = ({p, lk, mat, stek, pour, backfill, green = 0}) => {
	const bars = useMemo(() => {
		const out: {a: V3; b: V3}[] = [];
		const s = 0.17;
		for (let x = MX - FOOT.half + 0.1; x <= MX + FOOT.half - 0.1 + 1e-6; x += s) out.push({a: [x, FOOT.bottom + 0.06, MZ - FOOT.half + 0.1], b: [x, FOOT.bottom + 0.06, -0.02]});
		for (let z = MZ - FOOT.half + 0.1; z <= -0.02; z += s) out.push({a: [MX - FOOT.half + 0.1, FOOT.bottom + 0.085, z], b: [MX + FOOT.half - 0.1, FOOT.bottom + 0.085, z]});
		return out;
	}, []);
	const stekBars = useMemo(() => {
		const out: V3[] = [];
		for (let i = 0; i < 16; i++) {
			const a = (i / 16) * Math.PI * 2;
			const x = 0.46 * Math.sin(a);
			const z = 0.46 * Math.cos(a);
			if (z > KZ - 0.01) continue;
			out.push([MX + x, 0, MZ + z]);
		}
		return out;
	}, []);
	const pourTop = lerp(FOOT.bottom, FOOT.top, clamp01(pour / 0.55));
	const pedTop = lerp(FOOT.top, 0, clamp01((pour - 0.55) / 0.45));
	const concMat = green > 0.5 ? p.greenSolid : p.conc;
	return (
		<group>
			{lk > 0.01 ? <Block min={[MX - FOOT.half - 0.05, FOOT.lk, MZ - FOOT.half - 0.05]} max={[MX + FOOT.half + 0.05, FOOT.lk + 0.06 * lk, 0]} mat={p.lk} sectionMat={p.sec} /> : null}
			{mat > 0.01
				? bars.map((b, i) => {
						const yOff = (1 - mat) * 1.6;
						return <Bar key={i} a={[b.a[0], b.a[1] + yOff, b.a[2]]} b={[b.b[0], b.b[1] + yOff, b.b[2]]} r={0.012} mat={p.rebar} outline={0.003} />;
					})
				: null}
			{stek > 0.01
				? stekBars.map((s, i) => <Bar key={i} a={[s[0], FOOT.bottom + 0.08, s[2]]} b={[s[0], FOOT.bottom + 0.08 + (1.45 + 1.2) * stek, s[2]]} r={0.013} mat={p.rebar} outline={0.003} />)
				: null}
			{pour > 0.01 ? <Block min={[MX - FOOT.half, FOOT.bottom, MZ - FOOT.half]} max={[MX + FOOT.half, pourTop, 0]} mat={concMat} sectionMat={green > 0.5 ? p.greenSolid : p.sec} /> : null}
			{pour > 0.56 ? <Block min={[MX - FOOT.ped, FOOT.top, MZ - FOOT.ped]} max={[MX + FOOT.ped, pedTop, 0]} mat={concMat} sectionMat={green > 0.5 ? p.greenSolid : p.sec} /> : null}
			{backfill > 0.01 ? (
				<>
					<Block min={[MX - FOOT.pit, FOOT.lk, MZ - FOOT.pit]} max={[MX - FOOT.half - 0.05, lerp(FOOT.lk, -0.04, backfill), 0]} mat={p.backfill} sectionMat={p.backfill} edges={false} />
					<Block min={[MX + FOOT.half + 0.05, FOOT.lk, MZ - FOOT.pit]} max={[MX + FOOT.pit, lerp(FOOT.lk, -0.04, backfill), 0]} mat={p.backfill} sectionMat={p.backfill} edges={false} />
					<Block min={[MX - FOOT.half - 0.05, FOOT.top, MZ - FOOT.pit]} max={[MX - FOOT.ped, lerp(FOOT.top, -0.04, backfill), 0]} mat={p.backfill} sectionMat={p.backfill} edges={false} />
					<Block min={[MX + FOOT.ped, FOOT.top, MZ - FOOT.pit]} max={[MX + FOOT.half + 0.05, lerp(FOOT.top, -0.04, backfill), 0]} mat={p.backfill} sectionMat={p.backfill} edges={false} />
					<Block min={[MX - FOOT.ped, FOOT.top, MZ - FOOT.pit]} max={[MX + FOOT.ped, lerp(FOOT.top, -0.04, backfill), MZ - FOOT.ped]} mat={p.backfill} edges={false} />
				</>
			) : null}
		</group>
	);
};

/** The footing as it stands once built (buried, sectioned). */
export const BuiltFooting: React.FC<{p: Parts}> = ({p}) => <DeepFooting p={p} lk={1} mat={1} stek={0} pour={1} backfill={1} />;

// ===========================================================================
// Construction: shaft cage, scaffold, formwork, concrete
// ===========================================================================

export const SHAFT = {r: 0.46, n: 16, y0: 0, y1: HS + 0.4, splice: 4.2, stagger: 1.0};

/** Vertical bars of the shaft with lap splices. lap = overlap length (m); stagger 0..1 lifts every other splice. */
/** cut: drop what lies in front of the section plane (once the shaft is concrete, nothing floats in front of the cut). */
export const ShaftCage: React.FC<{p: Parts; lap: number; stagger: number; lapTint: 'none' | 'red' | 'yellow' | 'green'; glow?: number; top?: number; cut?: boolean}> = ({p, lap, stagger, lapTint, glow = 1, top = SHAFT.y1, cut = false}) => {
	const hoops = useMemo(() => {
		const out: number[] = [];
		for (let y = 0.25; y < top; y += 0.3) out.push(y);
		return out;
	}, [top]);
	const tint = lapTint === 'red' ? p.redSolid : lapTint === 'yellow' ? p.yellow : lapTint === 'green' ? p.greenSolid : null;
	return (
		<group position={[MX, 0, MZ]}>
			{Array.from({length: SHAFT.n}, (_, i) => {
				const a = (i / SHAFT.n) * Math.PI * 2;
				const sx = Math.sin(a);
				const sz = Math.cos(a);
				const ys = SHAFT.splice + (i % 2 ? SHAFT.stagger * stagger : 0);
				const r1 = SHAFT.r;
				const r2 = SHAFT.r - 0.032; // upper bar sits just inside the lower one
				const lo: V3 = [r1 * sx, SHAFT.y0, r1 * sz];
				const loTop: V3 = [r1 * sx, ys + lap / 2, r1 * sz];
				const up0: V3 = [r2 * sx, ys - lap / 2, r2 * sz];
				const upTop: V3 = [r2 * sx, top, r2 * sz];
				if (cut && r2 * sz > KZ) return null;
				return (
					<group key={i}>
						<Bar a={lo} b={loTop} r={0.014} mat={p.rebar} outline={0.003} cast={false} />
						<Bar a={up0} b={upTop} r={0.014} mat={p.rebar} outline={0.003} cast={false} />
						{tint && glow > 0.01 ? (
							<Bar a={[((r1 + r2) / 2) * sx, ys - lap / 2 - 0.02, ((r1 + r2) / 2) * sz]} b={[((r1 + r2) / 2) * sx, ys + lap / 2 + 0.02, ((r1 + r2) / 2) * sz]} r={0.022 * glow} mat={tint} outline={0.004} cast={false} />
						) : null}
					</group>
				);
			})}
			{hoops.map((y) => {
				const R = SHAFT.r + 0.018;
				const f0 = Math.asin(Math.min(1, KZ / R));
				// torus arc in its XY plane → world XZ (local y → world z): keep sin φ < KZ/R when cut
				return (
					<mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, cut ? Math.PI - f0 : 0]} material={p.rebar}>
						<torusGeometry args={[R, 0.008, 5, 40, cut ? Math.PI + 2 * f0 : Math.PI * 2]} />
					</mesh>
				);
			})}
		</group>
	);
};

/** Translucent ghost of the shaft bending at the splice line and snapping (red). */
export const SnapGhost: React.FC<{p: Parts; bend: number; snap: number; k: number}> = ({p, bend, snap, k}) => {
	if (k <= 0.01) return null;
	const ys = SHAFT.splice;
	const a = 0.12 * bend + 1.05 * snap;
	const drop = 0.9 * snap * snap;
	p.red.opacity = 0.42 * k;
	return (
		<group position={[MX, 0, MZ]}>
			<mesh position={[0, ys / 2, 0]} material={p.red}>
				<cylinderGeometry args={[0.55, 0.56, ys, 28, 1, true]} />
			</mesh>
			<group position={[0, ys - drop, 0]} rotation={[0, 0, -a]}>
				<mesh position={[0, (HS - ys) / 2, 0]} material={p.red}>
					<cylinderGeometry args={[0.47, 0.55, HS - ys, 28, 1, true]} />
				</mesh>
			</group>
		</group>
	);
};

/** Glowing band at the splice line (red pulse). */
export const SpliceRing: React.FC<{p: Parts; y: number; k: number; t: number; color?: 'red' | 'green'}> = ({p, y, k, t, color = 'red'}) => {
	if (k <= 0.01) return null;
	const s = 1 + 0.06 * Math.sin(t * 9);
	return (
		<mesh position={[MX, y, MZ]} rotation={[Math.PI / 2, 0, 0]} scale={[s, s, 1]} material={color === 'red' ? p.redSolid : p.greenSolid}>
			<torusGeometry args={[SHAFT.r + 0.07, 0.02 * k, 6, 48]} />
		</mesh>
	);
};

/** Bamboo scaffold around the shaft (behind the cut and at the sides). */
export const Scaffold: React.FC<{p: Parts; top?: number}> = ({p, top = HS + 0.8}) => {
	const xs = [MX - 1.05, MX + 1.05];
	const zs = [MZ - 1.0, -0.08];
	const levels = useMemo(() => {
		const out: number[] = [];
		for (let y = 1.3; y < top; y += 1.6) out.push(y);
		return out;
	}, [top]);
	return (
		<group>
			{xs.flatMap((x) => zs.map((z) => <Bar key={`${x}${z}`} a={[x, 0, z]} b={[x, top, z]} r={0.035} mat={p.bamboo} outline={0.004} />))}
			{levels.map((y) => (
				<group key={y}>
					{xs.map((x) => <Bar key={`l${x}`} a={[x, y, zs[0] - 0.15]} b={[x, y, zs[1]]} r={0.028} mat={p.bambooDark} outline={0.003} cast={false} />)}
					<Bar a={[xs[0] - 0.15, y + 0.05, zs[0]]} b={[xs[1] + 0.15, y + 0.05, zs[0]]} r={0.028} mat={p.bambooDark} outline={0.003} cast={false} />
					<Block min={[xs[0] - 0.05, y + 0.08, zs[0] - 0.05]} max={[xs[1] + 0.05, y + 0.12, zs[0] + 0.35]} mat={p.plank} />
				</group>
			))}
			{/* diagonal braces at the back */}
			{levels.slice(0, -1).map((y, i) => (
				<Bar key={`d${y}`} a={[i % 2 ? xs[0] : xs[1], y, zs[0] - 0.04]} b={[i % 2 ? xs[1] : xs[0], levels[i + 1], zs[0] - 0.04]} r={0.022} mat={p.bambooDark} outline={0.003} cast={false} />
			))}
		</group>
	);
};

/** Formwork shell (outer + inner) for a lift, cut at z = 0, with steel clamp bands. */
export const Formwork: React.FC<{p: Parts; y0: number; y1: number; k?: number}> = ({p, y0, y1, k = 1}) => {
	if (k <= 0.01) return null;
	const yy1 = lerp(y0, y1, k);
	const ro = rAt((y0 + y1) / 2) + 0.03;
	const bands: number[] = [];
	for (let y = y0 + 0.25; y < yy1 - 0.1; y += 0.5) bands.push(y);
	return (
		<group position={[MX, 0, MZ]}>
			<CutTube r0={ro} r1={ro + 0.035} y0={y0} y1={yy1} mat={p.form} inner={p.formIn} sec={p.formSec} />
			<CutTube r0={0.36} r1={0.4} y0={y0} y1={yy1} mat={p.form} inner={p.formIn} sec={p.formSec} />
			{bands.map((y) => (
				<CutTube key={y} r0={ro + 0.035} r1={ro + 0.06} y0={y} y1={y + 0.05} mat={p.clamp} sec={p.clamp} edges={false} />
			))}
		</group>
	);
};

/** Concrete wall of the shaft between y0 and y1 (cut at z = 0). */
export const ShaftConcrete: React.FC<{p: Parts; y0: number; y1: number; fresh?: number; green?: boolean}> = ({p, y0, y1, fresh = 0, green = false}) => {
	if (y1 - y0 < 0.01) return null;
	const ro = rAt((y0 + y1) / 2);
	const mat = green ? p.greenSolid : fresh > 0.5 ? p.wet : p.conc;
	const sec = green ? p.greenSolid : fresh > 0.5 ? p.wetSec : p.sec;
	return (
		<group position={[MX, 0, MZ]}>
			<CutTube r0={SHAFT_IN} r1={ro} y0={y0} y1={y1} mat={mat} inner={mat} sec={sec} />
		</group>
	);
};

/** Honeycomb (keropos) + exposed bars + rust on the stripped shaft surface. */
/** Vertical rust-stain texture: dark at the top (where it leaks out), streaky, fading to nothing below. */
const streakTexture = (() => {
	let tex: THREE.CanvasTexture | null = null;
	return () => {
		if (tex) return tex;
		const W = 64;
		const H = 256;
		const c = document.createElement('canvas');
		c.width = W;
		c.height = H;
		const g = c.getContext('2d')!;
		const r = mulberry32(5);
		for (let x = 0; x < W; x++) {
			// each column is its own trickle: different length and strength, softer at the sides
			const side = Math.sin((Math.PI * (x + 0.5)) / W);
			const len = (0.45 + 0.55 * r()) * H * (0.55 + 0.45 * side);
			const str = (0.55 + 0.45 * r()) * Math.pow(side, 0.6);
			for (let y = 0; y < H; y++) {
				const f = y / len;
				if (f > 1) break;
				const a = str * Math.pow(1 - f, 1.4) * (0.85 + 0.15 * r());
				const tone = f < 0.25 ? [104, 40, 14] : [150, 64, 24];
				g.fillStyle = `rgba(${tone[0]},${tone[1]},${tone[2]},${a.toFixed(3)})`;
				g.fillRect(x, y, 1, 1);
			}
		}
		tex = new THREE.CanvasTexture(c);
		tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	};
})();

/** Horizontal halo texture for rust bleeding out of a cut bar into the section face. */
const haloTexture = (() => {
	let tex: THREE.CanvasTexture | null = null;
	return () => {
		if (tex) return tex;
		const W = 64;
		const H = 128;
		const c = document.createElement('canvas');
		c.width = W;
		c.height = H;
		const g = c.getContext('2d')!;
		const r = mulberry32(9);
		for (let y = 0; y < H; y++) {
			const wob = 0.7 + 0.3 * r();
			for (let x = 0; x < W; x++) {
				const d = Math.abs(x - W / 2) / (W / 2);
				const a = Math.max(0, 1 - d / wob) ** 1.3 * 0.8;
				g.fillStyle = `rgba(150,62,22,${a.toFixed(3)})`;
				g.fillRect(x, y, 1, 1);
			}
		}
		tex = new THREE.CanvasTexture(c);
		tex.colorSpace = THREE.SRGBColorSpace;
		return tex;
	};
})();

/** Jagged pocket outline (unit radius) for a honeycomb void. */
const pocketShape = (seed: number) => {
	const r = mulberry32(seed);
	const n = 11;
	const sh = new THREE.Shape();
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2;
		const rr = 0.62 + 0.38 * r();
		const pt: [number, number] = [Math.cos(a) * rr, Math.sin(a) * rr * 0.85];
		if (i === 0) sh.moveTo(...pt);
		else sh.lineTo(...pt);
	}
	sh.closePath();
	return new THREE.ShapeGeometry(sh);
};

/** Inner radius of the hollow shaft (ShaftConcrete). */
const SHAFT_IN = 0.4;
const STEEL = new THREE.Color('#7C7A76');
const RUST = new THREE.Color('#8E3E16');

/**
 * Honeycomb + rust on the tall single pour (M3): jagged voids with loose aggregate on the camera side,
 * steel showing inside the bigger ones that turns rust-brown, rust stains trickling down from them,
 * and in the section face the cut bars corrode with a brown halo and hairline cracks along them.
 * k: voids appear (formwork stripped) · rust: corrosion 0..1.
 */
export const Honeycomb: React.FC<{p: Parts; k: number; rust: number; y0: number; y1: number}> = ({p, k, rust, y0, y1}) => {
	const geos = useMemo(() => Array.from({length: 6}, (_, i) => pocketShape(31 + i * 7)), []);
	const mats = useMemo(
		() => ({
			bar: new THREE.MeshBasicMaterial({color: STEEL.clone()}),
			streak: new THREE.MeshBasicMaterial({map: streakTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}),
			halo: new THREE.MeshBasicMaterial({map: haloTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}),
			rim: new THREE.MeshBasicMaterial({color: '#9A9286'}),
			pebble: new THREE.MeshBasicMaterial({color: '#B3AA9C'}),
		}),
		[],
	);
	// voids in the section face: mostly hugging the two cut bars (x = ±BX), worst at the bottom (segregation)
	const BX = Math.sqrt(SHAFT.r * SHAFT.r - KZ * KZ);
	const voids = useMemo(() => {
		const r = mulberry32(77);
		return Array.from({length: 26}, (_, i) => {
			const y = y0 + 0.2 + Math.pow(r(), 1.7) * (y1 * 0.78 - y0 - 0.2);
			// the shaft is hollow (ladder inside): the cut wall runs from the inner chord to the outer chord
			const xo = Math.sqrt(Math.max(0, rAt(y) ** 2 - KZ * KZ)) - 0.01;
			const xi = Math.sqrt(Math.max(0, SHAFT_IN * SHAFT_IN - KZ * KZ)) + 0.01;
			const sd = r() > 0.5 ? 1 : -1;
			const s = Math.min((xo - xi) * 0.42, 0.04 + r() * 0.05 * (1.25 - (y - y0) / (y1 - y0)));
			const x = sd * Math.max(xi + s * 0.8, Math.min(xo - s * 0.8, BX + (r() - 0.5) * 0.12));
			const bar = Math.abs(Math.abs(x) - BX) < s * 0.9;
			const streaks = bar
				? Array.from({length: 1 + Math.floor(r() * 2)}, () => ({dx: (r() - 0.5) * s * 0.8, w: 0.045 + r() * 0.04, len: 0.3 + r() * 0.5, delay: r() * 0.45}))
				: [];
			const pebbles = Array.from({length: 3 + Math.floor(r() * 3)}, () => {
				const ang = r() * Math.PI * 2;
				return {x: Math.cos(ang) * (0.5 + r() * 0.4), y: Math.sin(ang) * (0.45 + r() * 0.35), r: 0.12 + r() * 0.14};
			});
			return {x, y, s, streaks, pebbles, geo: i % 6};
		});
	}, [y0, y1, BX]);
	// a few pockets on the outer skin (they read on the silhouette)
	const skin = useMemo(() => {
		const r = mulberry32(91);
		return Array.from({length: 22}, (_, i) => {
			const th = Math.PI * 0.3 + r() * Math.PI * 0.45;
			const y = y0 + 0.15 + Math.pow(r(), 1.6) * (y1 * 0.8 - y0 - 0.3);
			return {th, y, s: 0.03 + r() * 0.055, geo: i % 6, streak: r() > 0.35 ? {w: 0.04 + r() * 0.035, len: 0.2 + r() * 0.45, delay: r() * 0.45} : null};
		}).filter((q) => Math.cos(q.th) * rAt(q.y) < KZ - 0.03);
	}, [y0, y1]);
	const cracks = useMemo(() => {
		const r = mulberry32(123);
		return [-1, 1].map((sd) => {
			const pts: V3[] = [];
			for (let y = y0 + 0.25; y < y1 * 0.78; y += 0.06) pts.push([sd * (BX + 0.03 + (r() - 0.5) * 0.025), y, KZ + 0.007]);
			return pts;
		});
	}, [y0, y1, BX]);
	if (k <= 0.01) return null;
	const rk = (d: number) => clamp01((rust - d) / (1 - d)); // staggered start per stain
	mats.bar.color.copy(STEEL).lerp(RUST, clamp01(rust * 1.3));
	mats.halo.opacity = clamp01(rust * 1.3);
	const secY0 = y0 + 0.15;
	const secY1 = y1 * 0.8;
	const streak = (key: string, dx: number, top: number, w: number, len0: number, g: number, z: number) => {
		if (g <= 0.01) return null;
		const len = len0 * (0.15 + 0.85 * Math.pow(g, 0.7));
		return (
			<mesh key={key} material={mats.streak} position={[dx, top - len / 2, z]} scale={[w * (0.7 + 0.3 * g), len, 1]}>
				<planeGeometry args={[1, 1]} />
			</mesh>
		);
	};
	return (
		<group position={[MX, 0, MZ]}>
			{/* section face: halo of rust bleeding from each cut bar */}
			{rust > 0.01
				? [-1, 1].map((sd) => (
						<mesh key={`h${sd}`} position={[sd * BX, (secY0 + secY1) / 2, KZ + 0.004]} material={mats.halo} scale={[0.05 + 0.12 * rust, secY1 - secY0, 1]}>
							<planeGeometry args={[1, 1]} />
						</mesh>
					))
				: null}
			{voids.map((v, i) => {
				const sc = v.s * k;
				return (
					<group key={`v${i}`} position={[v.x, v.y, KZ + 0.005]}>
						<mesh geometry={geos[v.geo]} material={mats.rim} scale={[sc * 1.2, sc * 1.2, 1]} />
						<mesh geometry={geos[v.geo]} material={i % 3 ? p.hole : p.hole2} position={[0, 0, 0.0005]} scale={[sc, sc, 1]} />
						{v.pebbles.map((q, j) => (
							<mesh key={j} material={mats.pebble} position={[q.x * sc, q.y * sc, 0.001]} scale={[q.r * sc, q.r * sc * 0.8, 1]}>
								<circleGeometry args={[1, 7]} />
							</mesh>
						))}
						{v.streaks.map((st, j) => streak(`s${j}`, st.dx, -sc * 0.5, st.w, st.len, rk(st.delay), 0.0002))}
					</group>
				);
			})}
			{/* the cut bars themselves, steel → rust (drawn over the voids they run through) */}
			{[-1, 1].map((sd) => (
				<mesh key={`b${sd}`} position={[sd * BX, (secY0 + secY1) / 2, KZ + 0.0062]} material={mats.bar}>
					<planeGeometry args={[0.03 + 0.016 * rust, secY1 - secY0]} />
				</mesh>
			))}
			{rust > 0.3
				? cracks.map((c, i) => <Line key={`c${i}`} points={c.slice(0, Math.max(2, Math.ceil(c.length * clamp01(rust * 1.5 - 0.3))))} color={INK} lineWidth={2.2} transparent opacity={0.9} />)
				: null}
			{/* outer skin pockets + their stains */}
			{skin.map((q, i) => {
				const r = rAt(q.y) + 0.004;
				const sc = q.s * k;
				return (
					<group key={`k${i}`} position={[r * Math.sin(q.th), q.y, r * Math.cos(q.th)]} rotation={[0, q.th, 0]}>
						<mesh geometry={geos[q.geo]} material={mats.rim} scale={[sc * 1.18, sc * 1.18, 1]} />
						<mesh geometry={geos[q.geo]} material={i % 3 ? p.hole : p.hole2} position={[0, 0, 0.002]} scale={[sc, sc, 1]} />
						{q.streak ? streak('s', 0, -sc * 0.5, q.streak.w, q.streak.len, rk(q.streak.delay), 0.001) : null}
					</group>
				);
			})}
		</group>
	);
};

/** Bucket tipping concrete down a tall form (from the top), with a falling stream. */
export const BucketPour: React.FC<{p: Parts; k: number; topY: number; level: number}> = ({p, k, topY, level}) => {
	if (k <= 0.01 || k >= 0.999) return null;
	const tip = Math.min(1, k * 4);
	const bx = MX + 0.05;
	return (
		<group>
			<group position={[bx + 0.25, topY + 0.55, MZ - 0.15]} rotation={[0, 0, 1.6 * tip]}>
				<mesh material={p.bucket} castShadow>
					<cylinderGeometry args={[0.2, 0.15, 0.32, 16, 1, true]} />
					<Outlines thickness={0.006} color={INK} />
				</mesh>
			</group>
			<Bar a={[bx, topY + 0.4, MZ - 0.15]} b={[bx, level + 0.05, MZ - 0.15]} r={0.05 * tip} mat={p.wet} outline={0.003} cast={false} />
		</group>
	);
};

/** Poker vibrator: hose from above into the fresh lift + bubbles rising on the section face. */
export const Vibrator: React.FC<{p: Parts; t: number; k: number; y0: number; y1: number}> = ({p, t, k, y0, y1}) => {
	const bub = useMemo(() => {
		const r = mulberry32(5);
		return Array.from({length: 22}, () => ({x: (r() > 0.5 ? 1 : -1) * (0.3 + r() * 0.12), ph: r(), s: 0.012 + r() * 0.012}));
	}, []);
	if (k <= 0.01) return null;
	const dip = lerp(y1 + 0.9, y0 + 0.4, Math.min(1, k * 3));
	const shake = 0.012 * Math.sin(t * 90);
	p.bubble.opacity = Math.min(1, k * 4) * (1 - Math.max(0, (k - 0.85) / 0.15));
	return (
		<group>
			<Line points={[[MX - 0.42 + shake, dip + 0.3, MZ - 0.05], [MX - 0.42, y1 + 1.2, MZ - 0.05], [MX - 0.2, y1 + 1.9, MZ - 0.3]]} color="#1F2022" lineWidth={4} />
			<mesh position={[MX - 0.42 + shake, dip, MZ - 0.05]} material={p.clamp}>
				<cylinderGeometry args={[0.028, 0.028, 0.6, 10]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
			{bub.map((b, i) => {
				const ph = (t * 0.9 + b.ph) % 1;
				const y = y0 + 0.05 + ph * (y1 - y0 - 0.08);
				return (
					<mesh key={i} position={[MX + b.x, y, 0.004]} material={p.bubble} scale={[b.s * (1 + ph), b.s * (1 + ph), 1]}>
						<circleGeometry args={[1, 10]} />
					</mesh>
				);
			})}
		</group>
	);
};

// ===========================================================================
// Top: featured TOA horn (tower-local, on the +x side, at the lantern column at angle 90°)
// ===========================================================================

const HORN_Y = HU - 0.28;
export const HORN_AT: V3 = W([0.62, HORN_Y, 0]);

let hornGeo: THREE.LatheGeometry | null = null;
const getHornGeo = () => {
	if (hornGeo) return hornGeo;
	const pts: THREE.Vector2[] = [];
	for (let i = 0; i <= 16; i++) {
		const s = i / 16;
		pts.push(new THREE.Vector2(0.05 + 0.15 * Math.pow(s, 2.3), s * 0.42));
	}
	pts.push(new THREE.Vector2(0.215, 0.425));
	hornGeo = new THREE.LatheGeometry(pts, 28);
	return hornGeo;
};

/** TOA horn pointing +x, origin at the driver's back. */
export const Horn: React.FC<{p: Parts; mat?: THREE.Material}> = ({p, mat}) => (
	<group rotation={[0, 0, -Math.PI / 2]}>
		<mesh position={[0, 0.09, 0]} material={mat ?? p.driver} castShadow>
			<cylinderGeometry args={[0.075, 0.085, 0.18, 20]} />
			<Outlines thickness={0.004} color={INK} />
		</mesh>
		<group position={[0, 0.18, 0]}>
			<mesh geometry={getHornGeo()} material={mat ?? p.horn} castShadow>
				<Outlines thickness={0.005} color={INK} />
			</mesh>
			{mat ? null : <mesh geometry={getHornGeo()} material={p.hornIn} />}
		</group>
	</group>
);

/** Masalah #4: horn hung on wire loops from the lantern column; wobbles, wire snaps, a red ghost falls. */
export const WiredHorn: React.FC<{p: Parts; t: number; wobble: number; snapT: number; fall: number}> = ({p, t, wobble, snapT, fall}) => {
	const col: V3 = W([0.4, HORN_Y, 0]);
	const snapped = t >= snapT;
	const wob = wobble * (0.16 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 13.1));
	const hang = snapped ? 0.35 : 0;
	return (
		<group>
			<group position={[col[0] + 0.12, col[1] - hang * 0.3, col[2]]} rotation={[wob, 0, -wob * 0.6 - hang]}>
				<Horn p={p} />
			</group>
			{/* wire loops: two before the snap, one left dangling after */}
			<Line points={[[col[0] - 0.05, col[1] + 0.12, col[2] + 0.06], [col[0] + 0.2, col[1] + 0.09, col[2] + 0.07], [col[0] + 0.24, col[1] - 0.06, col[2] + 0.06], [col[0] - 0.05, col[1] - 0.08, col[2] + 0.06]]} color="#8E8A84" lineWidth={3} />
			{snapped ? (
				<Line points={[[col[0] - 0.05, col[1] + 0.02, col[2] + 0.06], [col[0] + 0.08, col[1] - 0.2, col[2] + 0.06], [col[0] + 0.05, col[1] - 0.32, col[2] + 0.07]]} color="#8E8A84" lineWidth={3} />
			) : (
				<Line points={[[col[0] - 0.05, col[1] + 0.02, col[2] + 0.06], [col[0] + 0.22, col[1] + 0.0, col[2] + 0.07], [col[0] + 0.22, col[1] + 0.04, col[2] + 0.06]]} color="#8E8A84" lineWidth={3} />
			)}
			{fall > 0.01 && fall < 1 ? (
				<group position={[col[0] + 0.2 + fall * 0.7, col[1] - 5.5 * fall ** 2, col[2] + fall * 0.4]} rotation={[fall * 2.5, 0, -fall * 3.2]}>
					<Horn p={p} mat={p.red} />
				</group>
			) : null}
		</group>
	);
};

/** Speaker cable from the horn back to the column with a bare, taped joint (sparks there on "korslet"). */
export const BareCable: React.FC<{p: Parts}> = ({p}) => {
	const c = W([0.4, HORN_Y, 0]);
	const joint: V3 = [c[0] - 0.02, c[1] - 0.3, c[2] + 0.1];
	return (
		<group>
			<Line points={[[c[0] + 0.1, c[1], c[2] + 0.02], [c[0] + 0.02, c[1] - 0.12, c[2] + 0.1], joint]} color="#1F2022" lineWidth={4} />
			<Line points={[joint, [joint[0] - 0.04, joint[1] - 0.06, joint[2]], [c[0] - 0.12, HS + 0.18, c[2]]]} color="#1F2022" lineWidth={4} />
			<mesh position={joint} material={p.copper}>
				<sphereGeometry args={[0.022, 10, 8]} />
				<Outlines thickness={0.003} color={INK} />
			</mesh>
		</group>
	);
};
export const JOINT_AT: V3 = (() => {
	const c = W([0.4, HORN_Y, 0]);
	return [c[0] - 0.02, c[1] - 0.3, c[2] + 0.1];
})();

/** Solusi #4: galvanised L-bracket bolted through the column, horn clamped, conduit + closed box. */
export const BracketHorn: React.FC<{p: Parts; bracket: number; bolts: number; conduit: number; box: number; lid: number; green: number}> = ({
	p,
	bracket,
	bolts,
	conduit,
	box,
	lid,
	green,
}) => {
	const c = W([0.4, HORN_Y, 0]);
	const gm = green > 0.5 ? p.greenSolid : p.galv;
	const by = (1 - bracket) * 0.6;
	const conduitPts: V3[] = [
		[c[0] + 0.1, c[1] + 0.07, c[2] - 0.08],
		[c[0] + 0.02, c[1] + 0.07, c[2] - 0.08],
		[c[0] + 0.02, c[1] - 0.25, c[2] - 0.08],
		[c[0] + 0.02, HS + 0.55, c[2] - 0.08],
	];
	const L = conduitPts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - conduitPts[i][0], q[1] - conduitPts[i][1], q[2] - conduitPts[i][2]), 0);
	const shown = (() => {
		let left = conduit * L;
		const out: {a: V3; b: V3}[] = [];
		for (let i = 1; i < conduitPts.length && left > 0; i++) {
			const a = conduitPts[i - 1];
			const b = conduitPts[i];
			const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
			const f = Math.min(1, left / d);
			out.push({a, b: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]});
			left -= d;
		}
		return out;
	})();
	return (
		<group>
			{bracket > 0.01 ? (
				<group position={[0, by, 0]}>
					{/* plate on the column + arm */}
					<Block min={[c[0] + 0.05, c[1] - 0.16, c[2] - 0.09]} max={[c[0] + 0.065, c[1] + 0.16, c[2] + 0.09]} mat={gm} />
					<Block min={[c[0] + 0.065, c[1] - 0.12, c[2] - 0.02]} max={[c[0] + 0.24, c[1] - 0.1, c[2] + 0.02]} mat={gm} />
					<Block min={[c[0] + 0.065, c[1] - 0.12, c[2] - 0.02]} max={[c[0] + 0.08, c[1] + 0.02, c[2] + 0.02]} mat={gm} />
					<group position={[c[0] + 0.14, c[1], c[2]]}>
						<Horn p={p} />
					</group>
					{/* through-bolts: slide in, nuts on the far side */}
					{[c[1] - 0.1, c[1] + 0.1].map((y) => (
						<group key={y}>
							<Bar a={[c[0] + 0.08 - (1 - bolts) * 0.35, y, c[2]]} b={[c[0] - 0.08 - (1 - bolts) * 0.35, y, c[2]]} r={0.011} mat={p.clamp} outline={0.003} />
							{bolts > 0.95 ? (
								<mesh position={[c[0] - 0.075, y, c[2]]} rotation={[0, 0, Math.PI / 2]} material={gm}>
									<cylinderGeometry args={[0.022, 0.022, 0.018, 6]} />
									<Outlines thickness={0.003} color={INK} />
								</mesh>
							) : null}
						</group>
					))}
				</group>
			) : null}
			{shown.map((s, i) => (
				<Bar key={i} a={s.a} b={s.b} r={0.022} mat={green > 0.5 ? p.greenSolid : p.pvc} outline={0.004} cast={false} />
			))}
			{box > 0.01 ? (
				<group position={[c[0] + 0.02, c[1] - 0.45, c[2] - 0.08]} scale={[box, box, box]}>
					<mesh material={green > 0.5 ? p.greenSolid : p.box} castShadow>
						<boxGeometry args={[0.12, 0.16, 0.08]} />
						<Edges threshold={15} color={INK} lineWidth={1.4} />
					</mesh>
					<group position={[0.06, 0, 0.04]} rotation={[0, -1.6 * (1 - lid), 0]}>
						<mesh position={[-0.06, 0, 0.006]} material={green > 0.5 ? p.greenSolid : p.box}>
							<boxGeometry args={[0.12, 0.16, 0.012]} />
							<Edges threshold={15} color={INK} lineWidth={1.2} />
						</mesh>
					</group>
				</group>
			) : null}
		</group>
	);
};

// ===========================================================================
// Lightning
// ===========================================================================

/** Zig-zag bolt from the sky to `to` (world), bright for ~0.3 s with a flicker. */
export const Bolt: React.FC<{t: number; t0: number; to: V3; seed: number; color?: string}> = ({t, t0, to, seed, color = '#FFF6B0'}) => {
	const pts = useMemo(() => {
		const r = mulberry32(seed);
		const out: V3[] = [];
		const top: V3 = [to[0] - 3 + r() * 2, to[1] + 26, to[2] - 4];
		const n = 14;
		for (let i = 0; i <= n; i++) {
			const f = i / n;
			const j = i === 0 || i === n ? 0 : (r() - 0.5) * 1.6 * (1 - f * 0.6);
			out.push([top[0] + (to[0] - top[0]) * f + j, top[1] + (to[1] - top[1]) * f, top[2] + (to[2] - top[2]) * f + j * 0.3]);
		}
		return out;
	}, [to, seed]);
	const dt = t - t0;
	if (dt < 0 || dt > 0.38) return null;
	const on = dt < 0.08 || (dt > 0.14 && dt < 0.24) || dt > 0.3;
	if (!on) return null;
	return (
		<>
			<Line points={pts} color="#FFFFFF" lineWidth={14} transparent opacity={0.5} depthTest={false} renderOrder={14} />
			<Line points={pts} color={color} lineWidth={6} depthTest={false} renderOrder={15} />
		</>
	);
};

/** Speaker-cable path inside the tower: crescent → horn → cable down → amp rack (world). */
export const SPEAKER_PATH: V3[] = ([
	[0, CRESCENT_Y, 0],
	[0, HU + 0.15, 0],
	[0.42, HU - 0.28, -0.42],
	[0.25, HU - 0.2, -0.12],
	[0.25, 1.35, -0.12],
	[0.25, 1.35, -0.3],
	[0.05, 1.2, -0.32],
] as V3[]).map((q) => W(q));
export const AMP_AT: V3 = W([-0.08, 0.9, -0.2]);

/** Down conductor (outside, +x side, slightly in front of the axis) to the ground rod. */
const ZC = 0.22;
const onR = (r: number, y: number): V3 => [Math.sqrt(Math.max(0, r * r - ZC * ZC)) + 0.02, y, ZC];
export const ROD_TOP = HU + 2.95;
export const GROUND_ROD: {x: number; y0: number; y1: number} = {x: MX + 1.75, y0: 0, y1: -2.3};
export const DOWN_PATH: V3[] = [
	...[
		[0, ROD_TOP - 0.1, 0] as V3,
		[0, HU + 1.62, 0] as V3,
		[0.1, HU + 1.15, 0.05] as V3,
		onR(0.42, HU + 0.85),
		onR(0.56, HU + 0.45),
		onR(0.62, HU + 0.12),
		onR(0.62, HS + 0.17),
		onR(1.04, HS + 0.16),
		onR(1.04, HS - 0.04),
		onR(0.51, HS - 0.52),
		onR(rAt(HS - 0.6) + 0.015, HS - 0.6),
		onR(rAt(2.4) + 0.015, 2.4),
		onR(0.67, 2.2),
		onR(0.67, 0.3),
		onR(0.82, 0.3),
		onR(0.82, 0.02),
	].map(W),
	[GROUND_ROD.x, 0.02, 0.012],
	[GROUND_ROD.x, GROUND_ROD.y1 + 0.1, 0.012],
];

/** Lightning rod mast above the crescent (rises with k). */
export const Rod: React.FC<{p: Parts; k: number; green?: boolean}> = ({p, k, green = false}) => {
	if (k <= 0.01) return null;
	const y0 = HU + 1.6;
	const top = lerp(y0 + 0.05, ROD_TOP, k);
	const mat = green ? p.greenSolid : p.galv;
	return (
		<group>
			<Bar a={W([0, y0, 0])} b={W([0, top, 0])} r={0.018} mat={mat} outline={0.004} />
			<mesh position={W([0, top + 0.12, 0])} material={mat}>
				<coneGeometry args={[0.035, 0.25, 10]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
		</group>
	);
};

/** Down conductor drawn along DOWN_PATH up to fraction k, and the copper ground rod. */
export const DownConductor: React.FC<{p: Parts; k: number; ground: number; green?: boolean}> = ({p, k, ground, green = false}) => {
	const seg = useMemo(() => DOWN_PATH.slice(0, -2), []);
	if (k <= 0.01) return null;
	const L = seg.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - seg[i][0], q[1] - seg[i][1], q[2] - seg[i][2]), 0);
	let left = k * L;
	const out: V3[] = [seg[0]];
	for (let i = 1; i < seg.length && left > 0; i++) {
		const a = seg[i - 1];
		const b = seg[i];
		const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
		const f = Math.min(1, left / d);
		out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
		left -= d;
	}
	const col = green ? '#2BB673' : '#B87333';
	return (
		<group>
			<Line points={out} color={INK} lineWidth={9} />
			<Line points={out} color={col} lineWidth={5.5} />
			{k >= 0.999 ? (
				<>
					<Line points={[seg[seg.length - 1], [GROUND_ROD.x, 0.02, 0.012]]} color={INK} lineWidth={7} />
					<Line points={[seg[seg.length - 1], [GROUND_ROD.x, 0.02, 0.012]]} color={col} lineWidth={4} />
				</>
			) : null}
			{ground > 0.01 ? (
				<Bar a={[GROUND_ROD.x, 0.15 + (1 - ground) * 1.5, 0.012]} b={[GROUND_ROD.x, lerp(0.1, GROUND_ROD.y1, ground) + (1 - ground) * 1.5, 0.012]} r={0.022} mat={green ? p.greenSolid : p.copperDown} outline={0.004} />
			) : null}
		</group>
	);
};

/** Thick smoke puffs rising from the amp rack (through the cut base room). */
export const Smoke: React.FC<{p: Parts; t: number; t0: number; t1: number; at: V3}> = ({p, t, t0, t1, at}) => {
	const geo = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
	if (t < t0 || t > t1) return null;
	const fade = Math.min(1, (t - t0) / 0.3) * Math.min(1, (t1 - t) / 0.4);
	p.smoke.opacity = 0.7 * fade;
	return (
		<group>
			{Array.from({length: 9}, (_, i) => {
				const ph = ((t - t0) * 0.55 + i / 9) % 1;
				const s = 0.08 + ph * 0.32;
				return <mesh key={i} geometry={geo} material={p.smoke} position={[at[0] + Math.sin(i * 2.1) * 0.12 + ph * 0.3, at[1] + 0.2 + ph * 2.2, at[2] + 0.2]} scale={[s, s, s]} renderOrder={5} />;
			})}
		</group>
	);
};
