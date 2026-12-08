import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ConstructionPart, InstancedConstructionParts, type Vec3} from '../../components/construction/ConstructionPart';
import {ACCENT, PALETTE, useXRay} from '../../components/materials/ToonMaterial';
import {COLUMNS, DOOR, HEBEL, KOLOM_PRAKTIS, LEVEL, WINDOW, hebelLayout, lintels, openingY} from '../../house';
import {s, type Phases} from '../../timeline';

const KUSEN = 0.06; // frame section (m)
const KUSEN_D = 0.12;

/** Timber door & window frames (kusen) as simple boxes. */
const kusenParts = (): {size: Vec3; position: Vec3}[] => {
	const d = openingY(DOOR);
	const w = openingY(WINDOW);
	const dh = d.y1 - d.y0;
	const wh = w.y1 - w.y0;
	const dw = DOOR.b - DOOR.a;
	const ww = WINDOW.b - WINDOW.a;
	return [
		// pintu (front wall, z = 3)
		{size: [KUSEN, dh, KUSEN_D], position: [DOOR.a + KUSEN / 2, d.y0 + dh / 2, 3]},
		{size: [KUSEN, dh, KUSEN_D], position: [DOOR.b - KUSEN / 2, d.y0 + dh / 2, 3]},
		{size: [dw - 2 * KUSEN, KUSEN, KUSEN_D], position: [(DOOR.a + DOOR.b) / 2, d.y1 - KUSEN / 2, 3]},
		// jendela (right wall, x = 3)
		{size: [KUSEN_D, wh, KUSEN], position: [3, w.y0 + wh / 2, WINDOW.a + KUSEN / 2]},
		{size: [KUSEN_D, wh, KUSEN], position: [3, w.y0 + wh / 2, WINDOW.b - KUSEN / 2]},
		{size: [KUSEN_D, KUSEN, ww - 2 * KUSEN], position: [3, w.y1 - KUSEN / 2, (WINDOW.a + WINDOW.b) / 2]},
		{size: [KUSEN_D, KUSEN, ww - 2 * KUSEN], position: [3, w.y0 + KUSEN / 2, (WINDOW.a + WINDOW.b) / 2]},
		{size: [KUSEN_D * 0.5, wh - 2 * KUSEN, KUSEN * 0.6], position: [3, w.y0 + wh / 2, (WINDOW.a + WINDOW.b) / 2]},
	];
};

export const ColumnsAndWalls: React.FC<{p: Phases}> = ({p}) => {
	const hebel = useMemo(() => hebelLayout(), []);
	const hebelGeo = useMemo(() => new THREE.BoxGeometry(HEBEL.l, HEBEL.h, HEBEL.t), []);
	const lintel = useMemo(() => lintels(), []);
	const kusen = useMemo(() => kusenParts(), []);
	const columnOrder = useMemo(() => [...COLUMNS].sort((a, b) => a[0] + a[2] - (b[0] + b[2])), []);

	// Walls go ghost while pipes & cables are explained in phase 5.
	const wallShell = useXRay(p.mep.from + s(0.4), p.mep.to - s(0.1), {min: 0.18, fade: 36});

	const colH = LEVEL.wallTop - LEVEL.sloofTop;
	const wallStart = p.dinding.from + s(2.4);
	const wallFrames = s(5.0);

	return (
		<group>
			{/* Kolom praktis 13×13 cm: sudut, pertemuan dinding, tiap ±3 m */}
			{columnOrder.map(([x, , z], i) => (
				<ConstructionPart
					key={`kp-${x}-${z}`}
					size={[KOLOM_PRAKTIS, colH, KOLOM_PRAKTIS]}
					position={[x, LEVEL.sloofTop + colH / 2, z]}
					entrance="grow"
					appearAt={p.dinding.from + s(0.6)}
					index={i}
					stagger={7}
					opacity={wallShell}
					highlight={{from: p.dinding.from + s(1.0), to: p.dinding.from + s(5.2)}}
				/>
			))}

			{/* Dinding hebel 60×20×10, course by course around the whole house */}
			<InstancedConstructionParts
				instances={hebel}
				geometry={hebelGeo}
				color={PALETTE.hebel}
				appearAt={wallStart}
				stagger={wallFrames / hebel.length}
				drop={1.2}
				opacity={wallShell}
				outlineThickness={0.008}
				highlight={{from: p.dinding.from + s(5.4), to: p.dinding.from + s(7.6), color: ACCENT.highlight}}
			/>

			{/* Balok latei above door & window */}
			{lintel.map((l, i) => (
				<ConstructionPart
					key={`latei-${i}`}
					size={l.size}
					position={l.position}
					appearAt={wallStart + Math.round(wallFrames * 0.8) + i * 6}
					drop={1.5}
					opacity={wallShell}
				/>
			))}

			{/* Kusen pintu & jendela */}
			{kusen.map((k, i) => (
				<ConstructionPart
					key={`kusen-${i}`}
					size={k.size}
					position={k.position}
					color={PALETTE.timber}
					entrance="pop"
					appearAt={wallStart + wallFrames + s(0.3)}
					index={i}
					stagger={4}
					opacity={wallShell}
				/>
			))}
		</group>
	);
};
