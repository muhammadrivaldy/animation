/**
 * FULL VIDEO (Site Cutaway): "Menara TOA bisa roboh kalau bangunnya asal".
 * Hook → MASALAH/SOLUSI ×5 (footing, lap splices, pours, TOA mounting, lightning) → rangkuman →
 * ajakan caritukang.co → camera glides back to the first shot so the loop feels seamless.
 * Everything is derived from useCurrentFrame(); shots hard-cut at section boundaries.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, Easing, Html5Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {M} from './kit/mats';
import {SoilSection} from './kit/SoilSection';
import {PressFrames, SoilRipples} from './kit/Pressure';
import {FOG} from './kit/HookScene';
import {type CamPose, camPose} from './camera';
import {BrandTag, QuickCaptions} from './kit/QuickCaptions';
import {CtaPhone, Disclaimer, RecapCards, RewindOverlay, TopicHeader} from './kit/BrandKit';
import {Musholla} from './kit/bank/musholla';
import {Kampung} from './Kampung';
import {Cast} from './Cast';
import {Flow, Rain, Sparks, Tape, partial, useFx} from './fx';
import {
	AMP_AT,
	BareCable,
	Bolt,
	BracketHorn,
	BucketPour,
	BuiltFooting,
	CRESCENT_Y,
	DOWN_PATH,
	DeepFooting,
	DownConductor,
	FOOT,
	FallingRail,
	Formwork,
	HS,
	HU,
	Honeycomb,
	JOINT_AT,
	MUSH,
	MUSH_CUT,
	MX,
	MZ,
	NO_TILT,
	PAD,
	ROD_TOP,
	Rod,
	SHAFT,
	SPEAKER_PATH,
	Scaffold,
	ShaftCage,
	ShaftConcrete,
	ShallowPad,
	Smoke,
	SnapGhost,
	SpliceRing,
	type Tilt,
	Tilted,
	Tower,
	Vibrator,
	W,
	WiredHorn,
	footHole,
	padHole,
	tiltMatrix,
	useParts,
} from './Menara';
import {CUTS, EV, SEC, digAt, gloomK, rainK, ramp, secAt, win, windK} from './story';
import {BRAND_PULSE, CAPTIONS, PACE, RAIN_VOL, SFX, VO, realT, storyT} from './timing';
import {VO_FILES} from './vo';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const LIN = (x: number) => x;
export type {CamPose};
const deg = Math.PI / 180;

// ---------------------------------------------------------------------------
// Camera: one key list per section, hard cuts between sections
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
// World state
// ---------------------------------------------------------------------------

const REWIND = [EV.rewind[0], EV.rewind[1]] as const;

/** Tower tilt on the shallow pad: hook (leans hard on "roboh"), m1 (rocks, then leans), s1 (rewinds). */
const tiltAt = (t: number): Tilt => {
	const s = secAt(t);
	const wob = (k: number) => k * 0.5 * deg * Math.sin(t * 3.1) + k * 0.25 * deg * Math.sin(t * 7.7);
	if (s === 'hook') {
		const jump = ramp(t, EV.jolt, EV.jolt + 0.3, Easing.out(Easing.cubic));
		const creep = ramp(t, EV.jolt + 0.3, SEC.hook[1], LIN);
		const a = jump * 4 * deg + creep * 3.5 * deg + (t < EV.jolt ? wob(ramp(t, 0, 1.0)) : 0);
		return {...NO_TILT, a, drop: 0.12 * jump + 0.08 * creep};
	}
	if (s === 'm1') {
		const lean = ramp(t, EV.m1Lean[0], EV.m1Lean[1]);
		return {...NO_TILT, a: wob(1 - lean) + lean * 6 * deg, drop: lean * 0.16};
	}
	if (s === 's1' && t < EV.clear[0]) {
		const k = 1 - ramp(t, REWIND[0], REWIND[1], Easing.inOut(Easing.cubic));
		return {...NO_TILT, a: k * 6 * deg, drop: k * 0.16};
	}
	return NO_TILT;
};

/** The whole 3D world at story time t. `pose` overrides the section camera (used by the thumbnail). */
export const Scene: React.FC<{t: number; pose?: CamPose}> = ({t, pose}) => {
	const m = useMemo(() => M(), []);
	const p = useParts(m);
	const fx = useFx();
	const sec = secAt(t);
	const site = t >= SEC.m2[0] && t < SEC.m4[0]; // shaft under construction
	const shallow = sec === 'hook' || sec === 'm1' || (sec === 's1' && t < EV.clear[0]);
	const building = sec === 's1' && t >= EV.clear[0]; // deep footing being built
	const tl = tiltAt(t);
	const wind = windK(t);

	// --- soil hole + squeeze
	const dig = digAt(t);
	const hole = shallow ? padHole(tl) : building ? footHole(Math.min(dig, t >= EV.digSteps[3] + 0.45 ? FOOT.lk : 0)) : footHole(FOOT.lk);
	const squeeze = shallow ? Math.min(1, tl.a / (6 * deg)) * 0.8 : 0;

	// --- footing build (s1)
	const fb = {
		lk: ramp(t, EV.tape[1] - 0.1, EV.mat[0]),
		mat: ramp(t, EV.mat[0], EV.mat[1], Easing.out(Easing.cubic)),
		stek: ramp(t, EV.stek[0], EV.stek[1], Easing.out(Easing.cubic)),
		pour: ramp(t, EV.pour[0], EV.pour[1], LIN),
		backfill: ramp(t, EV.backfill[0], EV.backfill[1]),
	};
	const rise = ramp(t, EV.rise[0], EV.rise[1], Easing.out(Easing.back(1.4)));
	const s1Green = sec === 's1' ? win(t, EV.rise[1] - 0.2, EV.rise[1], 19.25, 19.3) : 0;

	// --- tower visibility
	const towerOn = !site && !(building && t < EV.rise[0]);

	// --- construction states
	const lap = sec === 'm2' ? 0.12 : sec === 's2' ? 0.12 + 0.43 * ramp(t, EV.lapGrow[0], EV.lapGrow[1]) : 0.55;
	const stagger = sec === 'm2' ? 0 : sec === 's2' ? ramp(t, EV.stagger[0], EV.stagger[1]) : 1;
	const lapTint: 'none' | 'red' | 'yellow' | 'green' =
		sec === 'm2' ? (t >= EV.laps[0] ? 'red' : 'none') : sec === 's2' ? (t >= EV.green2[0] ? 'green' : t >= EV.lapGrow[0] ? 'yellow' : 'none') : 'none';
	const lapGlow = sec === 'm2' ? ramp(t, EV.laps[0], EV.laps[1]) : sec === 's2' ? Math.max(ramp(t, EV.lapGrow[0], EV.lapGrow[0] + 0.3), 0) : 0;
	const ghostK = sec === 'm2' ? ramp(t, EV.gust[0] + 0.3, EV.bend[0]) : 0;
	const bend = sec === 'm2' ? ramp(t, EV.bend[0], EV.bend[1]) * (0.6 + 0.4 * Math.sin(t * 6)) : 0;
	const snap = sec === 'm2' ? ramp(t, EV.snap[0], EV.snap[1] + 0.8, Easing.in(Easing.quad)) : 0;

	// m3: tall pour → strip → honeycomb + rust
	const m3Level = sec === 'm3' ? HS * ramp(t, EV.bucket[0] + 0.2, EV.bucket[1], LIN) : 0;
	const m3Form = sec === 'm3' ? 1 - ramp(t, EV.strip[0], EV.strip[1]) : 0;
	const honey = sec === 'm3' ? ramp(t, EV.strip[0] + 0.2, EV.strip[1] + 0.2) : 0;
	const rust = sec === 'm3' ? ramp(t, EV.rust[0], EV.rust[1]) : 0;

	// s3: lifts
	const LIFT = 1.75;
	const lifts = EV.lifts.map((L, i) => ({
		y0: i * LIFT,
		y1: (i + 1) * LIFT,
		form: ramp(t, L.form[0], L.form[1], Easing.out(Easing.cubic)) * (i < 2 ? 1 - ramp(t, EV.lifts[i + 1].form[0], EV.lifts[i + 1].form[1]) : 1),
		fill: ramp(t, L.fill[0], L.fill[1], LIN),
		vib: t >= L.vib[0] && t < L.vib[1] ? (t - L.vib[0]) / (L.vib[1] - L.vib[0]) : 0,
		fresh: t < L.vib[1] ? 1 : 0,
	}));
	const smooth = sec === 's3' && t >= EV.smooth[0] && t < EV.smooth[1];

	// m4/s4 top
	const wobble = sec === 'm4' ? ramp(t, EV.wobble[0], EV.wobble[0] + 0.6) : 0;
	const fall = sec === 'm4' ? ramp(t, EV.hornFall[0], EV.hornFall[1], LIN) : 0;
	const after4 = t >= SEC.m5[0];
	const br = {
		bracket: sec === 's4' ? ramp(t, EV.bracket[0], EV.bracket[1], Easing.out(Easing.cubic)) : after4 ? 1 : 0,
		bolts: sec === 's4' ? ramp(t, EV.bolts[0], EV.bolts[1]) : after4 ? 1 : 0,
		conduit: sec === 's4' ? ramp(t, EV.conduit[0], EV.conduit[1], LIN) : after4 ? 1 : 0,
		box: sec === 's4' ? ramp(t, EV.box[0], EV.box[1], Easing.out(Easing.back(2))) : after4 ? 1 : 0,
		lid: sec === 's4' ? ramp(t, EV.lid[0], EV.lid[1]) : after4 ? 1 : 0,
		green: sec === 's4' ? win(t, EV.green4[0], EV.green4[0] + 0.1, EV.green4[1] - 0.1, EV.green4[1]) : 0,
	};

	// m5/s5 lightning
	const current1 = sec === 'm5' ? ramp(t, EV.current1[0], EV.current1[1], LIN) : 0;
	const domeCrack = sec === 'm5' ? ramp(t, EV.domeCrack[0], EV.domeCrack[1]) : 0;
	const rodK = sec === 's5' ? ramp(t, EV.rod[0], EV.rod[1], Easing.out(Easing.back(1.6))) : t >= SEC.recap[0] ? 1 : 0;
	const downK = sec === 's5' ? ramp(t, EV.down[0], EV.down[1], LIN) : t >= SEC.recap[0] ? 1 : 0;
	const groundK = sec === 's5' ? ramp(t, EV.ground[0], EV.ground[1]) : t >= SEC.recap[0] ? 1 : 0;
	const current2 = sec === 's5' ? ramp(t, EV.current2[0], EV.current2[1], LIN) : 0;
	const s5Green = sec === 's5' && t >= EV.bolt2;

	const baseCrack = sec === 'hook' ? ramp(t, EV.jolt, EV.jolt + 0.5) : sec === 'm1' ? ramp(t, EV.m1Lean[0] + 0.4, EV.m1Lean[1]) : sec === 's1' ? 1 - ramp(t, REWIND[0], REWIND[1]) : 0;
	const sound = t >= SEC.recap[0] ? 1 : 0;
	const rainNear: V3 = sec === 'm4' || sec === 's4' ? W([0.6, HU - 0.5, 0]) : [MX, 4, -0.5];

	const towerTilted = (
		<Tilted tl={tl}>
			{towerOn ? <Tower m={m} t={t} sound={sound} baseCrack={baseCrack} domeCrack={domeCrack} grow={building ? rise : 1} /> : null}
			{shallow ? <ShallowPad p={p} flash={sec === 'm1' ? win(t, EV.m1Pad[0], EV.m1Pad[0] + 0.05, EV.m1Pad[1], EV.m1Pad[1] + 0.3) * (Math.sin(t * 18) > -0.2 ? 1 : 0) : 0} /> : null}
		</Tilted>
	);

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
			<Kampung m={m} t={t} wind={wind} />
			<group position={MUSH}>
				<Musholla m={m} t={t} cutaway={MUSH_CUT} cutDepth={0} menara={false} />
			</group>
			<SoilSection m={m} hole={hole} squeeze={squeeze} bulb={0} />
			{towerTilted}

			{/* HOOK: railing piece falls */}
			{sec === 'hook' ? <FallingRail p={p} m={m} t={t} t0={EV.railFall[0]} t1={EV.railFall[1]} from={W([0.6, HS + 0.8, -0.3])} /> : null}

			{/* M1: load presses down the tall tower onto the small pad, soft soil ripples */}
			{sec === 'm1' ? (
				<>
					<PressFrames t={t} k={win(t, EV.m1Press[0], EV.m1Press[0] + 0.2, EV.m1Press[1], EV.m1Press[1] + 0.4)} x={[MX - 0.6, MX + 0.6]} z={[MZ - 0.6, 0]} yTop={H_TOP} yBot={PAD.bottom} t0={EV.m1Press[0]} period={1.0} xf={(q) => applyTilt(tl, q)} />
					<SoilRipples t={t} k={win(t, EV.m1Ripple[0], EV.m1Ripple[0] + 0.2, EV.m1Ripple[1], EV.m1Ripple[1] + 0.3)} cx={MX + 0.3} y={PAD.bottom} t0={EV.m1Ripple[0]} width={1.4} />
				</>
			) : null}

			{/* S1: deep footing, tape, green load spread */}
			{building ? (
				<>
					<DeepFooting p={p} {...fb} green={s1Green} />
					<Tape at={[MX + FOOT.pit - 0.08, 0, 0.02]} len={1.8} k={win(t, EV.tape[0], EV.tape[0] + 0.6, EV.tape[1] + 0.8, EV.tape[1] + 1.2)} fx={fx} dir={-1} />
					<PressFrames t={t} k={win(t, EV.rise[1] - 0.3, EV.rise[1] - 0.05, 19.22, 19.3)} x={[MX - FOOT.half, MX + FOOT.half]} z={[MZ - FOOT.half, 0]} yTop={6} yBot={FOOT.bottom} t0={EV.rise[1] - 0.3} period={0.8} color="#2BB673" />
				</>
			) : null}
			{!shallow && !building ? <BuiltFooting p={p} /> : null}

			{/* M2 … S3: the shaft under construction */}
			{site ? (
				<>
					<Scaffold p={p} />
					<ShaftCage p={p} lap={lap} stagger={stagger} lapTint={lapTint} glow={lapGlow} cut={sec === 'm3' || sec === 's3'} />
				</>
			) : null}
			{sec === 'm2' ? (
				<>
					<SpliceRing p={p} y={SHAFT.splice} k={ramp(t, EV.laps[0], EV.laps[1])} t={t} />
					<SnapGhost p={p} bend={bend} snap={snap} k={ghostK} />
				</>
			) : null}
			{sec === 's2' ? (
				<Tape at={W([0.53, SHAFT.splice - 0.275, 0.2])} len={0.55} k={win(t, EV.lapTape[0], EV.lapTape[0] + 0.5, EV.lapTape[1], EV.lapTape[1] + 0.3)} fx={fx} />
			) : null}
			{sec === 'm3' ? (
				<>
					<Formwork p={p} y0={0} y1={HS} k={m3Form > 0.01 ? 1 : 0} />
					<ShaftConcrete p={p} y0={0} y1={m3Form > 0.5 ? m3Level : HS} fresh={m3Form > 0.5 ? 1 : 0} />
					<BucketPour p={p} k={ramp(t, EV.bucket[0], EV.bucket[1], LIN)} topY={HS} level={m3Level} />
					<Honeycomb p={p} k={honey} rust={rust} y0={0.2} y1={HS * 0.55} />
				</>
			) : null}
			{sec === 's3' ? (
				<>
					{lifts.map((L, i) => (
						<group key={i}>
							<Formwork p={p} y0={L.y0} y1={L.y1} k={L.form} />
							<ShaftConcrete p={p} y0={L.y0} y1={L.y0 + (L.y1 - L.y0) * L.fill} fresh={L.fresh} green={smooth} />
							<Vibrator p={p} t={t} k={L.vib} y0={L.y0} y1={L.y1} />
						</group>
					))}
					<Tape at={[MX + 0.75, 0, 0.02]} len={LIFT} k={win(t, EV.liftTape[0], EV.liftTape[0] + 0.5, EV.liftTape[1], EV.liftTape[1] + 0.3)} fx={fx} />
				</>
			) : null}

			{/* M4 / S4: the featured horn */}
			{sec === 'm4' ? (
				<>
					<WiredHorn p={p} t={t} wobble={wobble} snapT={EV.wireSnap} fall={fall} />
					<BareCable p={p} />
					<Sparks at={JOINT_AT} t={t} t0={EV.short[0]} t1={EV.short[1]} />
				</>
			) : null}
			{t >= SEC.s4[0] ? <BracketHorn p={p} {...br} /> : null}

			{/* M5 / S5: lightning */}
			{sec === 'm5' ? (
				<>
					<Bolt t={t} t0={EV.bolt1} to={W([0, CRESCENT_Y + 0.15, 0])} seed={3} />
					{current1 > 0.01 && t < EV.smoke[1] ? <Flow pts={partial(SPEAKER_PATH, current1)} t={t} color="#FFD23F" speed={4} width={7} onTop /> : null}
					<Smoke p={p} t={t} t0={EV.smoke[0]} t1={EV.smoke[1]} at={AMP_AT} />
					<Sparks at={AMP_AT} t={t} t0={EV.smoke[0]} t1={EV.smoke[0] + 1.6} />
				</>
			) : null}
			{t >= SEC.s5[0] ? (
				<>
					<Rod p={p} k={rodK} green={s5Green && sec === 's5'} />
					<DownConductor p={p} k={downK} ground={groundK} green={s5Green && sec === 's5'} />
				</>
			) : null}
			{sec === 's5' ? (
				<>
					<Bolt t={t} t0={EV.bolt2} to={W([0, ROD_TOP + 0.2, 0])} seed={8} />
					{current2 > 0.01 ? <Flow pts={partial(DOWN_PATH, current2)} t={t} color="#2BB673" speed={5} width={8} onTop /> : null}
					{t >= EV.apart[0] ? <Flow pts={SPEAKER_PATH.slice(2)} t={t} color="#FFD23F" speed={0.8} width={5} opacity={win(t, EV.apart[0], EV.apart[0] + 0.3, EV.apart[1] + 0.6, EV.apart[1] + 1.0)} onTop /> : null}
				</>
			) : null}

			<Rain t={t} k={rainK(t)} fx={fx} near={rainNear} />
		</>
	);
};

const H_TOP = HU + 1.2;
const applyTilt = (tl: Tilt, q: V3): V3 => {
	const v = new THREE.Vector3(...q).applyMatrix4(tiltMatrix(tl));
	return [v.x, v.y, v.z];
};

// ---------------------------------------------------------------------------
// 2D overlays: locked caritukang kit (BrandKit.tsx) fed with this video's content
// ---------------------------------------------------------------------------

const RECAP = ['Pondasi sendiri, tanah keras', 'Sambungan panjang, selang-seling', 'Cor bertahap & dipadatkan', 'Braket galvanis + kabel di pipa', 'Penangkal petir + grounding'];

/** White sky flash for the lightning strikes (two quick pulses). */
const boltFlash = (t: number) => {
	const one = (t0: number) => {
		const d = t - t0;
		if (d < 0 || d > 0.4) return 0;
		return (d < 0.06 ? 0.35 : d > 0.14 && d < 0.2 ? 0.2 : 0) * (1 - d / 0.4);
	};
	return one(EV.bolt1) + one(EV.bolt2);
};

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

/** Rain bed gain at a real time: follows the on-screen rain (rainK), averaged over ±0.3 s so cuts fade instead of jump. */
const rainBedVol = (real: number) => {
	let k = 0;
	for (const d of [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3]) k += Math.min(1, rainK(storyT(Math.max(0, real + d))) / 0.6);
	return RAIN_VOL * (k / 7);
};

/** One cut: the whole edit plays at PACE (1.14×); ./vo is pre-tempo'd by the same factor, so picture and VO stay in sync. */
export const MenaraToaVideo: React.FC = () => {
	const {width, height, fps} = useVideoConfig();
	const frame = useCurrentFrame();
	const real = (frame / fps) * PACE;
	const captions = useMemo(() => CAPTIONS.map((c) => ({...c, t: c.t / PACE, end: c.end === undefined ? undefined : c.end / PACE})), []);
	const voSet = VO_FILES; // bundled from ./vo (see vo.ts), already at PACE
	const t = storyT(real); // the scene runs on the story clock, warped to fit the VO
	const screenAt = realT(SEC.cta[0] + 0.15);
	const screenLen = realT(SEC.cta[1] - 0.15) - screenAt;
	const flash = interpolate(t, [EV.jolt, EV.jolt + 0.05, EV.jolt + 0.25], [0, 0.35, 0], clamp) + boltFlash(t);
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
			<Cast t={t} />
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(40,50,68,0.5) 0%, rgba(58,68,86,0.28) 55%, rgba(58,68,86,0.18) 100%)', opacity: gloom}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,16,10,0.28) 100%)'}} />
			<AbsoluteFill style={{background: '#FFFFFF', opacity: flash + cutBlink}} />
			<RewindOverlay t={t} at={REWIND} />
			<TopicHeader t={t} fps={fps} tag="MASJID" title="MENARA TOA" subtitle="5 hal biar menara nggak roboh" hide={SEC.cta} />
			<RecapCards t={t} fps={fps} items={RECAP} win={SEC.recap} />
			<CtaPhone t={t} fps={fps} speed={PACE} win={SEC.cta} screenAt={screenAt} screenLen={screenLen} />
			<Disclaimer t={t} win={[SEC.s1[0], SEC.s3[1]]} text="Ukuran tipikal menara musholla ±10–15 m · ikuti gambar struktur & saran ahli" />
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
