/** Reads the packed models (bank/pak.mjs): two files with every model, unpacked once and then ready at any moment. */
import {use} from 'react';
import * as THREE from 'three';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {ZSTDDecoder} from 'three/examples/jsm/libs/zstddec.module.js';

export type Model = Record<string, THREE.BufferGeometry>;
type Arus = [name: string, size: number, out: 'f32' | 'u16' | 'i8' | 'u8', stride: number, bytes: number, lo?: number[], step?: number[]];
type Group = {v: number; i: number; n: number; s: Arus[]; l: [count: number, bytes: number][]};
type Entry = [at: number, bytes: number, raw: number, head: Record<string, Group>];
type Titik = {n: number; lo: number[]; st: number[]};

const PAK = [new URL('./files/desa-1.glb', import.meta.url).href, new URL('./files/desa-2.glb', import.meta.url).href];
const GAMBAR: Record<string, string> = {/*GAMBAR*/};
export const gambar = (name: string) => GAMBAR[name];

const susun = (raw: Uint8Array, head: Record<string, Group>): Model => {
	const model: Model = {};
	let at = 0;
	const next = (n: number) => raw.subarray(at, (at += n));
	for (const [key, g] of Object.entries(head)) {
		const geo = new THREE.BufferGeometry();
		for (const [name, size, out, stride, bytes, lo, step] of g.s) {
			const d = new Uint8Array(g.v * stride);
			MeshoptDecoder.decodeVertexBuffer(d, g.v, stride, next(bytes));
			if (!lo || !step) {
				geo.setAttribute(name, new THREE.BufferAttribute(out === 'i8' ? new Int8Array(d.buffer) : d, size, true));
				continue;
			}
			const q = new Uint16Array(d.buffer);
			const wide = stride / 2;
			const a = out === 'u16' ? new Uint16Array(g.v * size) : new Float32Array(g.v * size);
			for (let i = 0; i < g.v; i++) for (let k = 0; k < size; k++) a[i * size + k] = lo[k] + q[i * wide + k] * step[k];
			geo.setAttribute(name, new THREE.BufferAttribute(a, size));
		}
		const idx = new Uint32Array(g.i);
		MeshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), g.i, 4, next(g.n));
		geo.setIndex(new THREE.BufferAttribute(idx, 1));
		geo.computeBoundingBox();
		geo.computeBoundingSphere();
		geo.userData.jauh = g.l.map(([count, bytes]) => {
			const less = new Uint32Array(count);
			if (count) MeshoptDecoder.decodeIndexBuffer(new Uint8Array(less.buffer), count, 4, next(bytes));
			const far = new THREE.BufferGeometry();
			for (const [name, a] of Object.entries(geo.attributes)) far.setAttribute(name, a);
			far.setIndex(new THREE.BufferAttribute(less, 1));
			[far.boundingBox, far.boundingSphere] = [geo.boundingBox, geo.boundingSphere];
			return far;
		});
		model[key] = geo;
	}
	return model;
};

const siap = new Map<string, Model>();
let titik = new Float32Array(0);
const loadAll = async () => {
	const zstd = new ZSTDDecoder();
	const [files] = await Promise.all([Promise.all(PAK.map(async (u) => (await fetch(u)).arrayBuffer())), zstd.init(), MeshoptDecoder.ready]);
	for (const buf of files) {
		const n = new DataView(buf).getUint32(12, true);
		const {models} = (JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))) as {extras: {models: Record<string, Entry>}}).extras;
		for (const [name, [at, bytes, size, head]] of Object.entries(models)) {
			const raw = zstd.decode(new Uint8Array(buf, 28 + n + at, bytes), size);
			if (name !== '#titik') {
				siap.set(name, susun(raw, head));
				continue;
			}
			// six columns, low bytes then high bytes; places count on from the one before
			const {n: count, lo, st} = head as unknown as Titik;
			titik = new Float32Array(count * 6);
			for (let c = 0; c < 6; c++) {
				const from = c * count * 2;
				for (let i = 0, last = 0; i < count; i++) {
					const q = raw[from + i] | (raw[from + count + i] << 8);
					last = c === 0 || c === 2 ? (last + q) & 65535 : q;
					titik[i * 6 + c] = lo[c] + last * st[c];
				}
			}
		}
	}
	return true;
};
let all: Promise<boolean> | null = null;
/** Suspends until every model is there. */
export const useSemua = () => use((all ??= loadAll()));
export const useModel = (name: string): Model => (useSemua(), siap.get(name)!);
export const hasModel = (name: string) => siap.has(name);
export const loadTitik = async () => (await (all ??= loadAll()), titik);
