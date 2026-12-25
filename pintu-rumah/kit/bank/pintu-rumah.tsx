// from animation-bank: pintu-rumah v1 — do not edit here; update it in the bank (update_asset)
/**
 * pintu-rumah v1 — a house front door, close to realistic, built for the "pintu buka ke dalam vs ke luar" story.
 *
 * Local space: the doorway stands in the wall plane, width along x (hinge side at x = −lebar/2), height along y
 * from the finished floor (y = 0), wall thickness along z: z = 0 is the OUTSIDE wall face, z = −tebal the inside
 * face, +z = outside. Same door size and kusen section as main-house (1.0 × 2.1 m, kusen 5.5 × 11.3 cm), so it
 * can replace the main-house door in place.
 *
 * - kusen kayu (jambs + head) with a sponning stop strip on the side the leaf closes against, marble sill;
 * - raised-panel leaf (4 panels each face) in varnished timber;
 * - three butt hinges (engsel kupu-kupu) with five knuckles, steel leaves mortised into the door edge and the
 *   jamb, screws, and a loose pin with a button head that can be driven out (`pen`);
 * - mortise lock: lock case inside the leaf, faceplate, latch, a square deadbolt (`kunci`) into a strike plate,
 *   lever handles and key escutcheons on both faces;
 * - `arah` 'luar' = opens outwards, leaf in the outside rebate, hinge knuckles OUTSIDE; 'dalam' = opens
 *   inwards, knuckles inside, from outside only a flat leaf;
 * - `engsel` 'anti-maling' adds two steel hinge bolts (pasak pengaman) on the hinge edge that sit in strike
 *   holes in the jamb when the door is shut, so the leaf cannot be lifted out even with the pins gone;
 * - `angkat` lifts the leaf out on the hinge side (it pivots on the still-locked deadbolt), `xray` makes the
 *   timber see-through to show the mortised hardware, `sorot` glows one part (red/green/yellow language),
 *   `busur` draws the swing arc on the floor, `dinding` adds a plastered wall chunk + floor for stand-alone use.
 * PBR materials with procedural maps, the same filmic response and sky/room reflections as main-house v4.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Line} from '@react-three/drei';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {type V3, worldUV} from '../lib/geometry';
import {mulberry32} from '../lib/textures';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);

// ---------------------------------------------------------------------------
// Procedural texture families (albedo + bump + roughness from one seeded layout)
// ---------------------------------------------------------------------------

type Ctx = CanvasRenderingContext2D;
type Fam = {map: THREE.CanvasTexture; bump: THREE.CanvasTexture; rough: THREE.CanvasTexture};
const FAMS = new Map<string, Fam>();

const toTex = (c: HTMLCanvasElement, color: boolean, metres: number) => {
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.anisotropy = 8;
	t.repeat.set(1 / metres, 1 / metres);
	t.needsUpdate = true;
	return t;
};

const family = (key: string, seed: number, S: number, metres: number, draw: (a: Ctx, b: Ctx, r: Ctx, rnd: () => number, S: number) => void): Fam => {
	const hit = FAMS.get(key);
	if (hit) return hit;
	const cv = [0, 1, 2].map(() => {
		const c = document.createElement('canvas');
		c.width = c.height = S;
		return c;
	});
	const [a, b, r] = cv.map((c) => c.getContext('2d')!);
	b.fillStyle = '#808080';
	b.fillRect(0, 0, S, S);
	r.fillStyle = '#FFFFFF';
	r.fillRect(0, 0, S, S);
	draw(a, b, r, mulberry32(seed), S);
	const out = {map: toTex(cv[0], true, metres), bump: toTex(cv[1], false, metres), rough: toTex(cv[2], false, metres)};
	FAMS.set(key, out);
	return out;
};

/** Same images at another real-world size (optionally turned 90°: grain along v). */
const rescale = (f: Fam, metres: number, turn = false): Fam => {
	const c = (t: THREE.CanvasTexture) => {
		const n = t.clone();
		n.repeat.set(1 / metres, 1 / metres);
		if (turn) {
			n.center.set(0.5, 0.5);
			n.rotation = Math.PI / 2;
		}
		n.needsUpdate = true;
		return n;
	};
	return {map: c(f.map), bump: c(f.bump), rough: c(f.rough)};
};

const gray = (v: number) => {
	const k = Math.round(Math.min(255, Math.max(0, v)));
	return `rgb(${k},${k},${k})`;
};

const specks = (c: Ctx, rnd: () => number, S: number, n: number, sMin: number, sMax: number, col: () => string, alpha: number) => {
	c.globalAlpha = alpha;
	for (let i = 0; i < n; i++) {
		const s = sMin + rnd() * (sMax - sMin);
		c.fillStyle = col();
		c.fillRect(rnd() * S, rnd() * S, s, s);
	}
	c.globalAlpha = 1;
};

/** Soft blobs drawn with wrapped copies so the tile stays seamless. */
const blobs = (c: Ctx, rnd: () => number, S: number, n: number, rMin: number, rMax: number, col: () => string, alpha: number, blur: number) => {
	c.save();
	c.filter = `blur(${blur}px)`;
	c.globalAlpha = alpha;
	for (let i = 0; i < n; i++) {
		const r = rMin + rnd() * (rMax - rMin);
		const x = rnd() * S;
		const y = rnd() * S;
		const e = 0.55 + rnd() * 0.45;
		const rot = rnd() * Math.PI;
		c.fillStyle = col();
		for (const dx of [-S, 0, S])
			for (const dy of [-S, 0, S]) {
				if (x + dx + r * 2 < 0 || y + dy + r * 2 < 0 || x + dx - r * 2 > S || y + dy - r * 2 > S) continue;
				c.beginPath();
				c.ellipse(x + dx, y + dy, r, r * e, rot, 0, Math.PI * 2);
				c.fill();
			}
	}
	c.restore();
};

const pick = <X,>(rnd: () => number, xs: X[]) => xs[Math.floor(rnd() * xs.length)];

const TX = {
	/** Sand-finish plaster under paint, 1 m. */
	plaster: () =>
		family('plaster', 11, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#F3F3F3';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 80, 25, 95, () => pick(rnd, ['#E7E7E7', '#FFFFFF', '#ECECEC', '#E2E2E2']), 0.45, 22);
			specks(a, rnd, S, 7000, 1, 2, () => gray(205 + rnd() * 50), 0.3);
			blobs(b, rnd, S, 40, 30, 80, () => gray(110 + rnd() * 40), 0.45, 14);
			specks(b, rnd, S, 32000, 1, 2.2, () => gray(50 + rnd() * 160), 0.55);
			r.fillStyle = gray(240);
			r.fillRect(0, 0, S, S);
		}),
	/** Bata merah courses in 1:5 mortar as seen in a cut wall, 1 m (course 6.25 cm, brick pitch 25 cm). */
	/** Cut concrete: cement paste with crushed aggregate, 1 m. */
	concrete: () =>
		family('concrete', 31, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#A9A59D';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 50, 20, 70, () => pick(rnd, ['#9E9A92', '#B4B0A7', '#A29C90']), 0.5, 16);
			b.fillStyle = gray(115);
			b.fillRect(0, 0, S, S);
			for (let i = 0; i < 1100; i++) {
				const cx = rnd() * S;
				const cy = rnd() * S;
				const rr = 1.5 + Math.pow(rnd(), 2) * 9;
				const n = 5 + Math.floor(rnd() * 3);
				const col = pick(rnd, ['#8C877E', '#C4BFB5', '#7B746A', '#B7AB97', '#6D6862', '#D0CBC0', '#968B7B']);
				const pts: [number, number][] = [];
				for (let k = 0; k < n; k++) {
					const ang = (k / n) * Math.PI * 2 + rnd() * 0.6;
					const rad = rr * (0.6 + rnd() * 0.5);
					pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
				}
				for (const [c, fill] of [
					[a, col],
					[b, gray(170 + rnd() * 50)],
				] as [Ctx, string][]) {
					c.fillStyle = fill;
					c.beginPath();
					pts.forEach(([px, py], k) => (k ? c.lineTo(px, py) : c.moveTo(px, py)));
					c.closePath();
					c.fill();
				}
			}
			specks(a, rnd, S, 9000, 1, 1.6, () => gray(120 + rnd() * 100), 0.35);
			specks(b, rnd, S, 9000, 1, 1.6, () => gray(40 + rnd() * 120), 0.4);
		}),
	/** 40 × 40 cm glossy keramik with faint marbling and grout, texture = 0.8 m. */
	/** Timber grain running along u, 1 m. Neutral grey: the material colour gives the species. */
	wood: () =>
		family('wood', 51, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#D2D2D2';
			a.fillRect(0, 0, S, S);
			b.fillStyle = gray(140);
			b.fillRect(0, 0, S, S);
			for (let i = 0; i < 150; i++) {
				const y0 = rnd() * S;
				const amp = 1 + rnd() * 5;
				const ph = rnd() * 6.28;
				const fr = (1 + Math.floor(rnd() * 3)) * ((Math.PI * 2) / S);
				const lw = 0.6 + rnd() * 3.2;
				const v = 115 + rnd() * 90;
				for (const [c, col, al] of [
					[a, gray(v), 0.35],
					[b, gray(v - 50), 0.5],
				] as [Ctx, string, number][]) {
					c.globalAlpha = al;
					c.strokeStyle = col;
					c.lineWidth = lw;
					for (const dy of [-S, 0, S]) {
						c.beginPath();
						for (let x = 0; x <= S; x += 8) {
							const y = y0 + dy + Math.sin(x * fr + ph) * amp;
							if (x === 0) c.moveTo(x, y);
							else c.lineTo(x, y);
						}
						c.stroke();
					}
					c.globalAlpha = 1;
				}
			}
			for (let k = 0; k < 2; k++) {
				const cx = rnd() * S;
				const cy = rnd() * S;
				for (let ring = 0; ring < 6; ring++) {
					a.strokeStyle = `rgba(80,60,40,${0.25 - ring * 0.03})`;
					a.lineWidth = 1.5;
					a.beginPath();
					a.ellipse(cx, cy, 4 + ring * 4, 2 + ring * 1.6, 0, 0, Math.PI * 2);
					a.stroke();
				}
			}
			specks(a, rnd, S, 3000, 1, 2, () => gray(150 + rnd() * 80), 0.25);
			r.fillStyle = gray(230);
			r.fillRect(0, 0, S, S);
		}),
	/** Lambersering: 10 cm tongue-and-groove boards (grooves along v), 1 m. */
};

// Materials: physically based, with a procedural room environment for reflections
// ---------------------------------------------------------------------------

/** Outdoor environment: sky dome (zenith → hazy horizon → warm ground) with an HDR sun where the stage sun is. */
const skyScene = () => {
	const sc = new THREE.Scene();
	const geo = new THREE.SphereGeometry(50, 64, 32);
	const pos = geo.getAttribute('position');
	const col = new Float32Array(pos.count * 3);
	const zen = new THREE.Color('#4F86C2');
	const hor = new THREE.Color('#D9E4E8');
	const gHor = new THREE.Color('#B9B09C');
	const gnd = new THREE.Color('#5E5748');
	const c = new THREE.Color();
	for (let i = 0; i < pos.count; i++) {
		const t = pos.getY(i) / 50;
		if (t >= 0) c.copy(hor).lerp(zen, Math.pow(t, 0.55));
		else c.copy(gHor).lerp(gnd, Math.pow(-t, 0.45));
		c.multiplyScalar(1.15);
		col.set([c.r, c.g, c.b], i * 3);
	}
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
	sc.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
	const sun = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshBasicMaterial({color: new THREE.Color().setRGB(14, 12.5, 10.5)}));
	sun.position.copy(new THREE.Vector3(11, 21, 15).normalize().multiplyScalar(44));
	sc.add(sun);
	return sc;
};

const ENVS = new WeakMap<object, {room: THREE.Texture; sky: THREE.Texture}>();
const envFor = (gl: THREE.WebGLRenderer) => {
	let e = ENVS.get(gl);
	if (!e) {
		const pm = new THREE.PMREMGenerator(gl);
		e = {room: pm.fromScene(new RoomEnvironment(), 0.04).texture, sky: pm.fromScene(skyScene(), 0.02).texture};
		pm.dispose();
		ENVS.set(gl, e);
	}
	return e;
};

/**
 * Camera-like response inside our own shaders, whatever the stage's tone mapping: the stage's flat
 * ambient fill is cut back (deeper, more natural shade), then exposure + Khronos PBR Neutral roll-off
 * so sunlit surfaces keep their highlights instead of clipping.
 */
const FILMIC = /* glsl */ `
vec3 hmNeutral(vec3 color) {
	const float startC = 0.76;
	const float desat = 0.15;
	float x = min(color.r, min(color.g, color.b));
	float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= off;
	float peak = max(color.r, max(color.g, color.b));
	if (peak < startC) return color;
	const float d = 1.0 - startC;
	float newPeak = 1.0 - d * d / (peak + d - startC);
	color *= newPeak / peak;
	float g = 1.0 - 1.0 / (desat * (peak - newPeak) + 1.0);
	return mix(color, vec3(newPeak), g);
}
`;
const INDIRECT = 0.66;
const EXPOSURE = 1.28;
const realize = <X extends THREE.Material>(m: X): X => {
	m.onBeforeCompile = (sh) => {
		sh.fragmentShader = sh.fragmentShader
			.replace('void main() {', `${FILMIC}\nvoid main() {`)
			.replace(
				'#include <aomap_fragment>',
				`#include <aomap_fragment>\n\treflectedLight.indirectDiffuse *= ${INDIRECT.toFixed(3)};\n\treflectedLight.indirectSpecular *= ${(0.5 + INDIRECT / 2).toFixed(3)};`,
			)
			.replace('#include <tonemapping_fragment>', `gl_FragColor.rgb = hmNeutral(gl_FragColor.rgb * ${EXPOSURE.toFixed(3)});`);
	};
	m.customProgramCacheKey = () => `main-house-v3-filmic-${INDIRECT}-${EXPOSURE}`;
	return m;
};

type SO = {
	color: string;
	tex?: Fam;
	bump?: number;
	rough?: number;
	roughMap?: boolean;
	metal?: number;
	env?: number;
	side?: THREE.Side;
	vc?: boolean;
	offset?: number;
	emissive?: string;
	emissiveI?: number;
	/** reflect the outdoor sky instead of the room */
	out?: boolean;
};

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

const makeKit = (envs: {room: THREE.Texture; sky: THREE.Texture}) => {
	const std = (o: SO) =>
		realize(
			new THREE.MeshStandardMaterial({
				color: o.color,
				map: o.tex?.map ?? null,
				bumpMap: o.tex && o.bump !== 0 ? o.tex.bump : null,
				bumpScale: o.bump ?? 1,
				roughnessMap: o.tex && o.roughMap ? o.tex.rough : null,
				roughness: o.rough ?? 0.9,
				metalness: o.metal ?? 0,
				envMap: o.out ? envs.sky : envs.room,
				envMapIntensity: o.env ?? (o.out ? 0.45 : 0.3),
				side: o.side ?? THREE.FrontSide,
				emissive: o.emissive ?? '#000000',
				emissiveIntensity: o.emissiveI ?? 1,
			}),
		);
	const wood = TX.wood();
	const woodV = rescale(wood, 1.4, true);
	const plaster = TX.plaster();
	const concrete = TX.concrete();
	return {
		std,
		kusen: std({out: true, color: '#6E4A30', tex: woodV, bump: 0.35, rough: 0.5, env: 0.45}),
		leaf: std({out: true, color: '#74492B', tex: woodV, bump: 0.25, rough: 0.38, env: 0.6}),
		leafDark: std({out: true, color: '#4A3020', tex: woodV, bump: 0.3, rough: 0.45, env: 0.5}),
		endGrain: std({out: true, color: '#8A5E3C', tex: wood, bump: 0.6, rough: 0.7, env: 0.3}),
		steel: std({out: true, color: '#C3C7CB', rough: 0.28, metal: 1, env: 1}),
		steelDark: std({out: true, color: '#7E848A', rough: 0.4, metal: 1, env: 0.8}),
		brass: std({out: true, color: '#C9A464', rough: 0.3, metal: 1, env: 1}),
		hole: std({color: '#121212', rough: 0.9, env: 0.05}),
		marble: std({out: true, color: '#E7E2D9', rough: 0.25, env: 0.8}),
		wall: std({out: true, color: '#F0E4CB', tex: plaster, bump: 0.9, rough: 0.93}),
		wallIn: std({color: '#F0ECE4', tex: plaster, bump: 0.6, rough: 0.93}),
		floor: std({out: true, color: '#C9C5BC', tex: rescale(concrete, 2.5), bump: 0.5, rough: 0.9}),
	};
};
type Kit = ReturnType<typeof makeKit>;
const KITS = new WeakMap<object, Kit>();
const useKit = (): Kit => {
	const gl = useThree((s) => s.gl);
	return useMemo(() => {
		let k = KITS.get(gl);
		if (!k) {
			k = makeKit(envFor(gl));
			KITS.set(gl, k);
		}
		return k;
	}, [gl]);
};

/** Clone of a material that glows in `color` (k 0..1) and/or fades for the x-ray. */
const useVariant = (base: THREE.Material, color: string, glow: number, fade: number) =>
	useMemo(() => {
		if (glow <= 0.001 && fade <= 0.001) return base;
		const m = (base as THREE.MeshStandardMaterial).clone();
		m.onBeforeCompile = base.onBeforeCompile;
		m.customProgramCacheKey = base.customProgramCacheKey;
		if (glow > 0.001) {
			m.color = m.color.clone().lerp(new THREE.Color(color), 0.55 * glow);
			m.emissive = new THREE.Color(color);
			m.emissiveIntensity = 0.85 * glow;
		}
		if (fade > 0.001) {
			m.transparent = true;
			m.opacity = 1 - 0.78 * fade;
			m.depthWrite = fade < 0.5;
		}
		return m;
	}, [base, color, glow, fade]);

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

const Box: React.FC<{min: V3; max: V3; mat: THREE.Material}> = ({min, max, mat}) => {
	const geo = useMemo(() => worldUV(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), 1), [min.join(), max.join()]); // eslint-disable-line react-hooks/exhaustive-deps
	return <mesh geometry={geo} position={[(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]} material={mat} castShadow receiveShadow />;
};

/** Cylinder between two points. */
const Rod: React.FC<{a: V3; b: V3; r: number; mat: THREE.Material; r2?: number; seg?: number}> = ({a, b, r, r2, mat, seg = 14}) => {
	const {position, quaternion, length} = useMemo(() => {
		const va = new THREE.Vector3(...a);
		const vb = new THREE.Vector3(...b);
		const dir = vb.clone().sub(va);
		const len = dir.length();
		const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
		return {position: va.add(vb).multiplyScalar(0.5), quaternion: q, length: len};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [a.join(), b.join()]);
	return (
		<mesh position={position} quaternion={quaternion} material={mat} castShadow receiveShadow>
			<cylinderGeometry args={[r2 ?? r, r, length, seg]} />
		</mesh>
	);
};

/** Raised (fielded) panel: flat field with a bevelled border, facing +z, centred on the origin. */
const panelGeo = (w: number, h: number) => {
	const s = new THREE.Shape();
	s.moveTo(-w / 2, -h / 2);
	s.lineTo(w / 2, -h / 2);
	s.lineTo(w / 2, h / 2);
	s.lineTo(-w / 2, h / 2);
	s.closePath();
	const g = new THREE.ExtrudeGeometry(s, {depth: 0.004, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.028, bevelSegments: 2});
	return worldUV(g, 1);
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const F = 0.055; // kusen face width
const K0 = -0.125; // kusen inside face (z)
const K1 = -0.012; // kusen outside face (z)
const LT = 0.035; // leaf thickness
const GAP = 0.003; // leaf ↔ kusen gap
const STOP = 0.012; // sponning stop strip, how far it stands into the opening
const KN_R = 0.0075; // hinge knuckle radius
const HINGE_H = 0.1; // 4" butt hinge
const PLATE_D = 0.032; // hinge leaf width

export const ARAH = ['luar', 'dalam'] as const;
export const ENGSEL = ['biasa', 'anti-maling'] as const;
export const SOROT = ['none', 'engsel', 'kunci', 'pasak', 'daun'] as const;

export type PintuRumahProps = {
	/** 'luar' = opens outwards (knuckles outside), 'dalam' = opens inwards. */
	arah?: (typeof ARAH)[number];
	/** Swing 0 = shut, 1 = open 90°. */
	buka?: number;
	/** Deadbolt (lidah kunci) out, 0 = retracted, 1 = locked. */
	kunci?: number;
	/** Hinge pins driven out, top hinge first; each pin rises out of its knuckles then drops to the floor. */
	pen?: number;
	/** Leaf lifted out on the hinge side, pivoting on the lock edge (0..1 ≈ 0..30°). */
	angkat?: number;
	engsel?: (typeof ENGSEL)[number];
	/** Timber see-through, 0..1. */
	xray?: number;
	sorot?: (typeof SOROT)[number];
	sorotWarna?: string;
	/** Glow strength of the highlighted part. */
	sorotK?: number;
	/** Swing arc on the floor, 0..1 (draws in). */
	busur?: number;
	busurWarna?: string;
	lebar?: number;
	tinggi?: number;
	tebal?: number;
	/** Plastered wall chunk around the door + floor strip (stand-alone use; off when set into a house). */
	dinding?: boolean;
};

/** Heights of the three hinges (bottom of each). */
export const hingeYs = (H: number) => [0.22, H / 2 - HINGE_H / 2 + 0.02, H - F - 0.27];

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------

const Leaf: React.FC<{k: Kit; mat: THREE.Material; matDark: THREE.Material; W: number; H: number; z0: number}> = ({k, mat, matDark, W, H, z0}) => {
	const stile = 0.11;
	const mid = 0.09;
	const pw = (W - 2 * stile - mid) / 2;
	const rows: [number, number][] = [
		[0.18, 0.86],
		[1.08, H - 0.14],
	];
	const geos = useMemo(() => rows.map(([a, b]) => panelGeo(pw - 0.056, b - a - 0.056)), [pw, H]); // eslint-disable-line react-hooks/exhaustive-deps
	const z1 = z0 + LT;
	return (
		<group>
			<Box min={[0, 0.006, z0]} max={[W, H, z1]} mat={mat} />
			{/* end-grain strip at the top edge */}
			<Box min={[0.002, H - 0.0015, z0 + 0.001]} max={[W - 0.002, H + 0.0005, z1 - 0.001]} mat={k.endGrain} />
			{[1, -1].flatMap((side) =>
				rows.flatMap(([a, b], r) =>
					[0, 1].map((c) => {
						const cx = stile + pw / 2 + c * (pw + mid);
						const cy = (a + b) / 2;
						const zf = side > 0 ? z1 : z0;
						return (
							<group key={`${side}${r}${c}`}>
								<Box min={[cx - pw / 2, a, zf - 0.001]} max={[cx + pw / 2, a + 0.012, zf + 0.002 * side]} mat={matDark} />
								<Box min={[cx - pw / 2, b - 0.012, zf - 0.001]} max={[cx + pw / 2, b, zf + 0.002 * side]} mat={matDark} />
								<mesh geometry={geos[r]} position={[cx, cy, zf]} rotation={[0, side > 0 ? 0 : Math.PI, 0]} material={mat} castShadow receiveShadow />
							</group>
						);
					}),
				),
			)}
		</group>
	);
};

/** Lever handle + rose + key escutcheon on one face (side +1 = +z face). Local origin on the leaf face. */
const Lever: React.FC<{k: Kit; side: number}> = ({k, side}) => (
	<group>
		{/* long backplate */}
		<Box min={[-0.022, -0.14, 0]} max={[0.022, 0.07, side * 0.004]} mat={k.steel} />
		<Rod a={[0, 0, side * 0.004]} b={[0, 0, side * 0.055]} r={0.0095} mat={k.steel} />
		<Rod a={[0, 0, side * 0.055]} b={[-0.125, 0, side * 0.06]} r={0.009} r2={0.0085} mat={k.steel} />
		<mesh position={[-0.125, 0, side * 0.06]} material={k.steel}>
			<sphereGeometry args={[0.0095, 12, 8]} />
		</mesh>
		{/* euro cylinder keyhole */}
		<mesh position={[0, -0.085, side * 0.0045]} rotation={[Math.PI / 2, 0, 0]} material={k.brass}>
			<cylinderGeometry args={[0.0085, 0.0085, 0.003, 16]} />
		</mesh>
		<Box min={[-0.0015, -0.1, side * 0.0058]} max={[0.0015, -0.085, side * 0.0062]} mat={k.hole} />
	</group>
);

/** One butt hinge at height y0 (bottom). The jamb half is drawn in jamb space; the leaf half in leaf space (see Leaf group). */
const Knuckles: React.FC<{mat: THREE.Material; pinMat: THREE.Material; leafHalf: boolean}> = ({mat, leafHalf}) => {
	const seg = HINGE_H / 5;
	return (
		<>
			{[0, 1, 2, 3, 4]
				.filter((i) => (i % 2 === 1) === leafHalf)
				.map((i) => (
					<mesh key={i} position={[0, seg * i + seg / 2, 0]} material={mat} castShadow receiveShadow>
						<cylinderGeometry args={[KN_R, KN_R, seg - 0.0012, 18]} />
					</mesh>
				))}
		</>
	);
};

/** Hinge plate (one leaf of the butt hinge) in the plane x = 0, running from the knuckle along dz (±1) into the depth. */
const Plate: React.FC<{mat: THREE.Material; screw: THREE.Material; dz: number; dx: number}> = ({mat, screw, dz, dx}) => {
	const z0 = dz > 0 ? 0 : -PLATE_D;
	const z1 = dz > 0 ? PLATE_D : 0;
	return (
		<group>
			<Box min={[dx > 0 ? 0 : -0.0025, 0, z0]} max={[dx > 0 ? 0.0025 : 0, HINGE_H, z1]} mat={mat} />
			{[0.018, 0.05, 0.082].map((y) => (
				<mesh key={y} position={[dx * 0.0028, y, dz * PLATE_D * 0.6]} rotation={[0, 0, Math.PI / 2]} material={screw}>
					<cylinderGeometry args={[0.0042, 0.0042, 0.0012, 10]} />
				</mesh>
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Door
// ---------------------------------------------------------------------------

export const PintuRumah: React.FC<PintuRumahProps> = ({
	arah = 'luar',
	buka = 0,
	kunci = 1,
	pen = 0,
	angkat = 0,
	engsel = 'biasa',
	xray = 0,
	sorot = 'none',
	sorotWarna = '#FF3B30',
	sorotK = 1,
	busur = 0,
	busurWarna = '#FF3B30',
	lebar = 1.0,
	tinggi = 2.1,
	tebal = 0.15,
	dinding = true,
}) => {
	const k = useKit();
	const W = lebar;
	const H = tinggi;
	const out = arah === 'luar';
	const s = out ? 1 : -1; // swing side along z
	const glow = (part: (typeof SOROT)[number]) => (sorot === part ? clamp01(sorotK) : 0);
	const fade = clamp01(xray);
	const kusenM = useVariant(k.kusen, sorotWarna, 0, fade);
	const leafM = useVariant(k.leaf, sorotWarna, glow('daun'), fade);
	const leafDarkM = useVariant(k.leafDark, sorotWarna, glow('daun'), fade);
	const hingeM = useVariant(k.brass, sorotWarna, glow('engsel'), 0);
	const plateM = useVariant(k.steel, sorotWarna, glow('engsel'), 0);
	const boltM = useVariant(k.steel, sorotWarna, glow('kunci'), 0);
	const studM = useVariant(k.steel, sorotWarna, glow('pasak'), 0);

	// clear opening and leaf
	const ox0 = -W / 2 + F;
	const ox1 = W / 2 - F;
	const oy1 = H - F;
	const LW = ox1 - ox0 - 2 * GAP;
	const LH = oy1 - GAP - 0.006;
	// hinge axis: on the jamb face, just proud of the leaf face on the swing side
	const pivotZ = out ? K1 + 0.004 : K0 - 0.004;
	const leafZ0 = out ? -0.004 - LT : 0.004; // leaf z range relative to the pivot
	const swing = smooth(clamp01(buka)) * (Math.PI / 2) * 0.96 * (out ? -1 : 1);
	// lift-out: pivot about the lock edge (deadbolt still in its strike)
	const lockEdgeX = GAP + LW; // in pivot space
	const lift = smooth(clamp01(angkat));
	const liftA = lift * 0.52 * (out ? 1 : -1);
	const ys = hingeYs(H);
	// stop strip z range (the side the leaf closes against)
	const stopZ: [number, number] = out ? [K0, K1 - LT - 0.002] : [K0 + LT + 0.002, K1];
	const pinP = (i: number) => clamp01(pen * 3 - (2 - i)); // top hinge (i = 2) first
	const bolt = smooth(clamp01(kunci)) * 0.022;
	const studYs = [(ys[0] + ys[1]) / 2 + HINGE_H / 2, (ys[1] + ys[2]) / 2 + HINGE_H / 2];
	const anti = engsel === 'anti-maling';

	// swing arc on the floor
	const arc = useMemo(() => {
		const pts: V3[] = [];
		const n = 40;
		const r = LW + GAP;
		for (let i = 0; i <= n; i++) {
			const a = (i / n) * (Math.PI / 2) * clamp01(busur);
			pts.push([ox0 + Math.cos(a) * r, 0.006, pivotZ + s * Math.sin(a) * r]);
		}
		return pts;
	}, [busur, LW, ox0, pivotZ, s]);
	const arcFill = useMemo(() => {
		const g = new THREE.CircleGeometry(LW + GAP, 32, 0, (Math.PI / 2) * Math.max(0.001, clamp01(busur)));
		return g;
	}, [busur, LW]);
	const arcMat = useMemo(() => new THREE.MeshBasicMaterial({color: busurWarna, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide}), [busurWarna]);

	return (
		<group>
			{dinding ? <Wall k={k} W={W} H={H} D={tebal} /> : null}
			{/* marble sill under the leaf */}
			<Box min={[ox0, -0.02, -tebal]} max={[ox1, 0.004, 0]} mat={k.marble} />
			{/* kusen: jambs + head, with the sponning stop strips */}
			<Box min={[-W / 2, 0, K0]} max={[ox0, H, K1]} mat={kusenM} />
			<Box min={[ox1, 0, K0]} max={[W / 2, H, K1]} mat={kusenM} />
			<Box min={[-W / 2, oy1, K0]} max={[W / 2, H, K1]} mat={kusenM} />
			<Box min={[ox0, 0.004, stopZ[0]]} max={[ox0 + STOP, oy1, stopZ[1]]} mat={kusenM} />
			<Box min={[ox1 - STOP, 0.004, stopZ[0]]} max={[ox1, oy1, stopZ[1]]} mat={kusenM} />
			<Box min={[ox0, oy1 - STOP, stopZ[0]]} max={[ox1, oy1, stopZ[1]]} mat={kusenM} />
			{/* strike plate on the lock jamb: latch + deadbolt pockets */}
			<group position={[ox1, 0, pivotZ + (out ? -0.004 - LT / 2 : 0.004 + LT / 2)]}>
				<Box min={[-0.0015, 0.88, -0.013]} max={[0.0005, 1.12, 0.013]} mat={k.steel} />
				<Box min={[-0.0022, 0.905, -0.007]} max={[-0.0012, 0.955, 0.007]} mat={k.hole} />
				<Box min={[-0.0022, 1.03, -0.007]} max={[-0.0012, 1.07, 0.007]} mat={k.hole} />
			</group>
			{/* jamb halves of the hinges (+ strike holes for the hinge bolts) */}
			{ys.map((y, i) => (
				<group key={i} position={[ox0, y, pivotZ]}>
					<Knuckles mat={hingeM} pinMat={hingeM} leafHalf={false} />
					<Plate mat={plateM} screw={k.steelDark} dz={-s} dx={-1} />
					{pinP(i) < 1.001 ? (
						<group position={[0, 0, 0]}>
							<PinFall mat={hingeM} p={pinP(i)} y={y} s={s} />
						</group>
					) : null}
				</group>
			))}
			{anti
				? studYs.map((y) => (
						<group key={y} position={[ox0, y, pivotZ + (out ? -0.004 - LT / 2 : 0.004 + LT / 2)]}>
							<mesh rotation={[0, 0, Math.PI / 2]} position={[-0.001, 0, 0]} material={k.steelDark}>
								<cylinderGeometry args={[0.013, 0.013, 0.002, 18]} />
							</mesh>
							<mesh rotation={[0, 0, Math.PI / 2]} position={[-0.0022, 0, 0]} material={k.hole}>
								<cylinderGeometry args={[0.0085, 0.0085, 0.0012, 16]} />
							</mesh>
						</group>
					))
				: null}
			{/* the leaf: hinged at the pivot, or lifted out on the lock edge */}
			<group position={[ox0, 0, pivotZ]}>
				<group rotation={[0, swing, 0]}>
					<group position={[lockEdgeX, 0.012 * lift, 0]}>
						<group rotation={[0, liftA, 0]}>
							<group position={[-lockEdgeX, 0, 0]}>
								<group position={[GAP, 0, 0]}>
									<Leaf k={k} mat={leafM} matDark={leafDarkM} W={LW} H={LH} z0={leafZ0} />
									{/* mortise lock: case, faceplate, latch, deadbolt */}
									<group position={[LW, 0, leafZ0 + LT / 2]}>
										<Box min={[-0.075, 0.86, -0.008]} max={[-0.004, 1.1, 0.008]} mat={k.steelDark} />
										<Box min={[-0.004, 0.85, -0.012]} max={[0.0008, 1.11, 0.012]} mat={k.steel} />
										<mesh position={[0.006, 1.05, 0]} rotation={[0, 0, -Math.PI / 2]} material={k.steel}>
											<cylinderGeometry args={[0.004, 0.009, 0.012, 4]} />
										</mesh>
										<Box min={[-0.02, 0.91, -0.006]} max={[0.001 + bolt, 0.95, 0.006]} mat={boltM} />
									</group>
									{/* levers both faces */}
									<group position={[LW - 0.07, 1.0, leafZ0 + LT]}>
										<Lever k={k} side={1} />
									</group>
									<group position={[LW - 0.07, 1.0, leafZ0]}>
										<Lever k={k} side={-1} />
									</group>
									{/* leaf halves of the hinges, mortised into the hinge edge */}
									{ys.map((y, i) => (
										<group key={i} position={[-GAP, y, 0]}>
											<Knuckles mat={hingeM} pinMat={hingeM} leafHalf />
											<group position={[GAP, 0, 0]}>
												<Plate mat={plateM} screw={k.steelDark} dz={-s} dx={1} />
											</group>
										</group>
									))}
									{/* hinge bolts (pasak pengaman) standing out of the hinge edge */}
									{anti
										? studYs.map((y) => (
												<group key={y} position={[0, y, leafZ0 + LT / 2]}>
													<mesh rotation={[0, 0, Math.PI / 2]} position={[0.004, 0, 0]} material={k.steelDark}>
														<cylinderGeometry args={[0.014, 0.014, 0.003, 18]} />
													</mesh>
													<mesh rotation={[0, 0, Math.PI / 2]} position={[-0.012, 0, 0]} material={studM} castShadow>
														<cylinderGeometry args={[0.0075, 0.0075, 0.03, 16]} />
													</mesh>
													<mesh rotation={[0, 0, Math.PI / 2]} position={[-0.027, 0, 0]} material={studM}>
														<sphereGeometry args={[0.0075, 12, 8]} />
													</mesh>
												</group>
											))
										: null}
								</group>
							</group>
						</group>
					</group>
				</group>
			</group>
			{/* swing arc on the floor */}
			{busur > 0.01 ? (
				<>
					<Line points={arc} color={busurWarna} lineWidth={3} dashed dashSize={0.06} gapSize={0.04} />
					<mesh geometry={arcFill} position={[ox0, 0.005, pivotZ]} rotation={[(s * Math.PI) / 2, 0, 0]} material={arcMat} />
				</>
			) : null}
		</group>
	);
};

/** A loose pin in its jamb hinge: rises out of the knuckles, then tips over and drops to the floor (y = hinge bottom). */
const PinFall: React.FC<{mat: THREE.Material; p: number; y: number; s: number}> = ({mat, p, y, s}) => {
	const rise = 0.55;
	const up = 0.115 * smooth(clamp01(p / rise));
	const f = clamp01((p - rise) / (1 - rise));
	const fall = f * f; // gravity
	const dy = up - fall * (y + 0.115 - 0.004);
	const dz = s * 0.16 * smooth(f);
	const tilt = smooth(clamp01(f * 1.6)) * (Math.PI / 2) * s;
	return (
		<group position={[0, dy, dz]}>
			<group rotation={[tilt, 0, 0]} position={[0, f * 0.0, 0]}>
				<mesh position={[0, HINGE_H / 2, 0]} material={mat} castShadow>
					<cylinderGeometry args={[0.0033, 0.0033, HINGE_H + 0.004, 10]} />
				</mesh>
				<mesh position={[0, HINGE_H + 0.004, 0]} material={mat} castShadow>
					<cylinderGeometry args={[KN_R, KN_R, 0.005, 18]} />
				</mesh>
				<mesh position={[0, HINGE_H + 0.0068, 0]} material={mat} castShadow>
					<sphereGeometry args={[KN_R * 0.95, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
				</mesh>
			</group>
		</group>
	);
};

/** Plastered wall chunk with the door opening, and a floor strip both sides (stand-alone use). */
const Wall: React.FC<{k: Kit; W: number; H: number; D: number}> = ({k, W, H, D}) => {
	const side = 0.9;
	const top = H + 0.6;
	return (
		<group>
			<Box min={[-W / 2 - side, 0, -D]} max={[-W / 2, top, 0]} mat={k.wall} />
			<Box min={[W / 2, 0, -D]} max={[W / 2 + side, top, 0]} mat={k.wall} />
			<Box min={[-W / 2, H, -D]} max={[W / 2, top, 0]} mat={k.wall} />
			<Box min={[-W / 2 - side, 0, -D - 0.002]} max={[W / 2 + side, top, -D]} mat={k.wallIn} />
			<Box min={[-W / 2 - side - 0.4, -0.12, -1.6]} max={[W / 2 + side + 0.4, -0.02, 1.4]} mat={k.floor} />
		</group>
	);
};

