/**
 * IsometricStage.tsx
 * ---------------------------------------------------------------------------
 * Pre-configured Remotion <ThreeCanvas> for the clean isometric cutaway look:
 *  - warm cream #F7F6F2 background (CSS + scene background)
 *  - drei <OrthographicCamera> at an isometric angle, keyframed by frame
 *    (position / target / zoom) with eased interpolate(), never useFrame
 *  - studio lighting tuned for the 3-band ToonMaterial
 *  - gl.localClippingEnabled = true for section cuts
 *  - flat (no tone mapping) so palette hexes render exactly as specified
 *  - optional soft contact-shadow ground plane
 *
 * Copy to: src/components/stage/IsometricStage.tsx
 */
import React, {createContext, useContext, useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {OrthographicCamera} from '@react-three/drei';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {INK, PALETTE} from '../materials/ToonMaterial';

export type Vec3 = [number, number, number];

/**
 * A camera keyframe. Any field left out holds the previous keyframe's value.
 * `frame` is absolute to the composition (or to the enclosing <Sequence>).
 */
export type CameraKeyframe = {
	frame: number;
	/** Camera position. Keep it on the iso diagonal (x = y = z, offset by target) to stay isometric. */
	position?: Vec3;
	/** Point the camera looks at. */
	target?: Vec3;
	/** Orthographic zoom = pixels per world unit. ~60–110 for a 10 m house at 1080 px wide. */
	zoom?: number;
};

export const DEFAULT_CAMERA: Required<Omit<CameraKeyframe, 'frame'>> = {
	position: [20, 20, 20],
	target: [0, 1, 0],
	zoom: 70,
};

const EASE = Easing.inOut(Easing.cubic);

/** Fill omitted keyframe fields forward so every key is complete. */
const normalizeKeys = (keys: CameraKeyframe[]) => {
	const sorted = [...keys].sort((a, b) => a.frame - b.frame);
	let prev = DEFAULT_CAMERA;
	return sorted.map((k) => {
		const full = {
			frame: k.frame,
			position: k.position ?? prev.position,
			target: k.target ?? prev.target,
			zoom: k.zoom ?? prev.zoom,
		};
		prev = full;
		return full;
	});
};

/** Piecewise eased interpolation across keyframes (each segment eases in/out). */
const sampleKeys = (frame: number, keys: ReturnType<typeof normalizeKeys>) => {
	if (keys.length === 0) return DEFAULT_CAMERA;
	if (frame <= keys[0].frame || keys.length === 1) return keys[0];
	const last = keys[keys.length - 1];
	if (frame >= last.frame) return last;

	let i = 0;
	while (i < keys.length - 2 && frame > keys[i + 1].frame) i++;
	const a = keys[i];
	const b = keys[i + 1];
	const t = interpolate(frame, [a.frame, b.frame], [0, 1], {
		easing: EASE,
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const lerp = (x: number, y: number) => x + (y - x) * t;
	const lerp3 = (x: Vec3, y: Vec3): Vec3 => [lerp(x[0], y[0]), lerp(x[1], y[1]), lerp(x[2], y[2])];
	return {
		frame,
		position: lerp3(a.position, b.position),
		target: lerp3(a.target, b.target),
		zoom: lerp(a.zoom, b.zoom),
	};
};

/** Camera state (position / target / zoom) at any frame — pure function. */
export const getCameraAt = (frame: number, keyframes: CameraKeyframe[]) =>
	sampleKeys(frame, normalizeKeys(keyframes.length ? keyframes : [{frame: 0}]));

const _projCam = new THREE.OrthographicCamera();
const _projVec = new THREE.Vector3();

/**
 * Projects a world point to composition pixels using the exact same camera
 * math as <IsometricCamera> (drei ortho frustum = ±width/2, ±height/2, then
 * zoom). Lets 2D <AbsoluteFill> callouts track 3D anchors deterministically.
 */
export const projectToScreen = (
	point: Vec3,
	frame: number,
	keyframes: CameraKeyframe[],
	width: number,
	height: number,
): {x: number; y: number} => {
	const {position, target, zoom} = getCameraAt(frame, keyframes);
	_projCam.left = -width / 2;
	_projCam.right = width / 2;
	_projCam.top = height / 2;
	_projCam.bottom = -height / 2;
	_projCam.near = 0.1;
	_projCam.far = 500;
	_projCam.zoom = zoom;
	_projCam.position.set(...position);
	_projCam.lookAt(...target);
	_projCam.updateMatrixWorld();
	_projCam.updateProjectionMatrix();
	_projVec.set(...point).project(_projCam);
	return {x: ((_projVec.x + 1) / 2) * width, y: ((1 - _projVec.y) / 2) * height};
};

const CameraKeysContext = createContext<CameraKeyframe[]>([{frame: 0}]);

/** Screen position (px) of a 3D point at the current frame. Use inside `overlay`. */
export const useScreenPoint = (point: Vec3): {x: number; y: number} => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const keys = useContext(CameraKeysContext);
	return projectToScreen(point, frame, keys, width, height);
};

/** Deterministic camera driven purely by useCurrentFrame(). */
const IsometricCamera: React.FC<{keyframes: CameraKeyframe[]}> = ({keyframes}) => {
	const frame = useCurrentFrame();
	const ref = useRef<THREE.OrthographicCamera>(null);
	const {position, target, zoom} = getCameraAt(frame, keyframes);

	// Runs after drei applies position/zoom, before ThreeCanvas advances the frame.
	useLayoutEffect(() => {
		const cam = ref.current;
		if (!cam) return;
		cam.position.set(...position);
		cam.zoom = zoom;
		cam.lookAt(...target);
		cam.updateProjectionMatrix();
	});

	return <OrthographicCamera ref={ref} makeDefault position={position} zoom={zoom} near={0.1} far={500} />;
};

/** Key + fill tuned for 3-band toon shading: top face brightest, two side faces separate. */
export const StudioLights: React.FC<{
	shadows?: boolean;
	/** Half-size of the shadow camera box — must cover the whole house footprint. */
	shadowExtent?: number;
}> = ({shadows = true, shadowExtent = 12}) => (
	<>
		<ambientLight intensity={1.35} color="#FFFFFF" />
		<hemisphereLight intensity={0.35} color="#FFFFFF" groundColor={PALETTE.background} />
		<directionalLight
			position={[-10, 16, 6]}
			intensity={1.5}
			color="#FFFFFF"
			castShadow={shadows}
			shadow-mapSize={[2048, 2048]}
			shadow-bias={-0.0005}
			shadow-normalBias={0.02}
			shadow-camera-left={-shadowExtent}
			shadow-camera-right={shadowExtent}
			shadow-camera-top={shadowExtent}
			shadow-camera-bottom={-shadowExtent}
			shadow-camera-near={0.5}
			shadow-camera-far={80}
		/>
	</>
);

/** Invisible ground that only shows a soft ink shadow — keeps the cream stage clean. */
export const ShadowGround: React.FC<{y?: number; size?: number; opacity?: number}> = ({
	y = 0,
	size = 80,
	opacity = 0.1,
}) => (
	<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y - 0.001, 0]} receiveShadow>
		<planeGeometry args={[size, size]} />
		<shadowMaterial color={INK} opacity={opacity} transparent depthWrite={false} />
	</mesh>
);

export type IsometricStageProps = {
	children: React.ReactNode;
	/** Camera keyframes (frames). Default: static iso view of DEFAULT_CAMERA. */
	camera?: CameraKeyframe[];
	background?: string;
	shadows?: boolean;
	shadowExtent?: number;
	/** Render the shadow-catcher ground plane at y = groundY. */
	ground?: boolean;
	groundY?: number;
	/** 2D overlays (callouts, step badges) rendered above the canvas. */
	overlay?: React.ReactNode;
};

export const IsometricStage: React.FC<IsometricStageProps> = ({
	children,
	camera = [{frame: 0}],
	background = PALETTE.background,
	shadows = true,
	shadowExtent = 12,
	ground = true,
	groundY = 0,
	overlay,
}) => {
	const {width, height} = useVideoConfig();

	return (
		<CameraKeysContext.Provider value={camera}>
			<AbsoluteFill style={{backgroundColor: background}}>
				<ThreeCanvas
					width={width}
					height={height}
					flat // NoToneMapping → palette hexes stay exact
					shadows={shadows ? 'percentage' : false}
					gl={{antialias: true, alpha: false}}
					onCreated={({gl}) => {
						gl.localClippingEnabled = true;
					}}
				>
					<color attach="background" args={[background]} />
					<IsometricCamera keyframes={camera} />
					<StudioLights shadows={shadows} shadowExtent={shadowExtent} />
					{ground ? <ShadowGround y={groundY} /> : null}
					{children}
				</ThreeCanvas>
				{overlay ? <AbsoluteFill style={{pointerEvents: 'none'}}>{overlay}</AbsoluteFill> : null}
			</AbsoluteFill>
		</CameraKeysContext.Provider>
	);
};
