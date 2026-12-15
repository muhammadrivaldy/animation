/**
 * FULL VIDEO (Site Cutaway): "Septic Tank & Sumur". Five masalah → solusi pairs around one septic tank:
 * hook (a clear glass of well water; the section shows the tank's seep reaching the well) → M1…S5 (jarak ke
 * sumur / ±10 m, dasar tanah / tangki kedap + resapan, tanpa pipa udara / vent di atas atap, nggak pernah
 * disedot / sedot berkala, talang ke septic / sumur resapan) → rangkuman → ajakan caritukang.co → back to shot 0.
 * Everything is derived from useCurrentFrame() on the story clock (story.ts).
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, Html5Audio, Sequence, spring, useVideoConfig, useCurrentFrame, staticFile} from 'remotion';
import {houseMatrix} from './kit/layout';
import {M} from './kit/mats';
import {BrandTag, QuickCaptions} from './kit/QuickCaptions';
import {CtaPhone, Disclaimer, FONT, INK, RecapCards, RewindOverlay, TopicHeader} from './kit/BrandKit';
import {MainHouse} from './kit/bank/main-house';
import {Kampung} from './Kampung';
import {Tanah} from './Tanah';
import {KEEP_OUT, SEG_BOUNDS, Septik, TAPE, pitsAt, stateAt} from './Septik';
import {Cast} from './Cast';
import {type CamPose, camPose, projector} from './camera';
import {GW_TOP, TANK_FRONT, TANK_SIDE, WELL, X0} from './spots';
import {CUTS, EV, SEC, ramp, secAt} from './story';
import {BRAND_PULSE, CAPTIONS, PACE, realT, SFX, storyT, VO} from './timing';
import {VO_FILES} from './vo';

export type {CamPose};

const Camera: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const ref = useRef<THREE.PerspectiveCamera>(null);
	const {p, tg, fov} = pose ?? camPose(t);
	useLayoutEffect(() => {
		ref.current?.lookAt(...tg);
		ref.current?.updateProjectionMatrix();
	});
	return <PerspectiveCamera ref={ref} makeDefault position={p} fov={fov} near={0.05} far={600} />;
};

const CLIP_PLANES = [
	new THREE.Plane(new THREE.Vector3(-1, 0, 0), -2.6),
	new THREE.Plane(new THREE.Vector3(1, 0, 0), -2.6),
	new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.3),
	new THREE.Plane(new THREE.Vector3(0, 0, -1), -6.2),
	new THREE.Plane(new THREE.Vector3(0, 1, 0), -5.2),
];
/** The kampung's materials are swapped for clones that clip away anything poking into the house box. */
const ClipBox: React.FC<{children: React.ReactNode}> = ({children}) => {
	const ref = useRef<THREE.Group>(null);
	const cache = useMemo(() => new Map<string, THREE.Material>(), []);
	useLayoutEffect(() => {
		const swap = (mt: THREE.Material) => {
			if (mt.userData.clipped) return mt;
			let c = cache.get(mt.uuid);
			if (!c) {
				c = mt.clone();
				c.clippingPlanes = CLIP_PLANES;
				c.clipIntersection = true;
				c.userData.clipped = true;
				cache.set(mt.uuid, c);
			}
			return c;
		};
		ref.current?.traverse((o) => {
			const mesh = o as THREE.Mesh;
			if (!mesh.material) return;
			mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
		});
	});
	return <group ref={ref}>{children}</group>;
};

/** The whole 3D world at story time t. `pose` overrides the camera (used by the thumbnail). */
export const Scene: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const m = useMemo(() => M(), []);
	const mat = useMemo(() => houseMatrix(0, 0), []);
	return (
		<>
			<fog attach="fog" args={['#D7DEE2', 30, 220]} />
			<Camera t={t} pose={pose} />
			<ambientLight intensity={1.1} />
			<hemisphereLight intensity={0.5} color="#EAF2F8" groundColor="#B8AE96" />
			<directionalLight
				position={[11, 21, 15]}
				intensity={1.5}
				color="#FFF6E8"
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
			<pointLight position={[-1.6, 2.4, -1.0]} intensity={1.2} distance={4} color="#FFF4DC" />
			<ClipBox>
				<Kampung m={m} />
			</ClipBox>
			<Tanah m={m} bounds={SEG_BOUNDS} pits={pitsAt(t)} keepOut={KEEP_OUT} />
			<MainHouse m={m} matrix={mat} crack={0} lampu="nyala" />
			<Septik t={t} m={m} />
		</>
	);
};

// ---------------------------------------------------------------------------
// 2D overlays
// ---------------------------------------------------------------------------

const RECAP = ['Jauh dari sumur ±10 m', 'Tangki kedap, dasar tertutup', 'Pipa udara sampai atas atap', 'Sedot tiap 2–3 tahun'];
const RED = '#E5383B';
const YELLOW = '#F2C14E';

const Pill: React.FC<{x: number; y: number; k: number; bg: string; color?: string; text: string; size?: number}> = ({x, y, k, bg, color = '#fff', text, size = 34}) =>
	k <= 0.01 ? null : (
		<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * k})`, opacity: Math.min(1, k * 1.5), fontFamily: FONT}}>
			<div style={{background: bg, color, border: `4px solid ${INK}`, borderRadius: 999, padding: '4px 20px 6px', boxShadow: `4px 4px 0 ${INK}`, fontWeight: 900, fontSize: size, letterSpacing: 1, whiteSpace: 'nowrap'}}>{text}</div>
		</div>
	);

/** Distance, groundwater, year labels anchored to the 3D world. */
const WorldLabels: React.FC<{t: number; fps: number}> = ({t, fps}) => {
	const {width, height} = useVideoConfig();
	const screen = projector(camPose(t), width, height);
	const s = secAt(t);
	const k = (a: number) => (t < a ? 0 : spring({frame: Math.round((t - a) * fps), fps, config: {damping: 12, stiffness: 220}}));
	const els: React.ReactNode[] = [];
	if (s === 'm1') {
		const a = screen([(TANK_FRONT.x1 + WELL.x - WELL.r) / 2, 0.45, 0]);
		els.push(<Pill key="2m" x={a.x} y={a.y} k={k(EV.dist1)} bg={RED} text="±2 m" size={40} />);
	}
	if (s === 's1') {
		const a = screen([(TAPE[0][0] + TAPE[1][0]) / 2, 0.9, 0]);
		els.push(<Pill key="10" x={a.x} y={a.y} k={k(EV.ten1)} bg={YELLOW} color={INK} text="±10 m" size={44} />);
		const b = screen([(TANK_SIDE.x1 + X0) / 2, 0.55, 0]);
		els.push(<Pill key="15" x={b.x} y={b.y - 40} k={k(EV.ok1 - 0.2)} bg="#FFFDF7" color={INK} text="±1,5 m ke rumah" size={24} />);
	}
	if (s === 'm2') {
		const a = screen([-2.2, GW_TOP - 0.45, 0]);
		els.push(<Pill key="gw" x={a.x} y={a.y} k={k(SEC.m2[0] + 0.4)} bg="#5DA9D6" text="AIR TANAH" size={30} />);
	}
	if (s === 'm4') {
		const a = screen([(TANK_SIDE.x0 + TANK_SIDE.x1) / 2, 0.55, 0]);
		const yr = 1 + Math.round(7 * ramp(t, EV.years4[0], EV.years4[1], (x) => x));
		els.push(<Pill key="yr" x={a.x} y={a.y} k={k(EV.years4[0])} bg={yr > 4 ? RED : '#FFFDF7'} color={yr > 4 ? '#fff' : INK} text={`TAHUN KE-${yr}`} size={32} />);
	}
	if (s === 's4') {
		const a = screen([(TANK_SIDE.x0 + TANK_SIDE.x1) / 2, 0.6, 0]);
		els.push(<Pill key="23" x={a.x} y={a.y} k={k(EV.label4)} bg={YELLOW} color={INK} text="±2–3 TAHUN" size={36} />);
	}
	return <AbsoluteFill style={{pointerEvents: 'none'}}>{els}</AbsoluteFill>;
};

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** One cut: the whole edit plays at PACE (1.14×); ./vo is pre-tempo'd by the same factor, so picture and VO stay in sync. */
export const SepticTankVideo: React.FC = () => {
	const {width, height, fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const real = (frame / fps) * PACE;
	const captions = useMemo(() => CAPTIONS.map((c) => ({...c, t: c.t / PACE, end: c.end === undefined ? undefined : c.end / PACE})), []);
	const voSet = VO_FILES as Record<string, string>;
	const t = storyT(real);
	const screenAt = realT(SEC.cta[0] + 0.15);
	const screenLen = realT(SEC.cta[1] - 0.15) - screenAt;
	const cutBlink = CUTS.some((c) => t >= c && t < c + 2 / fps) ? 0.25 : 0;
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg, #9CC9E6 0%, #BFDDEB 40%, #E4EEE6 70%, #E9E6D8 100%)'}}>
			<ThreeCanvas
				width={width}
				height={height}
				flat
				shadows="percentage"
				gl={{antialias: true, alpha: true}}
				onCreated={({gl}) => {
					gl.localClippingEnabled = true;
				}}
			>
				<Scene t={t} />
			</ThreeCanvas>
			<Cast t={t} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,16,10,0.24) 100%)'}} />
			<WorldLabels t={t} fps={fps} />
			<AbsoluteFill style={{background: '#FFFFFF', opacity: cutBlink}} />
			<RewindOverlay t={t} at={EV.rewind1} />
			<RewindOverlay t={t} at={EV.rewind2} />
			<TopicHeader t={t} fps={fps} tag="PLUMBING" title="SEPTIC TANK & SUMUR" subtitle="4 hal biar air sumurmu nggak tercemar" hide={SEC.cta} />
			<RecapCards t={t} fps={fps} items={RECAP} win={SEC.recap} />
			<CtaPhone t={t} fps={fps} speed={PACE} win={SEC.cta} screenAt={screenAt} screenLen={screenLen} />
			<Disclaimer t={t} win={[SEC.s1[0], SEC.s4[1]]} text="Ukuran tipikal · ikuti SNI 2398:2017 & aturan daerah setempat" />
			<QuickCaptions chunks={captions} />
			<BrandTag pulse={real >= BRAND_PULSE[0] && real < BRAND_PULSE[1] ? Math.sin(((real - BRAND_PULSE[0]) / (BRAND_PULSE[1] - BRAND_PULSE[0])) * Math.PI) : 0} />
			{VO.filter((v) => voSet[v.file]).map((v) => (
				<Sequence key={v.file} from={Math.round((v.at / PACE) * fps)} layout="none">
					<Html5Audio src={voSet[v.file]} />
				</Sequence>
			))}
			{SFX.map((x, i) => (
				<Sequence key={i} from={Math.round((x.at / PACE) * fps)} durationInFrames={x.dur ? Math.round((x.dur / PACE) * fps) : undefined} layout="none">
					<Html5Audio src={staticFile(`sfx/${x.file}.mp3`)} volume={x.vol} />
				</Sequence>
			))}
		</AbsoluteFill>
	);
};
