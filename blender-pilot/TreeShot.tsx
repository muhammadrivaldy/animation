/**
 * One fixed shot (locked Site Cutaway lights, sky and fog) for judging a mango tree in the look of the videos.
 *   kit  = CanopyTree, the tree the videos use
 *   bank = pohon-mangga@1, the detailed tree in animation-bank
 *   blender = pohon-mangga modelled in Blender (source/pohon_mangga.py)
 */
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {Block} from './kit/lib/primitives';
import {M, wallPaint} from './kit/mats';
import {CanopyTree} from './kit/Nature';
import {PohonMangga} from './before/PohonMangga';
import {PohonManggaBlender} from './PohonManggaBlender';

export type TreeKind = 'kit' | 'bank' | 'blender';
export type Shot = {p: [number, number, number]; tg: [number, number, number]; fov: number};
const VIEWS = {
	full: {p: [2.6, 2.2, 14], tg: [0, 2.7, 0], fov: 40},
	trunk: {p: [1.6, 1.5, 4.4], tg: [0, 1.15, 0], fov: 38},
	under: {p: [1.2, 1.3, 3.6], tg: [-0.1, 2.9, 0], fov: 52},
	crown: {p: [2.6, 2.7, 6.2], tg: [0.95, 3.25, 0], fov: 34},
} satisfies Record<string, Shot>;
export type View = keyof typeof VIEWS;
const HEIGHT = 6;

/** Ground, wall, fog and the locked Site Cutaway lights. */
export const Stage: React.FC<{wallAt?: number; front?: number}> = ({wallAt = -4, front = 12}) => {
	const m = useMemo(() => M(), []);
	return (
		<>
			<fog attach="fog" args={['#E6E4D6', 50, 330]} />
			<ambientLight intensity={1.15} />
			<hemisphereLight intensity={0.45} color="#E4EEF2" groundColor="#CDB894" />
			<directionalLight
				position={[11, 21, 15]}
				intensity={1.75}
				castShadow
				shadow-mapSize={[4096, 4096]}
				shadow-bias={-0.0004}
				shadow-normalBias={0.02}
				shadow-camera-left={-30}
				shadow-camera-right={30}
				shadow-camera-top={30}
				shadow-camera-bottom={-30}
				shadow-camera-near={1}
				shadow-camera-far={80}
			/>
			<Block min={[-30, -0.3, -30]} max={[30, 0, front]} mat={m.grass} edges={false} />
			<Block min={[-14, 0, wallAt - 0.2]} max={[14, 2, wallAt]} mat={wallPaint('#E9E2D3')} />
		</>
	);
};
export const SKY = 'linear-gradient(180deg, #8FBFD9 0%, #BCD8E2 30%, #E2E5DA 55%, #E6E4D6 100%)';
export const Shade: React.FC = () => <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,16,10,0.28) 100%)'}} />;

const Scene: React.FC<{tree: TreeKind; count: number; view: View; t: number; fruit: number; ripe: number; wind: number; grow: number}> = ({tree, count, view, t, ...anim}) => {
	const m = useMemo(() => M(), []);
	return (
		<>
			<PerspectiveCamera key={view} makeDefault position={VIEWS[view].p} fov={VIEWS[view].fov} onUpdate={(c) => c.lookAt(...VIEWS[view].tg)} />
			<Stage />
			{Array.from({length: count}, (_, i) => (
				<group key={i} position={[((i + 1) >> 1) * (i % 2 ? 4 : -4), 0, i ? -7 - (i % 3) * 3 : 0]} rotation={[0, i * 1.3, 0]}>
					{tree === 'kit' ? <CanopyTree m={m} s={{at: [0, 0, 0], h: HEIGHT, r: HEIGHT * 0.42, seed: 2}} /> : null}
					{tree === 'bank' ? <PohonMangga t={t} height={HEIGHT} {...anim} /> : null}
					{tree === 'blender' ? <PohonManggaBlender t={t} height={HEIGHT} {...anim} /> : null}
				</group>
			))}
		</>
	);
};

/** `move`: the tree pops in, fruit appears and ripens, the crown sways. Off: the resting tree. */
export const TreeShot: React.FC<{tree: TreeKind; move?: boolean; count?: number; view?: View; ripe?: number; fruit?: number}> = ({tree, move, count = 1, view = 'full', ripe = 0, fruit}) => {
	const {width, height, fps} = useVideoConfig();
	const t = useCurrentFrame() / fps;
	const k = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
	const anim = move ? {grow: k(0, 0.6), fruit: k(0.8, 2.2), ripe: k(2, 3.6), wind: 1} : {grow: 1, fruit: fruit ?? (view === 'full' ? 0.6 : 1), ripe, wind: 0.3};
	return (
		<AbsoluteFill style={{background: SKY}}>
			<ThreeCanvas width={width} height={height} flat shadows="percentage" gl={{antialias: true, alpha: true}}>
				<Scene tree={tree} count={count} view={view} t={t} {...anim} />
			</ThreeCanvas>
			<Shade />
		</AbsoluteFill>
	);
};
