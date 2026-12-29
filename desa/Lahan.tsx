/**
 * The land of the desa: ground, roads, water, rice fields and everything that grows low. Shapes come from
 * source/lahan.py; grass and rice are planted around the camera, dense nearby and sparser further off.
 */
import React, {use, useMemo} from 'react';
import * as THREE from 'three';
import {patch, softRamp, swap, type Uniforms} from '../blender-pilot/plantKit';
import {Aset} from './Aset';
import {ANGIN, LIGHT, LIT, NODA, useBahan, useKulit} from './bahan';
import table from './bahan.json';
import box from './lahan.json';
import {rectDistance} from './geometry';
import {HALAMAN} from './halaman';
import {SAWAH} from './layout';
import {gambar, loadTitik, type Model, useModel} from './model';

type V3 = [number, number, number];
const layer = (n: string) => table.kulit.indexOf(n).toFixed(1);

// ---------------------------------------------------------------------------
// Ground maps
// ---------------------------------------------------------------------------

let maps: Promise<[THREE.Texture, THREE.Texture]> | null = null;
const loadMap = async (n: string) => {
	const t = await new THREE.TextureLoader().loadAsync(gambar(n));
	t.colorSpace = THREE.NoColorSpace;
	t.minFilter = THREE.LinearMipmapLinearFilter;
	t.anisotropy = 8;
	return t;
};
const useMaps = () => use((maps ??= Promise.all([loadMap('lahan-a'), loadMap('lahan-b')])));

const HEAD = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uKulit;
uniform sampler2DArray uRelief;
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uT;
varying vec4 vState;
varying float vKind;
varying vec2 vMetres;
varying vec3 vPos;
vec3 bump;
vec3 tone;
float vAir;
float gShine;
float gMirror;
float gRough;
${LIGHT}
vec3 skin(vec2 m, float k) { return texture(uKulit, vec3(m, k)).rgb; }
vec3 rel(vec2 m, float k) { return texture(uRelief, vec3(m, k)).xyz; }
vec3 stain(vec2 m) { return texture(uRelief, vec3(m, ${NODA})).rgb; }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
const vec3 EARTH = vec3(0.24, 0.18, 0.12);

/** Grass on soil. mown: 0 wild, 1 short; soil: 0 grass, 1 bare. */
void ground(vec2 p, float soil, float damp, float mown, float shade) {
	vec3 c0 = stain(p * 0.021), c1 = stain(p.yx * 0.093 + 0.3), c2 = stain(p * 0.47);
	vec3 g = skin(p * 0.9, ${layer('rumput')}) * 0.6 + skin(p.yx * 0.37 + 0.2, ${layer('rumput')}) * 0.4;
	vec3 lush = mix(vec3(0.74, 0.95, 0.5), vec3(1.12, 1.08, 0.62), smoothstep(0.35, 0.7, c0.r * 0.5 + c1.g * 0.5));
	vec3 grass = g * lush * 1.42;
	grass = mix(grass, g * vec3(1.5, 1.2, 0.6), smoothstep(0.62, 0.85, c1.r) * 0.35);
	grass = mix(grass, g * vec3(0.95, 1.22, 0.55) * 1.35, mown * 0.6);
	vec3 s = skin(p * 0.8, ${layer('tanah')}) * 0.55 + skin(p.yx * 0.31, ${layer('tanah')}) * 0.45;
	vec3 dust = mix(s * vec3(1.5, 1.5, 1.5), vec3(0.38, 0.3, 0.205), 0.45);
	dust = mix(dust, dust * vec3(0.8, 0.84, 0.8), smoothstep(0.4, 0.7, c2.g));
	dust *= 0.8 + 0.4 * c1.r;
	vec3 h = rel(p * 0.8, ${layer('tanah')}), hg = rel(p * 0.9, ${layer('rumput')});
	float k = smoothstep(0.32, 0.68, soil + (h.z - hg.z) * 0.35 + (c2.b - 0.5) * 0.3);
	tone = mix(grass, dust, k);
	// fallen leaves and wear under the trees
	tone = mix(tone, vec3(0.22, 0.14, 0.07), shade * smoothstep(0.55, 0.7, c2.g) * 0.6);
	tone *= 1.0 - 0.45 * damp * (0.6 + 0.4 * c1.r);
	tone *= 0.86 + 0.28 * c0.r;
	bump = mix(hg, h, k);
	gRough = mix(0.8, 0.9, k);
	gShine = 0.05 * damp;
	gMirror = 0.1 * damp * smoothstep(0.55, 0.75, c1.b);
}`;

const TONE = /* glsl */ `
int kind = int(vKind + 0.5);
vec2 p = vPos.xz;
vAir = vState.x;
gShine = 0.0; gMirror = 0.0; gRough = 1.0;
bump = vec3(0.5);
if (kind == 0) {
	vec2 st = vec2((p.x - ${box.x0.toFixed(1)}) / ${(box.x1 - box.x0).toFixed(1)}, (p.y - ${box.z0.toFixed(1)}) / ${(box.z1 - box.z0).toFixed(1)});
	bool in_ = st.x > 0.001 && st.x < 0.999 && st.y > 0.001 && st.y < 0.999;
	vec3 a = in_ ? texture2D(uA, st).rgb : vec3(0.08, 1.0, 0.0);
	vec3 b = in_ ? texture2D(uB, st).rgb : vec3(0.0);
	if (a.g < 0.5) discard;
	float bank = smoothstep(-0.25, -1.3, vPos.y);
	ground(p, max(a.r, bank * 0.9), max(a.b, bank * 0.8), b.r, b.g);
} else if (kind == 1) {
	// a field: water over mud after planting, wet soil between the green, dry cracked soil when ripe
	float t = vState.y;
	vec3 c = stain(p * 0.07), c1 = stain(p * 0.61);
	vec3 mud = skin(p * 0.7, ${layer('tanah')}) * vec3(0.8, 0.78, 0.72);
	bump = rel(p * 0.7, ${layer('tanah')});
	float wet = t < 0.3 ? 1.0 : t < 0.72 ? 0.55 : 0.0;
	tone = mix(mud * (t > 0.72 ? 1.7 : 1.0), vec3(0.16, 0.17, 0.11), wet * 0.55);
	tone *= 0.8 + 0.4 * c.r;
	// from afar the crop itself gives the colour
	float far = smoothstep(60.0, 190.0, length(vViewPosition));
	vec3 crop = t < 0.3 ? mix(tone, vec3(0.2, 0.32, 0.08), 0.35) : t < 0.72 ? mix(vec3(0.13, 0.29, 0.045), vec3(0.24, 0.4, 0.07), c.g) : t < 0.93 ? vec3(0.45, 0.36, 0.09) : vec3(0.4, 0.31, 0.16);
	crop *= 0.75 + 0.5 * c1.b;
	tone = mix(tone, crop, (t < 0.3 ? 0.4 : 1.0) * max(far, 0.35));
	float open = smoothstep(0.38, 0.52, c.g + (c1.b - 0.5) * 0.2) * wet * (1.0 - 0.6 * far * step(0.3, t));
	gMirror = 0.55 * open; gShine = 0.3 * open;
	gRough = mix(0.8, 0.05, open);
} else if (kind == 2) {
	float side = smoothstep(0.2, 0.05, vPos.y);
	ground(p, 0.35 + 0.5 * side + 0.3 * (stain(p * 0.3).g - 0.5), 0.5 * side, 0.3, 0.0);
} else if (kind <= 4) {
	// worn asphalt. s: metres along, u: metres from the middle
	float s = vMetres.x, u = vMetres.y, w = vState.w * 10.0, seed = vState.y * 97.0;
	vec3 c0 = stain(vec2(s * 0.03, u * 0.08) + seed), c1 = stain(vec2(s, u) * 0.17 + seed), c2 = stain(vec2(s, u) * 0.73);
	bump = rel(vec2(s, u), ${layer('aspal')});
	vec3 base = skin(vec2(s, u), ${layer('aspal')}) * 0.7 + skin(vec2(u, s) * 0.41, ${layer('aspal')}) * 0.3;
	tone = mix(base, vec3(0.17, 0.165, 0.165), 0.25) * vec3(1.25, 1.22, 1.18) * (0.78 + 0.4 * c0.r);
	float lane = exp(-pow((abs(u) - w * 0.24) / (w * 0.11), 2.0));
	tone *= 1.0 + 0.1 * lane - 0.12 * exp(-u * u * 3.0) * c1.r;
	gRough = 1.0 - 0.4 * lane;
	// patches of newer asphalt, laid in rectangles with a tarred seam
	for (int k = 0; k < 2; k++) {
		float len = k == 0 ? 7.0 : 11.0;
		float cell = floor(s / len) + float(k) * 31.0;
		if (hash(vec2(cell, seed)) < 0.42) {
			vec2 mid = vec2((floor(s / len) + 0.3 + 0.4 * hash(vec2(cell, seed + 1.0))) * len, (hash(vec2(cell, seed + 2.0)) - 0.5) * w * 0.75);
			vec2 half_ = vec2(0.4 + 1.5 * hash(vec2(cell, seed + 3.0)), 0.3 + 0.65 * hash(vec2(cell, seed + 4.0)));
			vec2 q = abs(vec2(s, u) - mid + (c2.gb - 0.5) * 0.12) - half_;
			float d = max(q.x, q.y);
			float on = 1.0 - smoothstep(-0.02, 0.02, d);
			tone = mix(tone, base * vec3(0.62, 0.62, 0.64) * (0.8 + 0.3 * hash(vec2(cell, 9.0))), on * 0.85);
			tone *= 1.0 - 0.55 * exp(-pow(d / 0.03, 2.0));
			bump.z += 0.2 * on;
		}
	}
	// cracks: long wandering ones, and crazed areas
	float px = length(fwidth(vMetres));
	float ridge = abs(c1.g - 0.5);
	float fineR = abs(stain(vec2(s, u) * 0.55 + 7.0).g - 0.5);
	float crazed = smoothstep(0.6, 0.72, c0.g);
	float crack = max((1.0 - smoothstep(0.004, 0.012 + px * 0.2, ridge)) * smoothstep(0.4, 0.6, c0.b), (1.0 - smoothstep(0.012, 0.03 + px * 0.5, fineR)) * crazed);
	tone *= 1.0 - 0.6 * crack * min(1.0, 0.03 / px);
	// potholes down to the gravel, some with water
	float hole = floor(s / 9.0);
	if (hash(vec2(hole, seed + 5.0)) < 0.45 && vState.z <= 0.0) {
		vec2 mid = vec2((hole + 0.2 + 0.6 * hash(vec2(hole, seed + 6.0))) * 9.0, (hash(vec2(hole, seed + 7.0)) - 0.5) * w * 0.8);
		float R = 0.16 + 0.3 * hash(vec2(hole, seed + 8.0));
		vec2 q = (vec2(s, u) - mid) * vec2(0.75, 1.0);
		float d = length(q) + (c2.g - 0.5) * 0.22;
		float in_ = 1.0 - smoothstep(R - 0.05, R, d);
		vec3 gravel = skin(vec2(s, u) * 1.6, ${layer('tanah')}) * vec3(1.35, 1.3, 1.25);
		tone = mix(tone, gravel * 0.8, in_);
		tone *= 1.0 - 0.5 * exp(-pow((d - R) / 0.03, 2.0));
		bump.xy = mix(bump.xy, 0.5 - normalize(q + 1e-4) * 0.32 * smoothstep(R - 0.14, R - 0.03, d), in_);
		float pool = (1.0 - smoothstep(R - 0.16, R - 0.12, d)) * step(0.55, hash(vec2(hole, 3.3)));
		tone = mix(tone, vec3(0.13, 0.1, 0.07), pool); gMirror = 0.7 * pool; bump = mix(bump, vec3(0.5), pool);
	}
	// faded paint: a broken line down the middle of the main road, zebra on the speed bumps
	float worn = smoothstep(0.36, 0.62, c2.b * 0.5 + c1.g * 0.3 + bump.z * 0.35);
	if (kind == 3 && vState.z <= 0.0) {
		float dash = step(fract(s / 8.0), 0.38) * (1.0 - smoothstep(0.05, 0.06 + px, abs(u + 0.05 * (c1.r - 0.5))));
		tone = mix(tone, vec3(0.62, 0.61, 0.56), dash * worn * 0.8);
	}
	if (vState.z > 0.0) tone = mix(tone, fract((u + 9.0) / 0.8) < 0.5 ? vec3(0.62, 0.6, 0.54) : vec3(0.045), worn * 0.85 * smoothstep(0.02, 0.1, vState.z));
	// earth and gravel creeping in from the edges
	float in2 = w * 0.5 - abs(u);
	float dusty = (1.0 - smoothstep(0.05, 0.75, in2 + (c1.r - 0.5) * 0.9 + (c2.g - 0.5) * 0.3)) * 0.85 + 0.14 * smoothstep(0.5, 0.8, c0.r);
	tone = mix(tone, EARTH * vec3(0.95, 1.0, 1.05) * (0.85 + 0.6 * c2.r), clamp(dusty, 0.0, 0.8));
	gShine = 0.05 * lane;
} else if (kind == 5) {
	// cor beton: slabs four metres long, tar in the joints, the odd crack right across
	float s = vMetres.x, u = vMetres.y, w = vState.w * 10.0;
	vec3 c0 = stain(vec2(s, u) * 0.06), c1 = stain(vec2(s, u) * 0.21), c2 = stain(vec2(s, u) * 0.8);
	float slab = floor(s / 4.0), each = hash(vec2(slab, 4.0)), px = length(fwidth(vMetres));
	bump = rel(vec2(s, u) * 0.8, ${layer('beton')});
	tone = skin(vec2(s, u) * 0.8, ${layer('beton')}) * vec3(1.22, 1.18, 1.08) * (0.72 + 0.22 * each + 0.3 * (c0.r - 0.5));
	tone *= 0.97 + 0.03 * sin(s * 420.0) * step(px, 0.006);
	float joint = abs(fract(s / 4.0 + 0.5) - 0.5) * 4.0 + (c2.g - 0.5) * 0.012;
	tone = mix(tone, vec3(0.05, 0.045, 0.04), (1.0 - smoothstep(0.009, 0.016 + px, joint)) * min(1.0, 0.03 / px));
	float line = abs(fract(s / 4.0) - 0.5 + (c1.g - 0.5) * 0.35) * 4.0;
	tone *= 1.0 - 0.6 * (1.0 - smoothstep(0.004, 0.01 + px, line)) * step(0.62, each) * min(1.0, 0.02 / px);
	float in2 = w * 0.5 - abs(u);
	float dusty = 1.0 - smoothstep(0.0, 0.5, in2 + (c1.r - 0.5) * 0.7);
	tone = mix(tone, EARTH * (0.9 + 0.7 * c2.r), clamp(dusty * 0.8 + 0.25 * smoothstep(0.55, 0.8, c1.r), 0.0, 0.85));
	tone = mix(tone, vec3(0.13, 0.15, 0.07), (1.0 - smoothstep(0.1, 0.5, in2)) * smoothstep(0.5, 0.7, c2.g) * 0.5);
	gRough = 0.8;
} else if (kind == 6) {
	// paving blocks 21 x 10.5 cm, laid across, sunk and shifted, moss in the joints
	vec2 q = vec2(vMetres.x, vMetres.y) + (stain(vMetres * 0.12).rg - 0.5) * 0.09;
	float w = vState.w * 10.0, px = length(fwidth(vMetres));
	float row = floor(q.x / 0.105);
	vec2 cell = vec2(row, floor(q.y / 0.21 + 0.5 * mod(row, 2.0)));
	vec2 f = vec2(fract(q.x / 0.105) * 0.105, fract(q.y / 0.21 + 0.5 * mod(row, 2.0)) * 0.21);
	float edge = min(min(f.x, 0.105 - f.x), min(f.y, 0.21 - f.y));
	float each = hash(cell), blur = min(1.0, 0.03 / px);
	vec3 c1 = stain(vMetres * 0.16), c2 = stain(vMetres * 0.9);
	vec3 col = mix(vec3(0.36, 0.17, 0.12), vec3(0.34, 0.32, 0.29), step(abs(vMetres.y), w * 0.5 - 0.42) * 0.85);
	tone = skin(vMetres * 1.3, ${layer('beton')}) / 0.34 * col * (1.0 + (0.45 * each - 0.22) * blur) * (0.8 + 0.4 * c1.r);
	float joint = 1.0 - smoothstep(0.003, 0.007 + px, edge);
	tone = mix(tone, mix(vec3(0.11, 0.1, 0.06), vec3(0.1, 0.15, 0.04), step(0.5, c2.g)), joint * 0.8 * blur);
	bump = rel(vMetres * 1.3, ${layer('beton')});
	bump.xy += vec2(hash(cell + 3.0) - 0.5, hash(cell + 5.0) - 0.5) * 0.13 * blur;
	float in2 = w * 0.5 - abs(vMetres.y);
	tone = mix(tone, EARTH * (0.85 + 0.6 * c2.r), clamp((1.0 - smoothstep(-0.05, 0.4, in2 + (c1.g - 0.5) * 0.6)) * 0.8 + 0.3 * smoothstep(0.6, 0.8, c1.r), 0.0, 0.85));
	gRough = 0.8;
} else {
	// the kali and the ponds: brown-green water with drifting ripples
	vec2 m = vMetres;
	vec3 c = stain(m * 0.04 + vec2(-uT * 0.01, 0.0));
	// ripples melt together with distance
	float calm = smoothstep(4.0, 45.0, length(vViewPosition));
	// long low ripples from three sides, no two the same size, so no tile shows
	vec2 rp = vPos.xz + 0.35 * vec2(sin(vPos.z * 0.9 + uT * 0.4), sin(vPos.x * 0.7 - uT * 0.3));
	vec2 slope = 0.5 * vec2(cos(rp.x * 7.1 + rp.y * 2.3 + uT * 1.7), 0.32 * cos(rp.x * 7.1 + rp.y * 2.3 + uT * 1.7))
		+ 0.4 * vec2(0.25 * cos(rp.y * 9.7 - rp.x * 3.1 - uT * 2.1), cos(rp.y * 9.7 - rp.x * 3.1 - uT * 2.1))
		+ 0.3 * vec2(cos(rp.x * 17.0 - rp.y * 13.0 + uT * 2.9), -cos(rp.x * 17.0 - rp.y * 13.0 + uT * 2.9));
	bump = vec3(0.5 + slope * 0.055 * (1.0 - calm) * (0.4 + 1.2 * c.r), 0.5);
	tone = mix(vec3(0.085, 0.105, 0.045), vec3(0.15, 0.165, 0.075), c.r) * (0.94 + 0.1 * slope.x * (1.0 - calm));
	gMirror = 0.34; gShine = 0.6; gRough = 0.75;
}`;

const landMaterial = (u: Uniforms) =>
	patch(new THREE.MeshToonMaterial({color: '#FFFFFF', gradientMap: softRamp()}), 'desa-lahan', u, (s) => {
		s.vertexShader = swap(s.vertexShader, 'common', '#include <common>\nattribute vec4 aState;\nattribute float aKind;\nvarying vec4 vState;\nvarying float vKind;\nvarying vec2 vMetres;\nvarying vec3 vPos;');
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', 'vec3 transformed = position;\nvState = aState; vKind = aKind; vPos = position; vMetres = uv;');
		s.fragmentShader = swap(s.fragmentShader, 'common', `#include <common>${HEAD}`);
		s.fragmentShader = swap(s.fragmentShader, 'map_fragment', `${TONE}\ntone *= mix(vec3(0.36, 0.36, 0.4), vec3(1.0), vAir);\ndiffuseColor.rgb = tone;`);
		s.fragmentShader = swap(s.fragmentShader, 'normal_fragment_maps', '#include <normal_fragment_maps>\nnormal = leanBy(normal, -vViewPosition, vKind < 2.5 ? vPos.xz : vMetres, (bump.xy * 2.0 - 1.0) * gRough);');
		s.fragmentShader = swap(s.fragmentShader, 'opaque_fragment', `${LIT}\n#include <opaque_fragment>`);
	});

const useLandMaterial = () => {
	const k = useKulit();
	const [a, b] = useMaps();
	return useMemo(() => landMaterial({uKulit: {value: k.color}, uRelief: {value: k.relief}, uA: {value: a}, uB: {value: b}, uT: ANGIN.uT}), [k, a, b]);
};

// ---------------------------------------------------------------------------
// Grass
// ---------------------------------------------------------------------------

type Cell = {x: number; z: number; from: number; to: number};
type Grass = {data: Float32Array; cells: Cell[]};
let grass: Promise<Grass> | null = null;
const loadGrass = async (): Promise<Grass> => {
	const all = await loadTitik();
	// none through the paving
	const kept: number[] = [];
	for (let i = 0; i < all.length; i += 6) if (!HALAMAN.some((h) => Math.abs(all[i] - h.x) < 40 && Math.abs(all[i + 2] - h.z) < 40 && rectDistance(h, [all[i], all[i + 2]]) < 0.06)) kept.push(i);
	const data = new Float32Array(kept.length * 6);
	kept.forEach((k, i) => data.set(all.subarray(k, k + 6), i * 6));
	const cells: Cell[] = [];
	let last = '';
	for (let i = 0; i < data.length / 6; i++) {
		const [cx, cz] = [Math.floor((data[i * 6] + 440) / 20), Math.floor((data[i * 6 + 2] + 360) / 20)];
		if (`${cx}_${cz}` !== last) cells.push({x: cx * 20 - 430, z: cz * 20 - 350, from: i, to: i});
		last = `${cx}_${cz}`;
		cells[cells.length - 1].to = i + 1;
	}
	return {data, cells};
};

const M4 = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const Y = new THREE.Vector3(0, 1, 0);
const COL = new THREE.Color();
type Plant = {x: number; y: number; z: number; s: number; a: number; hue: number};
const plantMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, list: Plant[], shadow?: THREE.Material) => {
	const m = new THREE.InstancedMesh(geo, mat, list.length);
	list.forEach((p, i) => {
		m.setMatrixAt(i, M4.compose(new THREE.Vector3(p.x, p.y, p.z), Q.setFromAxisAngle(Y, p.a), new THREE.Vector3(p.s, p.s, p.s)));
		m.setColorAt(i, COL.setRGB(0.86 + 0.3 * p.hue, 0.92 + 0.14 * p.hue, 0.85 + 0.1 * (1 - p.hue)));
	});
	m.computeBoundingSphere();
	m.receiveShadow = true;
	if (shadow) {
		m.castShadow = true;
		m.customDepthMaterial = shadow;
	}
	return m;
};

const KINDS: [near: string, far: string][] = [['pendek', 'pendek-jauh'], ['tinggi', 'tinggi-jauh'], ['semak', 'semak'], ['bunga1', 'bunga1'], ['bunga2', 'bunga2']];
const grown = new Map<string, THREE.InstancedMesh[]>();
const grassCell = (g: Grass, c: Cell, near: boolean, model: Model, mats: ReturnType<typeof useBahan>) => {
	const key = `${c.from}_${near}`;
	const hit = grown.get(key);
	if (hit) return hit;
	const lists: Plant[][] = KINDS.map(() => []);
	const end = near ? c.to : c.from + Math.ceil((c.to - c.from) * 0.55);
	for (let i = c.from; i < end; i++) {
		const d = g.data.subarray(i * 6, i * 6 + 6);
		lists[d[5]].push({x: d[0], y: d[1], z: d[2], s: d[3] * (near ? 1 : 1.25), a: d[4], hue: (Math.sin(d[0] * 0.31) * Math.cos(d[2] * 0.27) + 1) / 2});
	}
	const out = lists.flatMap((l, k) => (l.length ? [plantMesh(model[KINDS[k][near ? 0 : 1]], mats.body, l, near && k > 0 ? mats.shadow : undefined)] : []));
	grown.set(key, out);
	return out;
};

// ---------------------------------------------------------------------------
// Rice
// ---------------------------------------------------------------------------

const middles = SAWAH.map((q) => {
	const k = Math.floor(q.top.length / 2);
	return [(q.top[k][0] + q.bottom[k][0]) / 2, (q.top[k][1] + q.bottom[k][1]) / 2];
});
const LEVELS = [
	{upTo: 34, gap: 0.27, size: 1, far: false},
	{upTo: 80, gap: 0.5, size: 1.25, far: true},
	{upTo: 190, gap: 1.05, size: 1.7, far: true},
];
const riceField = (n: number, level: number, model: Model, mats: ReturnType<typeof useBahan>) => {
	const key = `p${n}_${level}`;
	const hit = grown.get(key);
	if (hit) return hit;
	const q = SAWAH[n];
	const {gap, size, far} = LEVELS[level];
	const kind = q.tone < 0.3 ? 'muda' : q.tone < 0.72 ? 'hijau' : q.tone < 0.93 ? 'kuning' : 'tunggul';
	const len = (l: number[][]) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
	const at = (l: number[][], u: number) => {
		const x = u * (l.length - 1);
		const i = Math.min(l.length - 2, Math.floor(x));
		return [l[i][0] + (l[i + 1][0] - l[i][0]) * (x - i), l[i][1] + (l[i + 1][1] - l[i][1]) * (x - i)];
	};
	const a = at(q.top, 0.5);
	const b = at(q.bottom, 0.5);
	const [nu, nv] = [Math.floor(len(q.top) / gap), Math.floor(Math.hypot(a[0] - b[0], a[1] - b[1]) / gap)];
	const list: Plant[] = [];
	for (let i = 0; i < nu; i++) {
		const [p, r] = [at(q.top, (i + 0.5) / nu), at(q.bottom, (i + 0.5) / nu)];
		for (let j = 0; j < nv; j++) {
			const v = (j + 0.5) / nv;
			const h = Math.abs(Math.sin(i * 12.9898 + j * 78.233 + n) * 43758.5453) % 1;
			const h2 = (h * 91.7) % 1;
			if (h2 > 0.985) continue;
			const [x, z] = [p[0] + (r[0] - p[0]) * v + (h - 0.5) * gap * 0.3, p[1] + (r[1] - p[1]) * v + (h2 - 0.5) * gap * 0.3];
			const slow = Math.sin(x * 0.23 + n) * Math.sin(z * 0.31 + n * 2) * 0.5 + 0.5;
			list.push({x, y: 0.02 + 0.05 * q.tone, z, s: size * (0.85 + 0.2 * h + 0.12 * slow), a: h * 6.28, hue: slow * 0.7 + h2 * 0.3});
		}
	}
	const geo = model[kind === 'tunggul' ? kind : far ? `${kind}-jauh` : kind];
	const out = list.length ? [plantMesh(geo, mats.body, list, level === 0 && kind !== 'muda' && kind !== 'tunggul' ? mats.shadow : undefined)] : [];
	grown.set(key, out);
	return out;
};

/** Everything that grows within reach of the camera; how dense depends only on where the camera is. */
const Tumbuhan: React.FC<{eye: V3}> = ({eye}) => {
	const model = useModel('rumput');
	const padi = useModel('padi');
	const g = use((grass ??= loadGrass()));
	const mats = useBahan();
	const high = Math.max(0, eye[1] - 12);
	const list: THREE.InstancedMesh[] = [];
	for (const c of g.cells) {
		const d = Math.hypot(Math.max(0, Math.abs(c.x - eye[0]) - 10), Math.max(0, Math.abs(c.z - eye[2]) - 10)) + high;
		if (d < 95) list.push(...grassCell(g, c, d < 26, model, mats));
	}
	middles.forEach(([x, z], n) => {
		const d = Math.max(0, Math.hypot(x - eye[0], z - eye[2]) - 8) + high;
		const level = LEVELS.findIndex((l) => d < l.upTo);
		if (level >= 0) list.push(...riceField(n, level, padi, mats));
	});
	return (
		<>
			{list.map((m) => (
				<primitive key={m.uuid} object={m} />
			))}
		</>
	);
};

/** Paved yards, driveways and the school court: slabs a few centimetres above the soil, painted like the roads. */
const halaman = () => {
	const [pos, uv, nor, state, kind, idx]: number[][] = [[], [], [], [], [], []];
	for (const h of HALAMAN) {
		const [c, s] = [Math.cos((h.rot * Math.PI) / 180), Math.sin((h.rot * Math.PI) / 180)];
		const put = (corners: V3[], n: V3, k: number) => {
			const at = pos.length / 3;
			for (const [lx, y, lz] of corners) {
				pos.push(h.x + lx * c + lz * s, y, h.z - lx * s + lz * c);
				uv.push(h.along ? lz : lx, h.along ? lx : lz);
				nor.push(n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c);
				state.push(1, h.seed, 0, (h.along ? h.w : h.d) / 10);
				kind.push(k);
			}
			idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
		};
		const [w, d, y, low] = [h.w / 2, h.d / 2, h.y, -0.05];
		put([[-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d]], [0, 1, 0], h.kind === 'paving' ? 6 : 5);
		put([[-w, low, d], [w, low, d], [w, y, d], [-w, y, d]], [0, 0, 1], 5);
		put([[w, low, -d], [-w, low, -d], [-w, y, -d], [w, y, -d]], [0, 0, -1], 5);
		put([[w, low, d], [w, low, -d], [w, y, -d], [w, y, d]], [1, 0, 0], 5);
		put([[-w, low, -d], [-w, low, d], [-w, y, d], [-w, y, -d]], [-1, 0, 0], 5);
	}
	const g = new THREE.BufferGeometry();
	const add = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
	add('position', pos, 3), add('uv', uv, 2), add('normal', nor, 3), add('aState', state, 4), add('aKind', kind, 1);
	g.setIndex(idx);
	return g;
};
/** Painted lines of the basketball court. */
const garis = () => {
	const h = HALAMAN.find((q) => q.kind === 'lapangan')!;
	const pos: number[] = [];
	const quad = (cx: number, cz: number, ux: number, uz: number, hw: number, ht: number) => {
		const p = (a: number, b: number) => [cx + ux * a * hw - uz * b * ht, h.y + 0.006, cz + uz * a * hw + ux * b * ht];
		for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) pos.push(...p(a, b));
	};
	const [w, d, t] = [h.w / 2 - 0.8, h.d / 2 - 0.6, 0.03];
	for (const s of [-1, 1]) quad(0, s * d, 1, 0, w, t), quad(s * w, 0, 1, 0, t, d), quad(s * (w - 2.9), 2.45, 1, 0, 2.9, t), quad(s * (w - 2.9), -2.45, 1, 0, 2.9, t), quad(s * (w - 5.8), 0, 1, 0, t, 2.45);
	quad(0, 0, 1, 0, t, d);
	const ring = (x: number, r: number, from: number, to: number) => {
		for (let i = 0; i < 44; i++) {
			const a = from + ((to - from) * (i + 0.5)) / 44;
			if (Math.abs(Math.sin(a) * r) < d) quad(x + Math.cos(a) * r, Math.sin(a) * r, -Math.sin(a), Math.cos(a), ((to - from) * r) / 88 + 0.01, t);
		}
	};
	const half = Math.PI / 2;
	ring(0, 1.8, 0, Math.PI * 2);
	for (const s of [-1, 1]) ring(s * (w - 1.2), 6.25, s > 0 ? half : -half, s > 0 ? half * 3 : half), ring(s * (w - 5.8), 1.8, 0, Math.PI * 2);
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.computeVertexNormals();
	return {g, h};
};
const Halaman: React.FC<{mat: THREE.Material}> = ({mat}) => {
	const [slabs, lines] = useMemo(() => [halaman(), garis()] as const, []);
	return (
		<>
			<mesh geometry={slabs} material={mat} receiveShadow />
			<mesh geometry={lines.g} position={[lines.h.x, 0, lines.h.z]} rotation={[0, (lines.h.rot * Math.PI) / 180, 0]} receiveShadow>
				<meshToonMaterial color="#D9D6C8" side={THREE.DoubleSide} transparent opacity={0.72} polygonOffset polygonOffsetFactor={-2} />
			</mesh>
		</>
	);
};

export const Lahan: React.FC<{eye: V3; tumbuhan?: boolean}> = ({eye, tumbuhan = true}) => {
	const model = useModel('lahan');
	const mat = useLandMaterial();
	return (
		<>
			{Object.entries(model).map(([k, geo]) => (
				<mesh key={k} geometry={geo} material={mat} receiveShadow castShadow={k.startsWith('tanah')} />
			))}
			<Halaman mat={mat} />
			<Aset nama="saluran" />
			{tumbuhan ? <Tumbuhan eye={eye} /> : null}
		</>
	);
};
