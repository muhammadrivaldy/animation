import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ConstructionPart, InstancedConstructionParts, type InstanceTransform, type Vec3} from '../../components/construction/ConstructionPart';
import {cChannelGeometry} from '../../components/construction/ProceduralRecipes';
import {FlowLine} from '../../components/overlays/FlowLine';
import {ACCENT, PALETTE} from '../../components/materials/ToonMaterial';
import {LEVEL, RING, member} from '../../house';
import {s, type Phases} from '../../timeline';

const RING_Y = LEVEL.wallTop + RING.h / 2;

/** Ring balok on top of every wall: front/back full length, sides between, interior half wall. */
const RING_BEAMS: {size: Vec3; position: Vec3}[] = [
	{size: [6 + RING.w, RING.h, RING.w], position: [0, RING_Y, -3]},
	{size: [RING.w, RING.h, 6 - RING.w], position: [-3, RING_Y, 0]},
	{size: [RING.w, RING.h, 3 - RING.w / 2], position: [0, RING_Y, -1.5 + RING.w / 4]},
	{size: [RING.w, RING.h, 6 - RING.w], position: [3, RING_Y, 0]},
	{size: [6 + RING.w, RING.h, RING.w], position: [0, RING_Y, 3]},
];

/*
 * Kuda-kuda baja ringan: gable truss spanning X, 30° pitch, overhang 0.4 m.
 * C75 profile exaggerated ~1.6× (0.12 × 0.055) so it reads at 1080 px.
 */
const PITCH = Math.PI / 6;
const EAVE = 3.4;
const BASE_Y = LEVEL.ringTop + 0.06;
const RIDGE_Y = BASE_Y + EAVE * Math.tan(PITCH);
const chordY = (x: number) => BASE_Y + (EAVE - Math.abs(x)) * Math.tan(PITCH);
const TRUSS_Z = [-3, -2, -1, 0, 1, 2, 3];

const trussMembers = (z: number): [Vec3, Vec3][] => {
	const q = 1.7;
	return [
		[[-EAVE, BASE_Y, z], [EAVE, BASE_Y, z]], // batang bawah
		[[-EAVE, BASE_Y, z], [0, RIDGE_Y, z]], // batang atas kiri
		[[EAVE, BASE_Y, z], [0, RIDGE_Y, z]], // batang atas kanan
		[[0, BASE_Y, z], [0, RIDGE_Y, z]], // tiang tengah
		[[-q, BASE_Y, z], [-q, chordY(-q), z]],
		[[q, BASE_Y, z], [q, chordY(q), z]],
		[[0, BASE_Y, z], [-q, chordY(-q), z]], // diagonal
		[[0, BASE_Y, z], [q, chordY(q), z]],
	];
};

/** Reng along Z on both slopes, ±33 cm apart (exaggerated section 5×3.5 cm). */
const rengLayout = (): InstanceTransform[] => {
	const out: InstanceTransform[] = [];
	const n = 11;
	for (let i = 0; i < n; i++) {
		const t = (i + 0.5) / n;
		for (const side of [1, -1]) {
			const x = side * EAVE * (1 - t);
			out.push({
				// sit on top of the chord: offset along the slope normal
				position: [x + side * 0.04, chordY(x) + 0.07, 0],
				rotation: [0, 0, -side * PITCH],
			});
		}
	}
	return out;
};

export const RingBeamAndRoof: React.FC<{p: Phases}> = ({p}) => {
	const trusses = useMemo(
		() =>
			TRUSS_Z.map((z) =>
				trussMembers(z).map(([a, b]) => {
					const m = member(a, b);
					return {...m, geometry: cChannelGeometry(m.length, 0.12, 0.055, 0.008, 0.02)};
				}),
			),
		[],
	);
	const reng = useMemo(() => rengLayout(), []);
	const rengGeo = useMemo(() => new THREE.BoxGeometry(0.05, 0.035, 6.8), []);

	const ringFrom = p.atap.from + s(0.6);
	const trussFrom = p.atap.from + s(2.2);

	return (
		<group>
			{RING_BEAMS.map((b, i) => (
				<ConstructionPart
					key={`ring-${i}`}
					size={b.size}
					position={b.position}
					drop={2}
					appearAt={ringFrom}
					index={i}
					stagger={8}
					highlight={{from: ringFrom + s(0.5), to: p.atap.from + s(4.2)}}
				/>
			))}

			{trusses.map((members, ti) =>
				members.map((m, mi) => (
					<ConstructionPart
						key={`truss-${ti}-${mi}`}
						position={m.position}
						rotation={m.rotation}
						color={PALETTE.steel}
						drop={2.5}
						appearAt={trussFrom + ti * 14}
						index={mi}
						stagger={2}
						lineWidth={1.6}
						castShadow={false}
						highlight={{from: p.atap.from + s(3.8), to: p.atap.to - s(0.4)}}
					>
						<primitive object={m.geometry} attach="geometry" />
					</ConstructionPart>
				)),
			)}

			<InstancedConstructionParts
				instances={reng}
				geometry={rengGeo}
				color={PALETTE.steel}
				appearAt={trussFrom + TRUSS_Z.length * 14 + s(0.2)}
				stagger={3}
				drop={1.2}
				outlineThickness={0.008}
				castShadow={false}
			/>

			{/* Beban atap → ring balok → kolom → sloof → pondasi */}
			<FlowLine
				points={[
					[0.15, RIDGE_Y + 0.15, 3.0],
					[1.6, chordY(1.6) + 0.15, 3.0],
					[3.05, LEVEL.ringTop + 0.1, 3.05],
					[3.05, 1.6, 3.05],
					[3.05, 0.1, 3.05],
					[3.05, -1.0, 3.05],
				]}
				color={ACCENT.active}
				from={p.atap.from + s(4.6)}
				to={p.atap.to - s(0.2)}
				beads={3}
				speed={0.03}
			/>
		</group>
	);
};
