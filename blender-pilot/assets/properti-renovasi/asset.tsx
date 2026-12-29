/**
 * properti-renovasi — small site props for roof renovation scenes (local space, ground at y = 0,
 * centred on the origin; place and rotate with a group). Pick one with `item`:
 *   tangga           aluminium ladder leaning on a wall (height prop), feet at the origin: brushed box-section
 *                    stiles, D-shaped ribbed rungs with swaged collars, pivoting rubber shoes, end caps, a safety
 *                    label and dried mortar splashes low down
 *   tumpukan-genteng clay roof tiles (real interlocking profile with roll, side lock and hanging nibs) stacked on
 *                    edge in four rows; mostly old tiles off the roof (weathered, lichen, soot) with a few cleaner
 *                    ones; `jumlah` 0..1 fills / empties the stack
 *   bor              cordless drill modelled in Blender: two-part casing with seam, screws and cut vents, rubber
 *                    overmould, numbered torque ring, ribbed keyless chuck with jaws, trigger, clip-on battery with
 *                    charge LEDs and a twisted masonry bit with a carbide tip;
 *                    `putar` spins the chuck and bit (bit tip at [0, 0.225, 0.375], axis +z, as v1)
 *   kayu-kopong      a cut length of old 8/12 kuda-kuda timber, termite-eaten: the cut face (z = 0) opens into a
 *                    real hollow core and shows galleries eaten along the growth rings; mud tubes and exit holes
 *                    on the outside
 *   meja-kerja       two splayed sawhorse trestles + a three-board work top with mortar spatter, pencil and nails
 *   ikatan-baja      a bundle of 4 m C75 baja ringan (lipped C profile, zincalume spangle, printed markings)
 *                    on timber skids, tied with blue steel straps and seals; `jumlah` 0..1 empties it
 *   kayu-bekas       a pile of old roof timber (reng / usuk / gording offcuts): weathered grain, checks, end
 *                    grain, old paint, rusty and bent nails
 * Photoreal: procedural PBR textures, sky reflections, filmic response inside our own shaders, contact shadows.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeGeometries, toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {type V3} from '@bank/core/lib/geometry';
import {geoOf, useGlb, useSkin} from '@bank/core/lib/glb';
import {mulberry32} from '@bank/core/lib/textures';

// ===========================================================================
// Realism kit: procedural PBR texture families, a sky environment for reflections, and a filmic
// response inside our own shaders (the stage keeps its flat lights; we shape them here).
// ===========================================================================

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

/** Same images at another real-world size (optionally turned 90°). */
const rescale = (f: Fam, metresU: number, turn = false, metresV = metresU): Fam => {
	const c = (t: THREE.CanvasTexture) => {
		const n = t.clone();
		n.repeat.set(1 / metresU, 1 / metresV);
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

/** Vertical run-off streaks (wrapped horizontally), on top of what is drawn. */
const streaks = (c: Ctx, rnd: () => number, S: number, n: number, col: string, aMin: number, aMax: number, blur: number) => {
	c.save();
	c.filter = `blur(${blur}px)`;
	for (let i = 0; i < n; i++) {
		const x = rnd() * S;
		const y = rnd() * S;
		const len = S * (0.15 + Math.pow(rnd(), 1.4) * 0.6);
		const w = 2 + rnd() * 10;
		const a = aMin + rnd() * (aMax - aMin);
		for (const dx of [-S, 0, S])
			for (const dy of [-S, 0, S]) {
				const g = c.createLinearGradient(0, y + dy, 0, y + dy + len);
				g.addColorStop(0, `rgba(${col},${a})`);
				g.addColorStop(1, `rgba(${col},0)`);
				c.fillStyle = g;
				c.fillRect(x + dx, y + dy, w, len);
			}
	}
	c.restore();
};

const pick = <X,>(rnd: () => number, xs: X[]) => xs[Math.floor(rnd() * xs.length)];

const TX = {
	/** Sand-finish plaster under paint, with faint run-off, 1 m (neutral: the material colour tints it). */
	plaster: () =>
		family('r-plaster', 11, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#F3F3F3';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 80, 25, 95, () => pick(rnd, ['#E7E7E7', '#FFFFFF', '#ECECEC', '#E2E2E2']), 0.45, 22);
			specks(a, rnd, S, 7000, 1, 2, () => gray(205 + rnd() * 50), 0.3);
			blobs(b, rnd, S, 40, 30, 80, () => gray(110 + rnd() * 40), 0.45, 14);
			specks(b, rnd, S, 32000, 1, 2.2, () => gray(50 + rnd() * 160), 0.55);
			r.fillStyle = gray(240);
			r.fillRect(0, 0, S, S);
		}),
	/** Weathered outdoor plaster: same base plus algae / dust run-off, 2 m. */
	plasterOut: () =>
		family('r-plasterOut', 12, 512, 2, (a, b, r, rnd, S) => {
			a.fillStyle = '#F3F3F3';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 70, 20, 80, () => pick(rnd, ['#E5E5E5', '#FFFFFF', '#EAEAEA', '#DEDEDE']), 0.45, 18);
			specks(a, rnd, S, 9000, 1, 2, () => gray(200 + rnd() * 55), 0.3);
			streaks(a, rnd, S, 40, '96,92,80', 0.03, 0.09, 4);
			blobs(a, rnd, S, 12, 30, 80, () => pick(rnd, ['#D6D6CE', '#DEDCD3']), 0.2, 30);
			blobs(b, rnd, S, 40, 20, 60, () => gray(110 + rnd() * 40), 0.45, 10);
			specks(b, rnd, S, 40000, 1, 2, () => gray(50 + rnd() * 160), 0.5);
			r.fillStyle = gray(240);
			r.fillRect(0, 0, S, S);
		}),
	/** Bata merah courses in mortar as seen in a cut wall, 1 m. */
	brick: () =>
		family('r-brick', 21, 512, 1, (a, b, r, rnd, S) => {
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
					a.fillStyle = pick(rnd, ['#A44A2C', '#B15634', '#983F25', '#BC6440', '#A8512F', '#8E3B23', '#C06C48']);
					a.fillRect(x, y, w, h);
					a.save();
					a.beginPath();
					a.rect(x, y, w, h);
					a.clip();
					specks(a, rnd, S, 160, 1, 3, () => pick(rnd, ['#6E2A17', '#D18560', '#7C3420', '#C9774F', '#5A2414']), 0.35);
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
		family('r-concrete', 31, 512, 1, (a, b, r, rnd, S) => {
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
	/** Cast concrete surface (bekisting marks, pores, stains), 2 m. */
	castConcrete: () =>
		family('r-cast', 33, 512, 2, (a, b, r, rnd, S) => {
			a.fillStyle = '#E2E2E0';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 60, 20, 80, () => pick(rnd, ['#D2D2CF', '#ECECEA', '#C9C9C4', '#DADAD6']), 0.5, 18);
			streaks(a, rnd, S, 30, '80,78,70', 0.05, 0.14, 3);
			specks(a, rnd, S, 4000, 1, 2.5, () => gray(120 + rnd() * 60), 0.35);
			blobs(b, rnd, S, 30, 20, 70, () => gray(110 + rnd() * 40), 0.4, 12);
			specks(b, rnd, S, 3500, 1, 2.5, () => gray(20 + rnd() * 50), 0.7);
			b.fillStyle = gray(100);
			for (let y = 0; y < S; y += S / 4) b.fillRect(0, y, S, 1.5);
			r.fillStyle = gray(235);
			r.fillRect(0, 0, S, S);
		}),
	/** 40 × 40 cm glossy keramik with faint marbling and grout, 0.8 m. */
	keramik: () =>
		family('r-keramik', 41, 512, 0.8, (a, b, r, rnd, S) => {
			const TW = S / 2;
			for (let i = 0; i < 2; i++)
				for (let j = 0; j < 2; j++) {
					const x = i * TW;
					const y = j * TW;
					a.fillStyle = pick(rnd, ['#EEEEEE', '#EBEBEB', '#F1F1F1', '#E9E9E9']);
					a.fillRect(x, y, TW, TW);
					a.save();
					a.beginPath();
					a.rect(x, y, TW, TW);
					a.clip();
					blobs(a, rnd, S, 14, 20, 60, () => pick(rnd, ['#E0E0E0', '#F7F7F7', '#E5E5E5']), 0.4, 18);
					a.lineCap = 'round';
					for (let v = 0; v < 5; v++) {
						a.strokeStyle = `rgba(140,140,140,${0.08 + rnd() * 0.12})`;
						a.lineWidth = 0.6 + rnd() * 1.8;
						a.beginPath();
						a.moveTo(x + rnd() * TW, y + rnd() * TW);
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
				[a, '#B9B6AE'],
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
	/** Timber grain along u, 1 m (neutral grey: the material colour gives the species). */
	wood: () =>
		family('r-wood', 51, 512, 1, (a, b, r, rnd, S) => {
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
			specks(a, rnd, S, 3000, 1, 2, () => gray(150 + rnd() * 80), 0.25);
			r.fillStyle = gray(230);
			r.fillRect(0, 0, S, S);
		}),
	/** Batu alam (split-face stone strips), 1 m. */
	stone: () =>
		family('r-stone', 71, 512, 1, (a, b, r, rnd, S) => {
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
	/** Cut soil: topsoil over clay with pebbles and roots, 1 m. */
	soil: () =>
		family('r-soil', 121, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#5E4631';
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
			specks(b, rnd, S, 20000, 1, 2, () => gray(rnd() * 255), 0.4);
		}),
	/** Compacted sand fill (urug pasir), 1 m. */
	sand: () =>
		family('r-sand', 125, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#C7B28C';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 50, 10, 40, () => pick(rnd, ['#BBA47D', '#D3C09B', '#B19A72']), 0.4, 8);
			specks(a, rnd, S, 30000, 1, 2, () => pick(rnd, ['#8F7C5C', '#E3D4B4', '#A08B67', '#F0E6CF']), 0.5);
			specks(b, rnd, S, 40000, 1, 2, () => gray(rnd() * 255), 0.6);
		}),
	/** Hot-dip galvanised zinc: spangle crystals and dull patches, 0.5 m (neutral). */
	galv: () =>
		family('r-galv', 141, 512, 0.5, (a, b, r, rnd, S) => {
			a.fillStyle = '#CFCFCF';
			a.fillRect(0, 0, S, S);
			for (let i = 0; i < 420; i++) {
				const cx = rnd() * S;
				const cy = rnd() * S;
				const rr = 6 + rnd() * 22;
				const n = 5 + Math.floor(rnd() * 3);
				const v = 170 + rnd() * 70;
				a.fillStyle = gray(v);
				r.fillStyle = gray(70 + rnd() * 120);
				for (const c of [a, r]) {
					c.beginPath();
					for (let k = 0; k < n; k++) {
						const ang = (k / n) * Math.PI * 2 + rnd() * 0.5;
						const rad = rr * (0.6 + rnd() * 0.5);
						const px = cx + Math.cos(ang) * rad;
						const py = cy + Math.sin(ang) * rad;
						if (k) c.lineTo(px, py);
						else c.moveTo(px, py);
					}
					c.closePath();
					c.fill();
				}
			}
			blobs(a, rnd, S, 20, 20, 70, () => pick(rnd, ['#A9A9A9', '#BDBDBD', '#E2E2E2']), 0.35, 14);
			streaks(a, rnd, S, 18, '90,86,78', 0.06, 0.18, 2);
			specks(b, rnd, S, 9000, 1, 2, () => gray(90 + rnd() * 80), 0.35);
		}),
	/** Powder-coated / enamel painted metal with fine orange peel and dust, 0.5 m (neutral). */
	enamel: () =>
		family('r-enamel', 151, 256, 0.5, (a, b, r, rnd, S) => {
			a.fillStyle = '#F2F2F2';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 30, 10, 40, () => pick(rnd, ['#E6E6E6', '#FFFFFF', '#DCDCDC']), 0.35, 10);
			specks(a, rnd, S, 1500, 1, 2, () => gray(150 + rnd() * 80), 0.25);
			specks(b, rnd, S, 20000, 1, 2, () => gray(100 + rnd() * 60), 0.5);
			blobs(r, rnd, S, 30, 10, 40, () => gray(180 + rnd() * 60), 0.5, 10);
		}),
	/** Surface rust for rebar / old bolts, 0.3 m. */
	rust: () =>
		family('r-rust', 161, 256, 0.3, (a, b, r, rnd, S) => {
			a.fillStyle = '#7A4A30';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 40, 5, 25, () => pick(rnd, ['#5E3320', '#9A5A34', '#6B3B26', '#A8683C', '#4E2C1C']), 0.6, 4);
			specks(a, rnd, S, 5000, 1, 2, () => pick(rnd, ['#3B2216', '#B5703F', '#2E1B12']), 0.5);
			specks(b, rnd, S, 15000, 1, 2, () => gray(rnd() * 255), 0.6);
		}),
	/** Concrete block paving (paving blok) 20 × 10 cm herringbone-ish stretcher bond, 1 m. */
	paving: () =>
		family('r-paving', 171, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#5C5852';
			a.fillRect(0, 0, S, S);
			b.fillStyle = gray(30);
			b.fillRect(0, 0, S, S);
			const U = S / 10;
			for (let j = 0; j < 10; j++) {
				const off = j % 2 ? U : 0;
				for (let i = -1; i < 5; i++) {
					const x = i * 2 * U + off + 1.5;
					const y = j * U + 1.5;
					const w = 2 * U - 3;
					const h = U - 3;
					a.fillStyle = pick(rnd, ['#A39D92', '#ABA59A', '#9A9489', '#B3ADA2', '#958F84', '#A8A296']);
					a.fillRect(x, y, w, h);
					a.save();
					a.beginPath();
					a.rect(x, y, w, h);
					a.clip();
					specks(a, rnd, S, 90, 1, 2.5, () => pick(rnd, ['#7E786E', '#C7C1B6', '#6E685F']), 0.35);
					a.restore();
					b.fillStyle = gray(170 + rnd() * 40);
					b.fillRect(x, y, w, h);
				}
			}
			blobs(a, rnd, S, 18, 20, 70, () => pick(rnd, ['#4D4A44', '#6E6A60']), 0.18, 18);
			specks(b, rnd, S, 12000, 1, 2, () => gray(rnd() * 255), 0.25);
			r.fillStyle = gray(235);
			r.fillRect(0, 0, S, S);
		}),
	/** Woven fabric / carpet pile bump, 0.2 m. */
	fabric: () =>
		family('r-fabric', 91, 256, 0.18, (a, b, r, rnd, S) => {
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
	/** Leaf clusters for shrubs, 0.35 m. */
	foliage: () =>
		family('r-foliage', 181, 256, 0.35, (a, b, r, rnd, S) => {
			a.fillStyle = '#5A5A5A';
			a.fillRect(0, 0, S, S);
			b.fillStyle = gray(30);
			b.fillRect(0, 0, S, S);
			for (let i = 0; i < 900; i++) {
				const x = rnd() * S;
				const y = rnd() * S;
				const l = 5 + rnd() * 8;
				const rot = rnd() * Math.PI * 2;
				a.fillStyle = gray(150 + rnd() * 105);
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

/**
 * Dome cladding: enamel-coated steel panels, one panel per unit of u (the lathe maps u to the angle,
 * so the standing seams converge at the tip), v in metres.
 */
const domeFam = () =>
	family('r-dome', 191, 256, 1, (a, b, r, rnd, S) => {
		a.fillStyle = '#EEEEEE';
		a.fillRect(0, 0, S, S);
		blobs(a, rnd, S, 10, 20, 60, () => pick(rnd, ['#E6E6E6', '#FAFAFA']), 0.3, 18);
		streaks(a, rnd, S, 6, '70,70,62', 0.03, 0.08, 5);
		a.fillStyle = 'rgba(40,40,40,0.55)';
		a.fillRect(0, 0, 3, S);
		a.fillStyle = 'rgba(255,255,255,0.5)';
		a.fillRect(3, 0, 2, S);
		b.fillStyle = gray(128);
		b.fillRect(0, 0, S, S);
		b.fillStyle = gray(255);
		b.fillRect(0, 0, 5, S);
		b.fillStyle = gray(40);
		b.fillRect(5, 0, 2, S);
		b.fillRect(S - 2, 0, 2, S);
		r.fillStyle = gray(200);
		r.fillRect(0, 0, S, S);
		blobs(r, rnd, S, 20, 10, 40, () => gray(230 + rnd() * 25), 0.5, 10);
	});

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
	if (alpha) t.format = THREE.RGBAFormat;
	PICS.set(key, t);
	return t;
};

/** Soft contact shadow (radial falloff). */
const contactTex = () =>
	picture(
		'r-contact',
		17,
		128,
		128,
		(c, _rnd, W, H) => {
			c.clearRect(0, 0, W, H);
			const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
			g.addColorStop(0, 'rgba(0,0,0,0.6)');
			g.addColorStop(0.5, 'rgba(0,0,0,0.35)');
			g.addColorStop(1, 'rgba(0,0,0,0)');
			c.fillStyle = g;
			c.fillRect(0, 0, W, H);
		},
		true,
	);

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

type Envs = {room: THREE.Texture; sky: THREE.Texture};
const ENVS = new WeakMap<object, Envs>();
const envFor = (gl: THREE.WebGLRenderer): Envs => {
	let e = ENVS.get(gl);
	if (!e) {
		const pm = new THREE.PMREMGenerator(gl);
		e = {room: pm.fromScene(new RoomEnvironment(), 0.04).texture, sky: pm.fromScene(skyScene(), 0.02).texture};
		pm.dispose();
		ENVS.set(gl, e);
	}
	return e;
};
const useEnvs = () => {
	const gl = useThree((s) => s.gl);
	return useMemo(() => envFor(gl), [gl]);
};

/** Cut back the stage's flat ambient fill, then exposure + Khronos PBR Neutral roll-off. */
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
	m.customProgramCacheKey = () => `bank-filmic-${INDIRECT}-${EXPOSURE}`;
	return m;
};
/** Unlit materials (decals, glows) get the same exposure curve. */
const realizeBasic = <X extends THREE.Material>(m: X): X => {
	m.onBeforeCompile = (sh) => {
		sh.fragmentShader = sh.fragmentShader
			.replace('void main() {', `${FILMIC}\nvoid main() {`)
			.replace('#include <tonemapping_fragment>', `gl_FragColor.rgb = hmNeutral(gl_FragColor.rgb * ${EXPOSURE.toFixed(3)});`);
	};
	m.customProgramCacheKey = () => `bank-filmic-basic-${EXPOSURE}`;
	return m;
};

type SO = {
	color: string;
	tex?: Fam;
	map?: THREE.Texture;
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
	/** reflect the room instead of the outdoor sky */
	room?: boolean;
	transparent?: boolean;
	opacity?: number;
};
const stdMaker = (envs: Envs) => (o: SO) =>
	realize(
		new THREE.MeshStandardMaterial({
			color: o.color,
			map: o.map ?? o.tex?.map ?? null,
			bumpMap: o.tex && o.bump !== 0 ? o.tex.bump : null,
			bumpScale: o.bump ?? 1,
			roughnessMap: o.tex && o.roughMap ? o.tex.rough : null,
			roughness: o.rough ?? 0.9,
			metalness: o.metal ?? 0,
			envMap: o.room ? envs.room : envs.sky,
			envMapIntensity: o.env ?? (o.room ? 0.3 : 0.45),
			side: o.side ?? THREE.FrontSide,
			vertexColors: o.vc ?? false,
			emissive: o.emissive ?? '#000000',
			emissiveIntensity: o.emissiveI ?? 1,
			transparent: o.transparent ?? false,
			opacity: o.opacity ?? 1,
			depthWrite: !(o.transparent ?? false),
			polygonOffset: o.offset !== undefined,
			polygonOffsetFactor: o.offset ?? 0,
			polygonOffsetUnits: o.offset ?? 0,
		}),
	);
const glassMaker = (envs: Envs, color: string, opacity: number, env = 1.3) =>
	realize(
		new THREE.MeshPhysicalMaterial({
			color,
			roughness: 0.04,
			metalness: 0,
			envMap: envs.sky,
			envMapIntensity: env,
			transparent: true,
			opacity,
			side: THREE.DoubleSide,
			depthWrite: false,
		}),
	);
/** Vertex-colour + vertex-alpha decal material (ambient occlusion, grime). */
const aoMat = () =>
	new THREE.MeshBasicMaterial({color: '#FFFFFF', vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});
const contactMat = (opacity = 1) =>
	new THREE.MeshBasicMaterial({map: contactTex(), transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});

/** Flat AO / grime strip from edge p0→p1, fading along d. */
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

/**
 * Grime / AO band wrapped around an upright axis: radius r(y) from y0 to y1, alpha falls off from the
 * edge at y0 towards y1 (up or down), broken up by streaks around the circumference. Only the part with
 * z <= kz (local) is built, so it follows the section cut.
 */
const bandGeo = (r: (y: number) => number, y0: number, y1: number, a: number, rgb: V3, kz: number, seed: number, streak = 0.6) => {
	const rnd = mulberry32(seed);
	const N = 72;
	const M = 8;
	const ph = Array.from({length: 6}, () => rnd() * Math.PI * 2);
	const fq = [3, 5, 7, 11, 13, 17];
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	const rMax = Math.max(r(y0), r(y1));
	let t0 = 0;
	let t1 = Math.PI * 2;
	if (kz < rMax) {
		if (kz <= -rMax) return null;
		t0 = Math.acos(Math.max(-1, Math.min(1, kz / rMax)));
		t1 = Math.PI * 2 - t0;
	}
	for (let i = 0; i <= N; i++) {
		const t = t0 + ((t1 - t0) * i) / N;
		let s = 0;
		for (let k = 0; k < 6; k++) s += Math.sin(t * fq[k] + ph[k]) / (k + 1);
		const brk = 1 - streak + streak * Math.min(1, Math.max(0, 0.5 + s * 0.45));
		for (let j = 0; j <= M; j++) {
			const f = j / M;
			const y = y0 + (y1 - y0) * f * (0.55 + 0.45 * brk);
			const rr = r(y);
			const x = rr * Math.sin(t);
			const z = Math.min(rr * Math.cos(t), kz);
			pos.push(x, y, z);
			col.push(rgb[0], rgb[1], rgb[2], a * brk * Math.pow(1 - f, 1.8));
		}
	}
	for (let i = 0; i < N; i++)
		for (let j = 0; j < M; j++) {
			const p = i * (M + 1) + j;
			idx.push(p, p + 1, p + M + 1, p + 1, p + M + 2, p + M + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
	g.setIndex(idx);
	return g;
};

/** Like aoGeo, but long and broken up into streaks along its length (rain run-off, splash). */
const streakGeo = (p0: V3, p1: V3, d: V3, a: number, rgb: V3, streak: number, seed: number) => {
	const rnd = mulberry32(seed);
	const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
	const N = Math.max(8, Math.round(len * 14));
	const M = 6;
	const ph = Array.from({length: 5}, () => rnd() * Math.PI * 2);
	const fq = [1.3, 2.9, 5.3, 9.7, 17.1];
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	for (let i = 0; i <= N; i++) {
		const u = i / N;
		const s = u * len;
		let n = 0;
		for (let k = 0; k < 5; k++) n += Math.sin(s * fq[k] + ph[k]) / (k + 1);
		const brk = 1 - streak + streak * Math.min(1, Math.max(0, 0.45 + n * 0.5));
		const reach = 0.45 + 0.55 * brk;
		for (let j = 0; j <= M; j++) {
			const f = j / M;
			pos.push(p0[0] + (p1[0] - p0[0]) * u + d[0] * f * reach, p0[1] + (p1[1] - p0[1]) * u + d[1] * f * reach, p0[2] + (p1[2] - p0[2]) * u + d[2] * f * reach);
			col.push(rgb[0], rgb[1], rgb[2], a * brk * Math.pow(1 - f, 1.8));
		}
	}
	for (let i = 0; i < N; i++)
		for (let j = 0; j < M; j++) {
			const p = i * (M + 1) + j;
			idx.push(p, p + 1, p + M + 1, p + 1, p + M + 2, p + M + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
	g.setIndex(idx);
	return g;
};

// ===========================================================================
// properti-renovasi v2
// ===========================================================================

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
	const t = clamp01((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};

export const PROPERTI = ['tangga', 'tumpukan-genteng', 'bor', 'kayu-kopong', 'meja-kerja', 'ikatan-baja', 'kayu-bekas'] as const;
export type Properti = (typeof PROPERTI)[number];

// ---------------------------------------------------------------------------
// Texture families
// ---------------------------------------------------------------------------

/** Brushed aluminium: fine streaks along u, light grime, 0.4 m (neutral). */
const brushedFam = () =>
	family('pr-brushed', 331, 256, 0.4, (a, b, r, rnd, S) => {
		a.fillStyle = '#E4E4E4';
		a.fillRect(0, 0, S, S);
		r.fillStyle = gray(150);
		r.fillRect(0, 0, S, S);
		for (let i = 0; i < 900; i++) {
			const y = rnd() * S;
			const x = rnd() * S;
			const l = S * (0.2 + rnd() * 0.8);
			const v = 185 + rnd() * 70;
			for (const [c, col, al] of [
				[a, gray(v), 0.1],
				[b, gray(v - 60), 0.3],
				[r, gray(110 + rnd() * 90), 0.3],
			] as [Ctx, string, number][]) {
				c.globalAlpha = al;
				c.fillStyle = col;
				c.fillRect(x, y, l, 0.8);
				c.fillRect(x - S, y, l, 0.8);
			}
		}
		a.globalAlpha = 1;
		b.globalAlpha = 1;
		r.globalAlpha = 1;
		blobs(a, rnd, S, 12, 10, 40, () => pick(rnd, ['#BDBDBD', '#CACACA']), 0.3, 10);
		specks(a, rnd, S, 500, 1, 2, () => gray(120 + rnd() * 60), 0.3);
	});

/** Old timber: grain along u, drying checks, dirt, nail-rust stains, 1 m (neutral: vertex colour tints it). */
const oldWoodFam = () =>
	family('pr-oldwood', 301, 512, 1, (a, b, r, rnd, S) => {
		a.fillStyle = '#CFCFCF';
		a.fillRect(0, 0, S, S);
		b.fillStyle = gray(140);
		b.fillRect(0, 0, S, S);
		r.fillStyle = gray(225);
		r.fillRect(0, 0, S, S);
		for (let i = 0; i < 170; i++) {
			const y0 = rnd() * S;
			const amp = 1 + rnd() * 6;
			const ph = rnd() * 6.28;
			const fr = (1 + Math.floor(rnd() * 3)) * ((Math.PI * 2) / S);
			const lw = 0.6 + rnd() * 3.4;
			const v = 95 + rnd() * 110;
			for (const [c, col, al] of [
				[a, gray(v), 0.38],
				[b, gray(v - 55), 0.55],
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
		blobs(a, rnd, S, 45, 20, 90, () => pick(rnd, ['#A9A9A9', '#DADADA', '#B4B4B4', '#9E9E9E']), 0.32, 18);
		// drying checks: long thin dark splits along the grain
		for (let i = 0; i < 10; i++) {
			const y = rnd() * S;
			const x = rnd() * S;
			const l = S * (0.1 + rnd() * 0.35);
			const w = 0.6 + rnd() * 1.0;
			for (const [c, col, al] of [
				[a, '#3A3A3A', 0.45],
				[b, gray(30), 0.7],
				[r, gray(255), 1],
			] as [Ctx, string, number][]) {
				c.globalAlpha = al;
				c.strokeStyle = col;
				c.lineWidth = w;
				c.beginPath();
				c.moveTo(x, y);
				for (let k = 1; k <= 8; k++) c.lineTo(x + (l * k) / 8, y + (rnd() - 0.5) * 2.2);
				c.stroke();
			}
		}
		a.globalAlpha = 1;
		b.globalAlpha = 1;
		r.globalAlpha = 1;
		// nail holes with a rust halo
		for (let i = 0; i < 4; i++) {
			const x = rnd() * S;
			const y = rnd() * S;
			const g = a.createRadialGradient(x, y, 0, x, y, 6 + rnd() * 5);
			g.addColorStop(0, 'rgba(40,22,12,0.95)');
			g.addColorStop(0.25, 'rgba(95,55,30,0.55)');
			g.addColorStop(1, 'rgba(95,55,30,0)');
			a.fillStyle = g;
			a.fillRect(x - 20, y - 20, 40, 40);
			b.fillStyle = gray(20);
			b.beginPath();
			b.arc(x, y, 2.2, 0, Math.PI * 2);
			b.fill();
		}
		specks(a, rnd, S, 4000, 1, 2, () => gray(120 + rnd() * 110), 0.25);
		specks(b, rnd, S, 9000, 1, 1.6, () => gray(60 + rnd() * 140), 0.3);
	});

/** End grain: growth rings round the tile centre, radial checks, saw marks, 0.25 m (neutral). */
const endGrainFam = () =>
	family('pr-endgrain', 311, 512, 0.25, (a, b, r, rnd, S) => {
		a.fillStyle = '#BEBEBE';
		a.fillRect(0, 0, S, S);
		b.fillStyle = gray(150);
		b.fillRect(0, 0, S, S);
		r.fillStyle = gray(240);
		r.fillRect(0, 0, S, S);
		const cx = S / 2;
		const cy = S / 2;
		const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
		for (let rad = 3; rad < S * 0.75; rad += 5 + rnd() * 9) {
			const v = 80 + rnd() * 50;
			for (const [c, col, al, lw] of [
				[a, gray(v), 0.4, 1.5 + rnd() * 2.5],
				[b, gray(v + 60), 0.6, 1.5],
			] as [Ctx, string, number, number][]) {
				c.globalAlpha = al;
				c.strokeStyle = col;
				c.lineWidth = lw;
				c.beginPath();
				for (let k = 0; k <= 96; k++) {
					const t = (k / 96) * Math.PI * 2;
					const w = 1 + 0.04 * Math.sin(t * 3 + ph[0]) + 0.025 * Math.sin(t * 5 + ph[1]) + 0.015 * Math.sin(t * 9 + ph[2]);
					const x = cx + Math.cos(t) * rad * w;
					const y = cy + Math.sin(t) * rad * w;
					if (k) c.lineTo(x, y);
					else c.moveTo(x, y);
				}
				c.stroke();
			}
		}
		a.globalAlpha = 1;
		b.globalAlpha = 1;
		// radial drying checks from the pith
		for (let i = 0; i < 5; i++) {
			const t = rnd() * Math.PI * 2;
			const l = S * (0.12 + rnd() * 0.3);
			for (const [c, col, lw] of [
				[a, '#262626', 1.6 + rnd() * 1.5],
				[b, gray(5), 2],
			] as [Ctx, string, number][]) {
				c.strokeStyle = col;
				c.lineWidth = lw;
				c.beginPath();
				c.moveTo(cx, cy);
				let x = cx;
				let y = cy;
				for (let k = 1; k <= 8; k++) {
					x += (Math.cos(t) * l) / 8 + (rnd() - 0.5) * 3;
					y += (Math.sin(t) * l) / 8 + (rnd() - 0.5) * 3;
					c.lineTo(x, y);
				}
				c.stroke();
			}
		}
		// saw marks: faint parallel arcs of a circular saw
		for (let i = 0; i < 40; i++) {
			const y = (i / 40) * S;
			a.globalAlpha = 0.08;
			a.strokeStyle = i % 2 ? '#FFFFFF' : '#000000';
			a.lineWidth = 3;
			a.beginPath();
			a.arc(-S * 1.5, y, S * 1.5 + S * 0.5, -0.4, 0.4);
			a.stroke();
			b.globalAlpha = 0.25;
			b.strokeStyle = i % 2 ? gray(220) : gray(60);
			b.lineWidth = 2;
			b.beginPath();
			b.moveTo(0, y);
			b.lineTo(S, y + 12);
			b.stroke();
		}
		a.globalAlpha = 1;
		b.globalAlpha = 1;
		blobs(a, rnd, S, 25, 15, 60, () => pick(rnd, ['#9A9A9A', '#CDCDCD', '#8E8E8E']), 0.3, 14);
		specks(a, rnd, S, 5000, 1, 2, () => gray(80 + rnd() * 120), 0.3);
		specks(b, rnd, S, 12000, 1, 1.5, () => gray(rnd() * 255), 0.4);
	});

/** Zincalume (AZ) coil finish: fine low-contrast spangle and faint rolling streaks along u, 0.15 m (neutral). */
const zincFam = () =>
	family('pr-zinc', 341, 512, 0.15, (a, b, r, rnd, S) => {
		a.fillStyle = '#DADADA';
		a.fillRect(0, 0, S, S);
		r.fillStyle = gray(150);
		r.fillRect(0, 0, S, S);
		for (let i = 0; i < 5200; i++) {
			const cx = rnd() * S;
			const cy = rnd() * S;
			const rr = 2 + rnd() * 5;
			const n = 5 + Math.floor(rnd() * 3);
			const v = 200 + rnd() * 40;
			const rv = 110 + rnd() * 80;
			a.fillStyle = gray(v);
			r.fillStyle = gray(rv);
			for (const c of [a, r]) {
				c.beginPath();
				for (let k = 0; k < n; k++) {
					const ang = (k / n) * Math.PI * 2 + rnd() * 0.5;
					const rad = rr * (0.6 + rnd() * 0.5);
					const px = cx + Math.cos(ang) * rad;
					const py = cy + Math.sin(ang) * rad;
					if (k) c.lineTo(px, py);
					else c.moveTo(px, py);
				}
				c.closePath();
				c.fill();
			}
		}
		for (let i = 0; i < 60; i++) {
			const y = rnd() * S;
			a.globalAlpha = 0.06;
			a.fillStyle = rnd() > 0.5 ? '#FFFFFF' : '#9A9A9A';
			a.fillRect(0, y, S, 1 + rnd() * 3);
		}
		a.globalAlpha = 1;
		specks(b, rnd, S, 6000, 1, 1.5, () => gray(110 + rnd() * 40), 0.3);
	});

/** Clay tile body, 0.3 m (neutral; vertex colour carries the firing shade). */
const clayFam = () =>
	family('pr-clay', 101, 256, 0.3, (a, b, r, rnd, S) => {
		a.fillStyle = '#E9E9E9';
		a.fillRect(0, 0, S, S);
		blobs(a, rnd, S, 30, 8, 30, () => pick(rnd, ['#D4D4D4', '#F7F7F7', '#C6C6C6', '#DDDDDD']), 0.5, 7);
		specks(a, rnd, S, 2500, 1, 2, () => pick(rnd, ['#9A9A9A', '#FFFFFF', '#B5B5B5']), 0.35);
		specks(b, rnd, S, 9000, 1, 2, () => gray(rnd() * 255), 0.5);
		r.fillStyle = gray(215);
		r.fillRect(0, 0, S, S);
	});

/** Old clay tile off the roof: soot and dust film, lichen rosettes, black specks, 0.3 m. */
const clayOldFam = () =>
	family('pr-clay-old', 103, 512, 0.3, (a, b, r, rnd, S) => {
		a.fillStyle = '#DCDCDC';
		a.fillRect(0, 0, S, S);
		blobs(a, rnd, S, 50, 15, 60, () => pick(rnd, ['#C8C8C8', '#D6D6D6', '#BDBDBD', '#E4E4E4']), 0.35, 14);
		streaks(a, rnd, S, 24, '40,38,34', 0.08, 0.22, 3);
		specks(a, rnd, S, 5000, 1, 2.2, () => pick(rnd, ['#6E6E6E', '#F0F0F0', '#8C8C8C', '#3A3A3A']), 0.35);
		specks(b, rnd, S, 14000, 1, 2, () => gray(rnd() * 255), 0.5);
		r.fillStyle = gray(235);
		r.fillRect(0, 0, S, S);
		// lichen rosettes: pale grey-green crusts with a darker rim
		for (let i = 0; i < 90; i++) {
			const x = rnd() * S;
			const y = rnd() * S;
			const rr = 2 + Math.pow(rnd(), 2) * 12;
			const col = pick(rnd, ['#E2E2D6', '#D5D8C8', '#ECEBE0', '#CDD0BC']);
			for (let k = 0; k < 7; k++) {
				const px = x + (rnd() - 0.5) * rr;
				const py = y + (rnd() - 0.5) * rr;
				const pr = rr * (0.3 + rnd() * 0.5);
				a.globalAlpha = 0.55;
				a.fillStyle = col;
				a.beginPath();
				a.arc(px, py, pr, 0, Math.PI * 2);
				a.fill();
				b.globalAlpha = 0.6;
				b.fillStyle = gray(200);
				b.beginPath();
				b.arc(px, py, pr, 0, Math.PI * 2);
				b.fill();
			}
		}
		a.globalAlpha = 1;
		b.globalAlpha = 1;
		// black moss / soot dots
		blobs(a, rnd, S, 20, 4, 14, () => pick(rnd, ['#4A4A40', '#3E3C35', '#55524A']), 0.25, 5);
		specks(a, rnd, S, 1200, 1, 2, () => pick(rnd, ['#2A2A22', '#3B3A2C']), 0.45);
	});

/** Termite-eaten cut face of the 8/12 timber (UV 0..1 over the 80 x 120 mm face). */
const HOLLOW: [number, number][] = (() => {
	const rnd = mulberry32(907);
	const ph = [rnd() * 6, rnd() * 6, rnd() * 6, rnd() * 6];
	const out: [number, number][] = [];
	for (let i = 0; i < 40; i++) {
		const t = (i / 40) * Math.PI * 2;
		const w = 1 + 0.16 * Math.sin(t * 2 + ph[0]) + 0.1 * Math.sin(t * 3 + ph[1]) + 0.07 * Math.sin(t * 5 + ph[2]) + 0.04 * Math.sin(t * 8 + ph[3]);
		out.push([0.003 + Math.cos(t) * 0.017 * w, -0.008 + Math.sin(t) * 0.028 * w]);
	}
	return out;
})();
const FACE_W = 0.08;
const FACE_H = 0.12;
const PITH: [number, number] = [-0.075, -0.115];

const kopongFam = () =>
	family('pr-kopong-face', 321, 512, 1, (a, b, r, rnd, S) => {
		const px = (x: number) => ((x + FACE_W / 2) / FACE_W) * S;
		const py = (y: number) => ((FACE_H / 2 - y) / FACE_H) * S;
		const sx = S / FACE_W;
		const sy = S / FACE_H;
		a.fillStyle = '#C39A70';
		a.fillRect(0, 0, S, S);
		blobs(a, rnd, S, 30, 20, 80, () => pick(rnd, ['#B88E64', '#CBA57C', '#B08458']), 0.45, 18);
		b.fillStyle = gray(150);
		b.fillRect(0, 0, S, S);
		r.fillStyle = gray(235);
		r.fillRect(0, 0, S, S);
		// growth rings round a pith below-left of the section (sawn off-centre)
		const rings: number[] = [];
		for (let rad = 0.02; rad < 0.26; rad += 0.0035 + rnd() * 0.0045) rings.push(rad);
		for (const rad of rings) {
			a.globalAlpha = 0.5;
			a.strokeStyle = pick(rnd, ['#8C5F3B', '#966844', '#7E5434']);
			a.lineWidth = 1.5 + rnd() * 3;
			a.beginPath();
			a.ellipse(px(PITH[0]), py(PITH[1]), rad * sx, rad * sy, 0, 0, Math.PI * 2);
			a.stroke();
			b.globalAlpha = 0.6;
			b.strokeStyle = gray(200);
			b.lineWidth = 2;
			b.beginPath();
			b.ellipse(px(PITH[0]), py(PITH[1]), rad * sx, rad * sy, 0, 0, Math.PI * 2);
			b.stroke();
		}
		a.globalAlpha = 1;
		b.globalAlpha = 1;
		// saw marks
		for (let i = 0; i < 30; i++) {
			const y = (i / 30) * S;
			a.globalAlpha = 0.07;
			a.strokeStyle = i % 2 ? '#FFFFFF' : '#000000';
			a.lineWidth = 4;
			a.beginPath();
			a.moveTo(0, y);
			a.lineTo(S, y + 30);
			a.stroke();
		}
		a.globalAlpha = 1;
		specks(a, rnd, S, 3000, 1, 2, () => pick(rnd, ['#8C643F', '#D8B892', '#A57B52']), 0.35);
		// galleries: termites eat the soft earlywood along the rings and leave the latewood as thin walls
		const inFace = (x: number, y: number, m: number) => Math.abs(x) < FACE_W / 2 - m && Math.abs(y) < FACE_H / 2 - m;
		// galleries: chambers eaten along the soft earlywood, densest round the hollow core, ragged and blobby
		const cx0 = HOLLOW.reduce((m, p) => m + p[0], 0) / HOLLOW.length;
		const cy0 = HOLLOW.reduce((m, p) => m + p[1], 0) / HOLLOW.length;
		const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
		const chambers: {pts: [number, number, number][]}[] = [];
		for (let i = 0; i < 400 && chambers.length < 64; i++) {
			const x = cx0 + gauss() * 0.032;
			const y = cy0 + gauss() * 0.048;
			if (!inFace(x, y, 0.006)) continue;
			const rad = Math.hypot(x - PITH[0], y - PITH[1]);
			const t0 = Math.atan2(y - PITH[1], x - PITH[0]);
			const span = (0.008 + rnd() * 0.03) / rad;
			const w0 = 0.0013 + rnd() * 0.003;
			const pts: [number, number, number][] = [];
			for (let k = -30; k <= 30; k++) {
				const t = t0 + (span * k) / 60;
				const rr = rad + Math.sin(k * 0.3 + i) * 0.0007;
				const px2 = PITH[0] + Math.cos(t) * rr;
				const py2 = PITH[1] + Math.sin(t) * rr;
				const taper = Math.pow(1 - Math.abs(k) / 31, 0.5);
				if (inFace(px2, py2, 0.004)) pts.push([px2, py2, w0 * taper * (0.75 + 0.5 * Math.abs(Math.sin(k * 0.45 + i * 1.7)))]);
			}
			if (pts.length > 2) chambers.push({pts});
		}
		const blob = (c: Ctx, x: number, y: number, r: number) => {
			c.beginPath();
			c.ellipse(px(x), py(y), r * sx, r * sy, 0, 0, Math.PI * 2);
			c.fill();
		};
		// mud plaster stains round the chambers
		for (const ch of chambers)
			for (const [x, y, w] of ch.pts) {
				a.globalAlpha = 0.35;
				a.fillStyle = pick(rnd, ['#8A6E52', '#7D6450', '#957A5C']);
				blob(a, x, y, w + 0.0012);
			}
		a.globalAlpha = 1;
		for (const ch of chambers)
			for (const [x, y, w] of ch.pts) {
				a.fillStyle = '#26140B';
				blob(a, x, y, w);
				b.fillStyle = gray(0);
				blob(b, x, y, w);
				r.fillStyle = gray(255);
				blob(r, x, y, w);
			}
		// crumbs of frass and carton inside the chambers
		for (const ch of chambers)
			for (const [x, y, w] of ch.pts)
				if (rnd() < 0.15) {
					a.fillStyle = pick(rnd, ['#7E6650', '#94795E', '#5E4A38']);
					blob(a, x + (rnd() - 0.5) * w, y + (rnd() - 0.5) * w, w * 0.22);
				}
		// mud-lined rim round the hollow core (the core itself is cut away by the alpha map)
		for (const [c, col, lw] of [
			[a, '#5E4029', 0.006],
			[b, gray(60), 0.004],
		] as [Ctx, string, number][]) {
			c.strokeStyle = col;
			c.lineWidth = lw * sx;
			c.lineJoin = 'round';
			c.beginPath();
			HOLLOW.forEach(([x, y], k) => (k ? c.lineTo(px(x), py(y)) : c.moveTo(px(x), py(y))));
			c.closePath();
			c.stroke();
		}
		a.fillStyle = '#1C0E07';
		a.beginPath();
		HOLLOW.forEach(([x, y], k) => (k ? a.lineTo(px(x), py(y)) : a.moveTo(px(x), py(y))));
		a.closePath();
		a.fill();
		// frass crumbs
		specks(a, rnd, S, 400, 1, 2.5, () => pick(rnd, ['#D9C3A0', '#E6D3B3', '#8A6A4A']), 0.7);
		// weathered old outer skin, a few mm deep
		for (let k = 0; k < 6; k++) {
			a.globalAlpha = 0.18;
			a.strokeStyle = '#5E4330';
			a.lineWidth = 2 + k * 3;
			a.strokeRect(0, 0, S, S);
		}
		a.globalAlpha = 1;
	});

const kopongAlpha = () =>
	picture('pr-kopong-alpha', 5, 256, 256, (c, _rnd, W, H) => {
		c.fillStyle = '#FFFFFF';
		c.fillRect(0, 0, W, H);
		c.fillStyle = '#000000';
		c.beginPath();
		HOLLOW.forEach(([x, y], k) => {
			const px = ((x + FACE_W / 2) / FACE_W) * W;
			const py = ((FACE_H / 2 - y) / FACE_H) * H;
			if (k) c.lineTo(px, py);
			else c.moveTo(px, py);
		});
		c.closePath();
		c.fill();
	});

/** Yellow safety label for the ladder stile (text runs along the stile). */
const ladderLabel = () =>
	picture('pr-ladder-label', 7, 96, 640, (c, _rnd, W, H) => {
		c.fillStyle = '#F2C230';
		c.fillRect(0, 0, W, H);
		c.fillStyle = '#1A1A1A';
		c.fillRect(0, 0, W, 6);
		c.fillRect(0, H - 6, W, 6);
		c.save();
		c.translate(W / 2, H / 2);
		c.rotate(-Math.PI / 2);
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.font = 'bold 46px sans-serif';
		c.fillText('MAKS 150 kg', 40, -12);
		c.font = 'bold 22px sans-serif';
		c.fillText('BACA PETUNJUK SEBELUM DIPAKAI', 40, 26);
		c.restore();
		// warning triangle
		c.save();
		c.translate(W / 2, H - 70);
		c.fillStyle = '#1A1A1A';
		c.beginPath();
		c.moveTo(0, -34);
		c.lineTo(32, 24);
		c.lineTo(-32, 24);
		c.closePath();
		c.fill();
		c.fillStyle = '#F2C230';
		c.font = 'bold 40px sans-serif';
		c.textAlign = 'center';
		c.fillText('!', 0, 18);
		c.restore();
	});

/** Blue inkjet marking along the C75 web. */
const c75Ink = () =>
	picture(
		'pr-c75-ink',
		9,
		1024,
		48,
		(c, _rnd, W, H) => {
			c.clearRect(0, 0, W, H);
			c.fillStyle = 'rgba(46,79,154,0.72)';
			c.font = 'bold 30px monospace';
			c.textBaseline = 'middle';
			c.fillText('C75.75  TCT 0.75 mm  AZ100  G550  SNI 8399  2026-11  L4000', 10, H / 2);
		},
		true,
	);

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

type Buf = {pos: number[]; nor: number[]; uv: number[]; col: number[]};
const newBuf = (): Buf => ({pos: [], nor: [], uv: [], col: []});
const bufGeo = (b: Buf) => {
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
	g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
	return g;
};

/**
 * A timber box with grain along its longest side: side faces go to `side` (u along the grain, metres),
 * the two end-grain faces to `end`. Colour runs from tintA at the -grain end to tintB at the +grain end.
 */
const pushTimber = (side: Buf, end: Buf, size: V3, m: THREE.Matrix4, tintA: THREE.Color, tintB: THREE.Color, off: [number, number], endUnit = false) => {
	const g = size.indexOf(Math.max(...size));
	const nm = new THREE.Matrix3().getNormalMatrix(m);
	const v = new THREE.Vector3();
	const n = new THREE.Vector3();
	const c = new THREE.Color();
	for (let ax = 0; ax < 3; ax++)
		for (const s of [1, -1]) {
			const o1 = (ax + 1) % 3;
			const o2 = (ax + 2) % 3;
			const isEnd = ax === g;
			const tgt = isEnd ? end : side;
			const P = ([
				[-1, -1],
				[1, -1],
				[1, 1],
				[-1, 1],
			] as [number, number][]).map(([c1, c2]) => {
				const p = [0, 0, 0];
				p[ax] = (s * size[ax]) / 2;
				p[o1] = (c1 * size[o1]) / 2;
				p[o2] = (c2 * size[o2]) / 2;
				return p;
			});
			const order = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
			n.set(0, 0, 0).setComponent(ax, s).applyMatrix3(nm).normalize();
			for (const k of order) {
				const p = P[k];
				v.set(p[0], p[1], p[2]).applyMatrix4(m);
				tgt.pos.push(v.x, v.y, v.z);
				tgt.nor.push(n.x, n.y, n.z);
				let u: number;
				let w: number;
				if (isEnd) {
					if (endUnit) {
						const ix = ax === 2 ? 0 : o1;
						const iy = ax === 2 ? 1 : o2;
						u = p[ix] / size[ix] + 0.5;
						w = p[iy] / size[iy] + 0.5;
					} else {
						u = p[o1] + off[0];
						w = p[o2] + off[1];
					}
				} else {
					const other = 3 - ax - g;
					u = p[g] + off[0];
					w = p[other] + off[1];
				}
				tgt.uv.push(u, w);
				const t = clamp01(p[g] / size[g] + 0.5);
				c.copy(tintA).lerp(tintB, t);
				tgt.col.push(c.r, c.g, c.b);
			}
		}
};

const mat4 = (p: V3, rot: V3 = [0, 0, 0]) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
/** Box from p0 to p1 (its local y), cross-section w (x) by d (z). */
const between = (p0: V3, p1: V3): {m: THREE.Matrix4; len: number} => {
	const a = new THREE.Vector3(...p0);
	const b = new THREE.Vector3(...p1);
	const dir = b.clone().sub(a);
	const len = dir.length();
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
	return {m: new THREE.Matrix4().compose(a.add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)), len};
};

/** Paint a whole geometry one colour (adds a colour attribute). */
const tinted = (g: THREE.BufferGeometry, col: THREE.Color | ((p: THREE.Vector3) => THREE.Color)) => {
	const pos = g.getAttribute('position');
	const out = new Float32Array(pos.count * 3);
	const p = new THREE.Vector3();
	for (let i = 0; i < pos.count; i++) {
		p.fromBufferAttribute(pos, i);
		const c = typeof col === 'function' ? col(p) : col;
		out.set([c.r, c.g, c.b], i * 3);
	}
	g.setAttribute('color', new THREE.BufferAttribute(out, 3));
	return g;
};

const plain = (g: THREE.BufferGeometry) => {
	const n = g.index ? g.toNonIndexed() : g;
	for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') n.deleteAttribute(k);
	return n;
};
const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map(plain), false)!;




/** Rounded-rectangle outline. */
const roundRect = (w: number, h: number, r: number) => {
	const s = new THREE.Shape();
	const x = -w / 2;
	const y = -h / 2;
	s.moveTo(x + r, y);
	s.lineTo(x + w - r, y);
	s.quadraticCurveTo(x + w, y, x + w, y + r);
	s.lineTo(x + w, y + h - r);
	s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	s.lineTo(x + r, y + h);
	s.quadraticCurveTo(x, y + h, x, y + h - r);
	s.lineTo(x, y + r);
	s.quadraticCurveTo(x, y, x + r, y);
	return s;
};

/** Soft contact shadow on the ground (local y = 0). */
const Contact: React.FC<{at: [number, number]; size: [number, number]; rot?: number; opacity?: number; y?: number}> = ({at, size, rot = 0, opacity = 0.75, y = 0.0015}) => {
	const m = useMemo(() => contactMat(opacity), [opacity]);
	return (
		<mesh position={[at[0], y, at[1]]} rotation={[-Math.PI / 2, 0, rot]} material={m} renderOrder={2}>
			<planeGeometry args={size} />
		</mesh>
	);
};

const col = (h: string) => new THREE.Color(h);

// ---------------------------------------------------------------------------
// tangga
// ---------------------------------------------------------------------------

const LEAN = 0.28;
const RAIL_X = 0.215;
const RAIL_W = 0.026;
const RAIL_D = 0.066;

const Tangga: React.FC<{h: number}> = ({h}) => {
	const envs = useEnvs();
	const mats = useMemo(() => {
		const std = stdMaker(envs);
		return {
			alu: std({color: '#D3D7DB', tex: rescale(brushedFam(), 0.4, true), bump: 0.25, rough: 0.36, roughMap: true, metal: 0.85, env: 0.95}),
			rung: std({color: '#C9CED3', tex: rescale(brushedFam(), 0.4, true), bump: 0.25, rough: 0.42, roughMap: true, metal: 0.85, env: 0.9}),
			rubber: std({color: '#1B1B1D', tex: TX.enamel(), bump: 1.2, rough: 0.86}),
			cap: std({color: '#222326', tex: TX.enamel(), bump: 0.4, rough: 0.5}),
			steel: std({color: '#9EA3A8', tex: TX.enamel(), bump: 0.2, rough: 0.3, metal: 0.95, env: 1}),
			mortar: std({color: '#C9C4BA', tex: rescale(TX.concrete(), 0.2), bump: 1.2, rough: 0.97}),
			label: std({color: '#FFFFFF', map: ladderLabel(), rough: 0.45, offset: -2}),
		};
	}, [envs]);
	const geo = useMemo(() => {
		const rail = new THREE.ExtrudeGeometry(roundRect(RAIL_W, RAIL_D, 0.005), {depth: h, bevelEnabled: false, curveSegments: 3});
		rail.rotateX(-Math.PI / 2);
		const rails = merge([rail.clone().translate(-RAIL_X, 0, 0), rail.clone().translate(RAIL_X, 0, 0)]);
		// D-shaped rungs, flat ribbed top
		const n = Math.floor((h - 0.1) / 0.28);
		const d = new THREE.Shape();
		const R = 0.016;
		const flat = 0.011;
		const a0 = Math.asin(flat / R);
		d.moveTo(Math.cos(a0) * R, flat);
		d.absarc(0, 0, R, a0, Math.PI - a0, true);
		d.lineTo(Math.cos(a0) * R, flat);
		const rungLen = 2 * (RAIL_X + RAIL_W / 2 + 0.003);
		const rung = new THREE.ExtrudeGeometry(d, {depth: rungLen, bevelEnabled: false, curveSegments: 10});
		rung.rotateY(Math.PI / 2);
		rung.translate(-rungLen / 2, 0, 0);
		const ys = Array.from({length: n}, (_, i) => 0.26 + i * 0.28);
		const rungs = merge(ys.map((y) => rung.clone().translate(0, y, 0)));
		const ribs = merge(
			ys.flatMap((y) =>
				[-0.008, 0, 0.008].map((z) => {
					const g = new THREE.BoxGeometry(2 * RAIL_X - RAIL_W, 0.0018, 0.0022);
					g.translate(0, y + flat + 0.0009, z);
					return g;
				}),
			),
		);
		const collars = merge(
			ys.flatMap((y) =>
				[-1, 1].map((s) => {
					const g = new THREE.CylinderGeometry(0.0172, 0.0182, 0.0025, 18);
					g.rotateZ(Math.PI / 2);
					g.translate(s * (RAIL_X + RAIL_W / 2 + 0.0012), y, 0);
					return g;
				}),
			),
		);
		// end caps on top of the stiles
		const capG = new THREE.ExtrudeGeometry(roundRect(RAIL_W + 0.003, RAIL_D + 0.003, 0.007), {depth: 0.02, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.002, bevelSegments: 2, curveSegments: 3});
		capG.rotateX(-Math.PI / 2);
		const caps = merge([capG.clone().translate(-RAIL_X, h - 0.012, 0), capG.clone().translate(RAIL_X, h - 0.012, 0)]);
		// dried mortar splashes low down on the front of the stiles and the first rungs
		const rnd = mulberry32(41);
		const splash: THREE.BufferGeometry[] = [];
		for (let i = 0; i < 12; i++) {
			const onRung = i % 3 === 0;
			const s = rnd() > 0.5 ? 1 : -1;
			const cx = onRung ? (rnd() - 0.5) * 0.3 : s * (RAIL_X + (rnd() - 0.5) * 0.012);
			const cy = onRung ? ys[Math.floor(rnd() * Math.min(2, ys.length))] + flat : 0.05 + Math.pow(rnd(), 1.5) * 0.6;
			// a splat: a flat main drop plus a few satellites and a short run-down
			const k = 2 + Math.floor(rnd() * 3);
			for (let j = 0; j < k; j++) {
				const r = (j ? 0.0012 + rnd() * 0.002 : 0.002 + rnd() * 0.004) * (onRung ? 1.2 : 1);
				const g = new THREE.SphereGeometry(r, 8, 5);
				const ox = (rnd() - 0.5) * 0.012;
				const oy = j === k - 1 && !onRung ? -0.004 - rnd() * 0.01 : (rnd() - 0.5) * 0.01;
				if (onRung) {
					g.scale(1.3 + rnd(), 0.25, 1);
					g.translate(cx + ox, cy, (rnd() - 0.5) * 0.012);
				} else {
					g.scale(1 + rnd() * 0.5, j === k - 1 ? 2.2 : 1 + rnd() * 0.6, 0.22);
					g.translate(cx + ox * 0.5, cy + oy, RAIL_D / 2);
				}
				splash.push(g);
			}
		}
		return {rails, rungs, ribs, collars, caps, mortar: merge(splash)};
	}, [h]);
	return (
		<group>
			<group rotation={[-LEAN, 0, 0]}>
				<mesh geometry={geo.rails} material={mats.alu} castShadow receiveShadow />
				<mesh geometry={geo.rungs} material={mats.rung} castShadow receiveShadow />
				<mesh geometry={geo.ribs} material={mats.rung} />
				<mesh geometry={geo.collars} material={mats.alu} castShadow />
				<mesh geometry={geo.caps} material={mats.cap} castShadow />
				<mesh geometry={geo.mortar} material={mats.mortar} castShadow />
				<mesh position={[RAIL_X + RAIL_W / 2 + 0.0006, 1.15, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.label}>
					<planeGeometry args={[0.042, 0.28]} />
				</mesh>
				{[-1, 1].map((s) => (
					<group key={s} position={[s * RAIL_X, 0.045, 0]}>
						{/* pivot bolt */}
						<mesh rotation={[0, 0, Math.PI / 2]} material={mats.steel}>
							<cylinderGeometry args={[0.006, 0.006, RAIL_W + 0.03, 12]} />
						</mesh>
						{/* swivel shoe, held level on the ground */}
						<group rotation={[LEAN, 0, 0]}>
							<mesh position={[0, -0.027, 0]} material={mats.rubber} castShadow receiveShadow>
								<boxGeometry args={[RAIL_W + 0.022, 0.03, 0.1]} />
							</mesh>
							{[-1, 1].map((k) => (
								<mesh key={k} position={[k * (RAIL_W / 2 + 0.006), 0.0, 0]} material={mats.steel} castShadow>
									<boxGeometry args={[0.003, 0.03, 0.045]} />
								</mesh>
							))}
						</group>
					</group>
				))}
			</group>
			{[-1, 1].map((s) => (
				<Contact key={s} at={[s * RAIL_X, -0.012]} size={[0.12, 0.2]} opacity={0.85} />
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// tumpukan-genteng
// ---------------------------------------------------------------------------

const TILE_W = 0.3;
const TILE_L = 0.32;
const TILE_T = 0.011;
const ROWS = 4;
const PER = 14;

/** Front-face profile across the tile width: side lock rib, shallow pan, a big roll, drip channel. */
const tileProfile = (u: number) => {
	let d = 0;
	if (u < 0.07) d += 0.008 * Math.sin((Math.PI * u) / 0.07);
	d -= 0.004 * Math.sin(Math.PI * clamp01((u - 0.08) / 0.42));
	const k = (u - 0.68) / 0.17;
	if (Math.abs(k) < 1) d += 0.027 * Math.pow(Math.cos((k * Math.PI) / 2), 1.3);
	if (u > 0.92) d -= 0.006 * Math.sin((Math.PI * (u - 0.92)) / 0.08);
	return d;
};

const tileGeo = () => {
	const N = 30;
	const f: [number, number][] = [];
	for (let i = 0; i <= N; i++) {
		const u = i / N;
		f.push([u * TILE_W - TILE_W / 2, tileProfile(u)]);
	}
	const back = f.map(([x, y], i): [number, number] => {
		const a = f[Math.max(0, i - 1)];
		const b = f[Math.min(N, i + 1)];
		const tx = b[0] - a[0];
		const ty = b[1] - a[1];
		const l = Math.hypot(tx, ty);
		return [x + (ty / l) * TILE_T, y - (tx / l) * TILE_T];
	});
	const sh = new THREE.Shape();
	f.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
	for (let i = N; i >= 0; i--) sh.lineTo(back[i][0], back[i][1]);
	sh.closePath();
	const g = new THREE.ExtrudeGeometry(sh, {depth: TILE_L, steps: 5, bevelEnabled: false, curveSegments: 1});
	// shape x → world z (width), shape y → world x (thickness), extrude → world y (length): a cyclic swap
	g.applyMatrix4(new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1));
	const body = toCreasedNormals(g, 0.75);
	// hanging nibs on the back near the head
	const nibs = [0.22, 0.82].map((u) => {
		const n = new THREE.BoxGeometry(0.014, 0.016, 0.03);
		n.translate(tileProfile(u) - TILE_T - 0.006, TILE_L - 0.03, u * TILE_W - TILE_W / 2);
		return n;
	});
	return merge([body, ...nibs]);
};

const SHADES = ['#A0553D', '#945039', '#A95F45', '#8A4836', '#AD6A4F', '#9A5841'];

const TumpukanGenteng: React.FC<{jumlah: number}> = ({jumlah}) => {
	const envs = useEnvs();
	const mats = useMemo(() => {
		const std = stdMaker(envs);
		return {
			fresh: std({color: '#FFFFFF', tex: clayFam(), bump: 0.6, rough: 0.82, vc: true}),
			old: std({color: '#FFFFFF', tex: clayOldFam(), bump: 0.9, rough: 0.9, vc: true}),
		};
	}, [envs]);
	const built = useMemo(() => {
		const base = tileGeo();
		const per = base.getAttribute('position').count;
		const rnd = mulberry32(77);
		const fresh: THREE.BufferGeometry[] = [];
		const old: THREE.BufferGeometry[] = [];
		const isOld: boolean[] = [];
		const total = ROWS * PER;
		const lean = 0.17;
		for (let i = 0; i < total; i++) {
			const r = Math.floor(i / PER);
			const j = i % PER;
			const o = rnd() < 0.72;
			isOld.push(o);
			const shade = col(SHADES[Math.floor(rnd() * SHADES.length)]);
			const dirt = col('#3E352D');
			const lift = 0.85 + rnd() * 0.25;
			const g = base.clone();
			// weathering: on the roof the lower two thirds were exposed, the head lap stayed cleaner
			tinted(g, (p) => {
				const c = shade.clone().multiplyScalar(lift);
				if (o) {
					const exp = 1 - smooth(TILE_L * 0.55, TILE_L * 0.75, p.y);
					c.lerp(dirt, 0.25 + 0.35 * exp);
				}
				return c;
			});
			const m = new THREE.Matrix4().compose(
				new THREE.Vector3(-0.34 + j * 0.052 + (rnd() - 0.5) * 0.004, 0.0025, -r * 0.36 + (rnd() - 0.5) * 0.012),
				new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (rnd() - 0.5) * 0.04, -lean + (rnd() - 0.5) * 0.04)),
				new THREE.Vector3(1, 1, 1),
			);
			g.applyMatrix4(m);
			(o ? old : fresh).push(g);
		}
		const cat = (gs: THREE.BufferGeometry[]) => (gs.length ? mergeGeometries(gs, false)! : null);
		return {fresh: cat(fresh), old: cat(old), isOld, per};
	}, []);
	const shown = Math.round(clamp01(jumlah) * ROWS * PER);
	let nOld = 0;
	for (let i = 0; i < shown; i++) if (built.isOld[i]) nOld++;
	built.old?.setDrawRange(0, nOld * built.per);
	built.fresh?.setDrawRange(0, (shown - nOld) * built.per);
	const rows = Array.from({length: ROWS}, (_, r) => Math.max(0, Math.min(PER, shown - r * PER)));
	return (
		<group>
			{built.old && nOld > 0 ? <mesh geometry={built.old} material={mats.old} castShadow receiveShadow /> : null}
			{built.fresh && shown - nOld > 0 ? <mesh geometry={built.fresh} material={mats.fresh} castShadow receiveShadow /> : null}
			{rows.map((c, r) =>
				c > 0 ? <Contact key={r} at={[-0.34 + ((c - 1) * 0.052) / 2 + 0.035, -r * 0.36]} size={[(c - 1) * 0.052 + 0.18, 0.4]} opacity={0.8} /> : null,
			)}
		</group>
	);
};

// ---------------------------------------------------------------------------
// bor
// ---------------------------------------------------------------------------

const HY = 0.225;
const BOR = new URL('./files/bor.glb', import.meta.url).href;
const BOR_SKIN = new URL('./files/bor-badan.jpg', import.meta.url).href;
const BOR_STILL = ['badan', 'karet', 'dalam', 'hitam', 'abu', 'mur', 'putih', 'merah', 'jepit'] as const;
const BOR_TURN = ['cak', 'cak-baja', 'mata', 'karbida'] as const;

/** The model keeps its baked shade in the red vertex colour; spread it so it darkens every channel. */
const shaded = (src: THREE.BufferGeometry, deep: number) => {
	const g = src.clone();
	const c = g.getAttribute('color');
	g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({length: c.count * 3}, (_, i) => deep + (1 - deep) * Math.pow(c.getX(Math.floor(i / 3)), 1.2)), 3));
	return g;
};

/** Pebbled rubber overmould, 4 cm (used as bump only). */
const gripFam = () =>
	family('r-grip', 611, 256, 0.04, (a, b, r, rnd, S) => {
		a.fillStyle = '#FFFFFF';
		a.fillRect(0, 0, S, S);
		b.fillStyle = gray(90);
		b.fillRect(0, 0, S, S);
		const n = 16;
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) {
				const x = ((i + (j % 2) / 2 + 0.25) * S) / n;
				const y = ((j + 0.5) * S) / n;
				const g = b.createRadialGradient(x, y, 0, x, y, S / n / 2.1);
				g.addColorStop(0, gray(215));
				g.addColorStop(0.6, gray(190));
				g.addColorStop(1, gray(90));
				b.fillStyle = g;
				b.fillRect(x - S / n / 2, y - S / n / 2, S / n, S / n);
			}
		specks(b, rnd, S, 3000, 1, 2, () => gray(90 + rnd() * 80), 0.2);
	});

/** Cordless drill modelled in Blender: two-part casing with its seam and screws, cut vents, rubber overmould, torque
 *  ring, ribbed keyless chuck with jaws, clip-on battery, twisted masonry bit. */
const Bor: React.FC<{putar: number}> = ({putar}) => {
	const envs = useEnvs();
	const nodes = useGlb(BOR);
	const skin = useSkin(BOR_SKIN, true);
	const mats = useMemo(() => {
		const std = stdMaker(envs);
		const used = skin.clone();
		used.repeat.set(1 / 0.24, 1 / 0.24);
		used.needsUpdate = true;
		const own = (o: SO) => std({vc: true, ...o});
		return {
			badan: own({color: '#E8721C', tex: {...TX.enamel(), map: used as THREE.CanvasTexture}, bump: 0.35, rough: 0.46, env: 0.6}),
			karet: own({color: '#2B2C2F', tex: gripFam(), bump: 0.9, rough: 0.86, env: 0.5}),
			dalam: std({color: '#060607', rough: 1, env: 0}),
			hitam: own({color: '#2C2D31', tex: TX.enamel(), bump: 0.35, rough: 0.5, env: 0.7}),
			abu: own({color: '#5A5E65', tex: TX.enamel(), bump: 0.3, rough: 0.5, env: 0.7}),
			mur: own({color: '#74787D', rough: 0.38, metal: 0.95, env: 1}),
			putih: std({color: '#E9E7DF', rough: 0.6}),
			merah: own({color: '#C22A22', tex: TX.enamel(), bump: 0.25, rough: 0.45, env: 0.6}),
			jepit: own({color: '#A4A8AC', tex: TX.enamel(), bump: 0.15, rough: 0.32, metal: 0.95, env: 1.1}),
			cak: own({color: '#26272A', tex: TX.enamel(), bump: 0.3, rough: 0.48, env: 0.75}),
			'cak-baja': own({color: '#B4B8BC', tex: TX.enamel(), bump: 0.12, rough: 0.25, metal: 0.95, env: 1.15}),
			mata: own({color: '#8E9297', tex: TX.enamel(), bump: 0.35, rough: 0.36, metal: 0.9, env: 1}),
			karbida: own({color: '#C9B78E', rough: 0.3, metal: 0.9, env: 1.1}),
			led: std({color: '#3BD16F', rough: 0.3, emissive: '#3BD16F', emissiveI: 1.6}),
			ledOff: std({color: '#2E3A32', rough: 0.3}),
		};
	}, [envs, skin]);
	const geo = useMemo(() => Object.fromEntries([...BOR_STILL, ...BOR_TURN].map((n) => [n, shaded(geoOf(nodes, n), 0.16)])), [nodes]);
	const spin = putar * Math.PI * 2 * 6;
	const part = (n: (typeof BOR_STILL)[number] | (typeof BOR_TURN)[number]) => <mesh key={n} geometry={geo[n]} material={mats[n]} castShadow={n !== 'dalam' && n !== 'putih'} receiveShadow />;
	return (
		<group>
			{BOR_STILL.map(part)}
			{[0, 1, 2].map((i) => (
				<mesh key={i} position={[-0.012 + i * 0.012, -0.033, -0.0632]} material={i < 2 ? mats.led : mats.ledOff}>
					<boxGeometry args={[0.007, 0.0035, 0.0012]} />
				</mesh>
			))}
			<group position={[0, HY, 0]} rotation={[0, 0, spin]}>
				{BOR_TURN.map(part)}
			</group>
		</group>
	);
};

// ---------------------------------------------------------------------------
// kayu-kopong
// ---------------------------------------------------------------------------

const KayuKopong: React.FC = () => {
	const envs = useEnvs();
	const mats = useMemo(() => {
		const std = stdMaker(envs);
		const face = std({color: '#FFFFFF', tex: kopongFam(), bump: 2.2, rough: 0.95, roughMap: true});
		face.alphaMap = kopongAlpha();
		face.alphaTest = 0.5;
		return {
			side: std({color: '#FFFFFF', tex: oldWoodFam(), bump: 1.4, rough: 0.92, vc: true}),
			back: std({color: '#FFFFFF', tex: endGrainFam(), bump: 1.6, rough: 0.95, vc: true}),
			face,
			tunnel: std({color: '#FFFFFF', tex: rescale(oldWoodFam(), 0.25), bump: 2, rough: 1, side: THREE.BackSide, vc: true}),
			mud: std({color: '#B49474', tex: rescale(TX.concrete(), 0.12), bump: 3, rough: 1}),
			hole: realizeBasic(new THREE.MeshBasicMaterial({color: '#1A0D06', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3})),
		};
	}, [envs]);
	const geo = useMemo(() => {
		// the outer skin and the far end
		const side = newBuf();
		const end = newBuf();
		pushTimber(side, end, [0.08, 0.12, 0.6], mat4([0, 0, -0.3]), col('#7C6450'), col('#987558'), [0.13, 0.41], true);
		const sideG = bufGeo(side);
		// split the end faces: +z (the cut) gets the termite face, -z the plain end grain
		const e = bufGeo(end);
		const pos = e.getAttribute('position');
		const half = pos.count / 2;
		const cut = new THREE.BufferGeometry();
		const far = new THREE.BufferGeometry();
		for (const [k, sz] of [
			['position', 3],
			['normal', 3],
			['uv', 2],
			['color', 3],
		] as [string, number][]) {
			const arr = e.getAttribute(k).array as Float32Array;
			cut.setAttribute(k, new THREE.BufferAttribute(arr.slice(0, half * sz), sz));
			far.setAttribute(k, new THREE.BufferAttribute(arr.slice(half * sz), sz));
		}
		// the hollow core: a tunnel into the timber, seen from inside
		const sh = new THREE.Shape();
		HOLLOW.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
		sh.closePath();
		const depth = 0.16;
		const tun = new THREE.ExtrudeGeometry(sh, {depth, steps: 6, bevelEnabled: false, curveSegments: 1});
		tun.translate(0, 0, -depth + 0.0004);
		tinted(tun, (p) => col('#6A4428').multiplyScalar(0.12 + 0.88 * Math.pow(clamp01(1 + p.z / depth), 2.2)));
		// termite mud tubes: flat, crumbly earth tracks pressed onto the outside
		const rnd = mulberry32(19);
		const tubes: THREE.BufferGeometry[] = [];
		const track = (fn: (t: number) => V3, r: number, axis: 'x' | 'y', surf: number) => {
			const pts = Array.from({length: 14}, (_, i) => new THREE.Vector3(...fn(i / 13)));
			const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 70, r, 8, false);
			const p = g.getAttribute('position');
			for (let i = 0; i < p.count; i++) {
				const n = (1 + (rnd() - 0.5) * 0.6) * (0.75 + 0.25 * Math.sin(i * 0.37) * Math.sin(i * 0.13));
				if (axis === 'y') p.setY(i, surf + Math.max(-0.0005, p.getY(i) - surf) * 0.6 * n);
				else p.setX(i, surf + Math.max(-0.0005, p.getX(i) - surf) * 0.6 * n);
			}
			g.computeVertexNormals();
			tubes.push(g);
		};
		const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
		track((t) => [0.006 * Math.sin(t * 5 + ph[0]) - 0.008, 0.06, -0.008 - t * 0.38], 0.0075, 'y', 0.06);
		track((t) => [0.04, 0.008 * Math.sin(t * 4 + ph[1]) - 0.018, -0.015 - t * 0.27], 0.0065, 'x', 0.04);
		track((t) => [-0.012 + 0.005 * Math.sin(t * 4 + ph[2]), 0.06, -0.33 - t * 0.16], 0.006, 'y', 0.06);
		// exit holes on the outside
		const holes: THREE.BufferGeometry[] = [];
		for (let i = 0; i < 9; i++) {
			const r = 0.0018 + rnd() * 0.003;
			const g = new THREE.CircleGeometry(r, 10);
			g.scale(1, 0.6 + rnd() * 0.6, 1);
			const zz = -0.03 - rnd() * 0.5;
			if (i % 2) {
				g.rotateY(Math.PI / 2);
				g.translate(0.0402, (rnd() - 0.5) * 0.09, zz);
			} else {
				g.rotateX(-Math.PI / 2);
				g.translate((rnd() - 0.5) * 0.06, 0.0602, zz);
			}
			holes.push(g);
		}
		return {side: sideG, cut, far, tunnel: tun, tubes: merge(tubes), holes: merge(holes)};
	}, []);
	return (
		<group>
			<mesh geometry={geo.side} material={mats.side} castShadow receiveShadow />
			<mesh geometry={geo.cut} material={mats.face} castShadow receiveShadow />
			<mesh geometry={geo.far} material={mats.back} castShadow />
			<mesh geometry={geo.tunnel} material={mats.tunnel} />
			<mesh geometry={geo.tubes} material={mats.mud} castShadow />
			<mesh geometry={geo.holes} material={mats.hole} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// meja-kerja
// ---------------------------------------------------------------------------

const MejaKerja: React.FC = () => {
	const envs = useEnvs();
	const mats = useMemo(() => {
		const std = stdMaker(envs);
		return {
			side: std({color: '#FFFFFF', tex: oldWoodFam(), bump: 1.2, rough: 0.9, vc: true}),
			end: std({color: '#FFFFFF', tex: endGrainFam(), bump: 1.5, rough: 0.95, vc: true}),
			mortar: std({color: '#D3CEC4', tex: rescale(TX.concrete(), 0.2), bump: 1.1, rough: 0.97}),
			pencil: std({color: '#B8322A', tex: TX.enamel(), bump: 0.2, rough: 0.45}),
			lead: std({color: '#D8B88A', tex: oldWoodFam(), bump: 0.5, rough: 0.8}),
			steel: std({color: '#8E9398', tex: TX.enamel(), bump: 0.2, rough: 0.35, metal: 0.9, env: 1}),
		};
	}, [envs]);
	const geo = useMemo(() => {
		const side = newBuf();
		const end = newBuf();
		const rnd = mulberry32(23);
		const plank = [col('#D2AE84'), col('#C9A57B'), col('#DAB990')];
		// three boards on top
		[-0.2, 0, 0.2].forEach((z, i) => {
			const w = 0.194 - rnd() * 0.006;
			pushTimber(side, end, [2.0 - rnd() * 0.04, 0.028, w], mat4([(rnd() - 0.5) * 0.03, 0.746, z], [0, (rnd() - 0.5) * 0.01, 0]), plank[i].clone().multiplyScalar(0.9), plank[i], [rnd() * 3, rnd() * 3]);
		});
		// sawhorse trestles: top beam, splayed legs, braces
		const legT = col('#BC9670');
		const legB = col('#9E7C5C');
		for (const x of [-0.75, 0.75]) {
			pushTimber(side, end, [0.06, 0.08, 0.66], mat4([x, 0.692, 0]), legT, legT, [rnd() * 3, rnd() * 3]);
			for (const zs of [-1, 1])
				for (const xs of [-1, 1]) {
					const top: V3 = [x + xs * 0.02, 0.69, zs * 0.27];
					const bot: V3 = [x + xs * 0.14, 0.0, zs * 0.34];
					const {m, len} = between(bot, top);
					pushTimber(side, end, [0.05, len, 0.035], m, legB, legT, [rnd() * 3, rnd() * 3]);
				}
			for (const xs of [-1, 1]) {
				const y = 0.26;
				const f = 1 - y / 0.69;
				const xx = x + xs * (0.02 + 0.12 * f);
				const zz = 0.27 + 0.07 * f;
				pushTimber(side, end, [0.022, 0.07, 2 * zz + 0.02], mat4([xx + xs * 0.03, y, 0], [0, 0, xs * Math.atan(0.12 / 0.69)]), legT, legT, [rnd() * 3, rnd() * 3]);
			}
		}
		// dried mortar spatter on the top, a carpenter's pencil and a few nails
		const spat: THREE.BufferGeometry[] = [];
		for (let i = 0; i < 26; i++) {
			const r = 0.004 + Math.pow(rnd(), 2) * 0.025;
			const g = new THREE.CircleGeometry(r, 12);
			g.scale(1, 0.6 + rnd() * 0.5, 1);
			g.rotateZ(rnd() * 3);
			g.rotateX(-Math.PI / 2);
			g.translate(-0.9 + rnd() * 1.8, 0.7605 + rnd() * 0.0004, -0.27 + rnd() * 0.54);
			spat.push(g);
		}
		const pencil = new THREE.CylinderGeometry(0.0045, 0.0045, 0.17, 6);
		pencil.rotateZ(Math.PI / 2);
		pencil.rotateY(0.4);
		pencil.translate(0.35, 0.765, 0.12);
		const lead = new THREE.ConeGeometry(0.0045, 0.018, 6);
		lead.rotateZ(-Math.PI / 2);
		lead.translate(0.085 + 0.009, 0, 0);
		lead.rotateY(0.4);
		lead.translate(0.35, 0.765, 0.12);
		const nails: THREE.BufferGeometry[] = [];
		for (let i = 0; i < 5; i++) {
			const sh = new THREE.CylinderGeometry(0.0016, 0.0016, 0.05, 6);
			sh.rotateZ(Math.PI / 2);
			const hd = new THREE.CylinderGeometry(0.0042, 0.0042, 0.0012, 10);
			hd.rotateZ(Math.PI / 2);
			hd.translate(0.025, 0, 0);
			const n = merge([sh, hd]);
			n.rotateY(rnd() * 6);
			n.translate(-0.45 + rnd() * 0.12, 0.7625, -0.05 + rnd() * 0.12);
			nails.push(n);
		}
		return {side: bufGeo(side), end: bufGeo(end), spat: merge(spat), pencil, lead, nails: merge(nails)};
	}, []);
	return (
		<group>
			<mesh geometry={geo.side} material={mats.side} castShadow receiveShadow />
			<mesh geometry={geo.end} material={mats.end} castShadow receiveShadow />
			<mesh geometry={geo.spat} material={mats.mortar} receiveShadow />
			<mesh geometry={geo.pencil} material={mats.pencil} castShadow />
			<mesh geometry={geo.lead} material={mats.lead} castShadow />
			<mesh geometry={geo.nails} material={mats.steel} castShadow />
			{[-0.75, 0.75].flatMap((x) =>
				[-1, 1].flatMap((zs) => [-1, 1].map((xs) => <Contact key={`${x}${zs}${xs}`} at={[x + xs * 0.14, zs * 0.34]} size={[0.12, 0.1]} opacity={0.8} />)),
			)}
			<Contact at={[0, 0]} size={[2.2, 0.9]} opacity={0.35} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// ikatan-baja
// ---------------------------------------------------------------------------

const C_H = 0.075;
const C_B = 0.035;
const C_LIP = 0.01;
const C_T = 0.0012;
const C_LEN = 4.0;
const SKID = 0.06;
const COLS = 8;
const BUNDLE = 24;

/** Lipped C75 section, web on x = 0, flanges towards +x. */
const c75Shape = () => {
	const s = new THREE.Shape();
	const h = C_H / 2;
	const t = C_T;
	const pts: [number, number][] = [
		[C_B, -h + C_LIP],
		[C_B, -h],
		[0, -h],
		[0, h],
		[C_B, h],
		[C_B, h - C_LIP],
		[C_B - t, h - C_LIP],
		[C_B - t, h - t],
		[t, h - t],
		[t, -h + t],
		[C_B - t, -h + t],
		[C_B - t, -h + C_LIP],
	];
	pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
	s.closePath();
	return s;
};

const IkatanBaja: React.FC<{jumlah: number}> = ({jumlah}) => {
	const envs = useEnvs();
	const mats = useMemo(() => {
		const std = stdMaker(envs);
		return {
			galv: std({color: '#D2D6DA', tex: rescale(zincFam(), 0.15, true), bump: 0.04, rough: 0.3, roughMap: true, metal: 0.9, env: 1.15, side: THREE.DoubleSide}),
			strap: std({color: '#2C5AA0', tex: TX.enamel(), bump: 0.2, rough: 0.42, metal: 0.45}),
			seal: std({color: '#9DA2A7', tex: TX.enamel(), bump: 0.2, rough: 0.32, metal: 0.9}),
			side: std({color: '#FFFFFF', tex: oldWoodFam(), bump: 1.2, rough: 0.92, vc: true}),
			end: std({color: '#FFFFFF', tex: endGrainFam(), bump: 1.5, rough: 0.95, vc: true}),
			ink: realizeBasic(new THREE.MeshBasicMaterial({map: c75Ink(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3})),
		};
	}, [envs]);
	const built = useMemo(() => {
		const sec = new THREE.ExtrudeGeometry(c75Shape(), {depth: C_LEN, bevelEnabled: false, curveSegments: 1});
		sec.translate(0, 0, -C_LEN / 2);
		const per = sec.getAttribute('position').count;
		const ink = new THREE.PlaneGeometry(0.36, 0.017);
		ink.rotateY(-Math.PI / 2);
		const inkPer = ink.index ? ink.toNonIndexed().getAttribute('position').count : ink.getAttribute('position').count;
		const pieces: THREE.BufferGeometry[] = [];
		const inks: THREE.BufferGeometry[] = [];
		const rnd = mulberry32(61);
		for (let i = 0; i < BUNDLE; i++) {
			const c = i % COLS;
			const r = Math.floor(i / COLS);
			// pairs face each other, lips touching, so each pair packs as a closed box
			const flip = c % 2 === 1;
			const x = -0.1475 + Math.floor(c / 2) * 0.075 + (flip ? 2 * C_B : 0);
			const g = sec.clone();
			const m = mat4([x, SKID + r * 0.08 + C_H / 2 + 0.001, (rnd() - 0.5) * 0.03], [0, flip ? Math.PI : 0, 0]);
			g.applyMatrix4(m);
			pieces.push(g);
			const k = ink.clone().toNonIndexed();
			k.applyMatrix4(mat4([-0.0004, 0.012, -1.3 + rnd() * 0.5]).premultiply(m));
			inks.push(k);
		}
		const all = mergeGeometries(pieces.map(plain), false)!;
		const allInk = mergeGeometries(inks.map(plain), false)!;
		// timber skids under the bundle
		const side = newBuf();
		const end = newBuf();
		for (const z of [-1.55, 1.55]) pushTimber(side, end, [0.5, SKID, 0.07], mat4([0, SKID / 2, z], [0, (rnd() - 0.5) * 0.06, 0]), col('#8A6A50'), col('#7C5F48'), [rnd() * 3, rnd() * 3]);
		return {all, per, allInk, inkPer, skidSide: bufGeo(side), skidEnd: bufGeo(end)};
	}, []);
	const shown = Math.round(clamp01(jumlah) * BUNDLE);
	built.all.setDrawRange(0, shown * built.per);
	built.allInk.setDrawRange(0, shown * built.inkPer);
	const rowsUsed = Math.ceil(shown / COLS);
	const straps = useMemo(() => {
		if (rowsUsed === 0) return null;
		const top = SKID + rowsUsed * 0.08 + 0.002;
		const bot = SKID - 0.001;
		const x0 = -0.149;
		const x1 = 0.149;
		const T = 0.0012;
		const W = 0.019;
		const bands: THREE.BufferGeometry[] = [];
		const seals: THREE.BufferGeometry[] = [];
		for (const z of [-1.3, 0, 1.3]) {
			bands.push(new THREE.BoxGeometry(x1 - x0 + 2 * T, T, W).translate(0, top + T / 2, z));
			bands.push(new THREE.BoxGeometry(x1 - x0 + 2 * T, T, W).translate(0, bot - T / 2, z));
			bands.push(new THREE.BoxGeometry(T, top - bot, W).translate(x0 - T / 2, (top + bot) / 2, z));
			bands.push(new THREE.BoxGeometry(T, top - bot, W).translate(x1 + T / 2, (top + bot) / 2, z));
			seals.push(new THREE.BoxGeometry(0.032, 0.004, W + 0.004).translate(0.06, top + T + 0.002, z));
		}
		return {bands: merge(bands), seals: merge(seals)};
	}, [rowsUsed]);
	return (
		<group>
			<mesh geometry={built.skidSide} material={mats.side} castShadow receiveShadow />
			<mesh geometry={built.skidEnd} material={mats.end} castShadow receiveShadow />
			{shown > 0 ? <mesh geometry={built.all} material={mats.galv} castShadow receiveShadow /> : null}
			{shown > 0 ? <mesh geometry={built.allInk} material={mats.ink} renderOrder={2} /> : null}
			{straps ? <mesh geometry={straps.bands} material={mats.strap} castShadow /> : null}
			{straps ? <mesh geometry={straps.seals} material={mats.seal} castShadow /> : null}
			{[-1.55, 1.55].map((z) => (
				<Contact key={z} at={[0, z]} size={[0.62, 0.16]} opacity={0.85} />
			))}
			<Contact at={[0, 0]} size={[0.5, 4.2]} opacity={shown > 0 ? 0.4 : 0.15} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// kayu-bekas
// ---------------------------------------------------------------------------

const OLD_TINTS = ['#9A8470', '#A48E7C', '#8E6E55', '#94705A', '#ABA295', '#86725F', '#A39789'];

type Laid = {x: number; z: number; rot: number; w: number; l: number; h: number; y: number; slope: number};

/** Height of the top of the pile at (x, z) from the pieces already laid (0 = ground). */
const supportAt = (laid: Laid[], x: number, z: number) => {
	let top = 0;
	for (const p of laid) {
		const dx = x - p.x;
		const dz = z - p.z;
		const u = dx * Math.sin(p.rot) + dz * Math.cos(p.rot);
		const v = dx * Math.cos(p.rot) - dz * Math.sin(p.rot);
		if (Math.abs(u) <= p.l / 2 && Math.abs(v) <= p.w / 2) top = Math.max(top, p.y + p.slope * u + p.h / 2);
	}
	return top;
};

/** A rigid bar on a height profile rests on its upper convex hull: the hull segment under its middle. */
const restLine = (us: number[], hs: number[]) => {
	const hull: number[] = [];
	for (let i = 0; i < us.length; i++) {
		while (hull.length >= 2) {
			const a = hull[hull.length - 2];
			const b = hull[hull.length - 1];
			const cross = (us[b] - us[a]) * (hs[i] - hs[a]) - (hs[b] - hs[a]) * (us[i] - us[a]);
			if (cross >= 0) hull.pop();
			else break;
		}
		hull.push(i);
	}
	for (let k = 0; k < hull.length - 1; k++) {
		const a = hull[k];
		const b = hull[k + 1];
		if (us[a] <= 0 && us[b] >= 0) {
			const slope = (hs[b] - hs[a]) / (us[b] - us[a]);
			return {y0: hs[a] + slope * (0 - us[a]), slope};
		}
	}
	return {y0: Math.max(...hs), slope: 0};
};

const KayuBekas: React.FC = () => {
	const envs = useEnvs();
	const mats = useMemo(() => {
		const std = stdMaker(envs);
		return {
			side: std({color: '#FFFFFF', tex: oldWoodFam(), bump: 1.5, rough: 0.93, vc: true}),
			end: std({color: '#FFFFFF', tex: endGrainFam(), bump: 1.7, rough: 0.96, vc: true}),
			rust: std({color: '#8C7B70', tex: TX.rust(), bump: 1, rough: 0.9}),
		};
	}, [envs]);
	const geo = useMemo(() => {
		const rnd = mulberry32(71);
		const side = newBuf();
		const end = newBuf();
		const nails: THREE.BufferGeometry[] = [];
		const contacts: {x: number; z: number; w: number; l: number; rot: number}[] = [];
		const kinds: [number, number][] = [
			[0.03, 0.02],
			[0.06, 0.04],
			[0.05, 0.05],
			[0.08, 0.05],
			[0.12, 0.06],
			[0.06, 0.04],
		];
		const laid: Laid[] = [];
		const layers = [6, 5, 3];
		layers.forEach((count, L) => {
			for (let i = 0; i < count; i++) {
				const [w, h] = kinds[Math.floor(rnd() * kinds.length)];
				const l = 0.8 + rnd() * 1.4;
				const spread = L === 0 ? 0.84 : L === 1 ? 0.6 : 0.4;
				const x = -spread / 2 + ((i + 0.5) / count) * spread + (rnd() - 0.5) * 0.06;
				const z = (rnd() - 0.5) * (L === 0 ? 0.3 : 0.5);
				const rot = L === 1 ? (i % 2 ? 1 : -1) * (0.3 + rnd() * 0.35) : (rnd() - 0.5) * 0.3;
				// rest on what is below: sample the support along the piece and lay it on the hull
				const us: number[] = [];
				const hs: number[] = [];
				for (let k = 0; k <= 16; k++) {
					const u = -l / 2 + (l * k) / 16;
					us.push(u);
					hs.push(supportAt(laid, x + u * Math.sin(rot), z + u * Math.cos(rot)));
				}
				const {y0, slope} = restLine(us, hs);
				const pitch = -Math.atan(slope);
				const y = y0 + h / 2 / Math.cos(pitch);
				laid.push({x, z, rot, w, l, h, y, slope});
				if (hs[0] < 0.002 || L === 0) contacts.push({x: x - (l / 2 - 0.15) * Math.sin(rot) * (L === 0 ? 0 : 1), z: z - (l / 2 - 0.15) * Math.cos(rot) * (L === 0 ? 0 : 1), w, l: L === 0 ? l : 0.3, rot});
				if (L > 0 && hs[16] < 0.002) contacts.push({x: x + (l / 2 - 0.15) * Math.sin(rot), z: z + (l / 2 - 0.15) * Math.cos(rot), w, l: 0.3, rot});
				const roll = (rnd() - 0.5) * 0.03;
				const m = new THREE.Matrix4().compose(
					new THREE.Vector3(x, y, z),
					new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, rot, roll, 'YXZ')),
					new THREE.Vector3(1, 1, 1),
				);
				const t = col(OLD_TINTS[Math.floor(rnd() * OLD_TINTS.length)]);
				pushTimber(side, end, [w, h, l], m, t.clone().multiplyScalar(0.8 + rnd() * 0.12), t, [rnd() * 5, rnd() * 5]);
				// old nails, some bent over
				if (rnd() < 0.5) {
					const k = 1 + Math.floor(rnd() * 2);
					for (let j = 0; j < k; j++) {
						const len = 0.03 + rnd() * 0.03;
						const zz = (rnd() - 0.5) * (l - 0.1);
						const xx = (rnd() - 0.5) * (w - 0.012);
						const bent = rnd() < 0.45;
						const parts: THREE.BufferGeometry[] = [];
						const up = bent ? len * 0.45 : len;
						parts.push(new THREE.CylinderGeometry(0.0017, 0.0019, up, 6).translate(0, up / 2, 0));
						if (bent) {
							const s2 = new THREE.CylinderGeometry(0.0017, 0.0017, len * 0.55, 6);
							s2.translate(0, len * 0.275, 0);
							s2.rotateX(1.25 + rnd() * 0.4);
							s2.translate(0, up, 0);
							parts.push(s2);
						} else {
							parts.push(new THREE.CylinderGeometry(0.0045, 0.0045, 0.0014, 10).translate(0, up, 0));
						}
						const n = merge(parts);
						n.applyMatrix4(mat4([xx, h / 2, zz], [(rnd() - 0.5) * 0.3, rnd() * 3, (rnd() - 0.5) * 0.3]).premultiply(m));
						nails.push(n);
					}
				}
			}
		});
		return {side: bufGeo(side), end: bufGeo(end), nails: merge(nails), contacts};
	}, []);
	return (
		<group>
			<mesh geometry={geo.side} material={mats.side} castShadow receiveShadow />
			<mesh geometry={geo.end} material={mats.end} castShadow receiveShadow />
			<mesh geometry={geo.nails} material={mats.rust} castShadow />
			{geo.contacts.map((g, i) => (
				<Contact key={i} at={[g.x, g.z]} size={[g.w + 0.07, g.l + 0.06]} rot={g.rot} opacity={0.75} />
			))}
			<Contact at={[0, 0]} size={[1.5, 1.3]} opacity={0.4} />
		</group>
	);
};

// ---------------------------------------------------------------------------

export type PropertiRenovasiProps = {item?: Properti; jumlah?: number; putar?: number; tinggi?: number};

export const PropertiRenovasi: React.FC<PropertiRenovasiProps> = ({item = 'tangga', jumlah = 1, putar = 0, tinggi = 3.6}) => {
	switch (item) {
		case 'tangga':
			return <Tangga h={tinggi} />;
		case 'tumpukan-genteng':
			return <TumpukanGenteng jumlah={jumlah} />;
		case 'bor':
			return <Bor putar={putar} />;
		case 'kayu-kopong':
			return <KayuKopong />;
		case 'meja-kerja':
			return <MejaKerja />;
		case 'ikatan-baja':
			return <IkatanBaja jumlah={jumlah} />;
		case 'kayu-bekas':
			return <KayuBekas />;
		default:
			return null;
	}
};
