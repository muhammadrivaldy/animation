/**
 * Step 1–3 below ground: pits are dug (soil plugs clipped away), sand + lantai kerja,
 * cakar ayam cages and pour, then backfill. Front-row pits are sectioned at z = 0.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {Line, Outlines} from '@react-three/drei';
import {INK, ACCENT} from '../../components/materials/ToonMaterial';
import {type V3, FRONT_HALF, boxFromBounds, csgIntersect, csgSubtract, squareFrustum, worldUV} from '../geometry';
import {TEX, tiled} from '../textures';
import {Bar, Block, COLORS, type Mats, toon} from '../primitives';
import {BAR_OFF, BOUW, LV, PIT, PITS, type PitSpot, R13, R8, TANK, pitHalfAt} from './layout';
import {PH, s} from './timeline';
import {Drop, Grow, Pop, useAccentMat} from './anim';
import {pitCutter} from './Ground';
import {barGeo, hoopGeo, merge, spaced} from './rebar';

// ---------------------------------------------------------------------------
// Timing
// ---------------------------------------------------------------------------

const G = PH.galian.from;
const C = PH.cakar.from;
const S = PH.sloof.from;
const M = PH.mep.from;

export const T = {
	dig: (p: PitSpot) => G + s(2.0) + p.order * s(0.3),
	digDur: s(1.5),
	sand: (p: PitSpot) => G + s(6.3) + p.order * 3,
	lk: (p: PitSpot) => G + s(7.4) + p.order * 3,
	decking: C + s(1.0),
	mat: (p: PitSpot) => C + s(1.5) + p.order * 3,
	stek: (p: PitSpot) => C + s(3.4) + p.order * 3,
	plumb: [C + s(4.4), C + s(8.6)] as const,
	footing: (p: PitSpot) => C + s(7.0) + p.order * 3,
	pedestal: (p: PitSpot) => C + s(8.1) + p.order * 3,
	backfill: (p: PitSpot) => S + s(0.3) + p.order * 4,
	backfillDur: s(1.8),
	tankDig: M + s(0.2),
	tankDigDur: s(0.9),
};

// ---------------------------------------------------------------------------
// Shared: clipped plug materials & caps
// ---------------------------------------------------------------------------

const capMats = {
	humus: toon({map: tiled(TEX.humus(), 2)}),
	clay: toon({map: tiled(TEX.clay(), 2)}),
	hard: toon({map: tiled(TEX.hard(), 2)}),
};
const capMatAt = (y: number) => (y > LV.humus ? capMats.humus : y > LV.clay ? capMats.clay : capMats.hard);

const clipped = (base: THREE.Material, plane: THREE.Plane) => {
	const c = base.clone();
	c.clippingPlanes = [plane];
	c.clipShadows = true;
	return c;
};

const unitPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); // in xz, centred
const halfPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5); // z ∈ [-1, 0] after scale

const RING_FULL: V3[] = [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [-1, 0, -1]];
const RING_HALF: V3[] = [[-1, 0, 0], [-1, 0, -1], [1, 0, -1], [1, 0, 0]];
const SEG_X: V3[] = [[-1, 0, 0], [1, 0, 0]];
const ZF = 0.002;

// ---------------------------------------------------------------------------
// Pit digging
// ---------------------------------------------------------------------------

const LAYERS = [
	{top: 0, bot: LV.humus, key: 'humus' as const},
	{top: LV.humus, bot: LV.clay, key: 'clay' as const},
	{top: LV.clay, bot: LV.pitBottom, key: 'hard' as const},
];

const Dig: React.FC<{p: PitSpot; m: Mats}> = ({p, m}) => {
	const frame = useCurrentFrame();
	const {plugs, plane} = useMemo(() => {
		const pl = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
		const ps = LAYERS.map((l) => {
			const box = boxFromBounds([p.x - 2, l.bot, p.z - 2], [p.x + 2, l.top, p.front ? 0 : p.z + 2]);
			return {geo: worldUV(csgIntersect(pitCutter(p.x, p.z), box), 1), mat: clipped(m[l.key], pl)};
		});
		return {plugs: ps, plane: pl};
	}, [p, m]);

	const a = T.dig(p);
	const t = interpolate(frame, [a, a + T.digDur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
	const level = t * LV.pitBottom;
	plane.constant = level + 0.0005;
	const k = pitHalfAt(level);
	const digging = t > 0.001 && t < 0.999;
	const h0 = pitHalfAt(0);
	const cz = p.front ? 0 : p.z;

	return (
		<group>
			{t < 0.999 &&
				plugs.map((pl, i) => <mesh key={i} geometry={pl.geo} material={pl.mat} receiveShadow />)}
			{digging ? (
				<mesh
					geometry={p.front ? halfPlane : unitPlane}
					material={capMatAt(level)}
					position={[p.x, level, cz]}
					scale={[2 * k, 1, p.front ? k : 2 * k]}
					receiveShadow
				/>
			) : null}

			{/* rim + wall strata rings + the moving bottom ring */}
			{t > 0.001 ? (
				<>
					<group position={[p.x, 0.001, cz]} scale={[h0, 1, h0]}>
						<Line points={p.front ? RING_HALF : RING_FULL} color={INK} lineWidth={2} />
					</group>
					{[LV.humus, LV.clay].map((y) =>
						level < y ? (
							<group key={y} position={[p.x, y, cz]} scale={[pitHalfAt(y), 1, pitHalfAt(y)]}>
								<Line points={p.front ? RING_HALF : RING_FULL} color={INK} lineWidth={1.6} />
							</group>
						) : null,
					)}
					<group position={[p.x, level, cz]} scale={[k, 1, k]}>
						<Line points={p.front ? RING_HALF : RING_FULL} color={INK} lineWidth={2} />
					</group>
					{/* slope corners, growing with depth */}
					{(p.front ? [[-1, -1], [1, -1]] : [[-1, -1], [1, -1], [1, 1], [-1, 1]]).map(([sx, sz]) => (
						<group key={`${sx}${sz}`} position={[p.x + sx * h0, 0, cz + sz * h0]} scale={t}>
							<Line
								points={[
									[0, 0, 0],
									[sx * (PIT.bottom - PIT.top), LV.pitBottom, sz * (PIT.bottom - PIT.top)],
								]}
								color={INK}
								lineWidth={2}
							/>
						</group>
					))}
				</>
			) : null}

			{/* section face (front pits): strata across the plug, plug top, trapezoid sides */}
			{p.front ? (
				<>
					{[LV.humus, LV.clay].map((y) =>
						y < level ? (
							<group key={y} position={[p.x, y, ZF]} scale={[pitHalfAt(y), 1, 1]}>
								<Line points={SEG_X} color={INK} lineWidth={2} />
							</group>
						) : null,
					)}
					<group position={[p.x, level, ZF]} scale={[k, 1, 1]}>
						<Line points={SEG_X} color={INK} lineWidth={2} />
					</group>
					{t > 0.001
						? [-1, 1].map((sx) => (
								<group key={sx} position={[p.x + sx * h0, 0, ZF]} scale={t}>
									<Line points={[[0, 0, 0], [sx * (PIT.bottom - PIT.top), LV.pitBottom, 0]]} color={INK} lineWidth={2} />
								</group>
							))
						: null}
				</>
			) : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Septic tank hole (dug at the start of step 5)
// ---------------------------------------------------------------------------

export const TankDig: React.FC<{m: Mats}> = ({m}) => {
	const frame = useCurrentFrame();
	const {plugs, plane} = useMemo(() => {
		const pl = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
		const L = [
			{top: 0, bot: LV.grass, mat: m.grass},
			{top: LV.grass, bot: LV.humus, mat: m.humus},
			{top: LV.humus, bot: LV.clay, mat: m.clay},
			{top: LV.clay, bot: TANK.y0, mat: m.hard},
		];
		return {
			plane: pl,
			plugs: L.map((l) => ({geo: worldUV(boxFromBounds([TANK.x0, l.bot, TANK.z0], [TANK.x1, l.top, 0]), 1), mat: clipped(l.mat, pl)})),
		};
	}, [m]);
	const t = interpolate(frame, [T.tankDig, T.tankDig + T.tankDigDur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
	const level = t * TANK.y0;
	plane.constant = level + 0.0005;
	const w = TANK.x1 - TANK.x0;
	const d = -TANK.z0;
	const cx = (TANK.x0 + TANK.x1) / 2;
	return (
		<group>
			{t < 0.999 && plugs.map((pl, i) => <mesh key={i} geometry={pl.geo} material={pl.mat} receiveShadow />)}
			{t > 0.001 && t < 0.999 ? (
				<mesh geometry={halfPlane} material={capMatAt(level)} position={[cx, level, 0]} scale={[w, 1, d]} />
			) : null}
			{/* section strata across the plug */}
			{[0, LV.humus, LV.clay].map((y) =>
				y < level || (y === 0 && t < 0.001) ? <Line key={y} points={[[TANK.x0, y, ZF], [TANK.x1, y, ZF]]} color={INK} lineWidth={2} /> : null,
			)}
			{t > 0.001 ? (
				<>
					<Line points={[[TANK.x0, 0.001, 0], [TANK.x0, 0.001, TANK.z0], [TANK.x1, 0.001, TANK.z0], [TANK.x1, 0.001, 0]]} color={INK} lineWidth={2} />
					<group position={[0, 0, ZF]} scale={[1, t, 1]}>
						<Line points={[[TANK.x0, 0, 0], [TANK.x0, TANK.y0, 0]]} color={INK} lineWidth={2} />
						<Line points={[[TANK.x1, 0, 0], [TANK.x1, TANK.y0, 0]]} color={INK} lineWidth={2} />
					</group>
				</>
			) : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Cakar ayam per pit
// ---------------------------------------------------------------------------

const yMat = LV.lkTop + 0.05 + R13;

const cageGeos = (p: PitSpot) => {
	const {x, cz, front} = p;
	const offs = [-0.3, -0.15, 0, 0.15, 0.3];
	const rows = front ? [0, -0.15, -0.3] : offs.map((o) => cz + o);
	const mat = [
		...rows.map((z) => barGeo([[x - 0.36, yMat + 0.16, z], [x - 0.36, yMat, z], [x + 0.36, yMat, z], [x + 0.36, yMat + 0.16, z]], R13, 0.03)),
		...offs.map((o) => barGeo([[x + o, yMat + 2 * R13, cz - 0.37], [x + o, yMat + 2 * R13, front ? 0.003 : cz + 0.37]], R13)),
	];
	const stek: THREE.BufferGeometry[] = [];
	for (const sx of [-1, 1])
		for (const sz of [-1, 1]) {
			const bx = x + sx * BAR_OFF;
			const bz = cz + sz * BAR_OFF;
			stek.push(barGeo([[x + sx * 0.25, yMat + 4 * R13, bz], [bx, yMat + 4 * R13, bz], [bx, LV.stekTop, bz]], R13, 0.04));
		}
	for (const y of spaced(LV.footTop + 0.08, LV.stekTop - 0.06, 0.15)) stek.push(hoopGeo([x, y, cz], 0.135, 0.135, R8, 'xz'));
	return {mat: merge(mat), stek: merge(stek)};
};

const Foundation: React.FC<{p: PitSpot; m: Mats; rebar: THREE.Material}> = ({p, m, rebar}) => {
	const {x, cz, front} = p;
	const zMax = (half: number) => (front ? 0 : cz + half);
	const sec = front ? m.section : undefined;
	const sandGeo = useMemo(() => {
		const half = (y: number) => pitHalfAt(y) - 0.003;
		const g = squareFrustum([p.x, p.z], LV.pitBottom, half(LV.pitBottom), LV.sandTop, half(LV.sandTop));
		return worldUV(front ? csgSubtract(g, [FRONT_HALF]) : g, 2);
	}, [p, front]);
	const cage = useMemo(() => cageGeos(p), [p]);
	const deck: [number, number][] = front
		? [[-0.25, -0.05], [0.25, -0.05], [-0.25, -0.33], [0.25, -0.33]]
		: [[-0.25, cz - 0.25], [0.25, cz - 0.25], [-0.25, cz + 0.25], [0.25, cz + 0.25]];

	return (
		<group>
			<Grow at={T.sand(p)} y0={LV.pitBottom} dur={30}>
				<mesh geometry={sandGeo} material={m.sand} receiveShadow />
				{front ? <Line points={[[x - pitHalfAt(LV.sandTop), LV.sandTop, ZF], [x + pitHalfAt(LV.sandTop), LV.sandTop, ZF]]} color={INK} lineWidth={1.5} /> : null}
			</Grow>
			<Grow at={T.lk(p)} y0={LV.sandTop} dur={30}>
				<Block min={[x - 0.5, LV.sandTop, cz - 0.5]} max={[x + 0.5, LV.lkTop, zMax(0.5)]} mat={m.concrete} sectionMat={sec} uvScale={2} />
			</Grow>
			{deck.map(([dx, dz], i) => (
				<Pop key={i} at={T.decking + p.order * 2 + i * 3} pivot={[x + dx, LV.lkTop, dz]}>
					<Block min={[x + dx - 0.025, LV.lkTop, dz - 0.025]} max={[x + dx + 0.025, LV.lkTop + 0.05, dz + 0.025]} mat={m.concrete} />
				</Pop>
			))}
			<Drop at={T.mat(p)} h={1.2}>
				<mesh geometry={cage.mat} material={rebar} castShadow>
					<Outlines thickness={0.004} color={INK} />
				</mesh>
			</Drop>
			<Drop at={T.stek(p)} h={1.4}>
				<mesh geometry={cage.stek} material={rebar} castShadow>
					<Outlines thickness={0.004} color={INK} />
				</mesh>
			</Drop>
			<Grow at={T.footing(p)} y0={LV.lkTop} dur={40}>
				<Block min={[x - 0.4, LV.lkTop, cz - 0.4]} max={[x + 0.4, LV.footTop, zMax(0.4)]} mat={m.concrete} sectionMat={sec} uvScale={2} />
			</Grow>
			<Grow at={T.pedestal(p)} y0={LV.footTop} dur={40}>
				<Block min={[x - 0.1, LV.footTop, cz - 0.1]} max={[x + 0.1, LV.pedTop, zMax(0.1)]} mat={m.concrete} sectionMat={sec} uvScale={2} />
			</Grow>
		</group>
	);
};

/** Unting-unting on the close-up pit: string from the benang crossing down to the stek. */
const Plumb: React.FC<{m: Mats; p: PitSpot}> = ({m, p}) => (
	<Pop at={T.plumb[0]} outAt={T.plumb[1]} pivot={[p.x, BOUW.yTop, p.cz]}>
		<Bar a={[p.x, BOUW.yTop, p.cz]} b={[p.x, LV.stekTop + 0.1, p.cz]} r={0.003} mat={m.string} outline={0} cast={false} />
		<mesh position={[p.x, LV.stekTop + 0.075, p.cz]} rotation={[Math.PI, 0, 0]} material={m.steel}>
			<coneGeometry args={[0.022, 0.055, 12]} />
			<Outlines thickness={0.004} color={INK} />
		</mesh>
	</Pop>
);

// ---------------------------------------------------------------------------
// Backfill (urugan): rises inside each pit around the pedestal
// ---------------------------------------------------------------------------

const backfillMat = toon({map: tiled(TEX.clay(), 1)});
backfillMat.polygonOffsetFactor = 6;
backfillMat.polygonOffsetUnits = 6;
const backfillCap = toon({map: tiled(TEX.clay(), 2)});

const Backfill: React.FC<{p: PitSpot}> = ({p}) => {
	const frame = useCurrentFrame();
	const {geo, mat, plane} = useMemo(() => {
		const pl = new THREE.Plane(new THREE.Vector3(0, -1, 0), LV.sandTop);
		const shell = squareFrustum([p.x, p.z], LV.sandTop, pitHalfAt(LV.sandTop) - 0.002, 0, pitHalfAt(0) - 0.002);
		// No boolean around the footing (fragile): the soil overlaps it, and a larger depth
		// offset lets the concrete section faces win where they are coplanar at z = 0.
		return {geo: worldUV(p.front ? csgSubtract(shell, [FRONT_HALF]) : shell, 1), mat: clipped(backfillMat, pl), plane: pl};
	}, [p]);
	const a = T.backfill(p);
	const t = interpolate(frame, [a, a + T.backfillDur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
	const level = LV.sandTop + t * (0 - LV.sandTop);
	plane.constant = level + 0.0005;
	if (t <= 0) return null;
	const k = pitHalfAt(level);
	const cz = p.front ? 0 : p.z;
	return (
		<group>
			<mesh geometry={geo} material={mat} receiveShadow />
			{t < 0.999 ? (
				<mesh geometry={p.front ? halfPlane : unitPlane} material={backfillCap} position={[p.x, level, cz]} scale={[2 * k, 1, p.front ? k : 2 * k]} receiveShadow />
			) : null}
			{p.front ? (
				<group position={[p.x, level, ZF]} scale={[k, 1, 1]}>
					<Line points={SEG_X} color={INK} lineWidth={2} />
				</group>
			) : null}
		</group>
	);
};

// ---------------------------------------------------------------------------

export const Foundations: React.FC<{m: Mats}> = ({m}) => {
	const rebar = useAccentMat(COLORS.rebarRest, ACCENT.active, T.mat(PITS[0]) - 6, PH.cakar.to);
	const main = PITS.find((p) => p.front && p.x === 0)!;
	return (
		<group>
			{PITS.map((p) => (
				<React.Fragment key={p.order}>
					<Dig p={p} m={m} />
					<Foundation p={p} m={m} rebar={rebar} />
					<Backfill p={p} />
				</React.Fragment>
			))}
			<Plumb m={m} p={main} />
		</group>
	);
};
