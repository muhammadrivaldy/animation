/**
 * Everything this story adds to the kit house, all cut by the z = 0 section:
 *   · the dug well (concrete rings, water that turns brown), pompa, keran and the glass (hook);
 *   · the septic tank: brick with an open bottom (M1/M2) or sealed concrete with a floor, a baffle, an outlet
 *     to the bidang resapan (S2 on); contents = sludge, liquid, gas; the lubang kontrol lid;
 *   · the seep (stain blobs drawn on the section face) toward the well (hook/M1) and down to the groundwater (M2);
 *   · the groundwater band; the bathroom with its kloset (bau, mampet, meluap); the pipes;
 *   · the vent pipe (S3) and the sedot hose (S4).
 * All motion comes from story time t through stateAt(t).
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Line, Outlines} from '@react-three/drei';
import {INK} from './kit/lib/ToonMaterial';
import {type V3} from './kit/lib/geometry';
import {mulberry32} from './kit/lib/textures';
import {BentBar, Block} from './kit/lib/primitives';
import {type WM, paint, wallPaint} from './kit/mats';
import {
	BATH,
	BED,
	DROP_X,
	FL,
	GLASS,
	GW_BOT,
	GW_TOP,
	KERAN,
	KLOSET,
	PIPE_R,
	PIPE_Y,
	PUMP,
	TANK_FRONT,
	TANK_SIDE,
	type TankBox,
	VENT,
	WELL,
	WT,
	X0,
	EAVE_X,
} from './spots';
import {EV, SEC, after, clamp01, inSec, pop, ramp, secAt, win} from './story';
import {type Pit} from './Tanah';

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

export type St = ReturnType<typeof stateAt>;

export const stateAt = (t: number) => {
	const s = secAt(t);
	const early = s === 'hook' || s === 'm1';
	// --- where the tank is: front yard until S1 moves it, then the left yard
	const moveK = s === 's1' ? ramp(t, EV.move1[0], EV.move1[1]) : early ? 0 : 1;
	const front = 1 - clamp01(moveK * 2);
	const side = clamp01(moveK * 2 - 1);
	// --- the tank's build: brick (open bottom) until S2, then sealed concrete with a floor and an outlet
	const kedap = s === 's2' ? ramp(t, EV.kedap2[0], EV.kedap2[1]) : after(t, 's3') || s === 'm3' ? 1 : 0;
	const floor = s === 's2' ? ramp(t, EV.floor2b[0], EV.floor2b[1]) : after(t, 'm3') ? 1 : 0;
	const outlet = s === 's2' ? ramp(t, EV.out2[0], EV.out2[1]) : after(t, 'm3') ? 1 : 0;
	// --- seep: toward the well (hook, M1), down into the groundwater (M2); rewinds pull it back
	const seepWell = s === 'hook' ? ramp(t, EV.seep0[0], EV.seep0[1]) : s === 'm1' ? ramp(t, EV.seep1[0], EV.seep1[1]) : s === 's1' ? 1 - ramp(t, EV.rewind1[0], EV.rewind1[1]) : 0;
	const wellDirty = s === 'hook' ? ramp(t, EV.dirty0[0], EV.dirty0[1]) : s === 'm1' ? ramp(t, EV.dirty1[0], EV.dirty1[1]) : s === 's1' ? 1 - ramp(t, EV.rewind1[0], EV.rewind1[1]) : 0;
	const seepDown = s === 'm2' ? ramp(t, EV.seep2[0], EV.seep2[1]) : s === 's2' ? 1 - ramp(t, EV.rewind2[0], EV.rewind2[1]) : 0;
	const floorFlash = s === 'm2' ? win(t, EV.floor2, EV.floor2 + 0.15, EV.floor2 + 1.2, EV.floor2 + 1.6) : 0;
	// --- gas (M3) and the vent (S3)
	const gas = s === 'm3' ? ramp(t, EV.gas3[0], EV.gas3[1]) : s === 's3' ? 1 - ramp(t, EV.out3[0], EV.out3[1]) : 0;
	const smell = s === 'm3' ? ramp(t, EV.smell3[0], EV.smell3[0] + 0.5) : 0;
	const boom = s === 'm3' ? win(t, EV.boom3, EV.boom3 + 0.08, EV.boom3 + 0.6, EV.boom3 + 1.0) : 0;
	const vent = s === 's3' ? ramp(t, EV.vent3[0], EV.vent3[1], (x) => x) : after(t, 'm4') ? 1 : 0;
	const ventCap = s === 's3' ? pop(t, EV.cap3) : after(t, 'm4') ? 1 : 0;
	const ventPuff = s === 's3' ? ramp(t, EV.out3[0], EV.out3[0] + 0.4) : 0;
	// --- sludge (M4 builds up, S4 sucked out)
	const sludge = s === 'm4' ? 0.18 + 0.72 * ramp(t, EV.years4[0], EV.years4[1]) : s === 's4' ? 0.9 - 0.72 * ramp(t, EV.suck4[0], EV.suck4[1]) : 0.18;
	const clog = s === 'm4' ? ramp(t, EV.clog4, EV.clog4 + 0.6) : 0;
	const hose = s === 's4' ? ramp(t, EV.hose4[0], EV.hose4[1]) * (1 - ramp(t, SEC.s4[1] - 0.6, SEC.s4[1])) : 0;
	const flood = 0;
	const liquid = 0.62;
	// --- the glass (hook)
	const glass = s === 'hook' ? ramp(t, EV.fill0[0], EV.fill0[1], (x) => x) : 0;
	const tap = s === 'hook' ? win(t, EV.fill0[0], EV.fill0[0] + 0.1, EV.fill0[1] - 0.1, EV.fill0[1]) : 0;
	// --- green "ok" glow on the fixed part
	const okAt: Partial<Record<typeof s, number>> = {s1: EV.ok1, s2: EV.ok2, s3: EV.ok3, s4: EV.ok4};
	const ok = okAt[s] !== undefined ? win(t, okAt[s]! - 0.1, okAt[s]! + 0.15, okAt[s]! + 1.0, okAt[s]! + 1.5) : 0;
	return {s, front, side, kedap, floor, outlet, seepWell, wellDirty, seepDown, floorFlash, gas, smell, boom, vent, ventCap, ventPuff, sludge, clog, hose, flood, liquid, glass, tap, ok, moveK, early};
};

/** Pits open in the soil at time t, one per Tanah segment (bounds below). */
export const SEG_BOUNDS = [-5.475, -0.5, 5.25];
export const pitsAt = (t: number): (Pit | null)[] => {
	const st = stateAt(t);
	const bed = st.outlet > 0.001 || after(t, 'm3') ? BED : null;
	const sideTank = st.side > 0.001 ? {x0: TANK_SIDE.x0, x1: TANK_SIDE.x1, zBack: TANK_SIDE.zBack, bottom: TANK_SIDE.bottom} : null;
	const frontPit = st.front > 0.001 ? {x0: TANK_FRONT.x0, x1: TANK_FRONT.x1, zBack: TANK_FRONT.zBack, bottom: TANK_FRONT.bottom} : null;
	const well = {x0: WELL.x - WELL.r, x1: WELL.x + WELL.r, zBack: -WELL.r, bottom: WELL.bottom};
	return [bed, sideTank, frontPit, well];
};
/** Every pit that ever opens (keeps the decorative rocks out). */
export const KEEP_OUT: Pit[] = [
	BED,
	{x0: TANK_SIDE.x0, x1: TANK_SIDE.x1, zBack: TANK_SIDE.zBack, bottom: TANK_SIDE.bottom},
	{x0: TANK_FRONT.x0, x1: TANK_FRONT.x1, zBack: TANK_FRONT.zBack, bottom: TANK_FRONT.bottom},
	{x0: WELL.x - WELL.r, x1: WELL.x + WELL.r, zBack: -WELL.r, bottom: WELL.bottom},
	{x0: TANK_FRONT.x1, x1: WELL.x - WELL.r, zBack: -1, bottom: GW_TOP - 0.6}, // seep path to the well
	{x0: TANK_SIDE.x0, x1: TANK_SIDE.x1, zBack: -1, bottom: GW_TOP - 0.8}, // seep path down
];

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

const useLocalMats = () =>
	useMemo(() => {
		const tr = (color: string, opacity: number) => new THREE.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false});
		return {
			brick: paint('#B8654A'),
			pvc: paint('#E9E6DE'),
			pvcGrey: paint('#8D949B'),
			pvcOrange: paint('#E98A3B'),
			water: paint('#6FB3DA'),
			waterSec: paint('#5AA2CC'),
			liquid: paint('#8A7B45'),
			sludge: paint('#5A4127'),
			scum: paint('#9C8A52'),
			gas: tr('#C9D45A', 0.45),
			stain: tr('#5E3E22', 0.45),
			stainEdge: '#5A3D22',
			clean: tr('#7EC3E6', 0.45),
			gw: tr('#5DA9D6', 0.28),
			gwDirty: tr('#6B4A2B', 0.4),
			tileBlue: paint('#BFE0EA'),
			tileWall: paint('#DDEFF4'),
			ceramic: paint('#FAFAF7'),
			hose: paint('#2F3A2F'),
			flood: tr('#7C6A3A', 0.85),
			red: paint('#E5383B'),
			green: paint('#2BB673'),
			yellow: paint('#F2C14E'),
			glass: new THREE.MeshBasicMaterial({color: '#DDF2FA', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide}),
			glassWater: tr('#9ED6F2', 0.8),
			gravel: paint('#BDB4A6'),
			partition: wallPaint('#F2EEE6'),
		};
	}, []);
type LM = ReturnType<typeof useLocalMats>;

const lerpColor = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k)).getHexString();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** First fraction k (by length) of a polyline. */
export const polyCut = (pts: V3[], k: number): V3[] => {
	const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]));
	const total = seg.reduce((a, b) => a + b, 0);
	let left = clamp01(k) * total;
	const out: V3[] = [pts[0]];
	for (let i = 0; i < seg.length; i++) {
		if (left >= seg[i]) {
			out.push(pts[i + 1]);
			left -= seg[i];
		} else {
			const f = left / seg[i];
			const a = pts[i];
			const b = pts[i + 1];
			if (f > 0.001) out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
			break;
		}
	}
	return out;
};

const Pipe: React.FC<{pts: V3[]; k?: number; r?: number; mat: THREE.Material}> = ({pts, k = 1, r = PIPE_R, mat}) => {
	const p = polyCut(pts, k);
	if (k <= 0.001 || p.length < 2) return null;
	return <BentBar pts={p} r={r} mat={mat} bend={0.06} />;
};

/** Half cylinder (back half, z ≤ 0) around (x, ·, 0). */
const HalfCyl: React.FC<{x: number; r: number; y0: number; y1: number; mat: THREE.Material; open?: boolean; side?: THREE.Side; z?: number}> = ({x, r, y0, y1, mat, open = true, side = THREE.DoubleSide, z = 0}) => {
	const m = useMemo(() => {
		const c = mat.clone();
		c.side = side;
		return c;
	}, [mat, side]);
	if (y1 - y0 < 0.002) return null;
	return (
		<mesh position={[x, (y0 + y1) / 2, z]} material={m} receiveShadow>
			<cylinderGeometry args={[r, r, y1 - y0, 40, 1, open, Math.PI / 2, Math.PI]} />
		</mesh>
	);
};

/** Flat blob (stain / clean water) drawn on the section face. */
const Blob: React.FC<{x: number; y: number; rx: number; ry: number; mat: THREE.Material; seed: number; z?: number}> = ({x, y, rx, ry, mat, seed, z = 0.007}) => {
	const geo = useMemo(() => {
		const rnd = mulberry32(seed);
		const n = 14;
		const pts: THREE.Vector2[] = [];
		const ph = rnd() * 6;
		for (let i = 0; i < n; i++) {
			const a = (i / n) * Math.PI * 2;
			const wob = 0.82 + 0.18 * Math.sin(a * 3 + ph) + rnd() * 0.08;
			pts.push(new THREE.Vector2(Math.cos(a) * wob, Math.sin(a) * wob));
		}
		return new THREE.ShapeGeometry(new THREE.Shape(pts));
	}, [seed]);
	if (rx < 0.005 || ry < 0.005) return null;
	return <mesh geometry={geo} material={mat} position={[x, y, z]} scale={[rx, ry, 1]} renderOrder={3} />;
};

// ---------------------------------------------------------------------------
// Groundwater band + seep
// ---------------------------------------------------------------------------

const Groundwater: React.FC<{lm: LM}> = ({lm}) => {
	const line = useMemo(() => {
		const out: V3[][] = [];
		const seg = (a: number, b: number) => {
			const pts: V3[] = [];
			for (let x = a; x <= b + 1e-6; x += 0.1) pts.push([x, GW_TOP + 0.04 * Math.sin(x * 2.3), 0.006]);
			out.push(pts);
		};
		seg(-16, WELL.x - WELL.r);
		seg(WELL.x + WELL.r, 18);
		return out;
	}, []);
	const H = GW_TOP - GW_BOT;
	return (
		<group>
			{[
				[-16, WELL.x - WELL.r],
				[WELL.x + WELL.r, 18],
			].map(([a, b]) => (
				<mesh key={a} position={[(a + b) / 2, (GW_TOP + GW_BOT) / 2, 0.005]} material={lm.gw} renderOrder={2}>
					<planeGeometry args={[b - a, H]} />
				</mesh>
			))}
			{line.map((p, i) => (
				<Line key={i} points={p} color="#2F7FB5" lineWidth={2} dashed dashSize={0.12} gapSize={0.07} />
			))}
		</group>
	);
};

/** Stain blobs along a path from the tank into the soil; k grows them in order. */
const SEEP_WELL: [number, number, number, number][] = [
	// x, y, rx, ry
	[4.75, -1.25, 0.25, 0.2],
	[4.95, -1.45, 0.3, 0.24],
	[5.15, -1.7, 0.34, 0.26],
	[5.3, -2.0, 0.36, 0.28],
	[5.45, -2.3, 0.32, 0.26],
	[5.6, -2.6, 0.3, 0.22],
	[4.1, -1.65, 0.45, 0.2],
	[4.4, -1.95, 0.4, 0.24],
	[4.9, -2.35, 0.42, 0.26],
	[5.4, -2.75, 0.32, 0.24],
];
const SEEP_DOWN: [number, number, number, number][] = [
	[-4.7, -1.62, 0.6, 0.18],
	[-4.75, -1.85, 0.55, 0.22],
	[-4.6, -2.1, 0.5, 0.24],
	[-4.8, -2.35, 0.55, 0.24],
	[-4.65, -2.65, 0.75, 0.25],
	[-4.2, -2.85, 0.8, 0.24],
	[-5.3, -2.85, 0.8, 0.24],
	[-3.6, -3.0, 0.7, 0.22],
	[-6.0, -3.0, 0.7, 0.22],
];

const Seep: React.FC<{lm: LM; pts: [number, number, number, number][]; k: number; seed: number}> = ({lm, pts, k, seed}) => (
	<group>
		{pts.map(([x, y, rx, ry], i) => {
			const a = i / pts.length;
			const g = clamp01((k - a * 0.85) / 0.25);
			return <Blob key={i} x={x} y={y} rx={rx * g} ry={ry * g} mat={lm.stain} seed={seed + i} />;
		})}
	</group>
);

// ---------------------------------------------------------------------------
// The well, pump, keran, glass
// ---------------------------------------------------------------------------

const Well: React.FC<{m: WM; lm: LM; st: St; t: number}> = ({m, lm, st, t}) => {
	const {x, r, wall, bottom, lip, water} = WELL;
	const wMat = useMemo(() => paint('#6FB3DA'), []);
	wMat.color.set(lerpColor('#6FB3DA', '#7B6A3A', st.wellDirty));
	const ri = r - wall;
	const joints = useMemo(() => {
		const out: V3[][] = [];
		for (let y = bottom + 0.5; y < lip; y += 0.5) {
			const pts: V3[] = [];
			for (let i = 0; i <= 24; i++) {
				const a = Math.PI / 2 + (i / 24) * Math.PI;
				pts.push([x + Math.sin(a) * (ri - 0.003), y, Math.cos(a) * (ri - 0.003)]);
			}
			out.push(pts);
		}
		return out;
	}, [x, ri, bottom, lip]);
	// concrete apron around the lip (square with a round hole), covers the pit corners
	const apron = useMemo(() => {
		const s = new THREE.Shape([new THREE.Vector2(-0.8, 0), new THREE.Vector2(0.8, 0), new THREE.Vector2(0.8, 0.8), new THREE.Vector2(-0.8, 0.8)]);
		const hole = new THREE.Path();
		hole.absarc(0, 0, r - 0.01, 0, Math.PI, false);
		s.holes.push(hole);
		const g = new THREE.ExtrudeGeometry(s, {depth: 0.06, bevelEnabled: false, curveSegments: 24});
		g.rotateX(Math.PI / 2);
		g.translate(x, 0.06, 0);
		return g;
	}, [x, r]);
	const ripple = 0.01 * Math.sin(t * 3);
	return (
		<group>
			{/* rings: inner face (seen through the cut) + outer face above ground */}
			<HalfCyl x={x} r={ri} y0={bottom} y1={lip} mat={m.concrete} />
			<HalfCyl x={x} r={r} y0={0} y1={lip} mat={m.concrete} />
			{/* the rings' cut faces */}
			<Block min={[x - r, bottom, -0.02]} max={[x - ri, lip, 0]} mat={m.section} />
			<Block min={[x + ri, bottom, -0.02]} max={[x + r, lip, 0]} mat={m.section} />
			<Block min={[x - r, bottom - 0.1, -r]} max={[x + r, bottom, 0]} mat={m.gravel} edges={false} />
			{joints.map((p, i) => (
				<Line key={i} points={p} color={INK} lineWidth={1.2} />
			))}
			<mesh geometry={apron} material={m.concrete} receiveShadow>
				<Edges threshold={20} color={INK} lineWidth={1.6} />
			</mesh>
			{/* water: half column + its cut face */}
			<HalfCyl x={x} r={ri - 0.004} y0={bottom} y1={water + ripple} mat={wMat} open={false} />
			<mesh position={[x, (bottom + water + ripple) / 2, -0.004]} material={wMat}>
				<planeGeometry args={[2 * (ri - 0.004), water + ripple - bottom]} />
			</mesh>
			{/* suction pipe down the well */}
			<Pipe pts={[[PUMP[0] + 0.15, 0.32, PUMP[2]], [x - 0.15, 0.95, -0.3], [x - 0.15, bottom + 0.35, -0.3]]} r={0.02} mat={lm.pvcGrey} />
		</group>
	);
};

const PumpKeran: React.FC<{m: WM; lm: LM; st: St; t: number}> = ({m, lm, st, t}) => {
	const [px, , pz] = PUMP;
	const [kx, ky, kz] = KERAN;
	const [gx, gy, gz] = GLASS;
	const gh = 0.13;
	const level = st.glass * 0.85;
	const wob = Math.sin(t * 40) * 0.002;
	return (
		<group>
			{/* pad + jet pump (blue body, grey motor) */}
			<Block min={[px - 0.3, 0, pz - 0.25]} max={[px + 0.3, 0.08, pz + 0.25]} mat={m.concrete} />
			<Block min={[px - 0.2, 0.08, pz - 0.12]} max={[px + 0.12, 0.3, pz + 0.12]} mat={m.toren} />
			<mesh position={[px + 0.2, 0.2, pz]} rotation={[0, 0, Math.PI / 2]} material={m.steel} castShadow>
				<cylinderGeometry args={[0.1, 0.1, 0.18, 16]} />
				<Outlines thickness={0.006} color={INK} />
			</mesh>
			{/* riser to the keran */}
			<Pipe pts={[[px - 0.2, 0.2, pz], [kx, 0.2, pz], [kx, 0.2, kz - 0.06], [kx, ky + 0.06, kz - 0.06]]} r={0.02} mat={lm.pvcGrey} />
			<Block min={[kx - 0.02, ky - 0.02, kz - 0.08]} max={[kx + 0.02, ky + 0.06, kz + 0.03]} mat={m.steel} edges={false} />
			<Block min={[kx - 0.04, ky + 0.07, kz - 0.06]} max={[kx + 0.04, ky + 0.09, kz - 0.02]} mat={m.flowerRed} edges={false} />
			{/* stream + glass */}
			{st.tap > 0.01 ? (
				<mesh position={[gx + wob, (ky - 0.02 + gy + level * gh) / 2, gz]} material={lm.glassWater}>
					<cylinderGeometry args={[0.006, 0.008, ky - 0.02 - (gy + level * gh), 8]} />
				</mesh>
			) : null}
			{st.s === 'hook' ? (
				<group position={[gx, gy, gz]}>
					<mesh position={[0, gh / 2, 0]} material={lm.glass}>
						<cylinderGeometry args={[0.04, 0.034, gh, 20, 1, true]} />
						<Outlines thickness={0.003} color={INK} />
					</mesh>
					{level > 0.01 ? (
						<mesh position={[0, (level * gh) / 2, 0]} material={lm.glassWater}>
							<cylinderGeometry args={[0.037, 0.034, level * gh, 20]} />
						</mesh>
					) : null}
					{/* a concrete step under the glass */}
					<Block min={[-0.12, -gy, -0.12]} max={[0.12, -0.002, 0.12]} mat={m.concrete} />
				</group>
			) : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// The septic tank
// ---------------------------------------------------------------------------

const Tank: React.FC<{m: WM; lm: LM; st: St; box: TankBox; k: number; t: number; inlet: V3[]}> = ({m, lm, st, box, k, t, inlet}) => {
	const {x0, x1, top, bottom, zBack} = box;
	const kedap = st.kedap > 0.5;
	const w = kedap ? 0.1 : 0.12;
	// bubbles in the liquid (M3 gas, rising)
	const bubbles = useMemo(() => {
		const rnd = mulberry32(5);
		return Array.from({length: 14}, () => ({x: x0 + 0.2 + rnd() * (x1 - x0 - 0.4), z: zBack + 0.22 + rnd() * 0.4, ph: rnd(), r: 0.015 + rnd() * 0.02}));
	}, [x0, x1, zBack]);
	if (k <= 0.001) return null;
	const wallMat = kedap ? m.concrete : lm.brick;
	const secMat = kedap ? m.section : m.brickSection;
	const fl = kedap ? st.floor * 0.1 : 0;
	const inner0 = bottom + fl;
	const H = top - 0.1 - inner0;
	const sludgeTop = inner0 + st.sludge * 0.55 * H;
	const liqTop = Math.min(top - 0.1, inner0 + st.liquid * H);
	const gasH = st.gas * 0.22;
	const lidY = st.boom * 0.12 * Math.abs(Math.sin(t * 30));
	const s = 0.85 + 0.15 * k;
	const cx = (x0 + x1) / 2;
	const red = st.floorFlash;
	const okGlow = st.ok;
	return (
		<group position={[cx, bottom, 0]} scale={[s, s, 1]}>
			<group position={[-cx, -bottom, 0]}>
				{/* walls: back, left, right (cut faces at z = 0) */}
				<Block min={[x0, bottom, zBack]} max={[x1, top - 0.1, zBack + w]} mat={wallMat} />
				<Block min={[x0, bottom, zBack]} max={[x0 + w, top - 0.1, 0]} mat={wallMat} sectionMat={secMat} />
				<Block min={[x1 - w, bottom, zBack]} max={[x1, top - 0.1, 0]} mat={wallMat} sectionMat={secMat} />
				{/* floor (sealed tank) */}
				{fl > 0.002 ? <Block min={[x0, bottom, zBack]} max={[x1, bottom + fl, 0]} mat={m.concrete} sectionMat={m.section} /> : null}
				{/* open bottom flashes red (M2) */}
				{red > 0.01 ? (
					<mesh position={[cx, bottom + 0.01, -0.0 + zBack / 2]} rotation={[-Math.PI / 2, 0, 0]} material={lm.red}>
						<planeGeometry args={[x1 - x0 - 2 * w, -zBack - w]} />
					</mesh>
				) : null}
				{/* baffle (sealed tank): two chambers */}
				{kedap ? <Block min={[cx + 0.12, inner0, zBack]} max={[cx + 0.2, top - 0.28, 0]} mat={m.concrete} sectionMat={m.section} /> : null}
				{/* top slab + lubang kontrol */}
				<Block min={[x0 - 0.05, top - 0.1, zBack - 0.05]} max={[x1 + 0.05, top, 0]} mat={m.concrete} sectionMat={m.section} />
				<group position={[x0 + 0.4, top + lidY, zBack / 2]}>
					<mesh position={[0, 0.02, 0]} material={st.boom > 0.01 ? lm.red : m.concrete} castShadow>
						<cylinderGeometry args={[0.2, 0.2, 0.04, 24]} />
						<Outlines thickness={0.006} color={INK} />
					</mesh>
					<Block min={[-0.06, 0.04, -0.015]} max={[0.06, 0.06, 0.015]} mat={m.steelDark} edges={false} />
				</group>
				{/* contents: sludge, liquid, scum, gas (cut faces just behind z = 0) */}
				<Block min={[x0 + w, inner0, zBack + w]} max={[x1 - w, sludgeTop, -0.003]} mat={lm.sludge} edges={false} />
				<Block min={[x0 + w, sludgeTop, zBack + w]} max={[x1 - w, liqTop - 0.03, -0.003]} mat={lm.liquid} edges={false} />
				<Block min={[x0 + w, liqTop - 0.03, zBack + w]} max={[x1 - w, liqTop, -0.003]} mat={lm.scum} edges={false} />
				<Line points={[[x0 + w, sludgeTop, -0.002], [x1 - w, sludgeTop, -0.002]]} color={INK} lineWidth={1.4} />
				<Line points={[[x0 + w, liqTop, -0.002], [x1 - w, liqTop, -0.002]]} color={INK} lineWidth={1.4} />
				{gasH > 0.005 ? <Block min={[x0 + w, liqTop, zBack + w]} max={[x1 - w, Math.min(top - 0.1, liqTop + gasH + 0.1), -0.002]} mat={lm.gas} edges={false} /> : null}
				{st.gas > 0.05
					? bubbles.map((b, i) => {
							const ph = (t * 0.6 + b.ph) % 1;
							const y = sludgeTop + ph * (liqTop - sludgeTop);
							return (
								<mesh key={i} position={[b.x, y, -0.02]} material={lm.gas}>
									<sphereGeometry args={[b.r * (0.6 + st.gas), 10, 8]} />
								</mesh>
							);
						})
					: null}
				{/* inlet pipe (from the house) and, sealed, the outlet to the bed */}
				<Pipe pts={inlet} mat={lm.pvc} />
				{st.outlet > 0.001 && box === TANK_SIDE ? <Pipe pts={[[x0 + 0.25, top - 0.5, 0], [x0 + 0.25, top - 0.38, 0], [BED.x0 + 0.1, top - 0.38, 0]]} k={st.outlet} mat={lm.pvc} /> : null}
				{/* green outline when fixed */}
				{okGlow > 0.01 ? (
					<Line
						points={[
							[x0, bottom, 0.01],
							[x1, bottom, 0.01],
							[x1, top, 0.01],
							[x0, top, 0.01],
							[x0, bottom, 0.01],
						]}
						color="#2BB673"
						lineWidth={6 * okGlow}
					/>
				) : null}
			</group>
		</group>
	);
};

/** The bidang resapan: a gravel trench beside the sealed tank, the treated water soaks in (blue). */
const Bed: React.FC<{m: WM; lm: LM; st: St}> = ({m, lm, st}) => {
	const show = st.outlet;
	if (show <= 0.001) return null;
	const {x0, x1, bottom, zBack} = BED;
	const wet = st.s === 's2' ? ramp(st.outlet, 0.5, 1) : 1;
	return (
		<group>
			<Block min={[x0, bottom, zBack]} max={[x1, -0.12 * show, 0]} mat={lm.gravel} sectionMat={m.gravel} />
			<Block min={[x0, -0.12, zBack]} max={[x1, 0, 0]} mat={m.humus} sectionMat={m.humus} edges={false} />
			{wet > 0.01
				? [0, 1, 2].map((i) => <Blob key={i} x={(x0 + x1) / 2 + (i - 1) * 0.12} y={-0.7 - i * 0.18} rx={0.22 * wet} ry={0.18 * wet} mat={lm.clean} seed={70 + i} z={0.004} />)
				: null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Bathroom (front-left corner of the house)
// ---------------------------------------------------------------------------

const Bathroom: React.FC<{m: WM; lm: LM; st: St; t: number}> = ({m, lm, st, t}) => {
	const {x0, x1, z0} = BATH;
	const [kx, , kz] = KLOSET;
	const door: [number, number] = [-1.85, -1.05];
	const bowlMat = useMemo(() => paint('#FAFAF7'), []);
	const waterMat = useMemo(() => paint('#9ED6F2'), []);
	const dirty = Math.max(st.clog, st.flood);
	waterMat.color.set(lerpColor('#9ED6F2', '#7C6A3A', dirty));
	const bowlLevel = FL + 0.3 + 0.08 * st.clog + 0.1 * st.flood + (st.smell > 0 ? 0.015 * Math.sin(t * 9) * st.smell : 0);
	const floodH = st.flood * 0.07;
	return (
		<group>
			{/* floor tiles + wall tiles on the house's left wall */}
			<Block min={[x0, FL, z0]} max={[x1, FL + 0.01, 0]} mat={lm.tileBlue} sectionMat={lm.tileBlue} edges={false} />
			<Block min={[x0, FL, z0]} max={[x0 + 0.006, FL + 1.5, 0]} mat={lm.tileWall} edges={false} />
			{/* partition walls (half-brick, plastered): along z at x1 (with a door), along x at z0 */}
			<Block min={[x1, FL, door[1]]} max={[x1 + 0.08, WT, 0]} mat={lm.partition} sectionMat={m.brickSection} />
			<Block min={[x1, FL, z0]} max={[x1 + 0.08, WT, door[0]]} mat={lm.partition} />
			<Block min={[x1, FL + 2.05, door[0]]} max={[x1 + 0.08, WT, door[1]]} mat={lm.partition} />
			<Block min={[x0, FL, z0 - 0.08]} max={[x1 + 0.08, WT, z0]} mat={lm.partition} />
			{/* kloset duduk, facing +x */}
			<group position={[kx, FL, kz]}>
				<Block min={[-0.2, 0.0, -0.18]} max={[0.02, 0.36, 0.18]} mat={bowlMat} />
				<Block min={[-0.24, 0.36, -0.17]} max={[-0.06, 0.78, 0.17]} mat={bowlMat} />
				<mesh position={[0.08, 0.34, 0]} material={bowlMat} castShadow>
					<cylinderGeometry args={[0.2, 0.15, 0.1, 24]} />
					<Outlines thickness={0.006} color={INK} />
				</mesh>
				<mesh position={[0.08, bowlLevel - FL, 0]} material={waterMat}>
					<cylinderGeometry args={[0.15, 0.15, 0.01, 24]} />
				</mesh>
			</group>
			{/* drain: through the slab on the cut face, down to the pipe */}
			<Pipe pts={[[DROP_X, FL + 0.02, 0], [DROP_X, PIPE_Y, 0]]} mat={lm.pvc} />
			{/* bak + gayung on the back partition */}
			<Block min={[-1.65, FL, z0 + 0.02]} max={[-1.05, FL + 0.6, z0 + 0.5]} mat={lm.tileWall} />
			<Block min={[-1.6, FL + 0.5, z0 + 0.07]} max={[-1.1, FL + 0.55, z0 + 0.45]} mat={waterMat} edges={false} />
			{/* smell lines + burp bubbles (M3) */}
			{st.smell > 0.01 ? <Smell x={kx + 0.08} y={FL + 0.45} z={kz} t={t} k={st.smell} /> : null}
			{floodH > 0.002 ? (
				<group>
					<Block min={[x0 + 0.01, FL + 0.01, z0 + 0.01]} max={[x1 - 0.005, FL + 0.01 + floodH, -0.004]} mat={lm.flood} edges={false} />
					{/* spills out through the door */}
					<Block min={[x1, FL + 0.01, door[0] - 0.05]} max={[x1 + 0.9 * st.flood, FL + 0.01 + floodH * 0.6, door[1] + 0.05]} mat={lm.flood} edges={false} />
				</group>
			) : null}
		</group>
	);
};

const Smell: React.FC<{x: number; y: number; z: number; t: number; k: number}> = ({x, y, z, t, k}) => {
	const lines: V3[][] = [0, 1, 2].map((i) => {
		const pts: V3[] = [];
		const ph = (t * 0.7 + i / 3) % 1;
		for (let j = 0; j <= 12; j++) {
			const u = j / 12;
			pts.push([x + (i - 1) * 0.1 + 0.04 * Math.sin(u * 9 + t * 5 + i), y + ph * 0.1 + u * 0.55 * k, z + 0.02]);
		}
		return pts;
	});
	return (
		<group>
			{lines.map((p, i) => (
				<Line key={i} points={p} color="#7FA23A" lineWidth={4} transparent opacity={0.9} />
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Vent pipe, talang, hose, puffs
// ---------------------------------------------------------------------------

const Vent: React.FC<{m: WM; lm: LM; st: St; t: number}> = ({m, lm, st, t}) => {
	if (st.vent <= 0.001) return null;
	const top = VENT[VENT.length - 1];
	return (
		<group>
			<Pipe pts={VENT} k={st.vent} r={0.04} mat={st.s === 's3' && st.ok > 0.01 ? lm.green : lm.pvcGrey} />
			{st.ventCap > 0.01 ? (
				<mesh position={[top[0], top[1] + 0.06, top[2]]} scale={st.ventCap} material={lm.pvcGrey} castShadow>
					<coneGeometry args={[0.1, 0.1, 16]} />
					<Outlines thickness={0.006} color={INK} />
				</mesh>
			) : null}
			{st.ventPuff > 0.01
				? [0, 1, 2, 3].map((i) => {
						const ph = (t * 0.5 + i / 4) % 1;
						return (
							<mesh key={i} position={[top[0] + ph * 0.3, top[1] + 0.2 + ph * 0.9, top[2]]} material={lm.gas}>
								<sphereGeometry args={[(0.06 + ph * 0.12) * st.ventPuff, 12, 10]} />
							</mesh>
						);
					})
				: null}
		</group>
	);
};

const Hose: React.FC<{lm: LM; st: St}> = ({lm, st}) => {
	if (st.hose <= 0.001) return null;
	const tb = TANK_SIDE;
	const lx = tb.x0 + 0.4;
	const inner = tb.bottom + 0.15;
	const pts: V3[] = [
		[-3.2, 0.05, -5.5],
		[-3.3, 0.05, -1.4],
		[-3.9, 0.3, -0.55],
		[lx, 0.35, tb.zBack / 2],
		[lx, inner, tb.zBack / 2],
	];
	return <Pipe pts={pts} k={st.hose} r={0.04} mat={lm.hose} />;
};

// ---------------------------------------------------------------------------
// Tape (S1)
// ---------------------------------------------------------------------------

export const TAPE: [V3, V3] = [
	[WELL.x, 0.1, -0.05],
	[(TANK_SIDE.x0 + TANK_SIDE.x1) / 2, 0.1, -0.05],
];

const Tape: React.FC<{lm: LM; t: number}> = ({lm, t}) => {
	const k = inSec(t, 's1') ? ramp(t, EV.tape1[0], EV.tape1[1]) : 0;
	if (k <= 0.001) return null;
	const [a, b] = TAPE;
	const e: V3 = [a[0] + (b[0] - a[0]) * k, a[1], a[2]];
	return (
		<group>
			<Block min={[Math.min(a[0], e[0]), 0.35, -0.12]} max={[Math.max(a[0], e[0]), 0.5, 0.02]} mat={lm.yellow} />
			{[a, e].map((p, i) => (
				<Block key={i} min={[p[0] - 0.06, 0.0, -0.14]} max={[p[0] + 0.06, 0.8, 0.04]} mat={lm.yellow} />
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Everything
// ---------------------------------------------------------------------------

/** Inlet runs: from the kloset drain under the slab to each tank. */
const INLET_SIDE: V3[] = [
	[DROP_X, PIPE_Y, 0],
	[TANK_SIDE.x1 - 0.05, PIPE_Y - 0.08, 0],
	[TANK_SIDE.x1 - 0.25, PIPE_Y - 0.08, 0],
	[TANK_SIDE.x1 - 0.25, PIPE_Y - 0.4, 0],
];
const INLET_FRONT: V3[] = [
	[DROP_X, PIPE_Y, 0],
	[TANK_FRONT.x0 + 0.05, PIPE_Y - 0.12, 0],
	[TANK_FRONT.x0 + 0.25, PIPE_Y - 0.12, 0],
	[TANK_FRONT.x0 + 0.25, PIPE_Y - 0.45, 0],
];

export const Septik: React.FC<{t: number; m: WM}> = ({t, m}) => {
	const lm = useLocalMats();
	const st = stateAt(t);
	return (
		<group>
			<Groundwater lm={lm} />
			<Well m={m} lm={lm} st={st} t={t} />
			<PumpKeran m={m} lm={lm} st={st} t={t} />
			<Tank m={m} lm={lm} st={st} box={TANK_FRONT} k={st.front} t={t} inlet={INLET_FRONT} />
			<Tank m={m} lm={lm} st={st} box={TANK_SIDE} k={st.side} t={t} inlet={INLET_SIDE} />
			<Bed m={m} lm={lm} st={st} />
			<Seep lm={lm} pts={SEEP_WELL} k={st.seepWell * st.front} seed={11} />
			<Seep lm={lm} pts={SEEP_DOWN} k={st.seepDown} seed={31} />
			<Bathroom m={m} lm={lm} st={st} t={t} />
			<Vent m={m} lm={lm} st={st} t={t} />
			<Hose lm={lm} st={st} />
			<Tape lm={lm} t={t} />
		</group>
	);
};

/** Eave x (for the camera). */
export const EAVE = EAVE_X;
export const _X0 = X0;
