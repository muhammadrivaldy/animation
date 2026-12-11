/**
 * "Setahun lalu": the same plot as a building site, and everything the six masalah → solusi pairs
 * happen on.
 *   · the hero column (front-right corner, cut by the section plane): rebar cage with its lap splice,
 *     bekisting + skur, beton decking, debris at the bottom, the pour, shrinkage cracks, sacking wrap;
 *   · the hebel wall beside it (with or without stek);
 *   · the floor fill under the house (loose with voids, or tamped per layer + lantai kerja), the stamper;
 *   · the rest of the site: sloof, the other columns, walls going up, props in the yard.
 * Everything is a pure function of the story time t (siteAt); no useFrame, no Math.random.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Line} from '@react-three/drei';
import {INK, getToonGradient} from './kit/lib/ToonMaterial';
import {type V3} from './kit/lib/geometry';
import {TEX, mulberry32} from './kit/lib/textures';
import {hoopGeo, merge, spaced} from './kit/lib/rebar';
import {Bar, Block, CementBags, Ember, Gerobak, RebarBundle, SpoilHeap, useMats} from './kit/lib/primitives';
import {type WM, paint} from './kit/mats';
import {FOOT, HOUSE} from './kit/layout';
import {pitHole} from './kit/SoilSection';
import {type FX, Flow, Pulse, Tape, partial} from './fx';
import {BAR, COLS, FILL, FORM_T, HEBEL, K, SHIFT, SPLICE, STEK_LEN, STEK_Y, WT, YARD} from './spots';
import {EV, SEC, type Sec, clamp01, inSec, pop, ramp, secAt, win} from './story';

const RED = '#E5383B';
const GREEN = '#2BB673';
const YELLOW = '#FFD23F';
const {x0, x1, z0} = HOUSE;
const {cx, cz, half: H} = K;

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

const ghost = (color: string, opacity: number) =>
	new THREE.MeshToonMaterial({color, gradientMap: getToonGradient(3), transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide});

export const useSiteMats = () =>
	useMemo(
		() => ({
			rebar: new THREE.MeshToonMaterial({color: '#E8641E', gradientMap: getToonGradient(3)}),
			rebarUp: new THREE.MeshToonMaterial({color: '#E8641E', gradientMap: getToonGradient(3)}),
			tie: new THREE.MeshToonMaterial({color: '#2F3134', gradientMap: getToonGradient(3)}),
			ghostGrey: ghost('#B9B3A8', 0.42),
			ghostRed: ghost(RED, 0.3),
			ghostGreen: ghost(GREEN, 0.3),
			formGhost: ghost('#D9B48A', 0.16),
			yellow: new THREE.MeshBasicMaterial({color: YELLOW, transparent: true, opacity: 0.9, depthWrite: false}),
			timber: paint('#D7A66E', () => TEX.timber(), 2),
			timberDark: paint('#B98754', () => TEX.timber(), 2),
			hebel: paint('#EFEAE1', () => TEX.concrete(), 3),
			hebelSection: paint('#E2DCCF', () => TEX.concrete(), 3),
			hebelX: ghost('#EFEAE1', 0.26),
			sack: paint('#7C6040', () => TEX.timber(), 4),
			urugLoose: paint('#C49B6C', () => TEX.sand(), 2),
			urugTight: paint('#A47C55', () => TEX.sand(), 2),
			dirt: paint('#B89670', () => TEX.humus(), 1, {offset: -1}),
			plastic: paint('#5FA8D3'),
			butt: paint('#F4F1EA'),
			buttTip: paint('#E08A3C'),
			molen: paint('#E07B2E'),
			steam: new THREE.MeshBasicMaterial({color: '#FFFFFF', transparent: true, opacity: 0.5, depthWrite: false}),
			voidMat: new THREE.MeshBasicMaterial({color: '#4A3420'}),
		}),
		[],
	);
export type SM = ReturnType<typeof useSiteMats>;

// ---------------------------------------------------------------------------
// State at story time t
// ---------------------------------------------------------------------------

type Mark = 'none' | 'red' | 'green';
export type SiteState = {
	sec: Sec;
	// cage
	cage: boolean;
	lap: number;
	dx: number;
	slip: number;
	ties: number;
	splice: Mark;
	rust: number;
	tape: number;
	// formwork + concrete
	form: number;
	decking: number[];
	gap: number;
	fill: number;
	fillMode: 'grey' | 'red' | 'green' | 'solid';
	spall: number;
	debris: boolean;
	debrisOut: number;
	// curing
	cracks: number;
	crackFade: number;
	steam: number;
	water: number;
	wrap: number;
	// wall
	wall: number;
	wallXray: boolean;
	butt: number;
	shake: number;
	joint: number;
	stek: boolean;
	stekTape: number;
	// floor
	floor: 'none' | 'loose' | 'layers';
	sink: number;
	tiles: number;
	layer1: number;
	tamp1: number;
	layer2: number;
	tamp2: number;
	lk: number;
	tape6: number;
	// site phase: 'form' (columns in bekisting), 'walls' (columns cast, walls going up), 'shell' (walls up)
	phase: 'form' | 'walls' | 'shell';
	ok: number; // green pulse start (story s), or -1
	bad: number; // red pulse start, or -1
	badAt: V3;
};

const COURSES = HEBEL.courses;

export const siteAt = (t: number): SiteState => {
	const s = secAt(t);
	const base: SiteState = {
		sec: s,
		cage: true,
		lap: SPLICE.long,
		dx: 0,
		slip: 0,
		ties: 3,
		splice: 'none',
		rust: 0,
		tape: 0,
		form: 1,
		decking: [1, 1, 1],
		gap: 0,
		fill: WT,
		fillMode: 'solid',
		spall: 0,
		debris: false,
		debrisOut: 0,
		cracks: 0,
		crackFade: 0,
		steam: 0,
		water: 0,
		wrap: 0,
		wall: 0,
		wallXray: false,
		butt: 0,
		shake: 0,
		joint: 0,
		stek: true,
		stekTape: 0,
		floor: 'none',
		sink: 0,
		tiles: 0,
		layer1: 0,
		tamp1: 0,
		layer2: 0,
		tamp2: 0,
		lk: 0,
		tape6: 0,
		phase: 'walls',
		ok: -1,
		bad: -1,
		badAt: [cx, SPLICE.y, 0.02],
	};
	switch (s) {
		case 'hook':
		case 'm1':
			return {
				...base,
				phase: 'form',
				lap: SPLICE.short,
				ties: ramp(t, EV.tie, EV.tie + 0.3),
				splice: t >= EV.short ? 'red' : 'none',
				slip: ramp(t, EV.slip[0], EV.slip[1]),
				form: 0,
				decking: [0, 0, 0],
				fill: 0,
				bad: EV.short,
			};
		case 's1': {
			const nTies = EV.ties.filter((x) => t >= x).length;
			return {
				...base,
				phase: 'form',
				lap: SPLICE.short + (SPLICE.long - SPLICE.short) * ramp(t, EV.lap[0], EV.lap[1]),
				ties: Math.max(t < EV.lap[0] ? 1 : 0, nTies),
				splice: t >= EV.okLap ? 'green' : t < EV.lap[0] ? 'red' : 'none',
				tape: ramp(t, EV.tape[0], EV.tape[0] + 0.6),
				form: 0,
				decking: [0, 0, 0],
				fill: 0,
				ok: EV.okLap,
			};
		}
		case 'm2':
			return {
				...base,
				phase: 'form',
				form: ramp(t, EV.formClose[0], EV.formClose[1]) * (1 - ramp(t, EV.rust[0] - 0.5, EV.rust[0])),
				dx: SHIFT * ramp(t, EV.shift[0], EV.shift[1]),
				decking: [0, 0, 0],
				fill: WT * ramp(t, EV.ghostFill[0], EV.ghostFill[1]),
				fillMode: t >= EV.rust[0] ? 'red' : 'grey',
				rust: ramp(t, EV.rust[0], EV.rust[1]),
				spall: ramp(t, EV.spall, EV.spall + 0.7),
				bad: EV.spall,
				badAt: [cx + H + 0.02, 1.6, cz + 0.02],
			};
		case 's2':
			return {
				...base,
				phase: 'form',
				dx: SHIFT * (1 - ramp(t, EV.center[0], EV.center[1])),
				decking: EV.decking.map((x) => pop(t, x)),
				gap: win(t, EV.gap[0], EV.gap[0] + 0.3, EV.cover[0] + 0.2, EV.cover[0] + 0.6),
				fill: WT * ramp(t, EV.cover[0], EV.cover[1]),
				fillMode: 'green',
				ok: EV.cover[1] - 0.2,
			};
		case 'm3':
			return {...base, phase: 'form', debris: true, fill: WT * ramp(t, EV.pour3[0], EV.pour3[1]), bad: EV.weak, badAt: [cx, 0.06, 0.03]};
		case 's3':
			return {...base, phase: 'form', debris: true, debrisOut: ramp(t, EV.clean[0], EV.clean[1]), fill: WT * ramp(t, EV.pour[0], EV.pour[1]), ok: EV.okClean};
		case 'm4':
			return {...base, form: 1 - ramp(t, EV.strip[0], EV.strip[1]), cracks: ramp(t, EV.shrink[0], EV.shrink[1]), steam: ramp(t, EV.heat[0], EV.heat[0] + 0.6), bad: EV.shrink[0] + 0.2, badAt: [cx, 1.5, 0.03]};
		case 's4':
			return {
				...base,
				form: 0,
				cracks: 1,
				crackFade: ramp(t, EV.days[0], EV.okCure),
				steam: 1 - ramp(t, EV.siram[0], EV.siram[1]),
				water: win(t, EV.siram[0], EV.siram[0] + 0.25, EV.wrap[1], EV.wrap[1] + 0.4),
				wrap: ramp(t, EV.wrap[0], EV.wrap[1]),
				ok: EV.okCure,
			};
		case 'm5':
			return {
				...base,
				form: 0,
				stek: false,
				wall: COURSES * ramp(t, EV.wallUp[0], EV.wallUp[1], (x) => x),
				butt: t >= EV.butt ? 1 : 0,
				shake: win(t, EV.shake[0], EV.shake[0] + 0.1, EV.shake[1] - 0.15, EV.shake[1]),
				joint: ramp(t, EV.joint[0], EV.joint[1]),
				bad: EV.joint[0] + 0.2,
				badAt: [HEBEL.x + HEBEL.t / 2 + 0.02, 1.4, HEBEL.z0 - 0.02],
			};
		case 's5':
			return {
				...base,
				form: 0,
				wall: COURSES * ramp(t, EV.stekWall[0], EV.stekWall[1], (x) => x),
				wallXray: true,
				stekTape: win(t, EV.stekCount, EV.stekCount + 0.4, EV.shake2[0] - 0.4, EV.shake2[0]),
				shake: win(t, EV.shake2[0], EV.shake2[0] + 0.1, EV.shake2[1] - 0.15, EV.shake2[1]),
				ok: EV.okStek,
			};
		case 'm6':
			return {...base, phase: 'shell', form: 0, wall: COURSES, floor: 'loose', sink: ramp(t, EV.sink[0], EV.sink[1]), tiles: ramp(t, EV.tiles[0], EV.tiles[1]), bad: EV.tiles[0] + 0.2, badAt: [0.6, 0.12, 0.05]};
		case 's6':
			return {
				...base,
				phase: 'shell',
				form: 0,
				wall: COURSES,
				floor: 'layers',
				layer1: ramp(t, EV.layer1[0], EV.layer1[1]),
				tamp1: ramp(t, EV.tamp1[0], EV.tamp1[1], (x) => x),
				tape6: win(t, EV.tape6[0], EV.tape6[0] + 0.4, EV.layer2[0] - 0.1, EV.layer2[0] + 0.2),
				layer2: ramp(t, EV.layer2[0], EV.layer2[1]),
				tamp2: ramp(t, EV.tamp2[0], EV.tamp2[1], (x) => x),
				lk: ramp(t, EV.lk[0], EV.lk[1]),
				ok: EV.okFill,
			};
		default:
			return {...base, phase: 'shell', form: 0, wall: COURSES};
	}
};

// ---------------------------------------------------------------------------
// Hero column: rebar cage
// ---------------------------------------------------------------------------

const CORNERS: [number, number][] = [
	[-1, -1],
	[1, -1],
	[1, 1],
	[-1, 1],
];
const INWARD = 0.017; // upper bars sit just inside the lower ones over the lap

const Hoops: React.FC<{mat: THREE.Material}> = ({mat}) => {
	const geo = useMemo(() => merge(spaced(0.08, WT - 0.08, 0.15).map((y) => hoopGeo([cx, y, cz], BAR.hoop + 0.01, BAR.hoop + 0.01, BAR.hoopR, 'xz'))), []);
	return <mesh geometry={geo} material={mat} castShadow />;
};

const Tie: React.FC<{at: V3; mat: THREE.Material}> = ({at, mat}) => (
	<mesh position={at} rotation={[Math.PI / 2, 0, 0]} material={mat}>
		<torusGeometry args={[0.016, 0.003, 6, 16]} />
	</mesh>
);

const Cage: React.FC<{st: SiteState; sm: SM}> = ({st, sm}) => {
	const lo = SPLICE.y - st.lap / 2;
	const hi = SPLICE.y + st.lap / 2;
	const up = st.slip * 0.22;
	sm.rebar.color.set('#E8641E').lerp(new THREE.Color('#7A3416'), st.rust);
	sm.rebarUp.color.set(st.slip > 0.01 ? RED : '#E8641E').lerp(new THREE.Color('#7A3416'), st.rust);
	const nTies = Math.round(st.ties * 3) / 3;
	const tieYs = st.lap < 0.2 ? (st.ties > 0.5 ? [SPLICE.y] : []) : [0.2, 0.5, 0.8].slice(0, Math.floor(nTies + 0.001)).map((f) => lo + f * st.lap);
	const zoneMat = st.splice === 'red' ? sm.ghostRed : st.splice === 'green' ? sm.ghostGreen : null;
	return (
		<group position={[st.dx, 0, 0]}>
			{CORNERS.map(([sx, sz]) => {
				const x = cx + sx * BAR.off;
				const z = cz + sz * BAR.off;
				const xu = x - sx * INWARD;
				const zu = z - sz * INWARD;
				return (
					<React.Fragment key={`${sx}${sz}`}>
						<Bar a={[x, -0.15, z]} b={[x, hi, z]} r={BAR.r} mat={sm.rebar} outline={0.003} />
						<Bar a={[xu, lo + up, zu]} b={[xu, WT + 0.35 + up, zu]} r={BAR.r} mat={sm.rebarUp} outline={0.003} />
						{tieYs.map((y) => (
							<Tie key={y} at={[x - sx * INWARD * 0.5, y, z - sz * INWARD * 0.5]} mat={sm.tie} />
						))}
					</React.Fragment>
				);
			})}
			<Hoops mat={sm.rebar} />
			{zoneMat ? (
				<mesh position={[cx, SPLICE.y + up / 2, cz]} material={zoneMat} renderOrder={6}>
					<boxGeometry args={[0.2, st.lap + up, 0.2]} />
					<Edges color={st.splice === 'red' ? RED : GREEN} lineWidth={3} />
				</mesh>
			) : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Hero column: bekisting, decking, concrete, debris, cracks, curing
// ---------------------------------------------------------------------------

const YOKES = [0.35, 0.95, 1.55, 2.15, 2.75];

const Formwork: React.FC<{k: number; sm: SM}> = ({k, sm}) => {
	if (k <= 0.01) return null;
	const o = (1 - k) * 0.45; // boards slide in from outside
	const yOff = (1 - k) * 0.25;
	const a = H + FORM_T;
	return (
		<group position={[0, yOff, 0]}>
			<Block min={[cx - a - o, 0, cz - a]} max={[cx - H - o, WT, cz + H]} mat={sm.timber} />
			<Block min={[cx + H + o, 0, cz - a]} max={[cx + a + o, WT, cz + H]} mat={sm.timber} />
			<Block min={[cx - H, 0, cz - a - o]} max={[cx + H, WT, cz - H - o]} mat={sm.timber} />
			{/* front board: the cut runs through it, so it shows as a ghost */}
			<mesh position={[cx, WT / 2, cz + H + FORM_T / 2 + o]} material={sm.formGhost} renderOrder={4}>
				<boxGeometry args={[2 * a, WT, FORM_T]} />
				<Edges color="#8A6440" lineWidth={1.5} />
			</mesh>
			{YOKES.map((y) => (
				<React.Fragment key={y}>
					<Block min={[cx - a - 0.05 - o, y, cz - a - 0.05]} max={[cx - a - o, y + 0.05, cz + H]} mat={sm.timberDark} />
					<Block min={[cx + a + o, y, cz - a - 0.05]} max={[cx + a + 0.05 + o, y + 0.05, cz + H]} mat={sm.timberDark} />
					<Block min={[cx - a - 0.05, y, cz - a - 0.05 - o]} max={[cx + a + 0.05, y + 0.05, cz - a - o]} mat={sm.timberDark} />
				</React.Fragment>
			))}
			{k > 0.97 ? (
				<>
					<Bar a={[cx + a + 0.05, 2.0, cz - 0.02]} b={[cx + 1.3, 0.0, cz - 0.02]} r={0.028} mat={sm.timberDark} outline={0.005} />
					<Bar a={[cx, 2.0, cz - a - 0.05]} b={[cx, 0.0, cz - 1.3]} r={0.028} mat={sm.timberDark} outline={0.005} />
				</>
			) : null}
		</group>
	);
};

/** Beton decking: little concrete spacers between the bars and the boards, three heights. */
const DECK_Y = [0.45, 1.45, 2.45];
const Decking: React.FC<{k: number[]; dx: number; mat: THREE.Material}> = ({k, dx, mat}) => (
	<group position={[dx, 0, 0]}>
		{DECK_Y.map((y, i) =>
			k[i] <= 0.01
				? null
				: CORNERS.map(([sx, sz]) => {
						const r = BAR.off + BAR.r + 0.016;
						const side = (sx + sz + 2) % 4 === 0 ? 'x' : 'z';
						const pos: V3 = side === 'x' ? [cx + sx * r, y, cz + sz * BAR.off] : [cx + sx * BAR.off, y, cz + sz * r];
						return (
							<mesh key={`${y}${sx}${sz}`} position={pos} rotation={side === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]} scale={k[i]} material={mat} castShadow>
								<cylinderGeometry args={[0.022, 0.022, 0.03, 14]} />
								<Edges threshold={20} color={INK} lineWidth={1.2} />
							</mesh>
						);
					}),
		)}
	</group>
);

const Fill: React.FC<{h: number; mode: SiteState['fillMode']; m: WM; sm: SM}> = ({h, mode, m, sm}) => {
	if (h <= 0.005) return null;
	if (mode === 'solid') return <Block min={[cx - H, 0, cz - H]} max={[cx + H, h, cz + H]} mat={m.concrete} sectionMat={m.section} />;
	const mat = mode === 'red' ? sm.ghostRed : mode === 'green' ? sm.ghostGreen : sm.ghostGrey;
	return (
		<mesh position={[cx, h / 2, cz]} material={mat} renderOrder={5}>
			<boxGeometry args={[2 * H, h, 2 * H]} />
			<Edges color={mode === 'red' ? RED : mode === 'green' ? GREEN : '#7C766C'} lineWidth={2} />
		</mesh>
	);
};

/** M2: rust stains on the +x face and concrete chunks popping off over the bars. */
const Spall: React.FC<{k: number; rust: number}> = ({k, rust}) => {
	const xf = cx + H + 0.004;
	const chunks = [
		[1.0, 0.06],
		[1.55, -0.04],
		[2.05, 0.05],
	];
	return (
		<group>
			{rust > 0.05
				? [-1, 1].map((sz) => (
						<mesh key={sz} position={[xf, 1.5, cz + sz * BAR.off]} rotation={[0, Math.PI / 2, 0]} renderOrder={7}>
							<planeGeometry args={[0.03, 2.2 * rust]} />
							<meshBasicMaterial color="#8E4A22" transparent opacity={0.85 * rust} depthWrite={false} />
						</mesh>
					))
				: null}
			{k > 0.01
				? chunks.map(([y, dz], i) => {
						const f = clamp01(k * 1.4 - i * 0.2);
						return (
							<mesh key={i} position={[xf + 0.02 + f * 0.35, y - f * f * 0.6, cz + dz]} rotation={[f * 2, f, f * 1.5]} castShadow>
								<boxGeometry args={[0.05, 0.07, 0.06]} />
								<meshToonMaterial color="#B9B3A8" gradientMap={getToonGradient(3)} />
								<Edges color={RED} lineWidth={2} />
							</mesh>
						);
					})
				: null}
			{k > 0.01 ? <Line points={partial(zig([xf, 0.8, cz + 0.06], [xf, 2.3, cz - 0.05], 12, 0.03, 2, 31), k)} color={RED} lineWidth={4} /> : null}
		</group>
	);
};

const Debris: React.FC<{out: number; sm: SM; m: WM}> = ({out, sm, m}) => {
	if (out > 0.97) return null;
	const dy = out * 3.4;
	const s = 1 - Math.max(0, out - 0.8) * 5;
	return (
		<group position={[cx * (1 - 1.8 * s), dy, cz * (1 - 1.8 * s)]} scale={[1.8 * s, 1.8 * s, 1.8 * s]}>
			<mesh position={[cx - 0.01, 0.025, cz + 0.015]} rotation={[0.2, 0.7, 0.15]} material={m.timberDark} castShadow>
				<boxGeometry args={[0.16, 0.03, 0.045]} />
				<Edges color={INK} lineWidth={1.5} />
			</mesh>
			<mesh position={[cx + 0.035, 0.018, cz - 0.04]} scale={[1.3, 0.45, 1]} material={sm.plastic}>
				<icosahedronGeometry args={[0.035, 0]} />
				<Edges color={INK} lineWidth={1.2} />
			</mesh>
			<group position={[cx - 0.045, 0.008, cz - 0.03]} rotation={[0, 0.9, Math.PI / 2]}>
				<mesh material={sm.butt}>
					<cylinderGeometry args={[0.006, 0.006, 0.03, 10]} />
				</mesh>
				<mesh position={[0, 0.018, 0]} material={sm.buttTip}>
					<cylinderGeometry args={[0.0062, 0.0062, 0.008, 10]} />
				</mesh>
			</group>
		</group>
	);
};

/** Jagged polyline from a to b (n segments), jittered across `axis` (0 = x, 2 = z) and in y. */
const zig = (a: V3, b: V3, n: number, amp: number, axis: 0 | 2, seed: number): V3[] => {
	const r = mulberry32(seed);
	return Array.from({length: n + 1}, (_, i) => {
		const f = i / n;
		const p: V3 = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
		if (i > 0 && i < n) {
			p[axis] += (r() - 0.5) * amp;
			p[1] += (r() - 0.5) * amp * 0.5;
		}
		return p;
	});
};

/** Shrinkage cracks: hairlines on the front (section) face and on the +x face. */
const SHRINK: V3[][] = (() => {
	const zf = cz + H + 0.004;
	const xf = cx + H + 0.004;
	return [
		zig([cx - 0.07, 2.6, zf], [cx + 0.04, 2.05, zf], 7, 0.04, 0, 41),
		zig([cx + 0.06, 1.9, zf], [cx - 0.05, 1.3, zf], 7, 0.04, 0, 42),
		zig([cx - 0.02, 1.1, zf], [cx + 0.07, 0.55, zf], 6, 0.04, 0, 43),
		zig([xf, 2.4, cz + 0.06], [xf, 1.75, cz - 0.07], 7, 0.04, 2, 44),
		zig([xf, 1.5, cz - 0.05], [xf, 0.9, cz + 0.07], 7, 0.04, 2, 45),
		zig([xf, 0.7, cz + 0.04], [xf, 0.2, cz - 0.05], 5, 0.04, 2, 46),
	];
})();

const Shrink: React.FC<{k: number; fade: number}> = ({k, fade}) =>
	k <= 0.01 || fade >= 0.99 ? null : (
		<>
			{SHRINK.map((pts, i) => {
				const kk = clamp01(k * 1.5 - i * 0.1);
				const p = partial(pts, kk);
				return p.length > 1 ? <Line key={i} points={p} color={RED} lineWidth={3} transparent opacity={1 - fade} /> : null;
			})}
		</>
	);

/** Heat: soft puffs rising off the column (pure function of t). */
const Steam: React.FC<{t: number; k: number; sm: SM}> = ({t, k, sm}) => {
	if (k <= 0.01) return null;
	const r = mulberry32(5);
	const puffs = Array.from({length: 9}, () => ({x: (r() - 0.5) * 0.3, z: (r() - 0.3) * 0.2, y0: 0.3 + r() * 2.4, ph: r()}));
	return (
		<>
			{puffs.map((p, i) => {
				const f = (t * 0.7 + p.ph) % 1;
				return (
					<mesh key={i} position={[cx + p.x + 0.12, p.y0 + f * 0.6, cz + p.z + 0.05]} scale={0.03 + f * 0.07} renderOrder={8}>
						<sphereGeometry args={[1, 10, 8]} />
						<meshBasicMaterial color="#FFFFFF" transparent opacity={k * 0.45 * (1 - f)} depthWrite={false} />
					</mesh>
				);
			})}
		</>
	);
};

/** Wet sacking wrapped round the column, rising from the bottom with k. */
const Wrap: React.FC<{k: number; sm: SM}> = ({k, sm}) => {
	if (k <= 0.01) return null;
	const g = H + 0.014;
	const top = 0.06 + k * (WT - 0.18);
	return (
		<group>
			<Block min={[cx - g, 0.06, cz - g]} max={[cx + g, top, cz + g]} mat={sm.sack} />
			{[0.55, 1.45, 2.35]
				.filter((y) => y < top - 0.05)
				.map((y) => (
					<Line
						key={y}
						points={[
							[cx - g - 0.004, y, cz + g + 0.004],
							[cx + g + 0.004, y, cz + g + 0.004],
							[cx + g + 0.004, y, cz - g - 0.004],
						]}
						color="#E9DFC6"
						lineWidth={3}
					/>
				))}
		</group>
	);
};

const WATER: V3[] = [
	[cx + 0.85, WT + 0.55, cz + 0.25],
	[cx + 0.35, WT + 0.25, cz + 0.1],
	[cx + 0.05, WT + 0.04, cz],
	[cx + H + 0.01, WT - 0.05, cz + 0.02],
	[cx + H + 0.015, 0.1, cz + 0.02],
];

// ---------------------------------------------------------------------------
// Hebel wall + stek
// ---------------------------------------------------------------------------

type Brick = {c: number; za: number; zb: number};
const BRICKS: Brick[] = (() => {
	const out: Brick[] = [];
	const L = HEBEL.z0 - HEBEL.z1; // 1.2
	for (let c = 0; c < COURSES; c++) {
		const cuts = c % 2 === 0 ? [0, 0.6, L] : [0, 0.3, 0.9, L];
		for (let i = 0; i < cuts.length - 1; i++) out.push({c, za: HEBEL.z0 - cuts[i], zb: HEBEL.z0 - cuts[i + 1]});
	}
	return out;
})();

const HebelWall: React.FC<{n: number; xray: boolean; sm: SM}> = ({n, xray, sm}) => {
	if (n <= 0.01) return null;
	const perCourse = (c: number) => BRICKS.filter((b) => b.c === c).length;
	const shown: React.ReactNode[] = [];
	const gap = 0.003;
	BRICKS.forEach((b, i) => {
		const within = BRICKS.slice(0, i).filter((x) => x.c === b.c).length;
		const appear = b.c + within / perCourse(b.c); // this block lands when n passes `appear`
		if (n < appear) return;
		const k = clamp01((n - appear) * 3);
		const y0 = b.c * HEBEL.course;
		const drop = (1 - k) * 0.15;
		const min: V3 = [HEBEL.x - HEBEL.t / 2, y0 + gap + drop, b.zb + gap];
		const max: V3 = [HEBEL.x + HEBEL.t / 2, y0 + HEBEL.course - gap + drop, b.za - gap];
		shown.push(
			xray ? (
				<mesh key={i} position={[(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]} material={sm.hebelX} renderOrder={5}>
					<boxGeometry args={[max[0] - min[0], max[1] - min[1], max[2] - min[2]]} />
					<Edges color="#8E887C" lineWidth={1.2} />
				</mesh>
			) : (
				<Block key={i} min={min} max={max} mat={sm.hebel} />
			),
		);
	});
	return <group>{shown}</group>;
};

const Stek: React.FC<{upTo: number; mat: THREE.Material}> = ({upTo, mat}) => (
	<>
		{STEK_Y.filter((y) => y <= upTo + 0.001).map((y) => (
			<React.Fragment key={y}>
				<Bar a={[HEBEL.x, y, cz]} b={[HEBEL.x, y, HEBEL.z0 - STEK_LEN]} r={0.005} mat={mat} outline={0.003} />
				<Bar a={[HEBEL.x, y, HEBEL.z0 - STEK_LEN]} b={[HEBEL.x, y + 0.05, HEBEL.z0 - STEK_LEN]} r={0.005} mat={mat} outline={0.003} />
			</React.Fragment>
		))}
	</>
);

const JOINT: V3[] = zig([HEBEL.x + HEBEL.t / 2 + 0.004, 0.05, HEBEL.z0 - 0.012], [HEBEL.x + HEBEL.t / 2 + 0.004, WT - 0.25, HEBEL.z0 - 0.012], 22, 0.018, 2, 61);

// ---------------------------------------------------------------------------
// Floor fill (M6 / S6) + stamper
// ---------------------------------------------------------------------------

const VOIDS = (() => {
	const r = mulberry32(71);
	return Array.from({length: 110}, () => ({x: FILL.x0 + 0.05 + r() * (FILL.x1 - FILL.x0 - 0.1), f: 0.08 + r() * 0.84, s: 0.012 + r() * 0.022}));
})();

/** Dark voids on the section face of a fill layer between y0 and y1 (k = how many / how big). */
const Voids: React.FC<{y0: number; y1: number; k: number; sm: SM; seed?: number}> = ({y0, y1, k, sm, seed = 0}) =>
	k <= 0.02 ? null : (
		<>
			{VOIDS.filter((_, i) => (i + seed) % 2 === 0).map((v, i) => (
				<mesh key={i} position={[v.x, y0 + v.f * (y1 - y0), 0.004]} scale={v.s * k} material={sm.voidMat} renderOrder={3}>
					<circleGeometry args={[1, 10]} />
				</mesh>
			))}
		</>
	);

const TILE_CRACKS: V3[][] = [
	zig([-0.6, 0.172, -0.02], [0.3, 0.172, -2.6], 10, 0.14, 0, 81),
	zig([0.9, 0.172, -0.02], [1.9, 0.172, -1.9], 8, 0.12, 0, 82),
	zig([-1.9, 0.172, -0.6], [-0.4, 0.172, -1.8], 8, 0.12, 2, 83),
];

const Floor: React.FC<{st: SiteState; m: WM; sm: SM}> = ({st, m, sm}) => {
	if (st.floor === 'none') return null;
	const fz0 = FILL.z0;
	if (st.floor === 'loose') {
		const d = 0.09 * st.sink;
		return (
			<group>
				<Block min={[FILL.x0, FILL.bottom, fz0]} max={[FILL.x1, FILL.top - d, 0]} mat={sm.urugLoose} sectionMat={sm.urugLoose} edges={false} />
				<Voids y0={FILL.bottom} y1={FILL.top - d} k={1 - st.sink * 0.6} sm={sm} />
				<group position={[0, -d, 0]}>
					<Block min={[FILL.x0, FILL.top, fz0]} max={[FILL.x1, 0.15, 0]} mat={m.concrete} sectionMat={m.section} />
					<Block min={[FILL.x0, 0.15, fz0]} max={[FILL.x1, 0.17, 0]} mat={m.keramik} sectionMat={m.white} edges={false} />
					{st.tiles > 0.01
						? TILE_CRACKS.map((pts, i) => {
								const p = partial(pts, clamp01(st.tiles * 1.4 - i * 0.2));
								return p.length > 1 ? <Line key={i} points={p} color={RED} lineWidth={4} /> : null;
							})
						: null}
				</group>
			</group>
		);
	}
	// layers
	const c1 = 0.02 * st.tamp1;
	const c2 = 0.02 * st.tamp2;
	const l1Top = FILL.mid - c1;
	const l2Top = FILL.top - c1 - c2;
	const mat1 = st.tamp1 > 0.5 ? sm.urugTight : sm.urugLoose;
	const mat2 = st.tamp2 > 0.5 ? sm.urugTight : sm.urugLoose;
	return (
		<group>
			{st.layer1 > 0.01 ? (
				<group position={[0, (1 - st.layer1) * 0.5, 0]}>
					<Block min={[FILL.x0, FILL.bottom, fz0]} max={[FILL.x1, l1Top, 0]} mat={mat1} sectionMat={mat1} edges={false} />
					<Voids y0={FILL.bottom} y1={l1Top} k={1 - st.tamp1} sm={sm} />
					<Line points={[[FILL.x0, l1Top, 0.005], [FILL.x1, l1Top, 0.005]]} color={INK} lineWidth={2} />
				</group>
			) : null}
			{st.layer2 > 0.01 ? (
				<group position={[0, (1 - st.layer2) * 0.5, 0]}>
					<Block min={[FILL.x0, l1Top, fz0]} max={[FILL.x1, l2Top, 0]} mat={mat2} sectionMat={mat2} edges={false} />
					<Voids y0={l1Top} y1={l2Top} k={1 - st.tamp2} sm={sm} seed={1} />
					<Line points={[[FILL.x0, l2Top, 0.005], [FILL.x1, l2Top, 0.005]]} color={INK} lineWidth={2} />
				</group>
			) : null}
			{st.lk > 0.01 ? <Block min={[FILL.x0, l2Top, fz0]} max={[FILL.x0 + (FILL.x1 - FILL.x0) * st.lk, l2Top + 0.05, 0]} mat={m.concrete} sectionMat={m.section} /> : null}
		</group>
	);
};

/** Tamping rammer: shoe, yellow body, engine, handle; hops while it runs. */
export const Stamper: React.FC<{at: V3; t: number; on: boolean; m: WM}> = ({at, t, on, m}) => {
	const hop = on ? 0.05 * Math.abs(Math.sin(t * Math.PI * 9)) : 0;
	return (
		<group position={[at[0], at[1] + hop, at[2]]} rotation={[0, -0.5, 0]}>
			<Block min={[-0.17, 0, -0.14]} max={[0.17, 0.04, 0.14]} mat={m.steelDark} />
			<mesh position={[0, 0.25, 0]} castShadow>
				<boxGeometry args={[0.18, 0.42, 0.16]} />
				<meshToonMaterial color="#E8B53A" gradientMap={getToonGradient(3)} />
				<Edges color={INK} lineWidth={2} />
			</mesh>
			<mesh position={[0, 0.56, -0.02]} castShadow>
				<boxGeometry args={[0.26, 0.2, 0.24]} />
				<meshToonMaterial color="#3B3E42" gradientMap={getToonGradient(3)} />
				<Edges color={INK} lineWidth={2} />
			</mesh>
			<Bar a={[-0.12, 0.6, -0.12]} b={[-0.12, 1.0, -0.45]} r={0.014} mat={m.steel} outline={0.004} />
			<Bar a={[0.12, 0.6, -0.12]} b={[0.12, 1.0, -0.45]} r={0.014} mat={m.steel} outline={0.004} />
			<Bar a={[-0.14, 1.0, -0.45]} b={[0.14, 1.0, -0.45]} r={0.016} mat={m.black} outline={0.004} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Cakar ayam under every column (same sizes as the Pondasi Cakar Ayam video, kit FOOT)
// ---------------------------------------------------------------------------

const ZF = 0.003; // section faces just in front of the soil cut so they win the depth test

/** Telapak 90 × 90 × 40 cm on sand + lantai kerja, pedestal 20 × 20 up to the sloof underside. */
export const CakarAyam: React.FC<{m: WM; cx: number; cz: number}> = ({m, cx, cz}) => {
	const {half, ped, bottom, sandTop, lkTop, plateTop, pedTop} = FOOT;
	const zc = (z: number) => Math.min(z, ZF);
	return (
		<group>
			<Block min={[cx - half - 0.1, bottom, cz - half - 0.1]} max={[cx + half + 0.1, sandTop, zc(cz + half + 0.1)]} mat={m.sand} sectionMat={m.sand} />
			<Block min={[cx - half - 0.05, sandTop, cz - half - 0.05]} max={[cx + half + 0.05, lkTop, zc(cz + half + 0.05)]} mat={m.concrete} sectionMat={m.section} />
			<Block min={[cx - half, lkTop, cz - half]} max={[cx + half, plateTop, zc(cz + half)]} mat={m.concrete} sectionMat={m.section} />
			<Block min={[cx - ped, plateTop, cz - ped]} max={[cx + ped, pedTop, zc(cz + ped)]} mat={m.concrete} sectionMat={m.section} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// The rest of the site
// ---------------------------------------------------------------------------

const Molen: React.FC<{at: V3; m: WM; sm: SM}> = ({at, m, sm}) => (
	<group position={at} rotation={[0, 0.6, 0]}>
		{[-0.35, 0.35].map((z) => (
			<mesh key={z} position={[-0.3, 0.2, z]} material={m.black} castShadow>
				<torusGeometry args={[0.16, 0.05, 10, 24]} />
			</mesh>
		))}
		<Bar a={[-0.3, 0.2, -0.4]} b={[-0.3, 0.2, 0.4]} r={0.02} mat={m.steel} />
		<Bar a={[-0.3, 0.2, 0]} b={[0.55, 0.05, 0]} r={0.03} mat={m.steel} />
		<Bar a={[0.0, 0.2, 0]} b={[0.0, 0.75, 0]} r={0.03} mat={m.steel} />
		<group position={[0.05, 0.95, 0]} rotation={[0, 0, -0.6]}>
			<mesh material={sm.molen} castShadow>
				<cylinderGeometry args={[0.24, 0.38, 0.62, 20]} />
				<Edges threshold={25} color={INK} lineWidth={2} />
			</mesh>
			<mesh position={[0, 0.32, 0]} material={m.black}>
				<cylinderGeometry args={[0.2, 0.24, 0.04, 20]} />
			</mesh>
		</group>
	</group>
);

/** Sloof, the other columns, walls going up (per phase), bare ground inside the plot, yard props. */
const SiteShell: React.FC<{st: SiteState; m: WM; sm: SM}> = ({st, m, sm}) => {
	const pm = useMats();
	const T = 0.2; // sloof 20 cm wide: flush with the 20 × 20 columns
	const z = 0.0;
	const wallTo = st.phase === 'form' ? 0 : st.phase === 'walls' ? 1.4 : WT;
	return (
		<group>
			{/* bare ground inside the plot (hidden where the floor pit is dug) */}
			{st.floor === 'none' ? <Block min={[x0 + T, -0.2, z0 + T]} max={[x1 - T, 0.004, -0.0005]} mat={sm.dirt} sectionMat={sm.dirt} edges={false} /> : null}
			{/* sloof 20/20, same width as the columns */}
			{st.floor === 'none' ? <Block min={[x0, -0.2, -T]} max={[x1, 0, z]} mat={m.concrete} sectionMat={m.section} /> : null}
			<Block min={[x0, -0.2, z0]} max={[x1, 0, z0 + T]} mat={m.concrete} />
			<Block min={[x0, -0.2, z0]} max={[x0 + T, 0, z]} mat={m.concrete} sectionMat={m.section} />
			<Block min={[x1 - T, -0.2, z0]} max={[x1, 0, z]} mat={m.concrete} sectionMat={m.section} />
			{/* cakar ayam under the hero column and every other column */}
			{[[cx, cz] as [number, number], ...COLS].map(([fx, fz]) => (
				<CakarAyam key={`f${fx}${fz}`} m={m} cx={fx} cz={fz} />
			))}
			{/* the other columns */}
			{COLS.map(([x, zc]) =>
				st.phase === 'form' ? (
					<Block key={`${x}${zc}`} min={[x - 0.12, 0, zc - 0.12]} max={[x + 0.12, WT, Math.min(0, zc + 0.12)]} mat={sm.timber} />
				) : (
					<Block key={`${x}${zc}`} min={[x - 0.1, 0, zc - 0.1]} max={[x + 0.1, WT, Math.min(0, zc + 0.1)]} mat={m.concrete} sectionMat={m.section} />
				),
			)}
			{/* walls going up (plain hebel; the hero wall is drawn block by block) */}
			{wallTo > 0 ? (
				<>
					<Block min={[x0 + 0.05, 0, z0 + 0.2]} max={[x0 + 0.15, wallTo, -0.2]} mat={sm.hebel} sectionMat={sm.hebelSection} />
					<Block min={[x0 + 0.2, 0, z0 + 0.05]} max={[x1 - 0.2, wallTo, z0 + 0.15]} mat={sm.hebel} />
					<Block min={[x1 - 0.15, 0, z0 + 0.2]} max={[x1 - 0.05, wallTo, -2.6]} mat={sm.hebel} />
				</>
			) : null}
			{/* yard */}
			<SpoilHeap m={pm} at={YARD.sand} r={0.6} h={0.45} seed={3} mat={pm.sandPile} />
			<CementBags m={pm} at={YARD.bags} />
			<Gerobak m={pm} at={YARD.gerobak} rot={1.2} />
			<RebarBundle m={pm} at={YARD.rebar} />
			<Ember m={pm} at={YARD.ember} />
			<Molen at={YARD.molen} m={m} sm={sm} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// The site at story time t
// ---------------------------------------------------------------------------

export const Proyek: React.FC<{t: number; m: WM; fx: FX}> = ({t, m, fx}) => {
	const sm = useSiteMats();
	const st = siteAt(t);
	const solid = st.fill >= WT - 0.001 && st.fillMode === 'solid';
	const shake = st.shake > 0 ? Math.sin(t * 70) * 0.012 * st.shake : 0;
	const wallH = st.wall * HEBEL.course;
	return (
		<group>
			<SiteShell st={st} m={m} sm={sm} />
			<Floor st={st} m={m} sm={sm} />
			<group position={[shake, 0, 0]}>
				{/* hero column */}
				{st.cage && !solid ? <Cage st={st} sm={sm} /> : null}
				<Decking k={st.decking} dx={st.dx} mat={m.concrete} />
				{st.debris && !solid ? <Debris out={st.debrisOut} sm={sm} m={m} /> : null}
				{st.debris && solid && st.sec === 'm3' ? <Debris out={0} sm={sm} m={m} /> : null}
				<Fill h={st.fill} mode={st.fillMode} m={m} sm={sm} />
				<Formwork k={st.form} sm={sm} />
				{st.sec === 'm2' ? <Spall k={st.spall} rust={st.rust} /> : null}
				<Shrink k={st.cracks} fade={st.crackFade} />
				<Steam t={t} k={st.steam} sm={sm} />
				<Wrap k={st.wrap} sm={sm} />
				<Flow pts={WATER} t={t} color="#4FA3E0" opacity={st.water} width={6} />
				{/* hebel wall + stek */}
				<HebelWall n={st.wall} xray={st.wallXray} sm={sm} />
				{st.stek && st.wall > 0.01 ? <Stek upTo={wallH} mat={sm.rebar} /> : null}
				{st.joint > 0.01 ? <Line points={partial(JOINT, st.joint)} color={RED} lineWidth={5} /> : null}
				{st.butt > 0 && st.joint < 0.05 ? (
					<mesh position={[HEBEL.x + HEBEL.t / 2 + 0.003, wallH / 2, HEBEL.z0 - 0.01]} rotation={[0, Math.PI / 2, 0]} material={sm.ghostRed} renderOrder={7}>
						<planeGeometry args={[0.05, Math.max(0.01, wallH)]} />
					</mesh>
				) : null}
			</group>
			{/* markers */}
			{st.tape > 0.01 ? <Tape at={[cx + 0.035, SPLICE.y - SPLICE.long / 2, cz + H + 0.03]} len={SPLICE.long} k={st.tape} fx={fx} /> : null}
			{st.gap > 0.01 ? (
				<mesh position={[cx + (BAR.off + BAR.r + H) / 2, 1.25, cz]} scale={[1, st.gap, 1]} material={sm.yellow} renderOrder={9}>
					<boxGeometry args={[H - BAR.off - BAR.r, 0.7, 0.16]} />
				</mesh>
			) : null}
			{st.stekTape > 0.01 ? <Tape at={[HEBEL.x + HEBEL.t / 2 + 0.04, STEK_Y[0], HEBEL.z0 - 0.5]} len={0.6} k={st.stekTape} fx={fx} rotY={Math.PI / 2} /> : null}
			{st.tape6 > 0.01 ? <Tape at={[0.75, FILL.bottom, 0.03]} len={0.2} k={st.tape6} fx={fx} /> : null}
			{st.bad >= 0 ? <Pulse at={st.badAt} t={t} t0={st.bad} t1={SEC[st.sec][1]} color={RED} r={0.16} /> : null}
			{st.ok >= 0 ? <Pulse at={okAt(st)} t={t} t0={st.ok} t1={SEC[st.sec][1]} color={GREEN} r={0.18} /> : null}
		</group>
	);
};

const okAt = (st: SiteState): V3 => {
	if (st.sec === 's1') return [cx, SPLICE.y, 0.12];
	if (st.sec === 's5') return [HEBEL.x + 0.1, 1.4, HEBEL.z0 - 0.2];
	if (st.sec === 's6') return [0.0, 0.05, 0.05];
	return [cx, 1.5, 0.05];
};

/** Soil carved out under the plot: the sloof trench, or the floor pit in M6/S6. */
export const siteHole = (t: number) => {
	const s = secAt(t);
	return s === 'm6' || s === 's6' ? pitHole(FILL.x0, FILL.x1, FILL.z0, FILL.bottom) : pitHole(x0, x1, z0, -0.2);
};

/** Is the site (not the finished house) on screen at story time t? */
export const siteVisible = (t: number) => t >= EV.site && t < SEC.recap[0];
export {inSec};
