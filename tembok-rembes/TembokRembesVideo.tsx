/**
 * FULL VIDEO (Site Cutaway): "Tembok Rembes & Lembab". Five masalah → solusi pairs on the left wall of one
 * house in the rainy season, following the water: hook (fresh paint bubbling, mould by the lemari) → M1…S5
 * (rising damp / trasram, pipe leak / meteran, cat over wet acian / tunggu kering + cat dasar, outer crack /
 * filler, plain paint soaking / waterproof 2 lapis) → rangkuman → ajakan caritukang.co → back to shot 0.
 * Everything is derived from useCurrentFrame() on the story clock (story.ts).
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {houseMatrix} from './kit/layout';
import {M} from './kit/mats';
import {SoilSection, housePocket} from './kit/SoilSection';
import {Neighborhood} from './kit/Neighborhood';
import {BrandTag, QuickCaptions} from './kit/QuickCaptions';
import {CtaPhone, Disclaimer, FONT, INK, RecapCards, RewindOverlay, TopicHeader} from './kit/BrandKit';
import {MainHouse} from './kit/bank/main-house';
import {Rain, useFx} from './fx';
import {Cast} from './Cast';
import {type CamPose, camPose, projector} from './camera';
import {Tembok} from './Tembok';
import {PANEL} from './spots';
import {CUTS, EV, RAIN, SEC, ramp, secAt} from './story';
import {BRAND_PULSE, CAPTIONS, PACE, rainBedVol, realT, SFX, storyT, VO} from './timing';
import {VO_FILES} from './vo';

export type {CamPose};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Camera: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const ref = useRef<THREE.PerspectiveCamera>(null);
	const {p, tg, fov} = pose ?? camPose(t);
	useLayoutEffect(() => {
		ref.current?.lookAt(...tg);
		ref.current?.updateProjectionMatrix();
	});
	return <PerspectiveCamera ref={ref} makeDefault position={p} fov={fov} near={0.05} far={600} />;
};

/** How hard it rains (0..1) at story time t. */
const rainAt = (t: number) => RAIN[secAt(t)];

/** The whole 3D world at story time t. `pose` overrides the camera (used by the thumbnail). */
export const Scene: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const m = useMemo(() => M(), []);
	const fx = useFx();
	const mat = useMemo(() => houseMatrix(0, 0), []);
	const pocket = useMemo(() => housePocket(0, 0), []);
	const s = secAt(t);
	const cam = pose ?? camPose(t);
	const dry = s === 'm2' || s === 's2';
	return (
		<>
			<fog attach="fog" args={[dry ? '#C9CEC9' : '#B9C2C6', 30, 220]} />
			<Camera t={t} pose={pose} />
			<ambientLight intensity={dry ? 1.1 : 1.0} />
			<hemisphereLight intensity={0.5} color="#DCE6EC" groundColor="#B8AE96" />
			<directionalLight
				position={[11, 21, 15]}
				intensity={dry ? 1.45 : 1.15}
				color="#E8EEF2"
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
			<pointLight position={[-0.6, 2.6, -2.0]} intensity={2.2} distance={6} color="#FFE9B8" />
			<pointLight position={[-1.0, 2.4, -4.2]} intensity={1.4} distance={4} color="#FFF4DC" />
			<Neighborhood m={m} />
			<SoilSection m={m} hole={pocket} squeeze={0} bulb={0} />
			<MainHouse m={m} matrix={mat} crack={0} lampu="nyala" perabot={s === 'm3' || s === 's3' ? 0.6 : 0.4} />
			<Tembok t={t} m={m} fx={fx} />
			<Rain t={t} k={rainAt(t)} fx={fx} near={cam.tg} />
		</>
	);
};

// ---------------------------------------------------------------------------
// 2D overlays
// ---------------------------------------------------------------------------

const RECAP = ['Trasram di bawah tembok', 'Cek pipa & meteran air', 'Tunggu acian kering', 'Retak diisi filler lentur', 'Cat waterproof tembok luar'];

const Pill: React.FC<{x: number; y: number; k: number; bg: string; color?: string; text: string; size?: number}> = ({x, y, k, bg, color = '#fff', text, size = 34}) =>
	k <= 0.01 ? null : (
		<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * k})`, opacity: Math.min(1, k * 1.5), fontFamily: FONT}}>
			<div style={{background: bg, color, border: `4px solid ${INK}`, borderRadius: 999, padding: '4px 20px 6px', boxShadow: `4px 4px 0 ${INK}`, fontWeight: 900, fontSize: size, letterSpacing: 1, whiteSpace: 'nowrap'}}>{text}</div>
		</div>
	);

/** S3: the weeks counting up while the acian dries. Anchored to the 3D world (top of the back panel). */
const WorldLabels: React.FC<{t: number; fps: number}> = ({t, fps}) => {
	const {width, height} = useVideoConfig();
	const screen = projector(camPose(t), width, height);
	const s = secAt(t);
	const els: React.ReactNode[] = [];
	if (s === 's3' && t >= EV.weeks[0] && t < EV.primer[1]) {
		const p = screen([(PANEL.x0 + PANEL.x1) / 2, PANEL.y1 - 0.25, PANEL.z]);
		const k = spring({frame: Math.round((t - EV.weeks[0]) * fps), fps, config: {damping: 12, stiffness: 220}});
		const wk = 1 + Math.min(3, Math.floor(ramp(t, EV.weeks[0], EV.weeks[1] - 0.2, (x) => x) * 4));
		const done = t >= EV.weeks[1];
		els.push(<Pill key="wk" x={p.x} y={p.y} k={k} bg={done ? '#F2C14E' : '#FFFDF7'} color={INK} text={`MINGGU ${wk}`} size={40} />);
	}
	return <AbsoluteFill style={{pointerEvents: 'none'}}>{els}</AbsoluteFill>;
};

/** Rain mood: cooler, darker grade + diagonal streaks on the glass. */
const RainGrade: React.FC<{t: number}> = ({t}) => {
	const k = rainAt(t);
	return <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(60,80,100,0.30) 0%, rgba(80,95,110,0.12) 50%, rgba(40,50,60,0.18) 100%)', opacity: 0.25 + 0.75 * k}} />;
};

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** One cut: the whole edit plays at PACE (1.14×); ./vo is pre-tempo'd by the same factor, so picture and VO stay in sync. */
export const TembokRembesVideo: React.FC = () => {
	const {width, height, fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const real = (frame / fps) * PACE;
	const captions = useMemo(() => CAPTIONS.map((c) => ({...c, t: c.t / PACE, end: c.end === undefined ? undefined : c.end / PACE})), []);
	const voSet = VO_FILES as Record<string, string>;
	const t = storyT(real);
	const screenAt = realT(SEC.cta[0] + 0.15);
	const screenLen = realT(SEC.cta[1] - 0.15) - screenAt;
	const cutBlink = CUTS.some((c) => t >= c && t < c + 2 / fps) ? 0.25 : 0;
	const thunder = 0;
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg, #8C9BA6 0%, #A9B5BB 35%, #C6CCC8 60%, #CFD1C8 100%)'}}>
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
			<RainGrade t={t} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,16,10,0.28) 100%)'}} />
			<WorldLabels t={t} fps={fps} />
			<AbsoluteFill style={{background: '#FFFFFF', opacity: cutBlink + thunder}} />
			<RewindOverlay t={t} at={EV.rewind} />
			<TopicHeader t={t} fps={fps} tag="DINDING" title="TEMBOK REMBES" subtitle="5 hal biar tembokmu nggak lembab" hide={SEC.cta} />
			<RecapCards t={t} fps={fps} items={RECAP} win={SEC.recap} />
			<CtaPhone t={t} fps={fps} speed={PACE} win={SEC.cta} screenAt={screenAt} screenLen={screenLen} />
			<Disclaimer t={t} win={[SEC.s1[0], SEC.s5[1]]} text="Ukuran & waktu tipikal · ikuti spesifikasi produk & saran ahli" />
			<QuickCaptions chunks={captions} />
			<BrandTag pulse={real >= BRAND_PULSE[0] && real < BRAND_PULSE[1] ? Math.sin(((real - BRAND_PULSE[0]) / (BRAND_PULSE[1] - BRAND_PULSE[0])) * Math.PI) : 0} />
			<Html5Audio src={staticFile('sfx/rain-bed.mp3')} volume={(f) => rainBedVol((f / fps) * PACE)} />
			{VO.filter((v) => voSet[v.file]).map((v) => (
				<Sequence key={v.file} from={Math.round((v.at / PACE) * fps)} layout="none">
					<Html5Audio src={voSet[v.file]} />
				</Sequence>
			))}
			{SFX.map((x, i) => (
				<Sequence key={i} from={Math.round((x.at / PACE) * fps)} layout="none">
					<Html5Audio src={staticFile(`sfx/${x.file}.mp3`)} volume={x.vol} />
				</Sequence>
			))}
		</AbsoluteFill>
	);
};
