/** Reads the desa's own model format (written by source/kit.py `simpan`): positions and data packed in few bytes. */
import {use} from 'react';
import * as THREE from 'three';

export type Model = Record<string, THREE.BufferGeometry>;
type Head = {groups: Record<string, {v: number; i: number; lo: number[]; size: number[]; ulo: number[]; usz: number[]; pos: number; uv: number; nor: number; state: number; out: number; idx: number}>};

const files = require.context('./model', false, /\.bin$/);
const cache = new Map<string, Promise<Model>>();

const load = async (name: string): Promise<Model> => {
	const url = files(`./${name}.bin`) as string | {default: string};
	const buf = await (await fetch(typeof url === 'string' ? url : url.default)).arrayBuffer();
	const n = new DataView(buf).getUint32(0, true);
	const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Head;
	const base = 4 + n;
	const model: Model = {};
	for (const [key, g] of Object.entries(head.groups)) {
		const geo = new THREE.BufferGeometry();
		const q = new Uint16Array(buf, base + g.pos, g.v * 4);
		const p = new Float32Array(g.v * 3);
		for (let i = 0; i < g.v; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = g.lo[k] + (q[i * 4 + k] / 65535) * g.size[k];
		const t = new Uint16Array(buf, base + g.uv, g.v * 2);
		const uv = new Float32Array(g.v * 2);
		for (let i = 0; i < g.v; i++) for (let k = 0; k < 2; k++) uv[i * 2 + k] = g.ulo[k] + (t[i * 2 + k] / 65535) * g.usz[k];
		geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
		geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
		geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, base + g.nor, g.v * 4), 4, true));
		geo.setAttribute('aState', new THREE.BufferAttribute(new Uint8Array(buf, base + g.state, g.v * 4), 4, true));
		geo.setAttribute('aOut', new THREE.BufferAttribute(new Int8Array(buf, base + g.out, g.v * 4), 4, true));
		const kind = new Uint16Array(g.v);
		for (let i = 0; i < g.v; i++) kind[i] = q[i * 4 + 3];
		geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
		geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, base + g.idx, g.i), 1));
		geo.computeBoundingSphere();
		model[key] = geo;
	}
	return model;
};
/** Suspends until the model is there, so no frame renders without it. */
export const useModel = (name: string): Model => {
	let p = cache.get(name);
	if (!p) cache.set(name, (p = load(name)));
	return use(p);
};
const pics = require.context('./kulit', false, /\.(jpg|png)$/);
const urlOf = (x: unknown) => (typeof x === 'string' ? x : (x as {default: string}).default);
/** Address of a painted surface or ground map. */
export const gambar = (name: string) => urlOf(pics(pics.keys().find((k) => k.replace(/\.\w+$/, '') === `./${name}`)!));
const dots = require.context('./model', false, /rumput-titik\.bin$/);
/** Where the grass stands: x y z size turn kind, six numbers each. */
export const loadTitik = async () => new Float32Array(await (await fetch(urlOf(dots('./rumput-titik.bin')))).arrayBuffer());
export const hasModel = (name: string) => files.keys().includes(`./${name}.bin`);
