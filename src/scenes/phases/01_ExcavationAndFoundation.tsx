import React from 'react';
import {Edges} from '@react-three/drei';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {ConstructionPart} from '../../components/construction/ConstructionPart';
import {CakarAyam} from '../../components/construction/ProceduralRecipes';
import {INK, PALETTE, ToonMaterial} from '../../components/materials/ToonMaterial';
import {COLUMNS, LEVEL} from '../../house';
import {s, type Phases} from '../../timeline';

const SITE = 9;

/** Ground block that is "dug" down from natural ground (y = 0) to the pit bottom. */
const SoilDig: React.FC<{from: number; to: number}> = ({from, to}) => {
	const frame = useCurrentFrame();
	const full = 0 - LEVEL.soilBottom;
	const remain = LEVEL.pitBottom - LEVEL.soilBottom;
	const h = interpolate(frame, [from, to], [full, remain], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.inOut(Easing.cubic),
	});
	return (
		<mesh position={[0, LEVEL.soilBottom + h / 2, 0]} scale={[1, h / full, 1]} receiveShadow>
			<boxGeometry args={[SITE, full, SITE]} />
			<ToonMaterial color={PALETTE.soil} />
			<Edges threshold={15} color={INK} lineWidth={2} />
		</mesh>
	);
};

/** Phase 1 + 2: galian, lantai kerja, pondasi cakar ayam (X-ray reveals the rebar). */
export const ExcavationAndFoundation: React.FC<{p: Phases}> = ({p}) => {
	const pads = COLUMNS;
	// Build order: far corner → near corner, so the close-up corner finishes last.
	const order = [...pads].sort((a, b) => a[0] + a[2] - (b[0] + b[2]));

	return (
		<group>
			<SoilDig from={p.galian.from + s(0.8)} to={p.galian.from + s(2.6)} />

			{/* Lantai kerja: beton B0 ±5 cm under every footing */}
			{order.map(([x, , z], i) => (
				<ConstructionPart
					key={`lk-${x}-${z}`}
					size={[1.0, 0.05, 1.0]}
					position={[x, LEVEL.pitBottom + 0.025, z]}
					entrance="grow"
					appearAt={p.galian.from + s(2.8)}
					index={i}
					stagger={7}
					highlight={{from: p.galian.from + s(3.2), to: p.galian.to - s(0.3)}}
				/>
			))}

			{/* Pondasi cakar ayam: footing 80×80×20 + pedestal 20×20, rebar first, then cor */}
			{order.map(([x, , z], i) => (
				<CakarAyam
					key={`ca-${x}-${z}`}
					at={[x, LEVEL.lantaiKerjaTop, z]}
					appearAt={p.cakarAyam.from + s(1.4) + i * 8}
					xrayFrom={p.cakarAyam.from + s(2.6)}
					xrayTo={p.cakarAyam.to - s(0.4)}
				/>
			))}
		</group>
	);
};
