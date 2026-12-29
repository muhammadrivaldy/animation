/**
 * One material for everything built in the desa: a texture array with all painted surfaces and a table that says, per
 * vertex, which surface, colour and shine a piece has (bahan.json). Soft toon light, relief, baked shade and ink are the
 * same as animation-bank's lib/solid, so desa assets sit next to the approved ones.
 */
import {use, useMemo} from 'react';
import * as THREE from 'three';
import {INK} from '../blender-pilot/kit/lib/ToonMaterial';
import {patch, softRamp, swap, type Uniforms} from '../blender-pilot/plantKit';
import table from './bahan.json';
import {gambar} from './model';

/** place of the soft stains in the texture array */
export const NODA = table.kulit.indexOf('noda').toFixed(1);


type Bahan = {kulit: number; warna: string; tile: number[]; rough: number; shine: number; mirror: number; vary: number; splash: number; grid: number; moss: number; sway: number; bening: number};
export type BahanName = keyof typeof table.bahan;
/** Other colours for some materials, e.g. {dinding: '#E3A5B3'}. */
export type Warna = Partial<Record<BahanName, string>>;
const NAMES = Object.keys(table.bahan) as BahanName[];

// ---------------------------------------------------------------------------
// Surfaces
// ---------------------------------------------------------------------------

const SIZE = 1024;
const pixels = async (name: string) => {
	const blob = await (await fetch(gambar(name))).blob();
	const bmp = await createImageBitmap(blob, {colorSpaceConversion: 'none', imageOrientation: 'flipY'});
	const c = new OffscreenCanvas(SIZE, SIZE);
	const x = c.getContext('2d', {willReadFrequently: true})!;
	x.drawImage(bmp, 0, 0, SIZE, SIZE);
	return x.getImageData(0, 0, SIZE, SIZE).data;
};
const stack = async (suffix: string, color: boolean) => {
	const all = await Promise.all(table.kulit.map((k) => pixels(k + suffix)));
	const data = new Uint8Array(SIZE * SIZE * 4 * all.length);
	all.forEach((d, i) => data.set(d, i * SIZE * SIZE * 4));
	const tex = new THREE.DataArrayTexture(data, SIZE, SIZE, all.length);
	tex.format = THREE.RGBAFormat;
	tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.minFilter = THREE.LinearMipmapLinearFilter;
	tex.magFilter = THREE.LinearFilter;
	tex.generateMipmaps = true;
	tex.anisotropy = 8;
	tex.needsUpdate = true;
	return tex;
};
let skins: Promise<{color: THREE.DataArrayTexture; relief: THREE.DataArrayTexture}> | null = null;
export const useKulit = () => use((skins ??= Promise.all([stack('', true), stack('-relief', false)]).then(([color, relief]) => ({color, relief}))));

/** The material table as a texture, one column per material. */
const tableTexture = (warna: Warna) => {
	const w = NAMES.length;
	const data = new Float32Array(w * 4 * 4);
	NAMES.forEach((n, i) => {
		const b = table.bahan[n] as Bahan;
		const c = new THREE.Color(warna[n] ?? b.warna);
		data.set([c.r, c.g, c.b, b.kulit], i * 4);
		data.set([b.tile[0], b.tile[1], b.rough, b.vary], (w + i) * 4);
		data.set([b.shine, b.mirror, b.splash, b.grid], (2 * w + i) * 4);
		data.set([b.moss, b.sway, b.bening, 0], (3 * w + i) * 4);
	});
	const t = new THREE.DataTexture(data, w, 4, THREE.RGBAFormat, THREE.FloatType);
	t.needsUpdate = true;
	return t;
};

// ---------------------------------------------------------------------------
// Shaders
// ---------------------------------------------------------------------------

/** Shared by everything in a scene: seconds, and how strong the wind is. */
export const ANGIN = {uT: {value: 0}, uAngin: {value: 0.6}};
export type Potong = {value: THREE.Vector4};

const VERT = /* glsl */ `
attribute vec4 aState;
attribute vec4 aOut;
attribute float aKind;
uniform sampler2D uBahan;
uniform float uT;
uniform float uAngin;
varying vec3 vPos;
/** cloth and leaves move; the lower edge and what is far from its line moves most */
vec3 swing(vec3 p, float kind) {
	float s = texelFetch(uBahan, ivec2(int(kind + 0.5), 3), 0).g * uAngin;
	if (s <= 0.0) return p;
	float w = s * (aState.z > 0.0 ? aState.z : 0.35);
	vec3 q = p;
	#ifdef USE_INSTANCING
	q += instanceMatrix[3].xyz * 0.35;
	#endif
	return p + w * 0.05 * vec3(sin(uT * 2.1 + q.x * 3.1 + q.y * 2.0), 0.35 * sin(uT * 2.7 + q.x * 4.0), sin(uT * 2.6 + q.x * 2.3 + q.y * 3.4 + q.z));
}`;

export const kindOf = 'aKind';

export type BahanOpts = {warna?: Warna; potong?: Potong; key?: string};

/** GLSL that turns surface data into a lit colour; the land uses it too. */
export const LIGHT = /* glsl */ `
vec3 leanBy(vec3 n, vec3 pos, vec2 metres, vec2 slope) {
	vec3 q0 = dFdx(pos);
	vec3 q1 = dFdy(pos);
	vec2 s0 = dFdx(metres);
	vec2 s1 = dFdy(metres);
	vec3 a = cross(q1, n);
	vec3 b = cross(n, q0);
	vec3 T = a * s0.x + b * s1.x;
	vec3 B = a * s0.y + b * s1.y;
	float d = max(dot(T, T), dot(B, B));
	return d == 0.0 ? n : normalize(n + (T * slope.x + B * slope.y) * inversesqrt(d));
}
vec3 surroundings(vec3 r) {
	vec3 sky = mix(vec3(0.86, 0.88, 0.84), vec3(0.34, 0.55, 0.72), smoothstep(0.02, 0.75, r.y));
	return mix(vec3(0.2, 0.19, 0.13), sky, smoothstep(-0.12, 0.06, r.y));
}`;
/** needs: tone, vAir, gShine, gMirror */
export const LIT = /* glsl */ `
vec3 eye = normalize(vViewPosition);
vec3 sun = directionalLights[0].direction;
outgoingLight *= 0.62 + 0.62 * max(dot(normal, normalize(vec3(-0.5, 0.6, 0.62))), 0.0);
outgoingLight *= 1.0 + 0.5 * max(-inverseTransformDirection(normal, viewMatrix).y, 0.0);
float edge = pow(1.0 - max(dot(normal, eye), 0.0), 3.0);
float mirror = gMirror * (0.55 + 0.45 * edge) * (0.35 + 0.65 * vAir);
vec3 seen = surroundings(inverseTransformDirection(reflect(-eye, normal), viewMatrix));
outgoingLight = mix(outgoingLight, seen * (0.35 + 0.65 * smoothstep(0.0, 0.6, dot(tone, vec3(0.5)))), clamp(mirror, 0.0, 1.0));
float shine = max(dot(normal, normalize(sun + eye)), 0.0);
outgoingLight += vec3(1.0, 0.98, 0.92) * gShine * vAir * smoothstep(0.9, 1.0, shine);
`;

/** Glass thins its colour out over the samples of a pixel; the picture itself stays solid, also on a see-through canvas. */
const TETAP = {blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor} as const;

const bodyMaterial = (u: Uniforms, cut: boolean) =>
	patch(new THREE.MeshToonMaterial({alphaToCoverage: true, ...TETAP, shadowSide: THREE.DoubleSide, color: '#FFFFFF', gradientMap: softRamp(), side: cut ? THREE.DoubleSide : THREE.FrontSide}), `desa-${cut}`, u, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', `#include <common>${VERT}\nvarying vec4 vState;\nvarying float vKind;\nvarying vec2 vMetres;`);
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', `vKind = ${kindOf};\nvec3 transformed = swing(position, vKind);\nvState = aState; vPos = position;\nvMetres = uv;`);
		s.fragmentShader = swap(
			s.fragmentShader,
			'common',
			/* glsl */ `#include <common>
			precision highp sampler2DArray;
			uniform sampler2DArray uKulit;
			uniform sampler2DArray uRelief;
			uniform sampler2D uBahan;
			${cut ? 'uniform vec4 uPotong;' : ''}
			varying vec4 vState;
			varying float vKind;
			varying vec2 vMetres;
			varying vec3 vPos;
			vec3 bump;
			vec3 tone;
			float vAir;
			float gShine;
			float gMirror;
			vec4 b1;
			${LIGHT}`,
		);
		s.fragmentShader = swap(
			s.fragmentShader,
			'map_fragment',
			/* glsl */ `
			${cut ? 'if (dot(vPos, uPotong.xyz) > uPotong.w) discard;' : ''}
			ivec2 at = ivec2(int(vKind + 0.5), 0);
			vec4 b0 = texelFetch(uBahan, at, 0);
			b1 = texelFetch(uBahan, at + ivec2(0, 1), 0);
			vec4 b2 = texelFetch(uBahan, at + ivec2(0, 2), 0);
			vec4 b3 = texelFetch(uBahan, at + ivec2(0, 3), 0);
			vAir = vState.x;
			vec2 st = vMetres / b1.xy;
			vec3 mean = max(textureLod(uKulit, vec3(0.5, 0.5, b0.a), 12.0).rgb, vec3(0.02));
			vec3 skin = texture(uKulit, vec3(st, b0.a)).rgb / mean;
			bump = texture(uRelief, vec3(st, b0.a)).xyz;
			// soft stains and broad light and dark, so no tile shows
			vec3 cloud = texture(uRelief, vec3(vec2(vPos.x + vPos.y * 0.7, vPos.z - vPos.y * 0.7) * 0.13, ${NODA})).rgb;
			vec3 blot = texture(uRelief, vec3(vec2(vPos.x + vPos.y * 0.62, vPos.z + vPos.y * 0.78) * 0.43, ${NODA})).rgb;
			float patchy = blot.r;
			float fine = blot.b * 0.5 + cloud.g * 0.5;
			tone = b0.rgb * skin;
			float own = vState.y - 0.5;
			tone *= 1.0 + 2.0 * b1.w * own;
			tone = mix(tone, tone * vec3(1.12, 0.98, 0.84), b1.w * 2.5 * fract(vState.y * 7.3));
			gShine = b2.x;
			gMirror = b2.y;
			if (b2.w > 0.0) {
				// floor tiles: joints, and every tile a little different
				vec2 cell = vMetres / b2.w;
				vec2 off = abs(fract(cell) - 0.5) * b2.w;
				float px = length(fwidth(vMetres));
				float joint = b2.w * 0.5 - max(off.x, off.y);
				float each = fract(sin(dot(floor(cell), vec2(12.9, 78.2))) * 4375.5);
				tone *= 0.95 + 0.1 * each;
				float line = (1.0 - smoothstep(0.0015, 0.0035 + px, joint)) * min(1.0, 0.008 / px);
				tone = mix(tone, vec3(0.22, 0.2, 0.17), line * 0.7);
				gShine *= 1.0 - line; gMirror *= 1.0 - line;
			}
			vec3 earth = vec3(0.24, 0.17, 0.105);
			tone = mix(tone, earth * (0.7 + 0.6 * patchy), (b3.y > 0.0 ? 0.0 : vState.z) * (0.35 + 0.4 * fine));
			if (b2.z > 0.0) {
				// earth splashed up by the rain, a green tide line, thin runs down the wall
				float h = vPos.y;
				float splash = 1.0 - smoothstep(0.0, 0.22 + 0.55 * patchy, h);
				tone = mix(tone, earth * 1.15, splash * (0.25 + 0.5 * fine) * b2.z * 0.75);
				float algae = (1.0 - smoothstep(0.05, 0.5 + 0.4 * patchy, h)) * smoothstep(0.45, 0.75, fine);
				tone = mix(tone, vec3(0.13, 0.15, 0.07), algae * 0.4 * b2.z);
				float runs = texture(uRelief, vec3((vPos.x + vPos.z) * 0.8, h * 0.05, ${NODA})).g;
				tone *= 1.0 - 0.07 * b2.z * smoothstep(0.52, 0.8, runs);
				tone *= 1.0 - 0.05 * b2.z * smoothstep(0.45, 0.7, patchy);
			}
			if (b3.x > 0.0) {
				float m = smoothstep(0.5, 0.78, patchy * 0.6 + fine * 0.4) * b3.x;
				tone = mix(tone, vec3(0.1, 0.115, 0.055), min(m, 1.0) * 0.55 * (0.4 + 0.6 * bump.z));
				tone = mix(tone, vec3(0.055, 0.05, 0.045), min(1.0, b3.x) * 0.34 * smoothstep(0.45, 0.8, cloud.r));
			}
			tone *= 0.88 + 0.24 * cloud.r;
			tone *= mix(vec3(0.36, 0.36, 0.4), vec3(1.0), vAir);
			diffuseColor.rgb = tone;
			diffuseColor.a = 1.0 - b3.z;`,
		);
		s.fragmentShader = swap(
			s.fragmentShader,
			'normal_fragment_maps',
			`#include <normal_fragment_maps>
			normal = leanBy(normal, -vViewPosition, vMetres, (bump.xy * 2.0 - 1.0) * b1.z);`,
		);
		s.fragmentShader = swap(
			s.fragmentShader,
			'opaque_fragment',
			/* glsl */ `${LIT}
			${cut ? 'if (!gl_FrontFacing) outgoingLight = b0.rgb * 0.45 + vec3(0.09, 0.075, 0.06) + 0.1 * (bump.z - 0.5);' : ''}
			#include <opaque_fragment>`,
		);
	});

const inkMaterial = (u: Uniforms, cut: boolean, width: number) =>
	patch(new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide}), `desa-ink-${cut}-${width}`, u, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', `#include <common>${VERT}`);
		s.vertexShader = swap(
			s.vertexShader,
			'begin_vertex',
			/* glsl */ `vPos = position;
			vec3 transformed = swing(position, ${kindOf});
			vec4 seen = vec4(transformed, 1.0);
			#ifdef USE_INSTANCING
			seen = instanceMatrix * seen;
			#endif
			float far = -(modelViewMatrix * seen).z;
			transformed += aOut.xyz * 2.0 * min(aState.w * 0.02, far * ${width});`,
		);
		s.vertexShader = swap(s.vertexShader, 'project_vertex', `#include <project_vertex>
		// leaves: the dark copy lies behind its neighbours, so a line is left only around the crown and its gaps
		if (texelFetch(uBahan, ivec2(int(${kindOf} + 0.5), 3), 0).g > 0.0) {
			vec4 behind = projectionMatrix * vec4(mvPosition.xyz * (1.0 + 0.4 / length(mvPosition.xyz)), 1.0);
			gl_Position.z = behind.z / behind.w * gl_Position.w;
		}
		if (aState.w <= 0.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);`);
		if (cut)
			s.fragmentShader = swap(swap(s.fragmentShader, 'common', '#include <common>\nuniform vec4 uPotong;\nvarying vec3 vPos;'), 'clipping_planes_fragment', 'if (dot(vPos, uPotong.xyz) > uPotong.w) discard;\n#include <clipping_planes_fragment>');
	});

const shadowMaterial = (u: Uniforms, cut: boolean) =>
	patch(new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}), `desa-shadow-${cut}`, u, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', `#include <common>${VERT}`);
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', `vPos = position;\nvec3 transformed = swing(position, ${kindOf});`);
		// sunlight goes through glass
		s.vertexShader = swap(s.vertexShader, 'project_vertex', `#include <project_vertex>\nif (texelFetch(uBahan, ivec2(int(${kindOf} + 0.5), 3), 0).b > 0.0) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);`);
		if (cut)
			s.fragmentShader = swap(swap(s.fragmentShader, 'common', '#include <common>\nuniform vec4 uPotong;\nvarying vec3 vPos;'), 'clipping_planes_fragment', 'if (dot(vPos, uPotong.xyz) > uPotong.w) discard;\n#include <clipping_planes_fragment>');
	});

export type Mats = {body: THREE.Material; ink: THREE.Material; shadow: THREE.Material};
const made = new Map<string, Mats>();
/** Materials for one set of colours; the same colours share one material, a section cut gets its own. */
export const useBahan = ({warna = {}, potong}: BahanOpts = {}): Mats => {
	const k = useKulit();
	const key = JSON.stringify(warna);
	return useMemo(() => {
		const hit = !potong && made.get(key);
		if (hit) return hit;
		const u: Uniforms = {uKulit: {value: k.color}, uRelief: {value: k.relief}, uBahan: {value: tableTexture(JSON.parse(key) as Warna)}, ...ANGIN, ...(potong ? {uPotong: potong} : {})};
		const m = {body: bodyMaterial(u, !!potong), ink: inkMaterial(u, !!potong, 0.0011), shadow: shadowMaterial(u, !!potong)};
		if (!potong) made.set(key, m);
		return m;
	}, [k, key, potong]);
};
