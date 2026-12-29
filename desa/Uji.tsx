/** Test stage: any desa model alone on the ground, in the locked light. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {Shade, SKY, Stage} from '../blender-pilot/TreeShot';
import {Aset, type AsetProps} from './Aset';
import {ANGIN} from './bahan';

type V3 = [number, number, number];
export type UjiProps = {aset: (AsetProps & {at?: V3; rot?: number})[]; p: V3; tg: V3; fov: number};
export const Uji: React.FC<UjiProps> = ({aset, p, tg, fov}) => {
	const {width, height, fps} = useVideoConfig();
	ANGIN.uT.value = useCurrentFrame() / fps;
	return (
		<AbsoluteFill style={{background: SKY}}>
			<ThreeCanvas width={width} height={height} flat shadows="percentage" gl={{antialias: true, alpha: false}}>
				<color attach="background" args={['#CFE0E4']} />
				<PerspectiveCamera makeDefault position={p} fov={fov} near={0.03} far={600} onUpdate={(c) => c.lookAt(...tg)} />
				<Stage wallAt={-60} front={40} />
				{aset.map(({at, rot = 0, ...a}, i) => (
					<group key={i} position={at} rotation={[0, (rot * Math.PI) / 180, 0]}>
						<Aset {...a} />
					</group>
				))}
			</ThreeCanvas>
			<Shade />
		</AbsoluteFill>
	);
};
