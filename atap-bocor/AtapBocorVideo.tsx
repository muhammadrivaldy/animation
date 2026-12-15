/**
 * FULL VIDEO (Site Cutaway): "Atap Bocor Terus". Six masalah → solusi pairs on one house in the rain,
 * "ikutin jalur airnya": hook (bucket filling under the third patch) → M1…S6 (real source vs. the patch,
 * cracked/slipped genteng, flat teras belakang, nok mortar, wall junction, talang) → rangkuman (same rain,
 * empty bucket) → ajakan caritukang.co → the camera glides back to shot 0.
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
import {CtaPhone, Disclaimer, FONT, INK, RecapCards, TopicHeader} from './kit/BrandKit';
import {MainHouse} from './kit/bank/main-house';
import {Rain, useFx} from './fx';
import {Cast} from './Cast';
import {type CamPose, camPose, projector} from './camera';
import {Footings, Genteng, Ladder, Protractor, Talang, TerasSamping, Water, roofAt} from './Atap';
import {TB} from './spots';
import {CUTS, EV, SEC, ramp, secAt} from './story';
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

/** How hard it rains (0..1) per section: full in the hook and the masalah, lighter in the solusi. */
const rainAt = (t: number) => {
	const s = secAt(t);
	if (s === 'hook' || s === 'recap' || s === 'cta' || s === 'back') return 1;
	return s.startsWith('m') ? 0.85 : 0.55;
};

/** The whole 3D world at story time t. `pose` overrides the camera (used by the thumbnail). */
export const Scene: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const m = useMemo(() => M(), []);
	const fx = useFx();
	const mat = useMemo(() => houseMatrix(0, 0), []);
	const pocket = useMemo(() => housePocket(0, 0), []);
	const st = roofAt(t);
	const s = st.s;
	const cam = pose ?? camPose(t);
	const showAngle = (s === 'm3' && t >= EV.angle3) || s === 's3';
	return (
		<>
			<fog attach="fog" args={['#B9C2C6', 30, 220]} />
			<Camera t={t} pose={pose} />
			<ambientLight intensity={1.0} />
			<hemisphereLight intensity={0.5} color="#DCE6EC" groundColor="#B8AE96" />
			<directionalLight
				position={[11, 21, 15]}
				intensity={1.15}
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
			<pointLight position={[0.2, 2.6, -2.5]} intensity={2.2} distance={6} color="#FFE9B8" />
			<Neighborhood m={m} />
			<SoilSection m={m} hole={pocket} squeeze={0} bulb={0} />
			<MainHouse m={m} matrix={mat} crack={0} good genteng={0} xray={st.xray} lampu="nyala" />
			<Footings m={m} />
			<Genteng t={t} m={m} st={st} />
			<Water t={t} fx={fx} st={st} />
			<Talang t={t} m={m} fx={fx} />
			<TerasSamping t={t} m={m} fx={fx} st={st} />
			{showAngle ? <Protractor a={st.pitch} /> : null}
			{s === 's6' ? <Ladder m={m} /> : null}
			<Rain t={t} k={rainAt(t)} fx={fx} near={cam.tg} />
		</>
	);
};

// ---------------------------------------------------------------------------
// 2D overlays
// ---------------------------------------------------------------------------

const RECAP = ['Cari sumber bocor dari atas', 'Ganti genteng retak/geser', 'Kemiringan sesuai genteng', 'Nok pakai pelapis lentur', 'Flashing di pertemuan tembok', 'Talang bersih & miring'];

const Pill: React.FC<{x: number; y: number; k: number; bg: string; color?: string; text: string; size?: number}> = ({x, y, k, bg, color = '#fff', text, size = 34}) =>
	k <= 0.01 ? null : (
		<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * k})`, opacity: Math.min(1, k * 1.5), fontFamily: FONT}}>
			<div style={{background: bg, color, border: `4px solid ${INK}`, borderRadius: 999, padding: '4px 20px 6px', boxShadow: `4px 4px 0 ${INK}`, fontWeight: 900, fontSize: size, letterSpacing: 1, whiteSpace: 'nowrap'}}>{text}</div>
		</div>
	);

/** Hook: "TAMBALAN KE-3" over Jefri's patch; M3/S3: the lean-to angle. Anchored to the 3D world. */
const WorldLabels: React.FC<{t: number; fps: number}> = ({t, fps}) => {
	const {width, height} = useVideoConfig();
	const screen = projector(camPose(t), width, height);
	const s = secAt(t);
	const els: React.ReactNode[] = [];
	if (s === 'hook' && t >= EV.patch3) {
		const p = screen([2.0, 4.0, -0.56]);
		const k = spring({frame: Math.round((t - EV.patch3) * fps), fps, config: {damping: 12, stiffness: 220}});
		els.push(<Pill key="p3" x={p.x} y={p.y - 120} k={k} bg="#FFFDF7" color={INK} text="TAMBALAN KE-3" />);
	}
	if ((s === 'm3' && t >= EV.angle3) || s === 's3') {
		const p = screen([TB.xw + 0.85, TB.top + 0.05, 0.02]);
		const raised = ramp(t, EV.raise[0], EV.raise[1]);
		const deg = Math.round(12 + (30 - 12) * raised);
		const k = spring({frame: Math.round((t - (s === 'm3' ? EV.angle3 : SEC.s3[0])) * fps), fps, config: {damping: 12, stiffness: 220}});
		const good = t >= EV.deg;
		els.push(<Pill key="deg" x={p.x} y={p.y} k={k} bg={good ? '#F2C14E' : s === 'm3' ? '#E5383B' : '#FFFDF7'} color={good ? INK : s === 'm3' ? '#fff' : INK} text={`±${deg}°`} size={40} />);
	}
	return <AbsoluteFill style={{pointerEvents: 'none'}}>{els}</AbsoluteFill>;
};

/** Rain mood: cooler, darker grade + diagonal streaks on the glass. */
const RainGrade: React.FC<{t: number}> = ({t}) => {
	const k = rainAt(t);
	return <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(60,80,100,0.30) 0%, rgba(80,95,110,0.12) 50%, rgba(40,50,60,0.18) 100%)', opacity: 0.6 + 0.4 * k}} />;
};

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** One cut: the whole edit plays at PACE (1.14×); ./vo is pre-tempo'd by the same factor, so picture and VO stay in sync. */
export const AtapBocorVideo: React.FC = () => {
	const {width, height, fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const real = (frame / fps) * PACE;
	const captions = useMemo(() => CAPTIONS.map((c) => ({...c, t: c.t / PACE, end: c.end === undefined ? undefined : c.end / PACE})), []);
	const voSet = VO_FILES as Record<string, string>;
	const t = storyT(real);
	const screenAt = realT(SEC.cta[0] + 0.15);
	const screenLen = realT(SEC.cta[1] - 0.15) - screenAt;
	const cutBlink = CUTS.some((c) => t >= c && t < c + 2 / fps) ? 0.25 : 0;
	const thunder = interpolate(t, [0.05, 0.1, 0.3, 0.35, 0.5], [0, 0.35, 0.05, 0.25, 0], clamp);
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
			<TopicHeader t={t} fps={fps} tag="ATAP" title="ATAP BOCOR TERUS" subtitle="6 hal biar atapmu nggak bocor lagi" hide={SEC.cta} />
			<RecapCards t={t} fps={fps} items={RECAP} win={SEC.recap} />
			<CtaPhone t={t} fps={fps} speed={PACE} win={SEC.cta} screenAt={screenAt} screenLen={screenLen} />
			<Disclaimer t={t} win={[SEC.m1[0], SEC.s6[1]]} text="Ukuran tipikal rumah tinggal · ikuti spesifikasi genteng & saran ahli" />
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
