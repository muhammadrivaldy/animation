/**
 * FULL VIDEO (Site Cutaway): "Ganti rangka atap kayu ke baja ringan" — the whole renovation, step by step.
 * Hook (wood frame → baja ringan) → Pak Darmo asks Pak Joko in front of the musholla (close-up dialogue,
 * the camera slides between speakers) → one glide down the street into the house → tahap 1…7 (one hard
 * cut per tahap, a "HARI n" chip per day, sky + sun per time of day) → beres → rangkuman → ajakan
 * caritukang.co → the camera glides back to shot 0 so the loop feels seamless.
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
import {FOG} from './kit/HookScene';
import {BrandTag, QuickCaptions} from './kit/QuickCaptions';
import {CtaPhone, Disclaimer, FONT, INK, RecapCards, TopicHeader} from './kit/BrandKit';
import {type Lampu, MainHouse, type RoofLayer} from './kit/bank/main-house';
import {type BajaPart, RangkaAtapBajaRingan} from './kit/bank/rangka-atap-baja-ringan';
import {PlafonGypsum} from './kit/bank/plafon-gypsum';
import {Kampung} from './Kampung';
import {Cast, perabotAt} from './Cast';
import {type CamPose, camPose} from './camera';
import {Drill, Kopong, Ladder, Prop, RingCheck, Stack, ThrownTile, TrussTape} from './Renovasi';
import {RAKIT, STACK} from './spots';
import {CUTS, EV, SEC, type Sec, dayAt, inSec, ramp, secAt, waktuAt} from './story';
import {BRAND_PULSE, CAPTIONS, PACE, SFX, VO, realT, storyT} from './timing';
import {VO_FILES} from './vo';

export type {CamPose};
const LIN = (x: number) => x;
const after = (t: number, s: Sec) => t >= SEC[s][0];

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
// House + roof state at story time t
// ---------------------------------------------------------------------------

const L = EV.layers;
/** A layer named in tahap 3: highlighted yellow on its word, then lifted off. */
const off = (t: number, at: number) => 1 - ramp(t, at + 0.45, at + 1.05, LIN);

const houseAt = (t: number) => {
	const s = secAt(t);
	const wood = {reng: 1, usuk: 1, gording: 1, kudaKuda: 1, plafon: 1, listplang: 1};
	let genteng = 1;
	let xray = 0;
	let highlight: RoofLayer = 'none';
	if (s === 'hook') {
		xray = ramp(t, EV.xray[0], EV.xray[1]);
		const w = 1 - ramp(t, EV.woodOut[0], EV.woodOut[1], LIN);
		wood.reng = wood.usuk = wood.gording = wood.kudaKuda = w;
	} else if (s === 'genteng') {
		genteng = 1 - ramp(t, EV.gentengOff[0], EV.gentengOff[1], LIN);
	} else if (s === 'bongkar') {
		genteng = 0;
		wood.reng = off(t, L.reng);
		wood.usuk = off(t, L.usuk);
		wood.listplang = wood.usuk;
		wood.plafon = off(t, L.plafon);
		wood.gording = off(t, L.gording);
		wood.kudaKuda = off(t, L.kudaKuda);
		const named = (Object.entries(L) as [keyof typeof L, number][]).find(([, a]) => t >= a - 0.1 && t < a + 0.6);
		if (named) highlight = named[0] === 'kudaKuda' ? 'kuda-kuda' : (named[0] as RoofLayer);
	} else if (after(t, 'ring')) {
		wood.reng = wood.usuk = wood.gording = wood.kudaKuda = wood.plafon = 0;
		wood.listplang = s === 'ring' || s === 'rangka' ? 0 : s === 'tutup' ? ramp(t, EV.listplang[0], EV.listplang[1]) : 1;
		genteng = s === 'ring' || s === 'rangka' ? 0 : s === 'tutup' ? ramp(t, EV.gentengOn[0], EV.gentengOn[1], LIN) : 1;
	}
	// MCB + lamp: switched off in tahap 1, back on at the end of tahap 7
	const mcb = s === 'kosong' ? 1 - ramp(t, EV.mcb[0], EV.mcb[1]) : after(t, 'genteng') && !(t >= EV.lampOn - 0.3) ? 0 : 1;
	let lampu: Lampu = 'nyala';
	if (s === 'kosong') lampu = t < EV.lampOff ? 'nyala' : t < EV.lampOut ? 'mati' : 'none';
	else if (after(t, 'genteng') && t < EV.lampOn - 0.7) lampu = 'none';
	else if (s === 'plafon') lampu = t < EV.lampOn ? 'mati' : 'nyala';
	const terpal = s === 'kosong' ? ramp(t, EV.terpal[0], EV.terpal[1]) : after(t, 'genteng') && !after(t, 'beres') ? 1 : after(t, 'beres') ? 1 - ramp(t, SEC.beres[0], SEC.beres[0] + 0.6) : 0;
	const pintu =
		(s === 'kosong' && t >= EV.perabotA[0] - 0.4) || (s === 'beres' && t < EV.perabotBack[1] + 0.3) || (t >= SEC.beres[1] + 2.4 && t < SEC.cta[0] + 2.4)
			? 1
			: 0;
	return {...wood, genteng, xray, highlight, mcb, lampu, terpal, pintu, perabot: perabotAt(t), rayap: 1};
};

const bajaAt = (t: number) => {
	const s = secAt(t);
	const none = {show: false, angkur: 0, kudaKuda: 0, bracing: 0, nok: 0, reng: 0, rakit: 0, wipe: 1, highlight: 'none' as BajaPart};
	if (s === 'hook') return t < EV.bajaWipe[0] ? none : {...none, show: true, angkur: 1, kudaKuda: 1, bracing: 1, nok: 1, reng: 1, wipe: ramp(t, EV.bajaWipe[0], EV.bajaWipe[1])};
	if (!after(t, 'ring')) return none;
	if (s === 'ring') return {...none, show: true, angkur: ramp(t, EV.angkur[0] + 0.3, EV.angkur[1], LIN), highlight: t >= EV.angkur[0] ? ('angkur' as BajaPart) : 'none'};
	if (s === 'rangka') {
		const hl: BajaPart = t >= EV.bracing[0] && t < EV.bracing[1] + 0.6 ? 'bracing' : 'none';
		return {
			...none,
			show: true,
			angkur: 1,
			rakit: t < EV.naik[0] + 0.3 ? ramp(t, EV.rakit[0], EV.rakit[1], LIN) : 0,
			kudaKuda: ramp(t, EV.naik[0], EV.naik[1], LIN),
			bracing: ramp(t, EV.bracing[0], EV.bracing[1], LIN),
			nok: ramp(t, EV.nok[0], EV.nok[1], LIN),
			highlight: hl,
		};
	}
	if (s === 'tutup') {
		const hl: BajaPart = t >= EV.reng[0] && t < EV.rengJarak[1] ? 'reng' : 'none';
		return {...none, show: true, angkur: 1, kudaKuda: 1, bracing: 1, nok: 1, reng: ramp(t, EV.reng[0], EV.reng[1], LIN), highlight: hl};
	}
	return {...none, show: true, angkur: 1, kudaKuda: 1, bracing: 1, nok: 1, reng: 1};
};

const plafonAt = (t: number) => {
	if (!after(t, 'plafon')) return null;
	const s = secAt(t);
	if (s !== 'plafon') return {rangka: 1, panel: 1, cat: 1, highlight: false};
	return {
		rangka: ramp(t, EV.hollow[0], EV.hollow[1], LIN),
		panel: ramp(t, EV.panel[0], EV.panel[1], LIN),
		cat: ramp(t, EV.cat[0], EV.cat[1]),
		highlight: t >= EV.hollow[0] && t < EV.panel[0] + 0.6,
	};
};

// ---------------------------------------------------------------------------
// Sun per time of day (pagi / siang / sore); siang = the locked light rig
// ---------------------------------------------------------------------------

const SUN = {
	pagi: {pos: [18, 12, 12] as const, color: '#FFE9CF', amb: 1.1, int: 1.6},
	siang: {pos: [11, 21, 15] as const, color: '#FFFFFF', amb: 1.15, int: 1.75},
	sore: {pos: [-12, 11, 14] as const, color: '#FFC992', amb: 1.0, int: 1.7},
};
const sunAt = (t: number) => {
	const w = waktuAt(t);
	const keys = ['pagi', 'siang', 'sore'] as const;
	const pos = [0, 1, 2].map((i) => keys.reduce((a, k) => a + w[k] * SUN[k].pos[i], 0)) as [number, number, number];
	const color = new THREE.Color(0, 0, 0);
	for (const k of keys) color.add(new THREE.Color(SUN[k].color).multiplyScalar(w[k]));
	return {pos, color, amb: keys.reduce((a, k) => a + w[k] * SUN[k].amb, 0), int: keys.reduce((a, k) => a + w[k] * SUN[k].int, 0)};
};

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

/** The whole 3D world at story time t. `pose` overrides the camera (used by the thumbnail). */
export const Scene: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const m = useMemo(() => M(), []);
	const mat = useMemo(() => houseMatrix(0, 0), []);
	const hole = useMemo(() => housePocket(0, 0), []);
	const s = secAt(t);
	const h = houseAt(t);
	const b = bajaAt(t);
	const pf = plafonAt(t);
	const sun = sunAt(t);
	const ladder = s === 'genteng' || s === 'ring' || s === 'tutup';
	const stack = s === 'genteng' ? ramp(t, EV.stack[0], EV.stack[1], LIN) : s === 'tutup' ? 1 - ramp(t, EV.gentengOn[0], EV.gentengOn[1], LIN) : s === 'bongkar' || s === 'ring' || s === 'rangka' ? 1 : 0;
	const kayuBekas = (s === 'bongkar' && t >= L.reng + 0.8) || s === 'ring' || s === 'rangka' || s === 'tutup';
	const baja = s === 'ring' || s === 'rangka';
	return (
		<>
			<fog attach="fog" args={[FOG, 50, 330]} />
			<Camera t={t} pose={pose} />
			<ambientLight intensity={sun.amb} />
			<hemisphereLight intensity={0.45} color="#E4EEF2" groundColor="#CDB894" />
			<directionalLight
				position={sun.pos}
				intensity={sun.int}
				color={sun.color}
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
			<Kampung m={m} />
			<SoilSection m={m} hole={hole} squeeze={0} bulb={0} />
			<MainHouse
				m={m}
				matrix={mat}
				crack={0}
				good
				genteng={h.genteng}
				reng={h.reng}
				usuk={h.usuk}
				gording={h.gording}
				kudaKuda={h.kudaKuda}
				plafon={h.plafon}
				listplang={h.listplang}
				rayap={h.rayap}
				xray={h.xray}
				highlight={h.highlight}
				perabot={h.perabot}
				terpal={h.terpal}
				pintu={h.pintu}
				mcb={h.mcb}
				lampu={h.lampu}
			/>
			{b.show ? (
				<RangkaAtapBajaRingan angkur={b.angkur} kudaKuda={b.kudaKuda} bracing={b.bracing} nok={b.nok} reng={b.reng} wipe={b.wipe} highlight={b.highlight} />
			) : null}
			{b.rakit > 0.002 ? (
				// the truss being assembled lies flat on the street, its span along the road (z)
				<group position={RAKIT} rotation={[0, Math.PI / 2, 0]}>
					<RangkaAtapBajaRingan angkur={0} kudaKuda={0} bracing={0} nok={0} reng={0} rakit={b.rakit} rakitX={0} rakitZ={0.8} />
				</group>
			) : null}
			{pf ? <PlafonGypsum {...pf} /> : null}

			{ladder ? <Ladder /> : null}
			<Stack at={STACK} jumlah={stack} />
			{kayuBekas ? <Prop item="kayu-bekas" at={[-3.5, 0, -4.6]} rotY={0.3} /> : null}
			{baja ? <Prop item="ikatan-baja" at={[-3.45, 0, -8.1]} jumlah={s === 'rangka' ? 1 - 0.75 * ramp(t, EV.naik[0], EV.naik[1]) : 1} /> : null}
			{s === 'rangka' ? <Prop item="meja-kerja" at={[3.55, 0, -7.4]} rotY={Math.PI / 2} /> : null}
			{s === 'genteng' ? <ThrownTile t={t} /> : null}
			{s === 'bongkar' ? <Kopong t={t} /> : null}
			{s === 'ring' ? (
				<>
					<RingCheck t={t} />
					<Drill t={t} />
				</>
			) : null}
			{s === 'rangka' ? <TrussTape t={t} /> : null}
		</>
	);
};

// ---------------------------------------------------------------------------
// 2D overlays
// ---------------------------------------------------------------------------

const RECAP = ['Siapin biaya, pilih kemarau', 'Kosongin rumah, matiin MCB', 'Bongkar dari atas ke bawah', 'Ring balok utuh + angkur', 'Rangka dirakit, pakai bracing', 'Genteng dulu, plafon terakhir'];

/** Sky tint over the locked gradient: cool morning, warm late afternoon (siang = the locked sky). */
const SkyTint: React.FC<{t: number}> = ({t}) => {
	const w = waktuAt(t);
	return (
		<>
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(110,160,220,0.35) 0%, rgba(190,215,235,0.15) 50%, rgba(230,228,214,0) 100%)', opacity: w.pagi}} />
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(240,150,90,0.45) 0%, rgba(250,190,130,0.35) 45%, rgba(240,210,170,0.15) 100%)', opacity: w.sore}} />
		</>
	);
};

/** Whole-frame grade on top of the 3D: a warm wash for sore, a faint cool one for pagi. */
const Grade: React.FC<{t: number}> = ({t}) => {
	const w = waktuAt(t);
	return (
		<>
			<AbsoluteFill style={{background: '#FFB36B', mixBlendMode: 'soft-light', opacity: 0.35 * w.sore}} />
			<AbsoluteFill style={{background: '#9CC3E6', mixBlendMode: 'soft-light', opacity: 0.25 * w.pagi}} />
		</>
	);
};

/** "HARI n" chip under the TopicHeader; pops when the day changes. */
const DayChip: React.FC<{t: number; fps: number}> = ({t, fps}) => {
	const day = dayAt(t);
	if (day === 0 || inSec(t, 'cta')) return null;
	// start of this day's first section
	const starts = (Object.keys(SEC) as Sec[]).filter((s) => dayAt(SEC[s][0] + 0.01) === day || (s === 'kosong' && day === 1));
	const since = day === 1 ? t - (EV.glide[1] - 0.6) : t - Math.min(...starts.map((s) => SEC[s][0]));
	const k = spring({frame: Math.round(since * fps), fps, config: {damping: 12, stiffness: 220}});
	return (
		<div style={{position: 'absolute', left: 0, width: 1080, top: 352, display: 'flex', justifyContent: 'center', fontFamily: FONT}}>
			<div
				style={{
					transform: `scale(${0.6 + 0.4 * k})`,
					opacity: k,
					background: '#FFFDF7',
					border: `4px solid ${INK}`,
					borderRadius: 999,
					padding: '4px 22px 5px',
					boxShadow: `4px 4px 0 ${INK}`,
					fontWeight: 900,
					fontSize: 30,
					letterSpacing: 2,
					color: INK,
				}}
			>
				HARI {day}
			</div>
		</div>
	);
};

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** One cut: the whole edit plays at PACE (1.14×); ./vo is pre-tempo'd by the same factor, so picture and VO stay in sync. */
export const AtapBajaRinganVideo: React.FC = () => {
	const {width, height, fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const real = (frame / fps) * PACE;
	const captions = useMemo(() => CAPTIONS.map((c) => ({...c, t: c.t / PACE, end: c.end === undefined ? undefined : c.end / PACE})), []);
	const voSet = VO_FILES;
	const t = storyT(real);
	const screenAt = realT(SEC.cta[0] + 0.15);
	const screenLen = realT(SEC.cta[1] - 0.15) - screenAt;
	const cutBlink = CUTS.some((c) => t >= c && t < c + 2 / fps) ? 0.25 : 0;
	const flash = interpolate(t, [EV.throwTile[1], EV.throwTile[1] + 0.05, EV.throwTile[1] + 0.2], [0, 0.12, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg, #8FBFD9 0%, #BCD8E2 30%, #E2E5DA 55%, #E6E4D6 100%)'}}>
			<SkyTint t={t} />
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
			<Grade t={t} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,16,10,0.28) 100%)'}} />
			<AbsoluteFill style={{background: '#FFFFFF', opacity: flash + cutBlink}} />
			<TopicHeader t={t} fps={fps} tag="RENOVASI ATAP" title="GANTI KE BAJA RINGAN" subtitle="Urutan kerja dari awal sampai beres" hide={SEC.cta} />
			<DayChip t={t} fps={fps} />
			<RecapCards t={t} fps={fps} items={RECAP} win={SEC.recap} />
			<CtaPhone t={t} fps={fps} speed={PACE} win={SEC.cta} screenAt={screenAt} screenLen={screenLen} />
			<Disclaimer t={t} win={[SEC.ring[0], SEC.tutup[1]]} text="Ukuran tipikal · ikuti gambar kerja & saran aplikator baja ringan" />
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

