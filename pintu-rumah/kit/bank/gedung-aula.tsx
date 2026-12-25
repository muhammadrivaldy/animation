// from animation-bank: gedung-aula v1 — do not edit here; update it in the bank (update_asset)
/**
 * gedung-aula v1 — a gedung serbaguna (multi-purpose hall) dressed for a resepsi pernikahan, close to realistic,
 * built for the "pintu aula harus buka ke luar" story.
 *
 * Local space, metres: the hall is 12 × 14 m, x ∈ [−6, 6], z ∈ [−14, 0], ground y = 0, finished floor y = FL (0.3,
 * on a raised slab). It is SECTIONED at z = 0 (the front is cut away, like main-house) so the room reads from the
 * front; the ridge runs along z. The exit door (a 1.8 m double door) is in the RIGHT wall (x = +6) near the cut,
 * centred on z = EXIT.zc, with a concrete canopy, steps down to the yard, the "GEDUNG SERBAGUNA" letters above it,
 * janur kuning and a papan bunga outside.
 *
 * - brick walls with plaster skins (cut faces show the brick courses), pilasters, timber wainscot, tall windows with
 *   kusen + glass, gypsum plafon with downlights, three crystal chandeliers, white/gold ceiling drapes;
 * - steel portal truss + gording + zincalume roof sheets with ribs and gutters;
 * - 60×60 glossy keramik, a maroon carpet aisle, rows of covered banquet chairs with gold sashes, a buffet line
 *   with chafing dishes, the pelaminan (platform, carved white-gold backdrop, loveseat, flower stands, lamps),
 *   speakers, a lit green KELUAR sign over the exit;
 * - exit door: `arah` 'dalam' (opens into the hall, pull handles) or 'luar' (opens out, with a panic bar /
 *   palang dorong on the inside), `buka` both leaves, `palangTekan` presses the bar, `sorot` glows the door or the
 *   bar, `busur` draws both swing arcs on the floor;
 * - `lampu` adds warm point lights inside.
 * PBR with the main-house v4 procedural maps, filmic response and sky/room reflections.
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
	brick: () =>
		family('brick', 21, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#B7AD9D';
			a.fillRect(0, 0, S, S);
			specks(a, rnd, S, 9000, 1, 2, () => pick(rnd, ['#A39886', '#CABFAE', '#9A8F7E']), 0.5);
			b.fillStyle = gray(70);
			b.fillRect(0, 0, S, S);
			const CH = 32;
			const BW = 128;
			const J = 3.5;
			for (let j = 0; j < S / CH; j++) {
				const off = (j % 2) * (BW / 2) + Math.round((rnd() - 0.5) * 10);
				for (let i = -1; i <= S / BW; i++) {
					const x = i * BW + off + J;
					const y = j * CH + J;
					const w = BW - 2 * J + (rnd() - 0.5) * 3;
					const h = CH - 2 * J;
					const base = pick(rnd, ['#A44A2C', '#B15634', '#983F25', '#BC6440', '#A8512F', '#8E3B23', '#C06C48']);
					a.fillStyle = base;
					a.fillRect(x, y, w, h);
					a.save();
					a.beginPath();
					a.rect(x, y, w, h);
					a.clip();
					specks(a, rnd, S, 160, 1, 3, () => pick(rnd, ['#6E2A17', '#D18560', '#7C3420', '#C9774F', '#5A2414']), 0.35);
					const g = a.createLinearGradient(x, y, x, y + h);
					g.addColorStop(0, 'rgba(255,220,190,0.10)');
					g.addColorStop(1, 'rgba(40,10,0,0.18)');
					a.fillStyle = g;
					a.fillRect(x, y, w, h);
					a.restore();
					b.fillStyle = gray(165 + rnd() * 40);
					b.fillRect(x, y, w, h);
				}
			}
			specks(b, rnd, S, 9000, 1, 2, () => gray(60 + rnd() * 180), 0.35);
			r.fillStyle = gray(245);
			r.fillRect(0, 0, S, S);
		}),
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
	keramik: () =>
		family('keramik', 41, 512, 0.8, (a, b, r, rnd, S) => {
			const TW = S / 2;
			for (let i = 0; i < 2; i++)
				for (let j = 0; j < 2; j++) {
					const x = i * TW;
					const y = j * TW;
					a.fillStyle = pick(rnd, ['#EEE9DF', '#EDE7DC', '#F0EBE2', '#ECE6DA']);
					a.fillRect(x, y, TW, TW);
					a.save();
					a.beginPath();
					a.rect(x, y, TW, TW);
					a.clip();
					blobs(a, rnd, S, 14, 20, 60, () => pick(rnd, ['#E2DBCD', '#F7F4ED', '#E6DFD2']), 0.4, 18);
					a.lineCap = 'round';
					for (let v = 0; v < 5; v++) {
						a.strokeStyle = `rgba(150,138,120,${0.08 + rnd() * 0.12})`;
						a.lineWidth = 0.6 + rnd() * 1.8;
						a.beginPath();
						const sx = x + rnd() * TW;
						const sy = y + rnd() * TW;
						a.moveTo(sx, sy);
						a.bezierCurveTo(x + rnd() * TW, y + rnd() * TW, x + rnd() * TW, y + rnd() * TW, x + rnd() * TW, y + rnd() * TW);
						a.stroke();
					}
					a.restore();
				}
			r.fillStyle = gray(38);
			r.fillRect(0, 0, S, S);
			b.fillStyle = gray(200);
			b.fillRect(0, 0, S, S);
			const G = 2.2;
			for (const [c, col] of [
				[a, '#BDB5A6'],
				[r, gray(235)],
				[b, gray(45)],
			] as [Ctx, string][]) {
				c.fillStyle = col;
				for (const p of [0, TW, S]) {
					c.fillRect(p - G, 0, 2 * G, S);
					c.fillRect(0, p - G, S, 2 * G);
				}
			}
		}),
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
// Dimensions
// ---------------------------------------------------------------------------

export const FL = 0.3; // finished floor
const HW = 6; // half width (outer wall faces at x = ±6)
const LEN = 14; // depth (back wall outer face at z = −14)
const WT = 0.2; // wall thickness
const WALL_TOP = FL + 5.0;
export const PLAFON_Y = FL + 4.4;
const PITCH = (20 * Math.PI) / 180;
const OVER = 0.8; // roof overhang
const XI = HW - WT; // inner wall faces at x = ±5.8
const ZI = -LEN + WT; // inner face of the back wall
/** The exit double door in the right wall. */
export const EXIT = {zc: -3.0, w: 1.8, h: 2.4, z0: -3.9, z1: -2.1};
const WIN_R = [-6.6, -9.4, -12.0];
const WIN_L = [-2.6, -5.4, -8.2, -11.0];
const WIN = {w: 1.2, y0: FL + 0.95, y1: FL + 3.45};
const ROOF_Y = (x: number) => WALL_TOP + 0.12 + (HW - Math.abs(x)) * Math.tan(PITCH);

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

type Ctx2 = CanvasRenderingContext2D;
const SIGNS = new Map<string, THREE.CanvasTexture>();
const sign = (key: string, w: number, h: number, draw: (c: Ctx2, w: number, h: number) => void) => {
	const hit = SIGNS.get(key);
	if (hit) return hit;
	const cv = document.createElement('canvas');
	cv.width = w;
	cv.height = h;
	const c = cv.getContext('2d')!;
	draw(c, w, h);
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	t.needsUpdate = true;
	SIGNS.set(key, t);
	return t;
};

const ribs = () =>
	family('spandek', 71, 512, 1, (a, b, r, rnd, S) => {
		a.fillStyle = '#D8DCDF';
		a.fillRect(0, 0, S, S);
		blobs(a, rnd, S, 30, 30, 90, () => pick(rnd, ['#C9CED2', '#E2E5E7', '#CED3D6']), 0.35, 20);
		const P = S / 5; // rib every 20 cm
		for (let i = 0; i < 5; i++) {
			const x = i * P;
			const g = b.createLinearGradient(x, 0, x + P, 0);
			g.addColorStop(0, gray(70));
			g.addColorStop(0.12, gray(200));
			g.addColorStop(0.24, gray(70));
			g.addColorStop(0.3, gray(128));
			g.addColorStop(1, gray(128));
			b.fillStyle = g;
			b.fillRect(x, 0, P, S);
			a.fillStyle = 'rgba(255,255,255,0.18)';
			a.fillRect(x + P * 0.08, 0, P * 0.06, S);
		}
		r.fillStyle = gray(150);
		r.fillRect(0, 0, S, S);
	});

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
				transparent: o.vc ?? false,
			}),
		);
	const plaster = TX.plaster();
	const wood = TX.wood();
	const woodV = rescale(wood, 1.4, true);
	const concrete = TX.concrete();
	const fabric = family('fabric-aula', 81, 256, 0.25, (a, b, r, rnd, S) => {
		a.fillStyle = '#F2F2F2';
		a.fillRect(0, 0, S, S);
		for (let y = 0; y < S; y += 2) {
			b.fillStyle = gray(110 + (y % 4) * 20);
			b.fillRect(0, y, S, 1);
		}
		specks(a, rnd, S, 2000, 1, 2, () => gray(220 + rnd() * 35), 0.4);
		r.fillStyle = gray(245);
		r.fillRect(0, 0, S, S);
	});
	const signTex = sign('aula-sign', 1024, 128, (c, w, h) => {
		c.clearRect(0, 0, w, h);
		c.font = 'bold 92px sans-serif';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.fillStyle = '#3A2A12';
		c.fillText('GEDUNG SERBAGUNA', w / 2 + 4, h / 2 + 5);
		c.fillStyle = '#D8B04A';
		c.fillText('GEDUNG SERBAGUNA', w / 2, h / 2);
	});
	const exitTex = sign('aula-exit', 256, 96, (c, w, h) => {
		c.fillStyle = '#12A150';
		c.fillRect(0, 0, w, h);
		c.fillStyle = '#FFFFFF';
		c.font = 'bold 46px sans-serif';
		c.textBaseline = 'middle';
		c.fillText('KELUAR', 92, h / 2 + 2);
		// running man
		c.strokeStyle = '#FFFFFF';
		c.lineWidth = 9;
		c.lineCap = 'round';
		c.beginPath();
		c.arc(50, 20, 9, 0, Math.PI * 2);
		c.fillStyle = '#FFFFFF';
		c.fill();
		c.beginPath();
		c.moveTo(44, 34);
		c.lineTo(36, 58);
		c.moveTo(44, 34);
		c.lineTo(62, 44);
		c.moveTo(44, 34);
		c.lineTo(26, 42);
		c.moveTo(36, 58);
		c.lineTo(52, 70);
		c.lineTo(48, 86);
		c.moveTo(36, 58);
		c.lineTo(22, 78);
		c.stroke();
	});
	const boardTex = sign('aula-papan', 768, 448, (c, w, h) => {
		c.fillStyle = '#F7F4EC';
		c.fillRect(0, 0, w, h);
		const rnd = mulberry32(5);
		for (let i = 0; i < 420; i++) {
			const edge = rnd() * 4;
			const t = rnd();
			const [x, y] = edge < 1 ? [t * w, rnd() * 46] : edge < 2 ? [t * w, h - rnd() * 46] : edge < 3 ? [rnd() * 46, t * h] : [w - rnd() * 46, t * h];
			c.fillStyle = pick(rnd, ['#E85A7A', '#F2D04B', '#FFFFFF', '#F08AA6', '#6BAA4F', '#3E7F3A', '#C9314D']);
			c.beginPath();
			c.arc(x, y, 6 + rnd() * 10, 0, Math.PI * 2);
			c.fill();
		}
		c.textAlign = 'center';
		c.fillStyle = '#B0263F';
		c.font = 'bold 54px serif';
		c.fillText('SELAMAT MENEMPUH', w / 2, 150);
		c.fillText('HIDUP BARU', w / 2, 215);
		c.fillStyle = '#2E5D33';
		c.font = 'italic 40px serif';
		c.fillText('Fajar & Sari', w / 2, 290);
		c.font = '28px serif';
		c.fillStyle = '#444';
		c.fillText('dari Keluarga Besar RT 05', w / 2, 350);
	});
	return {
		std,
		wall: std({out: true, color: '#EFE5CF', tex: plaster, bump: 0.9, rough: 0.93}),
		wallAccent: std({out: true, color: '#C9B48A', tex: plaster, bump: 0.8, rough: 0.9}),
		wallIn: std({color: '#F5EFE4', tex: plaster, bump: 0.6, rough: 0.93}),
		brick: std({color: '#FFFFFF', tex: TX.brick(), bump: 1.4, rough: 0.95, env: 0.15}),
		concreteCut: std({color: '#FFFFFF', tex: concrete, bump: 1.2, rough: 0.95, env: 0.15}),
		concrete: std({out: true, color: '#C9C5BC', tex: rescale(concrete, 2.5), bump: 0.5, rough: 0.9}),
		keramik: std({color: '#E3DCCD', tex: rescale(TX.keramik(), 1.2), bump: 0.8, rough: 1, roughMap: true, env: 0.5}),
		granite: std({out: true, color: '#7E7A74', tex: rescale(concrete, 0.8), bump: 0.4, rough: 0.35, env: 0.6}),
		kusen: std({out: true, color: '#5E3E27', tex: woodV, bump: 0.35, rough: 0.5, env: 0.45}),
		doorWood: std({out: true, color: '#7A4D2D', tex: woodV, bump: 0.25, rough: 0.38, env: 0.6}),
		wainscot: std({color: '#8A5E3C', tex: woodV, bump: 0.3, rough: 0.45, env: 0.5}),
		gypsum: std({color: '#FBF9F4', rough: 0.95, env: 0.2}),
		steel: std({out: true, color: '#C3C7CB', rough: 0.28, metal: 1, env: 1}),
		steelPaint: std({out: true, color: '#4A5058', rough: 0.55, metal: 0.4, env: 0.5}),
		roof: std({out: true, color: '#B9BDBF', tex: ribs(), bump: 2.2, rough: 0.5, metal: 0.45, env: 0.45}),
		roofUnder: std({color: '#9AA2A8', rough: 0.6, metal: 0.4}),
		gutter: std({out: true, color: '#E8E8E4', rough: 0.35, env: 0.6}),
		glass: realize(new THREE.MeshPhysicalMaterial({color: '#6F8E95', roughness: 0.03, metalness: 0, envMap: envs.sky, envMapIntensity: 1.3, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false})),
		hole: std({color: '#151515', rough: 0.9, env: 0.05}),
		carpet: std({color: '#7A1F2B', tex: fabric, bump: 0.8, rough: 0.98, env: 0.1}),
		gold: std({color: '#C9A24E', rough: 0.3, metal: 0.9, env: 1}),
		cover: std({color: '#F6F3EC', tex: fabric, bump: 0.5, rough: 0.95, env: 0.15}),
		sash: std({color: '#D4AF5A', tex: fabric, bump: 0.4, rough: 0.55, metal: 0.3, env: 0.6}),
		drape: std({color: '#FBF8F1', tex: fabric, bump: 0.6, rough: 0.9, env: 0.2, side: THREE.DoubleSide}),
		backdrop: std({color: '#F8F4EA', rough: 0.6, env: 0.4}),
		cream: std({color: '#EDE2C6', tex: fabric, bump: 0.6, rough: 0.9, env: 0.2}),
		flowerW: std({color: '#FBF7F2', rough: 0.7}),
		flowerP: std({color: '#E79AB0', rough: 0.7}),
		flowerR: std({color: '#C7375A', rough: 0.7}),
		leaf: std({color: '#3E6B33', rough: 0.5, env: 0.4, side: THREE.DoubleSide}),
		crystal: std({color: '#FFF6DE', rough: 0.05, env: 1.2, emissive: '#FFE6A8', emissiveI: 0.5}),
		bulb: std({color: '#FFF4D6', rough: 0.3, emissive: '#FFE2A0', emissiveI: 1.4}),
		speaker: std({color: '#1E1F22', rough: 0.6, env: 0.3}),
		plastic: std({out: true, color: '#EDEDE8', rough: 0.4, env: 0.5}),
		bamboo: std({out: true, color: '#B89A55', tex: woodV, bump: 0.4, rough: 0.55, env: 0.4}),
		janur: std({out: true, color: '#E4C64C', rough: 0.55, env: 0.4, side: THREE.DoubleSide}),
		janurDark: std({out: true, color: '#B79A2E', rough: 0.6, side: THREE.DoubleSide}),
		sign: new THREE.MeshBasicMaterial({map: signTex, transparent: true, depthWrite: false}),
		exit: new THREE.MeshBasicMaterial({map: exitTex}),
		board: realize(new THREE.MeshStandardMaterial({map: boardTex, roughness: 0.8, envMap: envs.sky, envMapIntensity: 0.3})),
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

const useGlow = (base: THREE.Material, color: string, glow: number) =>
	useMemo(() => {
		if (glow <= 0.001) return base;
		const m = (base as THREE.MeshStandardMaterial).clone();
		m.onBeforeCompile = base.onBeforeCompile;
		m.customProgramCacheKey = base.customProgramCacheKey;
		m.color = m.color.clone().lerp(new THREE.Color(color), 0.55 * glow);
		m.emissive = new THREE.Color(color);
		m.emissiveIntensity = 0.85 * glow;
		return m;
	}, [base, color, glow]);

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

/** Box from min to max; `mat` may be one material or six (+x, −x, +y, −y, +z, −z). */
const Box: React.FC<{min: V3; max: V3; mat: THREE.Material | THREE.Material[]; shadow?: boolean}> = ({min, max, mat, shadow = true}) => {
	const geo = useMemo(() => worldUV(new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]), 1), [min.join(), max.join()]); // eslint-disable-line react-hooks/exhaustive-deps
	return <mesh geometry={geo} position={[(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]} material={mat} castShadow={shadow} receiveShadow />;
};

const Rod: React.FC<{a: V3; b: V3; r: number; mat: THREE.Material; r2?: number; seg?: number}> = ({a, b, r, r2, mat, seg = 12}) => {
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

/** Closed xy polygon extruded along z from za to zb. */
const Prism: React.FC<{pts: [number, number][]; za: number; zb: number; mat: THREE.Material | THREE.Material[]}> = ({pts, za, zb, mat}) => {
	const geo = useMemo(() => {
		const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
		const g = new THREE.ExtrudeGeometry(s, {depth: zb - za, bevelEnabled: false, curveSegments: 1});
		g.translate(0, 0, za);
		return worldUV(g, 1);
	}, [JSON.stringify(pts), za, zb]); // eslint-disable-line react-hooks/exhaustive-deps
	return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
};

type Hole = {a: number; b: number; y0: number; y1: number};

/**
 * Wall slab along z between x = xa (inside) and xb (outside face) with openings. Faces: outside skin, inside skin,
 * plaster reveals, and brick courses on the section face at z = 0.
 */
const SideWall: React.FC<{k: Kit; xa: number; xb: number; holes: Hole[]; right: boolean}> = ({k, xa, xb, holes, right}) => {
	const zs = [0, ...holes.flatMap((h) => [h.a, h.b]), -LEN].sort((p, q) => q - p);
	const outer = k.wall;
	const inner = k.wallIn;
	const mats = (zTop: number): THREE.Material[] => {
		const sec = zTop >= -0.0001 ? k.brick : k.wall;
		// +x, −x, +y, −y, +z, −z
		return right ? [outer, inner, k.wall, k.wall, sec, k.wall] : [inner, outer, k.wall, k.wall, sec, k.wall];
	};
	const parts: React.ReactNode[] = [];
	for (let i = 0; i < zs.length - 1; i++) {
		const z1 = zs[i];
		const z0 = zs[i + 1];
		if (z1 - z0 < 0.001) continue;
		const h = holes.find((o) => o.a <= z0 + 1e-4 && o.b >= z1 - 1e-4);
		if (h) {
			parts.push(<Box key={`b${i}`} min={[xa, 0, z0]} max={[xb, h.y0, z1]} mat={mats(z1)} />);
			parts.push(<Box key={`t${i}`} min={[xa, h.y1, z0]} max={[xb, WALL_TOP, z1]} mat={mats(z1)} />);
		} else parts.push(<Box key={`f${i}`} min={[xa, 0, z0]} max={[xb, WALL_TOP, z1]} mat={mats(z1)} />);
	}
	return <>{parts}</>;
};

// ---------------------------------------------------------------------------
// Exit door
// ---------------------------------------------------------------------------

export const ARAH = ['luar', 'dalam'] as const;
export const SOROT = ['none', 'pintu', 'palang'] as const;

const KF = 0.05; // kusen face
const LTH = 0.045; // leaf thickness
const LEAF_W = (EXIT.w - 2 * KF) / 2 - 0.004;
const LEAF_H = EXIT.h - KF - 0.012;

/** One leaf in leaf space: hinge edge at X = 0, leaf along +X, outside face at Z = z1 (+Z = outside of the hall). */
const ExitLeaf: React.FC<{k: Kit; wood: THREE.Material; bar: THREE.Material; z0: number; panic: boolean; press: number}> = ({k, wood, bar, z0, panic, press}) => {
	const z1 = z0 + LTH;
	const W = LEAF_W;
	const st = 0.12;
	return (
		<group>
			{/* stiles + rails, the vision panel between */}
			<Box min={[0, 0.01, z0]} max={[W, LEAF_H, z1]} mat={wood} />
			<Box min={[st + 0.12, 1.3, z0 - 0.002]} max={[W - st - 0.12, LEAF_H - 0.25, z1 + 0.002]} mat={k.glass} />
			<Box min={[st + 0.105, 1.285, z1]} max={[W - st - 0.105, 1.3, z1 + 0.006]} mat={k.kusen} />
			<Box min={[st + 0.105, LEAF_H - 0.25, z1]} max={[W - st - 0.105, LEAF_H - 0.235, z1 + 0.006]} mat={k.kusen} />
			{/* kick plates */}
			<Box min={[0.02, 0.03, z1]} max={[W - 0.02, 0.28, z1 + 0.002]} mat={k.steel} />
			<Box min={[0.02, 0.03, z0 - 0.002]} max={[W - 0.02, 0.28, z0]} mat={k.steel} />
			{/* hinges on the hinge edge (knuckles on the swing side are added by the caller's side) */}
			{[0.25, 1.15, LEAF_H - 0.3].map((y) => (
				<mesh key={y} position={[-0.003, y + 0.05, z1 + 0.004]} material={k.steel} castShadow>
					<cylinderGeometry args={[0.008, 0.008, 0.11, 14]} />
				</mesh>
			))}
			{/* outside: pull handle */}
			<Rod a={[W - 0.11, 0.85, z1 + 0.05]} b={[W - 0.11, 1.35, z1 + 0.05]} r={0.012} mat={k.steel} />
			<Rod a={[W - 0.11, 0.9, z1]} b={[W - 0.11, 0.9, z1 + 0.05]} r={0.009} mat={k.steel} />
			<Rod a={[W - 0.11, 1.3, z1]} b={[W - 0.11, 1.3, z1 + 0.05]} r={0.009} mat={k.steel} />
			{panic ? (
				<group>
					{/* panic bar on the inside face: housings + a push bar that travels towards the leaf */}
					<Box min={[0.08, 0.96, z0 - 0.075]} max={[0.17, 1.08, z0]} mat={k.steelPaint} />
					<Box min={[W - 0.16, 0.95, z0 - 0.08]} max={[W - 0.03, 1.09, z0]} mat={k.steelPaint} />
					<Box min={[0.15, 0.995, z0 - 0.07 + press * 0.03]} max={[W - 0.15, 1.045, z0 - 0.035 + press * 0.03]} mat={bar} />
				</group>
			) : (
				<>
					<Rod a={[W - 0.11, 0.85, z0 - 0.05]} b={[W - 0.11, 1.35, z0 - 0.05]} r={0.012} mat={k.steel} />
					<Rod a={[W - 0.11, 0.9, z0]} b={[W - 0.11, 0.9, z0 - 0.05]} r={0.009} mat={k.steel} />
					<Rod a={[W - 0.11, 1.3, z0]} b={[W - 0.11, 1.3, z0 - 0.05]} r={0.009} mat={k.steel} />
				</>
			)}
		</group>
	);
};

const ExitDoor: React.FC<{k: Kit; arah: (typeof ARAH)[number]; buka: number; press: number; sorot: (typeof SOROT)[number]; warna: string; glowK: number; busur: number; busurWarna: string}> = ({
	k,
	arah,
	buka,
	press,
	sorot,
	warna,
	glowK,
	busur,
	busurWarna,
}) => {
	const out = arah === 'luar';
	const s = out ? 1 : -1;
	const wood = useGlow(k.doorWood, warna, sorot === 'pintu' ? glowK : 0);
	const bar = useGlow(k.steel, warna, sorot === 'palang' ? glowK : 0);
	const phi = smooth(clamp01(buka)) * (Math.PI / 2) * 0.95 * s;
	// pivot just proud of the face the leaves swing towards
	const px = out ? HW + 0.004 : XI - 0.004;
	const z0 = out ? -0.004 - LTH : 0.004; // leaf Z (outside = +Z) relative to the pivot
	const hz1 = EXIT.z1 - KF - 0.002;
	const hz0 = EXIT.z0 + KF + 0.002;
	const arcs = useMemo(() => {
		const mk = (hz: number, dir: number): V3[] => {
			const pts: V3[] = [];
			for (let i = 0; i <= 32; i++) {
				const a = (i / 32) * (Math.PI / 2) * clamp01(busur);
				pts.push([px + s * Math.sin(a) * LEAF_W, FL + 0.008, hz + dir * Math.cos(a) * LEAF_W]);
			}
			return pts;
		};
		return [mk(hz1, -1), mk(hz0, 1)];
	}, [busur, px, s, hz0, hz1]);
	return (
		<group>
			{/* kusen around the opening (sits in the wall), threshold */}
			<Box min={[XI, FL, EXIT.z1 - KF]} max={[HW, FL + EXIT.h, EXIT.z1]} mat={k.kusen} />
			<Box min={[XI, FL, EXIT.z0]} max={[HW, FL + EXIT.h, EXIT.z0 + KF]} mat={k.kusen} />
			<Box min={[XI, FL + EXIT.h - KF, EXIT.z0]} max={[HW, FL + EXIT.h, EXIT.z1]} mat={k.kusen} />
			<Box min={[XI, FL - 0.02, EXIT.z0]} max={[HW + 0.02, FL + 0.006, EXIT.z1]} mat={k.granite} />
			{/* leaf A hinged at the z1 side (front), leaf B at the z0 side (mirrored) */}
			<group position={[px, FL, hz1]} rotation={[0, Math.PI / 2 - phi, 0]}>
				<ExitLeaf k={k} wood={wood} bar={bar} z0={z0} panic={out} press={press} />
			</group>
			<group position={[px, FL, hz0]} rotation={[0, -Math.PI / 2 + phi, 0]}>
				<group scale={[1, 1, -1]}>
					<ExitLeaf k={k} wood={wood} bar={bar} z0={z0} panic={out} press={press} />
				</group>
			</group>
			{busur > 0.01 ? arcs.map((p, i) => <Line key={i} points={p} color={busurWarna} lineWidth={3} dashed dashSize={0.08} gapSize={0.05} />) : null}
			{/* lit KELUAR sign over the door, inside */}
			<Box min={[XI - 0.08, FL + EXIT.h + 0.2, EXIT.zc - 0.32]} max={[XI, FL + EXIT.h + 0.46, EXIT.zc + 0.32]} mat={k.plastic} />
			<mesh position={[XI - 0.081, FL + EXIT.h + 0.33, EXIT.zc]} rotation={[0, -Math.PI / 2, 0]} material={k.exit}>
				<planeGeometry args={[0.6, 0.225]} />
			</mesh>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Interior dressing
// ---------------------------------------------------------------------------

const CHAIR_ROWS = [-4.6, -5.55, -6.5, -7.45, -8.4, -9.35];
const CHAIR_XS = [-4.1, -3.5, -2.9, -2.3, -1.7, -1.1, 1.1, 1.7, 2.3, 2.9, 3.5, 4.1];

/** Covered banquet chairs (instanced), facing −z towards the pelaminan. */
const Chairs: React.FC<{k: Kit}> = ({k}) => {
	const parts = useMemo(() => {
		const spots: [number, number][] = [];
		for (const z of CHAIR_ROWS) for (const x of CHAIR_XS) spots.push([x, z]);
		const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, off: V3) => {
			const im = new THREE.InstancedMesh(geo, mat, spots.length);
			const m = new THREE.Matrix4();
			spots.forEach(([x, z], i) => {
				m.makeTranslation(x + off[0], FL + off[1], z + off[2]);
				im.setMatrixAt(i, m);
			});
			im.castShadow = true;
			im.receiveShadow = true;
			im.instanceMatrix.needsUpdate = true;
			return im;
		};
		return [
			mk(new THREE.BoxGeometry(0.46, 0.44, 0.46), k.cover, [0, 0.24, 0]), // skirted seat
			mk(new THREE.BoxGeometry(0.47, 0.06, 0.47), k.cover, [0, 0.48, 0]),
			mk(new THREE.BoxGeometry(0.44, 0.52, 0.07), k.cover, [0, 0.76, 0.2]), // back
			mk(new THREE.BoxGeometry(0.45, 0.09, 0.08), k.sash, [0, 0.7, 0.2]), // sash
			mk(new THREE.BoxGeometry(0.12, 0.14, 0.03), k.sash, [0, 0.66, 0.25]), // bow
		];
	}, [k]);
	return (
		<>
			{parts.map((p, i) => (
				<primitive key={i} object={p} />
			))}
		</>
	);
};

const FlowerBall: React.FC<{k: Kit; at: V3; r: number; seed: number}> = ({k, at, r, seed}) => {
	const blooms = useMemo(() => {
		const rnd = mulberry32(seed);
		return Array.from({length: 26}, () => {
			const u = rnd() * Math.PI * 2;
			const v = Math.acos(2 * rnd() - 1) * 0.75;
			return {p: [Math.sin(v) * Math.cos(u) * r, Math.cos(v) * r * 0.85, Math.sin(v) * Math.sin(u) * r] as V3, s: 0.05 + rnd() * 0.04, c: rnd()};
		});
	}, [r, seed]);
	return (
		<group position={at}>
			<mesh material={k.leaf} castShadow>
				<sphereGeometry args={[r * 0.92, 14, 10]} />
			</mesh>
			{blooms.map((b, i) => (
				<mesh key={i} position={b.p} material={b.c < 0.45 ? k.flowerW : b.c < 0.8 ? k.flowerP : k.flowerR}>
					<sphereGeometry args={[b.s, 8, 6]} />
				</mesh>
			))}
		</group>
	);
};

const Pelaminan: React.FC<{k: Kit}> = ({k}) => {
	const z0 = ZI;
	const zf = -11.5;
	const top = FL + 0.4;
	return (
		<group>
			{/* platform with cream carpet + front steps */}
			<Box min={[-3.6, FL, z0]} max={[3.6, top, zf]} mat={k.backdrop} />
			<Box min={[-3.6, top, z0]} max={[3.6, top + 0.01, zf]} mat={k.cream} />
			<Box min={[-0.9, FL, zf]} max={[0.9, FL + 0.2, zf + 0.35]} mat={k.cream} />
			<Box min={[-3.62, top - 0.05, zf - 0.02]} max={[3.62, top + 0.012, zf + 0.01]} mat={k.gold} />
			{/* carved backdrop: centre panel with arch + two angled wings, gold frames */}
			<Box min={[-1.7, top, z0 + 0.05]} max={[1.7, top + 3.0, z0 + 0.15]} mat={k.backdrop} />
			<mesh position={[0, top + 3.0, z0 + 0.1]} material={k.backdrop}>
				<cylinderGeometry args={[1.7, 1.7, 0.1, 32, 1, false, -Math.PI / 2, Math.PI]} />
			</mesh>
			<mesh position={[0, top + 3.0, z0 + 0.16]} rotation={[Math.PI / 2, 0, 0]} material={k.gold}>
				<torusGeometry args={[1.55, 0.03, 8, 40, Math.PI]} />
			</mesh>
			{[-1, 1].map((sd) => (
				<group key={sd}>
					<Box min={[sd > 0 ? 1.55 : -1.62, top, z0 + 0.15]} max={[sd > 0 ? 1.62 : -1.55, top + 3.0, z0 + 0.19]} mat={k.gold} />
					<group position={[sd * 1.75, top, z0 + 0.15]} rotation={[0, -sd * 0.55, 0]}>
						<Box min={[sd > 0 ? 0 : -1.6, 0, 0]} max={[sd > 0 ? 1.6 : 0, 2.5, 0.1]} mat={k.backdrop} />
						{[0.3, 0.9, 1.5, 2.1].map((y) => (
							<Box key={y} min={[sd > 0 ? 0.15 : -1.45, y, 0.1]} max={[sd > 0 ? 1.45 : -0.15, y + 0.03, 0.13]} mat={k.gold} />
						))}
					</group>
				</group>
			))}
			{/* loveseat for the couple + parents' chairs */}
			<group position={[0, top, -12.7]}>
				<Box min={[-0.9, 0, -0.3]} max={[0.9, 0.42, 0.3]} mat={k.cream} />
				<Box min={[-0.95, 0.42, -0.36]} max={[0.95, 1.15, -0.22]} mat={k.gold} />
				<Box min={[-0.88, 0.45, -0.3]} max={[0.88, 1.08, -0.2]} mat={k.cream} />
				<Box min={[-1.0, 0, -0.3]} max={[-0.85, 0.7, 0.3]} mat={k.gold} />
				<Box min={[0.85, 0, -0.3]} max={[1.0, 0.7, 0.3]} mat={k.gold} />
			</group>
			{[-2.5, 2.5].map((x) => (
				<group key={x} position={[x, top, -12.4]}>
					<Box min={[-0.32, 0, -0.25]} max={[0.32, 0.45, 0.25]} mat={k.cream} />
					<Box min={[-0.34, 0.45, -0.3]} max={[0.34, 1.05, -0.2]} mat={k.gold} />
				</group>
			))}
			{/* flower stands + standing lamps */}
			{[-3.2, -1.95, 1.95, 3.2].map((x, i) => (
				<group key={x}>
					<Rod a={[x, top, -11.8]} b={[x, top + 1.1, -11.8]} r={0.03} mat={k.gold} />
					<FlowerBall k={k} at={[x, top + 1.3, -11.8]} r={0.26} seed={i + 3} />
				</group>
			))}
			{[-3.4, 3.4].map((x) => (
				<group key={x}>
					<Rod a={[x, top, -13.1]} b={[x, top + 2.0, -13.1]} r={0.025} mat={k.gold} />
					<mesh position={[x, top + 2.12, -13.1]} material={k.bulb}>
						<sphereGeometry args={[0.13, 16, 12]} />
					</mesh>
				</group>
			))}
		</group>
	);
};

const Buffet: React.FC<{k: Kit}> = ({k}) => (
	<group>
		{[
			[-2.4, -0.9],
			[-3.9, -2.4],
		].map(([za, zb]) => (
			<group key={za}>
				<Box min={[-XI + 0.12, FL, za]} max={[-XI + 0.82, FL + 0.74, zb]} mat={k.cover} />
				<Box min={[-XI + 0.1, FL + 0.74, za - 0.02]} max={[-XI + 0.84, FL + 0.76, zb + 0.02]} mat={k.sash} />
				{[0.3, 0.75, 1.2].map((dz) => (
					<group key={dz} position={[-XI + 0.47, FL + 0.76, za + dz]}>
						<Box min={[-0.2, 0, -0.16]} max={[0.2, 0.1, 0.16]} mat={k.steel} />
						<mesh position={[0, 0.1, 0]} rotation={[0, 0, Math.PI / 2]} material={k.steel}>
							<cylinderGeometry args={[0.15, 0.15, 0.38, 20, 1, false, 0, Math.PI]} />
						</mesh>
					</group>
				))}
			</group>
		))}
	</group>
);

const Chandelier: React.FC<{k: Kit; at: V3}> = ({k, at}) => {
	const drops = useMemo(() => {
		const out: {p: V3; s: number}[] = [];
		for (const [r, y, n] of [
			[0.5, -0.1, 14],
			[0.34, 0.15, 10],
			[0.18, 0.35, 7],
		] as [number, number, number][])
			for (let i = 0; i < n; i++) out.push({p: [Math.cos((i / n) * Math.PI * 2) * r, y - (i % 2) * 0.07, Math.sin((i / n) * Math.PI * 2) * r], s: 0.035});
		return out;
	}, []);
	return (
		<group position={at}>
			<Rod a={[0, 0.5, 0]} b={[0, 1.2, 0]} r={0.012} mat={k.gold} />
			{[0.5, 0.34, 0.18].map((r, i) => (
				<mesh key={r} position={[0, [-0.05, 0.2, 0.4][i], 0]} rotation={[Math.PI / 2, 0, 0]} material={k.gold}>
					<torusGeometry args={[r, 0.012, 6, 32]} />
				</mesh>
			))}
			{drops.map((d, i) => (
				<mesh key={i} position={d.p} material={k.crystal}>
					<octahedronGeometry args={[d.s, 0]} />
				</mesh>
			))}
			<mesh position={[0, 0.05, 0]} material={k.bulb}>
				<sphereGeometry args={[0.12, 14, 10]} />
			</mesh>
		</group>
	);
};

/** Fabric swags from the ceiling centre line down to the side walls. */
const Drapes: React.FC<{k: Kit}> = ({k}) => {
	const geos = useMemo(() => {
		const out: THREE.BufferGeometry[] = [];
		for (const z of [-5.6, -9.0]) {
			for (const sd of [-1, 1]) {
				const pts: THREE.Vector3[] = [];
				for (let i = 0; i <= 16; i++) {
					const u = i / 16;
					const x = sd * u * (XI - 0.1);
					pts.push(new THREE.Vector3(x, PLAFON_Y - 0.05 - Math.sin(u * Math.PI) * 0.55 - u * 0.4, z));
				}
				const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.22, 10, false);
				g.scale(1, 0.3, 1);
				out.push(g);
			}
		}
		return out;
	}, []);
	return (
		<>
			{geos.map((g, i) => (
				<mesh key={i} geometry={g} material={k.drape} position={[0, i % 2 ? 0 : 0, 0]} castShadow />
			))}
		</>
	);
};

// ---------------------------------------------------------------------------
// Roof
// ---------------------------------------------------------------------------

const Roof: React.FC<{k: Kit}> = ({k}) => {
	const slope = 1 / Math.cos(PITCH);
	const half = (HW + OVER) * slope;
	const yEave = ROOF_Y(HW + OVER);
	return (
		<group>
			{/* portal trusses (front one shows in the cut) */}
			{[-0.3, -4.8, -9.3, -13.7].map((z) => (
				<group key={z}>
					{[-1, 1].map((sd) => (
						<Rod key={sd} a={[sd * (XI - 0.05), WALL_TOP, z]} b={[0, ROOF_Y(0) - 0.12, z]} r={0.09} mat={k.steelPaint} seg={4} />
					))}
					<Rod a={[-XI + 0.05, WALL_TOP + 0.05, z]} b={[XI - 0.05, WALL_TOP + 0.05, z]} r={0.05} mat={k.steelPaint} seg={4} />
					{[-3.6, -1.8, 0, 1.8, 3.6].map((x) => (
						<Rod key={x} a={[x, WALL_TOP + 0.05, z]} b={[x, ROOF_Y(x) - 0.14, z]} r={0.03} mat={k.steelPaint} seg={4} />
					))}
				</group>
			))}
			{/* gording along z */}
			{[-1, 1].flatMap((sd) =>
				[0.4, 1.6, 2.8, 4.0, 5.2, 6.3].map((u) => {
					const x = sd * u;
					return <Box key={`${sd}${u}`} min={[x - 0.04, ROOF_Y(x) - 0.12, -LEN - 0.3]} max={[x + 0.04, ROOF_Y(x) - 0.02, 0]} mat={k.steelPaint} />;
				}),
			)}
			{/* zincalume sheets, ribs along the slope */}
			{[-1, 1].map((sd) => (
				<group key={sd} position={[sd * ((HW + OVER) / 2), (ROOF_Y(0) + yEave) / 2, -LEN / 2 - 0.15]} rotation={[0, 0, -sd * PITCH]}>
					<Box min={[-half / 2, 0, -LEN / 2 - 0.15]} max={[half / 2, 0.025, LEN / 2 + 0.15]} mat={[k.roof, k.roof, k.roof, k.roofUnder, k.roofUnder, k.roof]} />
				</group>
			))}
			{/* ridge cap */}
			<Box min={[-0.18, ROOF_Y(0) + 0.0, -LEN - 0.3]} max={[0.18, ROOF_Y(0) + 0.06, 0]} mat={k.roof} />
			{/* gutters */}
			{[-1, 1].map((sd) => (
				<Box key={sd} min={[sd * (HW + OVER) - 0.07, yEave - 0.16, -LEN - 0.3]} max={[sd * (HW + OVER) + 0.07, yEave - 0.04, 0]} mat={k.gutter} />
			))}
			{/* back gable */}
			<Prism
				pts={[
					[-HW, WALL_TOP],
					[HW, WALL_TOP],
					[0, ROOF_Y(0) - 0.05],
				]}
				za={-LEN}
				zb={ZI}
				mat={k.wall}
			/>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Hall
// ---------------------------------------------------------------------------

export type GedungAulaProps = {
	arah?: (typeof ARAH)[number];
	/** Both exit leaves, 0 = shut, 1 = open 90°. */
	buka?: number;
	/** Panic bar pressed (arah 'luar' only). */
	palangTekan?: number;
	sorot?: (typeof SOROT)[number];
	sorotWarna?: string;
	sorotK?: number;
	busur?: number;
	busurWarna?: string;
	/** Warm point lights inside. */
	lampu?: boolean;
	/** Janur kuning + papan bunga outside the exit. */
	janur?: boolean;
};

export const GedungAula: React.FC<GedungAulaProps> = ({
	arah = 'luar',
	buka = 0,
	palangTekan = 0,
	sorot = 'none',
	sorotWarna = '#2BB673',
	sorotK = 1,
	busur = 0,
	busurWarna = '#2BB673',
	lampu = true,
	janur = true,
}) => {
	const k = useKit();
	const rightHoles: Hole[] = [{a: EXIT.z0, b: EXIT.z1, y0: FL, y1: FL + EXIT.h}, ...WIN_R.map((z) => ({a: z - WIN.w / 2, b: z + WIN.w / 2, y0: WIN.y0, y1: WIN.y1}))];
	const leftHoles: Hole[] = WIN_L.map((z) => ({a: z - WIN.w / 2, b: z + WIN.w / 2, y0: WIN.y0, y1: WIN.y1}));
	const downlights = useMemo(() => {
		const out: V3[] = [];
		for (let x = -4; x <= 4.01; x += 2) for (let z = -1.6; z > -13; z -= 2.2) out.push([x, PLAFON_Y - 0.006, z]);
		return out;
	}, []);
	return (
		<group>
			<Roof k={k} />
			{/* slab + keramik (section shows concrete) */}
			<Box min={[-HW, 0, -LEN]} max={[HW, FL - 0.012, 0]} mat={[k.concrete, k.concrete, k.concrete, k.concrete, k.concreteCut, k.concrete]} />
			<Box min={[-XI, FL - 0.012, ZI]} max={[XI, FL, 0]} mat={k.keramik} shadow={false} />
			{/* walls */}
			<SideWall k={k} xa={XI} xb={HW} holes={rightHoles} right />
			<SideWall k={k} xa={-HW} xb={-XI} holes={leftHoles} right={false} />
			<Box min={[-HW, 0, -LEN]} max={[HW, WALL_TOP, ZI]} mat={[k.wall, k.wall, k.wall, k.wall, k.wallIn, k.wall]} />
			{/* exterior plinth band + pilasters + accent band under the eaves */}
			{[-1, 1].map((sd) => (
				<group key={sd}>
					<Box min={[sd > 0 ? HW : -HW - 0.02, 0, -LEN]} max={[sd > 0 ? HW + 0.02 : -HW, FL + 0.35, 0]} mat={k.wallAccent} />
					{[-5.05, -7.95, -10.7, -13.65].map((z) => (
						<Box key={z} min={[sd > 0 ? HW : -HW - 0.1, 0, z - 0.2]} max={[sd > 0 ? HW + 0.1 : -HW, WALL_TOP, z + 0.2]} mat={k.wall} />
					))}
					<Box min={[sd > 0 ? HW : -HW - 0.05, WALL_TOP - 0.35, -LEN]} max={[sd > 0 ? HW + 0.05 : -HW, WALL_TOP, 0]} mat={k.wallAccent} />
				</group>
			))}
			{/* windows: kusen, glass, sill */}
			{[...WIN_R.map((z) => [1, z]), ...WIN_L.map((z) => [-1, z])].map(([sd, z]) => {
				const xa = sd > 0 ? XI : -HW;
				const xb = sd > 0 ? HW : -XI;
				return (
					<group key={`${sd}${z}`}>
						<Box min={[xa, WIN.y0, z - WIN.w / 2]} max={[xb, WIN.y0 + 0.06, z + WIN.w / 2]} mat={k.kusen} />
						<Box min={[xa, WIN.y1 - 0.06, z - WIN.w / 2]} max={[xb, WIN.y1, z + WIN.w / 2]} mat={k.kusen} />
						<Box min={[xa, WIN.y0, z - WIN.w / 2]} max={[xb, WIN.y1, z - WIN.w / 2 + 0.06]} mat={k.kusen} />
						<Box min={[xa, WIN.y0, z + WIN.w / 2 - 0.06]} max={[xb, WIN.y1, z + WIN.w / 2]} mat={k.kusen} />
						<Box min={[xa, WIN.y0, z - 0.03]} max={[xb, WIN.y1, z + 0.03]} mat={k.kusen} />
						<Box min={[xa, WIN.y0 + 1.6, z - WIN.w / 2]} max={[xb, WIN.y0 + 1.66, z + WIN.w / 2]} mat={k.kusen} />
						<Box min={[(xa + xb) / 2 - 0.004, WIN.y0 + 0.06, z - WIN.w / 2 + 0.06]} max={[(xa + xb) / 2 + 0.004, WIN.y1 - 0.06, z + WIN.w / 2 - 0.06]} mat={k.glass} shadow={false} />
						<Box min={[sd > 0 ? HW : -HW - 0.07, WIN.y0 - 0.05, z - WIN.w / 2 - 0.05]} max={[sd > 0 ? HW + 0.07 : -HW, WIN.y0, z + WIN.w / 2 + 0.05]} mat={k.concrete} />
					</group>
				);
			})}
			{/* wainscot + chair rail inside */}
			{[-1, 1].map((sd) => {
				const x = sd * XI;
				const segs = sd > 0 ? [[-LEN + WT, EXIT.z0 - 0.05], [EXIT.z1 + 0.05, 0]] : [[-LEN + WT, -0.0]];
				return segs.map(([za, zb]) => (
					<group key={`${sd}${za}`}>
						<Box min={[sd > 0 ? x - 0.015 : x, FL, za]} max={[sd > 0 ? x : x + 0.015, FL + 1.1, zb]} mat={k.wainscot} />
						<Box min={[sd > 0 ? x - 0.03 : x, FL + 1.1, za]} max={[sd > 0 ? x : x + 0.03, FL + 1.15, zb]} mat={k.wainscot} />
					</group>
				));
			})}
			{/* plafon + cornice + downlights */}
			<Box min={[-XI, PLAFON_Y, ZI]} max={[XI, PLAFON_Y + 0.012, 0]} mat={[k.gypsum, k.gypsum, k.gypsum, k.gypsum, k.wallIn, k.gypsum]} />
			{[-1, 1].map((sd) => (
				<Box key={sd} min={[sd > 0 ? XI - 0.08 : -XI, PLAFON_Y - 0.1, ZI]} max={[sd > 0 ? XI : -XI + 0.08, PLAFON_Y, 0]} mat={k.gypsum} />
			))}
			{downlights.map((p, i) => (
				<mesh key={i} position={p} rotation={[Math.PI / 2, 0, 0]} material={k.bulb}>
					<circleGeometry args={[0.07, 16]} />
				</mesh>
			))}
			<Drapes k={k} />
			{[-3.4, -7.2, -10.6].map((z) => (
				<Chandelier key={z} k={k} at={[0, PLAFON_Y - 1.2, z]} />
			))}
			{/* carpet aisle with gold borders */}
			<Box min={[-0.75, FL, -11.15]} max={[0.75, FL + 0.008, -0.5]} mat={k.carpet} shadow={false} />
			{[-0.78, 0.72].map((x) => (
				<Box key={x} min={[x, FL, -11.15]} max={[x + 0.06, FL + 0.009, -0.5]} mat={k.sash} shadow={false} />
			))}
			<Chairs k={k} />
			<Buffet k={k} />
			<Pelaminan k={k} />
			{/* speakers on stands */}
			{[-4.7, 4.7].map((x) => (
				<group key={x}>
					<Rod a={[x, FL, -10.9]} b={[x, FL + 1.5, -10.9]} r={0.02} mat={k.steelPaint} />
					<Box min={[x - 0.2, FL + 1.5, -11.05]} max={[x + 0.2, FL + 2.1, -10.75]} mat={k.speaker} />
				</group>
			))}
			<ExitDoor k={k} arah={arah} buka={buka} press={clamp01(palangTekan)} sorot={sorot} warna={sorotWarna} glowK={clamp01(sorotK)} busur={busur} busurWarna={busurWarna} />
			{/* outside the exit: steps, canopy, letters */}
			<Box min={[HW, 0, EXIT.z0 - 0.5]} max={[HW + 1.2, FL - 0.15, EXIT.z1 + 0.5]} mat={k.granite} />
			<Box min={[HW, 0, EXIT.z0 - 0.5]} max={[HW + 0.6, FL, EXIT.z1 + 0.5]} mat={k.granite} />
			<Box min={[HW, FL + 2.75, EXIT.z0 - 0.7]} max={[HW + 1.4, FL + 2.9, EXIT.z1 + 0.7]} mat={k.concrete} />
			<Box min={[HW + 1.35, FL + 2.68, EXIT.z0 - 0.7]} max={[HW + 1.4, FL + 2.9, EXIT.z1 + 0.7]} mat={k.wallAccent} />
			<mesh position={[HW + 0.03, FL + 3.35, -2.45]} rotation={[0, Math.PI / 2, 0]} material={k.sign}>
				<planeGeometry args={[4.0, 0.5]} />
			</mesh>
			{janur ? <Janur k={k} /> : null}
			{lampu ? (
				<>
					{[-2.2, -6.6, -11].map((z) => (
						<pointLight key={z} position={[0, PLAFON_Y - 0.6, z]} intensity={6} distance={9} decay={1.6} color="#FFE6B8" />
					))}
				</>
			) : null}
		</group>
	);
};

/** Janur kuning (penjor): tall bamboo poles either side of the exit whose tips arch over towards the yard, hung with janur strips and a tassel, and a papan bunga. */
const JX = HW + 2.1;
const JZ = [EXIT.z1 + 0.9, EXIT.z0 - 0.9];
const tipAt = (u: number): [number, number] => [JX + Math.sin(u * Math.PI * 0.62) * 1.25, 4.2 + Math.sin(u * Math.PI * 0.75) * 0.35 - u * u * 1.5];
const Janur: React.FC<{k: Kit}> = ({k}) => {
	const geos = useMemo(() => {
		const out: {g: THREE.BufferGeometry; dark: boolean; bamboo?: boolean}[] = [];
		for (const z of JZ) {
			const pts: THREE.Vector3[] = [];
			for (let i = 0; i <= 14; i++) {
				const [x, y] = tipAt(i / 14);
				pts.push(new THREE.Vector3(x, y, z));
			}
			out.push({g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.03, 6, false), dark: false, bamboo: true});
			const rnd = mulberry32(Math.round(-z * 10));
			// woven janur frills along the arch + long hanging strips
			for (let i = 0; i < 40; i++) {
				const u = 0.05 + (i / 40) * 0.95;
				const [x, y] = tipAt(u);
				const len = (i % 2 ? 0.25 : 0.55) + rnd() * 0.45;
				const g = new THREE.PlaneGeometry(0.045, len);
				g.translate(0, -len / 2, 0);
				g.rotateZ((rnd() - 0.5) * 0.35);
				g.rotateY(rnd() * Math.PI);
				g.translate(x, y, z + (rnd() - 0.5) * 0.1);
				out.push({g, dark: i % 4 === 0});
			}
			// the sampian tassel at the tip
			const [tx, ty] = tipAt(1);
			for (let i = 0; i < 10; i++) {
				const len = 0.5 + rnd() * 0.3;
				const g = new THREE.PlaneGeometry(0.07, len);
				g.translate(0, -len / 2, 0);
				g.rotateY((i / 10) * Math.PI);
				g.translate(tx, ty, z);
				out.push({g, dark: i % 3 === 0});
			}
		}
		return out;
	}, []);
	return (
		<group>
			{JZ.map((z) => (
				<Rod key={z} a={[JX, 0, z]} b={[JX, 4.2, z]} r={0.045} r2={0.034} mat={k.bamboo} />
			))}
			{geos.map((x, i) => (
				<mesh key={i} geometry={x.g} material={x.bamboo ? k.bamboo : x.dark ? k.janurDark : k.janur} castShadow />
			))}
			{/* papan bunga on two legs, facing the yard */}
			<group position={[HW + 3.2, 0, EXIT.z0 - 2.4]} rotation={[0, Math.PI / 2 - 0.35, 0]}>
				<Rod a={[-0.95, 0, 0]} b={[-0.95, 1.1, 0]} r={0.025} mat={k.bamboo} />
				<Rod a={[0.95, 0, 0]} b={[0.95, 1.1, 0]} r={0.025} mat={k.bamboo} />
				<Box min={[-1.1, 1.0, -0.03]} max={[1.1, 2.3, 0]} mat={k.cover} />
				<mesh position={[0, 1.65, 0.002]} material={k.board}>
					<planeGeometry args={[2.16, 1.26]} />
				</mesh>
			</group>
		</group>
	);
};
