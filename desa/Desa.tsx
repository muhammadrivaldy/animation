/** The real desa: land, buildings, trees and life in the locked light, seen from any camera. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {ANGIN} from './bahan';
import {Isi} from './Isi';
import {Lahan} from './Lahan';
import {Kabel} from './Kabel';
import {Langit, HAZE} from './Langit';
import {Pohon} from './Pohon';
import {GedungAula} from '@bank/assets/gedung-aula/v2/asset';
import {KopdesMerahPutih} from '@bank/assets/kopdes-merah-putih/v1/asset';
import {toWorld} from './geometry';
import {PLACES} from './layout';
import {kelilingAt} from './keliling';

type V3 = [number, number, number];
/** Same sun as the videos. The shadow box follows what the camera looks at. */
export const Cahaya: React.FC<{p: V3; tg: V3; reach?: number}> = ({p, tg, reach}) => {
	const far = Math.hypot(tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]);
	const r = reach ?? Math.min(p[1] > 30 ? 230 : 130, Math.max(22, far * 0.85 + 8));
	const k = Math.min(1, (r * 0.75) / far);
	// whole steps of the shadow map, so its edges do not crawl
	const size = r > 90 ? 8192 : 4096;
	const step = (r * 2) / size;
	const mid = [0, 2].map((a) => Math.round((p[a] + (tg[a] - p[a]) * k) / step) * step);
	const at: V3 = [mid[0], 0, mid[1]];
	const dir: V3 = [11, 21, 15];
	const m = (r * 2 + 30) / Math.hypot(...dir);
	return (
		<>
			<ambientLight intensity={1.15} />
			<hemisphereLight intensity={0.45} color="#E4EEF2" groundColor="#CDB894" />
			<directionalLight
				key={r.toFixed(1)}
				position={[at[0] + dir[0] * m, dir[1] * m, at[2] + dir[2] * m]}
				intensity={1.75}
				castShadow
				shadow-mapSize={[size, size]}
				shadow-bias={-0.0004}
				shadow-normalBias={0.02 + r * 0.0006}
				shadow-camera-left={-r}
				shadow-camera-right={r}
				shadow-camera-top={r}
				shadow-camera-bottom={-r}
				shadow-camera-near={1}
				shadow-camera-far={r * 4 + 90}
				target-position={at}
				onUpdate={(l) => {
					l.target.position.set(...at);
					l.target.updateMatrixWorld();
				}}
			/>
		</>
	);
};

/** Something at a spot of a lot. */
const Di: React.FC<{id: string; at: [number, number]; rot?: number; children: React.ReactNode}> = ({id, at, rot = 0, children}) => {
	const lot = PLACES.find((p) => p.id === id)!;
	const [x, z] = toWorld(lot, at);
	return <group position={[x, 0.02, z]} rotation={[0, ((lot.rot + rot) * Math.PI) / 180, 0]}>{children}</group>;
};
export type DesaProps = {p: V3; tg: V3; fov?: number; reach?: number; tumbuhan?: boolean; t?: number};
export const DesaScene: React.FC<DesaProps> = ({p, tg, fov = 40, reach, tumbuhan, t = 0}) => (
	<>
		<fog attach="fog" args={[HAZE, 130 + p[1] * 4, 700 + p[1] * 9]} />
		<PerspectiveCamera makeDefault position={p} fov={fov} near={0.08} far={5200} onUpdate={(c) => c.lookAt(...tg)} />
		<Cahaya p={p} tg={tg} reach={reach} />
		<Lahan eye={p} tumbuhan={tumbuhan} />
		<Langit />
		<Isi eye={p} />
		<Kabel eye={p} />
		{tumbuhan === false ? null : <Pohon eye={p} t={t} />}
		<Di id="kopdes" at={[0, -6]}><KopdesMerahPutih t={t} doors={4} gate={0} village="DESA SUMBER ASRI" yard={false} acSpeed={2.4} /></Di>
		<Di id="gedung-serbaguna" at={[0, 1]}><GedungAula lampu={false} /></Di>
	</>
);
export const Desa: React.FC<DesaProps> = (props) => {
	const {width, height, fps} = useVideoConfig();
	const t = useCurrentFrame() / fps;
	ANGIN.uT.value = t;
	return (
		<AbsoluteFill>
			<ThreeCanvas width={width} height={height} flat shadows="percentage" gl={{antialias: true, alpha: false}}>
				<DesaScene t={t} {...props} />
			</ThreeCanvas>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 60%, rgba(20,16,10,0.2) 100%)'}} />
		</AbsoluteFill>
	);
};

/** The ride through the whole desa: keliling.ts has its shots. The shadow box widens as the last one climbs. */
export const KelilingDesaAsli: React.FC = () => {
	const {fps} = useVideoConfig();
	const {shot, p, look} = kelilingAt(useCurrentFrame() / fps);
	return <Desa key={shot.id} p={p} tg={look} fov={shot.fov ?? 56} reach={shot.reach ?? Math.round(Math.min(230, 62 + Math.max(0, p[1] - 12) * 2) / 4) * 4} />;
};
