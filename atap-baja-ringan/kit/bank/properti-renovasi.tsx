// from animation-bank: properti-renovasi v1 — do not edit here; update it in the bank (update_asset)
/**
 * properti-renovasi — small site props for roof renovation scenes (local space, ground at y = 0,
 * centred on the origin; place and rotate with a group). Pick one with `item`:
 *   tangga           aluminium step-free ladder leaning on a wall (height prop), feet at the origin
 *   tumpukan-genteng genteng stacked on edge in rows; `jumlah` 0..1 fills / empties the stack
 *   bor              cordless drill with a masonry bit (for the angkur close-ups); `putar` spins the chuck
 *   kayu-kopong      a cut length of kuda-kuda timber, termite-eaten: the section face shows the hollow galleries
 *   meja-kerja       two trestles + a plank work table
 *   ikatan-baja      a strapped bundle of C75 baja ringan lengths; `jumlah` 0..1 empties it
 *   kayu-bekas       a loose pile of old roof timber (reng / usuk / gording offcuts)
 */
import React, {useMemo} from 'react';
import {Edges, Outlines} from '@react-three/drei';
import {INK} from '../lib/ToonMaterial';
import {TEX, mulberry32} from '../lib/textures';
import {Block} from '../lib/primitives';
import {paint} from '../mats';

const timberTex = () => TEX.timber();
const gentengTex = () => TEX.genteng();
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export const PROPERTI = ['tangga', 'tumpukan-genteng', 'bor', 'kayu-kopong', 'meja-kerja', 'ikatan-baja', 'kayu-bekas'] as const;
export type Properti = (typeof PROPERTI)[number];

const Tangga: React.FC<{h: number}> = ({h}) => {
	const alu = paint('#C9CED3');
	const lean = 0.28; // rad from vertical
	const n = Math.floor(h / 0.3);
	return (
		<group rotation={[-lean, 0, 0]}>
			{[-0.22, 0.22].map((x) => (
				<Block key={x} min={[x - 0.03, 0, -0.02]} max={[x + 0.03, h, 0.02]} mat={alu} />
			))}
			{Array.from({length: n}, (_, i) => (
				<Block key={i} min={[-0.2, 0.25 + i * 0.3, -0.018]} max={[0.2, 0.28 + i * 0.3, 0.018]} mat={alu} />
			))}
		</group>
	);
};

const TumpukanGenteng: React.FC<{jumlah: number}> = ({jumlah}) => {
	const tile = paint('#FFFFFF', gentengTex, 1);
	const rows = 4;
	const per = 14;
	const total = rows * per;
	const shown = Math.round(clamp01(jumlah) * total);
	const out: React.ReactNode[] = [];
	for (let i = 0; i < shown; i++) {
		const r = Math.floor(i / per);
		const j = i % per;
		const z = -r * 0.36;
		const x = -0.5 + j * 0.075;
		out.push(<Block key={i} min={[x, 0, z - 0.15]} max={[x + 0.022, 0.32, z + 0.15]} mat={tile} />);
	}
	return <group>{out}</group>;
};

const Bor: React.FC<{putar: number}> = ({putar}) => {
	const body = paint('#E98A3B');
	const dark = paint('#2B2C2E');
	const bit = paint('#9AA0A6');
	return (
		<group>
			<Block min={[-0.04, 0.0, -0.03]} max={[0.04, 0.2, 0.03]} mat={dark} />
			<Block min={[-0.05, 0.18, -0.04]} max={[0.05, 0.27, 0.2]} mat={body} />
			<Block min={[-0.055, -0.05, -0.05]} max={[0.055, 0.0, 0.06]} mat={dark} />
			<group position={[0, 0.225, 0.2]} rotation={[Math.PI / 2, putar * Math.PI * 2 * 6, 0]}>
				<mesh material={dark}>
					<cylinderGeometry args={[0.028, 0.03, 0.06, 10]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
				<mesh position={[0, 0.1, 0]} material={bit}>
					<cylinderGeometry args={[0.006, 0.006, 0.15, 8]} />
				</mesh>
			</group>
		</group>
	);
};

/** 8/12 timber, 0.6 m long, cut face at +z showing termite galleries. */
const KayuKopong: React.FC = () => {
	const wood = paint('#C98266', timberTex, 2);
	const face = paint('#D9A27E');
	const holes = useMemo(() => {
		const rnd = mulberry32(53);
		const out: {x: number; y: number; rx: number; ry: number}[] = [];
		for (let i = 0; i < 22; i++) out.push({x: (rnd() - 0.5) * 0.06, y: (rnd() - 0.5) * 0.095, rx: 0.006 + rnd() * 0.012, ry: 0.004 + rnd() * 0.01});
		return out;
	}, []);
	return (
		<group>
			<Block min={[-0.04, -0.06, -0.6]} max={[0.04, 0.06, 0]} mat={wood} sectionMat={face} />
			{/* big hollow core + galleries on the cut face */}
			<mesh position={[0.004, -0.004, 0.0015]} scale={[1, 1.45, 1]}>
				<circleGeometry args={[0.022, 18]} />
				<meshBasicMaterial color="#3A1A0E" />
			</mesh>
			{holes.map((h, i) => (
				<mesh key={i} position={[h.x, h.y, 0.0016]} scale={[h.rx / 0.01, h.ry / 0.01, 1]}>
					<circleGeometry args={[0.01, 10]} />
					<meshBasicMaterial color="#4A2414" />
				</mesh>
			))}
		</group>
	);
};

const MejaKerja: React.FC = () => {
	const wood = paint('#FFFFFF', timberTex, 2);
	const dark = paint('#9A7458', timberTex, 2);
	return (
		<group>
			<Block min={[-1.0, 0.72, -0.3]} max={[1.0, 0.76, 0.3]} mat={wood} />
			{[-0.75, 0.75].flatMap((x) =>
				[-0.25, 0.25].map((z) => <Block key={`${x}${z}`} min={[x - 0.03, 0, z - 0.03]} max={[x + 0.03, 0.72, z + 0.03]} mat={dark} />),
			)}
			{[-0.75, 0.75].map((x) => (
				<Block key={x} min={[x - 0.03, 0.62, -0.25]} max={[x + 0.03, 0.68, 0.25]} mat={dark} />
			))}
		</group>
	);
};

const IkatanBaja: React.FC<{jumlah: number}> = ({jumlah}) => {
	const steel = paint('#CDD3D8');
	const strap = paint('#2F6FB5');
	const total = 12;
	const shown = Math.round(clamp01(jumlah) * total);
	return (
		<group>
			{Array.from({length: shown}, (_, i) => {
				const c = i % 4;
				const r = Math.floor(i / 4);
				return <Block key={i} min={[-0.16 + c * 0.08, r * 0.08, -2.0]} max={[-0.1 + c * 0.08, r * 0.08 + 0.075, 2.0]} mat={steel} />;
			})}
			{shown > 0
				? [-1.3, 0, 1.3].map((z) => <Block key={z} min={[-0.175, -0.005, z - 0.02]} max={[0.175, Math.ceil(shown / 4) * 0.08 + 0.005, z + 0.02]} mat={strap} edges={false} />)
				: null}
		</group>
	);
};

const KayuBekas: React.FC = () => {
	const wood = paint('#B88466', timberTex, 2);
	const pieces = useMemo(() => {
		const rnd = mulberry32(71);
		return Array.from({length: 14}, () => ({x: (rnd() - 0.5) * 0.9, y: 0, z: (rnd() - 0.5) * 0.5, l: 0.8 + rnd() * 1.4, w: 0.04 + rnd() * 0.06, h: 0.03 + rnd() * 0.06, rot: (rnd() - 0.5) * 0.7}));
	}, []);
	let stack = 0;
	return (
		<group>
			{pieces.map((p, i) => {
				const y = stack;
				stack += i % 3 === 2 ? p.h * 0.8 : 0;
				return (
					<group key={i} position={[p.x, y + p.h / 2, p.z]} rotation={[0, p.rot, 0]}>
						<mesh material={wood} castShadow>
							<boxGeometry args={[p.w, p.h, p.l]} />
							<Edges threshold={15} color={INK} lineWidth={1.6} />
						</mesh>
					</group>
				);
			})}
		</group>
	);
};

export type PropertiRenovasiProps = {item?: Properti; jumlah?: number; putar?: number; tinggi?: number};

export const PropertiRenovasi: React.FC<PropertiRenovasiProps> = ({item = 'tangga', jumlah = 1, putar = 0, tinggi = 3.6}) => {
	switch (item) {
		case 'tangga':
			return <Tangga h={tinggi} />;
		case 'tumpukan-genteng':
			return <TumpukanGenteng jumlah={jumlah} />;
		case 'bor':
			return <Bor putar={putar} />;
		case 'kayu-kopong':
			return <KayuKopong />;
		case 'meja-kerja':
			return <MejaKerja />;
		case 'ikatan-baja':
			return <IkatanBaja jumlah={jumlah} />;
		case 'kayu-bekas':
			return <KayuBekas />;
		default:
			return null;
	}
};

