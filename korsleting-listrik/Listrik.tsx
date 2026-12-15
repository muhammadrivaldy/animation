/**
 * Everything electrical in "Korsleting Listrik", added to the kit house (world space, house cut at z = 0):
 *   · left wall: meja, stopkontak, the stacked adapters with three appliances (hook, M1), three sockets (S1);
 *   · right wall, front pier: AC split, pompa air, a socket and the panel MCB, with the cables inside the wall
 *     shown by an x-ray band (M2/S2, M5/S5);
 *   · attic above the plafon: the bare cable and the rat, the conduit and clamps (M3/S3), the twisted joint,
 *     the connector and the kotak sambung (M4/S4); the melting cable and smoke of the hook.
 * All state comes from the story clock `t` (story.ts EV); no internal clocks.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Line, Outlines} from '@react-three/drei';
import {INK, getToonGradient} from './kit/lib/ToonMaterial';
import {type V3} from './kit/lib/geometry';
import {mulberry32} from './kit/lib/textures';
import {Block} from './kit/lib/primitives';
import {type WM, paint} from './kit/mats';
import {Flow, Pulse, partial} from './fx';
import {
	AC_IN,
	BITE,
	CABLE3,
	DISP,
	FL,
	IRON,
	JOINT,
	MEJA,
	PANEL,
	PLAFON_TOP,
	PUMP,
	RICE,
	SOCK,
	SOCKS_S1,
	SOCK_R,
	TOP,
	WT,
	XL,
	XR,
} from './spots';
import {EV, SEC, type Sec, inSec, pop, ramp, secAt, win} from './story';

const frac = (x: number) => x - Math.floor(x);
const RED = '#E5383B';
const GREEN = '#2BB673';
const COPPER = '#D9823B';
const CABLE = '#3A3D42';

const toon = (color: string, opts: {transparent?: boolean; opacity?: number; onTop?: boolean} = {}) =>
	new THREE.MeshToonMaterial({
		color,
		gradientMap: getToonGradient(3),
		transparent: opts.transparent ?? false,
		opacity: opts.opacity ?? 1,
		depthTest: !opts.onTop,
		depthWrite: !opts.onTop && !opts.transparent,
	});

// ---------------------------------------------------------------------------
// State per story time
// ---------------------------------------------------------------------------

/** Index of a section in story order (for "this happened already" checks). */
const ORDER: Sec[] = ['hook', 'm1', 's1', 'm2', 's2', 'm3', 's3', 'm4', 's4', 'm5', 's5', 'recap', 'cta', 'back'];
const idx = (s: Sec) => ORDER.indexOf(s);

export const stateAt = (t: number) => {
	const s = secAt(t);
	const i = idx(s);
	const fixed = (sec: Sec, ev: readonly [number, number] | number) => (i > idx(sec) ? 1 : s === sec ? ramp(t, typeof ev === 'number' ? ev : ev[0], typeof ev === 'number' ? ev + 0.4 : ev[1]) : 0);
	// rewind into S1: the first 0.75 s still shows the melted stack, running backwards
	const rw = inSec(t, 's1') && t < EV.rewind[1] ? 1 - ramp(t, EV.rewind[0], EV.rewind[1], (x) => x) : 0;
	return {
		s,
		// hook / M1: the adapter stack
		stackSpark: s === 'hook' ? win(t, EV.spark0[0], EV.spark0[0] + 0.1, SEC.hook[1] - 0.1, SEC.hook[1]) : 0,
		smoke: s === 'hook' ? ramp(t, EV.smoke0[0], EV.smoke0[0] + 0.5) : 0,
		atticMelt: s === 'hook' ? ramp(t, EV.tilt0, EV.melt0 + 0.4) : 0,
		plug: (k: number) => (s === 'm1' ? (t >= EV.plugs[k] ? 1 : 0.6) : 1),
		plugPulse: (k: number) => (s === 'm1' ? win(t, EV.plugs[k], EV.plugs[k] + 0.1, EV.plugs[k] + 0.6, EV.plugs[k] + 0.9) : 0),
		heat1: s === 'm1' ? ramp(t, EV.heat1[0], EV.heat1[1]) : s === 'hook' ? 0.55 : rw,
		melt1: s === 'm1' ? ramp(t, EV.melt1[0], EV.melt1[1]) : rw,
		// S1: the stack goes, three sockets, one plug each
		stack: i < idx('s1') ? 1 : s === 's1' ? 1 - ramp(t, EV.unstack[0], EV.unstack[0] + 0.45) : 0,
		newSocks: fixed('s1', EV.unstack),
		replug: (k: number) => (i > idx('s1') ? 1 : s === 's1' ? ramp(t, EV.replug[0] + k * 0.45, EV.replug[0] + k * 0.45 + 0.5) : 0),
		// M2/S2: x-ray of the right wall, thin cables heating, then swapped
		xrayR:
			s === 'm2'
				? ramp(t, EV.xray2[0], EV.xray2[1])
				: s === 's2' || s === 'm5' || s === 's5'
					? Math.min(ramp(t, SEC[s][0], SEC[s][0] + 0.4), 1)
					: 0,
		hot2: s === 'm2' ? ramp(t, EV.hot2[0], EV.hot2[1]) : 0,
		acPulse: s === 'm2' ? win(t, EV.ac2, EV.ac2 + 0.1, EV.ac2 + 0.8, EV.ac2 + 1.0) : 0,
		pumpPulse: s === 'm2' ? win(t, EV.pump2, EV.pump2 + 0.1, EV.pump2 + 0.8, EV.pump2 + 1.0) : 0,
		thick: fixed('s2', EV.swap2),
		swapFlash: s === 's2' ? win(t, EV.swap2[0], EV.swap2[0] + 0.2, EV.swap2[1], EV.swap2[1] + 0.6) : 0,
		// M3/S3: rat, bite, sparks; conduit + clamps
		ratIn: s === 'm3' ? ramp(t, EV.rat3[0], EV.rat3[1] - 0.4) : 0,
		bite: s === 'm3' ? (t >= EV.bite3[0] ? 1 : 0) : 0,
		spark3: s === 'm3' && t >= EV.spark3[0],
		conduit: fixed('s3', EV.conduit),
		klem: (k: number) => (i > idx('s3') ? 1 : s === 's3' ? ramp(t, EV.klem[0] + k * 0.25, EV.klem[0] + k * 0.25 + 0.3) : 0),
		ratOut: s === 's3' ? ramp(t, EV.ratOut[0], EV.ratOut[1]) : -1,
		// M4/S4: the joint
		twist: s === 'm4' ? ramp(t, EV.twist[0], EV.twist[1]) : i < idx('m4') ? 1 : 0,
		tape: s === 'm4' ? ramp(t, EV.tape4[0], EV.tape4[1]) : i < idx('m4') ? 1 : 0,
		loose: s === 'm4' ? ramp(t, EV.loose[0], EV.loose[1]) : 0,
		spark4: s === 'm4' && t >= EV.spark4[0],
		badJoint: i <= idx('m4') ? 1 : s === 's4' ? 1 - ramp(t, EV.cut4[0], EV.cut4[1]) : 0,
		conn: fixed('s4', EV.conn),
		box: fixed('s4', EV.box4),
		lid: fixed('s4', EV.lid4),
		// M5/S5: the panel
		hot5: s === 'm5' ? ramp(t, EV.hot5[0], EV.hot5[0] + 0.8) : 0,
		mcbBig: i < idx('s5') ? 1 : s === 's5' ? 1 - ramp(t, EV.panel5[0], EV.panel5[0] + 0.3) : 0,
		module: (k: number) => (i > idx('s5') ? 1 : s === 's5' ? pop(t, EV.panel5[0] + 0.25 + k * 0.25) : 0),
		tripped: s === 's5' && t >= EV.trip5 + 0.15 ? 1 : 0,
		fault5: s === 's5' && t >= EV.fault5 && t < EV.trip5 + 0.2,
		power: i >= idx('s5') && s !== 'cta' && s !== 'back' ? 1 : 0,
	};
};
export type St = ReturnType<typeof stateAt>;

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------

const tubeGeo = (pts: V3[], r: number) => {
	const curve = new THREE.CatmullRomCurve3(
		pts.map((p) => new THREE.Vector3(...p)),
		false,
		'catmullrom',
		0.15,
	);
	return new THREE.TubeGeometry(curve, Math.max(8, pts.length * 14), r, 8, false);
};

/** A cable (tube) that can grow (k), glow (heat) and show through walls (onTop). */
const Cable: React.FC<{pts: V3[]; r: number; k?: number; heat?: number; color?: string; onTop?: number; flash?: number}> = ({
	pts,
	r,
	k = 1,
	heat = 0,
	color = CABLE,
	onTop = 0,
	flash = 0,
}) => {
	const p = k >= 1 ? pts : partial(pts, k);
	const key = JSON.stringify(p) + r;
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const geo = useMemo(() => (p.length < 2 ? null : tubeGeo(p, r)), [key]);
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const glowGeo = useMemo(() => (p.length < 2 ? null : tubeGeo(p, r * 2.6)), [key]);
	const mat = useMemo(() => toon(color), [color]);
	const glow = useMemo(() => new THREE.MeshBasicMaterial({color: '#FF7A2E', transparent: true, opacity: 0, depthWrite: false}), []);
	if (!geo || k <= 0.002) return null;
	const c = new THREE.Color(color).lerp(new THREE.Color(RED), Math.min(1, heat * 1.2)).lerp(new THREE.Color(GREEN), flash);
	mat.color.copy(c);
	mat.emissive.set('#FF5A1F').multiplyScalar(heat * 0.55);
	const top = onTop > 0.01;
	mat.depthTest = !top;
	mat.transparent = top;
	mat.opacity = top ? Math.min(1, onTop) : 1;
	glow.opacity = 0.35 * heat;
	glow.depthTest = !top;
	return (
		<group>
			<mesh geometry={geo} material={mat} renderOrder={top ? 14 : 3} castShadow={!top} />
			{heat > 0.05 && glowGeo ? <mesh geometry={glowGeo} material={glow} renderOrder={top ? 15 : 4} /> : null}
		</group>
	);
};

/** Electric sparks at a point, scaled for close-ups (bursts every 0.2 s). */
const Sparks: React.FC<{at: V3; t: number; on: boolean; size?: number; seed?: number}> = ({at, t, on, size = 0.12, seed = 0}) => {
	if (!on) return null;
	const burst = Math.floor(t / 0.2);
	const ph = frac(t / 0.2);
	const r = mulberry32(seed * 977 + burst);
	const lines = Array.from({length: 10}, () => {
		const a = r() * Math.PI * 2;
		const b = (r() - 0.25) * 1.3;
		const d: V3 = [Math.cos(a) * Math.cos(b), Math.sin(b) + 0.2, Math.sin(a) * Math.cos(b)];
		const L = size * (0.4 + r() * 0.8);
		const s0 = ph * L * 1.3;
		const q = (s: number): V3 => [at[0] + d[0] * s, at[1] + d[1] * s, at[2] + d[2] * s];
		return {p0: q(s0), p1: q(s0 + L * 0.5), c: r() > 0.5 ? '#FFE066' : '#FF9F1C'};
	});
	return (
		<>
			{lines.map((l, i) => (
				<Line key={i} points={[l.p0, l.p1]} color={l.c} lineWidth={5} transparent opacity={1 - ph} depthTest={false} renderOrder={16} />
			))}
			<mesh position={at} renderOrder={16}>
				<sphereGeometry args={[size * 0.25 * (1.3 - ph), 12, 10]} />
				<meshBasicMaterial color="#FFF6C8" transparent opacity={1 - ph} depthTest={false} />
			</mesh>
		</>
	);
};

/** Smoke puffs drifting from a point (dir = drift direction, grows as it goes). */
const Smoke: React.FC<{at: V3; t: number; k: number; dir: V3; spread?: number; n?: number; size?: number; seed?: number}> = ({
	at,
	t,
	k,
	dir,
	spread = 0.25,
	n = 12,
	size = 0.16,
	seed = 3,
}) => {
	const mats = useMemo(() => Array.from({length: n}, (_, i) => toon(i % 2 ? '#7E7A76' : '#9A9590', {transparent: true, opacity: 0})), [n]);
	const geo = useMemo(() => new THREE.IcosahedronGeometry(1, 2), []);
	const seeds = useMemo(() => {
		const r = mulberry32(seed);
		return Array.from({length: n}, () => [r() - 0.5, r() - 0.5, r() - 0.5, r()] as const);
	}, [n, seed]);
	if (k <= 0.01) return null;
	return (
		<group>
			{seeds.map(([a, b, c, o], i) => {
				const ph = frac(t / 1.8 + o);
				const p: V3 = [at[0] + a * spread + dir[0] * ph, at[1] + b * spread * 0.4 + dir[1] * ph, at[2] + c * spread + dir[2] * ph];
				mats[i].opacity = k * 0.7 * Math.sin(ph * Math.PI);
				const s = size * (0.35 + ph);
				return <mesh key={i} geometry={geo} material={mats[i]} position={p} scale={[s, s * 0.8, s]} renderOrder={9} />;
			})}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Left wall: meja, sockets, adapters, appliances (hook, M1, S1)
// ---------------------------------------------------------------------------

/** Wall socket in a local frame whose +x is the wall normal (into the room). */
const Socket: React.FC<{m: WM; at: V3; flip?: boolean; s?: number; heat?: number; melt?: number}> = ({m, at, flip = false, s = 1, heat = 0, melt = 0}) => {
	const face = useMemo(() => toon('#F4F2EC'), []);
	if (s <= 0.01) return null;
	face.color.set('#F4F2EC').lerp(new THREE.Color(melt > 0.3 ? '#3B2B22' : '#E8A57D'), Math.max(heat * 0.6, melt));
	return (
		<group position={at} rotation={[0, flip ? Math.PI : 0, 0]} scale={[s, s, s]}>
			<Block min={[0, -0.045, -0.045]} max={[0.014, 0.045, 0.045]} mat={face} />
			<Block min={[0.014, -0.028, -0.028]} max={[0.02, 0.028, 0.028]} mat={face} />
			<mesh position={[0.021, 0, -0.012]} rotation={[0, 0, Math.PI / 2]} material={m.black}>
				<cylinderGeometry args={[0.005, 0.005, 0.003, 10]} />
			</mesh>
			<mesh position={[0.021, 0, 0.012]} rotation={[0, 0, Math.PI / 2]} material={m.black}>
				<cylinderGeometry args={[0.005, 0.005, 0.003, 10]} />
			</mesh>
		</group>
	);
};

/** Adapter cube (colokan T / cabang) centred at `at`. */
const Adapter: React.FC<{at: V3; heat: number; melt: number; sag?: number}> = ({at, heat, melt, sag = 0}) => {
	const mat = useMemo(() => toon('#F1EFE9'), []);
	mat.color.set('#F1EFE9').lerp(new THREE.Color('#E5383B'), heat * 0.75).lerp(new THREE.Color('#2E211A'), melt * 0.85);
	mat.emissive.set('#FF5A1F').multiplyScalar(heat * 0.35 * (1 - melt));
	const sy = 1 - 0.3 * melt;
	return (
		<group position={[at[0], at[1] - 0.02 * melt - sag, at[2]]} rotation={[0, 0, -0.25 * melt]} scale={[1 + 0.12 * melt, sy, 1 + 0.15 * melt]}>
			<mesh material={mat} castShadow>
				<boxGeometry args={[0.07, 0.07, 0.07]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
			{melt > 0.2 ? (
				<mesh position={[0.01, -0.045, 0.01]} material={mat}>
					<sphereGeometry args={[0.018 * melt, 10, 8]} />
				</mesh>
			) : null}
		</group>
	);
};

const Plug: React.FC<{at: V3; dir: V3; m: WM; k?: number}> = ({at, dir, m, k = 1}) => {
	if (k <= 0.01) return null;
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
	return (
		<group position={at} quaternion={q}>
			<mesh position={[0, 0.02 * k, 0]} material={m.black}>
				<cylinderGeometry args={[0.017, 0.02, 0.04, 14]} />
				<Outlines thickness={0.003} color={INK} />
			</mesh>
		</group>
	);
};

const Meja: React.FC = () => {
	const wood = useMemo(() => paint('#A87B52'), []);
	const {x0, x1, z0, z1} = MEJA;
	const legs: [number, number][] = [
		[x0 + 0.03, z0 + 0.03],
		[x1 - 0.05, z0 + 0.03],
		[x0 + 0.03, z1 - 0.05],
		[x1 - 0.05, z1 - 0.05],
	];
	return (
		<group>
			<Block min={[x0, TOP - 0.035, z0]} max={[x1, TOP, z1]} mat={wood} />
			{legs.map(([x, z], i) => (
				<Block key={i} min={[x, FL, z]} max={[x + 0.035, TOP - 0.035, z + 0.035]} mat={wood} />
			))}
		</group>
	);
};

const RiceCooker: React.FC<{m: WM; heat: number}> = ({m, heat}) => {
	const body = useMemo(() => toon('#F3F1EB'), []);
	return (
		<group position={RICE}>
			<mesh position={[0, 0.1, 0]} material={body} castShadow>
				<cylinderGeometry args={[0.13, 0.12, 0.2, 24]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
			<mesh position={[0, 0.2, 0]} scale={[1, 0.35, 1]} material={body}>
				<sphereGeometry args={[0.125, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
			<mesh position={[0.06, 0.24, 0]} material={m.black}>
				<boxGeometry args={[0.05, 0.02, 0.03]} />
			</mesh>
			<mesh position={[0.125, 0.08, 0]} material={heat > 0.2 ? paint('#E5383B') : paint('#F2C14E')}>
				<boxGeometry args={[0.012, 0.02, 0.02]} />
			</mesh>
		</group>
	);
};

const Iron: React.FC<{m: WM}> = ({m}) => {
	const body = useMemo(() => toon('#4F8FD6'), []);
	return (
		<group position={IRON} rotation={[0, -0.3, 0]}>
			<mesh position={[0, 0.015, 0]} material={m.steel} castShadow>
				<cylinderGeometry args={[0.08, 0.08, 0.03, 3]} />
				<Outlines thickness={0.003} color={INK} />
			</mesh>
			<mesh position={[0, 0.055, 0]} scale={[1, 0.6, 1]} material={body}>
				<cylinderGeometry args={[0.065, 0.07, 0.05, 3]} />
				<Outlines thickness={0.003} color={INK} />
			</mesh>
			<mesh position={[-0.01, 0.1, 0]} rotation={[0, 0, Math.PI / 2]} material={body}>
				<torusGeometry args={[0.035, 0.01, 8, 16, Math.PI]} />
			</mesh>
		</group>
	);
};

const Dispenser: React.FC<{m: WM}> = ({m}) => {
	const body = useMemo(() => toon('#E9E7E1'), []);
	const galon = useMemo(() => toon('#9FD0EE', {transparent: true, opacity: 0.75}), []);
	const [x, y, z] = DISP;
	return (
		<group position={[x, y, z]}>
			<Block min={[-0.15, 0, -0.15]} max={[0.15, 0.95, 0.15]} mat={body} />
			<Block min={[0.15, 0.55, -0.08]} max={[0.17, 0.62, -0.02]} mat={paint('#E5383B')} />
			<Block min={[0.15, 0.55, 0.02]} max={[0.17, 0.62, 0.08]} mat={paint('#3E7CC0')} />
			<Block min={[0.15, 0.4, -0.1]} max={[0.17, 0.42, 0.1]} mat={m.steelDark} />
			<mesh position={[0, 1.17, 0]} material={galon}>
				<cylinderGeometry args={[0.13, 0.13, 0.42, 24]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
		</group>
	);
};

/** Stack geometry: socket → adapter 1 → adapter 2, plug anchors on the stack. */
const A1: V3 = [XL + 0.055, SOCK[1], SOCK[2]];
const A2: V3 = [XL + 0.125, SOCK[1], SOCK[2]];
const PLUG_AT: {at: V3; dir: V3}[] = [
	{at: [A1[0], A1[1], A1[2] - 0.035], dir: [0, 0, -1]}, // rice cooker
	{at: [A2[0], A2[1], A2[2] + 0.035], dir: [0, 0, 1]}, // setrika
	{at: [A2[0] + 0.035, A2[1], A2[2]], dir: [1, 0, 0]}, // dispenser
];
const APPL_END: V3[] = [
	[RICE[0] - 0.12, TOP + 0.06, RICE[2]],
	[IRON[0] - 0.05, TOP + 0.03, IRON[2] - 0.05],
	[DISP[0] - 0.05, FL + 0.7, DISP[2] - 0.15],
];
const CORD_STACK: V3[][] = [
	[[A1[0], A1[1], A1[2] - 0.075], [A1[0] + 0.02, TOP + 0.12, -1.42], [RICE[0] - 0.18, TOP + 0.012, -1.5], APPL_END[0]],
	[[A2[0], A2[1], A2[2] + 0.075], [A2[0] + 0.03, TOP + 0.1, -1.12], [IRON[0] - 0.12, TOP + 0.012, -1.05], APPL_END[1]],
	[[A2[0] + 0.075, A2[1], A2[2]], [A2[0] + 0.14, TOP + 0.08, -1.15], [XL + 0.3, TOP + 0.012, -0.85], [XL + 0.22, TOP - 0.1, -0.72], APPL_END[2]],
];
const CORD_NEW: V3[][] = SOCKS_S1.map((sk, k) => {
	const p: V3 = [sk[0] + 0.06, sk[1], sk[2]];
	const end = APPL_END[k];
	return k === 2
		? [p, [p[0] + 0.05, TOP + 0.05, sk[2] + 0.05], [XL + 0.12, TOP + 0.012, -0.82], [XL + 0.12, TOP - 0.15, -0.7], end]
		: [p, [p[0] + 0.05, TOP + 0.08, sk[2]], [(p[0] + end[0]) / 2, TOP + 0.012, (sk[2] + end[2]) / 2], end];
});

const LeftWall: React.FC<{t: number; m: WM; st: St}> = ({t, m, st}) => {
	const sag = 0;
	return (
		<group>
			<Meja />
			<RiceCooker m={m} heat={st.heat1} />
			<Iron m={m} />
			<Dispenser m={m} />
			{/* the middle socket is always there; S1 adds one each side */}
			<Socket m={m} at={SOCK} heat={st.heat1 * st.stack} melt={st.melt1 * st.stack} />
			<Socket m={m} at={SOCKS_S1[0]} s={st.newSocks} />
			<Socket m={m} at={SOCKS_S1[2]} s={st.newSocks} />
			{st.stack > 0.01 ? (
				<group>
					<group scale={[st.stack, st.stack, st.stack]} position={[SOCK[0] * (1 - st.stack), SOCK[1] * (1 - st.stack), SOCK[2] * (1 - st.stack)]}>
						<Adapter at={A1} heat={st.heat1} melt={st.melt1} />
						<Adapter at={A2} heat={st.heat1} melt={st.melt1} sag={sag} />
						{PLUG_AT.map((p, k) => (
							<Plug key={k} at={p.at} dir={p.dir} m={m} k={st.plug(k)} />
						))}
					</group>
					{CORD_STACK.map((c, k) => (
						<Cable key={k} pts={c} r={0.006} k={st.stack} heat={st.heat1 * 0.6} />
					))}
					{PLUG_AT.map((p, k) => (st.plugPulse(k) > 0.01 ? <Pulse key={k} at={APPL_END[k]} t={t} t0={EV.plugs[k]} t1={EV.plugs[k] + 0.9} color="#F2C14E" r={0.1} rotY={Math.PI / 2} /> : null))}
					<Sparks at={[A2[0] + 0.03, A2[1] + 0.02, A2[2]]} t={t} on={st.stackSpark > 0.5 || (st.s === 'm1' && t >= EV.melt1[0] && t < EV.melt1[1] + 0.6)} size={0.1} seed={1} />
					{/* scorch on the wall */}
					{st.melt1 > 0.05 ? (
						<mesh position={[XL + 0.003, SOCK[1] + 0.07, SOCK[2]]} rotation={[0, Math.PI / 2, 0]} renderOrder={6}>
							<circleGeometry args={[0.09 * st.melt1, 24]} />
							<meshBasicMaterial color="#2A1E16" transparent opacity={0.55} depthWrite={false} polygonOffset polygonOffsetFactor={-3} />
						</mesh>
					) : null}
					<Smoke at={[A2[0], A2[1] + 0.06, A2[2]]} t={t} k={st.melt1} dir={[0.05, 0.5, 0.05]} spread={0.06} size={0.07} n={8} seed={5} />
				</group>
			) : null}
			{SOCKS_S1.map((sk, k) => (
				<group key={k}>
					<Plug at={[sk[0] + 0.02, sk[1], sk[2]]} dir={[1, 0, 0]} m={m} k={st.replug(k) > 0.05 ? 1 : 0} />
					<Cable pts={CORD_NEW[k]} r={0.006} k={st.replug(k)} />
				</group>
			))}
			{st.s === 's1' && t >= EV.ok1 ? SOCKS_S1.map((sk, k) => <Pulse key={k} at={[sk[0] + 0.03, sk[1], sk[2]]} t={t} t0={EV.ok1 + k * 0.1} color={GREEN} r={0.07} rotY={Math.PI / 2} />) : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Right wall: AC, pompa, socket, panel MCB, cables in the wall (M2, S2, M5, S5)
// ---------------------------------------------------------------------------

const xr = XR - 0.01;
/** Cables inside the right wall (drawn on top while the x-ray is on). */
export const R_CABLES = {
	feed: [
		[xr, WT - 0.08, -1.1],
		[xr, PANEL.y1, -1.1],
	] as V3[],
	ac: [
		[xr, PANEL.y1, -0.92],
		[xr, 2.12, -0.92],
		[xr, 2.12, -0.62],
		[xr, AC_IN.y0, -0.62],
	] as V3[],
	pump: [
		[xr, PANEL.y0, -0.88],
		[xr, FL + 0.55, -0.88],
		[xr, FL + 0.55, -0.42],
		[XR - 0.14, FL + 0.3, -0.38],
	] as V3[],
	sock: [
		[xr, PANEL.y0, -1.13],
		[xr, FL + 0.52, -1.13],
		[xr, SOCK_R[1] + 0.05, -1.0],
	] as V3[],
};

const AcIndoor: React.FC<{m: WM; on: number}> = ({m, on}) => (
	<group>
		<Block min={[XR - AC_IN.d, AC_IN.y0, AC_IN.z0]} max={[XR, AC_IN.y1, AC_IN.z1]} mat={m.white} />
		<Block min={[XR - AC_IN.d - 0.004, AC_IN.y0 + 0.03, AC_IN.z0 + 0.05]} max={[XR - AC_IN.d, AC_IN.y0 + 0.07, AC_IN.z1 - 0.05]} mat={m.steelDark} edges={false} />
		<Block min={[XR - AC_IN.d - 0.004, AC_IN.y1 - 0.08, AC_IN.z1 - 0.12]} max={[XR - AC_IN.d, AC_IN.y1 - 0.06, AC_IN.z1 - 0.1]} mat={on > 0.5 ? paint('#2BB673') : paint('#9AA0A6')} edges={false} />
	</group>
);

const Pompa: React.FC<{m: WM; t: number; run: number}> = ({m, t, run}) => {
	const blue = useMemo(() => toon('#2F6DB5'), []);
	const [x, y, z] = PUMP;
	return (
		<group position={[x, y, z]}>
			<Block min={[-0.16, 0, -0.2]} max={[0.14, 0.04, 0.16]} mat={m.steelDark} />
			<mesh position={[0, 0.14, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={blue} castShadow>
				<cylinderGeometry args={[0.09, 0.09, 0.22, 20]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
			<mesh position={[0, 0.14, -0.14]} rotation={[Math.PI / 2, run * t * 20, 0]} material={m.steel}>
				<cylinderGeometry args={[0.105, 0.105, 0.06, 20]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
			{/* pipes: suction into the floor, delivery up the wall */}
			<mesh position={[-0.1, 0.12, -0.14]} rotation={[0, 0, Math.PI / 2]} material={m.white}>
				<cylinderGeometry args={[0.02, 0.02, 0.12, 10]} />
			</mesh>
			<mesh position={[0.05, 0.45, -0.14]} material={m.white}>
				<cylinderGeometry args={[0.02, 0.02, 0.62, 10]} />
				<Outlines thickness={0.003} color={INK} />
			</mesh>
		</group>
	);
};

const MCB: React.FC<{z: number; w: number; s: number; on: boolean; hi?: number}> = ({z, w, s, on, hi = 0}) => {
	const body = useMemo(() => toon('#F7F5F0'), []);
	const lever = useMemo(() => toon('#2BB673'), []);
	if (s <= 0.01) return null;
	body.color.set('#F7F5F0').lerp(new THREE.Color('#F2C14E'), hi);
	lever.color.set(on ? '#2BB673' : '#E5383B');
	const x = XR - PANEL.d;
	const yc = (PANEL.y0 + PANEL.y1) / 2;
	return (
		<group position={[x, yc, z]} scale={[s, s, s]}>
			<Block min={[-0.035, -0.06, -w / 2]} max={[0, 0.06, w / 2]} mat={body} />
			<Block min={[-0.05, on ? 0.0 : -0.04, -w * 0.25]} max={[-0.035, on ? 0.04 : 0.0, w * 0.25]} mat={lever} />
		</group>
	);
};

/** Panel modules in S5: lampu · stopkontak · AC · pompa. */
export const MODULES = [
	{name: 'LAMPU', amp: '10 A', z: PANEL.z0 + 0.07},
	{name: 'STOPKONTAK', amp: '16 A', z: PANEL.z0 + 0.15},
	{name: 'AC', amp: '16 A', z: PANEL.z0 + 0.23},
	{name: 'POMPA', amp: '10 A', z: PANEL.z0 + 0.31},
];

const RightWall: React.FC<{t: number; m: WM; st: St}> = ({t, m, st}) => {
	const xray = useMemo(() => new THREE.MeshBasicMaterial({color: '#1E3A5F', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}), []);
	xray.opacity = 0.42 * st.xrayR;
	const box = useMemo(() => toon('#DADBD6'), []);
	const rThin = 0.005;
	const r = (thick: number) => rThin + (thick - rThin) * st.thick;
	const on = st.xrayR;
	const sockDead = st.tripped;
	return (
		<group>
			<AcIndoor m={m} on={1} />
			<Pompa m={m} t={t} run={st.power} />
			<Socket m={m} at={SOCK_R} flip />
			{/* panel MCB */}
			<Block min={[XR - PANEL.d, PANEL.y0, PANEL.z0]} max={[XR, PANEL.y1, PANEL.z1]} mat={box} />
			<Block min={[XR - PANEL.d - 0.003, PANEL.y0 + 0.04, PANEL.z0 + 0.03]} max={[XR - PANEL.d, PANEL.y1 - 0.04, PANEL.z1 - 0.03]} mat={m.steelDark} edges={false} />
			<MCB z={(PANEL.z0 + PANEL.z1) / 2} w={0.09} s={st.mcbBig} on hi={st.s === 'm5' ? win(t, EV.mcb5, EV.mcb5 + 0.2, EV.mcb5 + 1.0, EV.mcb5 + 1.3) : 0} />
			{MODULES.map((md, k) => (
				<MCB key={k} z={md.z} w={0.06} s={st.module(k)} on={!(k === 1 && st.tripped)} />
			))}
			{/* x-ray band over the pier + the cables inside */}
			{on > 0.01 ? (
				<mesh position={[XR - 0.004, (FL + WT) / 2, -0.7]} rotation={[0, -Math.PI / 2, 0]} material={xray} renderOrder={8}>
					<planeGeometry args={[1.3, WT - FL - 0.08]} />
				</mesh>
			) : null}
			{on > 0.01 ? (
				<group>
					<Cable pts={R_CABLES.feed} r={rThin} onTop={on} heat={st.hot5} />
					<Cable pts={R_CABLES.ac} r={r(0.013)} onTop={on} heat={st.hot2} flash={st.swapFlash} />
					<Cable pts={R_CABLES.pump} r={r(0.01)} onTop={on} heat={st.hot2} flash={st.swapFlash} />
					<Cable pts={R_CABLES.sock} r={r(0.01)} onTop={on} flash={st.swapFlash} color={sockDead ? '#6B6F75' : CABLE} />
					{st.power > 0
						? [R_CABLES.feed, R_CABLES.ac, R_CABLES.pump, ...(sockDead ? [] : [R_CABLES.sock])].map((c, k) => (
								<Flow key={k} pts={c} t={t} color="#FFD23F" speed={0.5} width={4} dash={0.05} onTop opacity={on} />
							))
						: null}
				</group>
			) : null}
			{st.acPulse > 0 ? <Pulse at={[XR - AC_IN.d - 0.02, (AC_IN.y0 + AC_IN.y1) / 2, (AC_IN.z0 + AC_IN.z1) / 2]} t={t} t0={EV.ac2} t1={EV.ac2 + 1.0} color={RED} r={0.12} rotY={-Math.PI / 2} /> : null}
			{st.pumpPulse > 0 ? <Pulse at={[PUMP[0] - 0.12, PUMP[1] + 0.2, PUMP[2]]} t={t} t0={EV.pump2} t1={EV.pump2 + 1.0} color={RED} r={0.12} rotY={-Math.PI / 2} /> : null}
			{st.s === 's2' && t >= EV.ok2 ? <Pulse at={[XR - 0.03, 1.2, -0.75]} t={t} t0={EV.ok2} color={GREEN} r={0.2} rotY={-Math.PI / 2} /> : null}
			{st.s === 'm5' && t >= EV.stay5 ? <Pulse at={[XR - PANEL.d - 0.05, (PANEL.y0 + PANEL.y1) / 2, (PANEL.z0 + PANEL.z1) / 2]} t={t} t0={EV.stay5} color={RED} r={0.1} rotY={-Math.PI / 2} /> : null}
			<Sparks at={[SOCK_R[0] - 0.03, SOCK_R[1], SOCK_R[2]]} t={t} on={st.fault5} size={0.1} seed={7} />
			{st.s === 's5' && t >= EV.ok5 ? <Pulse at={[XR - PANEL.d - 0.05, (PANEL.y0 + PANEL.y1) / 2, (PANEL.z0 + PANEL.z1) / 2]} t={t} t0={EV.ok5} color={GREEN} r={0.14} rotY={-Math.PI / 2} /> : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Attic: cable, rat, conduit, clamps (M3/S3); the joint (M4/S4); hook melt + smoke
// ---------------------------------------------------------------------------

const Rat: React.FC<{pos: V3; rotY: number; t: number; bite: number; s?: number}> = ({pos, rotY, t, bite, s = 1}) => {
	const fur = useMemo(() => toon('#7B7570'), []);
	const pink = useMemo(() => toon('#E9A3A8'), []);
	const tail = useMemo<V3[]>(
		() => [
			[0, 0.02, -0.08],
			[0.03, 0.015, -0.15],
			[0.0, 0.01, -0.22],
			[-0.04, 0.01, -0.27],
		],
		[],
	);
	if (s <= 0.01) return null;
	const nod = bite * 0.25 * (0.5 + 0.5 * Math.sin(t * 22));
	return (
		<group position={pos} rotation={[0, rotY, 0]} scale={[s, s, s]}>
			<mesh position={[0, 0.04, 0]} scale={[0.045, 0.038, 0.085]} material={fur} castShadow>
				<sphereGeometry args={[1, 18, 12]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
			<group position={[0, 0.045, 0.07]} rotation={[nod, 0, 0]}>
				<mesh position={[0, 0, 0.03]} scale={[0.03, 0.027, 0.045]} material={fur}>
					<sphereGeometry args={[1, 16, 10]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
				<mesh position={[0, -0.004, 0.075]} material={pink}>
					<sphereGeometry args={[0.008, 8, 6]} />
				</mesh>
				{[-1, 1].map((sd) => (
					<group key={sd}>
						<mesh position={[sd * 0.022, 0.028, 0.018]} rotation={[0, 0, sd * 0.4]} material={pink}>
							<cylinderGeometry args={[0.014, 0.014, 0.004, 14]} />
							<Outlines thickness={0.003} color={INK} />
						</mesh>
						<mesh position={[sd * 0.016, 0.01, 0.055]} material={new THREE.MeshBasicMaterial({color: '#151515'})}>
							<sphereGeometry args={[0.0045, 8, 6]} />
						</mesh>
					</group>
				))}
			</group>
			<Line points={tail} color="#C98C90" lineWidth={3} />
		</group>
	);
};

/** The joint's two cables (left run ends at the joint, right run continues to the right wall). */
const JA: V3[] = [CABLE3[CABLE3.length - 1], [0.3, JOINT[1], -1.05], [JOINT[0] - 0.05, JOINT[1], JOINT[2]]];
const JB: V3[] = [
	[JOINT[0] + 0.05, JOINT[1], JOINT[2]],
	[1.3, JOINT[1], -1.18],
	[2.25, JOINT[1], -1.1],
];

const Joint: React.FC<{t: number; st: St}> = ({t, st}) => {
	const copper = useMemo(() => toon(COPPER), []);
	const tapeMat = useMemo(() => toon('#1F1F21'), []);
	const box = useMemo(() => toon('#F2F0EA'), []);
	const orange = useMemo(() => toon('#F08A24'), []);
	const glow = useMemo(() => new THREE.MeshBasicMaterial({color: '#FF5A1F', transparent: true, opacity: 0, depthWrite: false}), []);
	const [jx, jy, jz] = JOINT;
	const bad = st.badJoint;
	// twisted copper: two helices around the axis, widening as it loosens
	const helix = (ph: number): V3[] =>
		Array.from({length: 24}, (_, i) => {
			const u = i / 23;
			const a = u * Math.PI * 6 + ph;
			const rr = 0.006 + 0.01 * st.loose;
			return [jx - 0.05 + u * 0.1, jy + Math.sin(a) * rr, jz + Math.cos(a) * rr];
		});
	const tw = st.twist * bad;
	const tapeK = st.tape * bad;
	glow.opacity = st.loose * (0.35 + 0.25 * Math.sin(t * 18)) * bad;
	const endGap = st.conn > 0 ? 0.022 : 0.05 - 0.045 * st.twist;
	return (
		<group>
			<Cable pts={[...JA.slice(0, 2), [jx - endGap, jy, jz]]} r={0.006} />
			<Cable pts={[[jx + endGap, jy, jz], ...JB.slice(1)]} r={0.006} />
			{tw > 0.01 ? (
				<group>
					<Line points={partial(helix(0), tw)} color={COPPER} lineWidth={4} />
					<Line points={partial(helix(Math.PI), tw)} color="#B86A2A" lineWidth={4} />
				</group>
			) : null}
			{tapeK > 0.01 ? (
				<group position={[jx, jy, jz]} rotation={[0, 0, Math.PI / 2]}>
					<mesh scale={[1, tapeK, 1]} material={tapeMat}>
						<cylinderGeometry args={[0.014, 0.014, 0.11, 14]} />
						<Outlines thickness={0.003} color={INK} />
					</mesh>
					{st.loose > 0.05 ? (
						<mesh position={[0.016, 0.03, 0]} rotation={[0, 0, -0.9 * st.loose]} material={tapeMat}>
							<boxGeometry args={[0.004, 0.05 * st.loose, 0.025]} />
						</mesh>
					) : null}
				</group>
			) : null}
			{st.loose > 0.01 && bad > 0.01 ? (
				<mesh position={JOINT} material={glow} renderOrder={10}>
					<sphereGeometry args={[0.05, 16, 12]} />
				</mesh>
			) : null}
			<Sparks at={[jx, jy + 0.02, jz]} t={t} on={st.spark4} size={0.09} seed={4} />
			{/* S4: connector, kotak sambung, lid */}
			{st.conn > 0.01 ? (
				<mesh position={[jx, jy, jz]} scale={[st.conn, st.conn, st.conn]} material={orange}>
					<boxGeometry args={[0.045, 0.022, 0.03]} />
					<Outlines thickness={0.003} color={INK} />
				</mesh>
			) : null}
			{st.box > 0.01 ? (
				<group position={[jx, PLAFON_TOP, jz]} scale={[1, st.box, 1]}>
					<mesh position={[0, 0.024, 0]} material={box}>
						<cylinderGeometry args={[0.065, 0.065, 0.048, 28, 1, true]} />
						<Outlines thickness={0.004} color={INK} />
					</mesh>
					<mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={box}>
						<circleGeometry args={[0.065, 28]} />
					</mesh>
				</group>
			) : null}
			{st.lid > 0.01 ? (
				<mesh position={[jx, PLAFON_TOP + 0.052 + 0.15 * (1 - st.lid), jz]} material={box}>
					<cylinderGeometry args={[0.07, 0.07, 0.01, 28]} />
					<Outlines thickness={0.004} color={INK} />
				</mesh>
			) : null}
			{st.s === 's4' && t >= EV.ok4 ? <Pulse at={[jx, jy + 0.12, jz]} t={t} t0={EV.ok4} color={GREEN} r={0.12} /> : null}
		</group>
	);
};

const KLEM_U = [0.18, 0.5, 0.82];

const Attic: React.FC<{t: number; m: WM; st: St}> = ({t, m, st}) => {
	const copper = useMemo(() => toon(COPPER), []);
	// rat path: from behind (−z) to the bite, then away in S3
	const bitePos: V3 = [BITE[0] + 0.02, PLAFON_TOP, BITE[2] - 0.12];
	const startPos: V3 = [BITE[0] - 0.25, PLAFON_TOP, BITE[2] - 0.75];
	const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
	let rat: React.ReactNode = null;
	if (st.s === 'm3' && st.ratIn > 0) rat = <Rat pos={lerp(startPos, bitePos, st.ratIn)} rotY={0.3 * (1 - st.ratIn)} t={t} bite={st.bite} />;
	if (st.s === 's3' && st.ratOut >= 0) rat = <Rat pos={lerp(bitePos, startPos, st.ratOut)} rotY={Math.PI * Math.min(1, st.ratOut * 3)} t={t} bite={0} s={1 - ramp(st.ratOut, 0.75, 1)} />;
	const melt = st.atticMelt;
	const klemPts = KLEM_U.map((u) => {
		const p = partial(CABLE3, u);
		return p[p.length - 1];
	});
	return (
		<group>
			<Cable pts={CABLE3} r={0.006} heat={melt} />
			{melt > 0.3 ? (
				<group>
					{[-0.25, 0.0, 0.2].map((dx, k) => (
						<mesh key={k} position={[BITE[0] + dx, BITE[1] - 0.006, BITE[2] + 0.01 * k]} scale={[1.6, 0.6, 1.1]} material={paint('#2E211A')}>
							<sphereGeometry args={[0.012 * melt, 10, 8]} />
						</mesh>
					))}
				</group>
			) : null}
			<Smoke at={[BITE[0], BITE[1] + 0.03, BITE[2]]} t={t} k={melt} dir={[0.1, 0.45, 0.05]} spread={0.4} size={0.12} n={10} seed={11} />
			{/* bitten insulation: bare copper */}
			{st.bite > 0 && st.s === 'm3' ? (
				<mesh position={BITE} rotation={[0, 0, Math.PI / 2]} material={copper}>
					<cylinderGeometry args={[0.0075, 0.0075, 0.03, 10]} />
					<Outlines thickness={0.002} color={INK} />
				</mesh>
			) : null}
			<Sparks at={[BITE[0], BITE[1] + 0.015, BITE[2] + 0.01]} t={t} on={st.spark3} size={0.09} seed={2} />
			{rat}
			{/* conduit + clamps */}
			{st.conduit > 0.01 ? <Cable pts={CABLE3} r={0.02} k={st.conduit} color="#7D8893" /> : null}
			{klemPts.map((p, k) =>
				st.klem(k) > 0.01 ? (
					<group key={k} position={[p[0], PLAFON_TOP, p[2]]} scale={[st.klem(k), st.klem(k), st.klem(k)]}>
						<Block min={[-0.012, 0, -0.03]} max={[0.012, 0.045, 0.03]} mat={m.steel} />
						<Block min={[-0.014, 0, -0.045]} max={[0.014, 0.004, 0.045]} mat={m.steel} />
					</group>
				) : null,
			)}
			{st.s === 's3' && t >= EV.ok3 ? <Pulse at={[CABLE3[2][0], CABLE3[2][1] + 0.1, CABLE3[2][2]]} t={t} t0={EV.ok3} color={GREEN} r={0.14} /> : null}
			<Joint t={t} st={st} />
		</group>
	);
};

/** Hook smoke under the plafon, near the left wall where the feed comes down. */
const HookSmoke: React.FC<{t: number; st: St}> = ({t, st}) => (
	<group>
		<Smoke at={[XL + 0.35, WT - 0.12, SOCK[2]]} t={t} k={st.smoke} dir={[0.5, -0.25, 0.25]} spread={0.5} size={0.22} n={14} seed={21} />
		{st.smoke > 0.05 ? (
			<mesh position={[XL + 0.4, WT - 0.072, SOCK[2]]} rotation={[Math.PI / 2, 0, 0]} renderOrder={6}>
				<circleGeometry args={[0.35 * st.smoke, 28]} />
				<meshBasicMaterial color="#3A2E24" transparent opacity={0.45} depthWrite={false} polygonOffset polygonOffsetFactor={-3} />
			</mesh>
		) : null}
	</group>
);

export const Listrik: React.FC<{t: number; m: WM}> = ({t, m}) => {
	const st = stateAt(t);
	return (
		<group>
			<LeftWall t={t} m={m} st={st} />
			<RightWall t={t} m={m} st={st} />
			<Attic t={t} m={m} st={st} />
			<HookSmoke t={t} st={st} />
		</group>
	);
};

