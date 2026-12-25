/**
 * FULL VIDEO (Site Cutaway): "Pintu Buka ke Mana?". Mas Bima's first night in his new house ends with the front
 * door hanging off its hinges and the TV gone, though the deadbolt is still out → M1 (night replay: an outward
 * door has its hinges outside; pins out, leaf lifted) → S1 (house doors open inwards) → M2/S2 (a door that already
 * opens outwards gets anti-maling hinge bolts) → M3 (the aula: fire, the crush slams the inward exit shut) → S3
 * (exit opens outwards with a panic bar) → rangkuman → ajakan caritukang.co → back to shot 0.
 * Everything is derived from useCurrentFrame() on the story clock (story.ts).
 *
 * Review cut: no VO yet — captions run on estimated word timings (words.ts).
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {M} from './kit/mats';
import {SoilSection, housePocket} from './kit/SoilSection';
import {Neighborhood} from './kit/Neighborhood';
import {BrandTag, QuickCaptions} from './kit/QuickCaptions';
import {CtaPhone, Disclaimer, RecapCards, RewindOverlay, TopicHeader} from './kit/BrandKit';
import {Cast} from './Cast';
import {Rumah} from './Rumah';
import {AulaSet, alarmAt} from './Aula';
import {type CamPose, camPose} from './camera';
import {CUTS, EV, SEC, ramp} from './story';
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

/** 1 = night (the first night + the night replay), 0 = day; the loop-back fades to night again. */
export const nightAt = (t: number) => {
	if (t < SEC.m1[0]) return 1 - ramp(t, EV.dawn[0], EV.dawn[1]);
	if (t < SEC.s1[0]) return 1 - ramp(t, EV.rewind1[0], EV.rewind1[1]);
	if (t >= SEC.back[0]) return ramp(t, EV.night[0], EV.night[1]);
	return 0;
};

const mixC = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
const SKY_DAY = ['#9CC9E6', '#BFDDEB', '#E4EEE6', '#E9E6D8'];
const SKY_NIGHT = ['#0B1428', '#16233D', '#26354E', '#2E3A4C'];

/** The whole 3D world at story time t. `pose` overrides the camera (used by the thumbnail). */
export const Scene: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const m = useMemo(() => M(), []);
	const pocket = useMemo(() => housePocket(0, 0), []);
	const n = nightAt(t);
	return (
		<>
			<fog attach="fog" args={[mixC('#D7DEE2', '#1C2536', n), 30, 220 - 80 * n]} />
			<Camera t={t} pose={pose} />
			<ambientLight intensity={1.1 - 0.78 * n} color={mixC('#FFFFFF', '#8FA6D6', n)} />
			<hemisphereLight intensity={0.5 - 0.3 * n} color={mixC('#EAF2F8', '#4A5E86', n)} groundColor={mixC('#B8AE96', '#1E2230', n)} />
			<directionalLight
				position={n > 0.5 ? [-9, 18, 12] : [11, 21, 15]}
				intensity={1.5 - 1.15 * n}
				color={mixC('#FFF6E8', '#9DB4FF', n)}
				castShadow
				shadow-mapSize={[4096, 4096]}
				shadow-bias={-0.0004}
				shadow-normalBias={0.02}
				shadow-camera-left={-45}
				shadow-camera-right={30}
				shadow-camera-top={30}
				shadow-camera-bottom={-30}
				shadow-camera-near={1}
				shadow-camera-far={90}
			/>
			<Neighborhood m={m} />
			<SoilSection m={m} hole={pocket} squeeze={0} bulb={0} />
			<Rumah t={t} m={m} night={n} />
			<AulaSet t={t} m={m} />
		</>
	);
};

// ---------------------------------------------------------------------------
// 2D overlays
// ---------------------------------------------------------------------------

const RECAP = ['Pintu rumah buka ke dalam', 'Terlanjur keluar? Engsel anti maling', 'Pintu aula buka ke luar + palang dorong'];
// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** One cut: the whole edit plays at PACE (1.14×); ./vo is pre-tempo'd by the same factor, so picture and VO stay in sync. */
export const PintuRumahVideo: React.FC<{at?: number}> = ({at}) => {
	const {width, height, fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const real = at === undefined ? (frame / fps) * PACE : realT(at);
	const captions = useMemo(() => CAPTIONS.map((c) => ({...c, t: c.t / PACE, end: c.end === undefined ? undefined : c.end / PACE})), []);
	const voSet = VO_FILES as Record<string, string>;
	const t = at ?? storyT(real);
	const n = nightAt(t);
	const screenAt = realT(SEC.cta[0] + 0.15);
	const screenLen = realT(SEC.cta[1] - 0.15) - screenAt;
	const cutBlink = CUTS.some((c) => t >= c && t < c + 2 / fps) ? 0.25 : 0;
	const flash = Math.max(0, 1 - Math.abs(t - EV.robbed) / 0.12) * 0.75;
	const alarm = alarmAt(t);
	const sky = SKY_DAY.map((c, i) => mixC(c, SKY_NIGHT[i], n));
	return (
		<AbsoluteFill style={{background: `linear-gradient(180deg, ${sky[0]} 0%, ${sky[1]} 40%, ${sky[2]} 70%, ${sky[3]} 100%)`}}>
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
			<Cast t={t} night={n} />
			<AbsoluteFill style={{background: `rgba(24,38,92,${0.62 * n})`, mixBlendMode: 'multiply'}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,16,10,0.24) 100%)'}} />
			{alarm > 0 ? <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 40%, rgba(255,40,30,0) 40%, rgba(255,40,30,${0.32 * alarm}) 100%)`}} /> : null}
			<AbsoluteFill style={{background: '#FFFFFF', opacity: Math.max(cutBlink, flash)}} />
			<RewindOverlay t={t} at={EV.rewind1} />
			<RewindOverlay t={t} at={EV.rewind3} />
			<TopicHeader t={t} fps={fps} tag="KEAMANAN" title="PINTU BUKA KE MANA?" subtitle="rumah ke dalam, aula ke luar" hide={SEC.cta} />
			<RecapCards t={t} fps={fps} items={RECAP} win={SEC.recap} />
			<CtaPhone t={t} fps={fps} speed={PACE} win={SEC.cta} screenAt={screenAt} screenLen={screenLen} />
			<Disclaimer t={t} win={[SEC.s1[0] + 0.8, SEC.s2[1]]} text="Rumah tinggal: anjuran keamanan, bukan aturan wajib" />
			<Disclaimer t={t} win={[SEC.s3[0] + 0.8, SEC.s3[1]]} text="Ruang ramai: Permen PUPR 14/2017 · ikuti arahan ahli & damkar" />
			<QuickCaptions chunks={captions} />
			<BrandTag pulse={real >= BRAND_PULSE[0] && real < BRAND_PULSE[1] ? Math.sin(((real - BRAND_PULSE[0]) / (BRAND_PULSE[1] - BRAND_PULSE[0])) * Math.PI) : 0} />
			{at === undefined
				? VO.filter((v) => voSet[v.file]).map((v) => (
						<Sequence key={v.file} from={Math.round((v.at / PACE) * fps)} layout="none">
							<Html5Audio src={voSet[v.file]} />
						</Sequence>
					))
				: null}
			{at === undefined
				? SFX.map((x, i) => (
						<Sequence key={i} from={Math.round((x.at / PACE) * fps)} layout="none">
							<Html5Audio src={staticFile(`sfx/${x.file}.mp3`)} volume={x.vol} />
						</Sequence>
					))
				: null}
		</AbsoluteFill>
	);
};
