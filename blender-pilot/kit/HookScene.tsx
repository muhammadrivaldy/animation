/**
 * HOOK + MASALAH #1 (≈10 s): a house built straight on soft soil jolts, tilts and keeps sinking,
 * inside a lively kampung. Site Cutaway style, active camera (push-ins, whips, dive into the
 * soil section, pull-out) and quick-cut captions. All motion derives from useCurrentFrame().
 */
import React, {createContext, useContext, useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {ThreeCanvas} from '@remotion/three';
import {Edges, Line, Outlines, PerspectiveCamera} from '@react-three/drei';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {INK} from './lib/ToonMaterial';
import {type V3} from './lib/geometry';
import {mulberry32} from './lib/textures';
import {HOUSE, applyM, houseMatrix} from './layout';
import {M, type WM} from './mats';
import {Neighborhood, POLES, POLE_H, POLE_X, sag} from './Neighborhood';
import {SoilSection, housePocket} from './SoilSection';
import {LAMP_ANCHOR, MainHouse, ROOF_TOP} from './MainHouse';
import {blobGeo} from './Nature';
import {PressFrames, SoilRipples} from './Pressure';
import {type Chunk, QuickCaptions} from './QuickCaptions';

export const HOOK_FPS = 60;
export const HOOK_DURATION = 600;

const DEG = Math.PI / 180;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// ---------------------------------------------------------------------------
// Story timing (seconds)
// ---------------------------------------------------------------------------

export const JOLT = 1.0;
export const CREEP = [6.8, 9.6] as const;

export const settle = (t: number) => {
	const jolt = interpolate(t, [JOLT, JOLT + 0.45], [0, 1], {...clamp, easing: Easing.out(Easing.back(2.2))});
	const hold = interpolate(t, [JOLT + 0.45, CREEP[0]], [0, 1], clamp);
	const creep = interpolate(t, [CREEP[0], CREEP[1]], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const tilt = (3.4 * jolt + 0.3 * hold + 2.8 * creep) * DEG;
	const drop = 0.05 * jolt + 0.01 * hold + 0.07 * creep;
	const squeeze = Math.min(1, (tilt / DEG) / 6.5);
	const crack = 0.55 * interpolate(t, [JOLT, JOLT + 0.6], [0, 1], clamp) + 0.45 * creep;
	return {tilt, drop, squeeze, crack, creep};
};

export const CAPTIONS: Chunk[] = [
	{t: 0.2, text: 'Rumah bisa'},
	{t: 0.8, text: 'MIRING', key: 'red'},
	{t: 1.5, text: 'kayak gini'},
	{t: 2.1, text: 'kalau pondasinya'},
	{t: 2.85, text: 'ASAL', key: 'red', end: 3.6},
	{t: 3.75, text: 'Beratnya'},
	{t: 4.25, text: 'PULUHAN TON', key: 'yellow', end: 5.2},
	{t: 5.3, text: 'Kalau cuma ditaruh'},
	{t: 6.05, text: 'di tanah'},
	{t: 6.55, text: 'LUNAK', key: 'yellow'},
	{t: 7.3, text: 'rumahnya'},
	{t: 7.8, text: 'pelan-pelan'},
	{t: 8.5, text: 'TURUN', key: 'red', end: 9.8},
];

// ---------------------------------------------------------------------------
// Camera: keyed shots + deterministic shake
// ---------------------------------------------------------------------------

export type Key = {t: number; p: V3; tg: V3; fov: number; ease?: (x: number) => number};
export const IO = Easing.inOut(Easing.cubic);
export const WHIP = Easing.inOut(Easing.poly(5));
export const SHOTS: Key[] = [
	{t: 0.0, p: [15.5, 11.0, 28.5], tg: [0.4, 3.6, -7], fov: 40},
	{t: 1.0, p: [11.6, 8.0, 20.5], tg: [0.6, 2.7, -4.4], fov: 40, ease: Easing.out(Easing.cubic)},
	{t: 2.25, p: [8.2, 5.0, 12.8], tg: [0.9, 1.8, -2.9], fov: 40, ease: IO},
	{t: 2.6, p: [6.3, 1.9, 3.7], tg: [2.4, 1.25, -2.7], fov: 38, ease: WHIP},
	{t: 3.6, p: [5.7, 1.75, 2.8], tg: [2.45, 1.15, -2.9], fov: 35, ease: (x) => x},
	{t: 4.0, p: [9.8, 12.6, 13.6], tg: [0.2, 2.6, -3.3], fov: 42, ease: WHIP},
	{t: 5.2, p: [8.8, 11.4, 12.4], tg: [0.2, 2.3, -3.1], fov: 42, ease: (x) => x},
	{t: 5.85, p: [4.4, 0.9, 9.4], tg: [0.9, -0.45, -1.0], fov: 40, ease: WHIP},
	{t: 7.3, p: [3.7, 0.6, 8.1], tg: [1.0, -0.6, -1.0], fov: 40, ease: (x) => x},
	{t: 8.7, p: [10.4, 7.0, 19.6], tg: [0.3, 2.0, -3.6], fov: 40, ease: IO},
	{t: 10.0, p: [11.5, 7.7, 21.6], tg: [0.3, 2.0, -3.6], fov: 40, ease: (x) => x},
];

export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const shot = (t: number) => {
	let i = 0;
	while (i < SHOTS.length - 2 && t >= SHOTS[i + 1].t) i++;
	const a = SHOTS[i];
	const b = SHOTS[i + 1];
	const raw = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
	const k = (b.ease ?? IO)(raw);
	return {p: lerp3(a.p, b.p, k), tg: lerp3(a.tg, b.tg, k), fov: a.fov + (b.fov - a.fov) * k};
};
export const noise = (t: number, s: number) => Math.sin(t * 37.1 + s) * 0.55 + Math.sin(t * 61.7 + s * 2.3) * 0.3 + Math.sin(t * 97.3 + s * 4.1) * 0.15;

export type Look = 'cutaway' | 'tiltshift' | 'explainer';
const LookCtx = createContext<Look>('cutaway');

/** Tilt-shift: one high "photographer on a balcony" view with a slow drift. */
const MINI_SHOT = (t: number) => ({p: [16.5 - t * 0.1, 21, 33] as V3, tg: [0.6, 2.6, -5.5] as V3, fov: 30});
/** Explainer: clean three-quarter "product" view of the house + section, slow orbit. */
const EXPL_SHOT = (t: number) => ({p: [12.4 - t * 0.12, 7.6, 18.0] as V3, tg: [0.5, 1.5, -3.0] as V3, fov: 36});

const Camera: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const look = useContext(LookCtx);
	const ref = useRef<THREE.PerspectiveCamera>(null);
	const s = look === 'tiltshift' ? MINI_SHOT(t) : look === 'explainer' ? EXPL_SHOT(t) : shot(t);
	const amp = (t >= JOLT ? 0.16 * Math.exp(-(t - JOLT) / 0.32) : 0) + (t > CREEP[0] && t < CREEP[1] ? 0.012 : 0);
	const sh: V3 = [noise(t, 1) * amp, noise(t, 2) * amp, noise(t, 3) * amp * 0.5];
	const p: V3 = [s.p[0] + sh[0], s.p[1] + sh[1], s.p[2] + sh[2]];
	const tg: V3 = [s.tg[0] + sh[0] * 0.6, s.tg[1] + sh[1] * 0.6, s.tg[2]];
	useLayoutEffect(() => {
		ref.current?.lookAt(...tg);
		ref.current?.updateProjectionMatrix();
	});
	return <PerspectiveCamera ref={ref} makeDefault position={p} fov={s.fov} near={0.1} far={600} />;
};

// ---------------------------------------------------------------------------
// FX: dust puffs, hanging lamp, load arrow + load path, service wire
// ---------------------------------------------------------------------------

const PUFFS = (() => {
	const rnd = mulberry32(21);
	const out: {x: number; z: number; t0: number; r: number; seed: number}[] = [];
	for (let i = 0; i < 16; i++) out.push({x: HOUSE.x1 + 0.1 + rnd() * 0.5, z: -0.3 - rnd() * 5.6, t0: JOLT + 0.05 + rnd() * 0.35, r: 0.35 + rnd() * 0.35, seed: i});
	for (let i = 0; i < 6; i++) out.push({x: HOUSE.x0 - 0.1 - rnd() * 0.3, z: -0.4 - rnd() * 5.4, t0: JOLT + 0.1 + rnd() * 0.3, r: 0.25 + rnd() * 0.2, seed: 40 + i});
	for (let i = 0; i < 8; i++) out.push({x: HOUSE.x1 + 0.1 + rnd() * 0.4, z: -0.3 - rnd() * 5.6, t0: CREEP[0] + 0.3 + rnd() * 2.2, r: 0.2 + rnd() * 0.15, seed: 80 + i});
	return out;
})();

export const Dust: React.FC<{t: number}> = ({t}) => {
	const geos = useMemo(() => PUFFS.map((p) => blobGeo(1, p.seed + 300, 1, 0.22, 0.2)), []);
	const mats = useMemo(() => PUFFS.map(() => new THREE.MeshToonMaterial({color: '#D8CBB4', transparent: true, depthWrite: false})), []);
	return (
		<>
			{PUFFS.map((p, i) => {
				const k = (t - p.t0) / 1.3;
				if (k <= 0 || k >= 1) return null;
				const e = Easing.out(Easing.cubic)(k);
				mats[i].opacity = 0.85 * (1 - k) ** 1.4;
				const r = p.r * (0.3 + 0.9 * e);
				return <mesh key={i} geometry={geos[i]} material={mats[i]} position={[p.x + e * 0.5 * Math.sign(p.x), r * 0.5 + e * 0.35, p.z]} scale={[r, r * 0.75, r]} renderOrder={4} />;
			})}
		</>
	);
};

/** Pendant lamp: anchored to the (tilting) ceiling but always hangs plumb, with a damped swing. */
export const Lamp: React.FC<{m: WM; mat: THREE.Matrix4; t: number}> = ({m, mat, t}) => {
	const a = applyM(mat, LAMP_ANCHOR);
	const tt = t - JOLT;
	const swing = tt > 0 ? 0.32 * Math.exp(-tt / 1.4) * Math.sin(tt * 5.2) : 0;
	const creepSwing = t > CREEP[0] ? 0.05 * Math.sin((t - CREEP[0]) * 4.1) * Math.exp(-(t - CREEP[0]) / 2) : 0;
	const ang = swing + creepSwing;
	const len = 0.72;
	const b: V3 = [a[0] + Math.sin(ang) * len, a[1] - Math.cos(ang) * len, a[2]];
	const glow = useMemo(() => new THREE.MeshBasicMaterial({color: '#FFF3C4'}), []);
	return (
		<group>
			<Line points={[a, b]} color="#2A2A2A" lineWidth={2} />
			<group position={b} rotation={[0, 0, ang]}>
				<mesh position={[0, -0.1, 0]} material={m.lamp} castShadow>
					<coneGeometry args={[0.2, 0.22, 24, 1, true]} />
					<Outlines thickness={0.008} color={INK} />
				</mesh>
				<mesh position={[0, -0.18, 0]} material={glow}>
					<sphereGeometry args={[0.06, 12, 10]} />
				</mesh>
			</group>
		</group>
	);
};

const arrowGeo = (len: number, r: number) => {
	const head = r * 4.2;
	const shaft = new THREE.CylinderGeometry(r, r, len - head, 20);
	shaft.translate(0, head + (len - head) / 2, 0);
	const cone = new THREE.ConeGeometry(r * 2.5, head, 24);
	cone.rotateX(Math.PI);
	cone.translate(0, head / 2, 0);
	return mergeGeometries([shaft.toNonIndexed(), cone.toNonIndexed()]);
};

/** "Puluhan ton": footprint frames press down through the house (no arrows); load path runs down the walls; ripples push into the soil. */
export const Load: React.FC<{m: WM; mat: THREE.Matrix4; t: number}> = ({mat, t}) => {
	const show = interpolate(t, [3.75, 3.9, 5.4, 5.7], [0, 1, 1, 0], clamp);
	if (show <= 0) return null;
	const paths: V3[][] = [-1, 1].map((s) =>
		[
			[s * 0.6, ROOF_TOP(0.6) + 0.05, -3.0],
			[s * (HOUSE.x1 - 0.075), HOUSE.wallTop, -3.0],
			[s * (HOUSE.x1 - 0.075), 0.08, -3.0],
		].map((p) => applyM(mat, p as V3)),
	);
	const flow = interpolate(t, [4.1, 4.7], [0, 1], clamp);
	const xf = (p: V3) => applyM(mat, p);
	return (
		<group>
			<PressFrames t={t} k={show} t0={3.78} x={[HOUSE.x0 - 0.3, HOUSE.x1 + 0.3]} z={[HOUSE.z0 - 0.3, 0.3]} yTop={ROOF_TOP(0) + 1.8} yBot={0.02} period={0.85} xf={xf} />
			{flow > 0
				? paths.map((p, i) => {
						const n = Math.max(2, Math.ceil(flow * 3));
						return <Line key={i} points={p.slice(0, n)} color="#E5383B" lineWidth={7} dashed dashSize={0.25} gapSize={0.15} dashOffset={-t * 2} transparent opacity={show} depthTest={false} renderOrder={10} />;
					})
				: null}
			{flow >= 1
				? [-1, 1].map((sx) => {
						const base = applyM(mat, [sx * (HOUSE.x1 - 0.075), -0.05, 0]);
						return <SoilRipples key={sx} t={t} k={show} t0={4.7} cx={base[0]} y={base[1]} width={0.3} period={0.85} />;
					})
				: null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

export const FOG = '#E6E4D6';

/**
 * Miniature look: drop the ink (edges, outlines, section ink lines) and swap the banded toon
 * shading for smooth Lambert so the scene reads like painted scale models.
 */
const lambertCache = new WeakMap<THREE.Material, THREE.MeshLambertMaterial>();
const toLambert = (src: THREE.MeshToonMaterial) => {
	let l = lambertCache.get(src);
	if (!l) {
		l = new THREE.MeshLambertMaterial({
			color: src.color.clone(),
			map: src.map,
			side: src.side,
			transparent: src.transparent,
			depthWrite: src.depthWrite,
			fog: src.fog,
			polygonOffset: src.polygonOffset,
			polygonOffsetFactor: src.polygonOffsetFactor,
			polygonOffsetUnits: src.polygonOffsetUnits,
		});
		l.clippingPlanes = src.clippingPlanes;
		l.clipIntersection = src.clipIntersection;
		lambertCache.set(src, l);
	}
	l.opacity = src.opacity;
	return l;
};
const standardCache = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();
/** Explainer look: physically-based material (matte plaster/soil/tiles, a little sheen on glass + steel). */
const toStandard = (src: THREE.MeshToonMaterial) => {
	let l = standardCache.get(src);
	if (!l) {
		const hex = src.color.getHexString();
		const glassy = ['9cc4d2', '5f8796'].includes(hex);
		const metal = ['9aa0a6', '4a4f55', '2b2c2e'].includes(hex);
		l = new THREE.MeshStandardMaterial({
			color: src.color.clone(),
			map: src.map,
			side: src.side,
			transparent: src.transparent,
			depthWrite: src.depthWrite,
			fog: src.fog,
			roughness: glassy ? 0.08 : metal ? 0.45 : 0.86,
			metalness: metal ? 0.55 : 0,
			polygonOffset: src.polygonOffset,
			polygonOffsetFactor: src.polygonOffsetFactor,
			polygonOffsetUnits: src.polygonOffsetUnits,
		});
		if (src.map && src.map.colorSpace !== THREE.SRGBColorSpace) {
			src.map.colorSpace = THREE.SRGBColorSpace;
			src.map.needsUpdate = true;
		}
		l.clippingPlanes = src.clippingPlanes;
		l.clipIntersection = src.clipIntersection;
		standardCache.set(src, l);
	}
	l.opacity = src.opacity;
	return l;
};
const INK_COLOR = new THREE.Color(INK);
const Restyle: React.FC<{kind: 'lambert' | 'standard'}> = ({kind}) => {
	const {scene, gl} = useThree();
	const env = useMemo(() => {
		if (kind !== 'standard') return null;
		const pm = new THREE.PMREMGenerator(gl);
		return pm.fromScene(new RoomEnvironment(), 0.04).texture;
	}, [gl, kind]);
	useLayoutEffect(() => {
		scene.environment = env;
		scene.environmentIntensity = 0.35;
		scene.traverse((o) => {
			const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
			if (!mat) return;
			const one = Array.isArray(mat) ? mat[0] : mat;
			// drei Outlines (shader hull) + ink-coloured Line/Edges
			if ((one as THREE.ShaderMaterial).uniforms?.thickness) o.visible = false;
			else if ((one as unknown as {isLineMaterial?: boolean}).isLineMaterial && (one as unknown as {color: THREE.Color}).color.equals(INK_COLOR)) o.visible = false;
			else if ((o as THREE.Mesh).isMesh) {
				const swap = (x: THREE.Material) =>
					(x as THREE.MeshToonMaterial).isMeshToonMaterial ? (kind === 'lambert' ? toLambert : toStandard)(x as THREE.MeshToonMaterial) : x;
				(o as THREE.Mesh).material = Array.isArray(mat) ? mat.map(swap) : swap(mat);
			}
		});
	});
	return null;
};

const Scene: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const m = useMemo(() => M(), []);
	const st = settle(t);
	const mat = houseMatrix(st.tilt, st.drop);
	const bulb = interpolate(t, [5.6, 6.1], [0, 1], clamp) * (0.5 + 0.18 * Math.sin(t * 7));
	const wireEnd = applyM(mat, [HOUSE.x1 + 0.08, HOUSE.wallTop - 0.15, -0.5]);
	const look = useContext(LookCtx);
	const mini = look === 'tiltshift';
	const expl = look === 'explainer';
	return (
		<>
			<fog attach="fog" args={[FOG, mini || expl ? 70 : 50, mini ? 420 : 330]} />
			<Camera />
			<ambientLight intensity={expl ? 0.05 : mini ? 0.85 : 1.15} />
			<hemisphereLight intensity={expl ? 0.4 : mini ? 0.75 : 0.45} color="#EAF3F8" groundColor="#CDB894" />
			<directionalLight
				position={mini || expl ? [14, 24, 10] : [11, 21, 15]}
				intensity={expl ? 2.2 : mini ? 2.3 : 1.75}
				color={mini || expl ? '#FFF0D8' : '#FFFFFF'}
				shadow-radius={mini ? 6 : expl ? 4 : 1}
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
			<SoilSection m={m} hole={housePocket(st.tilt, st.drop)} squeeze={st.squeeze} bulb={bulb} />
			<MainHouse m={m} matrix={mat} crack={st.crack} />
			<Lamp m={m} mat={mat} t={t} />
			<Line points={sag([POLE_X - 0.1, POLE_H - 1.6, POLES[0]], wireEnd, 0.22)} color="#2A2B2D" lineWidth={1.6} />
			<Dust t={t} />
			<Load m={m} mat={mat} t={t} />
			{mini ? <Restyle kind="lambert" /> : expl ? <Restyle kind="standard" /> : null}
		</>
	);
};

/** Explainer-style step header: number chip + title + thin progress line (top safe zone). */
const StepBar: React.FC = () => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const font = '"Ubuntu Sans", "Noto Sans", sans-serif';
	return (
		<>
		<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(10,14,20,0.55) 0%, rgba(10,14,20,0.25) 18%, rgba(10,14,20,0) 28%)'}} />
		<div style={{position: 'absolute', left: 64, right: 150, top: 230, fontFamily: font}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 22}}>
				<div style={{background: '#F28C28', color: '#fff', fontWeight: 800, fontSize: 44, padding: '10px 22px', borderRadius: 10, letterSpacing: 1}}>01</div>
				<div>
					<div style={{color: '#fff', fontWeight: 800, fontSize: 50, lineHeight: 1.05, textShadow: '0 3px 14px rgba(0,0,0,0.45)'}}>Rumah tanpa pondasi</div>
					<div style={{color: 'rgba(255,255,255,0.9)', fontWeight: 500, fontSize: 30, marginTop: 6, textShadow: '0 2px 10px rgba(0,0,0,0.5)'}}>Penurunan tidak merata (differential settlement)</div>
				</div>
			</div>
			<div style={{marginTop: 22, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.35)'}}>
				<div style={{width: `${(frame / durationInFrames) * 100}%`, height: '100%', borderRadius: 3, background: '#F28C28'}} />
			</div>
		</div>
		</>
	);
};

/** Progressive tilt-shift blur: stacked backdrop blurs, each masked to a narrower band edge. */
const TiltShiftBlur: React.FC<{focus: [number, number]}> = ({focus}) => {
	const [a, b] = focus; // sharp band (fraction of height)
	const layers = [2, 4, 8, 14];
	return (
		<>
			{layers.map((px, i) => {
				const k = (i + 1) / layers.length;
				const top = a - k * 0.22 * a;
				const bot = b + k * 0.22 * (1 - b);
				const mask = `linear-gradient(180deg, #000 0%, #000 ${(top - 0.06) * 100}%, transparent ${top * 100}%, transparent ${bot * 100}%, #000 ${(bot + 0.06) * 100}%, #000 100%)`;
				return <AbsoluteFill key={px} style={{backdropFilter: `blur(${px}px)`, WebkitMaskImage: mask, maskImage: mask}} />;
			})}
		</>
	);
};

export const HookScene: React.FC<{captions?: boolean; look?: Look}> = ({captions = true, look = 'cutaway'}) => {
	const {width, height} = useVideoConfig();
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const flash = interpolate(t, [JOLT, JOLT + 0.05, JOLT + 0.25], [0, 0.35, 0], clamp);
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg, #8FBFD9 0%, #BCD8E2 30%, #E2E5DA 55%, #E6E4D6 100%)'}}>
			<ThreeCanvas
				width={width}
				height={height}
				flat={look !== 'explainer'}
				shadows={look === 'cutaway' ? 'percentage' : 'soft'}
				gl={{antialias: true, alpha: true}}
				style={look === 'tiltshift' ? {filter: 'saturate(1.3) contrast(1.1) brightness(1.05)'} : undefined}
				onCreated={({gl}) => {
					gl.localClippingEnabled = true;
				}}
			>
				<LookCtx.Provider value={look}>
					<Scene />
				</LookCtx.Provider>
			</ThreeCanvas>
			{look === 'tiltshift' ? <TiltShiftBlur focus={[0.44, 0.74]} /> : null}
			{look === 'explainer' ? <StepBar /> : null}
			{/* subtle vignette for depth */}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,16,10,0.28) 100%)', pointerEvents: 'none'}} />
			<AbsoluteFill style={{background: '#FFFFFF', opacity: flash}} />
			{captions ? <QuickCaptions chunks={CAPTIONS} y={look === 'tiltshift' ? 1600 : look === 'explainer' ? 1480 : 1390} /> : null}
		</AbsoluteFill>
	);
};
