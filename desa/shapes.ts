/** Box-map geometry: roofs, ribbons along lines, and the ground with the kali and the irigasi cut out of it. */
import * as THREE from 'three';
import {direction, type P} from './geometry';
import {random} from './geometry';
import {IRIGASI, KALI, type Petak, type RoofKind} from './layout';

const build = (pos: number[]) => {
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.computeVertexNormals();
	return g;
};
type V = [number, number, number];
const quad = (out: number[], a: V, b: V, c: V, d: V) => out.push(...a, ...b, ...c, ...a, ...c, ...d);

/** Four sloping sides from a rectangle w0 × d0 at y0 up to w1 × d1 at y1, closed below. */
const frustum = (out: number[], w0: number, d0: number, y0: number, w1: number, d1: number, y1: number) => {
	const ring = (w: number, d: number, y: number): V[] => [[-w / 2, y, d / 2], [w / 2, y, d / 2], [w / 2, y, -d / 2], [-w / 2, y, -d / 2]];
	const [a, b] = [ring(w0, d0, y0), ring(w1, d1, y1)];
	for (let i = 0; i < 4; i++) quad(out, a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]);
	quad(out, a[3], a[2], a[1], a[0]);
	quad(out, b[0], b[1], b[2], b[3]);
};

/** Roof standing on y = 0 over a w × d building. */
export const roofGeometry = (kind: RoofKind, w: number, d: number, h: number, over: number) => {
	const out: number[] = [];
	const [W, D] = [w + over * 2, d + over * 2];
	const ridge = (length: number): [number, number] => (W > D ? [length, 0.02] : [0.02, length]);
	const [long, short] = [Math.max(W, D), Math.min(W, D)];
	if (kind === 'datar') frustum(out, W, D, 0, W, D, 0.18);
	if (kind === 'kampung') frustum(out, W, D, 0, ...ridge(long), h);
	if (kind === 'limasan') frustum(out, W, D, 0, ...ridge(Math.max(0.6, long - short * 0.85)), h);
	if (kind === 'joglo') {
		frustum(out, W, D, 0, W * 0.56, D * 0.56, h * 0.32);
		frustum(out, W * 0.56, D * 0.56, h * 0.32, ...(W > D ? [W * 0.3, 0.3] : [0.3, D * 0.3]) as [number, number], h);
	}
	if (kind === 'tajug') {
		frustum(out, W, D, 0, W * 0.66, D * 0.66, h * 0.24);
		frustum(out, W * 0.6, D * 0.6, h * 0.24, W * 0.6, D * 0.6, h * 0.32);
		frustum(out, W * 0.72, D * 0.72, h * 0.32, W * 0.38, D * 0.38, h * 0.56);
		frustum(out, W * 0.33, D * 0.33, h * 0.56, W * 0.33, D * 0.33, h * 0.63);
		frustum(out, W * 0.44, D * 0.44, h * 0.63, 0.05, 0.05, h);
	}
	return build(out);
};

const shift = (line: P[], off: number): P[] =>
	line.map((p, i) => {
		const [x, z] = direction(line, i);
		return [p[0] - z * off, p[1] + x * off];
	});

/** A strip along a line between two sideways offsets, each at its own height. `rough` wears both edges in and out, in metres. */
export const ribbon = (line: P[], a: number, b: number, ya: number, yb = ya, rough = 0) => {
	const wear = (side: P[], base: number): P[] =>
		rough ? side.map((p, i) => {
			const [x, z] = direction(line, i);
			const w = rough * (Math.sin(i * 0.9 + base * 7) * 0.5 + Math.sin(i * 0.37 + base * 3) * 0.6 + Math.sin(i * 2.3) * 0.3);
			return [p[0] - z * w, p[1] + x * w];
		}) : side;
	const [l, r] = [wear(shift(line, a), a), wear(shift(line, b), b)];
	const out: number[] = [];
	for (let i = 0; i < line.length - 1; i++) quad(out, [l[i][0], ya, l[i][1]], [r[i][0], yb, r[i][1]], [r[i + 1][0], yb, r[i + 1][1]], [l[i + 1][0], ya, l[i + 1][1]]);
	const g = build(out);
	return g;
};

export const FAR = 420;
/** Flat land on both sides of the kali, open where the water runs. */
export const landGeometry = () => {
	const half = KALI.w / 2 + KALI.bank;
	const flat = (outline: P[], hole?: P[]) => {
		const s = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
		if (hole) s.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))));
		return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
	};
	const [north, south] = [shift(KALI.line, -half), shift(KALI.line, half)];
	const channel = IRIGASI.line.filter(([, z]) => z > -94);
	const edge = IRIGASI.w / 2 + IRIGASI.bank;
	return [
		flat([[-FAR, -FAR], [FAR, -FAR], ...[...north].reverse()]),
		flat([...south, [FAR, FAR], [-FAR, FAR]], [...shift(channel, -edge), ...shift(channel, edge).reverse()]),
	];
};

/** An uneven patch of ground about w × d, flat on y = 0: trodden yards, fish ponds, sand. */
export const blobGeometry = (w: number, d: number, seed: number) => {
	const rnd = random(seed);
	const [p, q, r] = [rnd() * 6, rnd() * 6, rnd() * 6];
	const shape = new THREE.Shape(
		Array.from({length: 40}, (_, i) => {
			const a = (i / 40) * Math.PI * 2;
			const [c, s] = [Math.cos(a), Math.sin(a)];
			const square = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.72; // between an oval and a box
			const k = square * (0.93 + 0.05 * Math.sin(a * 2 + p) + 0.045 * Math.sin(a * 3 + q) + 0.025 * Math.sin(a * 7 + r));
			return new THREE.Vector2((c * k * w) / 2, (s * k * d) / 2);
		}),
	);
	return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
};

export const sawahGeometry = (fields: Petak[]) => {
	const out: number[] = [];
	for (const {top, bottom} of fields)
		for (let i = 0; i < top.length - 1; i++) quad(out, [top[i][0], 0.08, top[i][1]], [bottom[i][0], 0.08, bottom[i][1]], [bottom[i + 1][0], 0.08, bottom[i + 1][1]], [top[i + 1][0], 0.08, top[i + 1][1]]);
	return build(out);
};
