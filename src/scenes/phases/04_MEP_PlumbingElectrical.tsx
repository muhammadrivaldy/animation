import React, {useMemo} from 'react';
import {ConstructionPart, type Vec3} from '../../components/construction/ConstructionPart';
import {FlowLine} from '../../components/overlays/FlowLine';
import {ACCENT, PALETTE} from '../../components/materials/ToonMaterial';
import {LEVEL, roundedPath} from '../../house';
import {s, type Phases} from '../../timeline';

/*
 * Pipes run inside the right wall (x = 3, z ∈ [-3, 0]).
 * Radii are exaggerated ~2× for legibility at 1080 px:
 *   air bersih PVC ¾"  (real Ø ≈ 2.7 cm) → r 0.025
 *   air kotor  PVC 4"  (real Ø ≈ 11 cm)  → r 0.06
 *   conduit listrik 20 mm               → r 0.016
 */
const WATER: Vec3[] = [
	[2.985, 3.05, -2.0],
	[2.985, 1.0, -2.0],
	[2.985, 1.0, -1.5],
];
const WASTE: Vec3[] = [
	[2.2, LEVEL.floor, -2.0],
	[2.2, -0.45, -2.0],
	[3.72, -0.48, -2.0], // kemiringan ±2% menuju septic tank
];
const CABLE: Vec3[] = [
	[3.02, 1.78, -0.6],
	[3.02, 2.75, -0.6],
	[3.02, 2.75, -2.6],
	[3.02, 1.46, -2.6],
];
const TANK = {size: [0.7, 1.0, 1.4] as Vec3, position: [4.06, LEVEL.pitBottom + 0.5, -1.5] as Vec3};

export const MEPPlumbingElectrical: React.FC<{p: Phases}> = ({p}) => {
	const water = useMemo(() => roundedPath(WATER, 0.12), []);
	const waste = useMemo(() => roundedPath(WASTE, 0.2), []);
	const cable = useMemo(() => roundedPath(CABLE, 0.1), []);

	const t0 = p.mep.from;
	const end = p.mep.to - s(0.3);

	return (
		<group>
			{/* Septic tank + tutup */}
			<ConstructionPart size={TANK.size} position={TANK.position} entrance="grow" appearAt={t0 + s(0.6)} />
			<ConstructionPart position={[TANK.position[0], TANK.position[1] + 0.53, -1.1]} entrance="pop" appearAt={t0 + s(1.0)}>
				<cylinderGeometry args={[0.18, 0.18, 0.06, 24]} />
			</ConstructionPart>

			{/* Pipa air bersih (dari tandon di atas) + kran */}
			<ConstructionPart outline="outlines" outlineThickness={0.012} color={PALETTE.plaster} entrance="drop" drop={0.8}
				appearAt={t0 + s(1.0)} highlight={{from: t0 + s(1.3), to: end, color: ACCENT.water}}>
				<tubeGeometry args={[water, 64, 0.025, 10, false]} />
			</ConstructionPart>
			<ConstructionPart position={[3.1, 1.0, -1.5]} rotation={[0, 0, Math.PI / 2]} entrance="pop" appearAt={t0 + s(1.4)}
				color={PALETTE.steel} highlight={{from: t0 + s(1.5), to: end, color: ACCENT.water}}>
				<cylinderGeometry args={[0.03, 0.03, 0.18, 16]} />
			</ConstructionPart>

			{/* Pipa air kotor → septic tank, floor drain di atasnya */}
			<ConstructionPart outline="outlines" outlineThickness={0.015} color={PALETTE.concrete} entrance="drop" drop={0.8}
				appearAt={t0 + s(1.6)} highlight={{from: t0 + s(2.0), to: end, color: ACCENT.waste}}>
				<tubeGeometry args={[waste, 64, 0.06, 14, false]} />
			</ConstructionPart>
			<ConstructionPart size={[0.2, 0.02, 0.2]} position={[2.2, LEVEL.floor + 0.01, -2.0]} color={PALETTE.steel}
				entrance="pop" appearAt={t0 + s(1.8)} />

			{/* Jalur kabel: MCB → saklar */}
			<ConstructionPart size={[0.08, 0.32, 0.24]} position={[3.08, 1.62, -0.6]} color={PALETTE.plaster}
				entrance="pop" appearAt={t0 + s(2.2)} highlight={{from: t0 + s(4.6), to: end, color: ACCENT.waste}} />
			<ConstructionPart outline="outlines" outlineThickness={0.01} color={PALETTE.steel} entrance="drop" drop={0.8}
				appearAt={t0 + s(2.4)} highlight={{from: t0 + s(4.6), to: end, color: ACCENT.waste}}>
				<tubeGeometry args={[cable, 64, 0.016, 8, false]} />
			</ConstructionPart>
			<ConstructionPart size={[0.05, 0.12, 0.09]} position={[3.06, 1.42, -2.6]} color={PALETTE.plaster}
				entrance="pop" appearAt={t0 + s(2.6)} highlight={{from: t0 + s(4.6), to: end, color: ACCENT.waste}} />

			{/* Flow indicators */}
			<FlowLine points={[[3.0, 3.5, -2.0], ...WATER.slice(1), [3.25, 1.0, -1.5]]}
				color={ACCENT.water} from={t0 + s(1.6)} to={end} beads={4} speed={0.025} />
			<FlowLine points={[...WASTE, [3.95, -0.6, -1.85]]}
				color={ACCENT.waste} from={t0 + s(2.8)} to={end} beads={3} speed={0.02} />
			<FlowLine points={CABLE.map(([x, y, z]) => [x + 0.04, y, z] as Vec3)}
				color={ACCENT.waste} from={t0 + s(4.8)} to={end} speed={0.03} lineWidth={4} />
		</group>
	);
};
