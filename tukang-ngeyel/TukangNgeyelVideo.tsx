/**
 * FULL VIDEO: "Tukang Ngeyel" — a short drama (new format). Jefri builds Bu Rina's roof upside down (both slopes
 * into a talang in the middle of the house); the rain pours into her living room; they fight in the yard, the
 * kampung gathers, Pak Bambang (police) and Pak Joko (tukang senior) step in, Jefri is driven away, Pak Joko
 * rebuilds the house as a two-storey home with a kanopi, Bu Rina proposes, Pak Joko politely declines
 * (thinking of his wife and child), TAMAT, then the caritukang.co invitation.
 *
 * Review cut: no VO yet — dialog is shown as subtitles and mouths flap on estimated word timings.
 * Everything is derived from useCurrentFrame() on the story clock (story.ts).
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {houseMatrix} from './kit/layout';
import {M} from './kit/mats';
import {SoilSection, housePocket, pitHole} from './kit/SoilSection';
import {BrandTag} from './kit/QuickCaptions';
import {CtaPhone, TopicHeader} from './kit/BrandKit';
import {MainHouse} from './kit/bank/main-house';
import {Rumah2Lantai} from './kit/bank/rumah-2-lantai';
import {Kampung} from './Kampung';
import {MobilPolisi} from './MobilPolisi';
import {carAt} from './carPath';
import {Leaks, Rain, RunOff, WetYard, useWaterMats} from './Air';
import {Cast} from './Cast';
import {type CamPose, CUT_TIMES, camPose} from './camera';
import {Card, Exclaim, Hearts, RoofExplain, SirenWash, Subtitles, ThoughtBubble} from './Overlays';
import {R2} from './spots';
import {ACT, B, EV, LINES, R2_FROM, clamp01, ramp, win} from './story';
import {SFX} from './sfx';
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

/** Weather 0 = sunny, 1 = heavy overcast rain. */
export const stormAt = (t: number) => 1 - ramp(t, EV.rainOff[0], EV.rainOff[1] + 1.5);
/** Time-lapse light swing while the old roof comes down and the new house goes up. */
const lapseAt = (t: number) => win(t, B('bongkar').t0, B('bongkar').t0 + 0.5, B('bangun').t1 - 0.6, B('bangun').t1);

const NO_HOLE = pitHole(100, 101, -1, 0);

/** The house's props at t (roof water, door, the old roof coming down). */
const houseAt = (t: number) => {
	const [b0, b1] = EV.bongkar;
	const bk = ramp(t, b0, b1, (x) => x);
	const part = (a: number, b: number) => 1 - clamp01((bk - a) / (b - a));
	return {
		talangAir: Math.max(ramp(t, EV.talang[0], EV.talang[1]) * (1 - ramp(t, B('keluar').t0 + 1, B('rina3').t0)), ramp(t, B('joko3').t0 + 0.2, B('joko3').t0 + 0.8) * (1 - ramp(t, B('joko3').t1, B('jefri4').t0 + 0.5))),
		pintu: win(t, B('keluar').t0, B('keluar').t0 + 0.4, B('keluar').t1, B('keluar').t1 + 0.6),
		genteng: part(0, 0.35),
		reng: part(0.25, 0.5),
		usuk: part(0.4, 0.65),
		gording: part(0.55, 0.8),
		kudaKuda: part(0.7, 0.95),
		lampu: t < ACT.hujan[1] ? ('nyala' as const) : ('none' as const),
	};
};

/** The whole 3D world at story time t. */
export const Scene: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const m = useMemo(() => M(), []);
	const wm = useWaterMats();
	const mat = useMemo(() => houseMatrix(0, 0), []);
	const pocket = useMemo(() => housePocket(0, 0), []);
	const final = t >= R2_FROM;
	const storm = stormAt(t);
	const lapse = lapseAt(t);
	const h = houseAt(t);
	const car = carAt(t);
	// the sun sweeps across during the time-lapse
	const sunA = lapse > 0 ? -1.2 + 2.4 * ((t - B('bongkar').t0) / (B('bangun').t1 - B('bongkar').t0)) : 0.55;
	const sun: [number, number, number] = [Math.sin(sunA) * 24, 21 * (1 - 0.35 * Math.abs(Math.sin(sunA))), 15];
	const sunColor = new THREE.Color('#FFF6E8').lerp(new THREE.Color('#FFC889'), lapse * Math.abs(Math.sin(sunA)));
	// the leak: overflow from 'luber', still running during Pak Joko's section explanation
	const spill = Math.max(ramp(t, EV.bocor - 0.6, EV.bocor) * (1 - ramp(t, B('keluar').t0, B('keluar').t0 + 0.3)), ramp(t, B('joko3').t0 + 0.6, B('joko3').t0 + 1.2) * (1 - ramp(t, B('joko3').t1, B('jefri4').t0 + 0.3)));
	const leak = t < B('keluar').t0 + 0.3 ? ramp(t, EV.bocor, B('rina1').t1, (x) => x) : t >= B('joko3').t0 && t < B('jefri4').t0 + 0.3 ? 0.9 : 0;
	const pool = t < B('keluar').t0 ? ramp(t, EV.bocor + 0.8, B('rina1').t1 + 0.5, (x) => x) : t < R2_FROM ? 0.9 : 0;
	const rainOn = storm > 0.02 || (t >= B('joko3').t0 && t < B('jefri4').t0);
	return (
		<>
			<fog attach="fog" args={[storm > 0.5 ? '#AEB6BA' : '#D7DEE2', 30 - 10 * storm, 220 - 90 * storm]} />
			<Camera t={t} pose={pose} />
			<ambientLight intensity={1.1 - 0.25 * storm} />
			<hemisphereLight intensity={0.5} color={storm > 0.5 ? '#C9D2D8' : '#EAF2F8'} groundColor="#B8AE96" />
			<directionalLight
				position={sun}
				intensity={1.55 - 1.0 * storm}
				color={sunColor}
				castShadow
				shadow-mapSize={[4096, 4096]}
				shadow-bias={-0.0004}
				shadow-normalBias={0.02}
				shadow-camera-left={-30}
				shadow-camera-right={30}
				shadow-camera-top={30}
				shadow-camera-bottom={-30}
				shadow-camera-near={1}
				shadow-camera-far={90}
			/>
			<Kampung m={m} final={final} />
			<SoilSection m={m} hole={final ? NO_HOLE : pocket} squeeze={0} bulb={0} />
			{final ? (
				<group position={R2}>
					<Rumah2Lantai m={m} t={t} mode="plan" cutaway={1 - ramp(t, EV.bangun[0], EV.bangun[1])} kanopi kanopiRoof="polycarbonate" />
				</group>
			) : (
				<>
					<MainHouse m={m} matrix={mat} crack={0} atap="terbalik" plafon={1} {...h} />
					<RunOff t={t} k={t < B('keluar').t0 ? ramp(t, B('flow').t0, B('flow').t0 + 0.6) : t >= B('joko3').t0 && t < B('jefri4').t0 ? 1 : 0} />
					<Leaks t={t} spill={spill} leak={leak} pool={pool} mats={wm} />
					<WetYard k={1 - ramp(t, B('sirene').t0, B('pergi').t1)} />
				</>
			)}
			<Rain t={t} k={rainOn ? Math.max(storm, 0.8) : 0} mats={wm} near={[0, 0, -2.5]} />
			{car.visible ? (
				<group position={[car.x, 0, car.z]} rotation={[0, car.h, 0]}>
					<MobilPolisi flash={t} sirene={t < B('pergi').t1} wheel={car.wheel} steer={car.steer} door={win(t, EV.masuk - 0.5, EV.masuk - 0.15, EV.masuk + 0.45, EV.masuk + 0.8)} brake={car.moving && t < EV.carIn[1] + 0.1} />
				</group>
			) : null}
		</>
	);
};

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** `at` (seconds) freezes the video at a story time (stills / contact sheets). */
/** The brand tag punches while the narrator says "caritukang dot ko" (Scribe word times). */
const DOMAIN = (() => {
	const w = LINES.find((l) => l.id === 'cta')!.words.find((x) => x.w.toLowerCase().startsWith('caritukang'))!;
	return [w.start, w.end + 0.3] as const;
})();

export const TukangNgeyelVideo: React.FC<{at?: number}> = ({at}) => {
	const {width, height, fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const t = at ?? frame / fps;
	const storm = stormAt(t);
	const cutBlink = CUT_TIMES.some((c) => t >= c && t < c + 2 / fps) ? 0.3 : 0;
	const [c0, c1] = ACT.cta;
	const sky = storm > 0.5 ? 'linear-gradient(180deg, #7D8A93 0%, #9AA6AD 45%, #B9BFBE 75%, #C8C6BA 100%)' : 'linear-gradient(180deg, #9CC9E6 0%, #BFDDEB 40%, #E4EEE6 70%, #E9E6D8 100%)';
	return (
		<AbsoluteFill style={{background: sky}}>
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
			{/* rain dims the picture; vignette */}
			<AbsoluteFill style={{background: `rgba(40,52,62,${0.16 * storm})`}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,16,10,0.24) 100%)'}} />
			<SirenWash t={t} />
			<RoofExplain t={t} />
			<Hearts t={t} />
			<Exclaim t={t} />
			<ThoughtBubble t={t} />
			<AbsoluteFill style={{background: '#FFFFFF', opacity: cutBlink}} />
			<TopicHeader t={t} fps={fps} tag="CERITA" title="TUKANG NGEYEL" subtitle="atapnya dibikin kebalik!" hide={[ACT.ribut[0], c1 + 1]} />
			<Card t={t} win={[B('kartu').t0, B('kartu').t1]} small="Pak Joko mulai kerja…" big="3 BULAN KEMUDIAN" solid />
			<Card t={t} win={[B('tamat').t0 + 0.4, B('tamat').t1]} big="TAMAT" color="#FFFFFF" />
			<CtaPhone t={t} fps={fps} speed={1} win={[c0, c1]} screenAt={c0 + 0.2} screenLen={c1 - c0 - 0.4} />
			<Subtitles />
			<BrandTag pulse={t >= DOMAIN[0] && t < DOMAIN[1] ? Math.sin(((t - DOMAIN[0]) / (DOMAIN[1] - DOMAIN[0])) * Math.PI) : 0} />
			{LINES.filter((l) => VO_FILES[l.id]).map((l) => (
				<Sequence key={l.id} from={Math.round(l.s0 * fps)} layout="none">
					<Html5Audio src={VO_FILES[l.id]} />
				</Sequence>
			))}
			{SFX.map((x, i) => (
				<Sequence key={i} from={Math.round(x.at * fps)} durationInFrames={x.dur ? Math.round(x.dur * fps) : undefined} layout="none">
					<Html5Audio src={staticFile(`sfx/${x.file}.mp3`)} volume={x.fade && x.dur ? (f) => x.vol * Math.min(1, Math.max(0, (x.dur! - f / fps) / x.fade!)) : x.vol} loop={x.loop} />
				</Sequence>
			))}
		</AbsoluteFill>
	);
};
