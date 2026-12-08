/**
 * Full detailed construction video (1080×1920): one continuous site cut at z = 0,
 * built up through six steps. All motion is a pure function of useCurrentFrame().
 */
import React, {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {useMats} from '../primitives';
import {Bouwplank, Ground, Scatter, SiteProps, SpoilHeaps} from './Ground';
import {Foundations} from './Foundations';
import {Superstructure} from './Superstructure';
import {MEP} from './MEP';
import {Overlay} from './Overlay';
import {sampleShot} from './timeline';
import {Drop} from './anim';
import {PH, s} from './timeline';

const BG = '#E9E2D3';

const Camera: React.FC = () => {
	const frame = useCurrentFrame();
	const {position, target, fov} = sampleShot(frame);
	const ref = useRef<THREE.PerspectiveCamera>(null);
	useLayoutEffect(() => {
		const c = ref.current;
		if (!c) return;
		c.position.set(...position);
		c.fov = fov;
		c.lookAt(...target);
		c.updateProjectionMatrix();
		c.updateMatrixWorld();
	});
	return <PerspectiveCamera ref={ref} makeDefault position={position} fov={fov} near={0.1} far={120} />;
};

const Scene: React.FC = () => {
	const m = useMats();
	return (
		<>
			<color attach="background" args={[BG]} />
			<fog attach="fog" args={[BG, 18, 44]} />
			<Camera />
			<ambientLight intensity={1.25} />
			<hemisphereLight intensity={0.35} color="#FFFFFF" groundColor="#D9CBB4" />
			<directionalLight
				position={[-6, 13, 10]}
				intensity={1.7}
				castShadow
				shadow-mapSize={[4096, 4096]}
				shadow-bias={-0.0004}
				shadow-normalBias={0.02}
				shadow-camera-left={-11}
				shadow-camera-right={11}
				shadow-camera-top={11}
				shadow-camera-bottom={-11}
				shadow-camera-near={1}
				shadow-camera-far={45}
			/>
			<Ground m={m} />
			<SpoilHeaps m={m} />
			<Drop at={PH.galian.from + s(0.3)} h={1.2}>
				<Bouwplank m={m} />
			</Drop>
			<Foundations m={m} />
			<Superstructure m={m} />
			<MEP m={m} />
			<SiteProps m={m} />
			<Scatter m={m} />
		</>
	);
};

export const HouseDetailVideo: React.FC<{showOverlay?: boolean}> = ({showOverlay = true}) => {
	const {width, height} = useVideoConfig();
	return (
		<AbsoluteFill style={{backgroundColor: BG}}>
			<ThreeCanvas
				width={width}
				height={height}
				flat
				shadows="percentage"
				gl={{antialias: true, alpha: false}}
				onCreated={({gl}) => {
					gl.localClippingEnabled = true;
				}}
			>
				<Scene />
			</ThreeCanvas>
			{showOverlay ? <Overlay /> : null}
		</AbsoluteFill>
	);
};
