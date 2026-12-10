/**
 * Site props and small effects of the renovation (world space, Pak Darmo's house at the origin):
 * ladder, genteng stack + the thrown tile that shatters, old-timber pile, baja ringan bundle, the drill
 * on the ring balok, the hollow timber Pak Joko shows, the ring balok check (green glow, a red crack
 * that gets patched) and a yellow measuring tape for "±1 meter".
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Line} from '@react-three/drei';
import {type V3} from './kit/lib/geometry';
import {Block} from './kit/lib/primitives';
import {TEX} from './kit/lib/textures';
import {HOUSE} from './kit/layout';
import {paint} from './kit/mats';
import {PropertiRenovasi} from './kit/bank/properti-renovasi';
import {TRUSS_Z} from './kit/bank/rangka-atap-baja-ringan';
import {BROKEN, KOPONG, LADDER, SPOT, WT} from './spots';
import {EV, clamp01, pop, ramp, win} from './story';

const {x0, x1, z0, wallT: T} = HOUSE;
const RED = '#FF3B30';
const GREEN = '#2BB673';
const YELLOW = '#FFD23F';

export const Ladder: React.FC = () => (
	<group position={LADDER.foot} rotation={[0, Math.PI / 2, 0]}>
		<PropertiRenovasi item="tangga" tinggi={LADDER.h} />
	</group>
);

export const Stack: React.FC<{at: V3; jumlah: number}> = ({at, jumlah}) =>
	jumlah > 0.01 ? (
		<group position={at}>
			<PropertiRenovasi item="tumpukan-genteng" jumlah={jumlah} />
		</group>
	) : null;

export const Prop: React.FC<{item: 'kayu-bekas' | 'meja-kerja' | 'ikatan-baja'; at: V3; rotY?: number; jumlah?: number}> = ({item, at, rotY = 0, jumlah = 1}) => (
	<group position={at} rotation={[0, rotY, 0]}>
		<PropertiRenovasi item={item} jumlah={jumlah} />
	</group>
);

// ---------------------------------------------------------------------------
// Tahap 2: Jefri throws a tile off the roof; it shatters red in the yard
// ---------------------------------------------------------------------------

const LAND: V3 = [3.85, 0.0, -1.15];
const SHARDS: {d: V3; r: number}[] = [
	{d: [0.22, 0, 0.12], r: 0.6},
	{d: [-0.18, 0, 0.16], r: -0.9},
	{d: [0.08, 0, -0.24], r: 1.4},
	{d: [-0.26, 0, -0.1], r: 2.2},
	{d: [0.3, 0, -0.06], r: -1.8},
];

export const ThrownTile: React.FC<{t: number}> = ({t}) => {
	const tile = useMemo(() => paint('#FFFFFF', () => TEX.genteng(), 1), []);
	const red = useMemo(() => paint(RED), []);
	const [a, b] = EV.throwTile;
	if (t < a) return null;
	const from: V3 = [SPOT.genteng.jefri[0] + 0.25, SPOT.genteng.jefri[1] + 0.9, SPOT.genteng.jefri[2]];
	if (t < b) {
		const k = (t - a) / (b - a);
		const p: V3 = [from[0] + (LAND[0] - from[0]) * k, from[1] + (LAND[1] - from[1]) * k + 1.2 * Math.sin(Math.PI * k), from[2] + (LAND[2] - from[2]) * k];
		return (
			<group position={p} rotation={[k * 7, k * 3, k * 5]}>
				<Block min={[-0.15, -0.012, -0.2]} max={[0.15, 0.012, 0.2]} mat={tile} />
			</group>
		);
	}
	// shards scatter, stay red, then get swept to the broken pile ("yang pecah dipisah")
	const burst = ramp(t, b, b + 0.25, (x) => 1 - (1 - x) * (1 - x));
	const sweep = ramp(t, 54.9, 55.6);
	return (
		<group>
			{SHARDS.map((s, i) => {
				const at: V3 = [LAND[0] + s.d[0] * burst, 0.02, LAND[2] + s.d[2] * burst];
				const p: V3 = [at[0] + (BROKEN[0] + s.d[0] * 0.4 - at[0]) * sweep, 0.02, at[2] + (BROKEN[2] + s.d[2] * 0.4 - at[2]) * sweep];
				return (
					<group key={i} position={p} rotation={[0, s.r, 0]}>
						<Block min={[-0.08, 0, -0.06]} max={[0.08, 0.02, 0.06]} mat={red} />
					</group>
				);
			})}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Tahap 3: the hollow timber Pak Joko holds up
// ---------------------------------------------------------------------------

export const Kopong: React.FC<{t: number}> = ({t}) => {
	const k = pop(t, 65.1);
	if (k <= 0.01) return null;
	return (
		<group position={KOPONG} rotation={[0.15, 0.35, 0]} scale={1.7 * k}>
			<group position={[0, 0, 0.3]}>
				<PropertiRenovasi item="kayu-kopong" />
			</group>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Tahap 4: ring balok check + angkur drilling
// ---------------------------------------------------------------------------

const glowMat = (color: string) => new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.6, depthWrite: false});

export const RingCheck: React.FC<{t: number}> = ({t}) => {
	const green = useMemo(() => glowMat(GREEN), []);
	const red = useMemo(() => glowMat(RED), []);
	const glow = win(t, EV.ringGlow[0], EV.ringGlow[1], EV.crack[0] - 0.2, EV.crack[0] + 0.2) + win(t, EV.patch[0], EV.patch[1], EV.angkur[0] - 0.3, EV.angkur[0]);
	const crack = ramp(t, EV.crack[0], EV.crack[1]) * (1 - ramp(t, EV.patch[0], EV.patch[0] + 0.3));
	const patched = ramp(t, EV.patch[0], EV.patch[1]);
	green.opacity = 0.6 * clamp01(glow);
	red.opacity = 0.75 * crack;
	const e = 0.012;
	const y0 = WT - 0.15 - e;
	const y1 = WT + e;
	const spot = -3.6;
	return (
		<group>
			{glow > 0.01 ? (
				<>
					<Block min={[x0 - e, y0, z0 - e]} max={[x0 + T + e, y1, e]} mat={green} edges={false} />
					<Block min={[x1 - T - e, y0, z0 - e]} max={[x1 + e, y1, e]} mat={green} edges={false} />
					<Block min={[x0 + T, y0, z0 - e]} max={[x1 - T, y1, z0 + T + e]} mat={green} edges={false} />
				</>
			) : null}
			{crack > 0.01 ? <Block min={[x0 - 2 * e, y0, spot - 0.35]} max={[x0 + T + 2 * e, y1 + 0.01, spot + 0.35]} mat={red} edges={false} /> : null}
			{crack > 0.01 ? (
				<Line
					points={[
						[x0 + T / 2, WT + 0.02, spot - 0.3],
						[x0 + T / 2 + 0.03, WT + 0.02, spot - 0.1],
						[x0 + T / 2 - 0.03, WT + 0.02, spot + 0.05],
						[x0 + T / 2 + 0.02, WT + 0.02, spot + 0.3],
					]}
					color="#1E1E1E"
					lineWidth={3}
				/>
			) : null}
			{patched > 0.01 ? <Block min={[x0 - 0.005, WT - 0.15, spot - 0.32 * patched]} max={[x0 + T + 0.005, WT + 0.005, spot + 0.32 * patched]} mat={paint('#BFC3C4')} /> : null}
		</group>
	);
};

/** Drill boring the angkur hole on the right wall at the middle truss, bit pointing down. */
export const Drill: React.FC<{t: number}> = ({t}) => {
	const on = win(t, EV.angkur[0] - 0.4, EV.angkur[0], EV.angkur[1] + 0.2, EV.angkur[1] + 0.5);
	if (on <= 0.01) return null;
	const target: V3 = [x1 - T / 2, WT, TRUSS_Z[3] + 0.1];
	const push = 0.04 * ramp(t, EV.angkur[0], EV.angkur[0] + 0.8);
	return (
		<group position={[target[0], target[1] + 0.405 - push + (1 - on) * 0.4, target[2] - 0.225]} rotation={[Math.PI / 2, 0, 0]}>
			<PropertiRenovasi item="bor" putar={t * 1.5} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Tahap 5: yellow tape between two trusses ("sekitar satu meter")
// ---------------------------------------------------------------------------

export const TrussTape: React.FC<{t: number}> = ({t}) => {
	const k = win(t, EV.jarak[0], EV.jarak[0] + 0.5, EV.jarak[1] + 0.6, EV.jarak[1] + 0.9);
	if (k <= 0.01) return null;
	const za = TRUSS_Z[4];
	const zb = za + (TRUSS_Z[5] - za) * ramp(t, EV.jarak[0], EV.jarak[0] + 0.5);
	const y = WT + 0.55;
	const x = 0.15;
	return (
		<group>
			<Line points={[[x, y, za], [x, y, zb]]} color={YELLOW} lineWidth={12} transparent opacity={k} depthTest={false} renderOrder={10} />
			<Line points={[[x, y - 0.15, za], [x, y + 0.15, za]]} color={YELLOW} lineWidth={9} transparent opacity={k} depthTest={false} renderOrder={10} />
			<Line points={[[x, y - 0.15, zb], [x, y + 0.15, zb]]} color={YELLOW} lineWidth={9} transparent opacity={k} depthTest={false} renderOrder={10} />
		</group>
	);
};
