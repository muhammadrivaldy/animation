/**
 * FULL VIDEO (Site Cutaway): "Bukan hujannya yang salah, rumahnya yang nggak siap".
 * Hook → 3 pairs while the house is being built (floor height, compacted fill, yard slope) → bridge
 * → 4 pairs for a finished house (resapan, door barrier, check valve, high sockets) → rangkuman →
 * ajakan caritukang.co → camera glides back to the first shot so the loop feels seamless.
 * Everything is derived from useCurrentFrame(); shots hard-cut at section boundaries.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {Line, PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, Easing, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {Block} from './kit/lib/primitives';
import {HOUSE, ROAD, ROAD_Y, applyM, houseMatrix} from './kit/layout';
import {M} from './kit/mats';
import {Neighborhood, POLES, POLE_H, POLE_X, sag} from './kit/Neighborhood';
import {SoilSection, housePocket, pitHole} from './kit/SoilSection';
import {LAMP_ANCHOR, MainHouse} from './kit/MainHouse';
import {Bush} from './kit/Nature';
import {SoilRipples} from './kit/Pressure';
import {FOG, IO, type Key, SHOTS, WHIP, lerp3, noise} from './kit/HookScene';
import {BrandTag, QuickCaptions} from './kit/QuickCaptions';
import {CtaPhone, Disclaimer, RecapCards, RewindOverlay, TopicHeader} from './kit/BrandKit';
import {CUTS, EV, SEC, gloomK, pop, rainK, ramp, secAt, win} from './story';
import {BRAND_PULSE, CAPTIONS, PACE, RAIN_VOL, SFX, VO, realT, storyT} from './timing';
import {VO_FILES} from './vo';
import {Flow, Fountain, PendantLamp, Pulse, Rain, Sparks, Tape, WaterBox, Wet, useFx} from './fx';
import {
	BIOPORI_X,
	Bathroom,
	Biopori,
	BubbleLevel,
	Carport,
	CheckValve,
	DRAIN_IN,
	DoorBarrier,
	DrainTop,
	FDRAIN,
	FL,
	FUSE,
	FillLayer,
	FuseBox,
	IN,
	LIFT,
	PATOK_X,
	PipeFace,
	RoadRaise,
	SOCKET_Z,
	SUMUR,
	Socket,
	Sprinkle,
	Stamper,
	Sumur,
	Teras,
	Urugan,
	VALVE_X,
	WaterpassHose,
	YARD,
	YardSlab,
	cablePts,
	carportY,
	roadTop,
	usePartMats,
} from './parts';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (x: number) => x;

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

const START = SHOTS[0]; // first frame = last frame (loop)
const SIDE = (t0: number, t1: number, x: number, z: number): Key[] => [
	{t: t0, p: [x - 0.3, 2.1, z], tg: [x, 0.75, 0], fov: 44},
	{t: t1, p: [x + 0.2, 1.9, z - 1.2], tg: [x, 0.7, 0], fov: 44, ease: LIN},
];
const CAM: Record<string, Key[]> = {
	hook: [
		{t: 0, p: START.p, tg: START.tg, fov: START.fov},
		{t: EV.burst, p: [9.6, 5.4, 15.0], tg: [0.6, 1.1, -2.4], fov: 40, ease: Easing.out(Easing.cubic)},
		{t: EV.burst + 0.3, p: [8.4, 3.6, 10.6], tg: [0.7, 0.55, -1.7], fov: 40, ease: WHIP},
		{t: SEC.hook[1], p: [8.0, 3.4, 10.0], tg: [0.7, 0.5, -1.7], fov: 40, ease: LIN},
	],
	m1: SIDE(SEC.m1[0], SEC.m1[1], 4.3, 14.2),
	s1: [
		{t: SEC.s1[0], p: [4.4, 2.1, 13.4], tg: [4.5, 0.75, 0], fov: 44},
		{t: SEC.s1[1], p: [4.6, 1.9, 12.6], tg: [4.5, 0.75, 0], fov: 44, ease: LIN},
	],
	m2: [
		{t: SEC.m2[0], p: [2.2, 1.25, 5.2], tg: [0.9, 0.2, -0.4], fov: 40},
		{t: SEC.m2[1], p: [1.9, 1.0, 4.4], tg: [0.9, 0.2, -0.4], fov: 40, ease: LIN},
	],
	s2: [
		{t: SEC.s2[0], p: [2.4, 1.3, 5.4], tg: [0.8, 0.2, -0.5], fov: 40},
		{t: SEC.s2[1], p: [2.0, 1.15, 4.8], tg: [0.8, 0.25, -0.5], fov: 40, ease: LIN},
	],
	m3: [
		{t: SEC.m3[0], p: [9.2, 4.6, 6.2], tg: [3.4, 0.1, -2.2], fov: 42},
		{t: SEC.m3[1], p: [8.4, 4.1, 5.4], tg: [3.4, 0.1, -2.2], fov: 42, ease: LIN},
	],
	s3: [
		{t: SEC.s3[0], p: [8.4, 4.1, 5.4], tg: [3.5, 0.1, -2.2], fov: 42},
		{t: SEC.s3[1], p: [7.8, 3.7, 5.0], tg: [3.7, 0.0, -2.0], fov: 42, ease: LIN},
	],
	bridge: [
		{t: SEC.bridge[0], p: [11.5, 6.6, 17.5], tg: [1.6, 1.2, -3.0], fov: 42},
		{t: SEC.bridge[1], p: [13.8, 8.4, 21.6], tg: [1.6, 1.4, -3.2], fov: 42, ease: LIN},
	],
	m4: [
		{t: SEC.m4[0], p: [3.7, 0.9, 5.6], tg: [3.5, -0.25, 0], fov: 42},
		{t: SEC.m4[1], p: [3.5, 0.75, 5.0], tg: [3.5, -0.25, 0], fov: 42, ease: LIN},
	],
	s4: [
		{t: SEC.s4[0], p: [3.7, 0.7, 5.4], tg: [3.6, -0.4, 0], fov: 42},
		{t: EV.biopori[0], p: [3.5, 0.2, 5.0], tg: [3.6, -0.7, 0], fov: 42, ease: IO},
		{t: SEC.s4[1], p: [3.4, 0.1, 4.7], tg: [3.5, -0.7, 0], fov: 42, ease: LIN},
	],
	m5: [
		{t: SEC.m5[0], p: [5.9, 0.95, -0.6], tg: [2.6, 0.4, -1.9], fov: 40},
		{t: SEC.m5[1], p: [5.4, 0.8, -0.8], tg: [2.6, 0.35, -1.9], fov: 40, ease: LIN},
	],
	s5: [
		{t: SEC.s5[0], p: [5.6, 1.05, -0.5], tg: [2.6, 0.45, -1.9], fov: 40},
		{t: SEC.s5[1], p: [5.2, 0.95, -0.7], tg: [2.6, 0.45, -1.9], fov: 40, ease: LIN},
	],
	m6: [
		{t: SEC.m6[0], p: [4.6, 0.5, 4.6], tg: [4.5, -0.25, 0], fov: 42},
		{t: EV.back[0] + 0.4, p: [4.1, 0.45, 4.4], tg: [4.0, -0.25, 0], fov: 42, ease: LIN},
		{t: EV.spurt[0], p: [-1.4, 0.8, 4.2], tg: [-1.5, 0.3, -0.3], fov: 42, ease: IO},
		{t: SEC.m6[1], p: [-1.3, 0.75, 3.8], tg: [-1.5, 0.3, -0.3], fov: 42, ease: LIN},
	],
	s6: [
		{t: SEC.s6[0], p: [4.0, 0.2, 3.2], tg: [4.0, -0.35, 0], fov: 42},
		{t: EV.push[1], p: [3.8, 0.2, 3.0], tg: [3.9, -0.35, 0], fov: 42, ease: LIN},
		{t: EV.lid[0], p: [-1.4, 0.8, 4.0], tg: [-1.5, 0.3, -0.3], fov: 42, ease: IO},
		{t: EV.floorOk[0], p: [-1.3, 0.75, 3.8], tg: [-1.5, 0.3, -0.3], fov: 42, ease: LIN},
		{t: SEC.s6[1], p: [1.2, 1.6, 7.2], tg: [1.0, 0.0, -0.5], fov: 42, ease: IO},
	],
	m7: [
		{t: SEC.m7[0], p: [0.4, 1.0, 3.0], tg: [2.2, 0.5, -0.8], fov: 42},
		{t: SEC.m7[1], p: [0.6, 0.85, 2.6], tg: [2.2, 0.45, -0.8], fov: 42, ease: LIN},
	],
	s7: [
		{t: SEC.s7[0], p: [0.5, 1.1, 2.9], tg: [2.2, 0.7, -0.6], fov: 42},
		{t: SEC.s7[1], p: [0.7, 1.2, 2.6], tg: [2.2, 0.95, -0.6], fov: 42, ease: LIN},
	],
	end: [
		{t: SEC.recap[0], p: [8.4, 4.0, 13.4], tg: [0.6, 0.4, -2.8], fov: 42},
		{t: SEC.cta[0], p: [10.0, 5.4, 16.2], tg: [0.5, 0.9, -3.2], fov: 42, ease: LIN},
		{t: SEC.back[0], p: [12.6, 8.2, 22.4], tg: [0.45, 2.3, -5.0], fov: 41, ease: LIN},
		{t: SEC.back[1], p: START.p, tg: START.tg, fov: START.fov, ease: IO},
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
	const s = pose ?? sample(camKeys(t), t);
	const amp =
		(t >= EV.burst && t < SEC.hook[1] ? 0.14 * Math.exp(-(t - EV.burst) / 0.35) : 0) +
		(t >= EV.spark[0] && t < EV.spark[1] ? 0.012 : 0) +
		(t >= EV.m2Sink[0] && t < EV.m2Sink[0] + 0.5 ? 0.02 * Math.exp(-(t - EV.m2Sink[0]) / 0.15) : 0);
	const sh: V3 = [noise(t, 1) * amp, noise(t, 2) * amp, noise(t, 3) * amp * 0.5];
	const p: V3 = [s.p[0] + sh[0], s.p[1] + sh[1], s.p[2] + sh[2]];
	const tg: V3 = [s.tg[0] + sh[0] * 0.6, s.tg[1] + sh[1] * 0.6, s.tg[2]];
	useLayoutEffect(() => {
		ref.current?.lookAt(...tg);
		ref.current?.updateProjectionMatrix();
	});
	return <PerspectiveCamera ref={ref} makeDefault position={p} fov={s.fov} near={0.05} far={600} />;
};
export const camTarget = (t: number): V3 => sample(camKeys(t), t).tg;

// ---------------------------------------------------------------------------
// World state per section
// ---------------------------------------------------------------------------

type Sec = ReturnType<typeof secAt>;
const NEW_BUILD: Sec[] = ['m1', 's1', 'm2', 's2', 'm3', 's3'];
const AFTER = (s: Sec, from: Sec) => {
	const order = Object.keys(SEC) as Sec[];
	return order.indexOf(s) >= order.indexOf(from);
};

const houseLift = (t: number, s: Sec) => {
	if (s === 's1') return LIFT * ramp(t, EV.lift[0], EV.lift[1], Easing.inOut(Easing.cubic));
	if (s === 'm2') return LIFT - 0.05 * ramp(t, EV.m2Sink[0], EV.m2Sink[1], Easing.in(Easing.quad));
	if (s === 's2' || s === 'm3' || s === 's3') return LIFT;
	if (s === 'bridge') return LIFT * (1 - ramp(t, EV.reset[0], EV.reset[1]));
	return 0;
};
const roadRaise = (t: number, s: Sec): {h: number; h1: number} => {
	if (s === 'm1') return {h: 0.125 * ramp(t, EV.roadRise[0][0], EV.roadRise[0][1]) + 0.125 * ramp(t, EV.roadRise[1][0], EV.roadRise[1][1]), h1: 0.125};
	if (s === 's1') return {h: 0.25 * (1 - ramp(t, EV.rewind[0], EV.rewind[1])), h1: 0.125};
	if (NEW_BUILD.includes(s)) return {h: 0, h1: 0.15};
	if (s === 'bridge') return {h: 0.15 * ramp(t, EV.road2[0], EV.road2[1]), h1: 0.15};
	return {h: 0.15, h1: 0.15};
};

/** The whole 3D world at story time t. `pose` overrides the section camera (used by the thumbnail). */
export const Scene: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const m = useMemo(() => M(), []);
	const pm = usePartMats();
	const fx = useFx();
	const s = secAt(t);
	const lift = houseLift(t, s);
	const mat = houseMatrix(0, -lift);
	const road = roadRaise(t, s);
	const rTop = roadTop(road.h);
	const newBuild = NEW_BUILD.includes(s);
	const oldHouse = s === 'hook' || s === 'back';
	const fixed = !oldHouse && AFTER(s, 'm4'); // finished house, fixes accumulate
	const fl = FL + lift;
	const target = pose?.tg ?? camTarget(t);

	// ---- resapan (S4 onward; hidden while the pipe is drawn on the same cut, M6/S6) ----
	const pipeScene = s === 'm6' || s === 's6';
	const resapan = fixed && AFTER(s, 's4') && !pipeScene;
	const dig = s === 's4' ? ramp(t, EV.dig[0], EV.dig[1], Easing.out(Easing.cubic)) : resapan ? 1 : 0;
	const rings = s === 's4' ? ramp(t, EV.rings[0], EV.rings[1], LIN) : resapan ? 1 : 0;
	const gravel = s === 's4' ? ramp(t, EV.rings[1] - 0.2, EV.rings[1] + 0.3) : resapan ? 1 : 0;
	const lidK = s === 's4' ? ramp(t, EV.rings[1] + 0.3, EV.rings[1] + 0.65) : fixed && AFTER(s, 's4') ? 1 : 0;
	const bioK = (i: number) => (s === 's4' ? ramp(t, EV.biopori[0] + i * 0.35, EV.biopori[0] + i * 0.35 + 0.55) : resapan ? 1 : 0);
	const soak = s === 's4' ? ramp(t, EV.soak[0], EV.soak[1]) : resapan ? 1 : 0;

	const hole = dig > 0.001 ? pitHole(SUMUR.x0, SUMUR.x1, SUMUR.zBack, SUMUR.bottom * dig) : housePocket(0, -lift);
	const wireEnd = applyM(mat, [HOUSE.x1 + 0.08, HOUSE.wallTop - 0.15, -0.5]);

	// ---- water levels ----
	// outside (yard + road) flood level; inside level (red when it got in)
	let outside = 0;
	let inside = 0;
	let insideRed = true;
	let gotLevel: number = ROAD_Y.water;
	if (s === 'hook') {
		outside = 0.08 + 0.16 * ramp(t, EV.burst, EV.burst + 0.8);
		inside = fl + 0.05 * ramp(t, EV.burst + 0.15, SEC.hook[1]);
		gotLevel = ROAD_Y.water + 0.45 * ramp(t, EV.burst, EV.burst + 0.8);
	} else if (s === 'm1') {
		const k = ramp(t, EV.m1Flow[0], EV.m1Flow[1]);
		outside = k > 0 ? rTop + 0.03 * k : 0;
		inside = fl + 0.07 * ramp(t, EV.m1Flow[0] + 0.5, EV.m1Flow[1]);
		gotLevel = ROAD_Y.water + 0.45 * k;
	} else if (s === 'm5') {
		outside = YARD.top + 0.13 * ramp(t, EV.m5Rise[0], EV.m5Rise[1]);
		gotLevel = ROAD_Y.water + 0.45 * ramp(t, EV.m5Rise[0], EV.m5Rise[1]);
	} else if (s === 's5') {
		outside = 0.21 + 0.1 * ramp(t, EV.ambang[0], EV.board[1]);
		gotLevel = -0.03;
	} else if (s === 'm6') {
		gotLevel = ROAD_Y.water + 0.46 * ramp(t, EV.gotRise[0], EV.gotRise[1]);
	} else if (s === 's6') {
		gotLevel = -0.02 - 0.44 * ramp(t, EV.floorOk[0], EV.floorOk[1]);
	} else if (s === 'm7') {
		const k = ramp(t, EV.m7Rise[0], EV.m7Rise[1]);
		outside = YARD.top + 0.48 * k;
		inside = fl + 0.38 * k;
		insideRed = false;
		gotLevel = ROAD_Y.water + 0.46 * k;
	} else if (s === 's7') {
		const k = 1 - ramp(t, EV.s7Drain[0], EV.s7Drain[1]);
		outside = YARD.top + 0.48 * k;
		inside = fl + 0.38 * k;
		insideRed = false;
		gotLevel = ROAD_Y.water + 0.46 * k;
	}
	const seepK = s === 'm5' ? ramp(t, EV.seep[0], EV.seep[1]) : s === 's5' ? 1 - ramp(t, EV.ambang[0], EV.ambang[1]) : 0;

	// ---- S1 waterpass + peil ----
	const peilY = FL + LIFT;
	const hoseK = s === 's1' ? ramp(t, EV.hose[0], EV.hose[1], Easing.out(Easing.cubic)) : 0;
	const hoseLevel = s === 's1' ? ramp(t, EV.hoseLevel[0], EV.hoseLevel[1]) : 0;
	const peilK = s === 's1' ? ramp(t, EV.peil[0], EV.peil[1]) : 0;

	// ---- carport (M3/S3) ----
	const slope = s === 'm3' ? 1 : s === 's3' ? 1 - 2 * ramp(t, EV.reslope[0], EV.reslope[1]) : 0;
	const m3Pool = s === 'm3' ? ramp(t, EV.m3Pool[0], EV.m3Pool[1], LIN) : 0;
	const s3Flow = s === 's3' ? ramp(t, EV.s3Drain[0], EV.s3Drain[0] + 0.4) : 0;

	// ---- yard (M4) ----
	const m4Pool = s === 'm4' ? ramp(t, EV.m4Pool[0], EV.m4Pool[1], LIN) : s === 's4' ? 1 - ramp(t, EV.soak[0], EV.soak[1]) : 0;

	// ---- pipe + bathroom (M6/S6) ----
	const backK = s === 'm6' ? ramp(t, EV.back[0], EV.back[1], LIN) : 0;
	const spurtOn = s === 'm6' && t >= EV.spurt[0];
	const bathWet = s === 'm6' ? ramp(t, EV.spurt[0] + 0.2, EV.spurt[1]) : 0;
	const valvePop = s === 's6' ? pop(t, EV.valve[0], 0.4) : fixed && AFTER(s, 'm7') ? 1 : 0;
	const flapClosed = s === 's6' ? ramp(t, (EV.push[0] + EV.push[1]) / 2 - 0.3, (EV.push[0] + EV.push[1]) / 2 + 0.1) : 1;
	const lid = s === 's6' ? ramp(t, EV.lid[0], EV.lid[1], Easing.out(Easing.back(1.6))) : fixed && AFTER(s, 'm7') ? 1 : 0;

	// ---- electrics (M7/S7) ----
	const socketY = s === 's7' || (fixed && AFTER(s, 's7')) ? FL + 0.3 + 0.7 * (s === 's7' ? ramp(t, EV.socketUp[0], EV.socketUp[1], Easing.out(Easing.cubic)) : 1) : FL + 0.3;
	const sparkOn = s === 'm7' && t >= EV.spark[0] && t < EV.spark[1];
	const lampOn = sparkOn ? (noise(t * 0.6, 5) > 0.05 ? 1 : 0.12) : 1;
	const cableK = s === 's7' ? ramp(t, EV.cable[0], EV.cable[1], LIN) : fixed && AFTER(s, 'recap') ? 1 : 0;

	// ---- door barrier (S5 onward) ----
	const ambang = s === 's5' ? ramp(t, EV.ambang[0], EV.ambang[1], Easing.out(Easing.back(1.4))) : fixed && AFTER(s, 'm6') ? 1 : 0;
	let boardY: number | null = null;
	if (s === 's5') {
		if (t >= EV.board[0]) boardY = 0.9 * (1 - ramp(t, EV.board[0], EV.board[1], Easing.in(Easing.quad))) + 0.75 * win(t, EV.boardOut[0], EV.boardOut[1], EV.boardIn[0], EV.boardIn[1]);
	} else if (fixed && AFTER(s, 'm6')) boardY = 0;
	const s5Glow = s === 's5' && t >= EV.boardIn[1];

	// ---- bridge time-lapse plants ----
	const grow = s === 'bridge' ? ramp(t, EV.grow[0], EV.grow[1], Easing.out(Easing.back(1.3))) : AFTER(s, 'm4') || oldHouse ? 1 : 0;
	const yardK = s === 'bridge' ? ramp(t, EV.grow[0], EV.grow[0] + 0.8) : fixed || oldHouse ? 1 : 0;

	const crack = s === 'm2' ? ramp(t, EV.m2Sink[0] + 0.2, EV.m2Sink[1]) : 0;
	const showHouse = s !== 's2';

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
			<SoilSection m={m} hole={hole} squeeze={0} bulb={0} />
			<RoadRaise m={m} h={road.h} h1={road.h1} />
			<Rain t={t} k={rainK(t)} fx={fx} near={target} />

			{/* ---------------- house ---------------- */}
			{showHouse ? (
				<>
					<MainHouse m={m} matrix={mat} crack={crack} />
					<PendantLamp m={m} at={applyM(mat, LAMP_ANCHOR)} on={lampOn} />
					<Line points={sag([POLE_X - 0.1, POLE_H - 1.6, POLES[0]], wireEnd, 0.22)} color="#2A2B2D" lineWidth={1.6} />
					<group matrixAutoUpdate={false} matrix={mat}>
						<Bathroom m={m} pm={pm} fx={fx} wet={bathWet} lid={lid} okGlow={s === 's6' ? ramp(t, EV.floorOk[0], EV.floorOk[0] + 0.4) : 0} />
						<Socket m={m} y={socketY} plug={!fixed || !AFTER(s, 's7') || s === 's7'} />
						<FuseBox m={m} pm={pm} k={s === 's7' ? pop(t, EV.cable[0] - 0.35, 0.35) : cableK} glow={cableK >= 1} />
						{cableK > 0.01 ? <Flow pts={cablePts(socketY)} t={t} color="#2BB673" width={6} opacity={1} speed={1.4} dash={0.08} /> : null}
						{fixed || oldHouse ? <Teras m={m} pm={pm} y={FL - 0.02} /> : null}
					</group>
				</>
			) : null}
			{lift > 0.005 ? <Urugan pm={pm} fx={fx} top={lift} loose={s === 'm2'} voids={s === 'm2' ? 1 - 0.85 * ramp(t, EV.m2Sink[0], EV.m2Sink[1]) : 0} /> : null}
			{s === 'm2' && crack > 0.01 ? <FloorCrack y={fl + 0.004} k={crack} /> : null}

			{/* ---------------- HOOK: water gets in at 3 points ---------------- */}
			{s === 'hook' ? (
				<>
					<Fountain at={[FDRAIN[0], FL + 0.01, FDRAIN[2]]} t={t} t0={EV.burst + 0.1} t1={SEC.hook[1]} fx={fx} h={0.45} />
					<Fountain at={[HOUSE.x1 + 0.25, FL, -1.9]} t={t} t0={EV.burst} t1={SEC.hook[1]} fx={fx} h={0.18} spread={0.4} dir={[-0.6, 1, 0]} />
					<Pulse at={[FDRAIN[0], FL + 0.25, 0.05]} t={t} t0={EV.burst + 0.15} color="#E5383B" r={0.3} />
					<Pulse at={[HOUSE.x1 + 0.03, FL + 0.08, -1.9]} t={t} t0={EV.burst + 0.3} rotY={Math.PI / 2} r={0.3} />
					<Pulse at={[3.5, YARD.top + 0.15, -1.0]} t={t} t0={EV.burst + 0.45} rotY={-Math.PI / 4} r={0.3} />
				</>
			) : null}

			{/* ---------------- M1: floor line vs road line ---------------- */}
			{s === 'm1' && t >= EV.m1Mark ? (
				<>
					<Flow pts={[[HOUSE.x0, FL, 0.01], [HOUSE.x1 + 0.4, FL, 0.01]]} t={t} color="#E5383B" width={6} speed={0.6} dash={0.25} onTop />
					<Flow pts={[[ROAD.x0 - 0.4, rTop, 0.01], [ROAD.x1, rTop, 0.01]]} t={t} color="#E5383B" width={6} speed={0.6} dash={0.25} onTop />
				</>
			) : null}
			{s === 'm1' && t >= EV.m1Flow[0] ? (
				<>
					<Flow pts={[[ROAD.x0 + 0.6, rTop + 0.04, 0.02], [ROAD.drainL[1], rTop + 0.04, 0.02], [HOUSE.x1 + 0.2, Math.max(FL, rTop) + 0.03, 0.02], [HOUSE.x1 - 1.2, FL + 0.04, 0.02]]} t={t} color="#2C7FB8" width={6} speed={1.8} onTop />
					<Pulse at={[HOUSE.x1 - 0.2, FL + 0.18, 0.04]} t={t} t0={EV.m1Flow[0] + 0.5} r={0.25} />
				</>
			) : null}

			{/* ---------------- S1: waterpass from the road, peil line, house rises ---------------- */}
			{s === 's1' ? (
				<>
					<WaterpassHose m={m} k={hoseK} level={hoseLevel} y={peilY} t={t} />
					{peilK > 0 ? <Line points={[[HOUSE.x0 - 0.2, peilY, 0.012], [HOUSE.x0 - 0.2 + (PATOK_X - HOUSE.x0 + 0.2) * peilK, peilY, 0.012]]} color="#2BB673" lineWidth={6} dashed dashSize={0.2} gapSize={0.1} /> : null}
					<Tape at={[HOUSE.x1 + 0.55, roadTop(0), 0.02]} len={peilY - roadTop(0)} k={ramp(t, EV.s1Tape[0], EV.s1Tape[1])} fx={fx} />
				</>
			) : null}

			{/* ---------------- S2: layers, spray, stamper, lantai kerja + cor ---------------- */}
			{s === 's2' ? (
				<>
					<FillLayer pm={pm} y0={0} packed={0.135} grow={ramp(t, EV.layers[0][0], EV.layers[0][1])} squash={ramp(t, EV.stamp[0], EV.stamp[0] + 0.6)} />
					<FillLayer pm={pm} y0={0.135} packed={0.135} grow={ramp(t, EV.layers[1][0], EV.layers[1][1])} squash={ramp(t, EV.stamp[0] + 0.6, EV.stamp[1])} />
					<Tape at={[HOUSE.x1 - 0.2, 0, 0.02]} len={0.2} k={ramp(t, EV.s2Tape[0], EV.s2Tape[1]) * (1 - ramp(t, EV.spray[0], EV.spray[0] + 0.2))} fx={fx} />
					<Sprinkle fx={fx} x0={HOUSE.x0 + 0.5} x1={HOUSE.x1 - 0.5} y={0.4} t={t} k={win(t, EV.spray[0], EV.spray[0] + 0.1, EV.spray[1] - 0.1, EV.spray[1])} />
					{t >= EV.stamp[0] - 0.3 && t < EV.lk[0] ? (
						<Stamper m={m} pm={pm} x={HOUSE.x0 + 0.6 + (HOUSE.x1 - HOUSE.x0 - 1.2) * ramp(t, EV.stamp[0], EV.stamp[1], LIN)} y={t < EV.stamp[0] + 0.6 ? 0.27 * 1.15 : 0.27} z={-0.4} t={t} on={t >= EV.stamp[0]} />
					) : null}
					{t >= EV.lk[0] ? <Lk m={m} pm={pm} k={ramp(t, EV.lk[0], EV.lk[1])} y0={0.27} y1={0.32} /> : null}
					{t >= EV.cor[0] ? <Lk m={m} pm={pm} k={ramp(t, EV.cor[0], EV.cor[1])} y0={0.32} y1={0.47} cor /> : null}
				</>
			) : null}

			{/* ---------------- M3 / S3: carport slope, drain lid vs grate ---------------- */}
			{s === 'm3' || s === 's3' ? (
				<>
					<Carport m={m} pm={pm} slope={slope} tone={s === 'm3' ? 'red' : t >= EV.reslope[1] ? 'green' : 'plain'} />
					<DrainTop m={m} pm={pm} lid={s === 'm3' ? ramp(t, EV.cover[0], EV.cover[1], Easing.in(Easing.quad)) : 1 - ramp(t, EV.grate[0], EV.grate[0] + 0.35)} grate={s === 's3' ? ramp(t, EV.grate[0] + 0.2, EV.grate[1]) : 0} />
					{m3Pool > 0 ? <WaterBox min={[YARD.x0, carportY(YARD.x0, 1) - 0.01, HOUSE.z0]} max={[YARD.x0 + 1.4 * m3Pool, carportY(YARD.x0, 1) + 0.035 * m3Pool, 0]} mat={fx.waterRed} line="#B3261E" /> : null}
					{s === 'm3' && t >= EV.m3Slope ? <Flow pts={[[YARD.x1 - 0.1, carportY(YARD.x1, 1) + 0.03, -1.0], [YARD.x0 + 0.1, carportY(YARD.x0, 1) + 0.03, -1.0]]} t={t} color="#E5383B" width={6} speed={1.2} onTop /> : null}
					{s === 'm3' && t >= EV.m3Pool[0] ? <Pulse at={[YARD.x0 + 0.35, 0.25, -0.6]} t={t} t0={EV.m3Pool[0] + 0.3} rotY={Math.PI / 4} r={0.28} /> : null}
					{s === 's3' ? (
						<>
							<BubbleLevel m={m} pm={pm} at={[3.55, carportY(3.55, slope) + 0.005, -1.2]} tilt={Math.atan(0.06 / (YARD.x1 - YARD.x0)) * Math.round(slope * 100) / 100} bubble={1 - ramp(t, EV.reslope[0], EV.reslope[1])} k={win(t, EV.bubble[0], EV.bubble[0] + 0.3, EV.bubble[1], EV.bubble[1] + 0.3)} />
							{s3Flow > 0
								? [-0.8, -2.2, -3.6].map((z) => (
										<Flow key={z} pts={[[YARD.x0 + 0.2, carportY(YARD.x0 + 0.2, -1) + 0.03, z], [YARD.x1 - 0.05, carportY(YARD.x1, -1) + 0.03, z], [ROAD.drainL[0] + 0.3, gotLevelS3(t) + 0.02, z]]} t={t} color="#2C7FB8" width={6} speed={1.6} opacity={s3Flow} onTop />
									))
								: null}
						</>
					) : null}
				</>
			) : null}

			{/* ---------------- yard slab (bridge onward) + resapan ---------------- */}
			{yardK > 0 && !newBuild ? <YardSlab m={m} pm={pm} k={yardK} hole={dig > 0.001} tone={s === 'm4' && m4Pool > 0.6 ? 'red' : 'plain'} /> : null}
			{s === 'bridge' || fixed || oldHouse ? (
				<>
					{[
						[3.0, -3.9, 0.32, 21],
						[4.15, -2.95, 0.3, 22],
						[-3.3, -0.6, 0.38, 23],
					].map(([x, z, r, seed]) => (
						<group key={seed} position={[x, YARD.top, z]} scale={Math.max(0.001, grow)}>
							<Bush m={m} at={[0, 0, 0]} r={r} seed={seed} flowers={seed === 22 ? 'yellow' : 'pink'} />
						</group>
					))}
				</>
			) : null}
			{dig > 0.001 || lidK > 0 ? <Sumur m={m} pm={pm} rings={resapan || s === 's4' ? rings : 0} gravel={resapan || s === 's4' ? gravel : 0} lid={lidK} /> : null}
			{resapan || s === 's4'
				? BIOPORI_X.map((x, i) => <Biopori key={x} x={x} k={bioK(i)} water={s === 's4' ? win(t, EV.soak[0], EV.soak[0] + 0.3, EV.soak[1] - 0.4, EV.soak[1]) : 0} t={t} />)
				: null}
			{s === 's4' ? <Tape at={[BIOPORI_X[1] + 0.12, YARD.top, 0.02]} len={1.0} k={ramp(t, EV.s4Tape[0], EV.s4Tape[1])} fx={fx} dir={-1} /> : null}
			{soak > 0.01 ? (
				<>
					<Wet x={(SUMUR.x0 + SUMUR.x1) / 2} y={SUMUR.bottom + 0.1} rx={0.75} ry={0.4} k={soak} fx={fx} />
					{BIOPORI_X.map((x) => (
						<Wet key={x} x={x} y={-0.85} rx={0.3} ry={0.35} k={soak} fx={fx} />
					))}
				</>
			) : null}
			{s === 's4' && t >= EV.soak[0] ? (
				<>
					<SoilRipples t={t} k={1} cx={(SUMUR.x0 + SUMUR.x1) / 2} y={SUMUR.bottom} t0={EV.soak[0]} width={0.8} period={0.9} color="#2BB673" z={0.006} />
					{BIOPORI_X.map((x) => (
						<SoilRipples key={x} t={t} k={1} cx={x} y={-1.0} t0={EV.soak[0] + 0.2} width={0.1} period={0.9} color="#2BB673" z={0.006} />
					))}
					<Flow pts={[[(SUMUR.x0 + SUMUR.x1) / 2, YARD.top + 0.03, 0.01], [(SUMUR.x0 + SUMUR.x1) / 2, SUMUR.bottom + 0.35, 0.01]]} t={t} color="#2C7FB8" width={7} speed={1.8} />
				</>
			) : null}
			{m4Pool > 0.01 ? (
				<>
					<WaterBox min={[YARD.x1 - 2.1 * Math.min(1, m4Pool * 1.4), YARD.top - 0.005, HOUSE.z0]} max={[YARD.x1, YARD.top + 0.04, 0]} mat={s === 'm4' && m4Pool > 0.6 ? fx.waterRed : fx.water} line={s === 'm4' && m4Pool > 0.6 ? '#B3261E' : undefined} />
					{s === 'm4' && t >= EV.m4Pool[0] + 1.6 ? <Pulse at={[YARD.x0 + 0.25, YARD.top + 0.2, 0.02]} t={t} t0={EV.m4Pool[0] + 1.6} r={0.25} /> : null}
				</>
			) : null}

			{/* ---------------- door (M5/S5) ---------------- */}
			{ambang > 0 || boardY !== null ? <DoorBarrier m={m} pm={pm} ambang={ambang} boardY={boardY} glow={s5Glow} /> : null}
			{seepK > 0.01 ? (
				<>
					<WaterBox min={[IN.x1 - 1.6 * seepK, FL, -2.9]} max={[IN.x1 + 0.15, FL + 0.012, -0.9]} mat={fx.waterRed} line="#B3261E" />
					{s === 'm5' ? <Pulse at={[HOUSE.x1 + 0.02, FL + 0.06, -1.9]} t={t} t0={EV.seep[0]} rotY={Math.PI / 2} r={0.25} /> : null}
				</>
			) : null}
			{s === 's5' && t >= EV.boardIn[1] ? <Pulse at={[HOUSE.x1 + 0.2, FL + 0.45, -1.9]} t={t} t0={EV.boardIn[1]} rotY={Math.PI / 2} color="#2BB673" r={0.3} /> : null}

			{/* ---------------- pipe, valve (M6/S6) ---------------- */}
			{pipeScene ? (
				<>
					<PipeFace t={t} water={s === 'm6' ? backK : 0} back blocked={s === 's6' && t >= EV.push[0] ? 1 : 0} />
					<CheckValve pop={valvePop} closed={flapClosed} />
					{spurtOn ? <Fountain at={[FDRAIN[0], FL + 0.01, FDRAIN[2]]} t={t} t0={EV.spurt[0]} t1={SEC.m6[1]} fx={fx} h={0.55} /> : null}
					{s === 'm6' && t >= EV.spurt[0] ? <Pulse at={[FDRAIN[0], FL + 0.3, 0.05]} t={t} t0={EV.spurt[0] + 0.1} r={0.26} /> : null}
					{s === 's6' && t >= EV.push[1] ? <Pulse at={[VALVE_X, -0.33, 0.03]} t={t} t0={EV.push[1]} t1={EV.lid[0]} color="#2BB673" r={0.24} /> : null}
				</>
			) : null}
			<DrainWater fx={fx} level={s === 's3' ? gotLevelS3(t) : gotLevel} />

			{/* ---------------- flood volumes ---------------- */}
			{outside > YARD.top + 0.002 ? <WaterBox min={[HOUSE.x1, YARD.top, -8]} max={[ROAD.drainR[1], outside, 0]} mat={fx.water} /> : null}
			{inside > FL + 0.002 ? <WaterBox min={[IN.x0, fl, IN.z0]} max={[IN.x1, inside, 0]} mat={insideRed ? fx.waterRed : fx.water} line={insideRed ? '#B3261E' : undefined} /> : null}

			{/* ---------------- electrics (M7/S7) ---------------- */}
			{s === 'm7' ? (
				<>
					<Sparks at={[IN.x1 - 0.05, FL + 0.3, SOCKET_Z]} t={t} t0={EV.spark[0]} t1={EV.spark[1]} />
					{t >= EV.m7Rise[1] - 0.4 ? <Pulse at={[IN.x1 - 0.02, FL + 0.3, SOCKET_Z]} t={t} t0={EV.m7Rise[1] - 0.4} rotY={-Math.PI / 2} r={0.22} /> : null}
				</>
			) : null}
			{s === 's7' ? <Tape at={[IN.x1 - 0.01, FL, SOCKET_Z + 0.14]} len={1.0} k={ramp(t, EV.s7Tape[0], EV.s7Tape[1])} fx={fx} rotY={-Math.PI / 2} /> : null}
			{s === 's7' && cableK >= 1 ? <Pulse at={[IN.x1 - 0.02, FUSE.y, FUSE.z]} t={t} t0={EV.cable[1]} rotY={-Math.PI / 2} color="#2BB673" r={0.25} /> : null}
		</>
	);
};

const gotLevelS3 = (t: number) => ROAD_Y.water + 0.28 * win(t, EV.s3Drain[0], EV.s3Drain[0] + 0.6, EV.s3Drain[1] - 0.6, EV.s3Drain[1] + 0.4);

/** Extra drain water above the kit's resting level (the U-drain filling up). */
const DrainWater: React.FC<{fx: ReturnType<typeof useFx>; level: number}> = ({fx, level}) => {
	if (level <= ROAD_Y.water + 0.005) return null;
	return <WaterBox min={[DRAIN_IN.x0, ROAD_Y.water, -12]} max={[DRAIN_IN.x1, Math.min(level, 0.04), 0]} mat={fx.water} />;
};

/** Lantai kerja (thin lean concrete) or the slab pour (cor) over the compacted fill (S2). */
const Lk: React.FC<{m: ReturnType<typeof M>; pm: ReturnType<typeof usePartMats>; k: number; y0: number; y1: number; cor?: boolean}> = ({m, pm, k, y0, y1, cor = false}) => {
	if (k <= 0.01) return null;
	const top = Math.round((y0 + (y1 - y0) * k) * 100) / 100;
	if (top <= y0 + 0.004) return null;
	return <Block min={[HOUSE.x0, y0, HOUSE.z0]} max={[HOUSE.x1, top, 0]} mat={cor ? m.concrete : pm.lk} sectionMat={cor ? m.section : pm.lk} />;
};


/** Red cracks across the keramik near the cut (M2). */
const FloorCrack: React.FC<{y: number; k: number}> = ({y, k}) => {
	const lines: V3[][] = [
		[
			[-1.6, y, -0.02],
			[-1.35, y, -0.4],
			[-1.5, y, -0.75],
			[-1.2, y, -1.15],
		],
		[
			[0.4, y, -0.02],
			[0.6, y, -0.35],
			[0.45, y, -0.7],
			[0.75, y, -1.05],
			[0.6, y, -1.4],
		],
		[
			[1.7, y, -0.02],
			[1.5, y, -0.3],
			[1.75, y, -0.6],
		],
	];
	return (
		<>
			{lines.map((l, i) => (
				<Line key={i} points={l.slice(0, Math.max(2, Math.ceil(l.length * k)))} color="#E5383B" lineWidth={5} />
			))}
			{[-1.6, 0.4, 1.7].map((x) => (
				<Line key={x} points={[[x, y - 0.004, 0.006], [x + 0.03, y - 0.06 * k, 0.006], [x - 0.02, y - 0.13 * k, 0.006]]} color="#E5383B" lineWidth={4} />
			))}
		</>
	);
};

// ---------------------------------------------------------------------------
// 2D overlays: locked caritukang kit (BrandKit.tsx) fed with this video's content
// ---------------------------------------------------------------------------

const RECAP = [
	'Lantai 30–50 cm di atas jalan',
	'Urugan dipadatkan per lapis',
	'Halaman miring ke got',
	'Sumur resapan / biopori',
	'Ambang + papan sekat banjir',
	'Katup anti-balik di pipa',
	'Stop kontak ±1 m, sekring pisah',
];
const SCREEN_AT = realT(SEC.cta[0] + 0.15); // real seconds
const SCREEN_LEN = realT(SEC.cta[1] - 0.15) - SCREEN_AT;

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** Rain bed gain at a real time: on/off follows the on-screen rain (rainK), averaged over ±0.3 s so cuts fade instead of jump. */
const rainBedVol = (real: number) => {
	const st = storyT(real);
	if (st >= EV.freeze[0] && st < EV.freeze[1]) return 0; // "hujan berhenti mendadak"
	let k = 0;
	for (const d of [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3]) k += Math.min(1, rainK(storyT(Math.max(0, real + d))) / 0.6);
	return RAIN_VOL * (k / 7);
};

/** One cut: the whole edit plays at PACE (1.14×); ./vo is pre-tempo'd by the same factor, so picture and VO stay in sync. */
export const BanjirRumahVideo: React.FC = () => {
	const {width, height, fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const real = (frame / fps) * PACE;
	const captions = useMemo(() => CAPTIONS.map((c) => ({...c, t: c.t / PACE, end: c.end === undefined ? undefined : c.end / PACE})), []);
	const voSet = VO_FILES; // bundled from ./vo (see vo.ts), already at PACE
	const t = storyT(real); // the scene runs on the story clock, warped to fit the VO
	const flash = interpolate(t, [EV.burst, EV.burst + 0.05, EV.burst + 0.25], [0, 0.4, 0], clamp);
	const sparkFlash = t >= EV.spark[0] && t < EV.spark[1] ? 0.22 * Math.max(0, noise(t * 0.6, 9)) : 0;
	// hard cuts get a 2-frame white blink to feel like an edit, not a glitch
	const cutBlink = CUTS.some((c) => t >= c && t < c + 2 / fps) ? 0.25 : 0;
	const gloom = gloomK(t);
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
			{/* mendung: thin blue-grey veil while it pours, fades with each fix */}
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(58,72,92,0.34) 0%, rgba(70,84,100,0.16) 55%, rgba(70,84,100,0.1) 100%)', opacity: gloom}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,16,10,0.28) 100%)'}} />
			<AbsoluteFill style={{background: '#E5383B', opacity: sparkFlash}} />
			<AbsoluteFill style={{background: '#FFFFFF', opacity: flash + cutBlink}} />
			<RewindOverlay t={t} at={EV.rewind} />
			<TopicHeader t={t} fps={fps} tag="ANTI BANJIR" title="RUMAH KEBANJIRAN" subtitle="7 hal biar air nggak masuk rumah" hide={SEC.cta} />
			<RecapCards t={t} fps={fps} items={RECAP} win={SEC.recap} />
			<CtaPhone t={t} fps={fps} speed={PACE} win={SEC.cta} screenAt={SCREEN_AT} screenLen={SCREEN_LEN} />
			<Disclaimer t={t} win={[SEC.m1[0], SEC.s6[1]]} text="Angka tipikal · cek riwayat banjir & peil jalan setempat, ikuti saran ahli" />
			<Disclaimer t={t} win={[SEC.m7[0], SEC.s7[1]]} text="Instalasi listrik oleh ahlinya" />
			<QuickCaptions chunks={captions} />
			<BrandTag pulse={real >= BRAND_PULSE[0] && real < BRAND_PULSE[1] ? Math.sin(((real - BRAND_PULSE[0]) / (BRAND_PULSE[1] - BRAND_PULSE[0])) * Math.PI) : 0} />
			{VO.filter((v) => voSet[v.file]).map((v) => (
				<Sequence key={v.file} from={Math.round((v.at / PACE) * fps)} layout="none">
					<Html5Audio src={voSet[v.file]} />
				</Sequence>
			))}
			{/* rain bed: one steady level whenever it rains (well under the VO), eased in/out, silent while the drops hang frozen */}
			<Html5Audio src={staticFile('sfx/rain-bed.mp3')} volume={(f) => rainBedVol((f / fps) * PACE)} />
			{SFX.map((x, i) => (
				<Sequence key={i} from={Math.round((x.at / PACE) * fps)} layout="none">
					<Html5Audio src={staticFile(`sfx/${x.file}.mp3`)} volume={x.vol} />
				</Sequence>
			))}
		</AbsoluteFill>
	);
};
