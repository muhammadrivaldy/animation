/**
 * Scene parts for "banjir rumah" (Site Cutaway, cut face at z = 0, 1 unit = 1 m).
 * Lot layout (kit/layout.ts): house x −2.5..2.5 (door on the right wall, z −2.4..−1.4),
 * yard x 2.5..4.6, U-drain x 4.6..5.2, road x 5.4..9.4. Ground at y = 0, kit floor FL = 0.17.
 * Animated heights are rounded to 1 cm so geometry is rebuilt only a handful of times.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Line} from '@react-three/drei';
import {INK} from './kit/lib/ToonMaterial';
import {type V3} from './kit/lib/geometry';
import {TEX, mulberry32} from './kit/lib/textures';
import {Bar, Block} from './kit/lib/primitives';
import {HOUSE, ROAD, ROAD_Y} from './kit/layout';
import {type WM, paint} from './kit/mats';
import {type FX, Flow, WaterBox, partial} from './fx';

const q = (v: number) => Math.round(v * 100) / 100;
const {x0: HX0, x1: HX1, z0: HZ0, wallT: WT} = HOUSE;
export const FL = HOUSE.slab + HOUSE.keramik; // 0.17, kit floor (old house)
export const LIFT = 0.32; // new build: floor raised to FL + LIFT = 0.49 (≈ 30–50 cm above the road)
export const IN = {x0: HX0 + WT, x1: HX1 - WT, z0: HZ0 + WT}; // inside faces of the walls
export const YARD = {x0: HX1, x1: ROAD.drainL[0], top: 0.08};
export const DRAIN_IN = {x0: ROAD.drainL[0] + 0.08, x1: ROAD.drainL[1] - 0.08, bot: ROAD_Y.drainBot + 0.08};
const ROAD_TOP = 0.025;

export const usePartMats = () =>
	useMemo(
		() => ({
			concreteRed: paint('#F2A9A3', TEX.concrete, 2),
			concreteGreen: paint('#B9E6CB', TEX.concrete, 2),
			sandLoose: paint('#E9D3A6', TEX.sand, 2),
			sandPacked: paint('#D6BC88', TEX.sand, 2),
			lk: paint('#C8C4BA', TEX.concrete, 2),
			gravel: paint('#BDB6A8', TEX.hard, 4),
			hose: paint('#CFE8F2'),
			orange: paint('#E98A3B'),
			green: paint('#2BB673'),
			red: paint('#E5383B'),
			yellow: paint('#FFD23F'),
			pvc: paint('#C9CDD1'),
			plate: paint('#E8E6E0'),
			mat: paint('#7B5A43'),
		}),
		[],
	);
export type PM = ReturnType<typeof usePartMats>;

// ---------------------------------------------------------------------------
// Road re-cast (M1 + bridge): new asphalt layers on top of the old road
// ---------------------------------------------------------------------------

/** h = total raise in metres; drawn as two casts (split at h1). */
export const RoadRaise: React.FC<{m: WM; h: number; h1?: number}> = ({m, h, h1 = 0.125}) => {
	const a = q(Math.min(h, h1));
	const b = q(h);
	return (
		<>
			{a > 0.004 ? <Block min={[ROAD.x0, 0, -46]} max={[ROAD.x1, ROAD_TOP + a, 0]} mat={m.asphalt} sectionMat={m.asphalt} /> : null}
			{b > a + 0.004 ? <Block min={[ROAD.x0, ROAD_TOP + a, -46]} max={[ROAD.x1, ROAD_TOP + b, 0]} mat={m.asphalt} sectionMat={m.asphalt} /> : null}
		</>
	);
};
export const roadTop = (h: number) => ROAD_TOP + h;

// ---------------------------------------------------------------------------
// Urugan (fill under the raised floor)
// ---------------------------------------------------------------------------

const VOIDS = (() => {
	const r = mulberry32(5);
	return Array.from({length: 16}, () => ({x: HX0 + 0.25 + r() * (HX1 - HX0 - 0.5), y: 0.05 + r() * 0.22, rx: 0.05 + r() * 0.09, ry: 0.025 + r() * 0.035}));
})();

/** Fill block under the house (+ under the door step). voids: size of the dark gaps on the cut (0..1). */
export const Urugan: React.FC<{pm: PM; fx: FX; top: number; loose?: boolean; voids?: number}> = ({pm, fx, top, loose = false, voids = 0}) => {
	const T = q(top);
	if (T < 0.005) return null;
	const mat = loose ? pm.sandLoose : pm.sandPacked;
	return (
		<group>
			<Block min={[HX0, 0, HZ0]} max={[HX1, T, 0]} mat={mat} sectionMat={mat} />
			<Block min={[HX1, 0, -2.55]} max={[3.05, T, -1.25]} mat={mat} />
			{voids > 0.01
				? VOIDS.map((v, i) => (
						<mesh key={i} position={[v.x, Math.min(v.y, T - 0.03), 0.003]} scale={[v.rx * voids, v.ry * voids, 1]} material={fx.voidMat}>
							<circleGeometry args={[1, 20]} />
						</mesh>
					))
				: null}
		</group>
	);
};

/** One compacted layer of fill (S2): starts loose (thicker), squashed to `packed` by k, green outline when done. */
export const FillLayer: React.FC<{pm: PM; y0: number; packed: number; grow: number; squash: number}> = ({pm, y0, packed, grow, squash}) => {
	if (grow <= 0.01) return null;
	const loose = packed * 1.3;
	const h = q((loose - (loose - packed) * squash) * grow);
	const mat = squash > 0.5 ? pm.sandPacked : pm.sandLoose;
	const z = 0.005;
	return (
		<group>
			<Block min={[HX0, y0, HZ0]} max={[HX1, y0 + Math.max(0.01, h), 0]} mat={mat} sectionMat={mat} />
			{squash >= 0.99 ? (
				<Line
					points={[
						[HX0 + 0.02, y0 + 0.01, z],
						[HX1 - 0.02, y0 + 0.01, z],
						[HX1 - 0.02, y0 + h - 0.01, z],
						[HX0 + 0.02, y0 + h - 0.01, z],
						[HX0 + 0.02, y0 + 0.01, z],
					]}
					color="#2BB673"
					lineWidth={5}
				/>
			) : null}
		</group>
	);
};

/** Plate compactor ("stamper") thumping on a surface at height y. */
export const Stamper: React.FC<{m: WM; pm: PM; x: number; y: number; z: number; t: number; on: boolean}> = ({m, pm, x, y, z, t, on}) => {
	const bounce = on ? 0.05 * Math.abs(Math.sin(t * Math.PI * 7)) : 0;
	return (
		<group position={[x, y + bounce, z]}>
			<Block min={[-0.22, 0, -0.18]} max={[0.22, 0.05, 0.18]} mat={m.steelDark} />
			<Block min={[-0.15, 0.05, -0.13]} max={[0.13, 0.3, 0.13]} mat={pm.orange} />
			<Block min={[-0.1, 0.3, -0.09]} max={[0.08, 0.42, 0.09]} mat={m.black} />
			<Bar a={[-0.12, 0.3, -0.1]} b={[-0.55, 0.95, -0.1]} r={0.018} mat={m.steelDark} />
			<Bar a={[-0.12, 0.3, 0.1]} b={[-0.55, 0.95, 0.1]} r={0.018} mat={m.steelDark} />
			<Bar a={[-0.55, 0.95, -0.14]} b={[-0.55, 0.95, 0.14]} r={0.022} mat={m.black} />
		</group>
	);
};

/** Water sprinkled from a watering can onto the fill (S2). */
export const Sprinkle: React.FC<{fx: FX; x0: number; x1: number; y: number; t: number; k: number}> = ({fx, x0, x1, y, t, k}) => {
	const drops = useMemo(() => {
		const r = mulberry32(31);
		return Array.from({length: 40}, () => ({x: r(), z: -0.1 - r() * 0.8, ph: r()}));
	}, []);
	if (k <= 0.01) return null;
	return (
		<>
			{drops.map((d, i) => {
				const ph = (((t * 1.6 + d.ph) % 1) + 1) % 1;
				return (
					<mesh key={i} position={[x0 + d.x * (x1 - x0), y + 0.7 - ph * 0.7, d.z]} scale={[1, 2.2, 1]} material={fx.drop} renderOrder={6}>
						<sphereGeometry args={[0.018, 6, 5]} />
					</mesh>
				);
			})}
		</>
	);
};

// ---------------------------------------------------------------------------
// Waterpass hose (S1): patok on the road axis → house corner, both water levels equal
// ---------------------------------------------------------------------------

export const PATOK_X = (ROAD.x0 + ROAD.x1) / 2;
const HOSE_Z = -0.25;
const hosePath = (xa: number, xb: number, top: number): V3[] => {
	const pts: V3[] = [];
	pts.push([xa, top, HOSE_Z], [xa, 0.25, HOSE_Z]);
	for (let i = 0; i <= 16; i++) {
		const f = i / 16;
		const x = xa + (xb - xa) * f;
		pts.push([x, 0.06 + 0.12 * Math.abs(Math.sin(f * Math.PI * 2)) * (1 - f) * 0.4, HOSE_Z]);
	}
	pts.push([xb, 0.25, HOSE_Z], [xb, top, HOSE_Z]);
	return pts;
};

/** k: hose laid (0..1); level: water mark shown (0..1) at height y. */
export const WaterpassHose: React.FC<{m: WM; k: number; level: number; y: number; t: number}> = ({m, k, level, y, t}) => {
	if (k <= 0.01) return null;
	const xb = HX1 + 0.12;
	const top = y + 0.35;
	const pts = hosePath(PATOK_X, xb, top);
	return (
		<group>
			{/* patok (stake) on the road axis */}
			<Block min={[PATOK_X - 0.04, roadTop(0) - 0.05, HOSE_Z - 0.1]} max={[PATOK_X + 0.04, top + 0.15, HOSE_Z - 0.02]} mat={m.timber} />
			<Line points={partial(pts, k)} color="#9CCFE0" lineWidth={7} />
			<Line points={partial(pts, k)} color={INK} lineWidth={1.4} />
			{level > 0.01
				? [PATOK_X, xb].map((x) => (
						<group key={x}>
							<Line points={[[x, 0.25, HOSE_Z + 0.01], [x, y, HOSE_Z + 0.01]]} color="#2C7FB8" lineWidth={6} />
							<mesh position={[x, y, HOSE_Z + 0.02]} scale={0.6 + 0.4 * level} renderOrder={9}>
								<sphereGeometry args={[0.045, 14, 10]} />
								<meshBasicMaterial color="#2BB673" />
							</mesh>
						</group>
					))
				: null}
			{level > 0.01 ? <Flow pts={[[xb, y, HOSE_Z + 0.02], [PATOK_X, y, HOSE_Z + 0.02]]} t={t} color="#2BB673" width={4} opacity={level} /> : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Carport / yard slabs, drain cover vs grate, bubble level
// ---------------------------------------------------------------------------

const SLOPE = Math.atan(0.06 / (YARD.x1 - YARD.x0));
/** Carport slab between house and drain. slope +1 = falls toward the house (problem), −1 = toward the got. */
export const Carport: React.FC<{m: WM; pm: PM; slope: number; tone: 'red' | 'green' | 'plain'}> = ({m, pm, slope, tone}) => {
	const mat = tone === 'red' ? pm.concreteRed : tone === 'green' ? pm.concreteGreen : m.concrete;
	const cx = (YARD.x0 + YARD.x1) / 2;
	return (
		<group position={[cx, 0.05, 0]} rotation={[0, 0, q(slope) * SLOPE]}>
			<Block min={[YARD.x0 - cx, -0.07, HZ0]} max={[YARD.x1 - cx, 0.05, 0]} mat={mat} sectionMat={m.section} />
		</group>
	);
};
/** Surface height of the carport at x. */
export const carportY = (x: number, slope: number) => 0.05 + 0.05 + Math.tan(q(slope) * SLOPE) * (x - (YARD.x0 + YARD.x1) / 2);

/** Full cast front yard (old house). hole: leave the sumur resapan opening (x 3.5..4.3, z > −0.8). */
export const YardSlab: React.FC<{m: WM; pm: PM; k: number; hole: boolean; tone?: 'red' | 'plain'}> = ({m, pm, k, hole, tone = 'plain'}) => {
	if (k <= 0.01) return null;
	const top = q(-0.02 + (YARD.top + 0.02) * k);
	const mat = tone === 'red' ? pm.concreteRed : m.concrete;
	if (!hole) return <Block min={[YARD.x0, -0.02, HZ0]} max={[YARD.x1, top, 0]} mat={mat} sectionMat={m.section} />;
	return (
		<>
			<Block min={[YARD.x0, -0.02, HZ0]} max={[SUMUR.x0, top, 0]} mat={mat} sectionMat={m.section} />
			<Block min={[SUMUR.x1, -0.02, HZ0]} max={[YARD.x1, top, 0]} mat={mat} sectionMat={m.section} />
			<Block min={[SUMUR.x0, -0.02, HZ0]} max={[SUMUR.x1, top, SUMUR.zBack]} mat={mat} />
		</>
	);
};

/** Concrete lid over the U-drain (problem), or an open steel grate (fix). k drops the lid in. */
export const DrainTop: React.FC<{m: WM; pm: PM; lid: number; grate: number}> = ({m, pm, lid, grate}) => {
	const [a, b] = ROAD.drainL;
	return (
		<group>
			{lid > 0.01 ? (
				<group position={[0, q((1 - lid) * 0.8), 0]}>
					<Block min={[a - 0.02, 0.05, -6.2]} max={[b + 0.02, 0.13, 0]} mat={pm.concreteRed} sectionMat={m.section} />
				</group>
			) : null}
			{grate > 0.01 ? (
				<group position={[0, q((1 - grate) * 0.6), 0]}>
					{[0, 1, 2, 3, 4, 5].map((i) => {
						const x = a + 0.05 + i * ((b - a - 0.1) / 5);
						return <Block key={i} min={[x - 0.015, 0.05, -6.2]} max={[x + 0.015, 0.1, 0]} mat={m.steelDark} sectionMat={m.steelDark} />;
					})}
					{[-0.3, -1.3, -2.3, -3.3, -4.3, -5.3].map((z) => (
						<Block key={z} min={[a - 0.02, 0.05, z - 0.03]} max={[b + 0.02, 0.1, z]} mat={pm.green} />
					))}
				</group>
			) : null}
		</group>
	);
};

/** Spirit level lying on the slab; the bubble slides to the middle when the slope is right. */
export const BubbleLevel: React.FC<{m: WM; pm: PM; at: V3; tilt: number; bubble: number; k: number}> = ({m, pm, at, tilt, bubble, k}) => {
	if (k <= 0.01) return null;
	return (
		<group position={[at[0], at[1] + (1 - k) * 0.6, at[2]]} rotation={[0, 0, tilt]}>
			<Block min={[-0.45, 0, -0.05]} max={[0.45, 0.07, 0.05]} mat={pm.yellow} />
			<Block min={[-0.1, 0.07, -0.025]} max={[0.1, 0.1, 0.025]} mat={m.glass} />
			<mesh position={[bubble * 0.07, 0.085, 0.028]} renderOrder={9}>
				<circleGeometry args={[0.018, 16]} />
				<meshBasicMaterial color="#2BB673" />
			</mesh>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Sumur resapan + biopori (S4)
// ---------------------------------------------------------------------------

export const SUMUR = {x0: 3.5, x1: 4.3, zBack: -0.8, bottom: -1.7};
const RING_T = 0.07;

/** Concrete well rings (buis beton) in the pit, gravel at the bottom, lid on top. rings: 0..1 stack. */
export const Sumur: React.FC<{m: WM; pm: PM; rings: number; gravel: number; lid: number}> = ({m, pm, rings, gravel, lid}) => {
	const {x0, x1, zBack, bottom} = SUMUR;
	const n = 4;
	const ringH = -bottom / n;
	const shown = Math.min(n, rings * n);
	return (
		<group>
			{gravel > 0.01 ? <Block min={[x0 + RING_T, bottom, zBack + RING_T]} max={[x1 - RING_T, q(bottom + 0.3 * gravel), 0]} mat={pm.gravel} sectionMat={pm.gravel} edges={false} /> : null}
			{Array.from({length: n}, (_, i) => {
				const f = Math.min(1, Math.max(0, shown - i));
				if (f <= 0) return null;
				const y0 = bottom + i * ringH;
				const drop = q((1 - f) * 1.2);
				return (
					<group key={i} position={[0, drop, 0]}>
						<Block min={[x0, y0, zBack]} max={[x0 + RING_T, y0 + ringH - 0.005, 0]} mat={m.concrete} sectionMat={m.section} />
						<Block min={[x1 - RING_T, y0, zBack]} max={[x1, y0 + ringH - 0.005, 0]} mat={m.concrete} sectionMat={m.section} />
						<Block min={[x0, y0, zBack]} max={[x1, y0 + ringH - 0.005, zBack + RING_T]} mat={m.concrete} />
					</group>
				);
			})}
			{lid > 0.01 ? (
				<group position={[0, q((1 - lid) * 0.7), 0]}>
					<Block min={[x0 - 0.04, 0.0, zBack - 0.04]} max={[x1 + 0.04, 0.1, 0]} mat={m.concrete} sectionMat={m.section} />
					<Block min={[(x0 + x1) / 2 - 0.08, 0.1, -0.5]} max={[(x0 + x1) / 2 + 0.08, 0.13, -0.3]} mat={m.steelDark} />
				</group>
			) : null}
		</group>
	);
};

export const BIOPORI_X = [2.95, 3.25];
/** Slim hole on the cut face (k = depth 0..1 of 1 m) with a small cap on the slab. */
export const Biopori: React.FC<{x: number; k: number; water: number; t: number}> = ({x, k, water, t}) => {
	if (k <= 0.01) return null;
	const d = q(1.0 * k);
	return (
		<group>
			<mesh position={[x, -d / 2, 0.003]} scale={[0.1, d, 1]} renderOrder={3}>
				<planeGeometry args={[1, 1]} />
				<meshBasicMaterial color="#2A1E14" />
			</mesh>
			<Line points={[[x - 0.05, 0, 0.004], [x - 0.05, -d, 0.004], [x + 0.05, -d, 0.004], [x + 0.05, 0, 0.004]]} color={INK} lineWidth={1.6} />
			<mesh position={[x, YARD.top + 0.01, -0.1]} castShadow>
				<cylinderGeometry args={[0.07, 0.07, 0.03, 20]} />
				<meshToonMaterial color="#8C9196" />
				<Edges threshold={15} color={INK} lineWidth={1.4} />
			</mesh>
			{water > 0.01 ? <Flow pts={[[x, YARD.top, 0.006], [x, -d + 0.05, 0.006]]} t={t} color="#5AA9DC" width={5} opacity={water} speed={1.6} dash={0.1} /> : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Door: ambang (raised threshold) + flood board in rails (S5)
// ---------------------------------------------------------------------------

export const DOOR_Z = [-2.4, -1.4] as const;
const STEP_TOP = FL - 0.02;
export const AMBANG_H = 0.18;
/** ambang 0..1 grows the threshold; board = board height above its seat (0 = seated). */
export const DoorBarrier: React.FC<{m: WM; pm: PM; ambang: number; boardY: number | null; glow: boolean}> = ({m, pm, ambang, boardY, glow}) => {
	const top = q(STEP_TOP + AMBANG_H * ambang);
	const [za, zb] = DOOR_Z;
	return (
		<group>
			{ambang > 0.01 ? <Block min={[HX1, STEP_TOP, za - 0.05]} max={[HX1 + 0.16, top, zb + 0.05]} mat={glow ? pm.concreteGreen : m.concrete} /> : null}
			{ambang > 0.5 ? (
				<>
					<Block min={[HX1, top, za - 0.11]} max={[HX1 + 0.12, top + 0.75, za - 0.05]} mat={m.steelDark} />
					<Block min={[HX1, top, zb + 0.05]} max={[HX1 + 0.12, top + 0.75, zb + 0.11]} mat={m.steelDark} />
				</>
			) : null}
			{boardY !== null ? (
				<group position={[0, q(boardY), 0]}>
					<Block min={[HX1 + 0.03, top, za - 0.09]} max={[HX1 + 0.09, top + 0.5, zb + 0.09]} mat={glow ? pm.green : pm.plate} />
					<Block min={[HX1 + 0.09, top + 0.38, (za + zb) / 2 - 0.15]} max={[HX1 + 0.13, top + 0.43, (za + zb) / 2 + 0.15]} mat={m.black} />
				</group>
			) : null}
		</group>
	);
};
export const barrierTop = () => STEP_TOP + AMBANG_H + 0.5;

/** Keset at the door + a small sandal rack (lived-in teras). */
export const Teras: React.FC<{m: WM; pm: PM; y: number}> = ({m, pm, y}) => (
	<group>
		<Block min={[HX1 + 0.18, y, -2.25]} max={[HX1 + 0.5, y + 0.012, -1.55]} mat={pm.mat} edges={false} />
		<Block min={[HX1 + 0.05, y, -0.95]} max={[HX1 + 0.35, y + 0.35, -0.45]} mat={m.timberDark} />
		<Block min={[HX1 + 0.08, y + 0.18, -0.92]} max={[HX1 + 0.32, y + 0.2, -0.48]} mat={m.timber} />
	</group>
);

// ---------------------------------------------------------------------------
// Bathroom (front-left corner) + waste pipe drawn on the cut face to the got
// ---------------------------------------------------------------------------

export const BATH = {x0: IN.x0, x1: -0.9, z0: -1.9};
export const FDRAIN: V3 = [-1.8, FL + 0.003, -0.22];
const PIPE_Z = 0.004;
/** Waste pipe on the cut: floor drain → down under the slab → along to the U-drain wall. */
export const pipePts = (lift = 0): V3[] => [
	[FDRAIN[0], FL + lift - 0.01, PIPE_Z],
	[FDRAIN[0], -0.3, PIPE_Z],
	[ROAD.drainL[0] + 0.08, -0.38, PIPE_Z],
];
export const VALVE_X = 3.95;

export const Bathroom: React.FC<{m: WM; pm: PM; fx: FX; wet: number; lid: number; okGlow: number}> = ({m, pm, fx, wet, lid, okGlow}) => {
	const tile = m.white;
	const y = FL;
	return (
		<group>
			{/* partitions (cut at z = 0) */}
			<Block min={[BATH.x1, y - 0.02, BATH.z0]} max={[BATH.x1 + 0.08, 2.2, 0]} mat={tile} sectionMat={m.brickSection} />
			<Block min={[BATH.x0, y - 0.02, BATH.z0 - 0.08]} max={[BATH.x1 + 0.08, 2.2, BATH.z0]} mat={tile} />
			{/* kloset jongkok-ish + bak */}
			<Block min={[BATH.x0 + 0.05, y, BATH.z0 + 0.05]} max={[BATH.x0 + 0.65, y + 0.7, BATH.z0 + 0.55]} mat={paint('#9CC4D2')} />
			<Block min={[-1.55, y, -1.55]} max={[-1.15, y + 0.08, -1.0]} mat={m.white} />
			{/* ember + gayung */}
			<mesh position={[-1.15, y + 0.15, -0.55]} material={pm.orange} castShadow>
				<cylinderGeometry args={[0.15, 0.12, 0.3, 20]} />
				<Edges threshold={20} color={INK} lineWidth={1.4} />
			</mesh>
			{/* floor drain (grey square) and its lid */}
			<Block min={[FDRAIN[0] - 0.08, y, FDRAIN[2] - 0.08]} max={[FDRAIN[0] + 0.08, y + 0.006, FDRAIN[2] + 0.08]} mat={m.steelDark} edges={false} />
			{lid > 0.01 ? (
				<group position={[0, q((1 - lid) * 0.5), 0]}>
					<Block min={[FDRAIN[0] - 0.1, y + 0.006, FDRAIN[2] - 0.1]} max={[FDRAIN[0] + 0.1, y + 0.03, FDRAIN[2] + 0.1]} mat={pm.green} />
				</group>
			) : null}
			{/* water on the bathroom floor (red = came back up the drain) */}
			{wet > 0.01 ? <WaterBox min={[BATH.x0, y, BATH.z0]} max={[BATH.x1, y + q(0.06 * wet) + 0.004, 0]} mat={fx.waterRed} line="#B3261E" /> : null}
			{okGlow > 0.01 ? (
				<Line
					points={[
						[BATH.x0 + 0.02, y + 0.01, 0.006],
						[BATH.x1 - 0.02, y + 0.01, 0.006],
					]}
					color="#2BB673"
					lineWidth={7}
					transparent
					opacity={okGlow}
				/>
			) : null}
		</group>
	);
};

/** Pipe body on the cut face, with water advancing (k 0..1) from `from` end; red when backflowing. */
export const PipeFace: React.FC<{t: number; lift?: number; water: number; back: boolean; blocked?: number}> = ({t, lift = 0, water, back, blocked = 0}) => {
	const pts = pipePts(lift);
	const rev = [...pts].reverse();
	const reach = back ? partial(rev, water) : partial(pts, water);
	return (
		<group>
			<Line points={pts} color={INK} lineWidth={24} />
			<Line points={pts} color="#C9CDD1" lineWidth={18} />
			{water > 0.01 ? <Flow pts={reach} t={t} color={back ? '#E5383B' : '#2C7FB8'} width={10} speed={back ? 1.6 : 1.2} dash={0.12} /> : null}
			{blocked > 0.01 ? <Flow pts={partial(rev, 0.1)} t={-t} color="#E5383B" width={10} speed={1.2} dash={0.08} opacity={blocked} /> : null}
		</group>
	);
};

/** Check valve on the pipe near the got: body pops in, flap swings shut (closed 0..1). */
export const CheckValve: React.FC<{pop: number; closed: number}> = ({pop, closed}) => {
	if (pop <= 0.01) return null;
	const x = VALVE_X;
	const y = -0.3 + ((-0.38 + 0.3) * (x - FDRAIN[0])) / (ROAD.drainL[0] + 0.08 - FDRAIN[0]);
	const s = pop;
	const ang = (1 - closed) * 1.1;
	const z = 0.006;
	return (
		<group position={[x, y, z]} scale={[s, s, 1]}>
			<mesh renderOrder={8}>
				<planeGeometry args={[0.36, 0.2]} />
				<meshBasicMaterial color="#2BB673" />
			</mesh>
			<Line points={[[-0.18, -0.1, 0.001], [0.18, -0.1, 0.001], [0.18, 0.1, 0.001], [-0.18, 0.1, 0.001], [-0.18, -0.1, 0.001]]} color={INK} lineWidth={3} />
			{/* flap hinged at the top, swings shut against the got side */}
			<Line points={[[0.06, 0.08, 0.002], [0.06 + Math.sin(ang) * 0.15, 0.08 - Math.cos(ang) * 0.15, 0.002]]} color="#FFFFFF" lineWidth={6} />
			<Line points={[[0.06, 0.08, 0.003], [0.06 + Math.sin(ang) * 0.15, 0.08 - Math.cos(ang) * 0.15, 0.003]]} color={INK} lineWidth={2} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Electrics (M7 / S7): socket on the inner right wall, cable, own fuse box
// ---------------------------------------------------------------------------

export const SOCKET_Z = -0.45;
const WALL_IN = IN.x1;
export const Socket: React.FC<{m: WM; y: number; plug: boolean}> = ({m, y, plug}) => (
	<group position={[WALL_IN, y, SOCKET_Z]}>
		<Block min={[-0.02, -0.06, -0.06]} max={[0, 0.06, 0.06]} mat={m.white} />
		{[-0.025, 0.025].map((dz) => (
			<mesh key={dz} position={[-0.021, 0, dz]} rotation={[0, Math.PI / 2, 0]}>
				<circleGeometry args={[0.009, 10]} />
				<meshBasicMaterial color="#2B2C2E" side={THREE.DoubleSide} />
			</mesh>
		))}
		{plug ? (
			<>
				<Block min={[-0.08, -0.03, -0.035]} max={[-0.022, 0.03, 0.035]} mat={m.black} />
				<Line points={[[-0.08, 0, 0], [-0.25, -0.12, 0.05], [-0.3, -y + 0.02, 0.25]]} color="#2B2C2E" lineWidth={2.5} />
			</>
		) : null}
	</group>
);

export const FUSE = {z: -0.22, y: 1.85};
export const FuseBox: React.FC<{m: WM; pm: PM; k: number; glow: boolean}> = ({m, pm, k, glow}) => {
	if (k <= 0.01) return null;
	return (
		<group position={[WALL_IN, FUSE.y, FUSE.z]} scale={[1, k, k]}>
			<Block min={[-0.06, -0.14, -0.1]} max={[0, 0.14, 0.1]} mat={m.white} />
			<Block min={[-0.065, -0.05, -0.06]} max={[-0.06, 0.05, 0.06]} mat={glow ? pm.green : m.steelDark} />
		</group>
	);
};
/** Cable route on the inner wall face: socket → up → fuse box. */
export const cablePts = (y: number): V3[] => [
	[WALL_IN - 0.003, y + 0.06, SOCKET_Z],
	[WALL_IN - 0.003, FUSE.y - 0.14, SOCKET_Z],
	[WALL_IN - 0.003, FUSE.y - 0.14, FUSE.z],
];
