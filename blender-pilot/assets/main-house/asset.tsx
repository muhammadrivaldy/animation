/**
 * main-house — the hero house of the caritukang videos, modelled in Blender (scripts: blender-pilot/source/rumah*.py).
 *
 * By default the house is whole: a front wall with two windows stands at z = 0 … 0.15 and the roof runs on over it.
 * `potong` takes that front away, from right to left: at 1 the house is the cutaway of v4, sectioned at z = 0.
 * Same footprint, coordinates (world space, ridge along z), other props, animations and exports as v4.
 * What is modelled: every brick and mortar joint of the cut walls between two skins of plaster, slab with screed and
 * laid 40 × 40 tiles, split-stone plinth, wooden kuda-kuda with bolted plates, gording, usuk, reng, 682 genteng
 * plentong with bubungan in mortar, listplang, lambersering, talang; kusen with casements, louvres and teralis; a
 * panel door; AC unit, meters; furnished living room; optional yard.
 * Painted surfaces, toon light and ink come from @bank/core/lib/solid. The caller applies the tilt/settlement matrix.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {geoOf, useGlb, useSkin} from '@bank/core/lib/glb';
import type {V3} from '@bank/core/lib/geometry';
import {readSolid, solidMats, type SolidLook, type SolidMats} from '@bank/core/lib/solid';
import {mulberry32} from '@bank/core/lib/textures';
import {HOUSE, ROOF} from '@bank/core/layout';
import type {WM} from '@bank/core/mats';

const DINDING = new URL('./files/dinding.glb', import.meta.url).href;
const ATAP = new URL('./files/atap.glb', import.meta.url).href;
const LUAR = new URL('./files/luar.glb', import.meta.url).href;
const ISI = new URL('./files/isi.glb', import.meta.url).href;
const HALAMAN = new URL('./files/halaman.glb', import.meta.url).href;
const SKINS = {
	cat: new URL('./files/cat.jpg', import.meta.url).href,
	catR: new URL('./files/cat-relief.jpg', import.meta.url).href,
	noda: new URL('./files/noda.jpg', import.meta.url).href,
	beton: new URL('./files/beton.jpg', import.meta.url).href,
	betonR: new URL('./files/beton-relief.jpg', import.meta.url).href,
	cor: new URL('./files/cor.jpg', import.meta.url).href,
	corR: new URL('./files/cor-relief.jpg', import.meta.url).href,
	bata: new URL('./files/bata.jpg', import.meta.url).href,
	bataR: new URL('./files/bata-relief.jpg', import.meta.url).href,
	keramik: new URL('./files/keramik.jpg', import.meta.url).href,
	kayu: new URL('./files/kayu.jpg', import.meta.url).href,
	kayuR: new URL('./files/kayu-relief.jpg', import.meta.url).href,
	genteng: new URL('./files/genteng.jpg', import.meta.url).href,
	gentengR: new URL('./files/genteng-relief.jpg', import.meta.url).href,
	batu: new URL('./files/batu.jpg', import.meta.url).href,
	batuR: new URL('./files/batu-relief.jpg', import.meta.url).href,
	kain: new URL('./files/kain.jpg', import.meta.url).href,
	kainR: new URL('./files/kain-relief.jpg', import.meta.url).href,
	karpet: new URL('./files/karpet.jpg', import.meta.url).href,
	lukisan: new URL('./files/lukisan.jpg', import.meta.url).href,
	daun: new URL('./files/daun.jpg', import.meta.url).href,
	tanah: new URL('./files/tanah.jpg', import.meta.url).href,
	tanahR: new URL('./files/tanah-relief.jpg', import.meta.url).href,
};
type Skins = Record<keyof typeof SKINS, THREE.Texture>;

// ---------------------------------------------------------------------------
// Dimensions (identical to v4)
// ---------------------------------------------------------------------------

const {x0, x1, z0, wallT: T, wallTop: WT, slab: SLAB} = HOUSE;
const FL = SLAB + HOUSE.keramik; // finished floor
const TAN = Math.tan(ROOF.pitch);
const TIE = WT + 0.12; // top of the truss tie beam
/** Top of the kuda-kuda top chord (and the roof line extended past the walls). */
const yc = (x: number) => TIE + (x1 - Math.abs(x)) * TAN;
const G_H = 0.12; // gording height
const U_H = 0.07; // usuk
const R_H = 0.03; // reng
const TILE = 0.06;
const EAVE = x1 + ROOF.over;
const ZB = z0 - 0.45; // roof back overhang
export const ROOF_TOP = (x: number) => yc(x) + G_H + U_H + R_H + TILE;
const BOV = 0.24; // bovenlicht (louvred vent) above each window
const PLINTH = 0.55; // batu alam band height

export const DOOR = {z0: -2.4, z1: -1.4, y1: FL + 2.1};
export const WIN_R = {z0: -4.9, z1: -3.5, y0: 1.0, y1: 2.2};
export const WIN_B = {x0: 0.45, x1: 1.75, y0: 1.0, y1: 2.2};
/** Top of the wall / ring balok and the eave line, for parts that sit on this house (e.g. a new rangka). */
export const HOUSE_ROOF = {wallTop: WT, tie: TIE, eave: EAVE, back: ZB, gordingH: G_H, usukH: U_H, rengH: R_H, tile: TILE};

/** The front that closes the house: outer face of the wall, and how far the roof reaches over it. */
export const HOUSE_FRONT = {wall: T, roof: 0.6387};
/** Windows in the front wall (x range, same height as WIN_B). */
export const WIN_F = [
	{x0: -1.85, x1: -0.55, y0: 1.0, y1: 2.2},
	{x0: 0.55, x1: 1.85, y0: 1.0, y1: 2.2},
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
/** Presence 0..1 of a member for a layer amount a (1 = all there). k = keep-order: k 0 leaves last. */
const pres = (a: number, k: number, n: number) => clamp01(a * n - k);

// ---------------------------------------------------------------------------
// Looks: painted surface + what weather and use did to it
// ---------------------------------------------------------------------------

type Num = {value: number};
const rgb = (...hex: string[]) => ({value: hex.map((h) => new THREE.Color(h))});
const metre = (x: number) => x.toFixed(4);

/** Woods by number (`variant` × 16): raw timber, oak, painted white, dark, kusen, door, soffit, teak. + 0.5 = sawn end. */
const WOODS = ['#FFF4E4', '#F7E3C6', '#F3EFE6', '#7A5440', '#9A6E50', '#A26A44', '#F0C89C', '#D9A070'];
/** Small things (`variant` × 32), in the order of THING in rumah.py. */
const THINGS = [
	...['#F1F0EA', '#B4B8B7', '#1D1E20', '#26282B', '#B9BDC0', '#B8924E', '#8FC49A', '#28353A', '#191A1C', '#F4F1EA', '#2F6186', '#B65E3E', '#3B2A1E', '#F3EEE0', '#5C8A3C', '#F0BE38'],
	...['#FBF7EC', '#F1E3C4', '#8E2F2B', '#24507A', '#C98F2E', '#2F6A4C', '#D9CDB4', '#5A2F56', '#C2572E', '#2D2F36', '#5B3724', '#B23A36', '#EEE9DA', '#A9ADB0'],
	...['#FFFFFF', '#FFFFFF'],
];
const CLOTHS = ['#5B8C8D', '#C5704A', '#E0AE40', '#EFE6D5', '#E9DDC4', '#E8DABC', '#FFFFFF', '#FFFFFF'];

const NODA = /* glsl */ `
uniform sampler2D uNoda;
vec3 stain(vec2 m) { return texture2D(uNoda, m).rgb; }`;
/** Layer of the roof that comes and goes member by member: `_part` 0 leaves last. */
const LAYER = 'uniform float uAmount;\nuniform float uGlow;';
const seated = (dy: number) => `float seat = clamp(uAmount - aPart, 0.0, 1.0);\np.y += (1.0 - seat * seat * (3.0 - 2.0 * seat)) * ${metre(dy)};`;
/** x of the edge between whole (left of it) and cut open (right of it). */
const EDGE = 'uniform float uEdge;';
/** Parts that run on into the front stop at the section plane once the edge has passed them. */
const stopAt = (z: number) => `if (p.x > uEdge) p.z = min(p.z, ${metre(z)});`;
const GLOW = 'tone = mix(tone, vec3(1.0, 0.6, 0.035) * (0.45 + 0.85 * sqrt(dot(tone, vec3(0.333)))), uGlow * 0.85);';

const WOOD_TONE = /* glsl */ `
	int kind = int(mod(vState.y, 0.5) * 16.0 + 0.5);
	float sawn = step(0.499, vState.y);
	tone = kind == 2 && sawn < 0.5
		? uWood[2] * (0.86 + 0.16 * bump.z) * mix(1.0, 0.8, smoothstep(0.55, 0.9, stain(vPos.zy * vec2(0.4, 0.9)).g))
		: tone * uWood[kind];
	// end grain: rings about a heart that differs per piece, and drying cracks
	vec2 heart = fract(vMetres * 0.0 + vec2(floor(vPos.z * 2.0) * 0.37, floor(vPos.x * 2.0) * 0.61)) * 0.05;
	float ring = length(mod(vMetres, 0.2) - 0.1 - heart);
	tone *= mix(1.0, 0.56 + 0.2 * sin(ring * 900.0), sawn);
	wet = kind == 3 || kind == 4 || kind == 5 || kind == 7 ? 0.28 * (1.0 - sawn) : 0.0;`;

const makeLooks = (s: Skins) => {
	const u = {
		crack: {value: 0} as Num,
		rot: {value: 0} as Num,
		terpal: {value: 0} as Num,
		kuda: {value: 1} as Num,
		gording: {value: 1} as Num,
		usuk: {value: 1} as Num,
		reng: {value: 1} as Num,
		genteng: {value: 1} as Num,
		plafon: {value: 1} as Num,
		glow: {'kuda-kuda': {value: 0}, gording: {value: 0}, usuk: {value: 0}, reng: {value: 0}, genteng: {value: 0}, plafon: {value: 0}} as Record<string, Num>,
		tuas: {value: new THREE.Color()},
		edge: {value: 99} as Num,
	};
	const noda = {value: s.noda};
	const wood = (key: string, amount: Num | null, glow: Num | null, dy: number, stop?: number): SolidLook => ({
		key: `rumah-kayu-${key}`,
		skin: s.kayu,
		relief: s.kayuR,
		tile: [1.2, 0.3],
		rough: 1,
		shine: 0.05,
		tight: 0.35,
		shade: [0.27, 0.22, 0.2],
		dirt: [0.13, 0.09, 0.06],
		drift: 0.2,
		uniforms: {uWood: rgb(...WOODS), uNoda: noda, uRot: u.rot, uEdge: u.edge, ...(amount && glow ? {uAmount: amount, uGlow: glow} : {})},
		head: `uniform vec3 uWood[8];\nuniform float uRot;\n${EDGE}\n${NODA}\n${amount ? LAYER : ''}`,
		move: `${amount ? seated(dy) : ''}\n${stop === undefined ? '' : stopAt(stop)}`,
		hide: amount ? 'seat <= 0.002' : undefined,
		tone:
			WOOD_TONE +
			(amount
				? /* glsl */ `
	// termites: the wood goes red-brown and soft, then grooves open along the grain
	float eaten = texture2D(uSkin, vMetres / vec2(0.9, 0.16) + 0.4).g * 0.55 + stain(vMetres.yx * vec2(1.7, 0.9)).r * 0.6;
	tone = mix(tone, vec3(0.2, 0.062, 0.032) * (0.55 + 1.1 * bump.z), uRot * (0.6 + 0.3 * smoothstep(0.35, 0.7, eaten)));
	float groove = eaten + (texture2D(uSkin, vMetres / vec2(0.5, 0.05)).r - 0.53) * 0.9;
	tone = mix(tone, vec3(0.075, 0.031, 0.016) * (0.6 + 0.9 * bump.z), smoothstep(0.78 - 0.35 * uRot, 0.94 - 0.35 * uRot, groove) * uRot * 0.85);
	${GLOW}`
				: ''),
	});
	const things: SolidLook = {
		key: 'rumah-benda',
		skin: s.cat,
		tile: [1.2, 1.2],
		shine: 0.12,
		tight: 0.7,
		mirror: 0.03,
		shade: [0.3, 0.31, 0.34],
		dirt: [0.2, 0.15, 0.1],
		drift: 0,
		uniforms: {uThing: rgb(...THINGS)},
		head: 'uniform vec3 uThing[32];',
		tone: /* glsl */ `
		int kind = int(vState.y * 32.0 + 0.5);
		tone = uThing[kind] * (0.94 + 0.08 * tone.r);
		// polished: steel, brass, silver, glazed china
		wet = kind == 4 || kind == 31 ? 1.9 : kind == 5 ? 1.3 : kind == 9 || kind == 10 || kind == 7 ? 0.7 : kind == 12 || kind == 13 || kind == 14 || kind >= 18 && kind <= 25 ? -0.3 : 0.0;`,
	};
	const plain = (key: string, more: Partial<SolidLook>): SolidLook => ({key: `rumah-${key}`, skin: s.cat, tile: [1.2, 1.2], shade: [0.34, 0.35, 0.38], drift: 0, ...more});
	const clay = (key: string, extra: Partial<SolidLook>): SolidLook => ({
		key: `rumah-${key}`,
		skin: s.genteng,
		relief: s.gentengR,
		tile: [0.5, 0.5],
		rough: 1,
		shine: 0.05,
		tight: 0.2,
		shade: [0.26, 0.2, 0.19],
		dirt: [0.1, 0.05, 0.035],
		drift: 0,
		...extra,
		uniforms: {uFire: rgb('#BC5C35', '#C6683A', '#AE5334', '#CB7345', '#BA5E3A', '#C2663D', '#A44C32', '#CE7A4D'), uNoda: noda, uGlow: u.glow.genteng, uEdge: u.edge, ...extra.uniforms},
		head: `uniform vec3 uFire[8];\n${EDGE}\n${NODA}\n${extra.head ?? 'uniform float uGlow;'}`,
		tone: /* glsl */ `
		// every tile has the colour its place in the kiln gave it
		float own = vState.y * 7.999;
		vec3 fired = uFire[int(own)] * (0.94 + 0.12 * fract(own * 5.3));
		tone = fired * tone / vec3(0.63, 0.4, 0.3) ;
		// lichen and black algae follow the rain down the slope
		vec2 fall = vec2(vPos.z * 0.31, abs(vPos.x) * 0.24);
		vec3 rain = stain(fall);
		vec3 speck = stain(vPos.zx * vec2(1.9, 1.7) + own);
		float low = smoothstep(0.4, 3.0, abs(vPos.x));
		tone = mix(tone, vec3(0.05, 0.043, 0.036), smoothstep(0.45, 1.0, rain.g) * (0.16 + 0.26 * low) * (0.5 + 0.8 * speck.r));
		float moss = smoothstep(0.62, 0.95, speck.g * 0.6 + rain.g * 0.35 + 0.35 * fract(own * 9.7) + 0.1 * low) * vState.z * 2.0;
		tone = mix(tone, vec3(0.19, 0.2, 0.1), clamp(moss, 0.0, 0.6));
		// round crusts of pale lichen, a few on some tiles
		vec2 cell = vMetres * 34.0, id = floor(cell);
		vec3 dice = fract(sin(vec3(dot(id, vec2(127.1, 311.7)) + own, dot(id, vec2(269.5, 183.3)) - own, dot(id, vec2(419.2, 371.9)) + own * 2.0)) * 43758.5453);
		float crust = length(fract(cell) - 0.3 - 0.4 * dice.xy) + (speck.b - 0.5) * 0.25 + (bump.z - 0.5) * 0.5;
		tone = mix(tone, vec3(0.42, 0.41, 0.33), step(0.8, fract(own * 3.1)) * step(0.9, dice.z) * (1.0 - smoothstep(0.1 + 0.16 * dice.x, 0.17 + 0.18 * dice.x, crust)) * 0.42);
		${GLOW}`,
	});
	const looks = {
		cat: {
			key: 'rumah-cat',
			skin: s.cat,
			relief: s.catR,
			tile: [1.2, 1.2],
			rough: 1.15,
			shine: 0.02,
			shade: [0.36, 0.34, 0.33],
			dirt: [0.2, 0.16, 0.11],
			drift: 0.35,
			uniforms: {uPaint: rgb('#F8EACB', '#F8EEDB', '#A3BDA8', '#F6F3EB'), uNoda: noda, uEdge: u.edge},
			head: `uniform vec3 uPaint[4];\n${EDGE}\n${NODA}`,
			move: stopAt(0),
			tone: /* glsl */ `
			int kind = int(vState.y * 4.0 + 0.5);
			tone *= uPaint[kind] * (kind < 2 ? 1.34 : 1.16);
			float run = abs(vPos.x) > 2.49 ? vPos.z : vPos.x;
			vec3 a = stain(vec2(run, vPos.y) * vec2(0.45, 0.4));
			vec3 b = stain(vec2(run, vPos.y) * vec2(1.7, 0.55) + 0.37);
			if (kind == 0) {
				// rain splashing up from the ground, with a green tinge where it stays damp
				float up = vPos.y - ${metre(PLINTH)};
				float splash = (1.0 - smoothstep(0.0, 0.3 + 0.55 * a.r, up)) * (0.4 + 0.6 * b.g);
				tone = mix(tone, vec3(0.27, 0.2, 0.125), splash * 0.5);
				tone = mix(tone, vec3(0.2, 0.22, 0.13), (1.0 - smoothstep(0.0, 0.22 * a.g + 0.05, up)) * 0.3);
				// water running off the ends of the sills
				float right = step(2.4, vPos.x), back = step(vPos.z, ${metre(z0 + 0.05)}), front = step(${metre(T - 0.01)}, vPos.z) * step(abs(vPos.x), 2.49);
				if (front > 0.5) run = abs(run);
				vec2 span = right > 0.5 ? vec2(${metre(WIN_R.z0)}, ${metre(WIN_R.z1)}) : front > 0.5 ? vec2(0.55, 1.85) : vec2(${metre(WIN_B.x0)}, ${metre(WIN_B.x1)});
				float ends = exp(-pow((run - span.x + 0.03) * 13.0, 2.0)) + exp(-pow((run - span.y - 0.03) * 13.0, 2.0)) + 0.3 * step(span.x, run) * step(run, span.y);
				float below = step(vPos.y, ${metre(WIN_R.y0 - 0.02)}) * smoothstep(0.42, 0.95, vPos.y);
				tone = mix(tone, vec3(0.2, 0.17, 0.12), clamp(max(max(right, back), front) * ends * below * (0.2 + 0.9 * b.r) * 0.62, 0.0, 0.7));
				// cobweb grey under the eaves, faint runs all over
				tone *= 1.0 - 0.14 * smoothstep(2.4, 3.0, vPos.y) * (0.5 + a.r) - 0.09 * smoothstep(0.35, 0.9, a.g);
			} else if (kind == 1 || kind == 2) {
				tone *= 1.0 - 0.05 * a.g;
				tone = mix(tone, vec3(0.36, 0.31, 0.25), (1.0 - smoothstep(0.24, 0.55, vPos.y)) * b.g * 0.22);
			} else {
				tone = mix(tone, vec3(0.2, 0.18, 0.14), b.g * vState.z * 0.9);
			}`,
		},
		beton: {
			key: 'rumah-beton',
			skin: s.beton,
			relief: s.betonR,
			tile: [1, 1],
			rough: 1,
			shade: [0.3, 0.3, 0.32],
			dirt: [0.14, 0.12, 0.08],
			drift: 0.3,
			uniforms: {uMix: rgb('#FFFFFF', '#EFE6D6', '#FFFFFF', '#CFC2AC'), uEdge: u.edge},
			head: `uniform vec3 uMix[4];\n${EDGE}`,
			move: stopAt(0),
			hide: 'aPart > 1.5 && p.x <= uEdge',
			// concrete, mortar, white skim coat, grout
			tone: 'int kind = int(vState.y * 4.0 + 0.5);\ntone = kind == 2 ? vec3(0.84, 0.82, 0.77) : tone * uMix[kind];',
		},
		adukan: {key: 'rumah-adukan', skin: s.beton, relief: s.betonR, tile: [1, 1], rough: 1, shade: [0.3, 0.3, 0.32], drift: 0.3, uniforms: {uEdge: u.edge}, head: EDGE, move: stopAt(-0.002), tone: 'tone *= vec3(0.88, 0.8, 0.7);'},
		cor: {key: 'rumah-cor', skin: s.cor, relief: s.corR, tile: [0.6, 0.6], rough: 1, shade: [0.3, 0.3, 0.32], drift: 0, tone: 'tone *= 1.12;'},
		bata: {
			key: 'rumah-bata',
			skin: s.bata,
			relief: s.bataR,
			tile: [0.4, 0.4],
			rough: 1.2,
			shade: [0.3, 0.2, 0.18],
			drift: 0,
			tone: 'tone *= mix(vec3(0.66, 0.6, 0.62), vec3(1.2, 1.12, 1.06), vState.y);',
		},
		keramik: {
			key: 'rumah-keramik',
			skin: s.keramik,
			tile: [0.8, 0.8],
			shine: 0.22,
			tight: 0.8,
			mirror: 0.13,
			shade: [0.4, 0.38, 0.36],
			dirt: [0.24, 0.19, 0.13],
			drift: 0,
			// floor and tread, skirting, stone sills
			tone: /* glsl */ `
			tone *= vState.y < 0.22 ? vec3(0.9, 0.88, 0.85) + 0.45 * (vState.y - 0.1) : vState.y < 0.42 ? vec3(0.78, 0.7, 0.6) : vec3(0.82, 0.84, 0.86);`,
		},
		batu: {
			key: 'rumah-batu',
			skin: s.batu,
			relief: s.batuR,
			tile: [0.6, 0.6],
			rough: 1.1,
			shade: [0.28, 0.27, 0.28],
			dirt: [0.075, 0.07, 0.045],
			drift: 0,
			uniforms: {uRock: rgb('#D9D2C7', '#B9B2A8', '#A79A88', '#C9B79C', '#8F8D8C', '#BBAF9F'), uEdge: u.edge},
			head: `uniform vec3 uRock[6];\n${EDGE}`,
			// stones round the corner go with the front; the one the section plane meets is sawn through
			move: stopAt(0),
			hide: `aPart > 0.5 && (p.x > 0.0 ? ${metre(x1)} : ${metre(x0)}) > uEdge`,
			tone: 'float own = vState.y * 5.999;\ntone *= uRock[int(own)] * (1.05 + 0.4 * fract(own * 3.7));',
		},
		tulangan: {
			key: 'rumah-tulangan',
			skin: s.beton,
			relief: s.betonR,
			tile: [0.12, 0.12],
			shine: 0.12,
			shade: [0.25, 0.2, 0.2],
			tone: 'tone = mix(vec3(0.16, 0.15, 0.16), vec3(0.3, 0.13, 0.055), smoothstep(0.42, 0.62, bump.z + 0.12 * vState.y));',
		},
		retak: {
			key: 'rumah-retak',
			skin: s.beton,
			tile: [0.3, 0.3],
			side: THREE.DoubleSide,
			uniforms: {uCrack: u.crack},
			head: 'uniform float uCrack;',
			// opens from its start, and is never thinner than about a pixel and a half
			move: /* glsl */ `
			float far = -(modelViewMatrix * vec4(p, 1.0)).z;
			float open = smoothstep(0.0, 0.35, uCrack - aPart);
			p += aAt * max(aInk * (0.35 + 0.65 * open), far * 0.0009);`,
			tone: /* glsl */ `
			if (vPart > uCrack) discard;
			float off = abs(vMetres.y) + (tone.r - 0.3) * 1.1;
			if (off > 1.02) discard;
			tone = mix(vec3(0.018, 0.013, 0.01), vec3(0.3, 0.235, 0.17), smoothstep(0.62, 0.98, off));`,
		},
		kayu: wood('tetap', null, null, 0),
		papan: wood('papan', null, null, 0, 0),
		kuda: wood('atap', u.kuda, u.glow['kuda-kuda'], 1.2),
		gording: wood('atap4', u.gording, u.glow.gording, 0.7, -0.012),
		usuk: wood('atap2', u.usuk, u.glow.usuk, 0.7),
		reng: wood('atap3', u.reng, u.glow.reng, 0.5, -0.004),
		lath: wood('plafon', u.plafon, {value: 0}, 0),
		plat: {
			...plain('plat', {
				skin: s.beton,
				relief: s.betonR,
				tile: [0.5, 0.5],
				rough: 0.7,
				shine: 0.2,
				mirror: 0.22,
				dirt: [0.16, 0.08, 0.045],
				uniforms: {uAmount: u.kuda, uGlow: {value: 0}},
				head: LAYER,
				move: seated(1.2),
				hide: 'seat <= 0.002',
				tone: 'tone = mix(tone * vec3(0.78, 0.84, 0.9), vec3(0.2, 0.09, 0.045), smoothstep(0.6, 0.85, 1.0 - tone.r + vState.z * 0.4) * 0.8);\ntone *= vState.y > 0.3 ? 0.72 : 1.0;',
			}),
		} as SolidLook,
		paku: {...plain('paku', {uniforms: {uAmount: u.reng, uGlow: {value: 0}, uEdge: u.edge}, head: `${LAYER}\n${EDGE}`, move: seated(0.5), hide: 'seat <= 0.98 || p.z > 0.02 && p.x > uEdge', tone: 'tone = vec3(0.12, 0.1, 0.09);'})} as SolidLook,
		genteng: clay('genteng', {uniforms: {uAmount: u.genteng}, head: LAYER, move: `${seated(0.45)}\n${stopAt(0)}`, hide: 'seat <= 0.002'}),
		bubungan: clay('bubungan', {}),
		talang: plain('talang', {
			shine: 0.22,
			tight: 0.6,
			mirror: 0.05,
			dirt: [0.2, 0.17, 0.12],
			uniforms: {uNoda: noda, uEdge: u.edge},
			head: `${EDGE}\n${NODA}`,
			move: stopAt(0),
			tone: 'tone *= vState.y > 0.3 ? vec3(0.42, 0.44, 0.46) : vec3(0.93, 0.92, 0.88);\ntone = mix(tone, vec3(0.24, 0.21, 0.15), stain(vec2(vPos.z * 1.3 + vPos.x, vPos.y * 0.6)).g * 0.3);',
		}),
		plafon: {
			key: 'rumah-plafon',
			skin: s.cat,
			relief: s.catR,
			tile: [1.2, 1.2],
			rough: 0.5,
			bounce: 1.7,
			shade: [0.5, 0.5, 0.51],
			drift: 0.2,
			uniforms: {uAmount: u.plafon, uGlow: u.glow.plafon, uNoda: noda},
			head: `${LAYER}\n${NODA}`,
			move: DROP(),
			hide: 'seat <= 0.002',
			tone: `tone *= vec3(1.0, 0.99, 0.96);\ntone = mix(tone, vec3(0.62, 0.5, 0.33), smoothstep(0.75, 1.0, stain(vPos.xz * 0.31).g) * 0.12);\n${GLOW}`,
		} as SolidLook,
		lis: plain('lis', {bounce: 1.2, tone: 'tone *= vec3(1.0, 0.985, 0.95);'}),
		rayap: {
			key: 'rumah-rayap',
			skin: s.tanah,
			tile: [0.3, 0.3],
			shade: [0.3, 0.25, 0.22],
			uniforms: {uRot: u.rot, uAmount: u.kuda},
			head: 'uniform float uRot;\nuniform float uAmount;',
			// a tunnel lies inside the wood until the termites get that far
			move: `p.z -= 0.024 * smoothstep(-0.012, 0.012, aPart - uRot);\nfloat seat = clamp(uAmount - 3.0, 0.0, 1.0);\np.y += (1.0 - seat * seat * (3.0 - 2.0 * seat)) * 1.2;`,
			hide: 'seat <= 0.002',
			tone: 'tone = vState.y > 0.5 ? vec3(0.01, 0.005, 0.003) : tone * vec3(1.5, 1.35, 1.2);',
		},
		benda: things,
		tuas: {...things, key: 'rumah-tuas', uniforms: {uOwn: u.tuas}, head: 'uniform vec3 uOwn;', tone: 'tone = uOwn;'},
		kaca: plain('kaca', {shine: 0.5, tight: 0.85, mirror: 0.55, tone: 'tone = vec3(0.24, 0.31, 0.33);'}),
		kain: {
			key: 'rumah-kain',
			skin: s.kain,
			relief: s.kainR,
			tile: [0.16, 0.16],
			rough: 0.8,
			shade: [0.32, 0.3, 0.32],
			dirt: [0.1, 0.07, 0.05],
			drift: 0,
			side: THREE.DoubleSide,
			uniforms: {uCloth: rgb(...CLOTHS), uNoda: noda},
			head: `uniform vec3 uCloth[8];\n${NODA}`,
			// far away the weave melts into a rubbed, slightly uneven colour
			tone: 'tone = uCloth[int(vState.y * 8.0 + 0.5)] * (0.62 + 0.62 * tone.r) * (0.93 + 0.16 * stain(vPos.xy * 0.7 + vPos.z * 0.5).r);',
		},
		karpet: {key: 'rumah-karpet', skin: s.karpet, relief: s.kainR, tile: [2.7, 2.2], reliefTile: [0.16, 0.16], rough: 0.5, drift: 0, shade: [0.35, 0.3, 0.32]},
		lukisan: {key: 'rumah-lukisan', skin: s.lukisan, tile: [0.8, 0.45], drift: 0},
		daun: {
			key: 'rumah-daun',
			skin: s.daun,
			tile: [1, 1],
			side: THREE.DoubleSide,
			shine: 0.2,
			tight: 0.3,
			mirror: 0.04,
			shade: [0.2, 0.28, 0.18],
			drift: 0,
			tone: 'tone *= mix(vec3(0.75, 0.85, 0.72), vec3(1.35, 1.2, 0.95), vState.y);\ntone = gl_FrontFacing ? tone : mix(tone, vec3(0.3, 0.36, 0.2), 0.45);',
		},
		terpal: {
			key: 'rumah-terpal',
			skin: s.kain,
			relief: s.kainR,
			tile: [0.05, 0.05],
			rough: 0.25,
			side: THREE.DoubleSide,
			shine: 0.2,
			tight: 0.3,
			mirror: 0.06,
			shade: [0.2, 0.24, 0.34],
			drift: 0,
			uniforms: {uFall: u.terpal},
			head: 'uniform float uFall;',
			move: `p.y = mix(${metre(FL + 1.89)}, p.y, uFall);`,
			tone: 'tone = vec3(0.035, 0.15, 0.42) * (0.75 + 0.45 * tone.r);\ntone *= 1.0 - 0.18 * step(0.97, fract(vMetres.x / 0.5));',
		},
		tali: {...things, key: 'rumah-tali', uniforms: {uFall: u.terpal, uThing: rgb(...THINGS)}, head: 'uniform vec3 uThing[32];\nuniform float uFall;', move: `p.y = mix(${metre(FL + 1.89)}, p.y, uFall);`},
		tanah: {
			key: 'rumah-tanah',
			skin: s.tanah,
			relief: s.tanahR,
			tile: [1, 1],
			rough: 1,
			shade: [0.3, 0.26, 0.22],
			drift: 0.3,
			uniforms: {uEdge: u.edge},
			head: EDGE,
			// the plot's front face slides back as it is, with its relief
			move: 'if (p.x > uEdge) p.z = p.z > 2.3 ? p.z - 2.4 : min(p.z, -0.02);',
			tone: 'tone *= mix(vec3(1.15, 0.95, 0.75), vec3(0.62, 0.58, 0.52), smoothstep(-0.3, -0.12, vPos.y + 0.06 * bump.z));',
		},
		lahan: {
			key: 'rumah-lahan',
			skin: s.tanah,
			relief: s.tanahR,
			tile: [1, 1],
			uniforms: {uNoda: noda, uEdge: u.edge},
			head: `${EDGE}\n${NODA}`,
			move: stopAt(0),
			tone: `float bed = step(${metre(x0 - 0.6)}, vPos.x) * step(vPos.x, ${metre(x1 + 0.6)}) * step(${metre(z0 - 0.55)}, vPos.z) * step(vPos.z, ${metre(T + 0.55)});
vec3 turf = mix(tone * vec3(0.7, 0.75, 0.5), vec3(0.1, 0.17, 0.035) * (0.7 + 0.8 * tone.g * 4.0), 0.7) * (0.85 + 0.35 * stain(vPos.xz * 0.23).r);
tone = mix(turf, vec3(0.17, 0.16, 0.15) * (0.5 + 3.0 * tone.g), bed);`,
		},
		paving: {key: 'rumah-paving', skin: s.beton, relief: s.betonR, tile: [1, 1], rough: 1.1, dirt: [0.1, 0.1, 0.05], shade: [0.3, 0.3, 0.32], tone: 'tone *= vec3(1.08, 1.03, 0.95);'},
		// in the whole house the kolom stands in the front corner; cut open, just behind the section plane
		struktur: {
			key: 'rumah-struktur',
			skin: s.beton,
			relief: s.betonR,
			tile: [1, 1],
			rough: 1.1,
			dirt: [0.1, 0.1, 0.05],
			shade: [0.3, 0.3, 0.32],
			uniforms: {uEdge: u.edge},
			head: EDGE,
			move: `bool open = (p.x > 0.0 ? ${metre(x1 - T / 2)} : ${metre(x0 + T / 2)}) > uEdge;\np.z = aPart > 0.5 ? p.z + (open ? 0.0 : ${metre(T + 0.032)}) : open ? min(p.z, -0.03) : p.z;`,
			tone: 'tone *= vec3(1.08, 1.03, 0.95);',
		},
	} satisfies Record<string, SolidLook>;
	return {u, looks};
};

/** A ceiling board that comes loose, tips over and falls; `_at` = its middle. */
function DROP() {
	return /* glsl */ `
float seat = clamp(uAmount - aPart, 0.0, 1.0);
float fall = 1.0 - seat;
float way = mod(aPart, 2.0) > 0.5 ? 1.0 : -1.0;
float tip = way * 0.9 * smoothstep(0.0, 0.75, fall), tilt = 0.45 * smoothstep(0.05, 0.9, fall);
vec3 q = p - aAt;
q.yz = mat2(cos(tip), sin(tip), -sin(tip), cos(tip)) * q.yz;
q.xy = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * q.xy;
p = aAt + q - vec3(0.0, fall * fall * ${metre(WT - 0.6)}, 0.0);`;
}

type LookName = keyof ReturnType<typeof makeLooks>['looks'];
type House = {u: ReturnType<typeof makeLooks>['u']; mats: Record<LookName, SolidMats>; geo: (file: string, node: string) => THREE.BufferGeometry; skins: Skins; looks: ReturnType<typeof makeLooks>['looks']};
const House3D = React.createContext<House | null>(null);
const useHouse = () => React.useContext(House3D)!;

const SHAPES = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const shape = (g: THREE.BufferGeometry) => {
	let out = SHAPES.get(g);
	if (!out) SHAPES.set(g, (out = readSolid(g)));
	return out;
};

const useBuild = (): House => {
	const files = {dinding: useGlb(DINDING), atap: useGlb(ATAP), luar: useGlb(LUAR), isi: useGlb(ISI)} as Record<string, ReturnType<typeof useGlb>>;
	const flat = ['noda', 'catR', 'betonR', 'corR', 'bataR', 'kayuR', 'gentengR', 'batuR', 'kainR', 'tanahR'];
	// a fixed list of hooks: the keys never change
	const skins = Object.fromEntries(Object.entries(SKINS).map(([k, url]) => [k, useSkin(url, true, !flat.includes(k))])) as Skins; // eslint-disable-line react-hooks/rules-of-hooks
	return useMemo(() => {
		const {u, looks} = makeLooks(skins);
		const mats = Object.fromEntries(Object.entries(looks).map(([k, l]) => [k, solidMats(l as SolidLook)])) as Record<LookName, SolidMats>;
		mats.kaca.body.transparent = true;
		mats.kaca.body.opacity = 0.42;
		mats.kaca.body.depthWrite = false;
		return {u, looks, mats, skins, geo: (file, node) => shape(geoOf(files[file], node))};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
};

type Side = 'depan' | 'potongan';
type PartProps = {file: string; node: string; look: LookName; ink?: boolean; cast?: boolean; receive?: boolean; xray?: number; order?: number; side?: Side; /** a shape from a file only some scenes load */ own?: THREE.BufferGeometry};

/** How far the house is cut open: 0 = whole, 1 = cut view. */
const Potong = React.createContext(0);
const HALF = new WeakMap<THREE.Material, {look: SolidLook; mats: SolidMats}>();
/**
 * A look for while the edge passes: `depan` stays left of it, `potongan` (what only the section shows) right of it.
 * The inside of the wall shows as brick, other parts as a darker self.
 */
const half = (look: SolidLook, solid: SolidMats, name: LookName, side: Side) => {
	let out = HALF.get(solid.body);
	if (!out) {
		const own: SolidLook = {
			...look,
			key: `${look.key}-${side}`,
			side: THREE.DoubleSide,
			// what stands in front is cut away, not pushed back
			move: look.move?.replace(/if \(p\.x > uEdge\) p\.z = min\(p\.z, [-\d.]+\);/g, ''),
			cut: side === 'depan' ? 'vPos.x > uEdge' : 'vPos.x < uEdge',
			head: look.head?.includes(EDGE) ? look.head : `${look.head ?? ''}\n${EDGE}`,
			tone: `${look.tone ?? ''}\nif (!gl_FrontFacing) tone = ${name === 'cat' ? 'vec3(0.4, 0.15, 0.085)' : 'tone * 0.55'};`,
		};
		const mats = solidMats(own);
		mats.body.shadowSide = THREE.BackSide;
		for (const k of ['transparent', 'opacity', 'depthWrite'] as const) (mats.body as unknown as Record<string, unknown>)[k] = solid.body[k];
		HALF.set(solid.body, (out = {look: own, mats}));
	}
	return out;
};
type Clear = {first: THREE.Material; body: THREE.Material; ink: THREE.Material};
const CLEAR = new WeakMap<THREE.Material, Clear>();
/** See-through twins of a look. Separate materials: one that turns from solid to clear half-way keeps its solid program. */
const clear = (look: SolidLook, solid: THREE.Material): Clear => {
	let out = CLEAR.get(solid);
	if (!out) {
		const [a, b] = [solidMats(look), solidMats(look)];
		a.body.colorWrite = false;
		for (const m of [a.body, b.body, b.ink]) m.transparent = true;
		CLEAR.set(solid, (out = {first: a.body, body: b.body, ink: b.ink}));
	}
	return out;
};

/**
 * One node of a model. xray > 0 makes it see-through as a layer: its depth is laid down first, so only its nearest
 * surface and its outline show, over whatever stands behind.
 */
const Part: React.FC<PartProps> = ({file, node, look, ink = true, cast = true, receive = true, xray = 0, order = 0, side, own}) => {
	const h = useHouse();
	const open = React.useContext(Potong);
	if (side && open === (side === 'depan' ? 1 : 0)) return null;
	const geo = own ?? h.geo(file, node);
	const here = side && open > 0 && open < 1 ? half({...(h.looks[look] as SolidLook), uniforms: {...(h.looks[look] as SolidLook).uniforms, uEdge: h.u.edge}}, h.mats[look], look, side) : null;
	const solid = here ? here.mats : h.mats[look];
	const see = xray > 0.001;
	const thin = see ? clear(here ? here.look : (h.looks[look] as SolidLook), solid.body) : null;
	if (thin) {
		thin.body.opacity = 1 - 0.86 * clamp01(xray);
		thin.ink.opacity = 1 - 0.6 * clamp01(xray);
	}
	const {body, ink: line} = thin ?? solid;
	return (
		<>
			{thin ? <mesh geometry={geo} material={thin.first} renderOrder={order} frustumCulled={false} /> : null}
			<mesh geometry={geo} material={body} customDepthMaterial={solid.shadow} castShadow={cast && xray < 0.5} receiveShadow={receive} renderOrder={see ? order + 0.2 : 0} frustumCulled={false} />
			{ink ? <mesh geometry={geo} material={line} renderOrder={see ? order + 0.1 : 0} frustumCulled={false} /> : null}
		</>
	);
};

/** Belongs to the front of the whole house. */
const Front: React.FC<PartProps> = (p) => <Part {...p} side="depan" />;

const Lift: React.FC<{p: number; dy?: number; children: React.ReactNode}> = ({p, dy = 0.7, children}) =>
	p <= 0.002 ? null : <group position={[0, (1 - smooth(clamp01(p))) * dy, 0]}>{children}</group>;

// ---------------------------------------------------------------------------
// Roof
// ---------------------------------------------------------------------------

export const ROOF_LAYERS = ['none', 'genteng', 'reng', 'usuk', 'plafon', 'gording', 'kuda-kuda'] as const;
export type RoofLayer = (typeof ROOF_LAYERS)[number];
/** members per layer, as counted by `_part` in the model */
const COUNT = {kuda: 4, gording: 4, usuk: 13, reng: 11, genteng: 11, plafon: 20};

type RoofProps = Record<'genteng' | 'reng' | 'usuk' | 'gording' | 'kudaKuda' | 'plafon' | 'listplang' | 'rayap' | 'xray', number>;
const Roof: React.FC<RoofProps> = ({genteng, reng, usuk, gording, kudaKuda, plafon, listplang, rayap, xray}) => (
	<>
		{kudaKuda > 0 ? (
			<>
				<Part file="atap" node="kuda-kuda" look="kuda" />
				<Part file="atap" node="plat" look="plat" />
				{rayap > 0.01 ? <Part file="atap" node="rayap" look="rayap" cast={false} /> : null}
			</>
		) : null}
		{gording > 0 ? <Part file="atap" node="gording" look="gording" /> : null}
		{usuk > 0 ? (
			<>
				<Part file="atap" node="usuk" look="usuk" xray={xray} order={1} />
				<Front file="atap" node="usuk-depan" look="usuk" xray={xray} order={1} />
			</>
		) : null}
		{reng > 0 ? (
			<>
				<Part file="atap" node="reng" look="reng" xray={xray} order={2} />
				<Part file="atap" node="paku" look="paku" cast={false} xray={xray} order={2} />
			</>
		) : null}
		{genteng > 0 ? (
			<>
				<Part file="atap" node="genteng" look="genteng" xray={xray} order={3} />
				<Front file="atap" node="genteng-depan" look="genteng" xray={xray} order={3} />
			</>
		) : null}
		<Lift p={pres(genteng, COUNT.genteng - 1, COUNT.genteng)} dy={0.45}>
			<Part file="atap" node="adukan" look="adukan" xray={xray} order={3.5} />
			<Part file="atap" node="bubungan" look="bubungan" xray={xray} order={4} />
			<Front file="atap" node="adukan-depan" look="adukan" xray={xray} order={3.5} />
			<Front file="atap" node="bubungan-depan" look="bubungan" xray={xray} order={4} />
		</Lift>
		<Lift p={listplang} dy={0.5}>
			<Part file="atap" node="listplang" look="papan" />
			<Part file="atap" node="soffit" look="papan" />
			<Part file="atap" node="talang" look="talang" />
			<Front file="atap" node="listplang-depan" look="papan" />
			<Front file="atap" node="talang-depan" look="talang" />
		</Lift>
		{plafon > 0 ? (
			<>
				<Part file="atap" node="plafon" look="plafon" receive={false} />
				<Part file="atap" node="rangka-plafon" look="lath" />
			</>
		) : null}
		<Lift p={pres(plafon, COUNT.plafon - 1, COUNT.plafon)} dy={-0.4}>
			<Part file="atap" node="list-profil" look="lis" receive={false} />
			<Front file="atap" node="list-profil-depan" look="lis" receive={false} />
		</Lift>
	</>
);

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

/** Soft contact shadow lying on the floor. */
const contact = (() => {
	let m: THREE.ShaderMaterial | null = null;
	return () =>
		(m ??= new THREE.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
			fragmentShader: 'varying vec2 vUv;\nvoid main() { vec2 e = 1.0 - smoothstep(vec2(0.45), vec2(1.0), abs(vUv)); gl_FragColor = vec4(0.05, 0.035, 0.03, 0.42 * e.x * e.y); }',
		}));
})();
const Contact: React.FC<{x: number; z: number; w: number; d: number; y?: number}> = ({x, z, w, d, y = FL + 0.0105}) => (
	<mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} material={contact()} renderOrder={1}>
		<planeGeometry args={[w, d]} />
	</mesh>
);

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

const Furniture: React.FC<{perabot: number; terpal: number}> = ({perabot, terpal}) => (
	<>
		<Part file="isi" node="karpet" look="karpet" cast={false} />
		<Part file="isi" node="rumbai" look="kain" cast={false} />
		<Mover p="meja" amount={perabot}>
			<Contact x={-1.05} z={-3.85} w={1.3} d={0.85} />
			<Part file="isi" node="meja-kayu" look="kayu" />
			<Part file="isi" node="meja-benda" look="benda" />
		</Mover>
		<Mover p="sofa" amount={perabot}>
			<Contact x={-0.95} z={z0 + T + 0.44} w={2.5} d={1.3} />
			<Part file="isi" node="sofa-kain" look="kain" />
			<Part file="isi" node="sofa-kayu" look="kayu" />
		</Mover>
		<Mover p="kursi" amount={perabot}>
			<Contact x={-1.92} z={-2.925} w={1.15} d={1.15} />
			<Part file="isi" node="kursi-kain" look="kain" />
			<Part file="isi" node="kursi-kayu" look="kayu" />
		</Mover>
		<Mover p="tanaman" amount={perabot}>
			<Contact x={1.95} z={-5.45} w={0.75} d={0.75} />
			<Part file="isi" node="tanaman-benda" look="benda" />
			<Part file="isi" node="tanaman-daun" look="daun" />
		</Mover>
		<Mover p="meja-samping" amount={perabot}>
			<Contact x={1.85} z={-1.0} w={0.9} d={0.8} />
			<Part file="isi" node="sisi-kayu" look="kayu" />
			<Part file="isi" node="sisi-benda" look="benda" />
		</Mover>
		{/* the bookshelf is too heavy to carry: it stays, under the terpal */}
		<Contact x={x0 + T + 0.18} z={-4.5} w={0.6} d={1.2} />
		<Part file="isi" node="rak-kayu" look="kayu" />
		<Part file="isi" node="rak-benda" look="benda" />
		<Part file="isi" node="diam-kayu" look="kayu" />
		<Part file="isi" node="diam-benda" look="benda" />
		<Part file="isi" node="lukisan" look="lukisan" ink={false} cast={false} />
		<Part file="isi" node="tirai" look="kain" />
		{terpal > 0.002 ? (
			<>
				<Part file="isi" node="terpal" look="terpal" />
				<Part file="isi" node="tali" look="tali" />
			</>
		) : null}
	</>
);

export const LAMPU = ['none', 'mati', 'nyala'] as const;
export type Lampu = (typeof LAMPU)[number];
export const LAMP_ANCHOR: V3 = [0.15, WT - 0.07, -3.2];

/** Glow round the bulb: strongest in the middle, nothing at the rim. */
const halo = (() => {
	let m: THREE.ShaderMaterial | null = null;
	return () =>
		(m ??= new THREE.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			vertexShader: 'varying vec3 vN;\nvarying vec3 vV;\nvoid main() { vec4 q = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -q.xyz; gl_Position = projectionMatrix * q; }',
			fragmentShader: 'varying vec3 vN;\nvarying vec3 vV;\nvoid main() { float d = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0); gl_FragColor = vec4(1.0, 0.93 + 0.07 * d, 0.7 + 0.28 * pow(d, 9.0), 0.8 * pow(d, 5.0)); }',
		}));
})();

const CeilingLamp: React.FC<{state: Lampu}> = ({state}) => {
	const h = useHouse();
	if (state === 'none') return null;
	const on = state === 'nyala';
	return (
		<group position={LAMP_ANCHOR}>
			<Part file="isi" node="lampu" look="benda" cast={false} />
			{on ? (
				<>
					<mesh geometry={h.geo('isi', 'bohlam')}>
						<meshBasicMaterial color="#FFF4D2" />
					</mesh>
					<mesh position={[0, -0.105, 0]} material={halo()} renderOrder={5}>
						<sphereGeometry args={[0.3, 32, 20]} />
					</mesh>
					<pointLight position={[0, -0.62, 0]} intensity={1.7} distance={6} decay={1.4} color="#FFE2A8" />
				</>
			) : (
				<Part file="isi" node="bohlam" look="keramik" cast={false} />
			)}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Outside
// ---------------------------------------------------------------------------

const Exterior: React.FC<{pintu: number; mcb: number}> = ({pintu, mcb}) => {
	const w = DOOR.z1 - DOOR.z0;
	const swing = smooth(clamp01(pintu)) * 1.7;
	return (
		<>
			<Part file="luar" node="kusen" look="kayu" />
			<Part file="luar" node="benda-luar" look="benda" />
			<Part file="luar" node="kaca" look="kaca" ink={false} cast={false} receive={false} />
			<Front file="luar" node="kusen-depan" look="kayu" />
			<Front file="luar" node="benda-depan" look="benda" />
			<Front file="luar" node="kaca-depan" look="kaca" ink={false} cast={false} receive={false} />
			<Front file="isi" node="tirai-depan" look="kain" />
			<Front file="isi" node="rel-depan" look="benda" />
			{/* the leaf hangs on the front jamb and opens outwards */}
			<group position={[x1, FL, (DOOR.z0 + DOOR.z1) / 2]} rotation={[0, Math.PI / 2, 0]}>
				<group position={[-w / 2 + 0.055, 0, -0.012]} rotation={[0, -swing, 0]}>
					<Part file="luar" node="daun-pintu" look="kayu" />
					<Part file="luar" node="kunci-pintu" look="benda" />
				</group>
			</group>
			<group position={[x1 + 0.098, 1.61 + 0.06 * clamp01(mcb), -0.5]} rotation={[0, 0, (clamp01(mcb) - 0.5) * 0.7]}>
				<Part file="luar" node="tuas" look="tuas" />
			</group>
		</>
	);
};

// ---------------------------------------------------------------------------
// Cracks (grow 0..1). The model follows these same lines.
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
		{pts: zig([1.25, FL + 0.002, zs], [1.35, 0.01, zs], 3, 0.04, 0, 7), at: 0.15, w: 2.1},
		{pts: zig([WIN_B.x0, WIN_B.y0, zbIn], [WIN_B.x0 - 0.9, FL + 0.15, zbIn], 8, 0.12, 0, 8), at: 0.2, w: 2.1},
		{pts: zig([WIN_B.x1, WIN_B.y1 + BOV, zbIn], [WIN_B.x1 + 0.5, WT - 0.1, zbIn], 5, 0.1, 0, 9), at: 0.3, w: 2},
		{pts: zig([1.25, FL, 0.003], [1.55, FL, -2.4], 10, 0.14, 0, 10).map(([x, , z]): V3 => [x, FL + 0.005, z]), at: 0.1, w: 2},
	];
})();

/** The cracks in the front wall of the whole house. */
export const FRONT_CRACKS: {pts: V3[]; at: number; w: number}[] = (() => {
	const zf = T + 0.004;
	const top = WIN_B.y1 + BOV;
	return [
		{pts: zig([0.55, 0.95, zf], [-0.1, 0.2, zf], 9, 0.12, 0, 11), at: 0.05, w: 2.3},
		{pts: zig([-1.85, top, zf], [-2.35, WT - 0.02, zf], 6, 0.1, 0, 12), at: 0.15, w: 2.1},
		{pts: zig([1.85, top, zf], [2.38, WT - 0.02, zf], 6, 0.1, 0, 13), at: 0.25, w: 2.2},
		{pts: zig([0.42, 4.1, zf], [0.95, WT + 0.12, zf], 9, 0.12, 0, 14), at: 0.3, w: 2},
		{pts: zig([-0.55, 0.95, zf], [-0.95, 0.12, zf], 8, 0.1, 0, 15), at: 0.4, w: 1.9},
	];
})();

// ---------------------------------------------------------------------------
// Optional yard (halaman): lawn on cut soil, kerikil drip line with kerb, stepping slabs, shrubs
// ---------------------------------------------------------------------------

const SHRUBS: {x: number; z: number; r: number; light: boolean}[] = [
	{x: x1 + 1.3, z: z0 - 0.9, r: 0.42, light: false},
	{x: x1 + 1.75, z: z0 - 0.55, r: 0.3, light: true},
	{x: x0 - 1.1, z: z0 - 1.0, r: 0.5, light: false},
	{x: x0 - 1.55, z: z0 - 0.4, r: 0.32, light: true},
	{x: x0 - 1.0, z: -2.6, r: 0.36, light: true},
	{x: x1 + 1.5, z: -4.6, r: 0.34, light: false},
];
/** In front of the whole house, clear of the windows. */
const FRONT_SHRUBS: typeof SHRUBS = [
	{x: -1.95, z: 1.15, r: 0.33, light: false},
	{x: -1.4, z: 1.25, r: 0.24, light: true},
	{x: 1.75, z: 1.2, r: 0.3, light: true},
];

const Scatter: React.FC<{geo: THREE.BufferGeometry; mats: SolidMats; at: THREE.Matrix4[]; cast?: boolean}> = ({geo, mats, at, cast = true}) => {
	const mesh = useMemo(() => {
		const m = new THREE.InstancedMesh(geo, mats.body, at.length);
		at.forEach((a, i) => m.setMatrixAt(i, a));
		m.customDepthMaterial = mats.shadow;
		m.castShadow = cast;
		m.receiveShadow = true;
		m.frustumCulled = false;
		return m;
	}, [geo, mats, at, cast]);
	return <primitive object={mesh} />;
};

const Yard: React.FC = () => {
	const h = useHouse();
	const open = React.useContext(Potong);
	const nodes = useGlb(HALAMAN);
	const node = (n: string) => shape(geoOf(nodes, n));
	const {mats, at} = useMemo(() => {
		const own = {
			uniforms: {uEdge: h.u.edge},
			hide: 'instanceMatrix[3].z > 0.0 && instanceMatrix[3].x > uEdge',
			head: `varying float vRnd;\n${EDGE}`, move: 'vRnd = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);',
		};
		const s = h.skins;
		const mats = {
			rumput: solidMats({key: 'rumah-rumput', skin: s.cat, tile: [1, 1], side: THREE.DoubleSide, drift: 0, shade: [0.5, 0.5, 0.4], ...own, tone: 'tone = mix(vec3(0.115, 0.215, 0.035), vec3(0.24, 0.33, 0.07), fract(vRnd * 7.0 + vState.y));\ntone = mix(tone, vec3(0.42, 0.36, 0.15), step(0.93, fract(vRnd * 3.0 + vState.y * 2.0)));\ntone *= 1.0 - 0.75 * vState.z;'}),
			kerikil: solidMats({key: 'rumah-kerikil', skin: s.batu, relief: s.batuR, tile: [3, 3], drift: 0, ...own, tone: 'tone = mix(mix(vec3(0.2, 0.2, 0.21), vec3(0.42, 0.38, 0.33), vRnd), vec3(0.62, 0.59, 0.54), step(0.82, fract(vRnd * 5.0))) * (0.7 + 0.8 * tone.r);\ntone *= 0.55 + 0.45 * smoothstep(-0.5, 0.4, vPos.y);'}),
			semak: solidMats({key: 'rumah-semak', skin: s.tanah, tile: [1, 1], ...own, tone: 'tone = vec3(0.03, 0.05, 0.015);'}),
			daun: solidMats({key: 'rumah-daun-semak', skin: s.daun, tile: [1, 1], side: THREE.DoubleSide, shine: 0.05, tight: 0.3, drift: 0, ...own, tone: 'tone *= mix(vec3(0.7, 0.85, 0.6), vec3(1.7, 1.55, 0.9), vRnd);'}),
		};
		const rnd = mulberry32(77);
		const M = (p: V3, r: V3, sc: V3) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, 'YXZ')), new THREE.Vector3(...sc));
		const [xa, xb, za] = [x0 - 2.4, x1 + 3.4, z0 - 2.2];
		const [pa, pb] = [DOOR.z0 - 0.2, DOOR.z1 + 0.2];
		const inner = (x: number, z: number, e: number) => x > x0 - 0.6 - e && x < x1 + 0.6 + e && z > z0 - 0.55 - e;
		const onPath = (x: number, z: number) => x > x1 && z > pa + 0.03 && z < pb - 0.03 && ((x - x1 - 0.7) % 0.6 < 0.52 || x < x1 + 0.7);
		const rumput: THREE.Matrix4[][] = [[], [], []];
		const kerikil: THREE.Matrix4[][] = [[], [], [], []];
		for (let i = 0; i < 30000; i++) {
			const [x, z] = [xa + rnd() * (xb - xa), za + rnd() * -za];
			if (inner(x, z, 0.06) || onPath(x, z)) continue;
			const k = 0.034 + rnd() * 0.034;
			rumput[i % 3].push(M([x, 0, z], [0, rnd() * 6.28, 0], [k, k * (0.7 + rnd() * 0.5), k]));
		}
		while (kerikil.reduce((n, a) => n + a.length, 0) < 11000) {
			const [x, z] = [x0 - 0.6 + rnd() * (x1 - x0 + 1.2), z0 - 0.55 + rnd() * (-z0 + 0.55)];
			if ((x > x0 - 0.03 && x < x1 + 0.03 && z > z0 - 0.03) || (x > x1 && z > pa - 0.02 && z < pb + 0.02)) continue;
			const k = 0.012 + rnd() ** 2 * 0.013;
			kerikil[Math.floor(rnd() * 4)].push(M([x, 0.012 + rnd() * 0.014, z], [rnd(), rnd() * 6.28, rnd()], [k, k, k]));
		}
		const grow = (bushes: typeof SHRUBS) => {
			const out = {daun: [] as THREE.Matrix4[], semak: [] as THREE.Matrix4[]};
			for (const b of bushes) {
				out.semak.push(M([b.x, b.r * 0.75, b.z], [0, rnd() * 6, 0], [b.r * 0.8, b.r * 0.72, b.r * 0.8]));
				const n = Math.round(2600 * b.r);
				for (let i = 0; i < n; i++) {
					const y = 1 - 1.75 * ((i + 0.5) / n);
					const a = i * 2.39996;
					const lump = 0.8 + 0.2 * Math.sin(a * 0.9 + b.x) * Math.sin(y * 5 + b.z) + 0.16 * rnd();
					const s = Math.sqrt(1 - y * y);
					out.daun.push(M([b.x + Math.cos(a) * s * b.r * lump, b.r * (0.78 + y * 0.86 * lump), b.z + Math.sin(a) * s * b.r * lump], [-0.5 + rnd() * 1.1 - y * 0.6, Math.PI / 2 - a + (rnd() - 0.5) * 1.2, (rnd() - 0.5) * 0.8], [1, 1, 1].map((v) => v * (b.light ? 0.085 : 0.075) * (0.75 + rnd() * 0.5)) as V3));
				}
			}
			return out;
		};
		const belakang = {rumput, kerikil, ...grow(SHRUBS)};
		// the same again in front of the house
		const depan: typeof belakang = {rumput: [[], [], []], kerikil: [[], [], [], []], ...grow(FRONT_SHRUBS)};
		for (let i = 0; i < 10500; i++) {
			const [x, z] = [xa + rnd() * (xb - xa), rnd() * 2.4];
			if (x > x0 - 0.66 && x < x1 + 0.66 && z < T + 0.61) continue;
			const k = 0.034 + rnd() * 0.034;
			depan.rumput[i % 3].push(M([x, 0, z], [0, rnd() * 6.28, 0], [k, k * (0.7 + rnd() * 0.5), k]));
		}
		for (let i = 0; i < 3400; i++) {
			const [x, z] = [x0 - 0.6 + rnd() * (x1 - x0 + 1.2), rnd() * (T + 0.55)];
			const k = 0.012 + rnd() ** 2 * 0.013;
			if (x > x0 - 0.03 && x < x1 + 0.03 && z < T + 0.03) continue;
			depan.kerikil[i % 4].push(M([x, 0.012 + rnd() * 0.014, z], [rnd(), rnd() * 6.28, rnd()], [k, k, k]));
		}
		return {mats, at: {belakang, depan}};
	}, [h]);
	const Solid: React.FC<{n: string; look: LookName; ink?: boolean}> = ({n, look, ink = true}) => (
		<>
			<mesh geometry={node(n)} material={h.mats[look].body} castShadow receiveShadow />
			{ink ? <mesh geometry={node(n)} material={h.mats[look].ink} /> : null}
		</>
	);
	return (
		<group>
			<Solid n="tanah" look="tanah" />
			<Solid n="rumput-dasar" look="lahan" ink={false} />
			<Solid n="paving" look="paving" />
			<Front file="halaman" node="paving-depan" look="paving" own={node('paving-depan')} />
			{(open < 1 ? [at.belakang, at.depan] : [at.belakang]).map((g, k) => (
				<React.Fragment key={k}>
					{g.rumput.map((a, i) => (
						<Scatter key={i} geo={node(`rumput-${i}`)} mats={mats.rumput} at={a} cast={false} />
					))}
					{g.kerikil.map((a, i) => (
						<Scatter key={i} geo={node(`kerikil-${i}`)} mats={mats.kerikil} at={a} cast={false} />
					))}
					<Scatter geo={node('semak')} mats={mats.semak} at={g.semak} />
					<Scatter geo={node('daun-semak')} mats={mats.daun} at={g.daun} />
				</React.Fragment>
			))}
			{[...SHRUBS, ...FRONT_SHRUBS.filter((b) => b.x < h.u.edge.value)].map((b) => (
				<Contact key={`${b.x}|${b.z}`} x={b.x} z={b.z} w={b.r * 2.8} d={b.r * 2.8} y={0.02} />
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// House
// ---------------------------------------------------------------------------

export type MainHouseProps = {
	/** not used any more; still accepted so older scenes can pass it */
	m?: WM;
	matrix: THREE.Matrix4;
	/** 0 = the whole house, 1 = cut open at z = 0; in between, the front goes from right to left */
	potong?: number;
	crack?: number;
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
};

export const MainHouse: React.FC<MainHouseProps> = ({
	matrix,
	potong = 0,
	crack = 0,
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
}) => {
	const house = useBuild();
	const {u} = house;
	const open = clamp01(potong);
	// far enough out on both sides to clear the roof, or the plot when there is a yard
	u.edge.value = open === 0 ? 99 : open === 1 ? -99 : halaman ? 6.1 - 11.2 * open : 3.35 - 6.7 * open;
	u.crack.value = clamp01(crack);
	u.rot.value = clamp01(rayap);
	u.terpal.value = smooth(clamp01(terpal));
	u.kuda.value = kudaKuda * COUNT.kuda;
	u.gording.value = gording * COUNT.gording;
	u.usuk.value = usuk * COUNT.usuk;
	u.reng.value = reng * COUNT.reng;
	u.genteng.value = genteng * COUNT.genteng;
	u.plafon.value = plafon * COUNT.plafon;
	for (const [k, g] of Object.entries(u.glow)) g.value = k === highlight ? 1 : 0;
	u.tuas.value.set(mcb > 0.5 ? '#2BB673' : '#E5383B');
	return (
		<House3D.Provider value={house}>
			<Potong.Provider value={open}>
			<group matrixAutoUpdate={false} matrix={matrix}>
				{halaman ? <Yard /> : null}
				{/* the right way: sloof under the walls, kolom praktis at the corners, ring balok on top */}
				{good ? (
					<>
						<Part file="dinding" node="struktur-beton" look="struktur" />
						<Part file="dinding" node="struktur-cor" look="cor" side="potongan" />
						<Part file="dinding" node="struktur-besi" look="tulangan" cast={false} side="potongan" />
						<Front file="dinding" node="struktur-depan" look="paving" />
					</>
				) : null}
				<Part file="dinding" node="beton" look="beton" />
				<Part file="dinding" node="cor" look="cor" />
				<Part file="dinding" node="cat" look="cat" />
				<Part file="dinding" node="bata" look="bata" cast={false} />
				<Part file="dinding" node="keramik" look="keramik" />
				<Part file="dinding" node="batu" look="batu" />
				<Front file="dinding" node="cat-depan" look="cat" />
				<Front file="dinding" node="beton-depan" look="beton" />
				<Front file="dinding" node="keramik-depan" look="keramik" />
				<Front file="dinding" node="batu-depan" look="batu" />
				<Roof {...{genteng, reng, usuk, gording, kudaKuda, plafon, listplang, rayap, xray}} />
				<CeilingLamp state={lampu} />
				<Furniture perabot={perabot} terpal={terpal} />
				<Exterior pintu={pintu} mcb={mcb} />
				{crack > 0 ? (
					<>
						<Part file="dinding" node="retak" look="retak" ink={false} cast={false} />
						<Front file="dinding" node="retak-depan" look="retak" ink={false} cast={false} />
					</>
				) : null}
			</group>
			</Potong.Provider>
		</House3D.Provider>
	);
};
