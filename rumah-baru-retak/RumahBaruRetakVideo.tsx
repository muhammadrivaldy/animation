/**
 * FULL VIDEO (Site Cutaway): "Rumah Baru Udah Retak". Six masalah → solusi pairs on one corner of the house.
 * Hook (a one-year-old house cracks, Bu Rina startled) → ◀◀ the roof peels off and we cut to the same plot as a
 * building site "setahun lalu" → M1…S6 (hero column, hebel wall, floor fill) → ▶▶ the finished, uncracked house
 * (rangkuman) → ajakan caritukang.co → the camera glides back to shot 0.
 * Everything is derived from useCurrentFrame() on the story clock (story.ts).
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {FOOT_XS, HOUSE, houseMatrix} from './kit/layout';
import {M} from './kit/mats';
import {SoilSection, housePocket} from './kit/SoilSection';
import {FOG} from './kit/HookScene';
import {Neighborhood} from './kit/Neighborhood';
import {BrandTag, QuickCaptions} from './kit/QuickCaptions';
import {CtaPhone, Disclaimer, FONT, INK, RecapCards, RewindOverlay, TopicHeader} from './kit/BrandKit';
import {MainHouse} from './kit/bank/main-house';
import {useFx} from './fx';
import {Cast, stamperAt} from './Cast';
import {type CamPose, camPose} from './camera';
import {CakarAyam, Proyek, Stamper, siteHole, siteVisible} from './Proyek';
import {CUTS, EV, LIN, SEC, heatAt, ramp, secAt} from './story';
import {BRAND_PULSE, CAPTIONS, PACE, SFX, VO, realT, storyT} from './timing';
import {VO_FILES} from './vo';

export type {CamPose};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// ---------------------------------------------------------------------------
// Camera
// ---------------------------------------------------------------------------

const Camera: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const ref = useRef<THREE.PerspectiveCamera>(null);
	const {p, tg, fov} = pose ?? camPose(t);
	useLayoutEffect(() => {
		ref.current?.lookAt(...tg);
		ref.current?.updateProjectionMatrix();
	});
	return <PerspectiveCamera ref={ref} makeDefault position={p} fov={fov} near={0.05} far={600} />;
};

// ---------------------------------------------------------------------------
// The finished house (hook, ◀◀ peel, rangkuman → end)
// ---------------------------------------------------------------------------

/** ◀◀ the roof comes off top-down, one layer after the other, during EV.peel. */
const peelAt = (t: number) => {
	if (secAt(t) !== 'm1') return {genteng: 1, reng: 1, usuk: 1, gording: 1, kudaKuda: 1, plafon: 1, listplang: 1};
	const [a, b] = EV.peel;
	const step = (b - a) / 6;
	const off = (i: number) => 1 - ramp(t, a + i * step, a + (i + 1.4) * step, LIN);
	return {genteng: off(0), reng: off(1), usuk: off(2), listplang: off(2), plafon: off(3), gording: off(4), kudaKuda: off(5)};
};

const houseAt = (t: number) => {
	const s = secAt(t);
	if (s === 'hook' || s === 'm1') return {good: true, crack: s === 'hook' ? ramp(t, EV.crack[0], EV.crack[1], LIN) : 1, lampu: 'nyala' as const, perabot: 1, ...peelAt(t)};
	return {good: true, crack: 0, lampu: 'nyala' as const, perabot: 1, ...peelAt(t)};
};

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

/** The whole 3D world at story time t. `pose` overrides the camera (used by the thumbnail). */
export const Scene: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const m = useMemo(() => M(), []);
	const fx = useFx();
	const mat = useMemo(() => houseMatrix(0, 0), []);
	const pocket = useMemo(() => housePocket(0, 0), []);
	const site = siteVisible(t);
	const hole = useMemo(() => (site ? siteHole(t) : pocket), [site, secAt(t) === 'm6' || secAt(t) === 's6', pocket]);
	const h = houseAt(t);
	const heat = heatAt(t);
	const sunColor = new THREE.Color('#FFFFFF').lerp(new THREE.Color('#FFD9A0'), heat);
	const s = secAt(t);
	return (
		<>
			<fog attach="fog" args={[FOG, 50, 330]} />
			<Camera t={t} pose={pose} />
			<ambientLight intensity={1.15 + 0.15 * heat} />
			<hemisphereLight intensity={0.45} color="#E4EEF2" groundColor="#CDB894" />
			<directionalLight
				position={[11, 21, 15]}
				intensity={1.75 + 0.5 * heat}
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
				shadow-camera-far={80}
			/>
			<Neighborhood m={m} />
			<SoilSection m={m} hole={hole} squeeze={0} bulb={0} />
			{site ? (
				<>
					<Proyek t={t} m={m} fx={fx} />
					{s === 's6' ? <Stamper at={stamperAt(t)} t={t} on={t >= EV.tamp1[0] && t < EV.lk[0]} m={m} /> : null}
				</>
			) : (
				<>
					<MainHouse m={m} matrix={mat} {...h} />
					{/* the finished house stands on the same cakar ayam (front ones show in the soil cut) */}
					{FOOT_XS.flatMap((x) => [-0.1, HOUSE.z0 + 0.1].map((z) => <CakarAyam key={`${x}${z}`} m={m} cx={x} cz={z} />))}
				</>
			)}
		</>
	);
};

// ---------------------------------------------------------------------------
// 2D overlays
// ---------------------------------------------------------------------------

const RECAP = ['Sambungan besi ±40× diameter', 'Beton decking, besi ketutup', 'Bekisting bersih sebelum cor', 'Curing beton ±7 hari', 'Stek kolom ke dinding', 'Urug dipadatkan per lapis'];

/** "SETAHUN LALU" / "SETAHUN KEMUDIAN" chip under the header. */
const TimeChip: React.FC<{t: number; fps: number}> = ({t, fps}) => {
	const back = t >= EV.site && t < SEC.recap[0];
	const fwd = t >= SEC.recap[0] && t < SEC.cta[0];
	if (!back && !fwd) return null;
	const since = t - (back ? EV.site : SEC.recap[0]);
	const k = spring({frame: Math.round(since * fps), fps, config: {damping: 12, stiffness: 220}});
	return (
		<div style={{position: 'absolute', left: 0, width: 1080, top: 352, display: 'flex', justifyContent: 'center', fontFamily: FONT}}>
			<div style={{transform: `scale(${0.6 + 0.4 * k})`, opacity: k, background: back ? '#FFFDF7' : '#2BB673', color: back ? INK : '#fff', border: `4px solid ${INK}`, borderRadius: 999, padding: '4px 22px 5px', boxShadow: `4px 4px 0 ${INK}`, fontWeight: 900, fontSize: 30, letterSpacing: 2}}>
				{back ? '◀◀ SETAHUN LALU' : 'SETAHUN KEMUDIAN ▶▶'}
			</div>
		</div>
	);
};

/** S4: a wall calendar ticking from HARI 1 to HARI 7. */
const Calendar: React.FC<{t: number; fps: number}> = ({t, fps}) => {
	const [a, b] = EV.days;
	if (t < a - 0.1 || t >= SEC.s4[1]) return null;
	const day = Math.min(7, 1 + Math.floor(((t - a) / (b - a)) * 7));
	const k = spring({frame: Math.round((t - a + 0.1) * fps), fps, config: {damping: 13, stiffness: 200}});
	const out = interpolate(t, [SEC.s4[1] - 0.3, SEC.s4[1]], [1, 0], clamp);
	return (
		<div style={{position: 'absolute', right: 90, top: 470, width: 210, fontFamily: FONT, opacity: k * out, transform: `scale(${0.7 + 0.3 * k}) rotate(4deg)`}}>
			<div style={{background: '#E5383B', border: `4px solid ${INK}`, borderBottom: 'none', borderRadius: '16px 16px 0 0', color: '#fff', fontWeight: 900, fontSize: 30, textAlign: 'center', padding: '6px 0'}}>HARI</div>
			<div style={{background: '#FFFDF7', border: `4px solid ${INK}`, borderRadius: '0 0 16px 16px', boxShadow: `6px 6px 0 ${INK}`, color: INK, fontWeight: 900, fontSize: 110, textAlign: 'center', lineHeight: '150px'}}>{day}</div>
		</div>
	);
};

/** S3: a phone-camera viewfinder frame on "Foto dulu". */
const Viewfinder: React.FC<{t: number}> = ({t}) => {
	const k = interpolate(t, [EV.foto - 0.35, EV.foto - 0.15, EV.foto + 0.5, EV.foto + 0.8], [0, 1, 1, 0], clamp);
	if (k <= 0) return null;
	const c = (s: React.CSSProperties): React.CSSProperties => ({position: 'absolute', width: 90, height: 90, borderColor: '#fff', borderStyle: 'solid', borderWidth: 0, ...s});
	return (
		<AbsoluteFill style={{opacity: k}}>
			<div style={{position: 'absolute', left: 200, right: 200, top: 620, bottom: 720}}>
				<div style={c({left: 0, top: 0, borderLeftWidth: 10, borderTopWidth: 10})} />
				<div style={c({right: 0, top: 0, borderRightWidth: 10, borderTopWidth: 10})} />
				<div style={c({left: 0, bottom: 0, borderLeftWidth: 10, borderBottomWidth: 10})} />
				<div style={c({right: 0, bottom: 0, borderRightWidth: 10, borderBottomWidth: 10})} />
			</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** One cut: the whole edit plays at PACE (1.14×); ./vo is pre-tempo'd by the same factor, so picture and VO stay in sync. */
export const RumahBaruRetakVideo: React.FC = () => {
	const {width, height, fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const real = (frame / fps) * PACE;
	const captions = useMemo(() => CAPTIONS.map((c) => ({...c, t: c.t / PACE, end: c.end === undefined ? undefined : c.end / PACE})), []);
	const voSet = VO_FILES as Record<string, string>;
	const t = storyT(real);
	const screenAt = realT(SEC.cta[0] + 0.15);
	const screenLen = realT(SEC.cta[1] - 0.15) - screenAt;
	const cutBlink = CUTS.some((c) => t >= c && t < c + 2 / fps) || (t >= EV.site && t < EV.site + 2 / fps) ? 0.25 : 0;
	const flash = interpolate(t, [EV.foto, EV.foto + 0.04, EV.foto + 0.25], [0, 0.7, 0], clamp);
	const shock = interpolate(t, [EV.crack[0], EV.crack[0] + 0.05, EV.crack[0] + 0.25], [0, 0.18, 0], clamp);
	const heat = heatAt(t);
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg, #8FBFD9 0%, #BCD8E2 30%, #E2E5DA 55%, #E6E4D6 100%)'}}>
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,190,110,0.45) 0%, rgba(255,220,160,0.25) 50%, rgba(240,220,180,0) 100%)', opacity: heat}} />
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
			<AbsoluteFill style={{background: '#FFB36B', mixBlendMode: 'soft-light', opacity: 0.4 * heat}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,16,10,0.28) 100%)'}} />
			<RewindOverlay t={t} at={[EV.peel[0], EV.site]} />
			<RewindOverlay t={t} at={EV.rewind} />
			<Viewfinder t={t} />
			<AbsoluteFill style={{background: '#FFFFFF', opacity: flash + cutBlink + shock}} />
			<TopicHeader t={t} fps={fps} tag="STRUKTUR" title="RUMAH BARU RETAK" subtitle="6 hal biar rumah barumu nggak retak" hide={SEC.cta} />
			<TimeChip t={t} fps={fps} />
			<Calendar t={t} fps={fps} />
			<RecapCards t={t} fps={fps} items={RECAP} win={SEC.recap} />
			<CtaPhone t={t} fps={fps} speed={PACE} win={SEC.cta} screenAt={screenAt} screenLen={screenLen} />
			<Disclaimer t={t} win={[SEC.m1[0] + 1.2, SEC.s6[1]]} text="Ukuran tipikal rumah tinggal · ikuti gambar struktur & saran ahli" />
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
