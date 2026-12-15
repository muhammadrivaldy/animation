/**
 * main-house v5 — the hero house of the caritukang videos, rebuilt close to realistic.
 *
 * v5: prop `atap` adds the wrong 'terbalik' (butterfly) roof that drains into a box talang in the middle of the house
 *     (raised side walls, V back gable, inverted kuda-kuda; `talangAir` fills that talang). Default 'pelana' = v4.
 * v4: the throw pillows sit in front of the back cushions (v3 buried them inside), and the bubungan stops flush with the last genteng at the back (v3 ran one ridge tile, 38 cm,
 * past the roof) and the courses now reach the back verge board (v3 left a 9 cm gap).
 * v3: realistic rebuild of v2.
 *
 * Same footprint, coordinates, section plane (z = 0), props, animations and exports as v2, but:
 * - physically based materials (MeshStandard/Physical) lit by the stage lights plus a procedural
 *   room environment (reflections on glass, keramik, metal, varnished wood); no ink outlines;
 * - procedural texture maps with bump + roughness: sand-finish plaster, brick courses with mortar
 *   in the cut walls (plaster skins on both sides), aggregate concrete, 40×40 glossy keramik with
 *   grout, sawn timber grain, batu alam plinth, lambersering soffit, gypsum board seams, fabric weave;
 * - real geometry: every clay genteng is a curved tile laid course by course with a lap and colour
 *   variation, half-round bubungan on a mortar bed, fascia + PVC gutters + downpipes, a concrete
 *   luifel, kusen kayu with casement sashes, glass, louvred bovenlicht and teralis, a raised-panel
 *   door with lever handles and hinges, an AC outdoor unit with fan guard and insulated pipes;
 * - furnished interior: upholstered sofa + armchair with cushions, coffee table with mug and vase,
 *   open bookshelf, rug, framed painting, wall clock, pleated curtains, fiddle-leaf fig, table lamp,
 *   cornice, keramik skirting, switch and socket.
 * Built in house-local coordinates; the caller applies the tilt/settlement matrix.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Line, RoundedBox} from '@react-three/drei';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {type V3, worldUV} from '../lib/geometry';
import {mulberry32} from '../lib/textures';
import {Block} from '../lib/primitives';
import {HOUSE, ROOF} from '../layout';
import type {WM} from '../mats';

// ---------------------------------------------------------------------------
// Dimensions (identical to v2)
// ---------------------------------------------------------------------------

const {x0, x1, z0, wallT: T, wallTop: WT, slab: SLAB} = HOUSE;
const FL = SLAB + HOUSE.keramik; // finished floor
const TAN = Math.tan(ROOF.pitch);
const TIE = WT + 0.12; // top of the truss tie beam
/** Top of the kuda-kuda top chord (and the roof line extended past the walls). */
const yc = (x: number) => TIE + (x1 - Math.abs(x)) * TAN;
const yl = yc;
const G_H = 0.12; // gording height
const U_H = 0.07; // usuk
const R_H = 0.03; // reng
const TILE = 0.06;
const TILE_BASE = G_H + U_H + R_H;
const EAVE = x1 + ROOF.over;
const ZB = z0 - 0.45; // roof back overhang
export const ROOF_TOP = (x: number) => yc(x) + TILE_BASE + TILE;
const BOV = 0.24; // bovenlicht (louvred vent) above each window
const PLINTH = 0.55; // batu alam band height
const SOFFIT_Y = yl(EAVE) + 0.03;

export const DOOR = {z0: -2.4, z1: -1.4, y1: FL + 2.1};
export const WIN_R = {z0: -4.9, z1: -3.5, y0: 1.0, y1: 2.2};
export const WIN_B = {x0: 0.45, x1: 1.75, y0: 1.0, y1: 2.2};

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
	planks: () =>
		family('planks', 61, 512, 1, (a, b, r, rnd, S) => {
			const BW = S / 10;
			for (let i = 0; i < 10; i++) {
				a.fillStyle = gray(190 + rnd() * 40);
				a.fillRect(i * BW, 0, BW, S);
				for (let l = 0; l < 14; l++) {
					a.globalAlpha = 0.25;
					a.strokeStyle = gray(120 + rnd() * 60);
					a.lineWidth = 0.6 + rnd() * 1.5;
					const x = i * BW + rnd() * BW;
					a.beginPath();
					a.moveTo(x, 0);
					a.bezierCurveTo(x + (rnd() - 0.5) * 8, S * 0.3, x + (rnd() - 0.5) * 8, S * 0.7, x, S);
					a.stroke();
					a.globalAlpha = 1;
				}
				a.fillStyle = 'rgba(40,25,10,0.55)';
				a.fillRect(i * BW, 0, 2.5, S);
				b.fillStyle = gray(30);
				b.fillRect(i * BW, 0, 3, S);
			}
			r.fillStyle = gray(200);
			r.fillRect(0, 0, S, S);
		}),
	/** Batu alam (split-face stone strips), 1 m. */
	stone: () =>
		family('stone', 71, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#3B3833';
			a.fillRect(0, 0, S, S);
			b.fillStyle = gray(25);
			b.fillRect(0, 0, S, S);
			let y = 0;
			while (y < S) {
				const h = Math.min(S - y, 34 + Math.floor(rnd() * 46));
				let x = -rnd() * 80;
				while (x < S) {
					const w = 50 + rnd() * 140;
					const col = pick(rnd, ['#8A8378', '#9B9184', '#6E685F', '#A79C8B', '#7C7468', '#5F5A53', '#B0A592', '#857B6C']);
					const J = 2.5;
					a.save();
					a.beginPath();
					a.rect(x + J, y + J, w - 2 * J, h - 2 * J);
					a.clip();
					a.fillStyle = col;
					a.fillRect(x, y, w, h);
					blobs(a, rnd, S, 3, 8, 26, () => pick(rnd, ['#4F4A43', '#B8AE9C', '#6C6458']), 0.35, 6);
					specks(a, rnd, S, 120, 1, 3, () => pick(rnd, ['#3C3833', '#CFC6B6', '#2E2B27']), 0.3);
					a.restore();
					b.fillStyle = gray(140 + rnd() * 80);
					b.fillRect(x + J, y + J, w - 2 * J, h - 2 * J);
					x += w;
				}
				y += h;
			}
			specks(b, rnd, S, 20000, 1, 3, () => gray(rnd() * 255), 0.3);
			r.fillStyle = gray(235);
			r.fillRect(0, 0, S, S);
		}),
	/** Gypsum board 1.2 m with taped seams on the edges. */
	gypsum: () =>
		family('gypsum', 81, 512, 1.2, (a, b, r, rnd, S) => {
			a.fillStyle = '#F6F6F4';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 20, 30, 90, () => pick(rnd, ['#EFEFEC', '#FBFBFA']), 0.5, 20);
			a.fillStyle = '#D9D8D2';
			a.fillRect(0, 0, S, 1.6);
			a.fillRect(0, 0, 1.6, S);
			b.fillStyle = gray(40);
			b.fillRect(0, 0, S, 2);
			b.fillRect(0, 0, 2, S);
		}),
	/** Woven upholstery, 0.2 m. */
	fabric: () =>
		family('fabric', 91, 256, 0.18, (a, b, r, rnd, S) => {
			a.fillStyle = '#DADADA';
			a.fillRect(0, 0, S, S);
			for (let i = 0; i < S; i += 4) {
				for (const [c, v1, v2] of [
					[a, 200, 235],
					[b, 90, 190],
				] as [Ctx, number, number][]) {
					c.fillStyle = gray(i % 8 ? v1 : v2);
					c.fillRect(i, 0, 2, S);
					c.fillStyle = gray(i % 8 ? v2 : v1);
					c.globalAlpha = 0.5;
					c.fillRect(0, i, S, 2);
					c.globalAlpha = 1;
				}
			}
			specks(a, rnd, S, 3000, 1, 2, () => gray(170 + rnd() * 80), 0.3);
		}),
	/** Clay mottling for genteng, 0.3 m. */
	clay: () =>
		family('clay', 101, 256, 0.3, (a, b, r, rnd, S) => {
			a.fillStyle = '#E9E9E9';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 30, 8, 30, () => pick(rnd, ['#D4D4D4', '#F7F7F7', '#C6C6C6', '#DDDDDD']), 0.5, 7);
			specks(a, rnd, S, 2500, 1, 2, () => pick(rnd, ['#9A9A9A', '#FFFFFF', '#B5B5B5']), 0.35);
			specks(b, rnd, S, 9000, 1, 2, () => gray(rnd() * 255), 0.5);
			r.fillStyle = gray(220);
			r.fillRect(0, 0, S, S);
		}),
};

const TX2 = {
	/** Lawn: dense blades over soil, 1 m. */
	grass: () =>
		family('grass', 111, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#4E5E2C';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 40, 30, 90, () => pick(rnd, ['#5F7333', '#45552A', '#6E7D3A', '#57682F']), 0.6, 20);
			b.fillStyle = gray(60);
			b.fillRect(0, 0, S, S);
			a.lineCap = 'round';
			b.lineCap = 'round';
			for (let i = 0; i < 16000; i++) {
				const x = rnd() * S;
				const y = rnd() * S;
				const len = 4 + rnd() * 11;
				const ang = -Math.PI / 2 + (rnd() - 0.5) * 1.4;
				const ex = x + Math.cos(ang) * len;
				const ey = y + Math.sin(ang) * len;
				a.strokeStyle = pick(rnd, ['#6C8A3A', '#7E9B45', '#5B7632', '#8FA94F', '#4C6A2C', '#9AA85A', '#A59A5C']);
				a.lineWidth = 0.8 + rnd() * 1.2;
				a.beginPath();
				a.moveTo(x, y);
				a.lineTo(ex, ey);
				a.stroke();
				b.strokeStyle = gray(120 + rnd() * 135);
				b.lineWidth = 1;
				b.beginPath();
				b.moveTo(x, y);
				b.lineTo(ex, ey);
				b.stroke();
			}
		}),
	/** Cut soil: topsoil over clay with pebbles and roots, 1 m. */
	soil: () =>
		family('soil', 121, 512, 1, (a, b, r, rnd, S) => {
			const g = a.createLinearGradient(0, 0, 0, S);
			g.addColorStop(0, '#4A3A2A');
			g.addColorStop(0.45, '#5E4631');
			g.addColorStop(1, '#7A5A3C');
			a.fillStyle = g;
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 60, 10, 40, () => pick(rnd, ['#3E3124', '#6B5038', '#80623F', '#54402D']), 0.5, 8);
			specks(a, rnd, S, 9000, 1, 3, () => pick(rnd, ['#2E241A', '#6E5840', '#7A6248', '#3A2C20']), 0.35);
			for (let i = 0; i < 55; i++) {
				const x = rnd() * S;
				const y = rnd() * S;
				const rr = 2 + rnd() * 5;
				a.fillStyle = pick(rnd, ['#7D7466', '#8A8070', '#6A6258', '#5E554A']);
				a.beginPath();
				a.ellipse(x, y, rr, rr * 0.7, rnd() * 3, 0, Math.PI * 2);
				a.fill();
				b.fillStyle = gray(210);
				b.beginPath();
				b.ellipse(x, y, rr, rr * 0.7, 0, 0, Math.PI * 2);
				b.fill();
			}
			a.strokeStyle = 'rgba(40,28,18,0.5)';
			for (let i = 0; i < 25; i++) {
				a.lineWidth = 0.6 + rnd();
				a.beginPath();
				let x = rnd() * S;
				let y = rnd() * S * 0.35;
				a.moveTo(x, y);
				for (let k = 0; k < 6; k++) {
					x += (rnd() - 0.5) * 18;
					y += 6 + rnd() * 10;
					a.lineTo(x, y);
				}
				a.stroke();
			}
			specks(b, rnd, S, 20000, 1, 2, () => gray(rnd() * 255), 0.4);
		}),
	/** Kerikil (washed gravel) for the drip line, 0.5 m. */
	gravel: () =>
		family('gravel', 131, 512, 0.5, (a, b, r, rnd, S) => {
			a.fillStyle = '#5B564E';
			a.fillRect(0, 0, S, S);
			b.fillStyle = gray(20);
			b.fillRect(0, 0, S, S);
			for (let i = 0; i < 2600; i++) {
				const x = rnd() * S;
				const y = rnd() * S;
				const rr = 3 + rnd() * 7;
				const rot = rnd() * 3;
				const col = pick(rnd, ['#B8B2A6', '#9E978A', '#CFC9BD', '#8A8378', '#A79E8E', '#E0DBD0', '#7A746A']);
				const gr = a.createRadialGradient(x - rr * 0.3, y - rr * 0.3, 0, x, y, rr);
				gr.addColorStop(0, '#F2EEE6');
				gr.addColorStop(0.35, col);
				gr.addColorStop(1, '#4A463F');
				a.fillStyle = gr;
				a.beginPath();
				a.ellipse(x, y, rr, rr * 0.75, rot, 0, Math.PI * 2);
				a.fill();
				const gb = b.createRadialGradient(x, y, 0, x, y, rr);
				gb.addColorStop(0, gray(255));
				gb.addColorStop(1, gray(40));
				b.fillStyle = gb;
				b.beginPath();
				b.ellipse(x, y, rr, rr * 0.75, rot, 0, Math.PI * 2);
				b.fill();
			}
		}),
	/** Leaf clusters for shrubs, 0.4 m. */
	foliage: () =>
		family('foliage', 141, 256, 0.35, (a, b, r, rnd, S) => {
			a.fillStyle = '#5A5A5A';
			a.fillRect(0, 0, S, S);
			b.fillStyle = gray(30);
			b.fillRect(0, 0, S, S);
			for (let i = 0; i < 900; i++) {
				const x = rnd() * S;
				const y = rnd() * S;
				const l = 5 + rnd() * 8;
				const rot = rnd() * Math.PI * 2;
				const v = 150 + rnd() * 105;
				a.fillStyle = gray(v);
				a.beginPath();
				a.ellipse(x, y, l, l * 0.45, rot, 0, Math.PI * 2);
				a.fill();
				b.fillStyle = gray(90 + rnd() * 165);
				b.beginPath();
				b.ellipse(x, y, l, l * 0.45, rot, 0, Math.PI * 2);
				b.fill();
			}
		}),
};
Object.assign(TX, TX2);
const TXX = TX as typeof TX & typeof TX2;

/** Single non-repeating canvas (UV 0..1). */
const PICS = new Map<string, THREE.CanvasTexture>();
const picture = (key: string, seed: number, w: number, h: number, draw: (c: Ctx, rnd: () => number, w: number, h: number) => void, alpha = false) => {
	const hit = PICS.get(key);
	if (hit) return hit;
	const cv = document.createElement('canvas');
	cv.width = w;
	cv.height = h;
	const c = cv.getContext('2d')!;
	draw(c, mulberry32(seed), w, h);
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	t.premultiplyAlpha = false;
	if (alpha) t.format = THREE.RGBAFormat;
	PICS.set(key, t);
	return t;
};

const rugTex = () =>
	picture('rug', 7, 512, 420, (c, rnd, W, H) => {
		c.fillStyle = '#7A2F2A';
		c.fillRect(0, 0, W, H);
		const band = (inset: number, width: number, col: string) => {
			c.strokeStyle = col;
			c.lineWidth = width;
			c.strokeRect(inset, inset, W - 2 * inset, H - 2 * inset);
		};
		band(14, 20, '#2E3B58');
		band(30, 5, '#D8C8A2');
		band(44, 14, '#2E3B58');
		for (let i = 0; i < 46; i++) {
			const t = i / 46;
			c.fillStyle = '#D8C8A2';
			c.beginPath();
			c.arc(24 + t * (W - 48), 24, 3, 0, Math.PI * 2);
			c.arc(24 + t * (W - 48), H - 24, 3, 0, Math.PI * 2);
			c.fill();
		}
		const cx = W / 2;
		const cy = H / 2;
		for (const [s, col] of [
			[150, '#2E3B58'],
			[128, '#D8C8A2'],
			[112, '#9C3B32'],
			[70, '#2E3B58'],
			[44, '#D8B460'],
		] as [number, string][]) {
			c.fillStyle = col;
			c.beginPath();
			c.moveTo(cx - s, cy);
			c.lineTo(cx, cy - s * 0.72);
			c.lineTo(cx + s, cy);
			c.lineTo(cx, cy + s * 0.72);
			c.closePath();
			c.fill();
		}
		for (const [px, py] of [
			[90, 90],
			[W - 90, 90],
			[90, H - 90],
			[W - 90, H - 90],
		])
			for (const [s, col] of [
				[34, '#2E3B58'],
				[20, '#D8C8A2'],
				[8, '#9C3B32'],
			] as [number, string][]) {
				c.fillStyle = col;
				c.beginPath();
				c.moveTo(px - s, py);
				c.lineTo(px, py - s);
				c.lineTo(px + s, py);
				c.lineTo(px, py + s);
				c.fill();
			}
		specks(c, rnd, W, 26000, 1, 2, () => pick(rnd, ['rgba(0,0,0,0.25)', 'rgba(255,240,220,0.18)', 'rgba(60,20,10,0.3)']), 1);
	});

const paintingTex = () =>
	picture('painting', 9, 320, 200, (c, rnd, W, H) => {
		const sky = c.createLinearGradient(0, 0, 0, H * 0.6);
		sky.addColorStop(0, '#7FA9C9');
		sky.addColorStop(1, '#F1D9B0');
		c.fillStyle = sky;
		c.fillRect(0, 0, W, H);
		c.fillStyle = '#F6E7B8';
		c.beginPath();
		c.arc(W * 0.72, H * 0.33, 16, 0, Math.PI * 2);
		c.fill();
		const ridge = (base: number, amp: number, col: string, seedPh: number) => {
			c.fillStyle = col;
			c.beginPath();
			c.moveTo(0, H);
			for (let x = 0; x <= W; x += 4) c.lineTo(x, base - amp * (Math.sin(x * 0.018 + seedPh) * 0.6 + Math.sin(x * 0.047 + seedPh * 2) * 0.4));
			c.lineTo(W, H);
			c.fill();
		};
		ridge(H * 0.5, 34, '#6C7F93', 1.2);
		ridge(H * 0.6, 22, '#4F6B5A', 2.9);
		for (let i = 0; i < 7; i++) {
			c.fillStyle = i % 2 ? '#7FA45A' : '#97B866';
			const y = H * 0.66 + i * 10;
			c.beginPath();
			c.moveTo(0, y);
			for (let x = 0; x <= W; x += 6) c.lineTo(x, y + Math.sin(x * 0.03 + i) * 4);
			c.lineTo(W, H);
			c.lineTo(0, H);
			c.fill();
		}
		specks(c, rnd, W, 4000, 1, 2, () => 'rgba(255,255,255,0.12)', 1);
	});

/** Soft contact shadow (radial falloff). */
const contactTex = () =>
	picture(
		'contact',
		17,
		128,
		128,
		(c, _rnd, W, H) => {
			c.clearRect(0, 0, W, H);
			const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
			g.addColorStop(0, 'rgba(0,0,0,0.55)');
			g.addColorStop(0.55, 'rgba(0,0,0,0.32)');
			g.addColorStop(1, 'rgba(0,0,0,0)');
			c.fillStyle = g;
			c.fillRect(0, 0, W, H);
		},
		true,
	);

/** Rain-streak grime under window sills (alpha). */
const streakTex = () =>
	picture(
		'streak',
		13,
		256,
		256,
		(c, rnd, W, H) => {
			c.clearRect(0, 0, W, H);
			c.filter = 'blur(3px)';
			for (let i = 0; i < 26; i++) {
				const x = 10 + rnd() * (W - 20);
				const len = H * (0.25 + Math.pow(rnd(), 1.5) * 0.75);
				const g = c.createLinearGradient(0, 0, 0, len);
				g.addColorStop(0, `rgba(70,62,50,${0.1 + rnd() * 0.16})`);
				g.addColorStop(1, 'rgba(70,62,50,0)');
				c.fillStyle = g;
				c.fillRect(x, 0, 3 + rnd() * 9, len);
			}
			c.filter = 'blur(6px)';
			const top = c.createLinearGradient(0, 0, 0, H * 0.3);
			top.addColorStop(0, 'rgba(70,62,50,0.22)');
			top.addColorStop(1, 'rgba(70,62,50,0)');
			c.fillStyle = top;
			c.fillRect(0, 0, W, H * 0.3);
			c.filter = 'none';
		},
		true,
	);

// ---------------------------------------------------------------------------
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

const makeKit = (envs: {room: THREE.Texture; sky: THREE.Texture}) => {
	const env = envs.room;
	const std = (o: SO) =>
		realize(new THREE.MeshStandardMaterial({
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
			vertexColors: o.vc ?? false,
			emissive: o.emissive ?? '#000000',
			emissiveIntensity: o.emissiveI ?? 1,
			polygonOffset: o.offset !== undefined,
			polygonOffsetFactor: o.offset ?? 0,
			polygonOffsetUnits: o.offset ?? 0,
		}));
	const plaster = TX.plaster();
	const wood = TX.wood();
	const concrete = TX.concrete();
	const fabric = TX.fabric();
	const woodV = rescale(wood, 1.4, true);
	return {
		std,
		env,
		sky: envs.sky,
		wall: std({out: true, color: '#F0E4CB', tex: plaster, bump: 0.9, rough: 0.93}),
		wallIn: std({color: '#F0ECE4', tex: plaster, bump: 0.6, rough: 0.93}),
		accent: std({color: '#9FB6A3', tex: plaster, bump: 0.6, rough: 0.9, offset: -2}),
		paintTrim: std({out: true, color: '#F3F0E9', tex: plaster, bump: 0.4, rough: 0.6}),
		brick: std({color: '#FFFFFF', tex: TX.brick(), bump: 1.4, rough: 0.95, env: 0.15}),
		plasterCut: std({color: '#CFC8BA', tex: plaster, bump: 0.8, rough: 0.95, offset: -2, env: 0.15}),
		concreteCut: std({color: '#FFFFFF', tex: concrete, bump: 1.2, rough: 0.95, env: 0.15}),
		concrete: std({out: true, color: '#C9C5BC', tex: rescale(concrete, 2.5), bump: 0.5, rough: 0.9}),
		keramik: std({color: '#D6D0C4', tex: TX.keramik(), bump: 0.8, rough: 1, roughMap: true, env: 0.45}),
		keramikEdge: std({color: '#D9D3C7', rough: 0.3, env: 0.4}),
		stone: std({out: true, color: '#FFFFFF', tex: TX.stone(), bump: 2.2, rough: 0.92}),
		kusen: std({out: true, color: '#6E4A30', tex: woodV, bump: 0.35, rough: 0.5, env: 0.45}),
		doorWood: std({out: true, color: '#74492B', tex: woodV, bump: 0.25, rough: 0.38, env: 0.6}),
		darkWood: std({color: '#4A3020', tex: wood, bump: 0.4, rough: 0.45, env: 0.5}),
		lightWood: std({color: '#C49A6C', tex: wood, bump: 0.5, rough: 0.55, env: 0.4}),
		soffit: std({out: true, color: '#B98A5C', tex: TX.planks(), bump: 1, rough: 0.6, env: 0.35}),
		gypsum: std({color: '#FFFFFF', tex: TX.gypsum(), bump: 0.6, rough: 0.95, env: 0.2}),
		fascia: std({out: true, color: '#EFEBE2', rough: 0.55, env: 0.4}),
		pvc: std({out: true, color: '#E8E8E4', rough: 0.35, env: 0.6}),
		pvcGrey: std({out: true, color: '#8E9196', rough: 0.4, env: 0.6}),
		pvcDouble: std({out: true, color: '#E8E8E4', rough: 0.35, env: 0.6, side: THREE.DoubleSide}),
		glass: realize(
			new THREE.MeshPhysicalMaterial({
				color: '#6F8E95',
				roughness: 0.03,
				metalness: 0,
				envMap: envs.sky,
				envMapIntensity: 1.3,
				transparent: true,
				opacity: 0.42,
				side: THREE.DoubleSide,
				depthWrite: false,
			}),
		),
		ironBlack: std({out: true, color: '#1F2022', rough: 0.45, metal: 0.6, env: 0.6}),
		galv: std({out: true, color: '#9DA3A8', rough: 0.45, metal: 0.8, env: 0.8}),
		ao: new THREE.MeshBasicMaterial({color: '#FFFFFF', vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4}),
		steel: std({out: true, color: '#C3C7CB', rough: 0.28, metal: 1, env: 1}),
		brass: std({out: true, color: '#C9A464', rough: 0.3, metal: 1, env: 1}),
		plastic: std({out: true, color: '#EDEDE8', rough: 0.4, env: 0.5}),
		plasticGrey: std({out: true, color: '#B9BBB8', rough: 0.45, env: 0.5}),
		rubber: std({out: true, color: '#2A2B2D', rough: 0.8}),
		marble: std({color: '#E7E2D9', rough: 0.25, env: 0.8}),
		fabricTeal: std({color: '#4D7475', tex: fabric, bump: 0.8, rough: 0.97, env: 0.15}),
		fabricRust: std({color: '#B0613F', tex: fabric, bump: 0.8, rough: 0.97, env: 0.15}),
		fabricMustard: std({color: '#D2A23C', tex: fabric, bump: 0.8, rough: 0.97, env: 0.15}),
		fabricCream: std({color: '#E3DACB', tex: fabric, bump: 0.8, rough: 0.97, env: 0.15}),
		linen: std({color: '#D9CDB6', tex: fabric, bump: 0.5, rough: 0.97, side: THREE.DoubleSide, env: 0.15}),
		shade: std({color: '#EFE6D2', tex: fabric, bump: 0.3, rough: 0.95, side: THREE.DoubleSide, emissive: '#FFE7B0', emissiveI: 0.08}),
		ceramic: std({color: '#F2EFE8', rough: 0.18, env: 0.9}),
		ceramicBlue: std({color: '#2F5D7C', rough: 0.2, env: 0.9}),
		terracotta: std({out: true, color: '#B0593A', tex: TX.clay(), bump: 0.6, rough: 0.85}),
		soil: std({color: '#3A2A1E', rough: 1}),
		leaf: std({color: '#355E2B', rough: 0.45, env: 0.5, side: THREE.DoubleSide}),
		leafLight: std({color: '#4C7A36', rough: 0.45, env: 0.5, side: THREE.DoubleSide}),
		stem: std({color: '#5C4A32', rough: 0.8}),
		flower: std({color: '#E8C34A', rough: 0.7}),
		flowerWhite: std({color: '#F4F1EA', rough: 0.7}),
		paper: std({color: '#F4F1EA', rough: 0.9}),
		tarp: std({color: '#2E6CB3', tex: fabric, bump: 1.2, rough: 0.55, env: 0.4}),
		tarpDark: std({color: '#244F86', rough: 0.6}),
		meterGlass: std({out: true, color: '#2C3A3F', rough: 0.1, env: 1}),
		display: std({color: '#9FC7A8', rough: 0.3, emissive: '#6FAF80', emissiveI: 0.25}),
		mcbOn: std({color: '#2BB673', rough: 0.4}),
		mcbOff: std({color: '#E5383B', rough: 0.4}),
		mortar: std({color: '#9C978E', tex: rescale(concrete, 3), bump: 0.6, rough: 0.95}),
		rug: realize(new THREE.MeshStandardMaterial({map: rugTex(), roughness: 1, envMap: env, envMapIntensity: 0.1, bumpMap: fabric.bump, bumpScale: 1.2})),
		painting: realize(new THREE.MeshStandardMaterial({map: paintingTex(), roughness: 0.6, envMap: env, envMapIntensity: 0.3})),
		streak: realize(
			new THREE.MeshStandardMaterial({
				map: streakTex(),
				transparent: true,
				depthWrite: false,
				roughness: 1,
				polygonOffset: true,
				polygonOffsetFactor: -3,
				polygonOffsetUnits: -3,
			}),
		),
		contactSoft: new THREE.MeshBasicMaterial({map: contactTex(), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4}),
		contact: new THREE.MeshBasicMaterial({
			map: contactTex(),
			transparent: true,
			depthWrite: false,
			polygonOffset: true,
			polygonOffsetFactor: -4,
			polygonOffsetUnits: -4,
		}),
		grass: std({color: '#FFFFFF', tex: TXX.grass(), bump: 1.6, rough: 0.95, out: true, env: 0.25}),
		soilCut: std({color: '#FFFFFF', tex: TXX.soil(), bump: 1.4, rough: 1, env: 0.1}),
		gravel: std({color: '#FFFFFF', tex: TXX.gravel(), bump: 2, rough: 0.95, out: true}),
		paver: std({color: '#B9B4AA', tex: rescale(concrete, 1.6), bump: 0.6, rough: 0.85, out: true}),
		bush: std({color: '#3E6A2E', tex: TXX.foliage(), bump: 2, rough: 0.7, out: true, env: 0.3}),
		bushLight: std({color: '#5A8A3A', tex: TXX.foliage(), bump: 2, rough: 0.7, out: true, env: 0.3}),
		books: ['#7E2E2A', '#2D4B6B', '#C9A54E', '#3F6B4F', '#6B4A6E', '#E4DCCB', '#B6643D', '#24303A', '#8C8F5A'].map((c) => std({color: c, rough: 0.7, env: 0.3})),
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

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

const B: React.FC<{min: V3; max: V3; mat: THREE.Material; sec?: THREE.Material; uvOffset?: V3; shadow?: boolean}> = ({min, max, mat, sec, uvOffset}) => (
	<Block min={min} max={max} mat={mat} sectionMat={sec} edges={false} uvOffset={uvOffset} />
);

const prismGeo = (pts: [number, number][], za: number, zb: number) => {
	const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
	const g = new THREE.ExtrudeGeometry(s, {depth: zb - za, bevelEnabled: false, curveSegments: 1});
	g.translate(0, 0, za);
	return worldUV(g, 1);
};

const P: React.FC<{pts: [number, number][]; za: number; zb: number; mat: THREE.Material; cap?: THREE.Material}> = ({pts, za, zb, mat, cap}) => {
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const geo = useMemo(() => prismGeo(pts, za, zb), [JSON.stringify(pts), za, zb]);
	return <mesh geometry={geo} material={[cap ?? mat, mat]} castShadow receiveShadow />;
};

/** Rectangle around segment a→b with perpendicular thickness th (xy). */
const stick = (a: [number, number], b: [number, number], th: number): [number, number][] => {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const l = Math.hypot(dx, dy);
	const nx = (-dy / l) * (th / 2);
	const ny = (dx / l) * (th / 2);
	return [
		[a[0] - nx, a[1] - ny],
		[b[0] - nx, b[1] - ny],
		[b[0] + nx, b[1] + ny],
		[a[0] + nx, a[1] + ny],
	];
};

/** Strip lying on the roof line: between |x| = ua..ub on side s, from yLine+off to +off+h. */
const onSlope = (s: number, ua: number, ub: number, off: number, h: number, line = yc): [number, number][] => {
	const a = s * ua;
	const b = s * ub;
	const pts: [number, number][] = [
		[a, line(a) + off],
		[b, line(b) + off],
		[b, line(b) + off + h],
		[a, line(a) + off + h],
	];
	return s > 0 ? pts : (pts.reverse() as [number, number][]);
};

/** Round bar between two points. */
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

/** Thin quad on a constant plane (decals, cut-face skins). axis = plane normal. */
const Quad: React.FC<{axis: 'x' | 'y' | 'z'; at: number; a: [number, number]; b: [number, number]; mat: THREE.Material; flip?: boolean}> = ({axis, at, a, b, mat, flip}) => {
	const w = b[0] - a[0];
	const h = b[1] - a[1];
	const c: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
	if (axis === 'z') return <mesh position={[c[0], c[1], at]} rotation={[0, flip ? Math.PI : 0, 0]} material={mat}><planeGeometry args={[w, h]} /></mesh>;
	if (axis === 'x')
		return (
			<mesh position={[at, c[1], c[0]]} rotation={[0, flip ? -Math.PI / 2 : Math.PI / 2, 0]} material={mat}>
				<planeGeometry args={[w, h]} />
			</mesh>
		);
	return (
		<mesh position={[c[0], at, c[1]]} rotation={[-Math.PI / 2, 0, 0]} material={mat}>
			<planeGeometry args={[w, h]} />
		</mesh>
	);
};

// ---------------------------------------------------------------------------
// Baked-look ambient occlusion: dark strips with vertex alpha along corners and contacts
// ---------------------------------------------------------------------------

const aoGeo = (p0: V3, p1: V3, d: V3, a: number, rgb: V3 = [0, 0, 0]) => {
	const n = 7;
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		for (const p of [p0, p1]) {
			pos.push(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t);
			col.push(rgb[0], rgb[1], rgb[2], a * Math.pow(1 - t, 2.2));
		}
		if (i < n) {
			const b = i * 2;
			idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
	g.setIndex(idx);
	return g;
};

/** [edge start, edge end, falloff vector, strength] */
type AOStrip = [V3, V3, V3, number];
const AO_STRIPS: AOStrip[] = (() => {
	const zb = z0 + T;
	const xl = x0 + T;
	const xr = x1 - T;
	const f = FL + 0.002;
	const c = WT - 0.07 - 0.002;
	const e = 0.002;
	return [
		// floor along the interior walls
		[[xl, f, zb], [xr, f, zb], [0, 0, 0.45], 0.42],
		[[xl, f, zb], [xl, f, 0], [0.45, 0, 0], 0.42],
		[[xr, f, zb], [xr, f, 0], [-0.45, 0, 0], 0.42],
		// walls just above the floor
		[[xl, f, zb + e], [xr, f, zb + e], [0, 0.3, 0], 0.3],
		[[xl + e, f, zb], [xl + e, f, 0], [0, 0.3, 0], 0.3],
		[[xr - e, f, zb], [xr - e, f, 0], [0, 0.3, 0], 0.3],
		// vertical wall-wall corners
		[[xl, f, zb + e], [xl, c, zb + e], [0.4, 0, 0], 0.32],
		[[xl + e, f, zb], [xl + e, c, zb], [0, 0, 0.4], 0.32],
		[[xr, f, zb + e], [xr, c, zb + e], [-0.4, 0, 0], 0.32],
		[[xr - e, f, zb], [xr - e, c, zb], [0, 0, 0.4], 0.32],
		// walls under the ceiling
		[[xl, c, zb + e], [xr, c, zb + e], [0, -0.4, 0], 0.3],
		[[xl + e, c, zb], [xl + e, c, 0], [0, -0.4, 0], 0.3],
		[[xr - e, c, zb], [xr - e, c, 0], [0, -0.4, 0], 0.3],
		// outside: under the soffit and the luifel
		[[x1 + e, SOFFIT_Y, z0], [x1 + e, SOFFIT_Y, 0], [0, -0.6, 0], 0.38],
		[[x0 - e, SOFFIT_Y, z0], [x0 - e, SOFFIT_Y, 0], [0, -0.6, 0], 0.38],
		[[x1 + e, 2.62, -5.15], [x1 + e, 2.62, -1.15], [0, -0.4, 0], 0.3],
		// contact on the ground around the base
		[[x1 + 0.022, 0.009, z0 - 0.02], [x1 + 0.022, 0.009, 0], [0.55, 0, 0], 0.45],
		[[x0 - 0.022, 0.009, z0 - 0.02], [x0 - 0.022, 0.009, 0], [-0.55, 0, 0], 0.45],
		[[x0 - 0.02, 0.009, z0 - 0.022], [x1 + 0.02, 0.009, z0 - 0.022], [0, 0, -0.55], 0.45],
	];
})();

/** Weathering: splash-back dirt above the plinth cap, dust where the wall meets the soffit. */
const GRIME = [0.24, 0.19, 0.14] as V3;
const GRIME_STRIPS: AOStrip[] = (() => {
	const e = 0.0025;
	const y = PLINTH + 0.025;
	return [
		[[x1 + e, y, z0], [x1 + e, y, DOOR.z0], [0, 0.45, 0], 0.22],
		[[x1 + e, y, DOOR.z1], [x1 + e, y, 0], [0, 0.45, 0], 0.22],
		[[x0 - e, y, z0], [x0 - e, y, 0], [0, 0.45, 0], 0.22],
		[[x0, y, z0 - e], [x1, y, z0 - e], [0, 0.45, 0], 0.22],
	];
})();

const AmbientOcclusion: React.FC<{k: Kit}> = ({k}) => {
	const geos = useMemo(
		() => [...AO_STRIPS.map(([a, b, d, s]) => aoGeo(a, b, d, s)), ...GRIME_STRIPS.filter((g) => g[3] > 0).map(([a, b, d, s]) => aoGeo(a, b, d, s, GRIME))],
		[],
	);
	return (
		<>
			{geos.map((g, i) => (
				<mesh key={i} geometry={g} material={k.ao} renderOrder={2} />
			))}
		</>
	);
};

// ---------------------------------------------------------------------------
// Walls
// ---------------------------------------------------------------------------

const HoledWall: React.FC<{outer: [number, number][]; holes: [number, number][][]; axis: 'x' | 'z'; at: number; depth: number; mat: THREE.Material}> = ({
	outer,
	holes,
	axis,
	at,
	depth,
	mat,
}) => {
	const geo = useMemo(() => {
		const sh = new THREE.Shape(outer.map(([u, v]) => new THREE.Vector2(u, v)));
		for (const h of holes) sh.holes.push(new THREE.Path(h.map(([u, v]) => new THREE.Vector2(u, v))));
		const g = new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: false, curveSegments: 1});
		if (axis === 'z') g.translate(0, 0, at);
		else {
			g.rotateY(-Math.PI / 2);
			g.translate(at + depth, 0, 0);
		}
		return worldUV(g, 1);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [JSON.stringify(outer), JSON.stringify(holes), axis, at, depth]);
	return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
};

const rect = (a0: number, b0: number, a1: number, b1: number): [number, number][] => [
	[a0, b0],
	[a1, b0],
	[a1, b1],
	[a0, b1],
];

/** Plaster skins (1.5 cm) over the brick of a cut wall face at z = 0. */
const CutSkins: React.FC<{k: Kit; xa: number; xb: number; ya: number; yb: number}> = ({k, xa, xb, ya, yb}) => (
	<>
		<Quad axis="z" at={0.0012} a={[xa, ya]} b={[xa + 0.016, yb]} mat={k.plasterCut} />
		<Quad axis="z" at={0.0012} a={[xb - 0.016, ya]} b={[xb, yb]} mat={k.plasterCut} />
	</>
);

const Walls: React.FC<{k: Kit; atap: Atap}> = ({k, atap}) => {
	const b = FL - 0.02;
	const winTop = WIN_R.y1 + BOV;
	const winBTop = WIN_B.y1 + BOV;
	return (
		<group>
			{/* left wall (solid, cut) */}
			<B min={[x0, b, z0]} max={[x0 + T, WT, 0]} mat={k.wall} sec={k.brick} />
			<CutSkins k={k} xa={x0} xb={x0 + T} ya={b} yb={WT} />
			{/* right wall: front pier (cut) + one holed piece */}
			<B min={[x1 - T, b, DOOR.z1]} max={[x1, WT, 0]} mat={k.wall} sec={k.brick} />
			<CutSkins k={k} xa={x1 - T} xb={x1} ya={b} yb={WT} />
			<HoledWall
				outer={[
					[z0, b],
					[DOOR.z0, b],
					[DOOR.z0, DOOR.y1],
					[DOOR.z1, DOOR.y1],
					[DOOR.z1, WT],
					[z0, WT],
				]}
				holes={[rect(WIN_R.z0, WIN_R.y0, WIN_R.z1, winTop)]}
				axis="x"
				at={x1 - T}
				depth={T}
				mat={k.wall}
			/>
			{/* back wall with window */}
			<HoledWall outer={rect(x0 + T, b, x1 - T, WT)} holes={[rect(WIN_B.x0, WIN_B.y0, WIN_B.x1, winBTop)]} axis="z" at={z0} depth={T} mat={k.wall} />
			{/* sage accent on the inner back wall (left of the window) */}
			<B min={[x0 + T, FL + 0.08, z0 + T]} max={[WIN_B.x0 - 0.12, WT - 0.13, z0 + T + 0.003]} mat={k.accent} />
			{/* keramik skirting (plint) */}
			<B min={[x0 + T, FL, z0 + T]} max={[x1 - T, FL + 0.08, z0 + T + 0.009]} mat={k.keramikEdge} />
			<B min={[x0 + T, FL, z0 + T]} max={[x0 + T + 0.009, FL + 0.08, 0]} mat={k.keramikEdge} />
			<B min={[x1 - T - 0.009, FL, z0 + T]} max={[x1 - T, FL + 0.08, DOOR.z0]} mat={k.keramikEdge} />
			<B min={[x1 - T - 0.009, FL, DOOR.z1]} max={[x1 - T, FL + 0.08, 0]} mat={k.keramikEdge} />
			{/* back gable (brick, plastered): a triangle under the pelana roof, a V under the terbalik one */}
			{atap === 'pelana' ? (
				<P
					pts={[
						[x0, WT],
						[x1, WT],
						[0, yc(0)],
					]}
					za={z0}
					zb={z0 + T}
					mat={k.wall}
				/>
			) : (
				<>
					<P
						pts={[
							[x0, WT],
							[x1, WT],
							[x1, BF.wallTop],
							[0, ybf(0) - 0.02],
							[x0, BF.wallTop],
						]}
						za={z0}
						zb={z0 + T}
						mat={k.wall}
					/>
					{/* side walls raised up to the high eaves (cut at z = 0) */}
					{[x0, x1 - T].map((xa) => (
						<React.Fragment key={xa}>
							<B min={[xa, WT, z0]} max={[xa + T, BF.wallTop, 0]} mat={k.wall} sec={k.brick} />
							<CutSkins k={k} xa={xa} xb={xa + T} ya={WT} yb={BF.wallTop} />
						</React.Fragment>
					))}
				</>
			)}
			{/* batu alam plinth all round the outside (cut at z = 0) */}
			<B min={[x1, 0, z0 - 0.022]} max={[x1 + 0.022, PLINTH, DOOR.z0]} mat={k.stone} sec={k.stone} />
			<B min={[x1, 0, DOOR.z1]} max={[x1 + 0.022, PLINTH, 0]} mat={k.stone} sec={k.stone} />
			<B min={[x0 - 0.022, 0, z0 - 0.022]} max={[x0, PLINTH, 0]} mat={k.stone} sec={k.stone} />
			<B min={[x0, 0, z0 - 0.022]} max={[x1, PLINTH, z0]} mat={k.stone} />
			{/* plinth cap (small concrete drip) */}
			<B min={[x1, PLINTH, z0 - 0.03]} max={[x1 + 0.03, PLINTH + 0.025, DOOR.z0]} mat={k.paintTrim} sec={k.concreteCut} />
			<B min={[x1, PLINTH, DOOR.z1]} max={[x1 + 0.03, PLINTH + 0.025, 0]} mat={k.paintTrim} sec={k.concreteCut} />
			<B min={[x0 - 0.03, PLINTH, z0 - 0.03]} max={[x0, PLINTH + 0.025, 0]} mat={k.paintTrim} sec={k.concreteCut} />
			<B min={[x0, PLINTH, z0 - 0.03]} max={[x1, PLINTH + 0.025, z0]} mat={k.paintTrim} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Roof layers (animated member by member, like v2)
// ---------------------------------------------------------------------------

/** Presence 0..1 of a member for a layer amount a (1 = all there). k = keep-order: k 0 leaves last. */
const pres = (a: number, k: number, n: number) => clamp01(a * n - k);

const Lift: React.FC<{p: number; dy?: number; children: React.ReactNode}> = ({p, dy = 0.7, children}) =>
	p <= 0.002 ? null : <group position={[0, (1 - smooth(p)) * dy, 0]}>{children}</group>;

export const ROOF_LAYERS = ['none', 'genteng', 'reng', 'usuk', 'plafon', 'gording', 'kuda-kuda'] as const;
export type RoofLayer = (typeof ROOF_LAYERS)[number];
const HL = '#FFD23F';

type LayerMats = {
	kuda: THREE.MeshStandardMaterial;
	kudaEnd: THREE.MeshStandardMaterial;
	gording: THREE.MeshStandardMaterial;
	gordingEnd: THREE.MeshStandardMaterial;
	usuk: THREE.MeshStandardMaterial;
	reng: THREE.MeshStandardMaterial;
	genteng: THREE.MeshStandardMaterial;
	ridge: THREE.MeshStandardMaterial;
	plafon: THREE.MeshStandardMaterial;
};

const mix = (a: string, b: string, kk: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(kk));

const useLayerMats = (k: Kit, rayap: number, xray: number, hl: RoofLayer): LayerMats => {
	const base = useMemo<LayerMats>(() => {
		const wood = TX.wood();
		const clay = TX.clay();
		return {
			kuda: k.std({color: '#C9A274', tex: wood, bump: 0.9, rough: 0.82, env: 0.2}),
			kudaEnd: k.std({color: '#B48B5E', tex: wood, bump: 0.9, rough: 0.85, env: 0.2}),
			gording: k.std({color: '#C29A6B', tex: wood, bump: 0.9, rough: 0.82, env: 0.2}),
			gordingEnd: k.std({color: '#A97F55', tex: wood, bump: 0.9, rough: 0.85, env: 0.2}),
			usuk: k.std({color: '#BD946A', tex: wood, bump: 0.9, rough: 0.82, env: 0.2}),
			reng: k.std({color: '#A98157', tex: wood, bump: 0.9, rough: 0.82, env: 0.2}),
			genteng: k.std({color: '#FFFFFF', tex: clay, bump: 0.7, rough: 0.78, vc: true, env: 0.4, out: true}),
			ridge: k.std({color: '#FFFFFF', tex: clay, bump: 0.7, rough: 0.8, side: THREE.DoubleSide, env: 0.4, out: true}),
			plafon: realize(k.gypsum.clone()),
		};
	}, [k]);
	const rot = (c: string, cRot: string) => mix(c, cRot, rayap);
	const set = (mat: THREE.MeshStandardMaterial, layer: RoofLayer, c: THREE.Color) => {
		const on = hl === layer;
		mat.color.copy(on ? c.clone().lerp(new THREE.Color(HL), 0.75) : c);
		mat.emissive.set(on ? HL : '#000000');
		mat.emissiveIntensity = on ? 0.35 : 1;
	};
	set(base.kuda, 'kuda-kuda', rot('#C9A274', '#8C4A33'));
	set(base.kudaEnd, 'kuda-kuda', rot('#B48B5E', '#6E3324'));
	set(base.gording, 'gording', rot('#C29A6B', '#93543A'));
	set(base.gordingEnd, 'gording', rot('#A97F55', '#6E3324'));
	set(base.usuk, 'usuk', rot('#BD946A', '#9A5C42'));
	set(base.reng, 'reng', rot('#A98157', '#7E4530'));
	set(base.genteng, 'genteng', new THREE.Color('#FFFFFF'));
	set(base.ridge, 'genteng', new THREE.Color('#A4492C'));
	set(base.plafon, 'plafon', new THREE.Color('#FFFFFF'));
	const op = 1 - 0.85 * clamp01(xray);
	for (const mat of [base.genteng, base.ridge, base.reng, base.usuk]) {
		mat.transparent = op < 0.999;
		mat.opacity = op;
		mat.depthWrite = op >= 0.999;
	}
	return base;
};

const TRUSS_Z = [-0.32, -2.2, -4.1, -5.95];
const GORDING_U = [0.12, 1.25, 2.38];
const TILE_ROW = 0.3;
/** Genteng courses per side, index 0 = the eave course (laid first, taken down last). */
const TILE_ROWS: [number, number][] = (() => {
	const out: [number, number][] = [];
	let ub = EAVE + 0.05;
	while (ub > 0.001) {
		const ua = Math.max(0, ub - TILE_ROW);
		out.push([ua, ub]);
		ub = ua;
	}
	return out;
})();
const USUK_Z = (() => {
	const out: number[] = [];
	for (let z = -0.06; z > ZB + 0.05; z -= 0.5) out.push(z);
	return out;
})();
const TILE_LAP = 0.075; // horizontal lap of each course under the one above
/** Reng under the head of every course (eave first), plus the eave batten. */
const RENG_U = (() => {
	const out = TILE_ROWS.filter(([ua]) => ua > 0.05).map(([ua]) => ua - TILE_LAP + 0.02);
	out.push(EAVE - 0.06);
	return out.sort((a, b) => b - a);
})();

// ---- clay tiles: one merged mesh per course, every tile its own fired colour ----
/** Back end of the tiled roof (flush with the verge board). */
const ROOF_END = ZB - 0.05;
const TILE_COUNT = 31;
const TILE_W = -ROOF_END / TILE_COUNT; // cover width along the ridge (≈ 21 cm), courses fill 0 … ROOF_END exactly
const TILE_A = 0.032; // wave height
const TILE_T = 0.013;
const TILE_LIFT = 0.024; // tail lifted by the course below

const tileGeo = (len: number) => {
	const W = TILE_W + 0.026;
	const n = 16;
	const bot: THREE.Vector2[] = [];
	const top: THREE.Vector2[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const w = -W / 2 + W * t;
		const h = TILE_A * Math.pow(Math.sin(Math.PI * t), 2) + 0.007 * t;
		bot.push(new THREE.Vector2(w, h));
		top.push(new THREE.Vector2(w, h + TILE_T));
	}
	const shape = new THREE.Shape([...bot, ...top.reverse()]);
	const g = new THREE.ExtrudeGeometry(shape, {depth: len, bevelEnabled: false, curveSegments: 1, steps: 1});
	g.deleteAttribute('uv');
	return worldUV(g, 1);
};

const CLAY = ['#A8482B', '#B3532F', '#9B4027', '#B75D39', '#A14A30', '#AE5233', '#95432B', '#BC6441'];
const COURSES = new Map<string, THREE.BufferGeometry>();
const courseGeo = (s: number, kk: number) => {
	const key = `${s}:${kk}`;
	const hit = COURSES.get(key);
	if (hit) return hit;
	const [ua, ub] = TILE_ROWS[kk];
	const uTop = Math.max(0, ua - TILE_LAP);
	const top = new THREE.Vector3(s * uTop, yl(uTop) + TILE_BASE, 0);
	const low = new THREE.Vector3(s * ub, yl(ub) + TILE_BASE + TILE_LIFT, 0);
	const D = low.clone().sub(top);
	const len = D.length();
	D.normalize();
	const N = s > 0 ? new THREE.Vector3(-D.y, D.x, 0) : new THREE.Vector3(D.y, -D.x, 0);
	const A = new THREE.Vector3(0, 0, -s);
	const proto = tileGeo(len);
	const rnd = mulberry32(1000 + kk * 17 + (s > 0 ? 7 : 0));
	const parts: THREE.BufferGeometry[] = [];
	const count = TILE_COUNT;
	for (let j = 0; j < count; j++) {
		const zc = -TILE_W / 2 - j * TILE_W;
		// laid by hand: a few mm and a fraction of a degree off
		const jig = new THREE.Matrix4()
			.makeRotationX((rnd() - 0.5) * 0.02)
			.multiply(new THREE.Matrix4().makeRotationY((rnd() - 0.5) * 0.018))
			.multiply(new THREE.Matrix4().makeRotationZ((rnd() - 0.5) * 0.02))
			.setPosition((rnd() - 0.5) * 0.006, rnd() * 0.003, (rnd() - 0.5) * 0.006);
		const m = new THREE.Matrix4().makeBasis(A, N, D).setPosition(top.x, top.y, zc).multiply(jig);
		const g = proto.clone();
		const c = new THREE.Color(pick(rnd, CLAY));
		const age = rnd();
		if (age > 0.86) c.lerp(new THREE.Color('#5E3A28'), 0.35); // weathered tile
		c.multiplyScalar(0.92 + rnd() * 0.14);
		const lichen = rnd() < 0.1 + kk * 0.012 ? 0.25 + rnd() * 0.3 : 0;
		const lp = g.getAttribute('position');
		const n = lp.count;
		const col = new Float32Array(n * 3);
		const v = new THREE.Color();
		const dirt = new THREE.Color('#4A3326');
		const moss = new THREE.Color('#6E6C48');
		for (let i = 0; i < n; i++) {
			const t = lp.getZ(i) / len; // 0 = head (under the course above), 1 = exposed tail
			v.copy(c).lerp(dirt, 0.18 * smooth(clamp01((t - 0.45) / 0.55)));
			if (lichen) v.lerp(moss, lichen * smooth(clamp01((t - 0.3) / 0.7)) * (0.6 + 0.4 * Math.sin(lp.getX(i) * 60 + j)));
			col.set([v.r, v.g, v.b], i * 3);
		}
		g.setAttribute('color', new THREE.BufferAttribute(col, 3));
		g.applyMatrix4(m);
		parts.push(g);
	}
	const merged = mergeGeometries(parts, false) ?? proto;
	COURSES.set(key, merged);
	return merged;
};

const Course: React.FC<{s: number; kk: number; mat: THREE.Material}> = ({s, kk, mat}) => {
	const geo = useMemo(() => courseGeo(s, kk), [s, kk]);
	return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
};

/** Half-round ridge tiles on a mortar bed. */
const RIDGE_Y = yc(0) + TILE_BASE + 0.005;
const RidgeCap: React.FC<{k: Kit; mat: THREE.Material}> = ({k, mat}) => {
	// ridge tiles laid from the cut back to ROOF_END: each overlaps the next by 4 cm, the last one ends flush
	const segs = useMemo(() => {
		const n = Math.ceil(-ROOF_END / 0.36);
		const sp = -ROOF_END / n;
		return Array.from({length: n}, (_, i) => {
			const len = i < n - 1 ? sp + 0.04 : sp;
			return {z: -i * sp - len / 2, len};
		});
	}, []);
	const ytop = (x: number) => yc(x) + TILE_BASE + TILE_A * 0.6;
	return (
		<group>
			<P
				pts={[
					[-0.18, ytop(0.18)],
					[0.18, ytop(0.18)],
					[0.12, RIDGE_Y + 0.02],
					[-0.12, RIDGE_Y + 0.02],
				]}
				za={ROOF_END}
				zb={-0.005}
				mat={k.mortar}
			/>
			{segs.map(({z, len}) => (
				<mesh key={z} position={[0, RIDGE_Y, z]} rotation={[Math.PI / 2, 0, 0]} material={mat} castShadow receiveShadow>
					<cylinderGeometry args={[0.118, 0.136, len, 22, 1, true, Math.PI / 2, Math.PI]} />
				</mesh>
			))}
		</group>
	);
};

/** Termite trails on the front kuda-kuda (drawn on its front face, grow with rayap). */
const TRAILS: V3[][] = (() => {
	const zf = TRUSS_Z[0] + 0.042;
	const rnd = mulberry32(31);
	const out: V3[][] = [];
	const along = (a: [number, number], b: [number, number], n: number, amp: number) => {
		const pts: V3[] = [];
		for (let i = 0; i <= n; i++) {
			const t = i / n;
			pts.push([a[0] + (b[0] - a[0]) * t + (rnd() - 0.5) * amp, a[1] + (b[1] - a[1]) * t + (rnd() - 0.5) * amp, zf]);
		}
		return pts;
	};
	out.push(along([x0 + 0.1, WT + 0.05], [x0 + 1.6, WT + 0.08], 14, 0.05));
	out.push(along([x1 - 0.2, WT + 0.04], [x1 - 1.3, WT + 0.07], 11, 0.05));
	out.push(along([-0.6, WT + 0.06], [0.7, WT + 0.05], 12, 0.05));
	for (const s of [-1, 1]) {
		const xa = s * (x1 - 0.1);
		const xb = s * (x1 - 1.4);
		out.push(along([xa, yc(xa) - 0.07], [xb, yc(xb) - 0.07], 12, 0.045));
	}
	out.push(along([0, TIE + 0.05], [0, TIE + 0.9], 9, 0.04));
	return out;
})();
const HOLES: V3[] = (() => {
	const zf = TRUSS_Z[0] + 0.043;
	const rnd = mulberry32(37);
	const out: V3[] = [];
	for (let i = 0; i < 18; i++) out.push([x0 + 0.2 + rnd() * (x1 - x0 - 0.4), WT + 0.02 + rnd() * 0.08, zf]);
	return out;
})();

const partial = (pts: V3[], kk: number): V3[] => {
	if (kk <= 0) return [];
	const f = kk * (pts.length - 1);
	const i = Math.floor(f);
	const out = pts.slice(0, i + 1);
	if (i < pts.length - 1) {
		const t = f - i;
		const a = pts[i];
		const b = pts[i + 1];
		out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
	}
	return out;
};

const Trails: React.FC<{k: number}> = ({k}) => (
	<>
		{TRAILS.map((pts, i) => {
			const pp = partial(pts, clamp01(k * 1.4 - i * 0.06));
			return pp.length > 1 ? <Line key={i} points={pp} color="#5A2C18" lineWidth={2.6} /> : null;
		})}
		{HOLES.map((p, i) =>
			k > 0.25 + (i / HOLES.length) * 0.6 ? (
				<mesh key={`h${i}`} position={p}>
					<circleGeometry args={[0.01 + (i % 3) * 0.005, 10]} />
					<meshBasicMaterial color="#24100A" />
				</mesh>
			) : null,
		)}
	</>
);

/** Steel gusset plates + bolts at the truss joints (front face, z + 0.04). */
const Gussets: React.FC<{k: Kit; z: number}> = ({k, z}) => {
	const joints: [number, number, number][] = [
		[0, TIE - 0.0, 0.12],
		[0, yc(0) - 0.12, 0.11],
		[-1.3, yc(1.3) - 0.12, 0.09],
		[1.3, yc(1.3) - 0.12, 0.09],
	];
	return (
		<>
			{[1, -1].flatMap((side) =>
				joints.map(([x, y, s], i) => (
					<group key={`${side}${i}`}>
						<B min={[x - s / 2, y - s / 2, z + side * 0.04 - (side > 0 ? 0 : 0.003)]} max={[x + s / 2, y + s / 2, z + side * 0.04 + (side > 0 ? 0.003 : 0)]} mat={k.galv} />
						{[-1, 1].map((d) => (
							<mesh key={d} position={[x + d * s * 0.25, y + d * s * 0.2, z + side * 0.046]} rotation={[Math.PI / 2, 0, 0]} material={k.steel}>
								<cylinderGeometry args={[0.009, 0.009, 0.01, 6]} />
							</mesh>
						))}
					</group>
				)),
			)}
		</>
	);
};

type RoofProps = {
	k: Kit;
	mats: LayerMats;
	genteng: number;
	reng: number;
	usuk: number;
	gording: number;
	kudaKuda: number;
	plafon: number;
	listplang: number;
	rayap: number;
};

const GUTTER_Y = yl(EAVE) + 0.1; // rim ~10 cm under the tile tails, catching their run-off
const Gutter: React.FC<{k: Kit; s: number}> = ({k, s}) => {
	const x = s * (EAVE + 0.09);
	const geo = useMemo(() => {
		// lower half of a pipe, a trough open to the sky: after rotateX(-π/2) world y = r·cos θ, so θ ∈ [π/2, 3π/2] gives y ≤ 0
		const g = new THREE.CylinderGeometry(0.065, 0.065, -(ZB - 0.08), 18, 1, true, Math.PI / 2, Math.PI);
		g.rotateX(-Math.PI / 2);
		return g;
	}, []);
	const capGeo = useMemo(() => new THREE.CircleGeometry(0.065, 16, Math.PI, Math.PI), []);
	return (
		<group>
			<mesh geometry={geo} position={[x, GUTTER_Y, (ZB - 0.08) / 2]} material={k.pvcDouble} castShadow receiveShadow />
			{/* rolled outer bead, end cap at the back */}
			<Rod a={[x + s * 0.065, GUTTER_Y, ZB - 0.08]} b={[x + s * 0.065, GUTTER_Y, 0]} r={0.009} mat={k.pvc} />
			<mesh geometry={capGeo} position={[x, GUTTER_Y, ZB - 0.08]} material={k.pvcDouble} />
			{/* outlet + downpipe at the back corner */}
			<Rod a={[x, GUTTER_Y - 0.05, z0 + 0.15]} b={[s * (x1 + 0.08), GUTTER_Y - 0.4, z0 + 0.15]} r={0.038} mat={k.pvc} />
			<Rod a={[s * (x1 + 0.08), GUTTER_Y - 0.36, z0 + 0.15]} b={[s * (x1 + 0.08), 0.2, z0 + 0.15]} r={0.038} mat={k.pvc} />
			<Rod a={[s * (x1 + 0.08), 0.22, z0 + 0.15]} b={[s * (x1 + 0.2), 0.08, z0 + 0.15]} r={0.038} mat={k.pvc} />
			{[0.9, 1.9].map((y) => (
				<B key={y} min={[s > 0 ? x1 + 0.02 : -x1 - 0.13, y, z0 + 0.13]} max={[s > 0 ? x1 + 0.13 : -x1 - 0.02, y + 0.03, z0 + 0.17]} mat={k.pvcGrey} />
			))}
		</group>
	);
};

const Roof: React.FC<RoofProps> = ({k, mats, genteng, reng, usuk, gording, kudaKuda, plafon, listplang, rayap}) => {
	const nT = TILE_ROWS.length;
	const topRow = pres(genteng, nT - 1, nT);
	return (
		<group>
			{/* kuda-kuda: the front one leaves first */}
			{TRUSS_Z.map((z, i) => (
				<Lift key={z} p={pres(kudaKuda, TRUSS_Z.length - 1 - i, TRUSS_Z.length)} dy={1.2}>
					<P pts={stick([x0 - 0.05, WT + 0.06], [x1 + 0.05, WT + 0.06], 0.12)} za={z - 0.04} zb={z + 0.04} mat={mats.kudaEnd} cap={mats.kuda} />
					{[-1, 1].map((s) => (
						<P key={s} pts={onSlope(s, 0, x1 + 0.05, -0.13, 0.13)} za={z - 0.04} zb={z + 0.04} mat={mats.kudaEnd} cap={mats.kuda} />
					))}
					<P pts={stick([0, TIE - 0.04], [0, yc(0) - 0.05], 0.1)} za={z - 0.04} zb={z + 0.04} mat={mats.kudaEnd} cap={mats.kuda} />
					{[-1, 1].map((s) => (
						<P key={`s${s}`} pts={stick([0, TIE + 0.25], [s * 1.3, yc(1.3) - 0.1], 0.08)} za={z - 0.035} zb={z + 0.035} mat={mats.kudaEnd} cap={mats.kuda} />
					))}
					<Gussets k={k} z={z} />
					{i === 0 && rayap > 0.01 ? <Trails k={rayap} /> : null}
				</Lift>
			))}
			{/* gording (lower first to stay) + nok (leaves first) */}
			{[-1, 1].flatMap((s) =>
				GORDING_U.map((u, j) => (
					<Lift key={`${s}${u}`} p={pres(gording, GORDING_U.length - 1 - j, GORDING_U.length + 1)}>
						<P pts={onSlope(s, u - 0.05, u + 0.05, 0, G_H)} za={ZB + 0.1} zb={-0.02} mat={mats.gording} cap={mats.gordingEnd} />
					</Lift>
				)),
			)}
			<Lift p={pres(gording, GORDING_U.length, GORDING_U.length + 1)}>
				<P pts={stick([0, yc(0) - 0.02], [0, yc(0) + 0.14], 0.08)} za={ZB} zb={0} mat={mats.gording} cap={mats.gordingEnd} />
			</Lift>
			{/* usuk: the front ones leave first */}
			{[-1, 1].flatMap((s) =>
				USUK_Z.map((z, i) => (
					<Lift key={`${s}${z}`} p={pres(usuk, USUK_Z.length - 1 - i, USUK_Z.length)}>
						<P pts={onSlope(s, 0.02, EAVE, G_H, U_H, yl)} za={z - 0.025} zb={z + 0.025} mat={mats.usuk} />
					</Lift>
				)),
			)}
			{/* reng: eave first in, ridge first out */}
			{[-1, 1].flatMap((s) =>
				RENG_U.map((u, kk) => (
					<Lift key={`${s}${u}`} p={pres(reng, kk, RENG_U.length)} dy={0.5}>
						<P pts={onSlope(s, u - 0.02, u + 0.02, G_H + U_H, R_H, yl)} za={ZB} zb={0} mat={mats.reng} />
					</Lift>
				)),
			)}
			{/* genteng courses: eave first in, ridge first out */}
			{[-1, 1].flatMap((s) =>
				TILE_ROWS.map((_, kk) => (
					<Lift key={`${s}${kk}`} p={pres(genteng, kk, nT)} dy={0.45}>
						<Course s={s} kk={kk} mat={mats.genteng} />
					</Lift>
				)),
			)}
			{/* bubungan on the last course */}
			<Lift p={topRow} dy={0.45}>
				<RidgeCap k={k} mat={mats.ridge} />
			</Lift>
			{/* listplang (fascia), verge boards, lambersering soffit, gutters */}
			<Lift p={listplang} dy={0.5}>
				{[-1, 1].map((s) => (
					<B
						key={s}
						min={[s > 0 ? EAVE : -EAVE - 0.025, SOFFIT_Y - 0.03, ZB - 0.06]}
						max={[s > 0 ? EAVE + 0.025 : -EAVE, yl(EAVE) + TILE_BASE + 0.02, 0]}
						mat={k.fascia}
						sec={k.lightWood}
					/>
				))}
				{[-1, 1].map((s) => (
					<P key={`r${s}`} pts={onSlope(s, 0, EAVE + 0.025, G_H - 0.06, 0.3, yl)} za={ZB - 0.085} zb={ZB - 0.06} mat={k.fascia} />
				))}
				{[-1, 1].map((s) => (
					<B key={`sf${s}`} min={[s > 0 ? x1 : -EAVE, SOFFIT_Y, ZB - 0.06]} max={[s > 0 ? EAVE : x0, SOFFIT_Y + 0.012, 0]} mat={k.soffit} sec={k.lightWood} />
				))}
				<Gutter k={k} s={1} />
				<Gutter k={k} s={-1} />
			</Lift>
			<Plafon k={k} mat={mats.plafon} amount={plafon} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Atap terbalik (v5): the wrong, inverted "butterfly" roof a tukang asal builds. Both slopes fall
// INTO the middle of the house, onto a box talang that runs front to back right over the plafon.
// Same timber layers, genteng and kit as the pelana roof; the side walls are raised to the high eaves.
// ---------------------------------------------------------------------------

export const ATAP = ['pelana', 'terbalik'] as const;
export type Atap = (typeof ATAP)[number];

const TANB = Math.tan((22 * Math.PI) / 180);
/** Top of the top chord of the inverted truss: lowest in the middle (valley), highest at the eaves. */
const ybf = (x: number) => TIE + 0.05 + Math.abs(x) * TANB;
/** Inner half-width of the middle talang (box gutter) and its depth. */
const TAL_W = 0.2;
const TAL_BOT = ybf(0) + 0.03;
const TAL_TOP = ybf(TAL_W + 0.02) + TILE_BASE + 0.02;
/** Geometry of the terbalik roof, for rain masks and water effects in a scene. */
export const BF = {
	/** top of the raised side walls */
	wallTop: ybf(x1) - 0.03,
	eave: EAVE,
	back: ZB,
	/** talang: inner x half-width, inner bottom and rim (house space) */
	talang: {w: TAL_W, bottom: TAL_BOT + 0.012, rim: TAL_TOP},
	/** plafon underside */
	plafon: WT - 0.07,
	/** top of the genteng at |x| */
	tileTop: (x: number) => ybf(Math.min(Math.abs(x), EAVE)) + TILE_BASE + TILE,
};

/** Genteng courses per side, index 0 = the course at the valley (laid first), tails toward the middle. [uTail, uHead]. */
const BF_ROWS: [number, number][] = (() => {
	const out: [number, number][] = [];
	let ua = TAL_W + 0.03;
	const end = EAVE + 0.05;
	while (ua < end - 0.001) {
		const ub = Math.min(end, ua + TILE_ROW);
		out.push([ua, ub]);
		ua = ub;
	}
	return out;
})();
const BF_RENG = BF_ROWS.map(([, ub]) => Math.min(EAVE - 0.04, ub + TILE_LAP - 0.02));
const BF_GORDING = [0.42, 1.45, 2.42];

const BF_COURSES = new Map<string, THREE.BufferGeometry>();
const bfCourseGeo = (s: number, kk: number) => {
	const key = `${s}:${kk}`;
	const hit = BF_COURSES.get(key);
	if (hit) return hit;
	const [ua, ub] = BF_ROWS[kk];
	const uHead = Math.min(EAVE + 0.05, ub + TILE_LAP);
	const top = new THREE.Vector3(s * uHead, ybf(uHead) + TILE_BASE, 0);
	const low = new THREE.Vector3(s * ua, ybf(ua) + TILE_BASE + TILE_LIFT, 0);
	const D = low.clone().sub(top);
	const len = D.length();
	D.normalize();
	let N = new THREE.Vector3(-D.y, D.x, 0);
	if (N.y < 0) N.negate();
	const A = new THREE.Vector3().crossVectors(N, D);
	const proto = tileGeo(len);
	const rnd = mulberry32(5000 + kk * 13 + (s > 0 ? 3 : 0));
	const parts: THREE.BufferGeometry[] = [];
	for (let j = 0; j < TILE_COUNT; j++) {
		const zc = -TILE_W / 2 - j * TILE_W;
		// laid in a hurry: more off than a careful tukang
		const jig = new THREE.Matrix4()
			.makeRotationX((rnd() - 0.5) * 0.035)
			.multiply(new THREE.Matrix4().makeRotationY((rnd() - 0.5) * 0.03))
			.multiply(new THREE.Matrix4().makeRotationZ((rnd() - 0.5) * 0.03))
			.setPosition((rnd() - 0.5) * 0.01, rnd() * 0.005, (rnd() - 0.5) * 0.01);
		const m = new THREE.Matrix4().makeBasis(A, N, D).setPosition(top.x, top.y, zc).multiply(jig);
		const g = proto.clone();
		const c = new THREE.Color(pick(rnd, CLAY));
		if (rnd() > 0.8) c.lerp(new THREE.Color('#5E3A28'), 0.3);
		c.multiplyScalar(0.92 + rnd() * 0.14);
		const lp = g.getAttribute('position');
		const n = lp.count;
		const col = new Float32Array(n * 3);
		const v = new THREE.Color();
		const dirt = new THREE.Color('#4A3326');
		for (let i = 0; i < n; i++) {
			const t = lp.getZ(i) / len;
			v.copy(c).lerp(dirt, 0.16 * smooth(clamp01((t - 0.45) / 0.55)));
			col.set([v.r, v.g, v.b], i * 3);
		}
		g.setAttribute('color', new THREE.BufferAttribute(col, 3));
		g.applyMatrix4(m);
		parts.push(g);
	}
	const merged = mergeGeometries(parts, false) ?? proto;
	BF_COURSES.set(key, merged);
	return merged;
};
const BfCourse: React.FC<{s: number; kk: number; mat: THREE.Material}> = ({s, kk, mat}) => {
	const geo = useMemo(() => bfCourseGeo(s, kk), [s, kk]);
	return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
};

/** Galvanised box talang down the middle (cut at z = 0), its water and a far too small downpipe at the back. */
const MiddleTalang: React.FC<{k: Kit; air: number}> = ({k, air}) => {
	const w = TAL_W;
	const th = 0.012;
	const za = ZB - 0.02;
	const water = useMemo(() => new THREE.MeshPhysicalMaterial({color: '#6E8E9A', roughness: 0.08, metalness: 0, transmission: 0, transparent: true, opacity: 0.82, envMapIntensity: 1.2}), []);
	const level = TAL_BOT + th + (TAL_TOP - TAL_BOT - th) * clamp01(air);
	return (
		<group>
			{/* balok under the talang, on the truss posts */}
			<B min={[-0.08, TIE - 0.02, za]} max={[0.08, TAL_BOT - 0.005, 0]} mat={k.lightWood} sec={k.lightWood} />
			{/* the U box: bottom + two sides */}
			<B min={[-w - th, TAL_BOT, za]} max={[w + th, TAL_BOT + th, 0]} mat={k.galv} sec={k.galv} />
			{[-1, 1].map((s) => (
				<B key={s} min={[s > 0 ? w : -w - th, TAL_BOT, za]} max={[s > 0 ? w + th : -w, TAL_TOP, 0]} mat={k.galv} sec={k.galv} />
			))}
			<B min={[-w - th, TAL_BOT, za - th]} max={[w + th, TAL_TOP, za]} mat={k.galv} />
			{air > 0.01 ? <B min={[-w, TAL_BOT + th, za]} max={[w, level, -0.004]} mat={water} sec={water} /> : null}
			{/* the outlet: one small pipe at the back end */}
			<Rod a={[0, TAL_BOT, za + 0.12]} b={[0, TAL_BOT - 0.25, za + 0.12]} r={0.03} mat={k.pvc} />
			<Rod a={[0, TAL_BOT - 0.25, za + 0.12]} b={[0, TAL_BOT - 0.25, z0 - 0.02]} r={0.03} mat={k.pvc} />
		</group>
	);
};

type ButterflyProps = {k: Kit; mats: LayerMats; genteng: number; reng: number; usuk: number; gording: number; kudaKuda: number; listplang: number; air: number};

const ButterflyRoof: React.FC<ButterflyProps> = ({k, mats, genteng, reng, usuk, gording, kudaKuda, listplang, air}) => {
	const nT = BF_ROWS.length;
	const xe = x1 - 0.06;
	return (
		<group>
			{/* inverted kuda-kuda: tie beam, two top chords falling to the middle, posts on the raised walls, struts */}
			{TRUSS_Z.map((z, i) => (
				<Lift key={z} p={pres(kudaKuda, TRUSS_Z.length - 1 - i, TRUSS_Z.length)} dy={1.2}>
					<P pts={stick([x0 - 0.05, WT + 0.06], [x1 + 0.05, WT + 0.06], 0.12)} za={z - 0.04} zb={z + 0.04} mat={mats.kudaEnd} cap={mats.kuda} />
					{[-1, 1].map((s) => (
						<React.Fragment key={s}>
							<P pts={onSlope(s, 0.08, x1 + 0.05, -0.13, 0.13, ybf)} za={z - 0.04} zb={z + 0.04} mat={mats.kudaEnd} cap={mats.kuda} />
							<P pts={stick([s * xe, TIE - 0.02], [s * xe, ybf(xe) - 0.1], 0.1)} za={z - 0.04} zb={z + 0.04} mat={mats.kudaEnd} cap={mats.kuda} />
							<P pts={stick([s * 0.25, TIE], [s * 1.35, ybf(1.35) - 0.12], 0.08)} za={z - 0.035} zb={z + 0.035} mat={mats.kudaEnd} cap={mats.kuda} />
						</React.Fragment>
					))}
				</Lift>
			))}
			{/* gording on each slope */}
			{[-1, 1].flatMap((s) =>
				BF_GORDING.map((u, j) => (
					<Lift key={`${s}${u}`} p={pres(gording, j, BF_GORDING.length)}>
						<P pts={onSlope(s, u - 0.05, u + 0.05, 0, G_H, ybf)} za={ZB + 0.1} zb={-0.02} mat={mats.gording} cap={mats.gordingEnd} />
					</Lift>
				)),
			)}
			{/* usuk from the talang up to the high eave */}
			{[-1, 1].flatMap((s) =>
				USUK_Z.map((z, i) => (
					<Lift key={`${s}${z}`} p={pres(usuk, USUK_Z.length - 1 - i, USUK_Z.length)}>
						<P pts={onSlope(s, TAL_W + 0.03, EAVE, G_H, U_H, ybf)} za={z - 0.025} zb={z + 0.025} mat={mats.usuk} />
					</Lift>
				)),
			)}
			{/* reng */}
			{[-1, 1].flatMap((s) =>
				BF_RENG.map((u, kk) => (
					<Lift key={`${s}${u}`} p={pres(reng, kk, BF_RENG.length)} dy={0.5}>
						<P pts={onSlope(s, u - 0.02, u + 0.02, G_H + U_H, R_H, ybf)} za={ZB} zb={0} mat={mats.reng} />
					</Lift>
				)),
			)}
			{/* genteng: valley course first in, high-eave course first out */}
			{[-1, 1].flatMap((s) =>
				BF_ROWS.map((_, kk) => (
					<Lift key={`${s}${kk}`} p={pres(genteng, kk, nT)} dy={0.45}>
						<BfCourse s={s} kk={kk} mat={mats.genteng} />
					</Lift>
				)),
			)}
			<MiddleTalang k={k} air={air} />
			{/* listplang on the high eaves, verge boards at the back, soffit under the overhangs */}
			<Lift p={listplang} dy={0.5}>
				{[-1, 1].map((s) => (
					<B
						key={s}
						min={[s > 0 ? EAVE : -EAVE - 0.025, ybf(EAVE) - 0.12, ZB - 0.06]}
						max={[s > 0 ? EAVE + 0.025 : -EAVE, ybf(EAVE) + TILE_BASE + 0.05, 0]}
						mat={k.fascia}
						sec={k.lightWood}
					/>
				))}
				{[-1, 1].map((s) => (
					<P key={`r${s}`} pts={onSlope(s, TAL_W, EAVE + 0.025, G_H - 0.06, 0.3, ybf)} za={ZB - 0.085} zb={ZB - 0.06} mat={k.fascia} />
				))}
				{[-1, 1].map((s) => (
					<B key={`sf${s}`} min={[s > 0 ? x1 : -EAVE, BF.wallTop - 0.012, ZB - 0.06]} max={[s > 0 ? EAVE : x0, BF.wallTop, 0]} mat={k.soffit} sec={k.lightWood} />
				))}
			</Lift>
		</group>
	);
};


// ---------------------------------------------------------------------------
// Plafon (gypsum panels) + cornice
// ---------------------------------------------------------------------------

const PANELS: {min: V3; max: V3; k: number}[] = (() => {
	const xs = [x0 + T, -1.2, 0, 1.2, x1 - T];
	const zs = [0, -1.2, -2.4, -3.6, -4.8, z0 + T];
	const out: {min: V3; max: V3; k: number}[] = [];
	for (let j = 0; j < zs.length - 1; j++)
		for (let i = 0; i < xs.length - 1; i++) out.push({min: [xs[i], WT - 0.07, zs[j + 1]], max: [xs[i + 1], WT - 0.055, zs[j]], k: 0});
	const n = out.length;
	out.forEach((p, idx) => (p.k = n - 1 - idx));
	return out;
})();

const Plafon: React.FC<{k: Kit; mat: THREE.Material; amount: number}> = ({k, mat, amount}) => {
	const cp = pres(amount, PANELS.length - 1, PANELS.length);
	const y = WT - 0.07;
	return (
		<group>
			{PANELS.map((pn, i) => {
				const p = pres(amount, pn.k, PANELS.length);
				if (p <= 0.002) return null;
				const fall = 1 - smooth(p);
				const cx = (pn.min[0] + pn.max[0]) / 2;
				const cz = (pn.min[2] + pn.max[2]) / 2;
				return (
					<group key={i} position={[cx, -fall * (WT - 0.6), cz]} rotation={[fall * 0.5 * (i % 2 ? 1 : -1), 0, fall * 0.3]}>
						<B min={[pn.min[0] - cx, pn.min[1], pn.min[2] - cz]} max={[pn.max[0] - cx, pn.max[1], pn.max[2] - cz]} mat={mat} sec={mat} uvOffset={[cx, 0, cz]} />
					</group>
				);
			})}
			{/* list profil (cornice) where the ceiling meets the walls */}
			<Lift p={cp} dy={-0.4}>
				<B min={[x0 + T, y - 0.035, z0 + T]} max={[x1 - T, y, z0 + T + 0.045]} mat={k.paintTrim} />
				<B min={[x0 + T, y - 0.07, z0 + T]} max={[x1 - T, y - 0.035, z0 + T + 0.02]} mat={k.paintTrim} />
				<B min={[x0 + T, y - 0.035, z0 + T]} max={[x0 + T + 0.045, y, 0]} mat={k.paintTrim} sec={k.paintTrim} />
				<B min={[x0 + T, y - 0.07, z0 + T]} max={[x0 + T + 0.02, y - 0.035, 0]} mat={k.paintTrim} sec={k.paintTrim} />
				<B min={[x1 - T - 0.045, y - 0.035, z0 + T]} max={[x1 - T, y, 0]} mat={k.paintTrim} sec={k.paintTrim} />
				<B min={[x1 - T - 0.02, y - 0.07, z0 + T]} max={[x1 - T, y - 0.035, 0]} mat={k.paintTrim} sec={k.paintTrim} />
			</Lift>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Joinery: window (kusen + casement sashes + louvred bovenlicht) and panel door
// ---------------------------------------------------------------------------

/** Window in a hole of width w, sill at y, glazed height h + BOV louvres. Local: exterior face z = 0, interior z = -T. */
const Window: React.FC<{k: Kit; w: number; h: number; y: number; teralis?: boolean; streaks?: boolean}> = ({k, w, h, y, teralis = false, streaks = true}) => {
	const f = 0.055;
	const zo = -0.015;
	const zi = -0.115;
	const H = h + BOV;
	const X0 = -w / 2;
	const X1 = w / 2;
	const yT = y + h;
	const sf = 0.045;
	const nL = Math.floor((H - h - 0.03 - f) / 0.035);
	const nBars = Math.max(3, Math.round((w - 2 * f) / 0.13));
	return (
		<group>
			{/* kusen */}
			<B min={[X0, y, zi]} max={[X0 + f, y + H, zo]} mat={k.kusen} />
			<B min={[X1 - f, y, zi]} max={[X1, y + H, zo]} mat={k.kusen} />
			<B min={[X0 + f, y + H - f, zi]} max={[X1 - f, y + H, zo]} mat={k.kusen} />
			<B min={[X0 + f, y, zi]} max={[X1 - f, y + f * 0.8, zo]} mat={k.kusen} />
			<B min={[X0 + f, yT - 0.015, zi]} max={[X1 - f, yT + 0.035, zo]} mat={k.kusen} />
			{/* two casement sashes with glass */}
			{[
				[X0 + f, 0],
				[0, X1 - f],
			].map(([sa, sb]) => (
				<group key={sa}>
					<B min={[sa, y + f * 0.8, -0.078]} max={[sa + sf, yT - 0.015, -0.035]} mat={k.kusen} />
					<B min={[sb - sf, y + f * 0.8, -0.078]} max={[sb, yT - 0.015, -0.035]} mat={k.kusen} />
					<B min={[sa + sf, y + f * 0.8, -0.078]} max={[sb - sf, y + f * 0.8 + sf * 1.4, -0.035]} mat={k.kusen} />
					<B min={[sa + sf, yT - 0.015 - sf, -0.078]} max={[sb - sf, yT - 0.015, -0.035]} mat={k.kusen} />
					<mesh position={[(sa + sb) / 2, (y + f * 0.8 + sf * 1.4 + yT - 0.015 - sf) / 2, -0.057]} material={k.glass}>
						<boxGeometry args={[sb - sa - 2 * sf, yT - 0.015 - sf - (y + f * 0.8 + sf * 1.4), 0.005]} />
					</mesh>
					{/* casement stay + handle */}
					<B min={[(sa + sb) / 2 + (sa < 0 ? 0.08 : -0.08) - 0.01, y + h * 0.5, -0.09]} max={[(sa + sb) / 2 + (sa < 0 ? 0.08 : -0.08) + 0.01, y + h * 0.5 + 0.09, -0.078]} mat={k.steel} />
				</group>
			))}
			{/* louvred bovenlicht */}
			{Array.from({length: nL}, (_, i) => {
				const yy = yT + 0.035 + 0.018 + i * 0.035;
				return (
					<mesh key={i} position={[0, yy, (zo + zi) / 2]} rotation={[-0.75, 0, 0]} material={k.kusen} castShadow receiveShadow>
						<boxGeometry args={[w - 2 * f, 0.006, 0.05]} />
					</mesh>
				);
			})}
			{/* exterior concrete sill with drip, interior marble sill */}
			<B min={[X0 - 0.05, y - 0.045, -0.02]} max={[X1 + 0.05, y + 0.004, 0.055]} mat={k.paintTrim} />
			<B min={[X0 - 0.03, y - 0.025, -T - 0.03]} max={[X1 + 0.03, y + 0.004, zi]} mat={k.marble} />
			{/* teralis (iron security grille) in the outer reveal */}
			{teralis ? (
				<group>
					{Array.from({length: nBars}, (_, i) => {
						const x = X0 + f + ((w - 2 * f) * (i + 0.5)) / nBars;
						return <B key={i} min={[x - 0.007, y + f, -0.014]} max={[x + 0.007, yT, -0.004]} mat={k.ironBlack} />;
					})}
					{[y + f + 0.15, yT - 0.15].map((yy) => (
						<B key={yy} min={[X0 + f, yy, -0.016]} max={[X1 - f, yy + 0.025, -0.002]} mat={k.ironBlack} />
					))}
				</group>
			) : null}
			{streaks ? <Quad axis="z" at={0.002} a={[X0 - 0.02, y - 0.5]} b={[X1 + 0.02, y - 0.045]} mat={k.streak} /> : null}
		</group>
	);
};

/** Raised-panel door leaf, local: hinge edge at x = 0, leaf in x ∈ [0, W], z ∈ [-0.035, 0], outside = +z. */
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

const DoorLeaf: React.FC<{k: Kit; W: number; H: number}> = ({k, W, H}) => {
	const stile = 0.11;
	const mid = 0.09;
	const pw = (W - 2 * stile - mid) / 2;
	const rows: [number, number][] = [
		[0.16, 0.86],
		[1.06, H - 0.13],
	];
	const geos = useMemo(() => rows.map(([a, b]) => panelGeo(pw - 0.056, b - a - 0.056)), [pw, H]); // eslint-disable-line react-hooks/exhaustive-deps
	return (
		<group>
			<B min={[0, 0.006, -0.035]} max={[W, H, 0]} mat={k.doorWood} />
			{[1, -1].flatMap((side) =>
				rows.flatMap(([a, b], r) =>
					[0, 1].map((c) => {
						const cx = stile + pw / 2 + c * (pw + mid);
						const cy = (a + b) / 2;
						return (
							<group key={`${side}${r}${c}`}>
								{/* recessed groove frame */}
								<B min={[cx - pw / 2, a, side > 0 ? -0.001 : -0.036]} max={[cx + pw / 2, a + 0.012, side > 0 ? 0.002 : -0.034]} mat={k.darkWood} />
								<mesh geometry={geos[r]} position={[cx, cy, side > 0 ? 0 : -0.035]} rotation={[0, side > 0 ? 0 : Math.PI, 0]} material={k.doorWood} castShadow receiveShadow />
							</group>
						);
					}),
				),
			)}
			{/* lever handles both sides + key plate */}
			{[1, -1].map((side) => (
				<group key={side} position={[W - 0.075, 1.0, side > 0 ? 0.004 : -0.039]}>
					<B min={[-0.02, -0.11, -0.003]} max={[0.02, 0.07, 0.003]} mat={k.steel} />
					<Rod a={[0, 0.03, 0]} b={[0, 0.03, side * 0.05]} r={0.009} mat={k.steel} />
					<Rod a={[0, 0.03, side * 0.05]} b={[-0.12, 0.03, side * 0.055]} r={0.009} mat={k.steel} />
					<mesh position={[0, -0.06, side * 0.004]} rotation={[Math.PI / 2, 0, 0]} material={k.ironBlack}>
						<cylinderGeometry args={[0.006, 0.006, 0.004, 10]} />
					</mesh>
				</group>
			))}
			{/* hinges */}
			{[0.2, 1.0, H - 0.25].map((yy) => (
				<B key={yy} min={[-0.004, yy, -0.03]} max={[0.012, yy + 0.1, 0.003]} mat={k.brass} />
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Interior
// ---------------------------------------------------------------------------

export const PERABOT = ['meja', 'kursi', 'sofa', 'meja-samping', 'tanaman'] as const;
export type Perabot = (typeof PERABOT)[number];
export const perabotWindow = (p: Perabot): [number, number] => {
	const i = PERABOT.indexOf(p);
	return [i / PERABOT.length, (i + 1) / PERABOT.length];
};
const HOME: Record<Perabot, [number, number]> = {
	meja: [-1.05, -3.85],
	kursi: [-1.9, -2.9],
	sofa: [-0.95, -5.5],
	'meja-samping': [1.85, -1.0],
	tanaman: [1.95, -5.45],
};
const DOOR_IN: [number, number] = [x1 - 0.45, (DOOR.z0 + DOOR.z1) / 2];
const DOOR_OUT: [number, number] = [x1 + 1.7, (DOOR.z0 + DOOR.z1) / 2];

const Mover: React.FC<{p: Perabot; amount: number; children: React.ReactNode}> = ({p, amount, children}) => {
	const [a, b] = perabotWindow(p);
	const q = clamp01((amount - a) / (b - a));
	if (q >= 0.999) return null;
	const h = HOME[p];
	let x = h[0];
	let z = h[1];
	let y = 0;
	if (q > 0) {
		if (q < 0.6) {
			const kk = smooth(q / 0.6);
			x = h[0] + (DOOR_IN[0] - h[0]) * kk;
			z = h[1] + (DOOR_IN[1] - h[1]) * kk;
		} else {
			const kk = smooth((q - 0.6) / 0.4);
			x = DOOR_IN[0] + (DOOR_OUT[0] - DOOR_IN[0]) * kk;
			z = DOOR_IN[1];
			y = -FL * kk;
		}
		y += 0.12 * Math.sin(Math.min(1, q * 1.2) * Math.PI);
	}
	return <group position={[x - h[0], y, z - h[1]]}>{children}</group>;
};

/** Soft contact shadow on the floor, w × d centred at (x, z), lying at height y. */
const Contact: React.FC<{k: Kit; x: number; z: number; w: number; d: number; y?: number; o?: number}> = ({k, x, z, w, d, y = FL + 0.004, o = 1}) => (
	<mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} material={o < 1 ? k.contactSoft : k.contact} renderOrder={3}>
		<planeGeometry args={[w, d]} />
	</mesh>
);

/** Upholstered couch, local origin = centre of the footprint on the floor, facing +z. */
const Couch: React.FC<{k: Kit; W: number; D: number; seats: number; fabric: THREE.Material}> = ({k, W, D, seats, fabric}) => {
	const armW = 0.17;
	const legH = 0.09;
	const baseH = 0.22;
	const armH = 0.64;
	const backH = 0.9;
	const backT = 0.2;
	const Wi = W - 2 * armW;
	const cw = Wi / seats;
	const seatTop = legH + baseH;
	return (
		<group>
			<RoundedBox args={[W, baseH, D]} radius={0.025} smoothness={3} position={[0, legH + baseH / 2, 0]} material={fabric} castShadow receiveShadow />
			{[-1, 1].map((s) => (
				<RoundedBox key={s} args={[armW, armH - legH, D]} radius={0.05} smoothness={3} position={[s * (W / 2 - armW / 2), legH + (armH - legH) / 2, 0]} material={fabric} castShadow receiveShadow />
			))}
			<RoundedBox args={[Wi + 0.02, backH - seatTop, backT]} radius={0.04} smoothness={3} position={[0, seatTop + (backH - seatTop) / 2, -D / 2 + backT / 2]} material={fabric} castShadow receiveShadow />
			{Array.from({length: seats}, (_, i) => {
				const cx = -Wi / 2 + cw * (i + 0.5);
				return (
					<group key={i}>
						<RoundedBox args={[cw - 0.012, 0.13, D - backT - 0.02]} radius={0.05} smoothness={4} position={[cx, seatTop + 0.06, backT / 2 - 0.0]} material={fabric} castShadow receiveShadow />
						<RoundedBox args={[cw - 0.03, 0.44, 0.15]} radius={0.065} smoothness={4} position={[cx, seatTop + 0.33, -D / 2 + backT + 0.07]} rotation={[-0.13, 0, 0]} material={fabric} castShadow receiveShadow />
					</group>
				);
			})}
			{[-1, 1].flatMap((sx) =>
				[-1, 1].map((sz) => (
					<mesh key={`${sx}${sz}`} position={[sx * (W / 2 - 0.07), legH / 2, sz * (D / 2 - 0.07)]} material={k.darkWood} castShadow>
						<cylinderGeometry args={[0.022, 0.014, legH, 10]} />
					</mesh>
				)),
			)}
		</group>
	);
};

const leafGeo = (() => {
	let g: THREE.BufferGeometry | null = null;
	return () => {
		if (g) return g;
		const s = new THREE.Shape();
		s.moveTo(0, 0);
		s.bezierCurveTo(0.07, 0.03, 0.1, 0.17, 0.0, 0.28);
		s.bezierCurveTo(-0.1, 0.17, -0.07, 0.03, 0, 0);
		g = new THREE.ShapeGeometry(s, 8);
		// a little fold along the midrib
		const p = g.getAttribute('position');
		for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.35);
		g.computeVertexNormals();
		return g;
	};
})();

const Plant: React.FC<{k: Kit}> = ({k}) => {
	const potGeo = useMemo(
		() =>
			new THREE.LatheGeometry(
				[
					[0, 0],
					[0.15, 0],
					[0.19, 0.36],
					[0.215, 0.37],
					[0.215, 0.42],
					[0.19, 0.42],
					[0.185, 0.38],
				].map(([r, y]) => new THREE.Vector2(r, y)),
				28,
			),
		[],
	);
	const leaves = useMemo(() => {
		const rnd = mulberry32(77);
		return Array.from({length: 26}, (_, i) => {
			const h = 0.55 + (i / 26) * 0.85 + rnd() * 0.05;
			const ang = i * 2.4 + rnd() * 0.5;
			return {
				pos: [Math.cos(ang) * 0.03, h, Math.sin(ang) * 0.03] as V3,
				rot: [0.6 + rnd() * 0.7, ang, 0] as V3,
				s: 0.75 + rnd() * 0.45 - (i > 20 ? 0.2 : 0),
				light: rnd() > 0.55,
			};
		});
	}, []);
	return (
		<group>
			<mesh geometry={potGeo} material={k.terracotta} castShadow receiveShadow />
			<mesh position={[0, 0.39, 0]} rotation={[-Math.PI / 2, 0, 0]} material={k.soil}>
				<circleGeometry args={[0.188, 24]} />
			</mesh>
			<Rod a={[0, 0.38, 0]} b={[0.03, 1.45, 0.02]} r={0.016} r2={0.008} mat={k.stem} />
			{leaves.map((l, i) => (
				<group key={i} position={l.pos} rotation={[0, l.rot[1], 0]}>
					<mesh geometry={leafGeo()} rotation={[l.rot[0], 0, 0]} scale={l.s} material={l.light ? k.leafLight : k.leaf} castShadow />
				</group>
			))}
		</group>
	);
};

/** Pleated curtain panel hanging in the xy plane, folds in z. */
const Curtain: React.FC<{k: Kit; w: number; h: number}> = ({k, w, h}) => {
	const geo = useMemo(() => {
		const g = new THREE.PlaneGeometry(w, h, 40, 6);
		const p = g.getAttribute('position');
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i);
			const y = p.getY(i);
			const tight = 0.6 + 0.4 * ((y + h / 2) / h);
			p.setZ(i, Math.sin((x / w) * Math.PI * 9) * 0.035 * tight);
		}
		g.computeVertexNormals();
		return g;
	}, [w, h]);
	return <mesh geometry={geo} material={k.linen} castShadow receiveShadow />;
};

const Furniture: React.FC<{k: Kit; perabot: number; terpal: number}> = ({k, perabot, terpal}) => {
	const zb = z0 + T;
	const books = useMemo(() => {
		const rnd = mulberry32(8);
		const out: {min: V3; max: V3; mat: THREE.Material}[] = [];
		for (const y of [FL + 0.08, FL + 0.5, FL + 0.95, FL + 1.4]) {
			let z = -4.91;
			const end = -4.09 - rnd() * 0.25;
			while (z < end) {
				const w = 0.025 + rnd() * 0.045;
				const h = 0.2 + rnd() * 0.12;
				const d = 0.15 + rnd() * 0.07;
				out.push({min: [x0 + T + 0.03, y, z], max: [x0 + T + 0.03 + d, y + h, z + w], mat: pick(rnd, k.books)});
				z += w + 0.003;
			}
		}
		return out;
	}, [k]);
	const tk = smooth(clamp01(terpal));
	const sx0 = x0 + T;
	return (
		<group>
			{/* rug stays */}
			<mesh position={[-0.65, FL + 0.006, -3.6]} rotation={[-Math.PI / 2, 0, 0]} material={k.rug} receiveShadow>
				<planeGeometry args={[2.7, 2.2]} />
			</mesh>
			{/* coffee table + mug + vase + magazine */}
			<Mover p="meja" amount={perabot}>
				<Contact k={k} x={-1.05} z={-3.85} w={1.25} d={0.8} y={FL + 0.009} o={0.5} />
				<RoundedBox args={[1.0, 0.035, 0.58]} radius={0.01} smoothness={2} position={[-1.05, FL + 0.42, -3.85]} material={k.lightWood} castShadow receiveShadow />
				<B min={[-1.5, FL + 0.12, -4.08]} max={[-0.6, FL + 0.14, -3.62]} mat={k.lightWood} />
				{[-1.5, -0.6].flatMap((x) =>
					[-4.08, -3.62].map((z) => <Rod key={`${x}${z}`} a={[x, FL, z]} b={[x, FL + 0.405, z]} r={0.016} r2={0.022} mat={k.darkWood} />),
				)}
				<group position={[-1.3, FL + 0.4375, -3.78]}>
					<mesh position={[0, 0.045, 0]} material={k.ceramicBlue} castShadow>
						<cylinderGeometry args={[0.037, 0.033, 0.09, 20, 1]} />
					</mesh>
					<mesh position={[0.045, 0.048, 0]} rotation={[0, 0, Math.PI / 2]} material={k.ceramicBlue}>
						<torusGeometry args={[0.022, 0.006, 8, 16]} />
					</mesh>
				</group>
				<B min={[-1.02, FL + 0.4375, -4.02]} max={[-0.78, FL + 0.445, -3.72]} mat={k.paper} />
				<group position={[-0.78, FL + 0.4375, -3.9]}>
					<mesh position={[0, 0.09, 0]} material={k.ceramic} castShadow>
						<cylinderGeometry args={[0.035, 0.05, 0.18, 20]} />
					</mesh>
					{[0, 1, 2, 3, 4].map((i) => {
						const a = (i / 5) * Math.PI * 2;
						const tip: V3 = [Math.cos(a) * 0.07, 0.36 + (i % 2) * 0.05, Math.sin(a) * 0.07];
						return (
							<group key={i}>
								<Rod a={[0, 0.15, 0]} b={tip} r={0.003} mat={k.leaf} />
								<mesh position={tip} material={i % 2 ? k.flowerWhite : k.flower}>
									<icosahedronGeometry args={[0.028, 1]} />
								</mesh>
							</group>
						);
					})}
				</group>
			</Mover>
			{/* sofa against the back wall, with throw pillows */}
			<Mover p="sofa" amount={perabot}>
				<Contact k={k} x={-0.95} z={zb + 0.42} w={2.35} d={1.15} y={FL + 0.009} />
				<group position={[-0.95, FL, zb + 0.44]}>
					<Couch k={k} W={2.0} D={0.84} seats={2} fabric={k.fabricTeal} />
					{/* throw pillows resting on the seat, leaning on the back cushions (front face z ≈ -0.075) */}
					<RoundedBox args={[0.4, 0.38, 0.12]} radius={0.06} smoothness={4} position={[-0.6, 0.635, 0.0]} rotation={[-0.25, 0.25, 0.08]} material={k.fabricMustard} castShadow />
					<RoundedBox args={[0.38, 0.36, 0.12]} radius={0.06} smoothness={4} position={[0.62, 0.625, 0.0]} rotation={[-0.25, -0.2, -0.1]} material={k.fabricCream} castShadow />
				</group>
			</Mover>
			{/* armchair near the left wall, facing +x */}
			<Mover p="kursi" amount={perabot}>
				<Contact k={k} x={-1.92} z={-2.925} w={1.0} d={1.0} y={FL + 0.009} />
				<group position={[-1.92, FL, -2.925]} rotation={[0, Math.PI / 2, 0]}>
					<Couch k={k} W={0.78} D={0.76} seats={1} fabric={k.fabricRust} />
				</group>
			</Mover>
			{/* open bookshelf on the left wall (heavy: stays, covered by the terpal) */}
			<Contact k={k} x={sx0 + 0.16} z={-4.5} w={0.55} d={1.15} />
			<group>
				<B min={[sx0, FL, -4.95]} max={[sx0 + 0.32, FL + 1.85, -4.932]} mat={k.darkWood} />
				<B min={[sx0, FL, -4.068]} max={[sx0 + 0.32, FL + 1.85, -4.05]} mat={k.darkWood} />
				<B min={[sx0, FL, -4.95]} max={[sx0 + 0.012, FL + 1.85, -4.05]} mat={k.darkWood} />
				<B min={[sx0, FL + 1.832, -4.95]} max={[sx0 + 0.32, FL + 1.85, -4.05]} mat={k.darkWood} />
				<B min={[sx0 + 0.29, FL, -4.932]} max={[sx0 + 0.32, FL + 0.06, -4.068]} mat={k.darkWood} />
				{[FL + 0.06, FL + 0.48, FL + 0.93, FL + 1.38].map((y) => (
					<B key={y} min={[sx0 + 0.012, y, -4.932]} max={[sx0 + 0.32, y + 0.02, -4.068]} mat={k.darkWood} />
				))}
				{books.map((b, i) => (
					<B key={i} min={b.min} max={b.max} mat={b.mat} />
				))}
				{/* a lying stack + a small box on the top shelf */}
				<B min={[sx0 + 0.04, FL + 1.4, -4.3]} max={[sx0 + 0.27, FL + 1.43, -4.1]} mat={k.books[1]} />
				<B min={[sx0 + 0.05, FL + 1.43, -4.28]} max={[sx0 + 0.25, FL + 1.455, -4.12]} mat={k.books[5]} />
			</group>
			{tk > 0.002 ? (
				<group>
					<B min={[sx0 + 0.005, FL + 1.93 - 1.93 * tk, -5.0]} max={[sx0 + 0.4, FL + 1.93, -4.0]} mat={k.tarp} />
					<B min={[sx0 + 0.4, FL + 1.93 - 1.93 * tk, -4.7]} max={[sx0 + 0.405, FL + 1.93 - 0.05, -4.66]} mat={k.tarpDark} />
					<B min={[sx0 + 0.4, FL + 1.93 - 1.93 * tk, -4.35]} max={[sx0 + 0.405, FL + 1.93 - 0.05, -4.31]} mat={k.tarpDark} />
				</group>
			) : null}
			{/* framed painting above the sofa */}
			<B min={[-1.47, 1.55, zb]} max={[-0.43, 2.2, zb + 0.03]} mat={k.darkWood} />
			<B min={[-1.43, 1.59, zb + 0.03]} max={[-0.47, 2.16, zb + 0.032]} mat={k.paper} />
			<mesh position={[-0.95, 1.875, zb + 0.034]} material={k.painting}>
				<planeGeometry args={[0.8, 0.45]} />
			</mesh>
			{/* wall clock (left wall) */}
			<group position={[sx0 + 0.02, 2.35, -2.0]} rotation={[0, Math.PI / 2, 0]}>
				<mesh rotation={[Math.PI / 2, 0, 0]} material={k.darkWood} castShadow>
					<cylinderGeometry args={[0.17, 0.17, 0.04, 36]} />
				</mesh>
				<mesh position={[0, 0, 0.021]} material={k.paper}>
					<circleGeometry args={[0.15, 36]} />
				</mesh>
				{Array.from({length: 12}, (_, i) => {
					const a = (i / 12) * Math.PI * 2;
					return (
						<mesh key={i} position={[Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0.023]} rotation={[0, 0, -a]} material={k.ironBlack}>
							<planeGeometry args={[0.008, i % 3 ? 0.018 : 0.03]} />
						</mesh>
					);
				})}
				<mesh position={[0.025, 0.03, 0.025]} rotation={[0, 0, -0.7]} material={k.ironBlack}>
					<planeGeometry args={[0.01, 0.09]} />
				</mesh>
				<mesh position={[-0.035, 0.018, 0.026]} rotation={[0, 0, 1.1]} material={k.ironBlack}>
					<planeGeometry args={[0.007, 0.12]} />
				</mesh>
			</group>
			{/* pleated curtains + rod at the back window */}
			<group position={[WIN_B.x0 - 0.17, 0.85 + 1.55 / 2, zb + 0.09]}>
				<Curtain k={k} w={0.36} h={1.55} />
			</group>
			<group position={[WIN_B.x1 + 0.17, 0.85 + 1.55 / 2, zb + 0.09]}>
				<Curtain k={k} w={0.36} h={1.55} />
			</group>
			<Rod a={[WIN_B.x0 - 0.42, 2.44, zb + 0.09]} b={[WIN_B.x1 + 0.42, 2.44, zb + 0.09]} r={0.012} mat={k.steel} />
			{[WIN_B.x0 - 0.42, WIN_B.x1 + 0.42].map((x) => (
				<mesh key={x} position={[x, 2.44, zb + 0.09]} material={k.steel}>
					<sphereGeometry args={[0.022, 12, 10]} />
				</mesh>
			))}
			{/* potted fiddle-leaf fig in the corner */}
			<Mover p="tanaman" amount={perabot}>
				<Contact k={k} x={1.95} z={-5.45} w={0.65} d={0.65} />
				<group position={[1.95, FL, -5.45]}>
					<Plant k={k} />
				</group>
			</Mover>
			{/* side table + table lamp near the front-right */}
			<Mover p="meja-samping" amount={perabot}>
				<Contact k={k} x={1.85} z={-1.0} w={0.8} d={0.7} o={0.5} />
				<group position={[1.85, FL, -1.0]}>
					<RoundedBox args={[0.6, 0.03, 0.5]} radius={0.008} smoothness={2} position={[0, 0.535, 0]} material={k.lightWood} castShadow receiveShadow />
					<B min={[-0.27, 0.38, -0.22]} max={[0.27, 0.52, 0.22]} mat={k.lightWood} />
					<B min={[-0.08, 0.43, 0.22]} max={[0.08, 0.45, 0.235]} mat={k.brass} />
					{[-1, 1].flatMap((a) => [-1, 1].map((b) => <Rod key={`${a}${b}`} a={[a * 0.26, 0, b * 0.21]} b={[a * 0.26, 0.52, b * 0.21]} r={0.014} r2={0.018} mat={k.lightWood} />))}
					<mesh position={[0, 0.65, 0]} material={k.ceramic} castShadow>
						<sphereGeometry args={[0.09, 20, 14]} />
					</mesh>
					<Rod a={[0, 0.72, 0]} b={[0, 0.86, 0]} r={0.008} mat={k.brass} />
					<mesh position={[0, 0.92, 0]} material={k.shade} castShadow>
						<cylinderGeometry args={[0.1, 0.16, 0.2, 28, 1, true]} />
					</mesh>
				</group>
			</Mover>
			{/* switch by the door, socket near the side table */}
			<B min={[x1 - T - 0.006, 1.32, -2.68]} max={[x1 - T, 1.4, -2.6]} mat={k.plastic} />
			<B min={[x1 - T - 0.008, 1.345, -2.655]} max={[x1 - T - 0.006, 1.375, -2.625]} mat={k.plasticGrey} />
			<B min={[x1 - T - 0.006, 0.3, -0.62]} max={[x1 - T, 0.38, -0.54]} mat={k.plastic} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Ceiling lamp
// ---------------------------------------------------------------------------

export const LAMPU = ['none', 'mati', 'nyala'] as const;
export type Lampu = (typeof LAMPU)[number];
export const LAMP_ANCHOR: V3 = [0.15, WT - 0.07, -3.2];

const CeilingLamp: React.FC<{k: Kit; state: Lampu}> = ({k, state}) => {
	if (state === 'none') return null;
	const on = state === 'nyala';
	return (
		<group position={LAMP_ANCHOR}>
			<mesh position={[0, -0.015, 0]} material={k.plastic}>
				<cylinderGeometry args={[0.07, 0.07, 0.03, 24]} />
			</mesh>
			<mesh position={[0, -0.08, 0]}>
				<sphereGeometry args={[0.055, 20, 14]} />
				{on ? <meshBasicMaterial color="#FFF1C8" /> : <meshStandardMaterial color="#E8E6E0" roughness={0.3} />}
			</mesh>
			{on ? (
				<mesh position={[0, -0.08, 0]}>
					<sphereGeometry args={[0.16, 16, 12]} />
					<meshBasicMaterial color="#FFE58A" transparent opacity={0.18} depthWrite={false} />
				</mesh>
			) : null}
			{on ? <pointLight position={[0, -0.14, 0]} intensity={3} distance={5} decay={1.6} color="#FFE2A8" /> : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Exterior: door + kusen, windows, step, luifel, AC, meters
// ---------------------------------------------------------------------------

const ACUnit: React.FC<{k: Kit}> = ({k}) => {
	const fanGeo = useMemo(() => new THREE.CircleGeometry(0.19, 40), []);
	return (
		<group>
			<RoundedBox args={[0.78, 0.55, 0.28]} radius={0.02} smoothness={3} position={[0, 0.275, 0.14]} material={k.plastic} castShadow receiveShadow />
			<mesh geometry={fanGeo} position={[-0.09, 0.275, 0.2805]} material={k.rubber} />
			{[0.04, 0.07, 0.1, 0.13, 0.16, 0.185].map((r) => (
				<mesh key={r} position={[-0.09, 0.275, 0.286]} material={k.plasticGrey}>
					<torusGeometry args={[r, 0.0018, 5, 48]} />
				</mesh>
			))}
			{[0, 1, 2].map((i) => (
				<mesh key={i} position={[-0.09, 0.275, 0.272]} rotation={[0, 0.35, (i / 3) * Math.PI * 2]} material={k.plasticGrey}>
					<boxGeometry args={[0.15, 0.06, 0.004]} />
				</mesh>
			))}
			<mesh position={[-0.09, 0.275, 0.283]} rotation={[Math.PI / 2, 0, 0]} material={k.plasticGrey}>
				<cylinderGeometry args={[0.03, 0.03, 0.01, 20]} />
			</mesh>
			{Array.from({length: 7}, (_, i) => (
				<B key={i} min={[0.17, 0.08 + i * 0.055, 0.279]} max={[0.35, 0.09 + i * 0.055, 0.283]} mat={k.plasticGrey} />
			))}
			{/* brackets */}
			{[-0.3, 0.3].map((x) => (
				<group key={x}>
					<B min={[x - 0.015, -0.04, -0.1]} max={[x + 0.015, 0.0, 0.34]} mat={k.ironBlack} />
					<Rod a={[x, -0.02, 0.3]} b={[x, -0.32, -0.1]} r={0.01} mat={k.ironBlack} />
				</group>
			))}
			{/* insulated copper pipes into the wall */}
			{[0.05, 0.11].map((y) => (
				<group key={y}>
					<Rod a={[0.39, y, 0.12]} b={[0.46, y, 0.12]} r={0.014} mat={k.plastic} />
					<Rod a={[0.46, y, 0.12]} b={[0.46, y + 0.75, 0.12]} r={0.014} mat={k.plastic} />
					<Rod a={[0.46, y + 0.75, 0.12]} b={[0.46, y + 0.75, -0.08]} r={0.014} mat={k.plastic} />
				</group>
			))}
		</group>
	);
};

const Exterior: React.FC<{k: Kit; pintu: number; mcb: number}> = ({k, pintu, mcb}) => {
	const w = DOOR.z1 - DOOR.z0;
	const f = 0.055;
	const H = DOOR.y1 - FL;
	const swing = smooth(clamp01(pintu)) * 1.7;
	const zc = (DOOR.z0 + DOOR.z1) / 2;
	return (
		<group>
			{/* door: kusen (fixed) + leaf hinged at the front jamb, opens outwards */}
			<group position={[x1, FL, zc]} rotation={[0, Math.PI / 2, 0]}>
				<B min={[-w / 2, 0, -0.125]} max={[-w / 2 + f, H, -0.012]} mat={k.kusen} />
				<B min={[w / 2 - f, 0, -0.125]} max={[w / 2, H, -0.012]} mat={k.kusen} />
				<B min={[-w / 2, H - f, -0.125]} max={[w / 2, H, -0.012]} mat={k.kusen} />
				<B min={[-w / 2 + f, -0.02, -T]} max={[w / 2 - f, 0.004, 0.0]} mat={k.marble} />
				<group position={[-w / 2 + f, 0, -0.012]} rotation={[0, -swing, 0]}>
					<DoorLeaf k={k} W={w - 2 * f - 0.004} H={H - f - 0.004} />
				</group>
			</group>
			{/* step: concrete with keramik tread, against the plinth */}
			<B min={[x1 + 0.022, 0, DOOR.z0 - 0.22]} max={[x1 + 0.6, FL - 0.03, DOOR.z1 + 0.22]} mat={k.concrete} />
			<B min={[x1 + 0.022, FL - 0.03, DOOR.z0 - 0.23]} max={[x1 + 0.62, FL - 0.008, DOOR.z1 + 0.23]} mat={k.keramik} />
			{/* concrete luifel over the door and window, with drip edge */}
			<B min={[x1, 2.62, -5.15]} max={[x1 + 0.5, 2.7, -1.15]} mat={k.paintTrim} />
			<B min={[x1 + 0.47, 2.58, -5.15]} max={[x1 + 0.5, 2.62, -1.15]} mat={k.paintTrim} />
			{/* right window with teralis; back window */}
			<group position={[x1, 0, (WIN_R.z0 + WIN_R.z1) / 2]} rotation={[0, Math.PI / 2, 0]}>
				<Window k={k} w={WIN_R.z1 - WIN_R.z0} h={WIN_R.y1 - WIN_R.y0} y={WIN_R.y0} teralis />
			</group>
			<group position={[(WIN_B.x0 + WIN_B.x1) / 2, 0, z0]} rotation={[0, Math.PI, 0]}>
				<Window k={k} w={WIN_B.x1 - WIN_B.x0} h={WIN_B.y1 - WIN_B.y0} y={WIN_B.y0} />
			</group>
			{/* AC outdoor unit on brackets */}
			<group position={[x1 + 0.08, 0.6, -5.35]} rotation={[0, Math.PI / 2, 0]}>
				<ACUnit k={k} />
			</group>
			{/* kWh meter box */}
			<B min={[x1, 1.45, -0.95]} max={[x1 + 0.13, 1.85, -0.65]} mat={k.plasticGrey} />
			<B min={[x1 + 0.13, 1.6, -0.9]} max={[x1 + 0.134, 1.8, -0.7]} mat={k.meterGlass} />
			<B min={[x1 + 0.128, 1.68, -0.86]} max={[x1 + 0.131, 1.74, -0.74]} mat={k.display} />
			<Rod a={[x1 + 0.06, 1.85, -0.8]} b={[x1 + 0.06, WT - 0.15, -0.8]} r={0.012} mat={k.ironBlack} />
			{/* MCB box beside it: lever up = on */}
			<B min={[x1, 1.5, -0.6]} max={[x1 + 0.09, 1.76, -0.4]} mat={k.plastic} />
			<B min={[x1 + 0.09, 1.58, -0.56]} max={[x1 + 0.094, 1.7, -0.44]} mat={k.rubber} />
			<B
				min={[x1 + 0.094, 1.6 + 0.06 * clamp01(mcb), -0.53]}
				max={[x1 + 0.135, 1.63 + 0.06 * clamp01(mcb), -0.47]}
				mat={mcb > 0.5 ? k.mcbOn : k.mcbOff}
			/>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Cracks (grow 0..1)
// ---------------------------------------------------------------------------

const zig = (a: V3, b: V3, n: number, amp: number, axis: 0 | 2, seed: number): V3[] => {
	const rnd = mulberry32(seed);
	const out: V3[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
		if (i > 0 && i < n) {
			p[axis] += (rnd() - 0.5) * amp;
			p[1] += (rnd() - 0.5) * amp * 0.6;
		}
		out.push(p);
	}
	return out;
};

/** Points on the outside of the right wall sit on the batu alam below the plinth line. */
const onFace = (pts: V3[]): V3[] => pts.map(([x, y, z]): V3 => [x > x1 && y < PLINTH + 0.03 ? x1 + 0.025 : x, y, z]);

export const CRACKS: {pts: V3[]; at: number; w: number}[] = (() => {
	const xr = x1 + 0.004;
	const zs = 0.004;
	const zbIn = z0 + T + 0.006;
	return [
		{pts: onFace(zig([xr, WIN_R.y0 - 0.05, WIN_R.z1], [xr, FL + 0.05, WIN_R.z1 + 0.95], 9, 0.12, 2, 1)), at: 0, w: 2.6},
		{pts: zig([xr, WIN_R.y1 + BOV, WIN_R.z0], [xr, WT - 0.02, WIN_R.z0 - 0.55], 6, 0.1, 2, 2), at: 0.1, w: 2.4},
		{pts: zig([xr, DOOR.y1, DOOR.z1], [xr, WT - 0.02, DOOR.z1 + 0.6], 6, 0.1, 2, 3), at: 0.2, w: 2.4},
		{pts: zig([xr, DOOR.y1, DOOR.z0], [xr, WIN_R.y1 + 0.1, WIN_R.z1 + 0.25], 6, 0.1, 2, 4), at: 0.35, w: 2.1},
		{pts: onFace(zig([xr, 0.6, -0.15], [xr, 1.9, -0.85], 8, 0.12, 2, 5)), at: 0.3, w: 2.1},
		{pts: zig([x1 - 0.07, WT - 0.05, zs], [x1 - 0.06, 1.2, zs], 8, 0.05, 0, 6), at: 0.25, w: 2.1},
		{pts: zig([1.2, SLAB, zs], [1.35, 0.01, zs], 3, 0.04, 0, 7), at: 0.15, w: 2.1},
		{pts: zig([WIN_B.x0, WIN_B.y0, zbIn], [WIN_B.x0 - 0.9, FL + 0.15, zbIn], 8, 0.12, 0, 8), at: 0.2, w: 2.1},
		{pts: zig([WIN_B.x1, WIN_B.y1 + BOV, zbIn], [WIN_B.x1 + 0.5, WT - 0.1, zbIn], 5, 0.1, 0, 9), at: 0.3, w: 2},
		{pts: zig([1.25, FL + 0.003, -0.02], [1.55, FL + 0.003, -2.4], 10, 0.14, 0, 10), at: 0.1, w: 2},
	];
})();

const Cracks: React.FC<{k: number}> = ({k}) => (
	<>
		{CRACKS.map((c, i) => {
			const kk = clamp01((k - c.at) / (1 - c.at));
			const pts = partial(c.pts, kk);
			return pts.length > 1 ? <Line key={i} points={pts} color="#2B2622" lineWidth={c.w} /> : null;
		})}
	</>
);

// ---------------------------------------------------------------------------
// Optional yard (halaman): lawn on cut soil, kerikil drip line, stepping slabs, shrubs
// ---------------------------------------------------------------------------

const bushGeo = (r: number, seed: number) => {
	const g = new THREE.IcosahedronGeometry(r, 4);
	const rnd = mulberry32(seed);
	const ph = Array.from({length: 6}, () => rnd() * 6.28);
	const p = g.getAttribute('position');
	const v = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i);
		const n = v.clone().normalize();
		const d =
			1 +
			0.14 * Math.sin(n.x * 4.1 + ph[0]) * Math.sin(n.y * 3.7 + ph[1]) +
			0.08 * Math.sin(n.z * 9.3 + ph[2]) * Math.cos(n.x * 8.1 + ph[3]) +
			0.05 * Math.sin(n.y * 17 + ph[4]) * Math.sin(n.z * 15 + ph[5]);
		v.multiplyScalar(d);
		if (v.y < -r * 0.35) v.y = -r * 0.35 + (v.y + r * 0.35) * 0.2;
		p.setXYZ(i, v.x, v.y, v.z);
	}
	g.computeVertexNormals();
	return worldUV(g, 1);
};

const SHRUBS: {x: number; z: number; r: number; light: boolean}[] = [
	{x: x1 + 1.3, z: z0 - 0.9, r: 0.42, light: false},
	{x: x1 + 1.75, z: z0 - 0.55, r: 0.3, light: true},
	{x: x0 - 1.1, z: z0 - 1.0, r: 0.5, light: false},
	{x: x0 - 1.55, z: z0 - 0.4, r: 0.32, light: true},
	{x: x0 - 1.0, z: -2.6, r: 0.36, light: true},
	{x: x1 + 1.5, z: -4.6, r: 0.34, light: false},
];

const Yard: React.FC<{k: Kit}> = ({k}) => {
	const X0 = x0 - 2.4;
	const X1 = x1 + 3.4;
	const Z0 = z0 - 2.2;
	const G = 0.008;
	const bushes = useMemo(() => SHRUBS.map((b, i) => bushGeo(b.r, 300 + i)), []);
	const pathZa = DOOR.z0 - 0.2;
	const pathZb = DOOR.z1 + 0.2;
	const slabs: number[] = [];
	for (let x = x1 + 0.7; x + 0.5 <= X1; x += 0.6) slabs.push(x);
	return (
		<group>
			<B min={[X0, -0.6, Z0]} max={[X1, 0, 0]} mat={k.soilCut} sec={k.soilCut} />
			<B min={[X0, 0, Z0]} max={[X1, G, 0]} mat={k.grass} sec={k.grass} />
			{/* kerikil along the walls, under the eaves */}
			<B min={[x1 + 0.022, G, z0 - 0.55]} max={[x1 + 0.6, 0.03, pathZa]} mat={k.gravel} sec={k.gravel} />
			<B min={[x1 + 0.022, G, pathZb]} max={[x1 + 0.6, 0.03, 0]} mat={k.gravel} sec={k.gravel} />
			<B min={[x0 - 0.6, G, z0 - 0.55]} max={[x0 - 0.022, 0.03, 0]} mat={k.gravel} sec={k.gravel} />
			<B min={[x0 - 0.022, G, z0 - 0.55]} max={[x1 + 0.022, 0.03, z0 - 0.022]} mat={k.gravel} />
			{/* concrete kerb holding the gravel */}
			{[
				[[x1 + 0.6, 0, z0 - 0.6], [x1 + 0.65, 0.05, pathZa]],
				[[x1 + 0.6, 0, pathZb], [x1 + 0.65, 0.05, 0]],
				[[x0 - 0.65, 0, z0 - 0.6], [x0 - 0.6, 0.05, 0]],
				[[x0 - 0.65, 0, z0 - 0.6], [x1 + 0.65, 0.05, z0 - 0.55]],
			].map(([a, b], i) => (
				<B key={i} min={a as V3} max={b as V3} mat={k.paver} sec={k.concreteCut} />
			))}
			{/* stepping slabs from the door step out to the edge */}
			{slabs.map((x) => (
				<B key={x} min={[x, 0, pathZa + 0.05]} max={[x + 0.5, 0.035, pathZb - 0.05]} mat={k.paver} />
			))}
			{SHRUBS.map((b, i) => (
				<group key={i} position={[b.x, G, b.z]}>
					<Contact k={k} x={0} z={0} w={b.r * 3} d={b.r * 3} y={0.002} />
					<mesh geometry={bushes[i]} position={[0, b.r * 0.62, 0]} material={b.light ? k.bushLight : k.bush} castShadow receiveShadow />
				</group>
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// House
// ---------------------------------------------------------------------------

/** The right way: sloof under the walls, kolom praktis at the corners, ring balok on top (all cut at z = 0). */
const Structure: React.FC<{k: Kit}> = ({k}) => {
	const z = 0.003;
	const c = k.concrete;
	const sec = k.concreteCut;
	return (
		<group>
			<B min={[x0, -0.2, z0]} max={[x0 + T, 0, z]} mat={c} sec={sec} />
			<B min={[x1 - T, -0.2, z0]} max={[x1, 0, z]} mat={c} sec={sec} />
			<B min={[x0 + T, -0.2, z0]} max={[x1 - T, 0, z0 + T]} mat={c} />
			<B min={[x0 - 0.002, SLAB, -0.15]} max={[x0 + T + 0.002, WT - 0.15, z]} mat={c} sec={sec} />
			<B min={[x1 - T - 0.002, SLAB, -0.15]} max={[x1 + 0.002, WT - 0.15, z]} mat={c} sec={sec} />
			<B min={[x0 - 0.002, WT - 0.15, z0]} max={[x0 + T + 0.002, WT, z]} mat={c} sec={sec} />
			<B min={[x1 - T - 0.002, WT - 0.15, z0]} max={[x1 + 0.002, WT, z]} mat={c} sec={sec} />
			<B min={[x0 + T, WT - 0.15, z0 - 0.002]} max={[x1 - T, WT, z0 + T + 0.002]} mat={c} />
		</group>
	);
};

export type MainHouseProps = {
	m: WM;
	matrix: THREE.Matrix4;
	crack: number;
	good?: boolean;
	genteng?: number;
	reng?: number;
	usuk?: number;
	gording?: number;
	kudaKuda?: number;
	plafon?: number;
	listplang?: number;
	rayap?: number;
	xray?: number;
	highlight?: RoofLayer;
	perabot?: number;
	terpal?: number;
	pintu?: number;
	mcb?: number;
	lampu?: Lampu;
	halaman?: boolean;
	/** Roof form: 'pelana' = the normal gable (v1–v4), 'terbalik' = the wrong, inverted (butterfly) roof that drains to a talang in the middle of the house. */
	atap?: Atap;
	/** Water standing in the middle talang of the terbalik roof, 0 = dry, 1 = brim-full. */
	talangAir?: number;
};

export const MainHouse: React.FC<MainHouseProps> = (props) => {
	const {
		matrix,
		crack,
		good = false,
		genteng = 1,
		reng = 1,
		usuk = 1,
		gording = 1,
		kudaKuda = 1,
		plafon = 1,
		listplang = 1,
		rayap = 0,
		xray = 0,
		highlight = 'none',
		perabot = 0,
		terpal = 0,
		pintu = 0,
		mcb = 1,
		lampu = 'none',
		halaman = false,
		atap = 'pelana',
		talangAir = 0,
	} = props;
	const k = useKit();
	const mats = useLayerMats(k, rayap, xray, highlight);
	return (
		<group matrixAutoUpdate={false} matrix={matrix}>
			{halaman ? <Yard k={k} /> : null}
			{good ? <Structure k={k} /> : null}
			{/* slab + keramik straight on the soil */}
			<B min={[x0, 0, z0]} max={[x1, SLAB, 0]} mat={k.concrete} sec={k.concreteCut} />
			<B min={[x0 + T, SLAB, z0 + T]} max={[x1 - T, FL, 0]} mat={k.keramik} sec={k.keramikEdge} />
			<Walls k={k} atap={atap} />
			<AmbientOcclusion k={k} />
			{atap === 'pelana' ? (
				<Roof k={k} mats={mats} genteng={genteng} reng={reng} usuk={usuk} gording={gording} kudaKuda={kudaKuda} plafon={plafon} listplang={listplang} rayap={rayap} />
			) : (
				<ButterflyRoof k={k} mats={mats} genteng={genteng} reng={reng} usuk={usuk} gording={gording} kudaKuda={kudaKuda} listplang={listplang} air={talangAir} />
			)}
			{atap === 'terbalik' ? <Plafon k={k} mat={mats.plafon} amount={plafon} /> : null}
			<CeilingLamp k={k} state={lampu} />
			<Furniture k={k} perabot={perabot} terpal={terpal} />
			<Exterior k={k} pintu={pintu} mcb={mcb} />
			<Cracks k={crack} />
		</group>
	);
};

/** Top of the wall / ring balok and the eave line, for parts that sit on this house (e.g. a new rangka). */
export const HOUSE_ROOF = {wallTop: WT, tie: TIE, eave: EAVE, back: ZB, gordingH: G_H, usukH: U_H, rengH: R_H, tile: TILE};
