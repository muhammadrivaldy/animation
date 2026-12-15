/**
 * LOCAL COPY of kit/Neighborhood.tsx for this video (the kit stays untouched). Changes:
 *   · the road, poles, across-road houses and their bushes are shifted DX = +3 m (wider front yard);
 *   · our left boundary wall sits at LOT_L, the left neighbours move 2 m left;
 *   · the bananas / bushes that stood where the tank, well and vent go are moved.
 *
 * The kampung around our lot: side road with U-drains + painted kerbs (sectioned at z = 0),
 * neighbour houses, a lapangan with goals, a musholla, PLN poles with sagging wires,
 * trees / palms / bananas / bushes, jemuran, far tree line, mountains and clouds.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Line, Outlines} from '@react-three/drei';
import {INK} from './kit/lib/ToonMaterial';
import {type V3, worldUV} from './kit/lib/geometry';
import {TEX, mulberry32} from './kit/lib/textures';
import {Block} from './kit/lib/primitives';
import {GROUND, HOUSE, ROAD_Y} from './kit/layout';
import {DX, LOT_BACK, LOT_BACK_FINAL, LOT_L, ROAD} from './spots';
import {type WM, paint, wallPaint} from './kit/mats';
import {type HouseSpec, NeighborHouse, Toren} from './kit/HouseKit';
import {Banana, Bush, CanopyTree, Cloud, Mountains, Palm, type TreeSpec, Tufts} from './kit/Nature';

// ---------------------------------------------------------------------------
// Prism helper: closed xy polygon extruded from z = zBack to z = 0 (caps = section)
// ---------------------------------------------------------------------------

export const prism = (pts: [number, number][], zBack = GROUND.zBack, z1 = 0) => {
	const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
	const g = new THREE.ExtrudeGeometry(s, {depth: z1 - zBack, bevelEnabled: false, curveSegments: 1});
	g.translate(0, 0, zBack);
	return worldUV(g, 1);
};

export const SectionPrism: React.FC<{pts: [number, number][]; mat: THREE.Material; section: THREE.Material; zBack?: number; edges?: boolean}> = ({
	pts,
	mat,
	section,
	zBack,
	edges = true,
}) => {
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const geo = useMemo(() => prism(pts, zBack), [JSON.stringify(pts), zBack]);
	return (
		<mesh geometry={geo} material={[section, mat]} receiveShadow castShadow>
			{edges ? <Edges threshold={20} color={INK} lineWidth={2} /> : null}
		</mesh>
	);
};

// ---------------------------------------------------------------------------
// Road + drains
// ---------------------------------------------------------------------------

const uDrain = (x0: number, x1: number): [number, number][] => {
	const w = 0.08;
	const top = 0.05;
	const b = ROAD_Y.drainBot;
	return [
		[x0, top],
		[x0, b],
		[x1, b],
		[x1, top],
		[x1 - w, top],
		[x1 - w, b + w],
		[x0 + w, b + w],
		[x0 + w, top],
	].reverse() as [number, number][];
};

const Road: React.FC<{m: WM}> = ({m}) => {
	const {x0, x1} = ROAD;
	const crown = 0.025;
	const mid = (x0 + x1) / 2;
	const kerbs = useMemo(() => {
		const out: {x: readonly [number, number]; z: number; black: boolean}[] = [];
		for (const k of [ROAD.kerbL, ROAD.kerbR]) for (let z = 0, i = 0; z > -40; z -= 1, i++) out.push({x: k, z, black: i % 2 === 0});
		return out;
	}, []);
	const deker = (z: number) => (
		<group key={z}>
			<Block min={[ROAD.drainL[0] - 0.02, 0.05, z - 0.6]} max={[ROAD.drainL[1] + 0.02, 0.13, z + 0.6]} mat={m.drain} />
		</group>
	);
	const far = GROUND.zBack;
	return (
		<group>
			{/* base course + asphalt (sectioned) */}
			<SectionPrism pts={[[x0, ROAD_Y.base], [x1, ROAD_Y.base], [x1, ROAD_Y.asphalt], [x0, ROAD_Y.asphalt]]} mat={m.gravel} section={m.gravel} />
			<SectionPrism pts={[[x0, ROAD_Y.asphalt], [x1, ROAD_Y.asphalt], [x1, 0], [mid, crown], [x0, 0]]} mat={m.asphalt} section={m.asphalt} />
			{/* kerbs: concrete core, painted black/white blocks on top */}
			<SectionPrism pts={[[ROAD.kerbL[0], ROAD_Y.base], [ROAD.kerbL[1], ROAD_Y.base], [ROAD.kerbL[1], 0.16], [ROAD.kerbL[0], 0.16]]} mat={m.drain} section={m.drainSection} />
			<SectionPrism pts={[[ROAD.kerbR[0], ROAD_Y.base], [ROAD.kerbR[1], ROAD_Y.base], [ROAD.kerbR[1], 0.16], [ROAD.kerbR[0], 0.16]]} mat={m.drain} section={m.drainSection} />
			{kerbs.map((k, i) => (
				<Block key={i} min={[k.x[0] - 0.005, 0.16, k.z - 1]} max={[k.x[1] + 0.005, 0.175, k.z]} mat={k.black ? m.curbBlack : m.curbWhite} edges={false} />
			))}
			{/* U-drains + water */}
			<SectionPrism pts={uDrain(ROAD.drainL[0], ROAD.drainL[1])} mat={m.drain} section={m.drainSection} />
			<SectionPrism pts={uDrain(ROAD.drainR[0], ROAD.drainR[1])} mat={m.drain} section={m.drainSection} />
			<SectionPrism pts={[[ROAD.drainL[0] + 0.08, ROAD_Y.drainBot + 0.08], [ROAD.drainL[1] - 0.08, ROAD_Y.drainBot + 0.08], [ROAD.drainL[1] - 0.08, ROAD_Y.water], [ROAD.drainL[0] + 0.08, ROAD_Y.water]]} mat={m.drainWater} section={m.drainWater} edges={false} />
			<SectionPrism pts={[[ROAD.drainR[0] + 0.08, ROAD_Y.drainBot + 0.08], [ROAD.drainR[1] - 0.08, ROAD_Y.drainBot + 0.08], [ROAD.drainR[1] - 0.08, ROAD_Y.water], [ROAD.drainR[0] + 0.08, ROAD_Y.water]]} mat={m.drainWater} section={m.drainWater} edges={false} />
			{/* plat deker to our path + neighbours' gates */}
			{[-1.9, -11.5, -19.5].map(deker)}
			{/* faded centre dashes */}
			{Array.from({length: 26}, (_, i) => (
				<Block key={i} min={[mid - 0.05, crown + 0.001, -0.6 - i * 3]} max={[mid + 0.05, crown + 0.004, -2.1 - i * 3]} mat={m.roadMark} edges={false} />
			))}
			{/* road continues to the horizon */}
			<mesh position={[mid, 0.0, far - 150]} rotation={[-Math.PI / 2, 0, 0]} material={m.asphalt} receiveShadow>
				<planeGeometry args={[x1 - x0, 300]} />
			</mesh>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Lapangan
// ---------------------------------------------------------------------------

const FIELD = {x0: -46, x1: -20, z0: -16, z1: -44};
const Field: React.FC<{m: WM}> = ({m}) => {
	const cx = (FIELD.x0 + FIELD.x1) / 2;
	const cz = (FIELD.z0 + FIELD.z1) / 2;
	const y = 0.012;
	const lines = useMemo(() => {
		const L: V3[][] = [];
		const i = 1.5;
		L.push([
			[FIELD.x0 + i, y, FIELD.z0 - i],
			[FIELD.x1 - i, y, FIELD.z0 - i],
			[FIELD.x1 - i, y, FIELD.z1 + i],
			[FIELD.x0 + i, y, FIELD.z1 + i],
			[FIELD.x0 + i, y, FIELD.z0 - i],
		]);
		L.push([[FIELD.x0 + i, y, cz], [FIELD.x1 - i, y, cz]]);
		const circ: V3[] = [];
		for (let k = 0; k <= 48; k++) circ.push([cx + Math.cos((k / 48) * Math.PI * 2) * 3, y, cz + Math.sin((k / 48) * Math.PI * 2) * 3]);
		L.push(circ);
		for (const zEnd of [FIELD.z0 - i, FIELD.z1 + i]) {
			const s = zEnd > cz ? -1 : 1;
			L.push([
				[cx - 5, y, zEnd],
				[cx - 5, y, zEnd + s * 4],
				[cx + 5, y, zEnd + s * 4],
				[cx + 5, y, zEnd],
			]);
		}
		return L;
	}, [cx, cz]);
	const goal = (z: number, s: number) => (
		<group key={z} position={[cx, 0, z]}>
			{[-1.6, 1.6].map((x) => (
				<mesh key={x} position={[x, 1.0, 0]} material={m.goal} castShadow>
					<cylinderGeometry args={[0.05, 0.05, 2.0, 8]} />
					<Outlines thickness={0.015} color={INK} />
				</mesh>
			))}
			<mesh position={[0, 2.0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.goal} castShadow>
				<cylinderGeometry args={[0.05, 0.05, 3.3, 8]} />
				<Outlines thickness={0.015} color={INK} />
			</mesh>
			<Line
				points={[
					[-1.6, 2.0, 0],
					[-1.6, 0, s * 1.2],
					[1.6, 0, s * 1.2],
					[1.6, 2.0, 0],
				]}
				color="#6F6F6A"
				lineWidth={1.5}
			/>
		</group>
	);
	return (
		<group>
			<mesh position={[cx, 0.008, cz]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} material={m.field} receiveShadow>
				<planeGeometry args={[FIELD.z0 - FIELD.z1, FIELD.x1 - FIELD.x0]} />
			</mesh>
			{lines.map((p, i) => (
				<Line key={i} points={p} color="#F7F5EE" lineWidth={2.2} />
			))}
			{goal(FIELD.z0 - 1.5, -1)}
			{goal(FIELD.z1 + 1.5, 1)}
			{/* a ball */}
			<mesh position={[cx + 2.2, 0.12, cz + 4]} material={m.white} castShadow>
				<sphereGeometry args={[0.12, 16, 12]} />
				<Outlines thickness={0.01} color={INK} />
			</mesh>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Musholla (distant landmark)
// ---------------------------------------------------------------------------

const Musholla: React.FC<{m: WM; at: V3}> = ({m, at}) => {
	const wall = wallPaint('#F2EEE3');
	const dome = paint('#3F8F6B');
	return (
		<group position={at}>
			<Block min={[-4, 0, -4]} max={[4, 3.6, 4]} mat={wall} />
			<Block min={[-4.3, 3.6, -4.3]} max={[4.3, 3.9, 4.3]} mat={m.white} />
			<mesh position={[0, 3.9, 0]} material={dome} castShadow>
				<sphereGeometry args={[2.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
				<Outlines thickness={0.05} color={INK} />
			</mesh>
			<mesh position={[0, 6.9, 0]} material={m.flowerYellow}>
				<coneGeometry args={[0.12, 0.8, 10]} />
			</mesh>
			<group position={[5.2, 0, 2]}>
				<mesh position={[0, 5, 0]} material={wall} castShadow>
					<cylinderGeometry args={[0.55, 0.65, 10, 12]} />
					<Outlines thickness={0.03} color={INK} />
				</mesh>
				<mesh position={[0, 10.6, 0]} material={dome} castShadow>
					<coneGeometry args={[0.7, 1.4, 12]} />
					<Outlines thickness={0.03} color={INK} />
				</mesh>
			</group>
			{[-2.6, 0, 2.6].map((x) => (
				<Block key={x} min={[x - 0.55, 0.4, 4]} max={[x + 0.55, 2.6, 4.04]} mat={m.frameBrown} edges />
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// PLN poles + wires
// ---------------------------------------------------------------------------

export const POLE_X = 10.55 + DX;
export const POLES = [-1.2, -13.2, -25.2, -37.2, -49.2, -61.2];
export const POLE_H = 7.5;

export const sag = (a: V3, b: V3, d: number, n = 18): V3[] =>
	Array.from({length: n + 1}, (_, i) => {
		const t = i / n;
		return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * d * t * (1 - t), a[2] + (b[2] - a[2]) * t];
	});

const Poles: React.FC<{m: WM}> = ({m}) => {
	const arms = [-0.55, 0, 0.55];
	const wires = useMemo(() => {
		const out: V3[][] = [];
		for (let i = 0; i < POLES.length - 1; i++) {
			for (const dx of arms) {
				const y = POLE_H - 0.25 + (dx === 0 ? 0.25 : 0);
				out.push(sag([POLE_X + dx, y, POLES[i]], [POLE_X + dx, y, POLES[i + 1]], 0.45 + Math.abs(dx) * 0.1));
			}
			out.push(sag([POLE_X, POLE_H - 1.6, POLES[i]], [POLE_X, POLE_H - 1.6, POLES[i + 1]], 0.6));
		}
		return out;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
	return (
		<group>
			{POLES.map((z) => (
				<group key={z} position={[POLE_X, 0, z]}>
					<mesh position={[0, POLE_H / 2, 0]} material={m.pole} castShadow>
						<cylinderGeometry args={[0.09, 0.14, POLE_H, 10]} />
						<Outlines thickness={0.02} color={INK} />
					</mesh>
					<Block min={[-0.75, POLE_H - 0.32, -0.05]} max={[0.75, POLE_H - 0.22, 0.05]} mat={m.steelDark} />
					{arms.map((dx) => (
						<mesh key={dx} position={[dx, POLE_H - 0.15, 0]} material={m.white}>
							<cylinderGeometry args={[0.03, 0.04, 0.14, 8]} />
						</mesh>
					))}
					{/* street lamp arm towards the road */}
					<Block min={[-1.3, POLE_H - 1.9, -0.03]} max={[0, POLE_H - 1.84, 0.03]} mat={m.steelDark} edges={false} />
					<Block min={[-1.5, POLE_H - 2.0, -0.1]} max={[-1.15, POLE_H - 1.88, 0.1]} mat={m.white} />
					{/* trafo on the second pole */}
					{z === POLES[1] ? <Block min={[0.12, 4.2, -0.35]} max={[0.6, 5.2, 0.35]} mat={m.steel} /> : null}
				</group>
			))}
			{wires.map((p, i) => (
				<Line key={i} points={p} color="#2A2B2D" lineWidth={1.6} />
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Jemuran (clothesline) + boundary walls
// ---------------------------------------------------------------------------

const Jemuran: React.FC<{m: WM; at: V3; len?: number}> = ({m, at, len = 3.2}) => {
	const cloths = useMemo(() => {
		const cols = ['#E36B5D', '#F2C14E', '#5E9ED6', '#F7F5F0', '#7DB87A', '#E99BB8'];
		const rnd = mulberry32(5);
		const out: {x: number; w: number; h: number; mat: THREE.Material}[] = [];
		let x = 0.25;
		let i = 0;
		while (x < len - 0.4) {
			const w = 0.35 + rnd() * 0.3;
			out.push({x: x + w / 2, w, h: 0.45 + rnd() * 0.35, mat: paint(cols[i++ % cols.length], undefined, 1, {side: THREE.DoubleSide})});
			x += w + 0.08;
		}
		return out;
	}, [len]);
	const y = 1.75;
	const droop = (x: number) => -0.12 * 4 * (x / len) * (1 - x / len);
	return (
		<group position={at}>
			{[0, len].map((x) => (
				<Block key={x} min={[x - 0.03, 0, -0.03]} max={[x + 0.03, y + 0.1, 0.03]} mat={m.steelDark} />
			))}
			<Line points={sag([0, y, 0], [len, y, 0], 0.12)} color="#3A3B3D" lineWidth={1.4} />
			{cloths.map((c, i) => (
				<mesh key={i} position={[c.x, y + droop(c.x) - c.h / 2, 0]} rotation={[0, 0.1 * (i % 2 ? 1 : -1), 0]} material={c.mat} castShadow>
					<planeGeometry args={[c.w, c.h]} />
					<Edges threshold={15} color={INK} lineWidth={1.4} />
				</mesh>
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

const HOUSES: HouseSpec[] = [
	// left neighbour, facing the section (+z)
	{at: [-11.2, 0, -4.4], w: 5.6, d: 6, color: '#EADBB4', terrace: true, fence: 1.5, toren: 'orange', dish: true, trim: '#D9CBA6'},
	{at: [-18.6, 0, -4.8], w: 5, d: 6.2, color: '#EDC6C0', fence: 1.4, ac: true, tiles: 'dark'},
	// across the road, facing the road (−x)
	{at: [14.2 + DX, 0, -4.2], rot: -Math.PI / 2, w: 6.4, d: 6.2, color: '#CFE2D7', terrace: true, fence: 1.3, ac: true, trim: '#BFD3C8'},
	{at: [14.4 + DX, 0, -13.2], rot: -Math.PI / 2, w: 5.8, d: 6.6, color: '#F1CCA6', tiles: 'dark', toren: 'blue', fence: 1.2},
	{at: [14.2 + DX, 0, -21.8], rot: -Math.PI / 2, w: 6.2, d: 6.2, color: '#DEDAF0', terrace: true, dish: true},
	{at: [14.4 + DX, 0, -30.4], rot: -Math.PI / 2, w: 6, d: 6.4, color: '#F4E2B0'},
	// back rows, facing +z
	{at: [-7.6, 0, -15.6], w: 6, d: 6, color: '#F2E3B6', terrace: true, toren: 'blue'},
	{at: [0.6, 0, -16.2], w: 6.6, d: 6, color: '#D8E6EF', dish: true, ac: true, tiles: 'dark'},
	{at: [-15.6, 0, -15.0], w: 5.2, d: 6, color: '#E6EAD8'},
	{at: [-4.6, 0, -26.5], w: 7, d: 6.4, color: '#E9E3D2', terrace: true},
	{at: [4.2, 0, -27.0], w: 6, d: 6, color: '#F0D2A8', toren: 'orange'},
	{at: [-13.0, 0, -27.5], w: 6, d: 6, color: '#D6E3DA'},
	{at: [2.0, 0, -37.5], w: 6.4, d: 6, color: '#EFDCC9', tiles: 'dark'},
	{at: [-8.0, 0, -38.5], w: 6, d: 6, color: '#F3EBC8'},
	{at: [14.6 + DX, 0, -40.0], rot: -Math.PI / 2, w: 6, d: 6, color: '#E4D2EA'},
];

const TREES: TreeSpec[] = [
	{at: [-3.2, 0, -8.6], h: 5.6, r: 2.0, seed: 3},
	{at: [-12.8, 0, -10.0], h: 6.2, r: 2.3, seed: 7, tone: 1},
	{at: [11.6 + DX, 0, -8.8], h: 5.2, r: 1.8, seed: 11, tone: 2},
	{at: [-5.0, 0, -20.6], h: 6.6, r: 2.4, seed: 13},
	{at: [18.6, 0, -17.6], h: 6.0, r: 2.2, seed: 17, tone: 1},
	{at: [5.6, 0, -21.0], h: 5.4, r: 2.0, seed: 19, tone: 2},
	{at: [-19.6, 0, -9.5], h: 5.8, r: 2.0, seed: 23},
	{at: [-17.0, 0, -45], h: 7, r: 2.6, seed: 29, tone: 1},
	{at: [-30, 0, -48], h: 7.5, r: 2.8, seed: 31},
	{at: [-44, 0, -46], h: 7, r: 2.6, seed: 37, tone: 2},
	{at: [-49, 0, -20], h: 7.2, r: 2.8, seed: 41, tone: 1},
	{at: [16.0, 0, -46], h: 6.5, r: 2.4, seed: 43},
	{at: [-2.0, 0, -48], h: 6.8, r: 2.6, seed: 47, tone: 2},
	{at: [22, 0, -36], h: 6.5, r: 2.4, seed: 53},
	{at: [-10, 0, -33], h: 6.2, r: 2.2, seed: 59, tone: 1},
];

const PALMS: {at: V3; h: number; dir: number; lean: number; seed: number}[] = [
	{at: [3.8, 0, -8.8], h: 7.2, dir: 0.2, lean: 1.1, seed: 2},
	{at: [11.4 + DX, 0, -17.4], h: 8.2, dir: 2.8, lean: 0.8, seed: 5},
	{at: [-18.6, 0, -12.6], h: 7.6, dir: 0.4, lean: 1.2, seed: 8},
	{at: [-11.6, 0, -21], h: 8.4, dir: 1.9, lean: 0.7, seed: 12},
	{at: [19.5, 0, -26], h: 7.8, dir: 3.4, lean: 1.0, seed: 15},
	{at: [-24, 0, -14], h: 8, dir: 0.9, lean: 0.9, seed: 18},
	{at: [-38, 0, -47], h: 9, dir: 0.3, lean: 0.8, seed: 21},
];

/** Far tree line behind the field and the last rows (cheap blobs, fog does the rest). */
const TreeLine: React.FC<{m: WM}> = ({m}) => {
	const specs = useMemo(() => {
		const rnd = mulberry32(99);
		const out: TreeSpec[] = [];
		for (let x = -70; x < 50; x += 4.5 + rnd() * 3) out.push({at: [x, 0, -55 - rnd() * 10], h: 6 + rnd() * 3, r: 2.2 + rnd() * 1.2, seed: 100 + out.length, tone: (out.length % 3) as 0 | 1 | 2});
		return out;
	}, []);
	return (
		<>
			{specs.map((s, i) => (
				<CanopyTree key={i} m={m} s={s} />
			))}
		</>
	);
};

/** Our front yard, house → got: a mown lawn (short rumput gajah mini, no tall tufts), a concrete kanstin along
 *  the got, a paving path to the door and a few stepping slabs, so it reads as a kept yard instead of a field. */
const YARD = {x0: HOUSE.x1 + 0.02, kerb: 0.12} as const;
const FrontYard: React.FC<{m: WM; final: boolean}> = ({m, final}) => {
	const lawn = paint('#A9D07A', TEX.grass, 1);
	const x1 = ROAD.drainL[0] - YARD.kerb;
	const back = LOT_BACK + 0.02;
	return (
		<group>
			{/* lawn (stops at the lot wall at the back) */}
			<Block min={[final ? -6.2 : YARD.x0, 0, back]} max={[x1, 0.022, 0]} mat={lawn} edges={false} />
			{/* kanstin along the got */}
			<Block min={[x1, 0, back]} max={[ROAD.drainL[0], 0.09, 0]} mat={m.concrete} edges={false} />
			{/* paving path from the road to our door */}
			<Block min={[YARD.x0, 0.0, -2.4]} max={[x1, 0.035, -1.4]} mat={m.paving} edges={false} />
			{/* low hedge strip along the kanstin, broken by the path */}
			{[-0.6, -3.2, -4.3, -5.4, -6.5, -7.6, -8.7].map((z, i) => (
				<Bush key={z} m={m} at={[x1 - 0.32, 0, z]} r={0.26} seed={40 + i} flowers={i % 3 === 0 ? 'yellow' : undefined} />
			))}
		</group>
	);
};

/** `final`: the two-storey house stands on the lot — the old toren, jemuran, back-yard plants and the back neighbour make room, the back wall moves back. */
export const Kampung: React.FC<{m: WM; final?: boolean}> = ({m, final = false}) => {
	const lotWall = wallPaint('#E6E0D3');
	return (
		<group>
			{/* far ground (beyond the sectioned block) */}
			<mesh position={[0, -0.003, GROUND.zBack - 200]} rotation={[-Math.PI / 2, 0, 0]} material={m.grass} receiveShadow>
				<planeGeometry args={[600, 400]} />
			</mesh>
			{[-1, 1].map((s) => (
				<mesh key={s} position={[s * (GROUND.x + 150), -0.003, GROUND.zBack / 2]} rotation={[-Math.PI / 2, 0, 0]} material={m.grass} receiveShadow>
					<planeGeometry args={[300, -GROUND.zBack]} />
				</mesh>
			))}
			<Road m={m} />
			<Field m={m} />
			<Musholla m={m} at={[-26, 0, -58]} />
			<Poles m={m} />
			{HOUSES.filter((h) => !(final && h.at[0] === 0.6)).map((s, i) => (
				<NeighborHouse key={i} m={m} s={s} />
			))}
			{TREES.filter((tr) => !(final && tr.at[0] === -3.2)).map((s, i) => (
				<CanopyTree key={i} m={m} s={s} />
			))}
			{PALMS.filter((pl) => !(final && pl.at[0] === 3.8)).map((p, i) => (
				<Palm key={i} m={m} at={p.at} h={p.h} dir={p.dir} lean={p.lean} seed={p.seed} />
			))}
			<TreeLine m={m} />
			{/* our lot: boundary walls (left + back), toren, jemuran, plants */}
			<Block min={[LOT_L - 0.15, 0, (final ? LOT_BACK_FINAL : LOT_BACK) - 0.15]} max={[LOT_L, 1.8, -0.01]} mat={lotWall} sectionMat={m.brickSection} />
			<Block min={[LOT_L - 0.15, 0, (final ? LOT_BACK_FINAL : LOT_BACK) - 0.15]} max={[4.4 + DX, 1.8, final ? LOT_BACK_FINAL : LOT_BACK]} mat={lotWall} />
			{final ? null : (
				<>
					<group position={[1.4, 0, -7.7]}>
						<Toren m={m} h={2.9} />
					</group>
					<Jemuran m={m} at={[-2.6, 0, -7.4]} len={2.9} />
					<Banana m={m} at={[-4.2, 0, -5.2]} seed={9} h={1.8} />
					<Bush m={m} at={[3.35, 0, -3.3]} r={0.42} seed={1} flowers="red" />
					<Bush m={m} at={[3.4, 0, -4.6]} r={0.36} seed={2} flowers="yellow" />
					<Bush m={m} at={[3.3, 0, -5.8]} r={0.4} seed={3} />
				</>
			)}
			<Banana m={m} at={[-5.7, 0, -3.4]} seed={4} h={2.4} />
			<Bush m={m} at={[-4.6, 0, final ? -12.0 : -6.2]} r={0.5} seed={5} flowers="pink" />
			<Bush m={m} at={[7.0, 0, -4.9]} r={0.35} seed={6} flowers="red" />
			<Bush m={m} at={[11.0 + DX, 0, -0.6]} r={0.45} seed={7} flowers="yellow" />
			<Bush m={m} at={[10.9 + DX, 0, -2.6]} r={0.4} seed={8} />
			<Bush m={m} at={[-7.3, 0, -0.9]} r={0.45} seed={10} flowers="pink" />
			<FrontYard m={m} final={final} />
			<Tufts
				key={final ? 'f' : 'a'}
				count={9000}
				seed={77}
				sample={(rnd) => {
					const x = -22 + rnd() * 44;
					const z = -0.1 - rnd() ** 1.4 * 30;
					if (!final && x > HOUSE.x0 - 0.2 && x < HOUSE.x1 + 0.25 && z > HOUSE.z0 - 0.2) return null;
					if (final && x > -3.6 && x < 4.0 && z > LOT_BACK_FINAL) return null;
					if (x > ROAD.drainL[0] - 0.05 && x < ROAD.drainR[1] + 0.05) return null;
					if (x > YARD.x0 - 0.3 && x < ROAD.drainL[0] && z > LOT_BACK - 0.2) return null;
					return [x, 0, z];
				}}
			/>
			{/* clouds + mountains */}
			<Mountains z={-260} x0={-420} x1={420} h={30} seed={4} mat={m.mountain} />
			<Mountains z={-200} x0={-320} x1={320} h={13} seed={9} mat={m.mountain2} />
			<Cloud at={[-30, 34, -110]} s={2.2} seed={1} />
			<Cloud at={[24, 40, -125]} s={2.6} seed={2} />
			<Cloud at={[-4, 46, -140]} s={2.0} seed={3} />
			<Cloud at={[50, 30, -100]} s={1.8} seed={4} />
		</group>
	);
};
