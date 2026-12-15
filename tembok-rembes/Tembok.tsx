/**
 * The wall of "Tembok Rembes & Lembab": overlays on the bank house's LEFT wall (its section at z = 0, its
 * inner face, its outer face) and on the back wall's left panel, plus the props that live on it (lemari,
 * wastafel + keran, the pipe inside the wall, the water meter outside, roller and cetok).
 * Everything is a pure function of the story clock `t` (story.ts).
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Line, Outlines} from '@react-three/drei';
import {INK} from './kit/lib/ToonMaterial';
import {type V3} from './kit/lib/geometry';
import {mulberry32} from './kit/lib/textures';
import {Block} from './kit/lib/primitives';
import {type WM, paint, wallPaint} from './kit/mats';
import {type FX, Flow, Pulse, Tape, partial} from './fx';
import {CRACK_Y, DAMP_TOP, FL, JOINT, LEMARI, METER, PANEL, PIPE_X, PL, SINK, SLOOF, T, TRAS, WB, WT, X0, X1, XI, XO, Z0} from './spots';
import {EV, SEC, clamp01, ramp, secAt, type Sec} from './story';

const RED = '#E5383B';
const GREEN = '#2BB673';
const WATER = '#2C7FB8';
const WALL = '#F4EDDF';
const ACCENT = '#9DC3B9';

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k)).getHexString();
/** Short green flash after a fix lands at `ok`. */
const flash = (t: number, ok: number) => Math.min(ramp(t, ok - 0.05, ok + 0.15), 1 - ramp(t, ok + 1.0, ok + 1.5));

const zig = (a: V3, b: V3, n: number, amp: number, seed: number, axis: 0 | 1 | 2): V3[] => {
	const rnd = mulberry32(seed);
	return Array.from({length: n + 1}, (_, i) => {
		const k = i / n;
		const p: V3 = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
		if (i > 0 && i < n) p[axis] += (rnd() - 0.5) * amp;
		return p;
	});
};
const cut = (pts: V3[], k: number) => (k <= 0.001 ? [] : partial(pts, k));

/** A drei Line that draws nothing until it has two points (a zero-length cut would crash LineGeometry). */
const CutLine: React.FC<React.ComponentProps<typeof Line>> = (p) => (p.points.length < 2 ? null : <Line {...p} />);

/** Transparent flat material for decals on the wall faces. */
const decal = (color: string, opacity: number, order = 0) =>
	new THREE.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 - order, polygonOffsetUnits: -4 - order * 2});

/** Shaded (toon) decal for paint / plaster layers, so they match the lit wall. */
const toonDecal = (color: string, opacity: number, order = 0) => {
	const mat = paint(color).clone() as THREE.MeshToonMaterial;
	Object.assign(mat, {transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 - order, polygonOffsetUnits: -4 - order * 2});
	return mat;
};

type Face = 'in' | 'out' | 'cut' | 'back';
/** Where a face decal sits and how it is turned. (u, v) are world (z, y) on the side walls, (x, y) on the cut / back wall. */
const FACE: Record<Face, {rot: [number, number, number]; place: (u: number, v: number, lift: number) => V3}> = {
	in: {rot: [0, Math.PI / 2, 0], place: (u, v, l) => [XI + 0.004 + l, v, u]},
	out: {rot: [0, -Math.PI / 2, 0], place: (u, v, l) => [XO - 0.004 - l, v, u]},
	cut: {rot: [0, 0, 0], place: (u, v, l) => [u, v, 0.004 + l]},
	back: {rot: [0, 0, 0], place: (u, v, l) => [u, v, PANEL.z + 0.05 + l]}, // in front of the picture (taken down for the repaint)
};
/** Local shape x for a world u on that face (the side walls' planes are turned, so u maps to ±x). */
const toLocal = (f: Face, u: number) => (f === 'in' ? -u : u);

/** A rectangle decal: u0..u1 × v0..v1 on a face. */
const Rect: React.FC<{f: Face; u0: number; u1: number; v0: number; v1: number; mat: THREE.Material; lift?: number; order?: number; edge?: string}> = ({f, u0, u1, v0, v1, mat, lift = 0, order = 4, edge}) => {
	if (Math.abs(u1 - u0) < 0.002 || v1 - v0 < 0.002) return null;
	const p = FACE[f].place((u0 + u1) / 2, (v0 + v1) / 2, lift);
	return (
		<mesh position={p} rotation={FACE[f].rot} scale={[Math.abs(u1 - u0), v1 - v0, 1]} material={mat} renderOrder={order}>
			<planeGeometry args={[1, 1]} />
			{edge ? <Edges color={edge} lineWidth={2} /> : null}
		</mesh>
	);
};

/** A shape decal from world (u, v) points on a face. */
const Shape: React.FC<{f: Face; pts: [number, number][]; mat: THREE.Material; lift?: number; order?: number}> = ({f, pts, mat, lift = 0, order = 4}) => {
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const geo = useMemo(() => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(toLocal(f, u), v)))), [JSON.stringify(pts), f]);
	if (pts.length < 3) return null;
	const o = FACE[f].place(0, 0, lift);
	return <mesh geometry={geo} position={f === 'in' || f === 'out' ? [o[0], 0, 0] : [0, 0, o[2]]} rotation={FACE[f].rot} material={mat} renderOrder={order} />;
};

/** A wavy top edge from u0 to u1 at height v (amplitude a): the tide line of damp. */
const wavy = (u0: number, u1: number, v: number, a: number, seed: number, n = 28): [number, number][] => {
	const r = mulberry32(seed);
	const ph = r() * 6;
	return Array.from({length: n + 1}, (_, i) => {
		const u = lerp(u0, u1, i / n);
		return [u, v + a * (0.6 * Math.sin(u * 7 + ph) + 0.4 * Math.sin(u * 17 + ph * 2)) + (r() - 0.5) * a * 0.4];
	});
};
/** Closed band: from the bottom (v0) up to a wavy top. */
const band = (u0: number, u1: number, v0: number, top: [number, number][]): [number, number][] => [[u0, v0], ...top, [u1, v0]];
const linePts = (f: Face, pts: [number, number][], lift = 0.003): V3[] => pts.map(([u, v]) => FACE[f].place(u, v, lift));

// ---------------------------------------------------------------------------
// State at story time t
// ---------------------------------------------------------------------------

const was = (t: number, s: Sec) => t >= SEC[s][1];
export const wallAt = (t: number) => {
	const s = secAt(t);
	const rew = ramp(t, EV.rewind[0], EV.rewind[1]);
	const preFix = s === 'hook' || s === 'm1';
	// rising damp on the inner face (top y), 0 = dry
	let damp = 0;
	if (s === 'hook') damp = DAMP_TOP - 0.06 + 0.06 * ramp(t, 0, SEC.hook[1]);
	else if (s === 'm1') damp = lerp(0.32, DAMP_TOP, ramp(t, EV.rise[0], EV.rise[1]));
	else if (s === 's1' && t < EV.rewind[1]) damp = lerp(DAMP_TOP, 0.0, rew);
	// water in the wall's section (top y): follows the damp; in S1 it climbs the sloof and stops at the trasram
	let secWater = damp > 0 ? damp : SLOOF.y0;
	if (s === 's1' && t >= EV.rewind[1]) secWater = lerp(SLOOF.y0, WB - 0.005, ramp(t, EV.dry1[0], EV.dry1[1]));
	return {
		s,
		damp,
		secWater,
		blister: preFix ? (s === 'hook' ? ramp(t, EV.blister[0], EV.blister[1]) : 1) : s === 's1' ? 1 - rew : 0,
		mold: preFix ? (s === 'hook' ? ramp(t, EV.mold[0], EV.mold[1]) : 1) : s === 's1' ? 1 - rew : 0,
		noTras: s === 'm1' ? ramp(t, EV.noTras, EV.noTras + 0.3) : 0,
		kupas: s === 's1' ? ramp(t, EV.kupas[0], EV.kupas[1]) : 0,
		tras: s === 's1' ? ramp(t, EV.tras[0], EV.tras[1]) : was(t, 's1') ? 1 : 0,
		ok1: s === 's1' ? flash(t, EV.ok1) : 0,
		tape1: s === 's1' ? ramp(t, EV.tape1[0], EV.tape1[1]) : 0,
		// m2 / s2
		stain: s === 'm2' ? ramp(t, EV.stain[0], EV.stain[1]) : s === 's2' ? 1 - ramp(t, EV.ganti[1], EV.ganti[1] + 0.6) : 0,
		xray: s === 'm2' ? ramp(t, EV.xray2[0], EV.xray2[1]) : 0,
		leaking: (s === 'm2' && t >= EV.stain[0]) || (s === 's2' && t < EV.ganti[1]),
		keran: s === 's2' ? ramp(t, EV.keran[0], EV.keran[1]) : 0,
		open: s === 's2' ? Math.min(ramp(t, EV.bongkar[0], EV.bongkar[1]), 1 - ramp(t, EV.tutup2[0], EV.tutup2[1])) : 0,
		fixed2: s === 's2' ? ramp(t, EV.ganti[0], EV.ganti[1]) : 0,
		ok2: s === 's2' ? flash(t, EV.ok2) : 0,
		// m3 / s3 (back panel)
		roll3: ramp(t, EV.roll3[0], EV.roll3[1]),
		trap: s === 'm3' ? ramp(t, EV.trap[0], EV.trap[1]) : 0,
		bubble3: s === 'm3' ? ramp(t, EV.bubble3[0], EV.bubble3[1]) : 0,
		dryAcian: s === 's3' ? ramp(t, EV.weeks[0], EV.weeks[1]) : 0,
		primer: s === 's3' ? ramp(t, EV.primer[0], EV.primer[1]) : 0,
		ok3: s === 's3' ? flash(t, EV.ok3) : 0,
		// m4 / s4 (outer face)
		crack: s === 'm4' ? ramp(t, EV.crack4[0], EV.crack4[1]) : s === 's4' ? 1 : 0,
		leak4: s === 'm4' ? ramp(t, EV.leak4[0], EV.leak4[0] + 1.2) : s === 's4' ? 1 - ramp(t, EV.widen[0], EV.fill[0]) : 0,
		widen: s === 's4' ? ramp(t, EV.widen[0], EV.widen[1]) : 0,
		fill: s === 's4' ? ramp(t, EV.fill[0], EV.fill[1]) : 0,
		repaint: s === 's4' ? ramp(t, EV.repaint[0], EV.repaint[1]) : 0,
		ok4: s === 's4' ? flash(t, EV.ok4) : 0,
		// m5 / s5
		soak: s === 'm5' ? ramp(t, EV.soak[0], EV.soak[1]) : s === 's5' ? 1 - ramp(t, EV.coat1[0], EV.coat2[1]) : 0,
		through: s === 'm5' ? ramp(t, EV.through[0], EV.through[1]) : s === 's5' ? 1 - ramp(t, EV.coat1[0], EV.runoff[0]) : 0,
		coat1: s === 's5' ? ramp(t, EV.coat1[0], EV.coat1[1]) : was(t, 's5') ? 1 : 0,
		coat2: s === 's5' ? ramp(t, EV.coat2[0], EV.coat2[1]) : was(t, 's5') ? 1 : 0,
		runoff: s === 's5' ? ramp(t, EV.runoff[0], EV.runoff[0] + 0.5) : 0,
		ok5: s === 's5' ? flash(t, EV.ok5) : 0,
	};
};
export type WallState = ReturnType<typeof wallAt>;

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

export const useWallMats = () =>
	useMemo(
		() => ({
			plaster: paint('#E7E1D3'),
			kedap: paint('#8F979B'),
			ceramic: paint('#F7F7F4'),
			chrome: paint('#C9CED3'),
			brass: paint('#C9A24A'),
			meterBlue: paint('#2F6FB0'),
			pvc: paint('#E9EDF0'),
			pvcGrey: paint('#8E959B'),
			mirror: paint('#BFD8E0'),
			lemari: paint('#B07A4E'),
			lemariDark: paint('#7E5434'),
			roller: paint('#F2C14E'),
			handle: paint('#3D4248'),
			blister: wallPaint(WALL),
			blisterAccent: wallPaint(ACCENT),
			damp: decal('#7B5A2E', 0.46),
			dampRed: decal(RED, 0.28, 1),
			tide: decal('#5A4630', 0.55, 1),
			mold: decal('#262A20', 0.8, 2),
			water: decal('#4A98D2', 0.5, 2),
			waterSoft: decal('#4A98D2', 0.25, 2),
			wet: decal('#3D3426', 0.28),
			kedapFace: toonDecal('#8F979B', 0.95, 1),
			brickFace: decal('#B9653F', 1, 1),
			brickLine: decal('#E4D7C0', 1, 2),
			acian: toonDecal('#8C8F88', 1, 1),
			acianPatch: decal('#71746D', 1, 2),
			paintAccent: toonDecal(ACCENT, 1, 3),
			primer: toonDecal('#F7F5F0', 1, 3),
			wallFresh: toonDecal(WALL, 1, 3),
			plasterFresh: toonDecal('#EDE6D6', 1, 3),
			coat1: toonDecal('#DCE8EC', 0.6, 3),
			coat2: toonDecal('#E6F0F2', 0.92, 4),
			xray: decal('#163450', 0.35, 1),
			recess: decal('#3A2A20', 1, 1),
			green: decal(GREEN, 0.35, 5),
			red: decal(RED, 0.3, 5),
			redFaint: decal(RED, 0.08, 5),
		}),
		[],
	);
type WMats = ReturnType<typeof useWallMats>;

// ---------------------------------------------------------------------------
// Structure: sloof under the walls + ring balok (no front columns: the cut is mid-panel)
// ---------------------------------------------------------------------------

export const Structure: React.FC<{m: WM}> = ({m}) => {
	const z = 0.003;
	return (
		<group>
			<Block min={[X0, SLOOF.y0, Z0]} max={[X0 + T, SLOOF.y1, z]} mat={m.concrete} sectionMat={m.section} />
			<Block min={[X1 - T, SLOOF.y0, Z0]} max={[X1, SLOOF.y1, z]} mat={m.concrete} sectionMat={m.section} />
			<Block min={[X0 + T, SLOOF.y0, Z0]} max={[X1 - T, SLOOF.y1, Z0 + T]} mat={m.concrete} />
			<Block min={[X0 - 0.002, WT - 0.15, Z0]} max={[X0 + T + 0.002, WT, z]} mat={m.concrete} sectionMat={m.section} />
			<Block min={[X1 - T - 0.002, WT - 0.15, Z0]} max={[X1 + 0.002, WT, z]} mat={m.concrete} sectionMat={m.section} />
			<Block min={[X0 + T, WT - 0.15, Z0 - 0.002]} max={[X1 - T, WT, Z0 + T + 0.002]} mat={m.concrete} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// The left wall in section (z = 0): plaster · bata · plaster, water, trasram, crack, coating
// ---------------------------------------------------------------------------

const SEC_CRACK = zig([XO, CRACK_Y, 0.006], [XI, CRACK_Y - 0.07, 0.006], 5, 0.03, 91, 1);

const WallSection: React.FC<{t: number; st: WallState; w: WMats; m: WM}> = ({t, st, w, m}) => {
	const top = WT - 0.15;
	const z0 = -0.012;
	const zf = 0.0035;
	// trasram band in section: kupas removes the base plaster, then it comes back kedap (grey)
	const trasK = st.tras;
	const showOldBase = st.kupas < 0.5 && trasK < 0.05;
	const baseTop = TRAS + 0.04;
	const plasterFrom = showOldBase || trasK < 0.05 ? WB : baseTop;
	const t1 = st.s === 's1' && st.kupas > 0.5 && trasK < 0.05;
	const out = st.coat1 > 0.01;
	return (
		<group>
			{/* plaster strips (front faces at z = 0.0035, over the bata section) */}
			<Block min={[XO, plasterFrom, z0]} max={[XO + PL, top, zf]} mat={w.plaster} />
			<Block min={[XI - PL, plasterFrom, z0]} max={[XI, top, zf]} mat={w.plaster} />
			{trasK >= 0.05 ? (
				<>
					<Block min={[XO, WB, z0]} max={[XO + PL, lerp(WB + 0.01, baseTop, trasK), zf]} mat={w.kedap} />
					<Block min={[XI - PL, WB, z0]} max={[XI, lerp(WB + 0.01, baseTop, trasK), zf]} mat={w.kedap} />
					{/* kedap mortar in the bata between them */}
					<Rect f="cut" u0={XO + PL} u1={XI - PL} v0={WB} v1={lerp(WB + 0.01, baseTop, trasK)} mat={w.kedapFace} lift={0.0} order={1} />
				</>
			) : null}
			{t1 ? <Rect f="cut" u0={XO + PL} u1={XI - PL} v0={WB} v1={baseTop} mat={w.brickLine} lift={-0.002} order={0} /> : null}
			{/* M1: rising water in the section (sloof → slab → bata) */}
			{st.secWater > SLOOF.y0 + 0.01 ? (
				<>
					<Shape f="cut" pts={band(XO, XI, SLOOF.y0, wavy(XO, XI, st.secWater, 0.015, 3, 6))} mat={w.water} lift={0.002} order={3} />
					{[XO + 0.035, XO + 0.075, XO + 0.115].map((x, i) => (
						<Flow key={i} pts={[[x, SLOOF.y0 + 0.02, 0.012], [x, Math.max(SLOOF.y0 + 0.03, st.secWater - 0.03), 0.012]]} t={t + i * 0.2} color={WATER} speed={0.35} width={3} dash={0.04} onTop />
					))}
				</>
			) : null}
			{/* red base: nothing stops the water here (m1) */}
			{st.noTras > 0.01 ? <Rect f="cut" u0={XO - 0.03} u1={XI + 0.03} v0={SLOOF.y0} v1={TRAS} mat={w.red} lift={0.004} order={5} edge={RED} /> : null}
			{st.ok1 > 0.01 ? <Rect f="cut" u0={XO - 0.03} u1={XI + 0.03} v0={WB} v1={baseTop} mat={w.green} lift={0.004} order={5} edge={GREEN} /> : null}
			{/* M4/S4: the crack through the wall at the cut */}
			{st.crack > 0.01 && st.repaint < 0.99 ? (
				<CutLine points={cut(SEC_CRACK, st.crack)} color={st.fill > 0.5 ? '#F4F1E6' : st.s === 'm4' ? RED : INK} lineWidth={st.fill > 0.5 ? 7 : 3 + 4 * st.widen} renderOrder={7} />
			) : null}
			{st.leak4 > 0.01 ? <Flow pts={SEC_CRACK.map(([x, y]): V3 => [x, y, 0.014])} t={t} color={WATER} speed={0.5} width={5} dash={0.03} onTop opacity={st.leak4} /> : null}
			{/* M5: rain soaking in from the outer face */}
			{st.through > 0.01 ? (
				<>
					<Rect f="cut" u0={XO} u1={lerp(XO, XI, st.through)} v0={WB + 0.05} v1={top - 0.05} mat={w.waterSoft} lift={0.003} order={3} />
					{[0.6, 1.0, 1.4, 1.8, 2.2].map((y, i) => (
						<Flow key={y} pts={[[XO + 0.005, y, 0.013], [lerp(XO + 0.01, XI - 0.005, st.through), y + 0.02, 0.013]]} t={t + i * 0.13} color={WATER} speed={0.25} width={3} dash={0.025} onTop />
					))}
				</>
			) : null}
			{/* S5: the waterproof coat on the outer plaster */}
			{out ? <Block min={[XO - 0.008, WB + 0.02, z0]} max={[XO - 0.001, lerp(WB + 0.02, top, Math.max(st.coat1, 0.02)), zf + 0.001]} mat={m.white} /> : null}
			{st.ok5 > 0.01 ? <Rect f="cut" u0={XO - 0.04} u1={XO + 0.03} v0={WB} v1={top} mat={w.green} lift={0.005} order={5} edge={GREEN} /> : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Inner face of the left wall: damp band, blisters, mould, trasram, pipe stain, opening
// ---------------------------------------------------------------------------

const BAND_U: [number, number] = [Z0 + T + 0.02, -0.01];
const BLISTERS: {u: number; v: number; r: number; at: number}[] = (() => {
	const r = mulberry32(17);
	return Array.from({length: 30}, (_, i) => ({u: -1.12 - r() * 1.25, v: 0.5 + r() * 0.5, r: 0.04 + r() * 0.05, at: (i / 30) * 0.8}));
})();
const MOLD: {u: number; v: number; r: number; at: number}[] = (() => {
	const r = mulberry32(29);
	const centres = [
		[-1.3, 0.3],
		[-1.95, 0.72],
		[-2.3, 0.25],
		[-0.3, 0.3],
		[-3.6, 0.5],
	];
	return centres.flatMap(([cu, cv], ci) =>
		Array.from({length: 30}, () => {
			const a = r() * Math.PI * 2;
			const d = Math.pow(r(), 0.7) * 0.32;
			return {u: cu + Math.cos(a) * d, v: Math.max(FL + 0.03, cv + Math.sin(a) * d * 0.8), r: 0.01 + r() * 0.028, at: ci * 0.12 + (d / 0.32) * 0.5};
		}),
	);
})();

const Blisters: React.FC<{f: Face; list: {u: number; v: number; r: number; at: number}[]; k: number; mat: THREE.Material; popAt?: number}> = ({f, list, k, mat}) => {
	const geo = useMemo(() => {
		const g = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2);
		g.rotateX(Math.PI / 2); // dome points +z
		return g;
	}, []);
	if (k <= 0.01) return null;
	return (
		<>
			{list.map((b, i) => {
				const kk = clamp01((k - b.at) / 0.25);
				if (kk <= 0.01) return null;
				const p = FACE[f].place(b.u, b.v, 0);
				const s = b.r * (0.4 + 0.6 * kk);
				return (
					<mesh key={i} geometry={geo} material={mat} position={p} rotation={FACE[f].rot} scale={[s, s, s * 0.55]} castShadow>
						<Outlines thickness={0.003} color={INK} />
					</mesh>
				);
			})}
		</>
	);
};

const Dots: React.FC<{f: Face; list: {u: number; v: number; r: number; at: number}[]; k: number; mat: THREE.Material; lift?: number; order?: number}> = ({f, list, k, mat, lift = 0.001, order = 6}) => {
	const geo = useMemo(() => new THREE.CircleGeometry(1, 28), []);
	if (k <= 0.01) return null;
	return (
		<>
			{list.map((d, i) => {
				const kk = clamp01((k - d.at) / 0.3);
				if (kk <= 0.01) return null;
				return <mesh key={i} geometry={geo} material={mat} position={FACE[f].place(d.u, d.v, lift)} rotation={FACE[f].rot} scale={[d.r * kk, d.r * kk, 1]} renderOrder={order} />;
			})}
		</>
	);
};

const OPEN = {u0: SINK.z - 0.17, u1: SINK.z + 0.17, v0: 0.33, v1: 0.8};

const InnerFace: React.FC<{t: number; st: WallState; w: WMats}> = ({t, st, w}) => {
	const tide = useMemo(() => wavy(BAND_U[0], BAND_U[1], 0, 0.05, 7, 60), []);
	const top = (dy: number): [number, number][] => tide.map(([u, v]) => [u, Math.max(FL + 0.02, v + dy)]);
	const stainR = 0.33 * st.stain;
	const ring = useMemo(() => {
		const r = mulberry32(5);
		return Array.from({length: 40}, (_, i) => {
			const a = (i / 40) * Math.PI * 2;
			return [Math.cos(a), Math.sin(a) * 1.25, 0.85 + r() * 0.3] as [number, number, number];
		});
	}, []);
	const stainPts = ring.map(([c, s, j]): [number, number] => [SINK.z + c * stainR * j, JOINT[1] - 0.04 + s * stainR * j]);
	const s1Band = st.s === 's1' && t >= EV.rewind[1];
	w.damp.opacity = st.s === 'hook' ? 0.18 + 0.28 * ramp(t, 0.2, EV.blister[1]) : 0.46;
	const bandTop = TRAS + 0.04;
	return (
		<group>
			{/* rising damp: dark band with a brown tide line */}
			{st.damp > FL + 0.03 ? (
				<>
					<Shape f="in" pts={band(BAND_U[0], BAND_U[1], FL, top(st.damp))} mat={w.damp} order={2} />
					<Line points={linePts('in', top(st.damp))} color="#4A3620" lineWidth={5} renderOrder={6} />
					{st.noTras > 0.01 ? <Rect f="in" u0={BAND_U[0]} u1={BAND_U[1]} v0={FL} v1={TRAS} mat={w.red} lift={0.002} order={5} /> : null}
				</>
			) : null}
			<Blisters f="in" list={BLISTERS.map((b) => ({...b, v: Math.min(b.v, Math.max(st.damp, DAMP_TOP) - 0.05)}))} k={st.blister} mat={w.blister} />
			<Dots f="in" list={MOLD} k={st.mold} mat={w.mold} />
			{/* S1: base plaster off (bata shows), then the trasram band goes on, front to back */}
			{s1Band && st.kupas > 0.01 && st.tras < 0.99 ? <Rect f="in" u0={lerp(-0.01, BAND_U[0], st.kupas)} u1={-0.01} v0={FL} v1={bandTop} mat={w.brickFace} lift={0.001} order={2} /> : null}
			{s1Band && st.kupas > 0.01 && st.tras < 0.99
				? Array.from({length: 4}, (_, i) => FL + 0.075 * (i + 1)).map((v) => (
						<Rect key={v} f="in" u0={lerp(-0.01, BAND_U[0], st.kupas)} u1={-0.01} v0={v - 0.006} v1={v + 0.006} mat={w.brickLine} lift={0.002} order={3} />
					))
				: null}
			{s1Band && st.tras > 0.01 ? <Rect f="in" u0={lerp(-0.01, BAND_U[0], st.tras)} u1={-0.01} v0={FL} v1={bandTop} mat={w.kedapFace} lift={0.003} order={4} edge={st.ok1 > 0.05 ? GREEN : INK} /> : null}
			{/* M2: the round wet stain around the leaking joint */}
			{st.stain > 0.01 ? (
				<>
					<Shape f="in" pts={stainPts} mat={w.damp} order={2} />
					<Line points={linePts('in', [...stainPts, stainPts[0]])} color="#5A4630" lineWidth={2.5} renderOrder={6} />
				</>
			) : null}
			{/* M2: x-ray window over the pipe */}
			{st.xray > 0.01 ? <Rect f="in" u0={-0.25} u1={SINK.z - 0.3} v0={FL} v1={SINK.y + 0.5} mat={w.xray} lift={0.004} order={5} /> : null}
			{/* S2: the opening in the wall (bata + recess), closed again with fresh plaster */}
			{st.open > 0.01 ? (
				<>
					<Rect f="in" u0={lerp(SINK.z, OPEN.u0, st.open)} u1={lerp(SINK.z, OPEN.u1, st.open)} v0={lerp(JOINT[1], OPEN.v0, st.open)} v1={lerp(JOINT[1], OPEN.v1, st.open)} mat={w.recess} lift={0.002} order={3} edge={INK} />
				</>
			) : null}
			{st.s === 's2' && t >= EV.tutup2[0] ? <Rect f="in" u0={OPEN.u0} u1={OPEN.u1} v0={OPEN.v0} v1={OPEN.v1} mat={w.plasterFresh} lift={0.003} order={4} /> : null}
			{st.ok2 > 0.01 ? <Rect f="in" u0={OPEN.u0 - 0.05} u1={OPEN.u1 + 0.05} v0={OPEN.v0 - 0.05} v1={OPEN.v1 + 0.05} mat={w.green} lift={0.006} order={6} edge={GREEN} /> : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Lemari (hook): wardrobe against the wall, its lower doors damp and mouldy
// ---------------------------------------------------------------------------

const LEMARI_MOLD = (() => {
	const r = mulberry32(41);
	return Array.from({length: 40}, () => ({u: lerp(LEMARI.z0 + 0.05, LEMARI.z1 - 0.05, r()), v: FL + 0.08 + Math.pow(r(), 1.6) * 0.5, r: 0.007 + r() * 0.016, at: r() * 0.6}));
})();

const Lemari: React.FC<{st: WallState; w: WMats; m: WM}> = ({st, w, m}) => {
	const {x0, x1, z0, z1, h} = LEMARI;
	const zm = (z0 + z1) / 2;
	const damp = st.mold;
	return (
		<group>
			<Block min={[x0, FL, z0]} max={[x1, FL + h, z1]} mat={w.lemari} />
			<Block min={[x0 - 0.01, FL + h, z0 - 0.02]} max={[x1 + 0.02, FL + h + 0.05, z1 + 0.02]} mat={w.lemariDark} />
			<Block min={[x0, FL, z0]} max={[x1 + 0.005, FL + 0.08, z1]} mat={w.lemariDark} edges={false} />
			{/* door split + handles */}
			<Line points={[[x1 + 0.003, FL + 0.08, zm], [x1 + 0.003, FL + h, zm]]} color={INK} lineWidth={2} />
			{[zm - 0.06, zm + 0.06].map((z) => (
				<Block key={z} min={[x1, FL + 0.95, z - 0.008]} max={[x1 + 0.03, FL + 1.12, z + 0.008]} mat={m.steelDark} edges={false} />
			))}
			{/* damp + mould creeping up the doors */}
			{damp > 0.01 ? (
				<>
					<mesh position={[x1 + 0.004, FL + 0.08 + 0.25 * damp, zm]} rotation={[0, Math.PI / 2, 0]} scale={[z1 - z0 - 0.02, 0.5 * damp, 1]} material={w.wet} renderOrder={3}>
						<planeGeometry args={[1, 1]} />
					</mesh>
					{LEMARI_MOLD.map((d, i) => {
						const kk = clamp01((damp - d.at) / 0.4);
						return kk > 0.01 ? (
							<mesh key={i} position={[x1 + 0.006, d.v, d.u]} rotation={[0, Math.PI / 2, 0]} scale={[d.r * kk, d.r * kk, 1]} material={w.mold} renderOrder={6}>
								<circleGeometry args={[1, 10]} />
							</mesh>
						) : null;
					})}
				</>
			) : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Wastafel + keran + mirror; the pipe inside the wall (x-ray in M2, opened in S2); the water meter outside
// ---------------------------------------------------------------------------

const TAP: V3 = [XI + 0.06, SINK.y + 0.26, SINK.z];
/** Supply: meter → into the wall → along it → up to the tap. */
const PIPE_PATH: V3[] = [
	[METER[0] + 0.17, METER[1], METER[2]],
	[PIPE_X, METER[1], METER[2]],
	[PIPE_X, METER[1], SINK.z],
	[PIPE_X, TAP[1], SINK.z],
	[XI + 0.02, TAP[1], SINK.z],
];

const Wastafel: React.FC<{t: number; st: WallState; w: WMats; fx: FX}> = ({t, st, w, fx}) => {
	const {z, y, out, w: wd} = SINK;
	const lever = (1 - st.keran) * 0.9;
	const running = st.s === 's2' && t < EV.keran[1] - 0.1;
	return (
		<group>
			{/* basin */}
			<Block min={[XI, y - 0.17, z - wd / 2]} max={[XI + out, y, z + wd / 2]} mat={w.ceramic} />
			<Block min={[XI + 0.05, y - 0.005, z - wd / 2 + 0.05]} max={[XI + out - 0.05, y + 0.002, z + wd / 2 - 0.05]} mat={w.chrome} edges={false} />
			{/* siphon + drain to the floor */}
			<mesh position={[XI + out / 2, y - 0.3, z]} material={w.chrome}>
				<cylinderGeometry args={[0.022, 0.022, 0.26, 12]} />
				<Outlines thickness={0.003} color={INK} />
			</mesh>
			<mesh position={[XI + 0.12, (FL + y - 0.43) / 2, z]} material={w.chrome}>
				<cylinderGeometry args={[0.022, 0.022, y - 0.43 - FL, 12]} />
				<Outlines thickness={0.003} color={INK} />
			</mesh>
			<Block min={[XI + 0.1, y - 0.45, z - 0.02]} max={[XI + out / 2 + 0.02, y - 0.41, z + 0.02]} mat={w.chrome} edges={false} />
			{/* keran: spout + lever */}
			<Block min={[XI, TAP[1] - 0.025, z - 0.025]} max={[XI + 0.16, TAP[1] + 0.025, z + 0.025]} mat={w.chrome} />
			<Block min={[XI + 0.13, TAP[1] - 0.08, z - 0.018]} max={[XI + 0.17, TAP[1], z + 0.018]} mat={w.chrome} edges={false} />
			<group position={[XI + 0.05, TAP[1] + 0.03, z]} rotation={[lever, 0, 0]}>
				<Block min={[-0.012, 0, -0.012]} max={[0.012, 0.1, 0.012]} mat={w.handle} edges={false} />
			</group>
			{running ? <Flow pts={[[XI + 0.15, TAP[1] - 0.08, z], [XI + 0.15, y - 0.01, z]]} t={t} color="#7FBCE3" speed={1.5} width={6} dash={0.03} /> : null}
			{/* mirror */}
			<Block min={[XI, SINK.y + 0.48, z - 0.26]} max={[XI + 0.02, SINK.y + 1.05, z + 0.26]} mat={w.mirror} />
			{/* pipe in the wall: x-ray (M2) or real in the opening (S2) */}
			{st.xray > 0.01 ? (
				<>
					<Line points={PIPE_PATH.slice(1)} color="#CFE8F7" lineWidth={7} transparent opacity={st.xray} depthTest={false} renderOrder={14} />
					<Line points={PIPE_PATH.slice(1)} color="#3E87C4" lineWidth={3} transparent opacity={st.xray} depthTest={false} renderOrder={15} />
				</>
			) : null}
			{st.xray > 0.5 || st.open > 0.3 ? (
				<mesh position={st.open > 0.3 ? [XI + 0.03, JOINT[1], JOINT[2]] : JOINT} renderOrder={16}>
					<sphereGeometry args={[0.035, 14, 10]} />
					<meshBasicMaterial color={st.fixed2 > 0.5 ? GREEN : RED} depthTest={st.open > 0.3} />
				</mesh>
			) : null}
			{st.open > 0.3 ? (
				<mesh position={[XI + 0.03, (OPEN.v0 + OPEN.v1) / 2, SINK.z]} material={st.fixed2 > 0.5 ? w.pvc : w.pvcGrey}>
					<cylinderGeometry args={[0.018, 0.018, OPEN.v1 - OPEN.v0 - 0.02, 12]} />
					<Outlines thickness={0.003} color={INK} />
				</mesh>
			) : null}
			{st.leaking && (st.xray > 0.5 || st.open > 0.3) ? (
				<Flow pts={[[st.open > 0.3 ? XI + 0.04 : JOINT[0], JOINT[1] - 0.02, JOINT[2] + 0.02], [st.open > 0.3 ? XI + 0.04 : JOINT[0], 0.25, JOINT[2] + 0.04]]} t={t} color="#7FBCE3" speed={0.8} width={5} dash={0.025} onTop />
			) : null}
			{st.s === 'm2' && t >= EV.joint ? <Pulse at={[XI + 0.02, JOINT[1], JOINT[2]]} t={t} t0={EV.joint} color={RED} r={0.22} rotY={Math.PI / 2} /> : null}
		</group>
	);
};

const WaterMeter: React.FC<{t: number; st: WallState; w: WMats}> = ({t, st, w}) => {
	const [x, y, z] = METER;
	const spin = st.s === 's2' ? Math.max(0, t - EV.meter[0]) * (t < EV.ganti[1] ? 9 : 0) : 0;
	return (
		<group>
			{/* riser out of the ground, meter body, pipe into the wall */}
			<mesh position={[x - 0.2, y / 2, z]} material={w.pvcGrey}>
				<cylinderGeometry args={[0.02, 0.02, y, 10]} />
				<Outlines thickness={0.003} color={INK} />
			</mesh>
			<mesh position={[x - 0.2, y, z]} rotation={[0, 0, Math.PI / 2]} material={w.pvcGrey}>
				<cylinderGeometry args={[0.02, 0.02, 0.06, 10]} />
			</mesh>
			<mesh position={[x, y, z]} rotation={[0, 0, Math.PI / 2]} material={w.brass}>
				<cylinderGeometry args={[0.045, 0.045, 0.3, 16]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
			<mesh position={[x, y + 0.06, z]} material={w.meterBlue}>
				<cylinderGeometry args={[0.07, 0.07, 0.05, 24]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
			<mesh position={[x, y + 0.0875, z]} rotation={[-Math.PI / 2, 0, 0]}>
				<circleGeometry args={[0.058, 24]} />
				<meshBasicMaterial color="#F7F7F2" />
			</mesh>
			<group position={[x, y + 0.089, z]} rotation={[0, -spin, 0]}>
				<mesh position={[0.022, 0, 0]}>
					<boxGeometry args={[0.044, 0.004, 0.008]} />
					<meshBasicMaterial color={RED} />
				</mesh>
			</group>
			<mesh position={[(x + 0.15 + XO) / 2, y, z]} rotation={[0, 0, Math.PI / 2]} material={w.pvcGrey}>
				<cylinderGeometry args={[0.02, 0.02, XO - x - 0.15, 10]} />
				<Outlines thickness={0.003} color={INK} />
			</mesh>
			{st.s === 's2' && t >= EV.meter[0] + 0.6 && t < EV.bongkar[0] ? <Pulse at={[x, y + 0.1, z]} t={t} t0={EV.meter[0] + 0.6} color={RED} r={0.16} rotY={0} /> : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Tools: paint roller (axis along x for the back wall, along z for the side wall) and a cetok
// ---------------------------------------------------------------------------

export const Roller: React.FC<{at: V3; axis: 'x' | 'z'; w: WMats; out?: number}> = ({at, axis, w, out = 1}) => {
	const len = 0.23;
	const rot: [number, number, number] = axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0];
	const n: V3 = axis === 'x' ? [0, 0, out] : [out, 0, 0];
	const grip: V3 = [at[0] + n[0] * 0.32, at[1] - 0.55, at[2] + n[2] * 0.32];
	const side: V3 = axis === 'x' ? [at[0] + len / 2 + 0.02, at[1], at[2]] : [at[0], at[1], at[2] + len / 2 + 0.02];
	return (
		<group>
			<mesh position={at} rotation={rot} material={w.roller} castShadow>
				<cylinderGeometry args={[0.035, 0.035, len, 16]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>
			<Line points={[side, [side[0] + n[0] * 0.08, side[1] - 0.12, side[2] + n[2] * 0.08], grip]} color="#3D4248" lineWidth={4} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Back wall panel (M3/S3): wet acian, paint rolled over it, trapped water, blisters; drying, cat dasar
// ---------------------------------------------------------------------------

const PANEL_BLISTERS = (() => {
	const r = mulberry32(53);
	return Array.from({length: 30}, (_, i) => ({u: lerp(PANEL.x0 + 0.2, PANEL.x1 - 0.15, r()), v: lerp(1.0, 2.6, r()), r: 0.05 + r() * 0.07, at: (i / 30) * 0.75}));
})();
const PANEL_WATER = (() => {
	const r = mulberry32(61);
	return Array.from({length: 46}, () => ({u: lerp(PANEL.x0 + 0.1, PANEL.x1 - 0.08, r()), v: lerp(PANEL.y0 + 0.1, PANEL.y1 - 0.1, r()), r: 0.012 + r() * 0.014, at: r() * 0.6}));
})();
const PANEL_PATCH = (() => {
	const r = mulberry32(67);
	return Array.from({length: 14}, () => ({u: lerp(PANEL.x0 + 0.2, PANEL.x1 - 0.2, r()), v: lerp(PANEL.y0 + 0.2, PANEL.y1 - 0.2, r()), r: 0.12 + r() * 0.2, at: 0}));
})();
/** Roller sweep across the panel: x of the painted edge, and the roller's y (up-down strokes). */
const sweep = (k: number, strokes = 5) => {
	const x = lerp(PANEL.x1, PANEL.x0, k); // right to left, so the wet acian stays in view while it is painted over
	const y = lerp(1.0, 2.6, 0.5 - 0.5 * Math.cos(k * strokes * Math.PI * 2));
	return {x, y};
};

const BackPanel: React.FC<{t: number; st: WallState; w: WMats}> = ({t, st, w}) => {
	const s = st.s;
	if (s !== 'm3' && s !== 's3') return null;
	const {x0, x1, y0, y1} = PANEL;
	const acianCol = s === 's3' ? mix('#8C8F88', '#DCD8CC', st.dryAcian) : '#8C8F88';
	w.acian.color.set(acianCol);
	w.acianPatch.opacity = s === 's3' ? 1 - st.dryAcian : 1;
	const paintK = s === 'm3' ? st.roll3 : st.primer;
	const edge = sweep(paintK);
	const paintMat = s === 'm3' ? w.paintAccent : w.primer;
	const rolling = (s === 'm3' && t >= EV.roll3[0] && t < EV.roll3[1] + 0.3) || (s === 's3' && t >= EV.primer[0] && t < EV.primer[1] + 0.3);
	return (
		<group>
			<Rect f="back" u0={x0} u1={x1} v0={y0} v1={y1} mat={w.acian} order={1} />
			{w.acianPatch.opacity > 0.02 ? <Dots f="back" list={PANEL_PATCH} k={1} mat={w.acianPatch} lift={0.001} order={2} /> : null}
			{s === 'm3' ? <Dots f="back" list={PANEL_WATER} k={ramp(t, SEC.m3[0], SEC.m3[0] + 0.6)} mat={w.water} lift={0.002} order={2} /> : null}
			{paintK > 0.01 ? <Rect f="back" u0={edge.x} u1={x1} v0={y0} v1={y1} mat={paintMat} lift={0.003} order={3} /> : null}
			{/* trapped: the water dots show through the fresh paint, pulsing */}
			{st.trap > 0.01 ? <Dots f="back" list={PANEL_WATER.map((d) => ({...d, r: d.r * (1 + 0.25 * Math.sin(t * 9 + d.u * 13))}))} k={st.trap} mat={w.water} lift={0.006} /> : null}
			<Blisters f="back" list={PANEL_BLISTERS} k={st.bubble3} mat={w.blisterAccent} />
			{st.bubble3 > 0.3 ? <Rect f="back" u0={x0} u1={x1} v0={y0} v1={y1} mat={w.redFaint} lift={0.008} order={5} edge={RED} /> : null}
			{st.ok3 > 0.01 ? <Rect f="back" u0={x0 - 0.03} u1={x1 + 0.03} v0={y0 - 0.03} v1={y1 + 0.03} mat={w.green} lift={0.008} order={5} edge={GREEN} /> : null}
			{rolling ? <Roller at={[edge.x, edge.y, PANEL.z + 0.09]} axis="x" w={w} /> : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Outer face of the left wall (M4…S5): cracks, water, filler, repaint; soaking; waterproof coats
// ---------------------------------------------------------------------------

const OUT_CRACKS: [number, number][][] = [
	zig([XO, 2.5, -0.95], [XO, CRACK_Y, 0], 9, 0.07, 71, 1).map(([, y, z]) => [z, y]),
	zig([XO, 2.05, -0.55], [XO, 2.42, -0.15], 4, 0.05, 72, 1).map(([, y, z]) => [z, y]),
	zig([XO, 1.1, -0.92], [XO, 1.65, -0.35], 6, 0.05, 73, 1).map(([, y, z]) => [z, y]),
];
const WET_BLOBS = (() => {
	const r = mulberry32(83);
	return Array.from({length: 30}, () => ({u: lerp(Z0 + 0.3, -0.1, r()), v: lerp(0.4, WT - 0.3, r()), r: 0.18 + r() * 0.3, at: r() * 0.7}));
})();
const RUNS = [-0.35, -0.8, -1.3, -1.75, -2.3, -2.8, -3.4];

const OuterFace: React.FC<{t: number; st: WallState; w: WMats}> = ({t, st, w}) => {
	const crackCol = st.fill > 0.5 ? '#F4F1E6' : st.s === 'm4' ? RED : INK;
	const coatEdge = (k: number) => lerp(0.0, Z0, k);
	const coating = st.s === 's5' && ((t >= EV.coat1[0] && t < EV.coat1[1] + 0.2) || (t >= EV.coat2[0] && t < EV.coat2[1] + 0.2));
	const ck = t < EV.coat2[0] ? st.coat1 : st.coat2;
	const rollerZ = lerp(-0.1, -3.2, ck);
	const rollerY = lerp(0.6, 2.6, 0.5 - 0.5 * Math.cos(ck * 9 * Math.PI * 2));
	return (
		<group>
			{/* M4/S4: cracks (red), widened, filled, repainted */}
			{st.crack > 0.01 && st.repaint < 0.99
				? OUT_CRACKS.map((c, i) => (
						<CutLine key={i} points={cut(linePts('out', c), clamp01(st.crack * 1.4 - i * 0.2))} color={crackCol} lineWidth={(i === 0 ? 5 : 3.5) + 4 * st.widen + (st.fill > 0.5 ? 2 : 0)} renderOrder={7} />
					))
				: null}
			{st.fill > 0.5 && st.repaint < 0.99
				? OUT_CRACKS.map((c, i) => <Line key={i} points={linePts('out', c, 0.002)} color={INK} lineWidth={(i === 0 ? 5 : 3.5) + 8} renderOrder={6} />)
				: null}
			{st.repaint > 0.01 ? <Rect f="out" u0={-1.05} u1={-0.01} v0={1.0} v1={lerp(1.0, 2.62, st.repaint)} mat={w.wallFresh} lift={0.004} order={5} /> : null}
			{st.ok4 > 0.01 ? <Rect f="out" u0={-1.08} u1={0.0} v0={0.97} v1={2.64} mat={w.green} lift={0.006} order={6} edge={GREEN} /> : null}
			{/* rain running down into the main crack */}
			{st.leak4 > 0.01
				? [-0.3, -0.55, -0.8].map((z, i) => (
						<Flow key={z} pts={linePts('out', [[z, WT - 0.2], [z, 2.2 - i * 0.12]], 0.008)} t={t + i * 0.2} color={WATER} speed={0.8} width={4} dash={0.04} onTop opacity={st.leak4} />
					))
				: null}
			{st.s === 'm4' && t >= EV.leak4[0] ? <Pulse at={[XO - 0.02, CRACK_Y + 0.08, -0.12]} t={t} t0={EV.leak4[0]} color={RED} r={0.2} rotY={-Math.PI / 2} /> : null}
			{/* M5: the plain paint soaks up the rain, patch by patch */}
			{st.soak > 0.01 ? <Dots f="out" list={WET_BLOBS} k={st.soak} mat={w.wet} lift={0.002} /> : null}
			{st.soak > 0.01 ? <Rect f="out" u0={Z0 + 0.05} u1={-0.01} v0={0.18} v1={WT - 0.16} mat={w.wet} lift={0.001} order={2} /> : null}
			{/* S5: two waterproof coats, front to back, then the rain runs off */}
			{st.coat1 > 0.01 ? <Rect f="out" u0={coatEdge(st.coat1)} u1={-0.005} v0={0.17} v1={WT - 0.16} mat={w.coat1} lift={0.004} order={3} /> : null}
			{st.coat2 > 0.01 ? <Rect f="out" u0={coatEdge(st.coat2)} u1={-0.005} v0={0.17} v1={WT - 0.16} mat={w.coat2} lift={0.005} order={4} /> : null}
			{coating ? <Roller at={[XO - 0.05, rollerY, rollerZ]} axis="z" w={w} out={-1} /> : null}
			{st.runoff > 0.01
				? RUNS.map((z, i) => (
						<Flow key={z} pts={linePts('out', [[z, WT - 0.2], [z, 0.2]], 0.009)} t={t + i * 0.17} color="#5AA9DC" speed={1.3} width={3.5} dash={0.06} onTop opacity={st.runoff * 0.9} />
					))
				: null}
			{st.ok5 > 0.01 ? <Rect f="out" u0={Z0 + 0.1} u1={-0.01} v0={0.17} v1={WT - 0.16} mat={w.green} lift={0.007} order={6} edge={GREEN} /> : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// The whole wall layer
// ---------------------------------------------------------------------------

export const Tembok: React.FC<{t: number; m: WM; fx: FX}> = ({t, m, fx}) => {
	const w = useWallMats();
	const st = wallAt(t);
	return (
		<group>
			<Structure m={m} />
			<WallSection t={t} st={st} w={w} m={m} />
			<InnerFace t={t} st={st} w={w} />
			<Lemari st={st} w={w} m={m} />
			<Wastafel t={t} st={st} w={w} fx={fx} />
			<WaterMeter t={t} st={st} w={w} />
			<BackPanel t={t} st={st} w={w} />
			<OuterFace t={t} st={st} w={w} />
			{st.tape1 > 0.01 ? <Tape at={[XI + 0.06, FL, 0.03]} len={0.3} k={st.tape1} fx={fx} /> : null}
		</group>
	);
};
