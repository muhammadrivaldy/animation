/**
 * Step 5: pipa air bersih (back wall), jalur kabel + MCB (interior wall),
 * pipa air kotor under the floor into a sectioned septic tank.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Outlines} from '@react-three/drei';
import {ACCENT, INK} from '../../components/materials/ToonMaterial';
import {FlowLine} from '../../components/overlays/FlowLine';
import {type V3} from '../geometry';
import {Block, type Mats, toon} from '../primitives';
import {TANK} from './layout';
import {PH, s} from './timeline';
import {Grow, Pop, useAccentMat} from './anim';
import {TankDig} from './Foundations';
import {barGeo} from './rebar';

const M = PH.mep.from;
const END = PH.mep.to;

export const MEP_AT = {
	tank: M + s(1.2),
	water: M + s(1.6),
	cable: M + s(2.4),
	waste: M + s(3.2),
	flowWater: M + s(2.4),
	flowCable: M + s(3.2),
	flowWaste: M + s(4.2),
};

// Clean water: from the PDAM line behind the house, up the back wall, branch to a kran.
const WATER_MAIN: V3[] = [[2.4, -0.35, -7.6], [2.4, -0.35, -5.93], [2.4, 1.65, -5.93]];
const WATER_BRANCH: V3[] = [[2.4, 1.0, -5.93], [1.0, 1.0, -5.93]];
// Electrical conduits on the interior wall (x = 0, room side)
const MCB: V3 = [0.09, 1.75, -3.6];
const CABLE_A: V3[] = [[0.05, 1.89, -3.6], [0.05, 2.75, -3.6], [0.05, 2.75, -5.3], [0.05, 1.41, -5.3]];
const CABLE_B: V3[] = [[0.05, 1.61, -3.6], [0.05, 0.42, -3.6], [0.05, 0.42, -4.55]];
// Waste: floor drain → under the floor → septic tank inlet (T down into chamber 1)
export const DRAIN: V3 = [1.5, 0.0, -4.4];
const WASTE: V3[] = [[1.5, 0.02, -4.4], [1.5, -0.42, -4.4], [1.5, -0.42, -0.4], [4.62, -0.45, -0.4], [4.62, -0.85, -0.4]];
const OUTLET: V3[] = [[5.36, -0.98, -0.4], [5.36, -0.72, -0.4], [5.85, -0.72, -0.4]];

const off = (pts: V3[], d: V3): V3[] => pts.map((p) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]]);
const F_WATER = off(WATER_MAIN, [0, 0, 0.05]);
const F_BRANCH = off(WATER_BRANCH, [0, 0, 0.05]);
const F_CABLE_A = off(CABLE_A, [0.04, 0, 0]);
const F_CABLE_B = off(CABLE_B, [0.04, 0, 0]);
const F_WASTE = off(WASTE, [0, 0.06, 0.05]);

const Pipe: React.FC<{pts: V3[]; r: number; mat: THREE.Material; bend?: number; outline?: number}> = ({pts, r, mat, bend = 0.06, outline = 0.006}) => {
	const geo = useMemo(() => barGeo(pts, r, bend), [pts, r, bend]);
	return (
		<mesh geometry={geo} material={mat} castShadow>
			<Outlines thickness={outline} color={INK} />
		</mesh>
	);
};

const SepticTank: React.FC<{m: Mats; waste: THREE.Material}> = ({m, waste}) => {
	const mats = useMemo(
		() => ({
			sludge: toon({color: '#5E5140'}),
			liquid1: toon({color: '#7E7652'}),
			liquid2: toon({color: '#93A07A'}),
		}),
		[],
	);
	const e = 0.003;
	const t = 0.08;
	const {x0, x1, z0, y0} = TANK;
	const top = -0.1;
	const px = (x0 + x1) / 2;
	return (
		<Grow at={MEP_AT.tank} y0={y0} dur={40}>
			<group>
				<Block min={[x0 + e, y0 + e, z0 + e]} max={[x1 - e, top, z0 + e + t]} mat={m.concrete} uvScale={2} />
				<Block min={[x0 + e, y0 + e, z0 + e]} max={[x0 + e + t, top, 0]} mat={m.concrete} sectionMat={m.section} uvScale={2} />
				<Block min={[x1 - e - t, y0 + e, z0 + e]} max={[x1 - e, top, 0]} mat={m.concrete} sectionMat={m.section} uvScale={2} />
				<Block min={[x0 + e, y0 + e, z0 + e]} max={[x1 - e, y0 + e + t, 0]} mat={m.concrete} sectionMat={m.section} uvScale={2} />
				<Block min={[px - 0.04, y0 + e + t, z0 + e + t]} max={[px + 0.04, -0.4, 0]} mat={m.concrete} sectionMat={m.section} uvScale={2} />
				<Block min={[x0 + e, top, z0 + e]} max={[x1 - e, -0.004, 0]} mat={m.concrete} sectionMat={m.section} uvScale={2} />
				{/* isi: lumpur + air (chamber 1), air lebih jernih (chamber 2) */}
				<Block min={[x0 + e + t, y0 + e + t, z0 + e + t]} max={[px - 0.04, y0 + 0.24, -0.001]} mat={mats.sludge} />
				<Block min={[x0 + e + t, y0 + 0.24, z0 + e + t]} max={[px - 0.04, -0.62, -0.001]} mat={mats.liquid1} />
				<Block min={[px + 0.04, y0 + e + t, z0 + e + t]} max={[x1 - e - t, -0.68, -0.001]} mat={mats.liquid2} />
				<Pipe pts={OUTLET} r={0.04} mat={waste} bend={0.06} />
			</group>
		</Grow>
	);
};

const Fixtures: React.FC<{m: Mats}> = ({m}) => {
	const white = useMemo(() => toon({color: '#F3F1EB'}), []);
	const dark = useMemo(() => toon({color: '#4A4D52'}), []);
	return (
		<>
			{/* kran + shower */}
			<Pop at={MEP_AT.water + s(1.0)} pivot={[1.0, 1.0, -5.9]}>
				<mesh position={[1.0, 1.0, -5.86]} rotation={[Math.PI / 2, 0, 0]} material={m.steel}>
					<cylinderGeometry args={[0.018, 0.018, 0.1, 12]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
				<mesh position={[1.0, 1.04, -5.85]} material={m.steel}>
					<boxGeometry args={[0.08, 0.025, 0.025]} />
					<Edges threshold={15} color={INK} />
				</mesh>
			</Pop>
			<Pop at={MEP_AT.water + s(1.2)} pivot={[2.4, 1.65, -5.9]}>
				<mesh position={[2.4, 1.66, -5.84]} rotation={[Math.PI / 2.6, 0, 0]} material={m.steel}>
					<cylinderGeometry args={[0.06, 0.02, 0.06, 16]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
			</Pop>
			{/* MCB box, saklar, stopkontak */}
			<Pop at={MEP_AT.cable - s(0.2)} pivot={MCB}>
				<mesh position={MCB} material={white} castShadow>
					<boxGeometry args={[0.08, 0.28, 0.2]} />
					<Edges threshold={15} color={INK} lineWidth={2} />
				</mesh>
				{[-0.06, -0.02, 0.02, 0.06].map((z) => (
					<mesh key={z} position={[MCB[0] + 0.045, MCB[1] + 0.02, MCB[2] + z]} material={dark}>
						<boxGeometry args={[0.012, 0.05, 0.025]} />
					</mesh>
				))}
			</Pop>
			{[
				[0.06, 1.35, -5.3],
				[0.06, 0.42, -4.6],
			].map((p, i) => (
				<Pop key={i} at={MEP_AT.cable + s(0.8) + i * 6} pivot={p as V3}>
					<mesh position={p as V3} material={white}>
						<boxGeometry args={[0.02, 0.11, 0.08]} />
						<Edges threshold={15} color={INK} lineWidth={1.8} />
					</mesh>
				</Pop>
			))}
			{/* floor drain */}
			<Pop at={MEP_AT.waste} pivot={DRAIN}>
				<mesh position={[DRAIN[0], 0.012, DRAIN[2]]} material={m.steel}>
					<cylinderGeometry args={[0.08, 0.08, 0.012, 20]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
			</Pop>
		</>
	);
};

export const MEP: React.FC<{m: Mats}> = ({m}) => {
	const water = useAccentMat('#D9DCDF', ACCENT.water, MEP_AT.water, END);
	const cable = useAccentMat('#ECEAE4', ACCENT.highlight, MEP_AT.cable, END);
	const waste = useAccentMat('#9DA1A6', ACCENT.waste, MEP_AT.waste, END);
	return (
		<group>
			<TankDig m={m} />
			<SepticTank m={m} waste={waste} />
			<Grow at={MEP_AT.water} y0={-0.4} dur={40}>
				<Pipe pts={WATER_MAIN} r={0.016} mat={water} />
				<Pipe pts={WATER_BRANCH} r={0.016} mat={water} />
			</Grow>
			<Grow at={MEP_AT.cable} y0={0.3} dur={36}>
				<Pipe pts={CABLE_A} r={0.011} mat={cable} bend={0.05} outline={0.004} />
				<Pipe pts={CABLE_B} r={0.011} mat={cable} bend={0.05} outline={0.004} />
			</Grow>
			<Grow at={MEP_AT.waste} y0={-0.9} dur={40}>
				<Pipe pts={WASTE} r={0.05} mat={waste} bend={0.12} />
			</Grow>
			<Fixtures m={m} />
			<FlowLine points={F_WATER} color={ACCENT.water} from={MEP_AT.flowWater} to={END} speed={0.02} lineWidth={6} beads={3} />
			<FlowLine points={F_BRANCH} color={ACCENT.water} from={MEP_AT.flowWater + s(0.6)} to={END} speed={0.02} lineWidth={6} beads={2} />
			<FlowLine points={F_CABLE_A} color="#F2A900" from={MEP_AT.flowCable} to={END} speed={0.02} lineWidth={5} />
			<FlowLine points={F_CABLE_B} color="#F2A900" from={MEP_AT.flowCable + s(0.3)} to={END} speed={0.02} lineWidth={5} />
			<FlowLine points={F_WASTE} color={ACCENT.waste} from={MEP_AT.flowWaste} to={END} speed={0.025} lineWidth={7} beads={4} drawFrames={45} />
		</group>
	);
};
