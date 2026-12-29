/**
 * Shared by every Blender plant: wind, toon light, bark, leaves and ink. The models come from source/<plant>.py and
 * their data layout is described in source/plant.py. Each plant's component only adds what is special about it.
 */
import React, {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {INK} from './kit/lib/ToonMaterial';

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const easeOutBack = (x: number) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);

type RGB = [number, number, number];
/** A number as GLSL wants it, always with a decimal point. */
export const num = (x: number) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
export const vec = (c: RGB) => `vec3(${c.map(num).join(', ')})`;

// ---------------------------------------------------------------------------
// Wind
// ---------------------------------------------------------------------------

/**
 * One wind for a whole plant: `shift(p)` says how far the point p moves, in the shaders and (as `at`) for React.
 * Everything that hangs together must use the same field, or twigs, leaves and shadows come apart.
 */
export type Field = {key: string; glsl: string; uniforms: Uniforms & {uT: {value: number}; uWind: {value: number}}; at: (p: THREE.Vector3, t: number, wind: number) => RGB};

type Gust = {
	/** height where the plant starts to lean, and its top */
	high: [number, number];
	/** distance from the trunk where branches start to move, and the crown's edge */
	outer: [number, number];
	lean: number;
	limb: number;
	/** what stands or lies on the ground stays put: branch movement fades in between these heights */
	ground?: [number, number];
	/** extra uniforms, and GLSL for a displacement that is always there (a vec3 expression of p) */
	uniforms?: Uniforms;
	also?: string;
};
export const windField = (key: string, g: Gust): Field => ({
	key,
	// fresh copies: two plants of one kind must not share their state
	uniforms: {uT: {value: 0}, uWind: {value: 0}, ...Object.fromEntries(Object.entries(g.uniforms ?? {}).map(([n, u]) => [n, {...u}]))},
	glsl: /* glsl */ `
uniform float uT;
uniform float uWind;
${Object.keys(g.uniforms ?? {}).map((n) => `uniform float ${n};`).join('\n')}
vec3 shift(vec3 p) {
	float high = smoothstep(${num(g.high[0])}, ${num(g.high[1])}, p.y);
	float outer = smoothstep(${num(g.outer[0])}, ${num(g.outer[1])}, length(p.xz));
	vec3 lean = vec3(sin(uT * 0.8 + 0.6), 0.0, 0.5 * sin(uT * 0.63 + 1.0)) * ${num(g.lean)} * high * high;
	vec3 limb = vec3(sin(uT * 1.5 + p.x * 0.9 + p.y * 0.7), 0.7 * sin(uT * 1.9 + p.x * 1.1 - p.z * 1.3), sin(uT * 1.3 + p.z * 1.2)) * ${num(g.limb)} * outer${g.ground ? ` * smoothstep(${num(g.ground[0])}, ${num(g.ground[1])}, p.y)` : ''};
	return uWind * (lean + limb)${g.also ? ` + ${g.also}` : ''};
}`,
	at: (p, t, wind) => {
		const ss = THREE.MathUtils.smoothstep;
		const high = ss(p.y, ...g.high);
		const a = g.lean * high * high;
		const b = g.limb * ss(Math.hypot(p.x, p.z), ...g.outer) * (g.ground ? ss(p.y, ...g.ground) : 1);
		return [
			wind * (Math.sin(t * 0.8 + 0.6) * a + Math.sin(t * 1.5 + p.x * 0.9 + p.y * 0.7) * b),
			wind * 0.7 * Math.sin(t * 1.9 + p.x * 1.1 - p.z * 1.3) * b,
			wind * (0.5 * Math.sin(t * 0.63 + 1) * a + Math.sin(t * 1.3 + p.z * 1.2) * b),
		];
	},
});

// ---------------------------------------------------------------------------
// Light
// ---------------------------------------------------------------------------

/** Three light steps like the kit's toon look, but eased into each other so round, rough shapes read as solid. */
let ramp: THREE.DataTexture | null = null;
export const softRamp = () => {
	if (ramp) return ramp;
	const n = 256;
	const data = new Uint8Array(n);
	const s = THREE.MathUtils.smoothstep;
	for (let i = 0; i < n; i++) {
		const facing = (i / (n - 1)) * 2 - 1;
		data[i] = 255 * (0.16 + 0.34 * s(facing, -0.12, 0.3) + 0.3 * s(facing, 0.25, 0.65) + 0.2 * s(facing, 0.6, 1));
	}
	ramp = new THREE.DataTexture(data, n, 1, THREE.RedFormat);
	ramp.minFilter = ramp.magFilter = THREE.LinearFilter;
	ramp.needsUpdate = true;
	return ramp;
};

type Shader = Parameters<THREE.Material['onBeforeCompile']>[0];
export type Uniforms = Record<string, {value: unknown}>;
export const patch = <T extends THREE.Material>(m: T, key: string, uniforms: Uniforms, edit: (s: Shader) => void) => {
	m.onBeforeCompile = (s) => {
		Object.assign(s.uniforms, uniforms);
		edit(s);
	};
	m.customProgramCacheKey = () => `pohon-mangga-${key}`;
	return m;
};
export const swap = (code: string, chunk: string, by: string) => {
	if (!code.includes(`#include <${chunk}>`)) throw new Error(`shader chunk missing: ${chunk}`);
	return code.replace(`#include <${chunk}>`, by);
};

/** Skylight from the upper left, so the shaded side still shows its shape. */
export const SKYLIGHT = /* glsl */ `outgoingLight *= 0.62 + 0.62 * max(dot(normal, normalize(vec3(-0.5, 0.6, 0.62))), 0.0);
			#include <opaque_fragment>`;

/** Extra GLSL a plant may add to its solid parts. `grow` may change `vec3 p` before the wind; `hide` drops a vertex. */
export type Parts = {key?: string; head?: string; grow?: string; hide?: string; tone?: string};
const grown = (parts: Parts) => `vec3 p = position;\n${parts.grow ?? ''}`;
const project = (parts: Parts) => /* glsl */ `
vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
gl_Position = projectionMatrix * mvPosition;
${parts.hide ? `if (${parts.hide}) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);` : ''}`;

// ---------------------------------------------------------------------------
// Wood
// ---------------------------------------------------------------------------

export type BarkLook = {
	/** metres one painted tile covers: around, along */
	tile: [number, number];
	/** colour of the thinnest and thicker young twigs, and the radii they belong to */
	twig: [RGB, RGB];
	twigR: [number, number];
	/** from smooth young wood to full bark, by radius */
	oldR: [number, number];
	lichen: RGB;
	dirt: RGB;
	tint: RGB;
};

const woodHead = (f: Field, parts: Parts, surface = true) => /* glsl */ `#include <common>
${f.glsl}
attribute vec2 aRadii;
attribute vec3 aState;
${parts.head ?? ''}
${surface ? `attribute vec2 aRingA;
attribute vec2 aRingB;
attribute float aShare;
varying vec2 vRingA;
varying vec2 vRingB;
varying vec3 vRadii;
varying vec3 vState;` : ''}`;

/** Unpacks the wood data written by plant.py (`wood_uvs`): Blender's v runs up, glTF's down. */
export const readWood = (src: THREE.BufferGeometry) => {
	const wood = src.clone();
	const up = (name: string) => {
		const uv = wood.getAttribute(name);
		const out = new Float32Array(uv.count * 2);
		for (let i = 0; i < uv.count; i++) out.set([uv.getX(i), 1 - uv.getY(i)], i * 2);
		return new THREE.BufferAttribute(out, 2);
	};
	wood.setAttribute('aRingA', up('uv'));
	wood.setAttribute('aRingB', up('uv1'));
	wood.setAttribute('aRadii', up('uv2'));
	const share = wood.getAttribute('uv3');
	wood.setAttribute('aShare', new THREE.BufferAttribute(Float32Array.from({length: share.count}, (_, i) => share.getX(i)), 1));
	wood.setAttribute('aState', readState(wood));
	for (const n of ['uv', 'uv1', 'uv2', 'uv3', 'color']) wood.deleteAttribute(n);
	return wood;
};
/** The vertex colour as plain data: open air, then two values whose meaning depends on the part. */
export const readState = (g: THREE.BufferGeometry) => {
	const c = g.getAttribute('color');
	return new THREE.BufferAttribute(Float32Array.from({length: c.count * 3}, (_, i) => c.getComponent(Math.floor(i / 3), i % 3)), 3);
};

const barkHead = (tile: [number, number]) => /* glsl */ `#include <lights_toon_pars_fragment>
uniform sampler2D uBark;
uniform sampler2D uRelief;
varying vec2 vRingA;
varying vec2 vRingB;
varying vec3 vRadii;
varying vec3 vState;
vec3 barkTone;
vec4 barkRelief; // slope around, slope along, height
// The tile repeats a whole number of times around a branch (1, 2, 4 …), fading between counts as it tapers,
// so plates keep their real size from trunk to twig and never show a seam.
void barkAt(vec2 ring, float radius, out vec3 tone, out vec4 relief) {
	float turns = log2(max(6.28318 * radius / ${tile[0].toFixed(3)}, 1.0));
	float n = exp2(floor(turns));
	float k = fract(turns);
	vec2 along = vec2(1.0, 1.0 / ${tile[1].toFixed(3)});
	vec2 dx = dFdx(ring);
	vec2 dy = dFdy(ring);
	vec2 s1 = vec2(n, along.y);
	vec2 s2 = vec2(n * 2.0, along.y * 1.3);
	tone = mix(textureGrad(uBark, ring * s1, dx * s1, dy * s1).rgb, textureGrad(uBark, ring * s2, dx * s2, dy * s2).rgb, k);
	vec3 r = mix(textureGrad(uRelief, ring * s1, dx * s1, dy * s1).rgb, textureGrad(uRelief, ring * s2, dx * s2, dy * s2).rgb, k);
	relief = vec4(r.xy * 2.0 - 1.0, r.z, 1.0);
}
vec3 roughen(vec3 n, vec2 metres, vec2 slope) {
	vec3 q0 = dFdx(-vViewPosition);
	vec3 q1 = dFdy(-vViewPosition);
	vec2 s0 = dFdx(metres);
	vec2 s1 = dFdy(metres);
	vec3 a = cross(q1, n);
	vec3 b = cross(n, q0);
	vec3 T = a * s0.x + b * s1.x;
	vec3 B = a * s0.y + b * s1.y;
	float d = max(dot(T, T), dot(B, B));
	return d == 0.0 ? n : normalize(n + (T * slope.x + B * slope.y) * inversesqrt(d));
}`;

export const woodMaterial = (f: Field, bark: THREE.Texture, relief: THREE.Texture, look: BarkLook, parts: Parts = {}) =>
	patch(new THREE.MeshToonMaterial({color: '#FFFFFF', gradientMap: softRamp()}), `${f.key}-wood-${parts.key ?? ''}`, {...f.uniforms, uBark: {value: bark}, uRelief: {value: relief}}, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', woodHead(f, parts));
		s.vertexShader = swap(
			s.vertexShader,
			'begin_vertex',
			`${grown(parts)}
			vec3 transformed = p + shift(p);
			vRingA = aRingA; vRingB = aRingB; vRadii = vec3(aRadii, aShare); vState = aState;`,
		);
		s.vertexShader = swap(s.vertexShader, 'project_vertex', project(parts));
		s.fragmentShader = swap(s.fragmentShader, 'lights_toon_pars_fragment', barkHead(look.tile));
		s.fragmentShader = swap(
			s.fragmentShader,
			'map_fragment',
			/* glsl */ `
			vec3 toneB; vec4 reliefB;
			barkAt(vRingA, vRadii.x, barkTone, barkRelief);
			barkAt(vRingB, vRadii.y, toneB, reliefB);
			// where two branches meet, the rougher surface wins instead of a plain cross-fade
			float share = smoothstep(0.32, 0.68, vRadii.z + (reliefB.z - barkRelief.z) * 0.35 * step(0.02, vRadii.z));
			barkTone = mix(barkTone, toneB, share);
			barkRelief = mix(barkRelief, reliefB, share);
			float thick = mix(vRadii.x, vRadii.y, share);
			float old = smoothstep(${num(look.oldR[0])}, ${num(look.oldR[1])}, thick); // young wood is smooth and greenish
			barkTone = mix(mix(${vec(look.twig[0])}, ${vec(look.twig[1])}, smoothstep(${num(look.twigR[0])}, ${num(look.twigR[1])}, thick)) * (0.8 + 0.4 * barkRelief.z), barkTone, 0.15 + 0.85 * old);
			barkRelief.xy *= 0.25 + 0.75 * old;
			// lichen sits on the plate tops, in patches; soil stains the foot
			float speck = texture2D(uRelief, vRingA * vec2(3.0, 2.3) + 0.37).z;
			float lichen = smoothstep(0.64, 0.8, vState.y + (speck - 0.5) * 0.6) * smoothstep(0.3, 0.6, barkRelief.z) * old;
			barkTone = mix(barkTone, ${vec(look.lichen)}, lichen * 0.55);
			barkTone = mix(barkTone, ${vec(look.dirt)}, vState.z * 0.6);
			barkTone *= ${vec(look.tint)};
			${parts.tone ?? ''}
			barkTone *= mix(0.42, 1.0, vState.x);
			diffuseColor.rgb = barkTone;`,
		);
		s.fragmentShader = swap(
			s.fragmentShader,
			'normal_fragment_maps',
			`#include <normal_fragment_maps>
			normal = normalize(mix(
				roughen(normal, vec2(vRingA.x * 6.28318 * vRadii.x, vRingA.y), barkRelief.xy),
				roughen(normal, vec2(vRingB.x * 6.28318 * vRadii.y, vRingB.y), barkRelief.xy),
				share));`,
		);
		// skylight from the upper left keeps the relief readable on the shaded side
		s.fragmentShader = swap(
			s.fragmentShader,
			'opaque_fragment',
			SKYLIGHT,
		);
	});

/** Ink: the wood grown along its normals and seen from inside; thinner on twigs. */
export const woodInk = (f: Field, parts: Parts = {}, width = 0.0065) =>
	patch(new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide}), `${f.key}-wood-ink-${parts.key ?? ''}`, f.uniforms, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', woodHead(f, parts, false));
		s.vertexShader = swap(s.vertexShader, 'project_vertex', project(parts));
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', `${grown(parts)}\nvec3 transformed = p + shift(p) + normal * min(${num(width)}, 0.001 + aRadii.x * 0.14);`);
	});

export const woodShadow = (f: Field, parts: Parts = {}) =>
	patch(new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}), `${f.key}-wood-shadow-${parts.key ?? ''}`, f.uniforms, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', woodHead(f, parts, false));
		s.vertexShader = swap(s.vertexShader, 'project_vertex', project(parts));
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', `${grown(parts)}\nvec3 transformed = p + shift(p);`);
	});

// ---------------------------------------------------------------------------
// Leaves
// ---------------------------------------------------------------------------

export type LeafLook = {
	/** rows of the leaf atlas (always 2 columns) */
	rows: number;
	/** set when one instance is a twig with several leaves: how many of the first skins its leaves share out */
	sprig?: number;
	/** GLSL condition that drops an instance; aGroup is its group */
	hide?: string;
	under?: RGB;
	shade?: RGB;
	/** how strongly a leaf is lit as part of its mass instead of on its own */
	mass?: number;
	wax?: number;
};

/** Reads one leaf (or leafy twig) per triangle, as written by plant.py `leaf_frames`, into instances of `blade`. */
export const readLeaves = (src: THREE.BufferGeometry, blade: THREE.BufferGeometry) => {
	const at = src.getAttribute('position');
	const nor = src.getAttribute('normal');
	const col = src.getAttribute('color');
	const uv = src.getAttribute('uv');
	const index = src.index!;
	const n = index.count / 3;
	const geo = new THREE.InstancedBufferGeometry();
	geo.index = blade.index;
	geo.setAttribute('position', blade.getAttribute('position'));
	geo.setAttribute('normal', blade.getAttribute('normal'));
	geo.setAttribute('uv', blade.getAttribute('uv'));
	for (const extra of ['aPart', 'aOut']) if (blade.getAttribute(extra)) geo.setAttribute(extra, blade.getAttribute(extra));
	const group = new Float32Array(n);
	const mass = new Float32Array(n * 3);
	const state = new Float32Array(n * 4); // daylight, random, bend, skin
	const matrices: THREE.Matrix4[] = [];
	const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
	const up = new THREE.Vector3();
	for (let i = 0; i < n; i++) {
		const k = index.getX(i * 3);
		a.fromBufferAttribute(at, k);
		b.fromBufferAttribute(at, index.getX(i * 3 + 1)).sub(a);
		c.fromBufferAttribute(at, index.getX(i * 3 + 2)).sub(a);
		const len = b.length();
		b.normalize();
		c.normalize();
		up.crossVectors(c, b).normalize();
		if (up.y < 0 && Math.abs(up.y) > 0.3) up.negate();
		c.crossVectors(b, up).normalize();
		matrices.push(new THREE.Matrix4().makeBasis(b, up, c).scale(new THREE.Vector3(len, len, len)).setPosition(a));
		mass.set([nor.getX(k), nor.getY(k), nor.getZ(k)], i * 3);
		group[i] = 1 - uv.getY(k);
		state.set([col.getX(k), col.getY(k), col.getZ(k), Math.floor(uv.getX(k) * 16)], i * 4);
	}
	geo.setAttribute('aMass', new THREE.InstancedBufferAttribute(mass, 3));
	geo.setAttribute('aGroup', new THREE.InstancedBufferAttribute(group, 1));
	geo.setAttribute('aLeaf', new THREE.InstancedBufferAttribute(state, 4));
	return {geo, matrices};
};

const leafHead = (f: Field, l: LeafLook) => /* glsl */ `
${f.glsl}
attribute vec4 aLeaf;
attribute float aGroup;
${l.sprig ? 'attribute float aPart;\nattribute vec3 aOut;' : ''}
// the blade arches down along its length and flutters a little about its stalk
vec3 blade(vec3 p, float u) {
	float flutter = uWind * 0.07 * sin(uT * (3.0 + aLeaf.y * 2.5) + aLeaf.y * 40.0) * u;
	p.y += flutter - (0.05 + 0.34 * aLeaf.z) * u * u;
	p.x -= 0.1 * aLeaf.z * u * u;
	return p;
}
vec3 inTree(vec3 p, mat4 place) {
	return (place * vec4(p, 1.0)).xyz + shift((place * vec4(0.0, 0.0, 0.0, 1.0)).xyz);
}`;
const leafProject = (l: LeafLook) => /* glsl */ `
vec4 mvPosition = modelViewMatrix * vec4(inTree(transformed, instanceMatrix), 1.0);
gl_Position = projectionMatrix * mvPosition;
${l.hide ? `if (${l.hide}) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);` : ''}`;

export const leafMaterial = (f: Field, skin: THREE.Texture, l: LeafLook) =>
	patch(new THREE.MeshToonMaterial({map: skin, gradientMap: softRamp(), side: THREE.DoubleSide}), `${f.key}-leaf`, f.uniforms, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', `#include <common>\n${leafHead(f, l)}\nattribute vec3 aMass;\nvarying vec4 vLeaf;\nvarying vec3 vMass;\nvarying float vAlong;`);
		s.vertexShader = swap(
			s.vertexShader,
			'uv_vertex',
			`vLeaf = aLeaf;
			float cell = aLeaf.w;
			${l.sprig ? `vLeaf.y = fract(aLeaf.y * 7.13 + aPart * 0.618);
			if (cell < 0.5) cell = floor(fract(aLeaf.y * 3.7 + aPart * 0.377) * ${num(l.sprig)});` : ''}
			vMapUv = vec2((mod(cell, 2.0) + 0.03 + uv.x * 0.94) / 2.0, 1.0 - (floor(cell / 2.0) + 0.5 + uv.y * 0.46) / ${num(l.rows)});
			vAlong = uv.x;
			vMass = normalMatrix * aMass;`,
		);
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', 'vec3 transformed = blade(position, position.x);');
		s.vertexShader = swap(s.vertexShader, 'project_vertex', leafProject(l));
		s.fragmentShader = swap(s.fragmentShader, 'common', '#include <common>\nvarying vec4 vLeaf;\nvarying vec3 vMass;\nvarying float vAlong;\nvec3 bladeNormal;');
		s.fragmentShader = swap(
			s.fragmentShader,
			'map_fragment',
			/* glsl */ `#include <map_fragment>
			// underside: paler and matt; every leaf its own shade; daylight thins out inside the crown
			if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, ${vec(l.under ?? [0.24, 0.33, 0.13])}, 0.45);
			diffuseColor.rgb *= mix(vec3(0.72, 0.84, 0.74), vec3(1.16, 1.08, 0.9), vLeaf.y);
			diffuseColor.rgb *= mix(${vec(l.shade ?? [0.3, 0.38, 0.27])}, vec3(1.0), smoothstep(0.05, 0.8, vLeaf.x)) * mix(0.72, 1.0, smoothstep(0.0, 0.3, vAlong));`,
		);
		// lit as part of its leaf mass, tilted by its own blade
		s.fragmentShader = swap(
			s.fragmentShader,
			'normal_fragment_maps',
			`#include <normal_fragment_maps>
			bladeNormal = normal;
			normal = normalize(normalize(vMass) * ${num(l.mass ?? 0.75)} + bladeNormal * 0.6);`,
		);
		s.fragmentShader = swap(
			s.fragmentShader,
			'opaque_fragment',
			/* glsl */ `
			vec3 sun = directionalLights[0].direction;
			vec3 eye = normalize(vViewPosition);
			float open_ = smoothstep(0.25, 0.8, vLeaf.x);
			// sun through the blade glows yellow-green; the waxy top catches the sky
			outgoingLight += diffuseColor.rgb * vec3(1.15, 1.1, 0.35) * 0.55 * open_ * pow(max(dot(-bladeNormal, sun), 0.0), 1.5);
			float wax = gl_FrontFacing ? smoothstep(0.86, 0.99, dot(bladeNormal, normalize(sun + eye))) : 0.0;
			outgoingLight += vec3(0.72, 0.86, 0.7) * ${num(l.wax ?? 0.19)} * open_ * wax;
			#include <opaque_fragment>`,
		);
	});

/** Ink for leaves: a slightly larger dark copy, pushed `back` metres away from the camera. Leaves in front of
 *  other leaves cover it, so a line is left only at the crown's outline and around its gaps. */
export const leafInk = (f: Field, l: LeafLook, grow: number, back: number) =>
	patch(new THREE.MeshBasicMaterial({color: '#1C241A', side: THREE.DoubleSide}), `${f.key}-leaf-ink-${grow}-${back}`, f.uniforms, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', `#include <common>\n${leafHead(f, l)}`);
		s.vertexShader = swap(
			s.vertexShader,
			'begin_vertex',
			`float len = length(instanceMatrix[0].xyz);
			vec3 transformed = blade(position + ${l.sprig ? 'aOut' : 'vec3((uv.x - 0.5) * 2.0, 0.0, uv.y)'} * ${grow.toFixed(4)} / len, position.x);`,
		);
		s.vertexShader = swap(
			s.vertexShader,
			'project_vertex',
			`${leafProject(l)}
			vec4 behind = projectionMatrix * vec4(mvPosition.xyz * (1.0 + ${back.toFixed(3)} / length(mvPosition.xyz)), 1.0);
			gl_Position.z = behind.z / behind.w * gl_Position.w;`,
		);
	});

export const leafShadow = (f: Field, l: LeafLook) =>
	patch(new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide}), `${f.key}-leaf-shadow`, f.uniforms, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', `#include <common>\n${leafHead(f, l)}`);
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', 'vec3 transformed = blade(position, position.x);');
		s.vertexShader = swap(s.vertexShader, 'project_vertex', leafProject(l));
	});

export const Leaves: React.FC<{data: ReturnType<typeof readLeaves>; material: THREE.Material; shadow?: THREE.Material}> = ({data, material, shadow}) => {
	const ref = useRef<THREE.InstancedMesh>(null);
	useLayoutEffect(() => {
		data.matrices.forEach((m, i) => ref.current!.setMatrixAt(i, m));
		ref.current!.instanceMatrix.needsUpdate = true;
	}, [data]);
	return <instancedMesh ref={ref} args={[data.geo, material, data.matrices.length]} frustumCulled={false} castShadow={!!shadow} receiveShadow={!!shadow} customDepthMaterial={shadow} />;
};

/** A leafy twig modelled in Blender (plant.py `sprig`): uv = (along, side -1..1), aPart = leaf number, aOut = outwards at its edges. */
export const readSprig = (src: THREE.BufferGeometry) => {
	const g = src.clone();
	const uv = g.getAttribute('uv');
	g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from({length: uv.count * 2}, (_, i) => (i % 2 ? 1 - uv.getY(i >> 1) * 2 : uv.getX(i >> 1))), 2));
	g.setAttribute('aPart', g.getAttribute('_part'));
	g.setAttribute('aOut', g.getAttribute('_out'));
	return g;
};

// ---------------------------------------------------------------------------
// Painted skins: smooth parts with their own picture (culms, sheaths, fruit, soil), written by plant.py `Sheets`
// ---------------------------------------------------------------------------

export type SkinLook = {
	/** strength of the soft highlight */
	gloss?: number;
	dirt?: RGB;
	/** colour in full shade */
	shade?: RGB;
};

/** The model's own data as shader attributes: state (open air, …) and the radius that sets the ink's width. */
export const readSkin = (src: THREE.BufferGeometry, ...data: string[]) => {
	const g = src.clone();
	g.setAttribute('aState', readState(g));
	g.deleteAttribute('color');
	for (const n of ['r', ...data]) g.setAttribute(`a${n[0].toUpperCase()}${n.slice(1)}`, g.getAttribute(`_${n}`));
	return g;
};
const skinHead = (f: Field, parts: Parts) => `#include <common>\n${f.glsl}\nattribute vec3 aState;\nattribute float aR;\n${parts.head ?? ''}`;

export const skinMaterial = (f: Field, map: THREE.Texture, look: SkinLook = {}, parts: Parts = {}) =>
	patch(new THREE.MeshToonMaterial({map, gradientMap: softRamp()}), `${f.key}-skin-${parts.key ?? ''}`, f.uniforms, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', `${skinHead(f, parts)}\nvarying vec3 vState;`);
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', `${grown(parts)}\nvec3 transformed = p + shift(p);\nvState = aState;`);
		s.vertexShader = swap(s.vertexShader, 'project_vertex', project(parts));
		s.fragmentShader = swap(s.fragmentShader, 'common', `#include <common>\n${f.glsl}\nvarying vec3 vState;`);
		s.fragmentShader = swap(
			s.fragmentShader,
			'map_fragment',
			`#include <map_fragment>
			diffuseColor.rgb = mix(diffuseColor.rgb, ${vec(look.dirt ?? [0.13, 0.08, 0.045])}, vState.z * 0.6);
			${parts.tone ?? ''}
			diffuseColor.rgb *= mix(${vec(look.shade ?? [0.3, 0.3, 0.3])}, vec3(1.0), vState.x);`,
		);
		s.fragmentShader = swap(
			s.fragmentShader,
			'opaque_fragment',
			`float shine = dot(normal, normalize(directionalLights[0].direction + normalize(vViewPosition)));
			outgoingLight += vec3(1.0, 0.98, 0.88) * ${num(look.gloss ?? 0)} * vState.x * smoothstep(0.88, 0.995, shine);
			${SKYLIGHT}`,
		);
	});

export const skinInk = (f: Field, parts: Parts = {}, width = 0.0065) =>
	patch(new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide}), `${f.key}-skin-ink-${parts.key ?? ''}-${width}`, f.uniforms, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', skinHead(f, parts));
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', `${grown(parts)}\nvec3 transformed = p + shift(p) + normal * min(${num(width)}, aR * 0.16);`);
		// a radius of 0 marks inner faces, which carry no ink
		s.vertexShader = swap(s.vertexShader, 'project_vertex', `${project(parts)}\nif (aR <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
	});

/** Ink for thin sheets (big leaves): a copy widened by the data `tepi` (outwards at the edges) and pushed behind them. */
export const sheetInk = (f: Field, parts: Parts, width: number, back: number) =>
	patch(new THREE.MeshBasicMaterial({color: INK, side: THREE.DoubleSide}), `${f.key}-sheet-ink-${parts.key ?? ''}`, f.uniforms, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', `${skinHead(f, parts)}\nattribute vec3 aTepi;`);
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', `${grown(parts)}\nvec3 transformed = p + shift(p) + aTepi * ${num(width)};`);
		s.vertexShader = swap(
			s.vertexShader,
			'project_vertex',
			`${project(parts)}
			vec4 behind = projectionMatrix * (mvPosition - vec4(0.0, 0.0, ${num(back)}, 0.0));
			gl_Position.z = behind.z / behind.w * gl_Position.w;
			if (aR <= 0.0${parts.hide ? ` || ${parts.hide}` : ''}) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`,
		);
	});

export const skinShadow = (f: Field, parts: Parts = {}) =>
	patch(new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide}), `${f.key}-skin-shadow-${parts.key ?? ''}`, f.uniforms, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', skinHead(f, parts));
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', `${grown(parts)}\nvec3 transformed = p + shift(p);`);
		s.vertexShader = swap(s.vertexShader, 'project_vertex', project(parts));
	});

/** A solid part with its ink and shadow. */
export const Solid: React.FC<{geometry: THREE.BufferGeometry; material: THREE.Material; ink?: THREE.Material; shadow?: THREE.Material}> = ({geometry, material, ink, shadow}) => (
	<>
		<mesh geometry={geometry} material={material} customDepthMaterial={shadow} castShadow={!!shadow} receiveShadow frustumCulled={false} />
		{ink ? <mesh geometry={geometry} material={ink} frustumCulled={false} /> : null}
	</>
);

/** Only the first leaf of a twig: what lies on the ground. */
export const singleLeaf = (twig: THREE.BufferGeometry) => {
	const part = twig.getAttribute('aPart');
	const all = Array.from(twig.index!.array);
	const keep: number[] = [];
	for (let i = 0; i < all.length; i += 3) if (part.getX(all[i]) < 0.5) keep.push(all[i], all[i + 1], all[i + 2]);
	const g = twig.clone();
	g.setIndex(keep);
	return g;
};
