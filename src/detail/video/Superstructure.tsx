/**
 * Steps 3, 4, 6 above ground: balok sloof, kolom, dinding hebel (with window + lintel),
 * ring balok and rangka atap baja ringan with reng. Front row is sectioned at z = 0.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Outlines} from '@react-three/drei';
import {ACCENT, INK} from '../../components/materials/ToonMaterial';
import {FlowLine} from '../../components/overlays/FlowLine';
import {type V3} from '../geometry';
import {TEX, tiled} from '../textures';
import {Block, COLORS, type Mats, toon} from '../primitives';
import {BAR_OFF, KOLOM, LV, R10, R8, WALL_T, XS, ZS, colZ} from './layout';
import {PH, s} from './timeline';
import {Drop, Grow, Pop, useAccentMat} from './anim';
import {barGeo, hoopGeo, merge, spaced} from './rebar';

const S = PH.sloof.from;
const D = PH.dinding.from;
const A = PH.atap.from;

const ZF = colZ(0); // front axis
const H = KOLOM / 2;

// ---------------------------------------------------------------------------
// Beams (sloof / ring balok): concrete box + cage, along x or z
// ---------------------------------------------------------------------------

type Beam = {axis: 'x' | 'z'; at: number; a: number; b: number; front?: boolean};

const SLOOFS: Beam[] = [
	{axis: 'x', at: ZF, a: -3 - H, b: 3 + H, front: true},
	{axis: 'x', at: -3, a: -3 - H, b: 3 + H},
	{axis: 'x', at: -6, a: -3 - H, b: 3 + H},
	...XS.flatMap((x): Beam[] => [
		{axis: 'z', at: x, a: -6 + H, b: -3 - H},
		{axis: 'z', at: x, a: -3 + H, b: ZF - H},
	]),
];

const RINGS: Beam[] = [
	{axis: 'x', at: ZF, a: -3 - H, b: 3 + H, front: true},
	{axis: 'x', at: -6, a: -3 - H, b: 3 + H},
	...[-3, 3].flatMap((x): Beam[] => [
		{axis: 'z', at: x, a: -6 + H, b: -3 - H},
		{axis: 'z', at: x, a: -3 + H, b: ZF - H},
	]),
	{axis: 'z', at: 0, a: -6 + H, b: -3 - H},
];

const beamCage = (bm: Beam, y0: number, y1: number) => {
	const geos: THREE.BufferGeometry[] = [];
	const ys = [y0 + 0.045, y1 - 0.045];
	const across = bm.front ? [0, -0.1] : [bm.at - 0.045, bm.at + 0.045];
	const mid = (y0 + y1) / 2;
	for (const y of ys)
		for (const c of across) {
			const p0: V3 = bm.axis === 'x' ? [bm.a + 0.02, y, c] : [c, y, bm.a + 0.02];
			const p1: V3 = bm.axis === 'x' ? [bm.b - 0.02, y, c] : [c, y, bm.b - 0.02];
			geos.push(barGeo([p0, p1], R10));
		}
	for (const u of spaced(bm.a + 0.08, bm.b - 0.08, 0.15)) {
		if (bm.axis === 'x') geos.push(hoopGeo([u, mid, bm.front ? -0.05 : bm.at], 0.12, 0.13, R8, 'yz'));
		else geos.push(hoopGeo([bm.at, mid, u], 0.12, 0.13, R8, 'xy'));
	}
	return merge(geos);
};

const beamBounds = (bm: Beam, y0: number, y1: number): [V3, V3] => {
	const w = 0.075;
	return bm.axis === 'x'
		? [[bm.a, y0, bm.at - w], [bm.b, y1, bm.front ? 0 : bm.at + w]]
		: [[bm.at - w, y0, bm.a], [bm.at + w, y1, bm.b]];
};

const BeamSet: React.FC<{
	beams: Beam[];
	y0: number;
	y1: number;
	m: Mats;
	rebar: THREE.Material;
	cageAt: number;
	pourAt: number;
}> = ({beams, y0, y1, m, rebar, cageAt, pourAt}) => {
	const cages = useMemo(() => beams.map((bm) => beamCage(bm, y0, y1)), [beams, y0, y1]);
	return (
		<group>
			{beams.map((bm, i) => {
				const [min, max] = beamBounds(bm, y0, y1);
				return (
					<React.Fragment key={i}>
						<Drop at={cageAt + i * 4} h={1.0}>
							<mesh geometry={cages[i]} material={rebar} castShadow>
								<Outlines thickness={0.004} color={INK} />
							</mesh>
						</Drop>
						<Grow at={pourAt + i * 4} y0={y0} dur={36}>
							<Block min={min} max={max} mat={m.concrete} sectionMat={bm.front ? m.section : undefined} uvScale={2} />
						</Grow>
					</React.Fragment>
				);
			})}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Columns
// ---------------------------------------------------------------------------

const COLS = XS.flatMap((x) => ZS.map((z) => ({x, z: colZ(z), front: z === 0}))).sort((a, b) => a.z - b.z || a.x - b.x);

const columnCage = (x: number, z: number) => {
	const g: THREE.BufferGeometry[] = [];
	for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.push(barGeo([[x + sx * BAR_OFF, LV.stekTop - 0.15, z + sz * BAR_OFF], [x + sx * BAR_OFF, LV.ringTop - 0.03, z + sz * BAR_OFF]], R10));
	for (const y of spaced(LV.sloofTop + 0.08, LV.wallTop - 0.05, 0.15)) g.push(hoopGeo([x, y, z], 0.125, 0.125, R8, 'xz'));
	return merge(g);
};

const Columns: React.FC<{m: Mats; rebar: THREE.Material}> = ({m, rebar}) => {
	const cages = useMemo(() => COLS.map((c) => columnCage(c.x, c.z)), []);
	return (
		<group>
			{COLS.map((c, i) => (
				<React.Fragment key={i}>
					<Grow at={D + s(0.6) + i * 3} y0={LV.stekTop - 0.15} dur={30}>
						<mesh geometry={cages[i]} material={rebar} castShadow>
							<Outlines thickness={0.004} color={INK} />
						</mesh>
					</Grow>
					<Grow at={D + s(2.0) + i * 3} y0={LV.sloofTop} dur={40}>
						<Block
							min={[c.x - H, LV.sloofTop, c.z - H]}
							max={[c.x + H, LV.wallTop, c.front ? 0 : c.z + H]}
							mat={m.concrete}
							sectionMat={c.front ? m.section : undefined}
							uvScale={2}
						/>
					</Grow>
				</React.Fragment>
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Hebel walls: one box per course per segment (ink at every course), joints from texture
// ---------------------------------------------------------------------------

type Wall = {axis: 'x' | 'z'; at: number; a: number; b: number};
const WALLS: Wall[] = [
	{axis: 'x', at: -6, a: -3 + H, b: -H},
	{axis: 'x', at: -6, a: H, b: 3 - H},
	{axis: 'z', at: -3, a: -6 + H, b: -3 - H},
	{axis: 'z', at: -3, a: -3 + H, b: ZF - H},
	{axis: 'z', at: 3, a: -6 + H, b: -3 - H},
	{axis: 'z', at: 3, a: -3 + H, b: ZF - H},
	{axis: 'z', at: 0, a: -6 + H, b: -3 - H},
];
export const WINDOW = {x0: -2.2, x1: -0.8, y0: LV.sloofTop + 1.0, y1: LV.sloofTop + 2.0, z: -6};
const LINTEL = {x0: -2.45, x1: -0.55, y0: WINDOW.y1, y1: WINDOW.y1 + 0.2};
const COURSE = 0.2;
const N_COURSES = Math.round((LV.wallTop - LV.sloofTop) / COURSE);
export const courseAt = (k: number) => D + s(3.6) + k * s(0.32);

const hebelMat = toon({map: tiled(TEX.hebel(), 1)});

const wallPieces = () => {
	const out: {k: number; min: V3; max: V3}[] = [];
	for (let k = 0; k < N_COURSES; k++) {
		const y0 = LV.sloofTop + k * COURSE;
		const y1 = y0 + COURSE;
		for (const w of WALLS) {
			let spans: [number, number][] = [[w.a, w.b]];
			if (w.axis === 'x' && w.at === WINDOW.z && w.b < 0) {
				const hole = y0 >= WINDOW.y0 - 1e-6 && y1 <= WINDOW.y1 + 1e-6 ? [WINDOW.x0, WINDOW.x1] : y0 >= LINTEL.y0 - 1e-6 && y1 <= LINTEL.y1 + 1e-6 ? [LINTEL.x0, LINTEL.x1] : null;
				if (hole) spans = [[w.a, hole[0]], [hole[1], w.b]];
			}
			for (const [a, b] of spans) {
				const t = WALL_T / 2;
				out.push(
					w.axis === 'x'
						? {k, min: [a, y0, w.at - t], max: [b, y1, w.at + t]}
						: {k, min: [w.at - t, y0, a], max: [w.at + t, y1, b]},
				);
			}
		}
	}
	return out;
};

const UV_OFF: V3 = [0, -LV.sloofTop, 0];

const Walls: React.FC<{m: Mats}> = ({m}) => {
	const pieces = useMemo(wallPieces, []);
	const kLintel = Math.round((LINTEL.y0 - LV.sloofTop) / COURSE);
	const glass = useMemo(() => {
		const g = toon({color: '#BFDDE6'});
		return g;
	}, []);
	const fr = 0.05;
	return (
		<group>
			{pieces.map((p, i) => (
				<Drop key={i} at={courseAt(p.k)} h={0.35}>
					<Block min={p.min} max={p.max} mat={hebelMat} uvScale={1 / 1.2} uvOffset={UV_OFF} />
				</Drop>
			))}
			{/* balok latei above the window */}
			<Drop at={courseAt(kLintel)} h={0.35}>
				<Block min={[LINTEL.x0, LINTEL.y0, -6.05]} max={[LINTEL.x1, LINTEL.y1, -5.95]} mat={m.concrete} uvScale={2} />
			</Drop>
			{/* kusen + kaca */}
			<Pop at={courseAt(N_COURSES - 1) + s(0.4)} pivot={[(WINDOW.x0 + WINDOW.x1) / 2, (WINDOW.y0 + WINDOW.y1) / 2, -6]}>
				<Block min={[WINDOW.x0, WINDOW.y0, -6.05]} max={[WINDOW.x1, WINDOW.y0 + fr, -5.95]} mat={m.timber} uvScale={3} />
				<Block min={[WINDOW.x0, WINDOW.y1 - fr, -6.05]} max={[WINDOW.x1, WINDOW.y1, -5.95]} mat={m.timber} uvScale={3} />
				<Block min={[WINDOW.x0, WINDOW.y0 + fr, -6.05]} max={[WINDOW.x0 + fr, WINDOW.y1 - fr, -5.95]} mat={m.timber} uvScale={3} />
				<Block min={[WINDOW.x1 - fr, WINDOW.y0 + fr, -6.05]} max={[WINDOW.x1, WINDOW.y1 - fr, -5.95]} mat={m.timber} uvScale={3} />
				<Block min={[(WINDOW.x0 + WINDOW.x1) / 2 - fr / 2, WINDOW.y0 + fr, -6.04]} max={[(WINDOW.x0 + WINDOW.x1) / 2 + fr / 2, WINDOW.y1 - fr, -5.96]} mat={m.timber} uvScale={3} />
				<mesh position={[(WINDOW.x0 + WINDOW.x1) / 2, (WINDOW.y0 + WINDOW.y1) / 2, -6]} material={glass}>
					<boxGeometry args={[WINDOW.x1 - WINDOW.x0 - 2 * fr, WINDOW.y1 - WINDOW.y0 - 2 * fr, 0.01]} />
				</mesh>
			</Pop>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Roof: kuda-kuda baja ringan (C75 drawn as boxes) + reng
// ---------------------------------------------------------------------------

const PITCH = Math.PI / 6;
const TAN = Math.tan(PITCH);
const SPAN = 3.1; // half span at the bottom chord
const OVER = 0.45;
const YB = LV.ringTop + 0.04;
export const RIDGE_Y = YB + SPAN * TAN;
export const TRUSS_Z = spaced(-5.95, -0.35, 0.95);

const memberGeo = (a: [number, number], b: [number, number], z: number, h = 0.075, w = 0.035) => {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const len = Math.hypot(dx, dy);
	const g = new THREE.BoxGeometry(len, h, w);
	g.rotateZ(Math.atan2(dy, dx));
	g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z);
	return g;
};

const topY = (x: number) => YB + (SPAN - Math.abs(x)) * TAN;

const trussGeo = (z: number) => {
	const parts: THREE.BufferGeometry[] = [];
	parts.push(memberGeo([-SPAN, YB], [SPAN, YB], z));
	for (const sx of [-1, 1]) {
		parts.push(memberGeo([sx * (SPAN + OVER), topY(SPAN + OVER)], [0, RIDGE_Y], z));
		for (const x of [1.03, 2.07]) parts.push(memberGeo([sx * x, YB], [sx * x, topY(x)], z, 0.06, 0.03));
		parts.push(memberGeo([sx * 2.07, YB], [sx * 1.03, topY(1.03)], z, 0.06, 0.03));
		parts.push(memberGeo([sx * 1.03, YB], [0, RIDGE_Y], z, 0.06, 0.03));
	}
	parts.push(memberGeo([0, YB], [0, RIDGE_Y], z, 0.06, 0.03));
	const g = merge(parts.map((p) => p.toNonIndexed()));
	return g;
};

const RENG_STEP = 0.3;
export const rengRows = () => {
	const out: {x: number; y: number; side: number; i: number}[] = [];
	const slope = (SPAN + OVER) / Math.cos(PITCH);
	const n = Math.floor((slope - 0.1) / RENG_STEP);
	const lift = 0.0375 / Math.cos(PITCH) + 0.016;
	for (let i = 0; i <= n; i++) {
		const d = 0.08 + i * RENG_STEP; // distance from eave along the slope
		const x = SPAN + OVER - d * Math.cos(PITCH);
		for (const side of [-1, 1]) out.push({x: side * x, y: topY(x) + lift, side, i});
	}
	return out;
};

export const roofAt = {truss: (i: number) => A + s(3.2) + i * s(0.38), reng: (i: number) => A + s(6.0) + i * 4};

const Roof: React.FC<{steel: THREE.Material}> = ({steel}) => {
	const trusses = useMemo(() => TRUSS_Z.map(trussGeo), []);
	const reng = useMemo(() => rengRows(), []);
	const rengGeo = useMemo(() => new THREE.BoxGeometry(0.045, 0.03, 6.3), []);
	return (
		<group>
			{trusses.map((g, i) => (
				<Drop key={i} at={roofAt.truss(i)} h={1.6}>
					<mesh geometry={g} material={steel} castShadow>
						<Edges threshold={15} color={INK} lineWidth={1.6} />
					</mesh>
				</Drop>
			))}
			{reng.map((r, k) => (
				<Drop key={k} at={roofAt.reng(r.i)} h={0.6}>
					<mesh geometry={rengGeo} material={steel} position={[r.x, r.y, -3.15]} rotation={[0, 0, -r.side * PITCH]} castShadow>
						<Edges threshold={15} color={INK} lineWidth={1.4} />
					</mesh>
				</Drop>
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------

export const Superstructure: React.FC<{m: Mats}> = ({m}) => {
	const sloofRebar = useAccentMat(COLORS.rebarRest, ACCENT.active, S + s(3.0), S + s(9.2));
	const colRebar = useAccentMat(COLORS.rebarRest, ACCENT.active, D + s(0.5), D + s(3.6));
	const ringRebar = useAccentMat(COLORS.rebarRest, ACCENT.active, A + s(0.3), A + s(3.2));
	const steel = useAccentMat('#B4BAC0', ACCENT.active, A + s(3.0), A + s(6.4));
	const loadPaths = useMemo(() => [-3, 3].map(loadPath), []);
	return (
		<group>
			<BeamSet beams={SLOOFS} y0={LV.pedTop} y1={LV.sloofTop} m={m} rebar={sloofRebar} cageAt={S + s(3.0)} pourAt={S + s(5.6)} />
			<Columns m={m} rebar={colRebar} />
			<Walls m={m} />
			<BeamSet beams={RINGS} y0={LV.wallTop} y1={LV.ringTop} m={m} rebar={ringRebar} cageAt={A + s(0.4)} pourAt={A + s(1.7)} />
			<Roof steel={steel} />
			{/* distribusi beban: atap → ring → kolom → sloof → pondasi → tanah */}
			{loadPaths.map((pts, i) => (
				<FlowLine key={i} points={pts} color={ACCENT.active} from={A + s(6.6)} to={PH.atap.to} speed={0.03} lineWidth={6} beads={3} drawFrames={45} />
			))}
		</group>
	);
};

const loadPath = (x: number): [number, number, number][] => [
		[x * 0.55, RIDGE_Y - 0.6, 0.03],
		[x, LV.ringTop + 0.15, 0.03],
		[x, LV.sloofTop + 1.2, 0.03],
		[x, LV.sloofTop - 0.1, 0.03],
		[x, LV.footTop + 0.1, 0.03],
		[x, LV.lkTop + 0.02, 0.03],
	];

