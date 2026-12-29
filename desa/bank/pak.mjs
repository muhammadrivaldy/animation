/**
 * Packs every model of the desa for animation-bank (60 MB per asset).
 * Nothing is simplified: numbers are rounded to steps nobody can see (1.5 mm for places) and stored with meshopt + zstd.
 *   node desa/bank/pak.mjs        writes desa/bank/files/desa-<n>.glb and checks them by reading them back
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {isMainThread, parentPort, Worker} from 'node:worker_threads';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MODEL = path.join(HERE, '../model');
/** A group: vertex streams of whole numbers, value = lo + n * step. */
const stream = (name, src, size, v, steps, out) => {
	const [lo, st] = [[], []];
	const wide = size + (size % 2);
	const q = new Uint16Array(v * wide);
	for (let k = 0; k < size; k++) {
		let [a, b, whole] = [Infinity, -Infinity, true];
		for (let i = 0; i < v; i++) {
			const x = src[i * size + k];
			a = Math.min(a, x), b = Math.max(b, x), (whole &&= Number.isInteger(x));
		}
		const step = whole && b - a < 65536 ? 1 : Math.max(steps[k] ?? steps[0], (b - a) / 65535);
		lo.push(a), st.push(step);
		for (let i = 0; i < v; i++) q[i * wide + k] = Math.round((src[i * size + k] - a) / step);
	}
	return {name, size, lo, st, out, stride: wide * 2, data: new Uint8Array(q.buffer)};
};
const bytes = (name, src, v, steps, out) => {
	const d = new Uint8Array(v * 4);
	for (let i = 0; i < v * 4; i++) {
		const s = steps[i % 4];
		d[i] = out === 'i8' ? Math.max(-127, Math.min(127, Math.round(src[i] / s) * s)) & 255 : s === 1 ? src[i] : Math.min(255, Math.round(src[i] / s) * s);
	}
	return {name, size: 4, out, stride: 4, data: d};
};

const readBin = (name) => {
	const b = fs.readFileSync(path.join(MODEL, `${name}.bin`));
	const ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
	const n = b.readUInt32LE(0);
	const head = JSON.parse(b.toString('utf8', 4, 4 + n));
	return Object.entries(head.groups).map(([key, g]) => {
		const base = 4 + n;
		const q = new Uint16Array(ab, base + g.pos, g.v * 4);
		const t = new Uint16Array(ab, base + g.uv, g.v * 2);
		const [pos, kind, uv] = [new Float64Array(g.v * 3), new Uint16Array(g.v), new Float64Array(g.v * 2)];
		for (let i = 0; i < g.v; i++) {
			for (let k = 0; k < 3; k++) pos[i * 3 + k] = g.lo[k] + (q[i * 4 + k] / 65535) * g.size[k];
			for (let k = 0; k < 2; k++) uv[i * 2 + k] = g.ulo[k] + (t[i * 2 + k] / 65535) * g.usz[k];
			kind[i] = q[i * 4 + 3];
		}
		const small = Math.max(...g.size) < 3.2 ? 0.0004 : 0.0015;
		return {
			key,
			v: g.v,
			idx: new Uint32Array(ab.slice(base + g.idx, base + g.idx + g.i * 4)),
			streams: [
				stream('position', pos, 3, g.v, [small], 'f32'),
				stream('uv', uv, 2, g.v, [small * 1.4], 'f32'),
				stream('aKind', kind, 1, g.v, [1], 'u16'),
				bytes('normal', new Int8Array(ab, base + g.nor, g.v * 4), g.v, [2, 2, 2, 2], 'i8'),
				bytes('aState', new Uint8Array(ab, base + g.state, g.v * 4), g.v, [6, 1, 6, 1], 'u8'),
				bytes('aOut', new Int8Array(ab, base + g.out, g.v * 4), g.v, [8, 8, 8, 8], 'i8'),
			],
		};
	});
};

const Z = (x, level = 19) => zlib.zstdCompressSync(x, {params: {[zlib.constants.ZSTD_c_compressionLevel]: level, [zlib.constants.ZSTD_c_windowLog]: 25, [zlib.constants.ZSTD_c_enableLongDistanceMatching]: 1}});

if (!isMainThread) {
	const {MeshoptEncoder: E, MeshoptSimplifier: M} = await import('meshoptimizer');
	const {MeshoptDecoder: D} = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
	await E.ready, await D.ready, await M.ready;
	const sway = Object.values(JSON.parse(fs.readFileSync(path.join(HERE, '../bahan.json'), 'utf8')).bahan).map((b) => b.sway > 0);
	parentPort.on('message', (name) => {
		const groups = readBin(name);
		const [blobs, head] = [[], {}];
		let at = 0;
		const put = (x) => (blobs.push(x), (at += x.length), x.length);
		let tris = 0;
		const far = [0, 0];
		const tally = {};
		for (const g of groups) {
			const idx = g.idx;
			const [remap, n] = E.reorderMesh(idx, true, true);
			const h = {v: n, i: idx.length, s: []};
			for (const s of g.streams) {
				const d = new Uint8Array(n * s.stride);
				for (let i = 0; i < g.v; i++) if (remap[i] !== 0xffffffff) d.set(s.data.subarray(i * s.stride, (i + 1) * s.stride), remap[i] * s.stride);
				const c = E.encodeVertexBuffer(d, n, s.stride);
				const back = new Uint8Array(n * s.stride);
				D.decodeVertexBuffer(back, n, s.stride, c);
				if (Buffer.compare(back, d)) throw new Error(`${name}/${g.key}/${s.name} does not read back`);
				h.s.push([s.name, s.size, s.out, s.stride, put(c), ...(s.lo ? [s.lo.map((x) => +x.toFixed(6)), s.st.map((x) => +x.toPrecision(9))] : [])]);
			}
			const c = E.encodeIndexBuffer(new Uint8Array(idx.buffer), idx.length, 4);
			const back = new Uint32Array(idx.length);
			D.decodeIndexBuffer(new Uint8Array(back.buffer), idx.length, 4, c);
			// the codec may turn a triangle's corners round, never its direction
			for (let i = 0; i < idx.length; i += 3) {
				const [a, b, e] = [idx[i], idx[i + 1], idx[i + 2]];
				const k = back[i] === a ? 0 : back[i] === b ? 1 : 2;
				const w = [a, b, e];
				if (back[i] !== w[k] || back[i + 1] !== w[(k + 1) % 3] || back[i + 2] !== w[(k + 2) % 3]) throw new Error(`${name}/${g.key}: triangles do not read back`);
			}
			h.n = put(c);
			// for far away: the same corners, fewer triangles; off by 2.5 cm (from 40 m) or 8 cm (from 130 m), under a pixel
			const place = g.streams[0];
			const soft = g.streams[2].data;
			let leaves = 0;
			const pos = new Float32Array(n * 3);
			const [q, kind] = [new Uint16Array(place.data.buffer), new Uint16Array(soft.buffer)];
			for (let i = 0; i < g.v; i++) if (remap[i] !== 0xffffffff) for (let k = 0; k < 3; k++) pos[remap[i] * 3 + k] = q[i * 4 + k] * place.st[k];
			for (let i = 0; i < g.v; i++) leaves += sway[kind[i * 2]] ? 1 : 0;
			h.l = [];
			if (idx.length > 1800 && leaves < g.v * 0.3 && name !== 'lahan' && name !== 'saluran' && !g.key.startsWith('isi'))
				for (const off of [0.025, 0.08]) {
					const [less] = M.simplify(idx, pos, 3, 0, off, ['ErrorAbsolute', 'Prune']);
					E.reorderMesh(less.slice(), true, false);
					h.l.push([less.length, less.length ? put(E.encodeIndexBuffer(new Uint8Array(less.buffer, less.byteOffset, less.byteLength), less.length, 4)) : 0]);
				}
			(tally[g.key.split('_')[0]] ??= [0, 0, 0]).forEach((_, k, t) => (t[k] += (k ? (h.l[k - 1]?.[0] ?? idx.length) : idx.length) / 3e3));
			far[0] += (h.l[0]?.[0] ?? idx.length) / 3, far[1] += (h.l[1]?.[0] ?? idx.length) / 3;
			tris += idx.length / 3;
			head[g.key] = h;
		}
		const all = Buffer.concat(blobs);
		const z = Z(all);
		if (Buffer.compare(zlib.zstdDecompressSync(z), all)) throw new Error(`${name} does not unzip`);
		parentPort.postMessage({name, head, raw: all.length, z, tris, far, tally});
	});
} else {
	const names = [...fs.readdirSync(MODEL).filter((f) => f.endsWith('.bin') && !/^(uji|rumput-titik)\./.test(f)).map((f) => f.slice(0, -4))];
	const size = (n) => fs.statSync(path.join(MODEL, `${n}.bin`)).size;
	names.sort((a, b) => size(b) - size(a));
	const done = [];
	let k = 0;
	await Promise.all(Array.from({length: 10}, () => new Promise((ok, fail) => {
		const w = new Worker(new URL(import.meta.url));
		const next = () => (k < names.length ? w.postMessage(names[k++]) : (w.terminate(), ok()));
		w.on('message', (m) => (done.push(m), next()));
		w.on('error', fail);
		next();
	})));
	// where the grass stands: x z y size turn kind, in columns
	const f = fs.readFileSync(path.join(MODEL, 'rumput-titik.bin'));
	const dots = new Float32Array(f.buffer.slice(f.byteOffset, f.byteOffset + f.length));
	const n = dots.length / 6;
	const STEPS = [0.04, 0.01, 0.04, 0.05, 0.2, 1];
	const lo = STEPS.map((_, c) => { let a = Infinity; for (let i = 0; i < n; i++) a = Math.min(a, dots[i * 6 + c]); return a; });
	const cols = STEPS.map((s, c) => {
		const d = new Uint8Array(n * 2);
		let last = 0;
		for (let i = 0; i < n; i++) {
			const q = Math.round((dots[i * 6 + c] - lo[c]) / s);
			const e = c === 0 || c === 2 ? (q - last) & 65535 : q;
			last = q, (d[i] = e & 255), (d[n + i] = e >> 8);
		}
		return d;
	});
	const raw = Buffer.concat(cols);
	done.push({name: '#titik', head: {n, lo, st: STEPS}, raw: raw.length, z: Z(raw), tris: 0});

	done.sort((a, b) => b.z.length - a.z.length);
	const out = path.join(HERE, 'files');
	fs.mkdirSync(out, {recursive: true});
	const bins = [[], []];
	const weigh = (l) => l.reduce((s, x) => s + x.z.length, 0);
	for (const m of done) (weigh(bins[0]) <= weigh(bins[1]) ? bins[0] : bins[1]).push(m);
	bins.forEach((list, i) => {
		const [blob, models] = [[], {}];
		let at = 0;
		for (const m of list) models[m.name] = [at, m.z.length, m.raw, m.head], (at += m.z.length), blob.push(m.z);
		const pad = (b, by) => Buffer.concat([b, Buffer.alloc(-b.length & 3, by)]);
		const bin = pad(Buffer.concat(blob), 0);
		const json = pad(Buffer.from(JSON.stringify({asset: {version: '2.0', generator: 'desa/bank/pak.mjs'}, buffers: [{byteLength: bin.length}], extras: {models}})), 32);
		const h = Buffer.alloc(20), c = Buffer.alloc(8);
		h.write('glTF', 0, 'latin1'), h.writeUInt32LE(2, 4), h.writeUInt32LE(28 + json.length + bin.length, 8), h.writeUInt32LE(json.length, 12), h.write('JSON', 16, 'latin1');
		c.writeUInt32LE(bin.length, 0), c.write('BIN\0', 4, 'latin1');
		fs.writeFileSync(path.join(out, `desa-${i + 1}.glb`), Buffer.concat([h, json, c, bin]));
		console.log(`desa-${i + 1}.glb`, ((28 + json.length + bin.length) / 1e6).toFixed(1), 'MB, header', (json.length / 1e6).toFixed(2));
	});
	console.log(done.length, 'models,', (done.reduce((s, m) => s + m.tris, 0) / 1e6).toFixed(1), 'M triangles, far', [0, 1].map((k) => (done.reduce((s, m) => s + (m.far?.[k] ?? 0), 0) / 1e6).toFixed(2)).join(' / '), 'M; largest:', done.slice(0, 12).map((m) => `${m.name} ${(m.z.length / 1e6).toFixed(2)}`).join(', '));
	const t = {};
	for (const m of done) for (const [k, v] of Object.entries(m.tally ?? {})) (t[k] ??= [0, 0, 0]).forEach((_, i, a) => (a[i] += v[i]));
	console.log('thousands of triangles, near / far / farther:', Object.entries(t).sort((a, b) => b[1][1] - a[1][1]).slice(0, 12).map(([k, v]) => `${k} ${v.map(Math.round).join('/')}`).join(', '));
}
