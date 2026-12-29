/**
 * gedung-aula — a 12 × 14 m gedung serbaguna dressed for a resepsi pernikahan, modelled in Blender (scripts:
 * blender-pilot/source/aula*.py in the animation repo).
 *
 * By default the hall is whole: a gable front with a porch, entrance doors and four tall windows stands at
 * z = 0 … 0.2 and the roof runs on over it. `potong` takes that front away, from right to left: at 1 the hall is the
 * cutaway of v1, sectioned at z = 0, with the room in sight.
 * Local space, metres, as in v1: x ∈ [−6, 6], z ∈ [−14, 0], ground y = 0, finished floor y = FL, ridge along z. Same
 * exports, exit door (right wall, centred on EXIT.zc) and props as v1.
 * What is modelled: English-bond bricks and mortar of the cut walls, slab, 60 × 60 tiles, wall columns, andesite
 * plinth, spandek with ridge cap and screws, channel purlins on bolted angle trusses, gutters and downpipes; timber
 * windows whose sashes open outwards on casement stays (no bars, `jendela` swings them), panelled doors, panic bar with rods and latches; wainscot, gypsum ceiling with trays; 72 covered
 * chairs, buffet, chandeliers, the pelaminan with its flowers; penjor and papan bunga outside.
 * Painted surfaces, toon light and ink come from @bank/core/lib/solid.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Line} from '@react-three/drei';
import {geoOf, useGlb, useSkin} from '@bank/core/lib/glb';
import type {V3} from '@bank/core/lib/geometry';
import {readSolid, solidInk, solidMats, type SolidLook, type SolidMats} from '@bank/core/lib/solid';

const DINDING = new URL('./files/dinding.glb', import.meta.url).href;
const ATAP = new URL('./files/atap.glb', import.meta.url).href;
const LUAR = new URL('./files/luar.glb', import.meta.url).href;
const ISI = new URL('./files/isi.glb', import.meta.url).href;
const PESTA = new URL('./files/pesta.glb', import.meta.url).href;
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
	granit: new URL('./files/granit.jpg', import.meta.url).href,
	kayu: new URL('./files/kayu.jpg', import.meta.url).href,
	kayuR: new URL('./files/kayu-relief.jpg', import.meta.url).href,
	batu: new URL('./files/batu.jpg', import.meta.url).href,
	batuR: new URL('./files/batu-relief.jpg', import.meta.url).href,
	kain: new URL('./files/kain.jpg', import.meta.url).href,
	kainR: new URL('./files/kain-relief.jpg', import.meta.url).href,
	permadani: new URL('./files/permadani.jpg', import.meta.url).href,
	permadaniR: new URL('./files/permadani-relief.jpg', import.meta.url).href,
	spandek: new URL('./files/spandek.jpg', import.meta.url).href,
	spandekR: new URL('./files/spandek-relief.jpg', import.meta.url).href,
	besi: new URL('./files/besi.jpg', import.meta.url).href,
	besiR: new URL('./files/besi-relief.jpg', import.meta.url).href,
};
type Skins = Record<keyof typeof SKINS, THREE.Texture>;

// ---------------------------------------------------------------------------
// Dimensions (as in v1; the models are built to them)
// ---------------------------------------------------------------------------

export const FL = 0.3; // finished floor
const HW = 6; // half width
const WT = 0.2; // wall
const XI = HW - WT; // inner face
/** Underside of the gypsum ceiling. */
export const PLAFON_Y = FL + 4.4;
/** Exit door opening in the right wall. */
export const EXIT = {zc: -3.0, w: 1.8, h: 2.4, z0: -3.9, z1: -2.1};
/** The front that closes the hall: outer face of the wall, how far the roof and the porch reach. */
export const AULA_FRONT = {wall: 0.2, roof: 0.95, porch: 3.05};
const PLINTH = FL + 0.35;
const WINS = {w: 1.2, y0: FL + 0.95, right: [-6.6, -9.4, -12.0], left: [-2.6, -5.4, -8.2, -11.0], front: [3.1, 4.7]};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);

// ---------------------------------------------------------------------------
// Looks: painted surface + what weather and use did to it
// ---------------------------------------------------------------------------

type Num = {value: number};
const rgb = (...hex: string[]) => ({value: hex.map((h) => new THREE.Color(h))});
const metre = (x: number) => x.toFixed(4);
const either = (xs: number[], f: (x: string) => string) => xs.map((x) => f(metre(x))).join(' + ');

/** Woods by number (`variant` × 16): kusen, exit door, wainscot, entrance doors, boards. + 0.5 = sawn end. */
const WOODS = ['#7E4A2C', '#9C5E36', '#A56B42', '#8A4F2C', '#F2EEE4', '#FFFFFF', '#FFFFFF', '#FFFFFF'];
/** Small things (`variant` × 32), in the order of THING in aula.py. */
const THINGS = [
	...['#F1F0EA', '#B4B8B7', '#1D1E20', '#2A2D30', '#B9BDC0', '#B8924E', '#D9A441', '#1E8A4C', '#28353A', '#191A1C', '#E9F2F6', '#C22B26'],
	...['#C9B36A', '#F0D25A', '#C8A565', '#A9C24A', '#FBF5E9', '#EFA9B4', '#B3202E', '#F7CDAE', '#F2B92C', '#3F6B33', '#7E9C55', '#54733A'],
	...['#B65E3E', '#F2EBDB', '#F3EEE0', '#2F6186', '#A5552A', '#F8F5EE', '#F3E9D2', '#FFE9B8'],
];
const CLOTHS = ['#F6F1E6', '#D8A63C', '#FBF8F1', '#EFDFC0', '#8E2433', '#7A1626', '#C99A3A', '#1E1E22'];

const NODA = /* glsl */ `
uniform sampler2D uNoda;
vec3 stain(vec2 m) { return texture2D(uNoda, m).rgb; }`;
/** x of the edge between whole (left of it) and cut open (right of it). */
const EDGE = 'uniform float uEdge;';
/** Parts that run on into the front stop at the section plane once the edge has passed them. */
const stopAt = (z: number) => `if (p.x > uEdge) p.z = min(p.z, ${metre(z)});`;
/** Casement stay under and over each sash: sash arm and link arm (as in aula_luar.py), and how far a sash turns. */
const STAY = {a: 0.08, b: 0.2, most: (78 * Math.PI) / 180};
/** Sash angle, how far its foot slides along the track, link arm angle. */
const swing = (k: number): [number, number, number] => {
	const t = smooth(clamp01(k)) * STAY.most;
	const rise = STAY.a * Math.sin(t);
	return [t, STAY.a + STAY.b - STAY.a * Math.cos(t) - Math.sqrt(STAY.b ** 2 - rise ** 2), Math.asin(rise / STAY.b)];
};
/** Turns a window's moving parts outwards about their pivot: `aPart` ±1 sash, ±2 link arm, ±3 shoe; + = left sash. */
const SWING = 'uniform vec3 uSwing;';
const opens = /* glsl */ `
	float way = sign(aPart);
	float role = abs(aPart);
	float turn = role < 1.5 ? way * uSwing.x : role < 2.5 ? -way * uSwing.z : 0.0;
	float slip = role < 1.5 || role > 2.5 ? way * uSwing.y : 0.0;
	vec3 outward = abs(aAt.x) > 5.9 ? vec3(sign(aAt.x), 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
	vec3 along = vec3(outward.z, 0.0, -outward.x);
	float co = cos(turn);
	float si = sin(turn);
	#define SWUNG(v) (along * (dot(v, along) * co - dot(v, outward) * si) + outward * (dot(v, along) * si + dot(v, outward) * co) + vec3(0.0, (v).y, 0.0))
	vec3 arm = vec3(p.x - aAt.x, 0.0, p.z - aAt.z);
	p = vec3(aAt.x, p.y, aAt.z) + SWUNG(arm) + along * slip;
	vec3 outSwung = SWUNG(aOut);
	#define aOut outSwung
	#ifdef TOON
	vec3 faced = SWUNG(normal);
	vNormal = normalize(normalMatrix * faced);
	#endif`;
const GLOW = 'uniform vec3 uWarna;\nuniform float uGlow;';
const glowing = 'tone = mix(tone, uWarna * (0.55 + 0.9 * dot(tone, vec3(0.333))) * 1.5, uGlow * 0.7);';

const THING_TONE = /* glsl */ `
	int kind = int(vState.y * 32.0 + 0.5);
	tone = uThing[kind] * (0.94 + 0.08 * tone.r);
	// polished: steel, brass, gold, glass drops, china
	wet = kind == 4 ? 1.7 : kind == 5 || kind == 6 ? 1.35 : kind == 10 ? 2.4 : kind == 29 ? 0.8 : kind == 11 || kind == 9 ? 0.6 : kind >= 12 && kind <= 24 || kind == 28 ? -0.3 : 0.0;
	if (kind == 6) tone *= 0.8 + 0.5 * vState.x;
	if (kind == 28) tone = mix(vec3(0.24, 0.1, 0.03), vec3(0.62, 0.36, 0.1), stain(vMetres * 5.0).r);
	// lamps, and the shades in front of them
	if (kind == 31) tone = mix(vec3(0.82, 0.8, 0.74), vec3(2.6, 2.1, 1.35), uLampu);
	if (kind == 30) tone *= mix(1.0, 1.45, uLampu);`;

const makeLooks = (s: Skins) => {
	const u = {
		edge: {value: 99} as Num,
		lampu: {value: 1} as Num,
		jendela: {value: new THREE.Vector3()},
		pintu: {value: 0} as Num,
		palang: {value: 0} as Num,
		warna: {value: new THREE.Color()},
	};
	const noda = {value: s.noda};
	const wood = (key: string, more: Partial<SolidLook> = {}, tone = ''): SolidLook => ({
		key: `aula-kayu-${key}`,
		skin: s.kayu,
		relief: s.kayuR,
		tile: [1.2, 0.3],
		rough: 0.8,
		shine: 0.1,
		tight: 0.5,
		mirror: 0.03,
		shade: [0.27, 0.22, 0.2],
		dirt: [0.1, 0.06, 0.04],
		drift: 0.2,
		...more,
		uniforms: {uWood: rgb(...WOODS), ...more.uniforms},
		head: `uniform vec3 uWood[8];\n${more.head ?? ''}`,
		tone: /* glsl */ `
		int kind = int(mod(vState.y, 0.5) * 16.0 + 0.5);
		float sawn = step(0.499, vState.y);
		tone = pow(tone * 1.12, vec3(0.8)) * uWood[kind] * 1.25;
		tone *= mix(1.0, 0.6, sawn);
		wet = 0.2 * (1.0 - sawn);
		${tone}`,
	});
	const things = (key: string, more: Partial<SolidLook> = {}): SolidLook => ({
		key: `aula-${key}`,
		skin: s.cat,
		tile: [1.2, 1.2],
		shine: 0.12,
		tight: 0.7,
		mirror: 0.03,
		shade: [0.3, 0.31, 0.34],
		dirt: [0.2, 0.15, 0.1],
		drift: 0,
		...more,
		uniforms: {uThing: rgb(...THINGS), uNoda: noda, uLampu: u.lampu, ...more.uniforms},
		head: `uniform vec3 uThing[32];\nuniform float uLampu;\n${NODA}\n${more.head ?? ''}`,
		tone: `${THING_TONE}\n${more.tone ?? ''}`,
	});
	const cloth = (key: string, more: Partial<SolidLook> = {}): SolidLook => ({
		key: `aula-${key}`,
		skin: s.kain,
		relief: s.kainR,
		tile: [0.16, 0.16],
		rough: 0.45,
		shine: 0.1,
		tight: 0.1,
		shade: [0.42, 0.37, 0.35],
		dirt: [0.16, 0.11, 0.08],
		drift: 0,
		side: THREE.DoubleSide,
		...more,
		uniforms: {uCloth: rgb(...CLOTHS), uNoda: noda, ...more.uniforms},
		head: `uniform vec3 uCloth[8];\n${NODA}\n${more.head ?? ''}`,
		// satin: the sash and the drapes catch the light more than the covers do
		tone: /* glsl */ `
		int kind = int(vState.y * 8.0 + 0.5);
		tone = uCloth[kind] * (0.76 + 0.34 * tone.r) * (0.95 + 0.1 * stain(vPos.xy * 0.7 + vPos.z * 0.5).r);
		wet = kind == 1 || kind == 6 ? 1.1 : kind == 2 || kind == 3 ? 0.35 : 0.0;`,
	});
	const plain = (key: string, more: Partial<SolidLook>): SolidLook => ({key: `aula-${key}`, skin: s.cat, tile: [1.2, 1.2], shade: [0.34, 0.35, 0.38], drift: 0, ...more});
	const looks = {
		cat: {
			key: 'aula-cat',
			skin: s.cat,
			relief: s.catR,
			tile: [1.2, 1.2],
			rough: 1.1,
			shine: 0.02,
			shade: [0.36, 0.34, 0.33],
			dirt: [0.2, 0.16, 0.11],
			drift: 0.35,
			uniforms: {uPaint: rgb('#F8E5BA', '#F8EEDB', '#8F3F28', '#F7F2E6', '#FBFAF6', '#F3E6CB', '#FFFFFF', '#FFFFFF'), uNoda: noda, uEdge: u.edge},
			head: `uniform vec3 uPaint[8];\n${EDGE}\n${NODA}`,
			move: stopAt(0),
			// wall, inside, accent band, trim
			tone: /* glsl */ `
			int kind = int(vState.y * 8.0 + 0.5);
			tone *= uPaint[kind] * (kind < 2 ? 1.3 : 1.14);
			bool side = abs(vPos.x) > 5.99 && vPos.z < 0.19;
			float run = side ? vPos.z : vPos.x;
			vec3 a = stain(vec2(run, vPos.y) * vec2(0.27, 0.24) + (vPos.x > 0.0 ? 0.0 : 0.4));
			vec3 b = stain(vec2(run, vPos.y) * vec2(1.3, 0.4) + 0.37);
			vec3 c = stain(vec2(run * 2.6, vPos.y * 0.21) + 0.11);
			if (kind == 1) {
				tone *= 1.0 - 0.05 * a.g;
			} else {
				float up = vPos.y - ${metre(PLINTH)};
				float own = kind == 0 ? 1.0 : 0.65;
				// rain splashing up from the ground, with a green tinge where it stays damp
				float splash = (1.0 - smoothstep(0.0, 0.35 + 0.7 * a.r, up)) * (0.4 + 0.6 * b.g);
				tone = mix(tone, vec3(0.27, 0.2, 0.125), splash * 0.5 * own);
				tone = mix(tone, vec3(0.2, 0.22, 0.13), (1.0 - smoothstep(0.0, 0.25 * a.g + 0.06, up)) * 0.32);
				// water running off the ends of the sills
				float rows = side ? (vPos.x > 0.0 ? ${either(WINS.right, (z) => `exp(-pow((abs(run - ${z}) - 0.63) * 12.0, 2.0)) + 0.28 * step(abs(run - ${z}), 0.6)`)} : ${either(WINS.left, (z) => `exp(-pow((abs(run - ${z}) - 0.63) * 12.0, 2.0)) + 0.28 * step(abs(run - ${z}), 0.6)`)})
					: vPos.z > 0.19 ? ${either(WINS.front, (x) => `exp(-pow((abs(abs(run) - ${x}) - 0.63) * 12.0, 2.0)) + 0.28 * step(abs(abs(run) - ${x}), 0.6)`)} : 0.0;
				float below = step(vPos.y, ${metre(WINS.y0 - 0.02)}) * smoothstep(0.55, 1.15, vPos.y);
				tone = mix(tone, vec3(0.2, 0.17, 0.12), clamp(rows * below * (0.2 + 0.9 * b.r) * 0.6, 0.0, 0.7));
				// thin runs under the band, cobweb grey under the eaves
				float lee = smoothstep(3.1, 4.95, vPos.y) * step(vPos.y, 5.31);
				tone = mix(tone, vec3(0.24, 0.22, 0.18), smoothstep(0.5, 0.95, c.g) * lee * 0.4 * own);
				tone *= 1.0 - 0.12 * lee * (0.4 + a.r) - 0.1 * smoothstep(0.35, 0.9, a.g);
				if (kind > 1) tone = mix(tone, vec3(0.2, 0.18, 0.14), b.g * vState.z * 0.8);
			}`,
		},
		beton: {
			key: 'aula-beton',
			skin: s.beton,
			relief: s.betonR,
			tile: [1, 1],
			rough: 1,
			shade: [0.3, 0.3, 0.32],
			dirt: [0.12, 0.11, 0.07],
			drift: 0.3,
			uniforms: {uMix: rgb('#F3EFE6', '#EFE6D6', '#FFFFFF', '#CFC2AC'), uEdge: u.edge, uNoda: noda},
			head: `uniform vec3 uMix[4];\n${EDGE}\n${NODA}`,
			move: stopAt(0),
			hide: 'aPart > 1.5 && p.x <= uEdge',
			// concrete, mortar, white skim coat, grout; algae on what lies on the ground
			tone: /* glsl */ `
			int kind = int(vState.y * 4.0 + 0.5);
			tone = kind == 2 ? vec3(0.84, 0.82, 0.77) : tone * uMix[kind];
			if (kind == 0) tone = mix(tone, vec3(0.13, 0.14, 0.07), smoothstep(0.45, 0.9, stain(vPos.xz * 0.37).g) * step(vPos.y, 0.05) * 0.5);`,
		},
		cor: {key: 'aula-cor', skin: s.cor, relief: s.corR, tile: [0.6, 0.6], rough: 1, shade: [0.3, 0.3, 0.32], drift: 0, tone: 'tone *= 1.12;'},
		bata: {key: 'aula-bata', skin: s.bata, relief: s.bataR, tile: [0.4, 0.4], rough: 1.2, shade: [0.3, 0.2, 0.18], drift: 0, tone: 'tone *= mix(vec3(0.66, 0.6, 0.62), vec3(1.2, 1.12, 1.06), vState.y);'},
		tulangan: {key: 'aula-tulangan', skin: s.beton, relief: s.betonR, tile: [0.12, 0.12], shine: 0.12, shade: [0.25, 0.2, 0.2], tone: 'tone = mix(vec3(0.16, 0.15, 0.16), vec3(0.3, 0.13, 0.055), smoothstep(0.42, 0.62, bump.z + 0.12 * vState.y));'},
		granit: {
			key: 'aula-granit',
			skin: s.granit,
			tile: [1.2, 1.2],
			shine: 0.2,
			tight: 0.8,
			mirror: 0.14,
			shade: [0.4, 0.37, 0.34],
			dirt: [0.2, 0.16, 0.11],
			drift: 0,
			uniforms: {uNoda: noda},
			head: NODA,
			// polished cream tiles inside, matt ones in the porch, dark flamed granite on the steps
			tone: /* glsl */ `
			tone *= 0.96 + 0.3 * mod(vState.y, 0.25);
			vec3 worn = stain(vPos.xz * 0.6);
			if (vState.y > 0.45) {
				float grain = fract(sin(dot(floor(vMetres * 420.0), vec2(12.9898, 78.233))) * 43758.5453);
				tone = vec3(0.115, 0.113, 0.12) * (0.75 + 0.6 * grain) * (0.9 + 0.5 * mod(vState.y, 0.25));
				tone = mix(tone, vec3(0.3, 0.27, 0.22), worn.g * 0.22);
			} else if (vState.y > 0.22) tone = mix(tone * vec3(0.9, 0.86, 0.8), vec3(0.33, 0.28, 0.2), worn.g * 0.25);`,
		},
		batu: {
			key: 'aula-batu',
			skin: s.batu,
			relief: s.batuR,
			tile: [0.6, 0.6],
			rough: 1.1,
			shade: [0.28, 0.27, 0.28],
			dirt: [0.075, 0.07, 0.045],
			drift: 0,
			uniforms: {uRock: rgb('#A9A7A6', '#8E8D8F', '#7F7D7C', '#9A948D', '#74757A', '#8B8780'), uEdge: u.edge},
			head: `uniform vec3 uRock[6];\n${EDGE}`,
			// a stone the section plane meets is sawn through
			move: stopAt(0),
			hide: `aPart > 0.5 && (p.x > 0.0 ? ${metre(HW)} : ${metre(-HW)}) > uEdge`,
			tone: 'float own = vState.y * 5.999;\ntone *= uRock[int(own)] * (1.05 + 0.4 * fract(own * 3.7));',
		},
		plafon: {
			key: 'aula-plafon',
			skin: s.cat,
			relief: s.catR,
			tile: [1.2, 1.2],
			rough: 0.5,
			bounce: 1.25,
			shade: [0.52, 0.5, 0.48],
			drift: 0.2,
			uniforms: {uNoda: noda},
			head: NODA,
			tone: 'tone *= vec3(1.0, 0.985, 0.95);\ntone = mix(tone, vec3(0.62, 0.5, 0.33), smoothstep(0.78, 1.0, stain(vPos.xz * 0.17).g) * 0.1);',
		},
		spandek: {
			key: 'aula-spandek',
			skin: s.spandek,
			relief: s.spandekR,
			tile: [1, 1],
			rough: 0.8,
			side: THREE.DoubleSide,
			shine: 0.24,
			tight: 0.35,
			mirror: 0.2,
			shade: [0.27, 0.29, 0.33],
			dirt: [0.25, 0.21, 0.15],
			drift: 0.3,
			uniforms: {uNoda: noda},
			head: `${NODA}\nvarying float vFar;`,
			// ribs only a pixel or two apart would shimmer: far away the sheet shades as one slope
			move: /* glsl */ `
			vFar = smoothstep(13.0, 30.0, -(modelViewMatrix * vec4(p, 1.0)).z) * 0.9;
			#ifdef TOON
			vNormal = normalize(mix(vNormal, normalize(normalMatrix * vec3(${metre(Math.sin((20 * Math.PI) / 180))} * sign(p.x), ${metre(Math.cos((20 * Math.PI) / 180))}, 0.0)), abs(normal.z) > 0.95 ? 0.0 : vFar));
			#else
			p -= aOut * aInk * 1.6 * smoothstep(0.1, 0.6, vFar); // and their ink sinks into it
			#endif`,
			tone: /* glsl */ `
			tone *= mix(vec3(1.0), vec3(0.9) / mix(vec3(0.27, 0.29, 0.33), vec3(1.0), vState.x), vFar);
			tone *= 0.9 + 0.12 * vState.y;
			// dust lies in the pans and runs to the eaves; rust starts at a few screws and laps
			vec3 rain = stain(vec2(vPos.z * 0.9, vPos.y * 0.35));
			tone = mix(tone, vec3(0.3, 0.27, 0.21), smoothstep(0.4, 0.95, rain.g) * (0.12 + 0.75 * vState.z));
			tone = mix(tone, vec3(0.32, 0.15, 0.06), smoothstep(0.8, 0.97, stain(vec2(vPos.z * 0.23, vPos.x * 0.4) + 0.2).b * 0.5 + rain.r * 0.5) * 0.45);
			if (!gl_FrontFacing) tone *= 0.8;`,
		},
		besi: {
			key: 'aula-besi',
			skin: s.besi,
			relief: s.besiR,
			tile: [0.8, 0.8],
			rough: 0.8,
			shine: 0.12,
			mirror: 0.05,
			shade: [0.3, 0.28, 0.3],
			dirt: [0.2, 0.1, 0.05],
			drift: 0.2,
			uniforms: {uEdge: u.edge},
			head: EDGE,
			move: stopAt(-0.004),
			tone: 'tone *= vec3(1.12, 0.98, 0.94);',
		},
		papan: plain('papan', {relief: s.kayuR, reliefTile: [1.2, 0.3], rough: 0.5, dirt: [0.24, 0.2, 0.14], uniforms: {uNoda: noda, uEdge: u.edge}, head: `${EDGE}\n${NODA}`, move: stopAt(0), tone: 'tone *= vec3(0.95, 0.93, 0.87);\ntone = mix(tone, vec3(0.27, 0.23, 0.17), stain(vec2(vPos.z * 0.8 + vPos.x * 0.7, vPos.y * 0.4)).g * 0.32);'}),
		talang: plain('talang', {shine: 0.2, tight: 0.6, mirror: 0.06, dirt: [0.2, 0.17, 0.12], uniforms: {uNoda: noda, uEdge: u.edge}, head: `${EDGE}\n${NODA}`, move: stopAt(0), tone: 'tone *= vState.y > 0.4 ? vec3(0.5, 0.52, 0.54) : vec3(0.8, 0.83, 0.85);\ntone = mix(tone, vec3(0.24, 0.21, 0.15), stain(vec2(vPos.z * 1.1 + vPos.x, vPos.y * 0.5)).g * 0.35);'}),
		kayu: wood('tetap'),
		daun: wood('daun', {uniforms: {uGlow: u.pintu, uWarna: u.warna}, head: GLOW}, glowing),
		jendela: wood('jendela', {uniforms: {uSwing: u.jendela}, head: SWING, move: opens}),
		alatJendela: things('alat-jendela', {uniforms: {uSwing: u.jendela}, head: SWING, move: opens}),
		benda: things('benda'),
		// china-white boards and columns under the warm lamps
		panggung: things('panggung', {shade: [0.58, 0.52, 0.46], bounce: 0.5}),
		palang: things('palang', {uniforms: {uGlow: u.palang, uWarna: u.warna}, head: GLOW, tone: glowing}),
		janur: things('janur', {side: THREE.DoubleSide, shade: [0.36, 0.36, 0.2], tone: 'tone *= 0.9 + 0.2 * stain(vMetres * 1.7).r;\nif (!gl_FrontFacing) tone *= 0.88;'}),
		kaca: plain('kaca', {shine: 0.5, tight: 0.85, mirror: 0.5, tone: 'tone = vec3(0.24, 0.31, 0.33);'}),
		kacaJendela: plain('kaca-jendela', {shine: 0.5, tight: 0.85, mirror: 0.5, uniforms: {uSwing: u.jendela}, head: SWING, move: opens, tone: 'tone = vec3(0.24, 0.31, 0.33);'}),
		kain: cloth('kain'),
		karpet: {
			key: 'aula-karpet',
			skin: s.permadani,
			relief: s.permadaniR,
			tile: [0.5, 0.5],
			rough: 0.9,
			shade: [0.36, 0.3, 0.3],
			dirt: [0.2, 0.14, 0.1],
			drift: 0.25,
			uniforms: {uNoda: noda},
			head: NODA,
			tone: 'tone *= vState.y > 0.4 ? vec3(0.86, 0.56, 0.14) : vState.y > 0.2 ? vec3(0.98, 0.93, 0.84) / (0.35 + 0.82 * tone) : vec3(0.52, 0.035, 0.075);\ntone *= 0.94 + 0.12 * stain(vPos.xz * 0.8).r;',
		},
		// colour of a flower comes with its place; petals go paler to the rim and deeper in the heart
		bunga: {
			key: 'aula-bunga',
			skin: s.cat,
			tile: [1.2, 1.2],
			side: THREE.DoubleSide,
			shade: [0.5, 0.34, 0.36],
			drift: 0,
			tone: 'float ring = vState.y * 8.0;\ntone = vec3(1.06, 1.03, 1.02) * (1.0 - 0.035 * ring) * mix(vec3(0.8, 0.66, 0.6), vec3(1.0), vState.x);\nif (ring > 6.5) tone = vec3(1.1, 0.74, 0.12);',
		},
		daunBunga: {key: 'aula-daun-bunga', skin: s.cat, tile: [1.2, 1.2], side: THREE.DoubleSide, shine: 0.12, tight: 0.2, drift: 0, tone: 'tone = vec3(1.0) * (0.85 + 0.4 * smoothstep(0.02, 0.0, abs(vMetres.x - 0.25)));'},
	} satisfies Record<string, SolidLook>;
	return {u, looks};
};

type LookName = keyof ReturnType<typeof makeLooks>['looks'];
type Hall = {u: ReturnType<typeof makeLooks>['u']; mats: Record<LookName, SolidMats>; geo: (file: string, node: string) => THREE.BufferGeometry; looks: ReturnType<typeof makeLooks>['looks']};
const Hall3D = React.createContext<Hall | null>(null);
const useHall = () => React.useContext(Hall3D)!;

const SHAPES = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const shape = (g: THREE.BufferGeometry) => {
	let out = SHAPES.get(g);
	if (!out) SHAPES.set(g, (out = readSolid(g)));
	return out;
};

const FLAT = ['noda', 'catR', 'betonR', 'corR', 'bataR', 'kayuR', 'batuR', 'kainR', 'permadaniR', 'spandekR', 'besiR'];
const useBuild = (): Hall => {
	const files = {dinding: useGlb(DINDING), atap: useGlb(ATAP), luar: useGlb(LUAR), isi: useGlb(ISI), pesta: useGlb(PESTA)} as Record<string, ReturnType<typeof useGlb>>;
	// a fixed list of hooks: the keys never change
	const skins = Object.fromEntries(Object.entries(SKINS).map(([k, url]) => [k, useSkin(url, true, !FLAT.includes(k))])) as Skins; // eslint-disable-line react-hooks/rules-of-hooks
	return useMemo(() => {
		const {u, looks} = makeLooks(skins);
		const mats = Object.fromEntries(Object.entries(looks).map(([k, l]) => [k, solidMats(l as SolidLook)])) as Record<LookName, SolidMats>;
		for (const {body} of [mats.kaca, mats.kacaJendela]) {
			body.transparent = true;
			body.opacity = 0.4;
			body.depthWrite = false;
		}
		return {u, looks, mats, geo: (file, node) => shape(geoOf(files[file], node))};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
};

type Side = 'depan' | 'potongan';
type PartProps = {file: string; node: string; look: LookName; ink?: boolean; cast?: boolean; receive?: boolean; side?: Side};

/** How far the hall is cut open: 0 = whole, 1 = cut view. */
const Potong = React.createContext(0);
const HALF = new WeakMap<THREE.Material, Partial<Record<Side, SolidMats>>>();
/**
 * A look for while the edge passes: `depan` stays left of it, `potongan` (what only the section shows) right of it.
 * The inside of the wall shows as brick, other parts as a darker self.
 */
const half = (look: SolidLook, solid: SolidMats, name: LookName, side: Side): SolidMats => {
	const known = HALF.get(solid.body) ?? {};
	HALF.set(solid.body, known);
	return (known[side] ??= (() => {
		const mats = solidMats({
			...look,
			key: `${look.key}-${side}`,
			side: THREE.DoubleSide,
			// what stands in front is cut away, not pushed back
			move: look.move?.replace(/if \(p\.x > uEdge\) p\.z = min\(p\.z, [-\d.]+\);/g, ''),
			cut: side === 'depan' ? 'vPos.x > uEdge' : 'vPos.x < uEdge',
			head: look.head?.includes(EDGE) ? look.head : `${look.head ?? ''}\n${EDGE}`,
			tone: `${look.tone ?? ''}\n${look.side === THREE.DoubleSide ? '' : `if (!gl_FrontFacing) tone = ${name === 'cat' ? 'vec3(0.4, 0.15, 0.085)' : 'tone * 0.55'};`}`,
		});
		mats.body.shadowSide = THREE.BackSide;
		for (const k of ['transparent', 'opacity', 'depthWrite'] as const) (mats.body as unknown as Record<string, unknown>)[k] = solid.body[k];
		return mats;
	})());
};

/** One node of a model. */
const Part: React.FC<PartProps> = ({file, node, look, ink = true, cast = true, receive = true, side}) => {
	const h = useHall();
	const open = React.useContext(Potong);
	if (side && open === (side === 'depan' ? 1 : 0)) return null;
	const geo = h.geo(file, node);
	const own = h.looks[look] as SolidLook;
	const mats = side && open > 0 && open < 1 ? half({...own, uniforms: {...own.uniforms, uEdge: h.u.edge}}, h.mats[look], look, side) : h.mats[look];
	return (
		<>
			<mesh geometry={geo} material={mats.body} customDepthMaterial={mats.shadow} castShadow={cast} receiveShadow={receive} frustumCulled={false} />
			{ink ? <mesh geometry={geo} material={mats.ink} frustumCulled={false} /> : null}
		</>
	);
};

/** Belongs to the front of the whole hall. */
const Front: React.FC<PartProps> = (p) => <Part {...p} side="depan" />;
/** Only the section shows it. */
const Cut: React.FC<PartProps> = (p) => <Part {...p} side="potongan" />;

// ---------------------------------------------------------------------------
// Repeated things
// ---------------------------------------------------------------------------

type Spot = {at: THREE.Matrix4; tint?: THREE.Color};
const fill = (mesh: THREE.InstancedMesh, spots: Spot[]) => {
	spots.forEach((s, i) => {
		mesh.setMatrixAt(i, s.at);
		if (s.tint) mesh.setColorAt(i, s.tint);
	});
	return mesh;
};
/** Ink for repeated things: as wide as elsewhere, wherever and however large each of them is. */
const MANY = new WeakMap<THREE.Material, THREE.Material>();
const inkMany = (look: SolidLook, solid: SolidMats) => {
	let out = MANY.get(solid.ink);
	if (!out) {
		out = solidInk(look);
		const [first, key] = [out.onBeforeCompile, out.customProgramCacheKey()];
		out.onBeforeCompile = (s, r) => {
			first(s, r);
			const plain = 'float far = -(modelViewMatrix * vec4(p, 1.0)).z;';
			if (!s.vertexShader.includes(plain)) throw new Error('ink shader changed');
			s.vertexShader = s.vertexShader.replace(plain, 'float far = max(-(modelViewMatrix * instanceMatrix * vec4(p, 1.0)).z, 0.0) / length(instanceMatrix[1].xyz);');
		};
		out.customProgramCacheKey = () => `${key}-many`;
		MANY.set(solid.ink, out);
	}
	return out;
};
const Many: React.FC<{file: string; node: string; look: LookName; spots: Spot[]; cast?: boolean}> = ({file, node, look, spots, cast = true}) => {
	const h = useHall();
	const geo = h.geo(file, node);
	const [body, ink] = useMemo(() => {
		const m = h.mats[look];
		const b = fill(new THREE.InstancedMesh(geo, m.body, spots.length), spots);
		const l = fill(new THREE.InstancedMesh(geo, inkMany(h.looks[look] as SolidLook, m), spots.length), spots.map(({at}) => ({at})));
		b.customDepthMaterial = m.shadow;
		b.receiveShadow = true;
		b.frustumCulled = l.frustumCulled = false;
		return [b, l];
	}, [h, geo, look, spots]);
	return (
		<>
			<primitive object={body} castShadow={cast} />
			<primitive object={ink} />
		</>
	);
};

/** Reads a `*-di` node: one triangle per flower or leaf, its corners told apart by `_part`. */
const planted = (g: THREE.BufferGeometry): Spot[] => {
	const [pos, part, state] = [g.getAttribute('position'), g.getAttribute('aPart'), g.getAttribute('aState')];
	const at = (i: number) => (g.index ? g.index.getX(i) : i);
	const out: Spot[] = [];
	const corner = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
	for (let i = 0; i < (g.index ? g.index.count : pos.count); i += 3) {
		for (let k = 0; k < 3; k++) corner[Math.round(part.getX(at(i + k)))].fromBufferAttribute(pos, at(i + k));
		const [o, tip, across] = corner;
		const y = tip.clone().sub(o);
		const x = across.clone().sub(o);
		const size = y.length();
		const z = x.clone().cross(y).divideScalar(size);
		const v = at(i);
		const tint = new THREE.Color(THINGS[Math.round(state.getY(v) * 32)]);
		const n = i / 3;
		tint.multiplyScalar(0.9 + 0.2 * ((n * 0.618) % 1)).multiplyScalar(1 - 0.5 * state.getZ(v));
		out.push({at: new THREE.Matrix4().makeBasis(x, y, z).setPosition(o), tint});
	}
	return out;
};
const FLOWERS = [['mawar', 'bunga'], ['krisan', 'bunga'], ['daun-bunga', 'daunBunga']] as const;
const Flowers: React.FC<{bed?: string}> = ({bed = ''}) => {
	const h = useHall();
	const spots = useMemo(() => FLOWERS.map(([node]) => planted(h.geo('pesta', `${node}-di${bed}`))), [h, bed]);
	return (
		<>
			{FLOWERS.map(([node, look], i) => (
				<Many key={node} file="pesta" node={node} look={look} spots={spots[i]} />
			))}
		</>
	);
};

const CHAIRS: Spot[] = [-4.6, -5.55, -6.5, -7.45, -8.4, -9.35].flatMap((z, r) =>
	[1.1, 1.7, 2.3, 2.9, 3.5, 4.1].flatMap((x, c) =>
		[-1, 1].map((s) => {
			const n = Math.sin(r * 12.9 + c * 78.2 + s * 37.7) * 43758.5453;
			const j = (k: number) => ((((n * k) % 1) + 1) % 1) - 0.5;
			return {
				at: new THREE.Matrix4().makeRotationY(j(1) * 0.09).setPosition(s * x + j(3) * 0.03, FL, z + j(7) * 0.05),
				tint: new THREE.Color().setScalar(0.97 + 0.06 * j(11)),
			};
		}),
	),
);
const LAMPS: Spot[] = [-3.4, -7.2, -10.6].map((z) => ({at: new THREE.Matrix4().makeTranslation(0, PLAFON_Y + 0.17, z)}));

// ---------------------------------------------------------------------------
// Exit door
// ---------------------------------------------------------------------------

export const ARAH = ['luar', 'dalam'] as const;
export const SOROT = ['none', 'pintu', 'palang'] as const;

const KF = 0.05; // kusen face
const LTH = 0.045; // leaf thickness
const LEAF_W = (EXIT.w - 2 * KF) / 2 - 0.004;

/** One leaf in leaf space: hinge edge x = 0, leaf along +x, outside face z = 0. */
const Leaf: React.FC<{panic: boolean; press: number}> = ({panic, press}) => (
	<>
		<Part file="luar" node="daun" look="daun" />
		<Part file="luar" node="kaca-daun" look="kaca" ink={false} cast={false} receive={false} />
		<Part file="luar" node="gagang" look="benda" />
		{panic ? (
			<>
				<Part file="luar" node="panik" look="benda" />
				<group position={[0, 0, press * 0.022]}>
					<Part file="luar" node="palang" look="palang" />
				</group>
			</>
		) : (
			<Part file="luar" node="gagang-dalam" look="benda" />
		)}
	</>
);

type ExitProps = {arah: (typeof ARAH)[number]; buka: number; press: number; busur: number; warna: string};
const ExitDoor: React.FC<ExitProps> = ({arah, buka, press, busur, warna}) => {
	const out = arah === 'luar';
	const s = out ? 1 : -1;
	const phi = smooth(clamp01(buka)) * (Math.PI / 2) * 0.95 * s;
	// pivot just proud of the face the leaves swing towards
	const px = out ? HW + 0.004 : XI - 0.004;
	const z = out ? -0.004 : 0.004 + LTH;
	const hz1 = EXIT.z1 - KF - 0.002;
	const hz0 = EXIT.z0 + KF + 0.002;
	const arcs = useMemo(() => {
		const mk = (hz: number, dir: number): V3[] =>
			Array.from({length: 33}, (_, i) => {
				const a = (i / 32) * (Math.PI / 2) * clamp01(busur);
				return [px + s * Math.sin(a) * LEAF_W, FL + 0.014, hz + dir * Math.cos(a) * LEAF_W];
			});
		return [mk(hz1, -1), mk(hz0, 1)];
	}, [busur, px, s, hz0, hz1]);
	return (
		<>
			<group position={[px, FL, hz1]} rotation={[0, Math.PI / 2 - phi, 0]}>
				<group position={[0, 0.004, z]}>
					<Leaf panic={out} press={press} />
				</group>
			</group>
			<group position={[px, FL, hz0]} rotation={[0, -Math.PI / 2 + phi, 0]} scale={[1, 1, -1]}>
				<group position={[0, 0.004, z]}>
					<Leaf panic={out} press={press} />
				</group>
			</group>
			{busur > 0.01 ? arcs.map((p, i) => <Line key={i} points={p} color={warna} lineWidth={3} dashed dashSize={0.08} gapSize={0.05} />) : null}
		</>
	);
};

// ---------------------------------------------------------------------------
// The hall
// ---------------------------------------------------------------------------

export type GedungAulaProps = {
	/** 0 = the whole hall, 1 = cut open at z = 0 so the room reads from the front. */
	potong?: number;
	/** 0 = windows shut, 1 = every window sash swung outwards. */
	jendela?: number;
	arah?: (typeof ARAH)[number];
	buka?: number;
	palangTekan?: number;
	sorot?: (typeof SOROT)[number];
	sorotWarna?: string;
	sorotK?: number;
	busur?: number;
	busurWarna?: string;
	lampu?: boolean;
	janur?: boolean;
};

export const GedungAula: React.FC<GedungAulaProps> = ({
	potong = 0,
	jendela = 0,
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
	const h = useBuild();
	const open = clamp01(potong);
	h.u.edge.value = open <= 0 ? 99 : open >= 1 ? -99 : 7.3 - 14.6 * open;
	h.u.jendela.value.set(...swing(jendela));
	h.u.lampu.value = lampu ? 1 : 0;
	h.u.pintu.value = sorot === 'pintu' ? clamp01(sorotK) : 0;
	h.u.palang.value = sorot === 'palang' ? clamp01(sorotK) : 0;
	h.u.warna.value.set(sorotWarna);
	return (
		<Hall3D.Provider value={h}>
			<Potong.Provider value={open}>
				{/* walls, floor, ceiling */}
				<Part file="dinding" node="cat" look="cat" />
				<Part file="dinding" node="beton" look="beton" />
				<Part file="dinding" node="granit" look="granit" ink={false} />
				<Part file="dinding" node="batu" look="batu" />
				<Part file="dinding" node="plafon" look="plafon" receive={false} />
				<Part file="dinding" node="roster" look="benda" />
				<Cut file="dinding" node="cor" look="cor" />
				<Cut file="dinding" node="bata" look="bata" />
				<Cut file="dinding" node="cor-struktur" look="cor" />
				<Cut file="dinding" node="tulangan" look="tulangan" />
				<Front file="dinding" node="cat-depan" look="cat" />
				<Front file="dinding" node="beton-depan" look="beton" />
				<Front file="dinding" node="granit-depan" look="granit" />
				<Front file="dinding" node="batu-depan" look="batu" />
				<Front file="dinding" node="plafon-depan" look="plafon" receive={false} />
				<Front file="dinding" node="roster-depan" look="benda" />
				{/* roof */}
				<Part file="atap" node="spandek" look="spandek" receive={false} />
				<Part file="atap" node="benda-atap" look="benda" />
				<Part file="atap" node="besi" look="besi" />
				<Part file="atap" node="baut" look="benda" cast={false} />
				<Part file="atap" node="rangka-plafon" look="benda" />
				<Part file="atap" node="papan" look="papan" />
				<Part file="atap" node="talang" look="talang" />
				<Front file="atap" node="spandek-depan" look="spandek" receive={false} />
				<Front file="atap" node="benda-atap-depan" look="benda" cast={false} />
				<Front file="atap" node="besi-depan" look="besi" />
				<Front file="atap" node="papan-depan" look="papan" />
				<Front file="atap" node="talang-depan" look="talang" />
				{/* windows, doors, fittings */}
				<Part file="luar" node="kusen" look="kayu" />
				<Part file="luar" node="kaca" look="kaca" ink={false} cast={false} receive={false} />
				<Part file="luar" node="jendela" look="jendela" />
				<Part file="luar" node="kaca-jendela" look="kacaJendela" ink={false} cast={false} receive={false} />
				<Part file="luar" node="alat-jendela" look="alatJendela" />
				<Part file="luar" node="benda-luar" look="benda" />
				<Part file="luar" node="tanda" look="benda" />
				<Front file="luar" node="kusen-depan" look="kayu" />
				<Front file="luar" node="kaca-depan" look="kaca" ink={false} cast={false} receive={false} />
				<Front file="luar" node="jendela-depan" look="jendela" />
				<Front file="luar" node="kaca-jendela-depan" look="kacaJendela" ink={false} cast={false} receive={false} />
				<Front file="luar" node="alat-jendela-depan" look="alatJendela" />
				<Front file="luar" node="benda-depan" look="benda" />
				<ExitDoor arah={arah} buka={buka} press={clamp01(palangTekan)} busur={busur} warna={busurWarna} />
				{/* the room */}
				<Part file="isi" node="lambri" look="kayu" />
				<Part file="isi" node="kain" look="kain" />
				<Part file="isi" node="benda-isi" look="benda" />
				<Part file="isi" node="karpet" look="karpet" cast={false} />
				<Front file="isi" node="lambri-depan" look="kayu" />
				<Front file="isi" node="kain-depan" look="kain" />
				<Front file="isi" node="benda-isi-depan" look="benda" />
				<Many file="isi" node="kursi" look="kain" spots={CHAIRS} />
				<Many file="isi" node="lampu-gantung" look="benda" spots={LAMPS} cast={false} />
				{/* the wedding */}
				<Part file="pesta" node="panggung" look="panggung" />
				<Part file="pesta" node="kain-panggung" look="kain" />
				<Part file="pesta" node="karpet-panggung" look="karpet" />
				<Flowers />
				{janur ? (
					<>
						<Part file="pesta" node="janur" look="janur" />
						<Front file="pesta" node="janur-depan" look="janur" />
						<group position={[HW + 3.2, 0, EXIT.z0 - 2.4]} rotation={[0, Math.PI / 2 - 0.35, 0]}>
							<Part file="pesta" node="papan-bunga" look="benda" />
							<Part file="pesta" node="kain-papan" look="kain" />
							<Flowers bed="-luar" />
						</group>
					</>
				) : null}
				{lampu ? [-2.2, -6.6, -11].map((z) => <pointLight key={z} position={[0, PLAFON_Y - 0.9, z]} color="#FFE6B8" intensity={4.2} distance={11} decay={1.4} />) : null}
			</Potong.Provider>
		</Hall3D.Provider>
	);
};
