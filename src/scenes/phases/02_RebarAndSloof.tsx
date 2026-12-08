import React from 'react';
import {ConstructionPart, type Vec3} from '../../components/construction/ConstructionPart';
import {FlowLine} from '../../components/overlays/FlowLine';
import {ACCENT} from '../../components/materials/ToonMaterial';
import {GRID, LEVEL, SLOOF} from '../../house';
import {s, type Phases} from '../../timeline';

/**
 * Balok sloof 15×20 cm on the 3×3 grid. Beams along X run full length;
 * beams along Z fill between them (no overlapping coplanar faces).
 */
const sloofBeams = (): {size: Vec3; position: Vec3}[] => {
	const y = LEVEL.sloofBottom + SLOOF.h / 2;
	const full = 6 + SLOOF.w;
	const xBeams = GRID.map((z) => ({size: [full, SLOOF.h, SLOOF.w] as Vec3, position: [0, y, z] as Vec3}));
	const seg = 3 - SLOOF.w;
	const zBeams = GRID.flatMap((x) =>
		[-1.5, 1.5].map((zc) => ({size: [SLOOF.w, SLOOF.h, seg] as Vec3, position: [x, y, zc] as Vec3})),
	);
	// far → near build order
	return [...xBeams, ...zBeams].sort((a, b) => a.position[0] + a.position[2] - (b.position[0] + b.position[2]));
};

const BEAMS = sloofBeams();

export const RebarAndSloof: React.FC<{p: Phases}> = ({p}) => (
	<group>
		{BEAMS.map((b, i) => (
			<ConstructionPart
				key={i}
				size={b.size}
				position={b.position}
				entrance="drop"
				drop={2}
				appearAt={p.sloof.from + s(0.8)}
				index={i}
				stagger={6}
				highlight={{from: p.sloof.from + s(1.6), to: p.sloof.to - s(0.3)}}
			/>
		))}

		{/* Distribusi beban: along the front sloof, down into the cakar ayam */}
		<FlowLine
			points={[
				[-2.6, 0.45, 3],
				[0, 0.45, 3],
				[2.7, 0.45, 3],
				[3, 0.1, 3],
				[3, -1.0, 3],
			]}
			color={ACCENT.active}
			from={p.sloof.from + s(2.6)}
			to={p.sloof.to - s(0.2)}
			beads={3}
		/>
	</group>
);
