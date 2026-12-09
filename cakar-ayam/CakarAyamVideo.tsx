/**
 * FULL VIDEO (≈72 s with VO, Site Cutaway): "Rumah bisa miring kalau pondasinya asal".
 * Hook → MASALAH/SOLUSI ×4 (cakar ayam close-ups in the sectioned ground) → rangkuman →
 * ajakan caritukang.co → camera glides back to the very first shot so the loop feels seamless.
 * Everything is derived from useCurrentFrame(); shots hard-cut at section boundaries.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {Line, PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, Easing, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {FOOT, FOOT_XS, HOUSE, SITE, applyM, houseMatrix} from './kit/layout';
import {M} from './kit/mats';
import {Neighborhood, POLES, POLE_H, POLE_X, sag} from './kit/Neighborhood';
import {SoilSection, housePocket, pitHole} from './kit/SoilSection';
import {MainHouse} from './kit/MainHouse';
import {FootingSite, FootingSolid, ShallowFooting, SpreadLoad, digBottom} from './Footing';
import {CREEP, Dust, FOG, IO, JOLT, type Key, Lamp, Load, SHOTS, WHIP, lerp3, noise, settle} from './kit/HookScene';
import {BrandTag, QuickCaptions} from './kit/QuickCaptions';
import {EV, SEC, pop, ramp, secAt} from './story';
import {CtaPhone, Disclaimer, RecapCards, RewindOverlay, TopicHeader} from './kit/BrandKit';
import {BRAND_PULSE, CAPTIONS, PACE, SFX, VO, realT, storyT} from './timing';
import {VO_FILES} from './vo';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (x: number) => x;

// ---------------------------------------------------------------------------
// Captions (quick-cut, 1–3 words)
// ---------------------------------------------------------------------------

// Captions live on the real (VO) clock: see timing.ts.

// ---------------------------------------------------------------------------
// Camera: one key list per section, hard cuts between sections
// ---------------------------------------------------------------------------

const sample = (keys: Key[], t: number) => {
	let i = 0;
	while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
	const a = keys[i];
	const b = keys[i + 1];
	const raw = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
	const k = (b.ease ?? IO)(raw);
	return {p: lerp3(a.p, b.p, k), tg: lerp3(a.tg, b.tg, k), fov: a.fov + (b.fov - a.fov) * k};
};

const HOOK_END = sample(SHOTS, SEC.hook[1]);
const C = FOOT.cx;
const DZ = SITE.cz - FOOT.cz; // site footing sits further back than the house column
const back = (keys: Key[]): Key[] => keys.map((k) => ({...k, p: [k.p[0], k.p[1], k.p[2] + DZ], tg: [k.tg[0], k.tg[1], k.tg[2] + DZ]}));
const CAM: Record<string, Key[]> = {
	hook: SHOTS,
	s1: [
		{t: 9.8, ...HOOK_END},
		{t: 10.6, ...HOOK_END, ease: LIN},
		{t: 12.0, p: [2.6, 1.6, 15.2], tg: [0.1, -0.1, -1.2], fov: 42, ease: IO},
		{t: 15.6, p: [2.2, 1.2, 13.8], tg: [0.1, -0.25, -1.2], fov: 42, ease: LIN},
	],
	m2: [
		{t: 15.6, p: [3.5, 0.75, 4.9], tg: [C, -0.3, -0.3], fov: 40},
		{t: 19.6, p: [3.0, 0.45, 3.9], tg: [C, -0.4, -0.3], fov: 40, ease: LIN},
	],
	s2: back([
		{t: 19.6, p: [4.7, 2.0, 6.1], tg: [C - 0.1, -0.4, -0.5], fov: 42},
		{t: 22.9, p: [4.1, 1.3, 5.4], tg: [C, -0.6, -0.5], fov: 42, ease: LIN},
		{t: 23.5, p: [3.1, -0.25, 4.3], tg: [C, -0.85, -0.45], fov: 40, ease: WHIP},
		{t: 25.6, p: [2.95, -0.4, 3.9], tg: [C, -0.9, -0.45], fov: 40, ease: LIN},
	]),
	m3: [
		{t: 25.6, p: [C + 1.0, 0.45, 1.75], tg: [C, -1.38, SITE.cz], fov: 40},
		{t: 30.4, p: [C + 0.8, 0.2, 1.45], tg: [C, -1.4, SITE.cz], fov: 40, ease: LIN},
	],
	s3: [
		{t: 30.4, p: [C + 1.0, 0.25, 1.9], tg: [C, -1.25, SITE.cz], fov: 40},
		{t: 32.8, p: [C + 0.85, -0.05, 1.5], tg: [C, -1.3, SITE.cz], fov: 40, ease: LIN},
		{t: 33.7, p: [C + 1.25, 0.25, 2.0], tg: [C, -0.75, SITE.cz], fov: 42, ease: IO},
		{t: 34.5, p: [C + 1.15, 0.15, 1.85], tg: [C, -0.8, SITE.cz], fov: 42, ease: LIN},
		{t: 35.0, p: [C + 0.15, -0.8, 0.7], tg: [C - 0.35, -1.28, -0.2], fov: 36, ease: IO},
		{t: 35.7, p: [C + 0.12, -0.82, 0.66], tg: [C - 0.35, -1.28, -0.2], fov: 36, ease: LIN},
		{t: 36.4, p: [C + 1.0, 0.05, 1.8], tg: [C, -1.05, SITE.cz], fov: 40, ease: IO},
	],
	m4: back([
		{t: 36.4, p: [3.9, 0.9, 4.3], tg: [C + 0.1, 0.0, -0.3], fov: 46},
		{t: 41.0, p: [3.2, 0.8, 4.6], tg: [C + 0.1, 0.15, -0.3], fov: 46, ease: LIN},
	]),
	s4: back([
		{t: 41.0, p: [5.3, 2.7, 6.5], tg: [C, 0.1, -0.6], fov: 42},
		{t: 42.2, p: [4.7, 2.3, 6.1], tg: [C, 0.1, -0.6], fov: 42, ease: LIN},
		{t: 42.8, p: [3.3, 0.6, 3.7], tg: [C + 0.05, -0.2, -0.2], fov: 42, ease: WHIP},
		{t: 44.0, p: [3.2, 0.45, 3.45], tg: [C + 0.05, -0.3, -0.2], fov: 42, ease: LIN},
		{t: 44.6, p: [4.6, 1.6, 5.2], tg: [C, -0.1, -0.4], fov: 42, ease: IO},
		{t: 45.4, p: [4.4, 1.4, 5.0], tg: [C, -0.1, -0.4], fov: 42, ease: LIN},
		{t: 46.0, p: [3.6, -0.05, 3.9], tg: [C, -0.6, -0.3], fov: 42, ease: IO},
		{t: 48.0, p: [3.8, 0.05, 4.3], tg: [C, -0.6, -0.3], fov: 42, ease: LIN},
	]),
	end: [
		{t: 48.0, p: [8.4, 4.0, 13.4], tg: [0.2, 0.2, -2.8], fov: 42},
		{t: 52.0, p: [10.0, 5.4, 16.2], tg: [0.3, 0.8, -3.2], fov: 42, ease: LIN},
		{t: 58.5, p: [12.6, 8.2, 22.4], tg: [0.35, 2.3, -5.0], fov: 41, ease: LIN},
		{t: 60.5, p: SHOTS[0].p, tg: SHOTS[0].tg, fov: SHOTS[0].fov, ease: IO},
	],
};
const camKeys = (t: number) => {
	const s = secAt(t);
	if (s === 'recap' || s === 'cta' || s === 'back') return CAM.end;
	return CAM[s];
};

export type CamPose = {p: V3; tg: V3; fov: number};

const Camera: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const ref = useRef<THREE.PerspectiveCamera>(null);
	const s = pose ? {p: pose.p, tg: pose.tg, fov: pose.fov} : sample(camKeys(t), t);
	const amp =
		(t >= JOLT && t < SEC.hook[1] ? 0.16 * Math.exp(-(t - JOLT) / 0.32) : 0) +
		(t > CREEP[0] && t < CREEP[1] ? 0.012 : 0) +
		(t > EV.shallowSink[0] && t < EV.shallowSink[1] ? 0.006 : 0) +
		(t > EV.snap[0] && t < EV.snap[0] + 0.5 ? 0.03 * Math.exp(-(t - EV.snap[0]) / 0.12) : 0);
	const sh: V3 = [noise(t, 1) * amp, noise(t, 2) * amp, noise(t, 3) * amp * 0.5];
	const p: V3 = [s.p[0] + sh[0], s.p[1] + sh[1], s.p[2] + sh[2]];
	const tg: V3 = [s.tg[0] + sh[0] * 0.6, s.tg[1] + sh[1] * 0.6, s.tg[2]];
	useLayoutEffect(() => {
		ref.current?.lookAt(...tg);
		ref.current?.updateProjectionMatrix();
	});
	return <PerspectiveCamera ref={ref} makeDefault position={p} fov={s.fov} near={0.05} far={600} />;
};

// ---------------------------------------------------------------------------
// World state
// ---------------------------------------------------------------------------

const REWIND = [SEC.s1[0], SEC.s1[0] + 0.7] as const;

/** The whole 3D world at story time t. `pose` overrides the section camera (used by the thumbnail). */
export const Scene: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const m = useMemo(() => M(), []);
	const sec = secAt(t);
	const site = t >= SEC.m2[0] && t < SEC.recap[0];
	const good = t >= REWIND[1] && !site;

	// house settlement: hook → rewind → level
	let st = settle(Math.min(t, SEC.hook[1]));
	if (t >= REWIND[0]) {
		const k = ramp(t, REWIND[0], REWIND[1], Easing.inOut(Easing.cubic));
		st = {...st, tilt: st.tilt * (1 - k), drop: st.drop * (1 - k), squeeze: st.squeeze * (1 - k), crack: st.crack * (1 - k)};
	}
	const mat = houseMatrix(st.tilt, st.drop);
	const hookBulb = sec === 'hook' ? interpolate(t, [5.6, 6.1], [0, 1], clamp) * (0.5 + 0.18 * Math.sin(t * 7)) : 0;
	const rewindBulb = t >= REWIND[0] && t < REWIND[1] ? 0.5 * (1 - ramp(t, REWIND[0], REWIND[1])) : 0;
	const hole = site ? pitHole(C - FOOT.pitHalf, C + FOOT.pitHalf, SITE.pitBack, sec === 'm2' ? 5 : digBottom(t)) : housePocket(st.tilt, st.drop);
	const wireEnd = applyM(mat, [HOUSE.x1 + 0.08, HOUSE.wallTop - 0.15, -0.5]);

	// SOLUSI #1: footings rise, load spreads
	const growL = ramp(t, 10.8, 12.0, Easing.out(Easing.cubic));
	const growR = ramp(t, 11.1, 12.3, Easing.out(Easing.cubic));
	const spreadK = sec === 's1' ? ramp(t, 12.6, 13.8) * (1 - ramp(t, 15.2, 15.55)) : 0;

	return (
		<>
			<fog attach="fog" args={[FOG, 50, 330]} />
			<Camera t={t} pose={pose} />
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
			<Neighborhood m={m} />
			<SoilSection m={m} hole={hole} squeeze={st.squeeze} bulb={hookBulb + rewindBulb} />
			{!site ? (
				<>
					<MainHouse m={m} matrix={mat} crack={st.crack} good={good} />
					<Lamp m={m} mat={mat} t={t} />
					<Line points={sag([POLE_X - 0.1, POLE_H - 1.6, POLES[0]], wireEnd, 0.22)} color="#2A2B2D" lineWidth={1.6} />
				</>
			) : null}
			{sec === 'hook' ? (
				<>
					<Dust t={t} />
					<Load m={m} mat={mat} t={t} />
				</>
			) : null}
			{good
				? FOOT_XS.map((x, i) => (
						<group key={x}>
							<FootingSolid m={m} cx={x} bottom={FOOT.lkTop} pedTop={FOOT.pedTop} layers grow={sec === 's1' ? (i ? growR : growL) : 1} />
							<SpreadLoad cx={x} top={0.0} base={FOOT.lkTop} k={spreadK} t={t} color="#2BB673" />
						</group>
					))
				: null}
			{sec === 'm2' ? <ShallowFooting m={m} t={t} /> : null}
			{site && sec !== 'm2' ? <FootingSite m={m} t={t} /> : null}
		</>
	);
};

// ---------------------------------------------------------------------------
// 2D overlays: locked caritukang kit (BrandKit.tsx) fed with this video's content
// ---------------------------------------------------------------------------

const RECAP = ['Cakar ayam di tiap kolom', 'Gali sampai tanah keras', 'Pasir + lantai kerja + decking', 'Stek lurus & dikunci, baru dicor'];
const SCREEN_AT = realT(SEC.cta[0] + 0.15); // real seconds
const SCREEN_LEN = realT(SEC.cta[1] - 0.15) - SCREEN_AT;

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** One cut: the whole edit plays at PACE (1.14×); ./vo is pre-tempo'd by the same factor, so picture and VO stay in sync. */
export const CakarAyamVideo: React.FC = () => {
	const {width, height, fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const real = (frame / fps) * PACE;
	const captions = useMemo(() => CAPTIONS.map((c) => ({...c, t: c.t / PACE, end: c.end === undefined ? undefined : c.end / PACE})), []);
	const voSet = VO_FILES; // bundled from ./vo (see vo.ts), already at PACE
	const t = storyT(real); // the scene runs on the story clock, warped to fit the VO
	const flash = interpolate(t, [JOLT, JOLT + 0.05, JOLT + 0.25], [0, 0.35, 0], clamp);
	// hard cuts get a 2-frame white blink to feel like an edit, not a glitch
	const cutBlink = [SEC.m2[0], SEC.s2[0], SEC.m3[0], SEC.s3[0], SEC.m4[0], SEC.s4[0], SEC.recap[0]].some((c) => t >= c && t < c + 2 / fps) ? 0.25 : 0;
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg, #8FBFD9 0%, #BCD8E2 30%, #E2E5DA 55%, #E6E4D6 100%)'}}>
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
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,16,10,0.28) 100%)'}} />
			<AbsoluteFill style={{background: '#FFFFFF', opacity: flash + cutBlink}} />
			<RewindOverlay t={t} at={REWIND} />
			<TopicHeader t={t} fps={fps} tag="PONDASI" title="CAKAR AYAM" subtitle="4 hal biar rumah nggak miring" hide={SEC.cta} />
			<RecapCards t={t} fps={fps} items={RECAP} win={SEC.recap} />
			<CtaPhone t={t} fps={fps} speed={PACE} win={SEC.cta} screenAt={SCREEN_AT} screenLen={SCREEN_LEN} />
			<Disclaimer t={t} win={[SEC.m2[0], SEC.s4[1]]} text="Ukuran tipikal rumah 1 lantai · ikuti gambar struktur & saran ahli" />
			<QuickCaptions chunks={captions} />
			<BrandTag pulse={real >= BRAND_PULSE[0] && real < BRAND_PULSE[1] ? Math.sin(((real - BRAND_PULSE[0]) / (BRAND_PULSE[1] - BRAND_PULSE[0])) * Math.PI) : 0} />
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
