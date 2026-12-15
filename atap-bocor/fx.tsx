/**
 * Copied from rumah-baru-retak/fx.tsx (itself from banjir-rumah); rain now stops under the house roof and the teras belakang.
 * Effects for "banjir rumah": rain that can freeze mid-air, translucent water volumes, flowing
 * dashed water lines, red/green pulse rings, sparks, droplet fountains, a yellow meteran and a
 * flickering pendant lamp. All driven by the story clock `t` (no useFrame, no Math.random).
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Edges, Line, Outlines} from '@react-three/drei';
import {INK} from './kit/lib/ToonMaterial';
import {getToonGradient} from './kit/lib/ToonMaterial';
import {type V3} from './kit/lib/geometry';
import {mulberry32} from './kit/lib/textures';
import {type WM} from './kit/mats';
import {EAVE, TB, ZB, tileTop} from './spots';

const frac = (x: number) => x - Math.floor(x);
const UNIT = new THREE.BoxGeometry(1, 1, 1);

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

const toonT = (color: string, opacity: number) =>
	new THREE.MeshToonMaterial({color, gradientMap: getToonGradient(3), transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide});

export const useFx = () =>
	useMemo(
		() => ({
			water: toonT('#5AA9DC', 0.55),
			waterRed: toonT('#E5383B', 0.42),
			waterGreen: toonT('#2BB673', 0.4),
			drop: new THREE.MeshBasicMaterial({color: '#7FBCE3'}),
			rain: new THREE.MeshBasicMaterial({color: '#B5D3E6', transparent: true, opacity: 0.75, depthWrite: false}),
			tape: tapeTexture(),
			wet: new THREE.MeshBasicMaterial({color: '#3B2A1C', transparent: true, opacity: 0.38, depthWrite: false}),
			voidMat: new THREE.MeshBasicMaterial({color: '#2A1E14'}),
		}),
		[],
	);
export type FX = ReturnType<typeof useFx>;

// ---------------------------------------------------------------------------
// Rain (freezes on "Bukan hujannya", resumes on "nggak siap")
// ---------------------------------------------------------------------------

/** Rain clock (no freeze in this video). */
export const rainClock = (t: number) => t;

type Drop = {x: number; z: number; y0: number; v: number; gate: number};
const makeDrops = (n: number, seed: number, box: {x: [number, number]; z: [number, number]}) => {
	const r = mulberry32(seed);
	return Array.from({length: n}, (): Drop => ({x: box.x[0] + r() * (box.x[1] - box.x[0]), z: box.z[0] + r() * (box.z[1] - box.z[0]), y0: r(), v: 9 + r() * 3, gate: r()}));
};
const FAR = makeDrops(2600, 11, {x: [-10, 17], z: [-20, 0.5]});
const NEAR = makeDrops(900, 23, {x: [-3.5, 3.5], z: [-4.5, 1.2]});
/** No rain under the house roof (+ talang) or under the teras belakang. */
const underRoof = (x: number, z: number, y: number) =>
	(Math.abs(x) < EAVE + 0.3 && z > ZB - 0.1 && y < tileTop(Math.min(Math.abs(x), EAVE)) + 0.05) ||
	(x > TB.xw && x < TB.xw + TB.depth + TB.over + 0.1 && z > TB.zb - 0.1 && y < TB.top + 0.1);

/** Instanced rain streaks: a wide layer over the kampung + a dense layer around the camera target. */
export const Rain: React.FC<{t: number; k: number; fx: FX; near: V3}> = ({t, k, fx, near}) => {
	const far = useRef<THREE.InstancedMesh>(null);
	const nr = useRef<THREE.InstancedMesh>(null);
	const geo = useMemo(() => {
		const g = new THREE.BoxGeometry(0.014, 0.34, 0.014);
		g.rotateZ(0.12);
		return g;
	}, []);
	const c = rainClock(t);
	useLayoutEffect(() => {
		const m = new THREE.Matrix4();
		const zero = new THREE.Matrix4().makeScale(0, 0, 0);
		const fill = (mesh: THREE.InstancedMesh | null, drops: Drop[], H: number, base: number, off: V3) => {
			if (!mesh) return;
			drops.forEach((d, i) => {
				const x = d.x + off[0];
				const z = d.z + off[2];
				const y = base + H - frac(d.y0 + (c * d.v) / H) * H;
				if (d.gate > k || z > 0.6 || underRoof(x, z, y)) mesh.setMatrixAt(i, zero);
				else mesh.setMatrixAt(i, m.makeTranslation(x + (y - base) * 0.12, y, z));
			});
			mesh.instanceMatrix.needsUpdate = true;
		};
		fill(far.current, FAR, 14, 0, [0, 0, 0]);
		fill(nr.current, NEAR, 5, Math.max(0, near[1] - 1.5), [near[0], 0, near[2]]);
	});
	if (k <= 0.01) return null;
	return (
		<>
			<instancedMesh ref={far} args={[geo, fx.rain, FAR.length]} frustumCulled={false} renderOrder={6} />
			<instancedMesh ref={nr} args={[geo, fx.rain, NEAR.length]} frustumCulled={false} renderOrder={6} />
		</>
	);
};

// ---------------------------------------------------------------------------
// Water volumes + flow lines
// ---------------------------------------------------------------------------

/** Translucent water box between bounds; a darker line marks its surface on the cut face. */
export const WaterBox: React.FC<{min: V3; max: V3; mat: THREE.Material; line?: string}> = ({min, max, mat, line = '#2C7FB8'}) => {
	const h = max[1] - min[1];
	if (h < 0.003 || max[0] - min[0] < 0.003) return null;
	const c: V3 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
	return (
		<group>
			<mesh geometry={UNIT} material={mat} position={c} scale={[max[0] - min[0], h, max[2] - min[2]]} renderOrder={5} />
			{max[2] > -0.01 ? <Line points={[[min[0], max[1], max[2] + 0.004], [max[0], max[1], max[2] + 0.004]]} color={line} lineWidth={3} /> : null}
		</group>
	);
};

/** Dashed line whose dashes march along the points (water / power flowing). */
export const Flow: React.FC<{pts: V3[]; t: number; color?: string; speed?: number; width?: number; opacity?: number; dash?: number; onTop?: boolean}> = ({
	pts,
	t,
	color = '#2C7FB8',
	speed = 1.2,
	width = 5,
	opacity = 1,
	dash = 0.16,
	onTop = false,
}) =>
	opacity <= 0.01 ? null : (
		<Line
			points={pts}
			color={color}
			lineWidth={width}
			dashed
			dashSize={dash}
			gapSize={dash * 0.7}
			dashOffset={-t * speed}
			transparent
			opacity={opacity}
			depthTest={!onTop}
			renderOrder={onTop ? 11 : 7}
		/>
	);

/** Polyline cut to the first `k` (0..1) of its length. */
export const partial = (pts: V3[], k: number): V3[] => {
	if (k >= 1) return pts;
	const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]));
	const total = seg.reduce((a, b) => a + b, 0);
	let left = Math.max(0.0001, k) * total;
	const out: V3[] = [pts[0]];
	for (let i = 0; i < seg.length; i++) {
		if (left >= seg[i]) {
			out.push(pts[i + 1]);
			left -= seg[i];
			continue;
		}
		const f = left / seg[i];
		const a = pts[i];
		const b = pts[i + 1];
		out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
		break;
	}
	return out;
};

// ---------------------------------------------------------------------------
// Markers
// ---------------------------------------------------------------------------

/** Expanding rings + a dot facing the camera side (+z): where water gets in (red) or a fix (green). */
export const Pulse: React.FC<{at: V3; t: number; t0: number; t1?: number; color?: string; r?: number; rotY?: number}> = ({at, t, t0, t1 = Infinity, color = '#E5383B', r = 0.35, rotY = 0}) => {
	const mats = useMemo(() => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({color, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide})), [color]);
	const geo = useMemo(() => new THREE.RingGeometry(0.82, 1, 48), []);
	const dot = useMemo(() => new THREE.CircleGeometry(0.16, 32), []);
	if (t < t0 || t > t1) return null;
	const fade = Math.min(1, (t - t0) / 0.15) * Math.min(1, (t1 - t) / 0.2);
	return (
		<group position={at} rotation={[0, rotY, 0]}>
			{[0, 1].map((i) => {
				const ph = frac((t - t0) / 0.9 + i * 0.5);
				mats[i].opacity = fade * (1 - ph) * 0.95;
				const s = r * (0.3 + ph);
				return <mesh key={i} geometry={geo} material={mats[i]} scale={[s, s, s]} renderOrder={12} />;
			})}
			{(() => {
				mats[2].opacity = fade;
				return <mesh geometry={dot} material={mats[2]} scale={[r, r, r]} renderOrder={12} />;
			})()}
		</group>
	);
};

/** Electric sparks: short bright strokes bursting from a point every 0.22 s. */
export const Sparks: React.FC<{at: V3; t: number; t0: number; t1: number}> = ({at, t, t0, t1}) => {
	if (t < t0 || t > t1) return null;
	const burst = Math.floor((t - t0) / 0.22);
	const ph = frac((t - t0) / 0.22);
	const r = mulberry32(1000 + burst);
	const lines = Array.from({length: 11}, () => {
		const a = r() * Math.PI * 2;
		const b = (r() - 0.3) * 1.4;
		const d: V3 = [Math.cos(a) * Math.cos(b) * 0.4 - 0.25, Math.sin(b) * 0.5 + 0.1, Math.sin(a) * Math.cos(b) * 0.5 + 0.2];
		const L = 0.08 + r() * 0.18;
		const s0 = ph * L * 1.4;
		return {p0: [at[0] + d[0] * s0, at[1] + d[1] * s0, at[2] + d[2] * s0] as V3, p1: [at[0] + d[0] * (s0 + L * 0.5), at[1] + d[1] * (s0 + L * 0.5), at[2] + d[2] * (s0 + L * 0.5)] as V3, c: r() > 0.5 ? '#FFE066' : '#FF9F1C'};
	});
	return (
		<>
			{lines.map((l, i) => (
				<Line key={i} points={[l.p0, l.p1]} color={l.c} lineWidth={5} transparent opacity={1 - ph} depthTest={false} renderOrder={13} />
			))}
			<mesh position={at} renderOrder={13}>
				<sphereGeometry args={[0.05 + 0.05 * (1 - ph), 12, 10]} />
				<meshBasicMaterial color="#FFF6C8" transparent opacity={1 - ph} depthTest={false} />
			</mesh>
		</>
	);
};

/** Droplet fountain (floor drain spurting, water splashing over a step). */
export const Fountain: React.FC<{at: V3; t: number; t0: number; t1: number; fx: FX; h?: number; spread?: number; n?: number; dir?: V3}> = ({
	at,
	t,
	t0,
	t1,
	fx,
	h = 0.5,
	spread = 0.25,
	n = 22,
	dir = [0, 1, 0],
}) => {
	const seeds = useMemo(() => {
		const r = mulberry32(77 + n);
		return Array.from({length: n}, () => ({a: r() * Math.PI * 2, s: 0.4 + r() * 0.6, ph: r(), v: 0.7 + r() * 0.5}));
	}, [n]);
	if (t < t0 || t > t1) return null;
	const life = 0.55;
	const g = (2 * h) / (life / 2) ** 2;
	const v0 = g * (life / 2);
	return (
		<>
			{seeds.map((s, i) => {
				const local = (t - t0) / life + s.ph;
				if (t - t0 < s.ph * life) return null;
				const ph = frac(local) * life;
				const up = v0 * s.v * ph - 0.5 * g * ph * ph;
				const out = spread * s.s * (ph / life);
				const p: V3 = [at[0] + dir[0] * up + Math.cos(s.a) * out, at[1] + dir[1] * up, at[2] + dir[2] * up + Math.sin(s.a) * out];
				if (p[1] < at[1] - 0.05) return null;
				return (
					<mesh key={i} position={p} material={fx.drop} renderOrder={6}>
						<sphereGeometry args={[0.022, 8, 6]} />
					</mesh>
				);
			})}
		</>
	);
};

// ---------------------------------------------------------------------------
// Meteran (yellow tape) + wet patches on the section face
// ---------------------------------------------------------------------------

const TAPE_LEN = 1.6;
function tapeTexture() {
	const c = document.createElement('canvas');
	c.width = 64;
	c.height = 2048;
	const g = c.getContext('2d')!;
	g.fillStyle = '#F4C430';
	g.fillRect(0, 0, 64, 2048);
	const pxPerCm = 2048 / (TAPE_LEN * 100);
	g.fillStyle = '#1E1E1E';
	for (let cm = 0; cm <= TAPE_LEN * 100; cm++) {
		const y = cm * pxPerCm;
		const w = cm % 10 === 0 ? 34 : cm % 5 === 0 ? 22 : 12;
		g.fillRect(0, y - 1, w, 2);
		if (cm % 10 === 0 && cm > 0) {
			g.save();
			g.translate(58, y - 3);
			g.rotate(-Math.PI / 2);
			g.font = 'bold 20px "DejaVu Sans", sans-serif';
			g.fillStyle = cm % 50 === 0 ? '#C0262D' : '#1E1E1E';
			g.fillText(String(cm), 0, 0);
			g.restore();
		}
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
}

/** Yellow meteran unrolling from `at` (its 0 end) up (dir 1) or down (dir -1) to `len`·k metres. */
export const Tape: React.FC<{at: V3; len: number; k: number; fx: FX; dir?: 1 | -1; rotY?: number}> = ({at, len, k, fx, dir = 1, rotY = 0}) => {
	const mat = useMemo(() => {
		const tex = fx.tape.clone();
		tex.needsUpdate = true;
		return new THREE.MeshBasicMaterial({map: tex, side: THREE.DoubleSide});
	}, [fx]);
	const L = Math.max(0.001, len * k);
	const map = mat.map!;
	if (dir === 1) {
		map.repeat.set(1, -L / TAPE_LEN);
		map.offset.set(0, 1);
	} else {
		map.repeat.set(1, L / TAPE_LEN);
		map.offset.set(0, 1 - L / TAPE_LEN);
	}
	if (k <= 0.01) return null;
	return (
		<group position={at} rotation={[0, rotY, 0]}>
			<mesh position={[0, (dir * L) / 2, 0]} scale={[1, L, 1]} material={mat} renderOrder={9}>
				<planeGeometry args={[0.06, 1]} />
				<Edges threshold={15} color={INK} lineWidth={1.2} />
			</mesh>
			<mesh position={[0, 0, 0.02]} renderOrder={9}>
				<boxGeometry args={[0.1, 0.07, 0.05]} />
				<meshBasicMaterial color="#2B2C2E" />
			</mesh>
		</group>
	);
};

/** Dark damp blob on the soil face (wet soil spreading). */
export const Wet: React.FC<{x: number; y: number; rx: number; ry: number; k: number; fx: FX; z?: number}> = ({x, y, rx, ry, k, fx, z = 0.0025}) =>
	k <= 0.01 ? null : (
		<mesh position={[x, y, z]} scale={[rx * k, ry * k, 1]} material={fx.wet} renderOrder={3}>
			<circleGeometry args={[1, 40]} />
		</mesh>
	);

// ---------------------------------------------------------------------------
// Pendant lamp that can flicker (fixed, the house doesn't tilt in this video)
// ---------------------------------------------------------------------------

export const PendantLamp: React.FC<{m: WM; at: V3; on: number; swing?: number}> = ({m, at, on, swing = 0}) => {
	const len = 0.72;
	const b: V3 = [at[0] + Math.sin(swing) * len, at[1] - Math.cos(swing) * len, at[2]];
	const glow = useMemo(() => new THREE.MeshBasicMaterial({color: '#FFF3C4'}), []);
	glow.color.set('#5A5246').lerp(new THREE.Color('#FFF3C4'), on);
	return (
		<group>
			<Line points={[at, b]} color="#2A2A2A" lineWidth={2} />
			<group position={b} rotation={[0, 0, swing]}>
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
