/**
 * FULL VIDEO (Site Cutaway): "Korsleting Listrik". Five masalah → solusi pairs in one house, following the
 * power from the socket back to the panel: hook (stacked adapters spark, smoke from the plafon, a melting
 * cable in the attic) → M1…S5 (colokan numpuk / stopkontak sendiri, kabel kecil / ukuran sesuai beban,
 * kabel tanpa pipa + tikus / konduit + klem, sambungan dililit / konektor + kotak sambung, satu MCB besar /
 * pisah jalur) → rangkuman → ajakan caritukang.co → back to shot 0.
 * Everything is derived from useCurrentFrame() on the story clock (story.ts).
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, Html5Audio, Sequence, spring, useVideoConfig, useCurrentFrame, staticFile} from 'remotion';
import {houseMatrix} from './kit/layout';
import {M} from './kit/mats';
import {SoilSection, housePocket} from './kit/SoilSection';
import {Neighborhood} from './kit/Neighborhood';
import {BrandTag, QuickCaptions} from './kit/QuickCaptions';
import {CtaPhone, Disclaimer, FONT, INK, RecapCards, RewindOverlay, TopicHeader} from './kit/BrandKit';
import {MainHouse} from './kit/bank/main-house';
import {Cast} from './Cast';
import {type CamPose, camPose, projector} from './camera';
import {Listrik, MODULES, R_CABLES, stateAt} from './Listrik';
import {PANEL, XR} from './spots';
import {CUTS, EV, SEC, ramp, secAt} from './story';
import {BRAND_PULSE, CAPTIONS, PACE, realT, SFX, storyT, VO} from './timing';
import {VO_FILES} from './vo';
import {type V3} from './kit/lib/geometry';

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

/** Sections at the right wall: the sofa and the side table (with its lamp) are carried out so the pier reads. */
const RIGHT_WALL = ['m2', 's2', 'm5', 's5'];

const CLIP_PLANES = [
	new THREE.Plane(new THREE.Vector3(-1, 0, 0), -2.6),
	new THREE.Plane(new THREE.Vector3(1, 0, 0), -2.6),
	new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.3),
	new THREE.Plane(new THREE.Vector3(0, 0, -1), -6.2),
	new THREE.Plane(new THREE.Vector3(0, 1, 0), -5.2),
];
/**
 * The kit neighbourhood pokes into the house (banana leaves through the left wall, the service wire in front
 * of the cut). Its materials are swapped for clones that clip away everything inside the house box and just
 * in front of the cut; the kit itself is untouched.
 */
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
	const pocket = useMemo(() => housePocket(0, 0), []);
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
			<pointLight position={[-0.6, 2.6, -1.4]} intensity={1.8} distance={6} color="#FFE9B8" />
			<pointLight position={[1.2, 2.5, -1.0]} intensity={1.4} distance={5} color="#FFF4DC" />
			<pointLight position={[-0.3, 4.1, -1.6]} intensity={0.45} distance={4} color="#FFE2B0" />
			<ClipBox>
				<Neighborhood m={m} />
			</ClipBox>
			<SoilSection m={m} hole={pocket} squeeze={0} bulb={0} />
			<MainHouse m={m} matrix={mat} crack={0} lampu="nyala" perabot={RIGHT_WALL.includes(secAt(t)) ? 0.8 : 0.4} />
			<Listrik t={t} m={m} />
		</>
	);
};

// ---------------------------------------------------------------------------
// 2D overlays
// ---------------------------------------------------------------------------

const RECAP = ['Alat daya besar colok sendiri', 'Kabel sesuai beban', 'Kabel plafon pakai konduit', 'Sambungan di kotak sambung', 'MCB dipisah per jalur'];
const RED = '#E5383B';
const GREEN = '#2BB673';
const YELLOW = '#F2C14E';

const Pill: React.FC<{x: number; y: number; k: number; bg: string; color?: string; text: string; size?: number}> = ({x, y, k, bg, color = '#fff', text, size = 34}) =>
	k <= 0.01 ? null : (
		<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * k})`, opacity: Math.min(1, k * 1.5), fontFamily: FONT}}>
			<div style={{background: bg, color, border: `4px solid ${INK}`, borderRadius: 999, padding: '4px 20px 6px', boxShadow: `4px 4px 0 ${INK}`, fontWeight: 900, fontSize: size, letterSpacing: 1, whiteSpace: 'nowrap'}}>{text}</div>
		</div>
	);

const mid = (pts: V3[]): V3 => pts[Math.floor(pts.length / 2)];

/** Size, ampere and breaker labels anchored to the 3D world. */
const WorldLabels: React.FC<{t: number; fps: number}> = ({t, fps}) => {
	const {width, height} = useVideoConfig();
	const screen = projector(camPose(t), width, height);
	const s = secAt(t);
	const st = stateAt(t);
	const k = (a: number) => (t < a ? 0 : spring({frame: Math.round((t - a) * fps), fps, config: {damping: 12, stiffness: 220}}));
	const els: React.ReactNode[] = [];
	const xr = XR - 0.01;
	if (s === 's2') {
		const a = screen([xr, 0.95, -1.13]);
		els.push(<Pill key="25" x={a.x + 170} y={a.y} k={k(EV.size2)} bg={YELLOW} color={INK} text="±2,5 mm²" size={38} />);
		const b = screen([xr, 2.12, -0.75]);
		els.push(<Pill key="ac" x={b.x - 170} y={b.y + 60} k={k(EV.acBig)} bg={YELLOW} color={INK} text="AC: LEBIH BESAR" size={32} />);
	}
	if (s === 'm5') {
		const top = screen([XR - PANEL.d, PANEL.y1 + 0.06, (PANEL.z0 + PANEL.z1) / 2]);
		els.push(<Pill key="mcb" x={top.x} y={top.y - 20} k={k(EV.big5)} bg={YELLOW} color={INK} text="MCB ±25 A" size={36} />);
		const c = screen(mid(R_CABLES.feed));
		els.push(<Pill key="cap" x={c.x - 170} y={c.y - 40} k={k(EV.cap5)} bg="#FFFDF7" color={INK} text="KABEL KUAT ±10 A" size={30} />);
		const amp = Math.round(5 + 13 * ramp(t, EV.amp5[0], EV.amp5[1], (x) => x));
		els.push(<Pill key="amp" x={c.x - 170} y={c.y + 40} k={k(EV.amp5[0])} bg={amp > 10 ? RED : '#FFFDF7'} color={amp > 10 ? '#fff' : INK} text={`ARUS ${amp} A`} size={34} />);
	}
	if (s === 's5' && t >= EV.labels5[0]) {
		// 2×2 grid in the clear band under the header, one pill per breaker (same order as the modules, left → right)
		MODULES.forEach((md, i) => {
			const dead = i === 1 && st.tripped > 0;
			const text = dead ? `${md.name} · TURUN` : `${md.name} · ${md.amp}`;
			const on = !dead && t >= EV.lit5;
			els.push(<Pill key={md.name} x={i % 2 === 0 ? 290 : 790} y={400 + Math.floor(i / 2) * 76} k={k(EV.labels5[0] + i * 0.18)} bg={dead ? RED : on ? GREEN : '#FFFDF7'} color={dead || on ? '#fff' : INK} text={text} size={30} />);
		});
	}
	return <AbsoluteFill style={{pointerEvents: 'none'}}>{els}</AbsoluteFill>;
};

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** One cut: the whole edit plays at PACE (1.14×); ./vo is pre-tempo'd by the same factor, so picture and VO stay in sync. */
export const KorsletingListrikVideo: React.FC = () => {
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
			<RewindOverlay t={t} at={EV.rewind} />
			<TopicHeader t={t} fps={fps} tag="LISTRIK" title="KORSLETING LISTRIK" subtitle="5 hal biar rumahmu aman dari korslet" hide={SEC.cta} />
			<RecapCards t={t} fps={fps} items={RECAP} win={SEC.recap} />
			<CtaPhone t={t} fps={fps} speed={PACE} win={SEC.cta} screenAt={screenAt} screenLen={screenLen} />
			<Disclaimer t={t} win={[SEC.s1[0], SEC.s5[1]]} text="Ukuran tipikal · ikuti PUIL & pasang oleh instalatir bersertifikat" />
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
