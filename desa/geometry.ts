/** Flat map maths for the desa: x = east, z = south, metres. No three.js, so the checker can run it in Node. */
export type P = [number, number];
export type Rect = {x: number; z: number; w: number; d: number; rot: number};

export const rad = (deg: number) => (deg * Math.PI) / 180;

/** Local (x right, z front) → world for something at (x, z) turned `rot` degrees. rot 0 faces south, 90 east, 180 north, -90 west. */
export const toWorld = (o: {x: number; z: number; rot: number}, [lx, lz]: P): P => {
	const [s, c] = [Math.sin(rad(o.rot)), Math.cos(rad(o.rot))];
	return [o.x + lx * c + lz * s, o.z - lx * s + lz * c];
};
export const toLocal = (o: {x: number; z: number; rot: number}, [x, z]: P): P => {
	const [s, c] = [Math.sin(rad(o.rot)), Math.cos(rad(o.rot))];
	const [dx, dz] = [x - o.x, z - o.z];
	return [dx * c - dz * s, dx * s + dz * c];
};

export const corners = (r: Rect): P[] =>
	([[-1, -1], [1, -1], [1, 1], [-1, 1]] as P[]).map(([a, b]) => toWorld(r, [(a * r.w) / 2, (b * r.d) / 2]));

/** Do two turned rectangles overlap by more than `slack` metres? */
export const overlap = (a: Rect, b: Rect, slack = 0.05) => {
	const [ca, cb] = [corners(a), corners(b)];
	for (const r of [a.rot, b.rot, a.rot + 90, b.rot + 90]) {
		const [ax, az] = [Math.cos(rad(r)), -Math.sin(rad(r))];
		const span = (c: P[]) => c.map(([x, z]) => x * ax + z * az);
		const [pa, pb] = [span(ca), span(cb)];
		if (Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)) <= slack) return false;
	}
	return true;
};

/** Distance from a point to a rectangle, 0 inside. */
export const rectDistance = (r: Rect, p: P) => {
	const [x, z] = toLocal(r, p);
	return Math.hypot(Math.max(0, Math.abs(x) - r.w / 2), Math.max(0, Math.abs(z) - r.d / 2));
};

/** Smooth line through the given points, about one point per metre. */
export const smooth = (pts: P[]): P[] => {
	const out: P[] = [];
	for (let i = 0; i < pts.length - 1; i++) {
		const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
		const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1])));
		for (let k = 0; k < n; k++) {
			const t = k / n;
			const f = (j: 0 | 1) =>
				0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
			out.push([f(0), f(1)]);
		}
	}
	out.push(pts[pts.length - 1]);
	return out;
};

/** Unit direction of a line at point i. */
export const direction = (line: P[], i: number): P => {
	const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
	const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
	return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};
export const lineDistance = (line: P[], [x, z]: P) => {
	let best = Infinity;
	for (const q of line) best = Math.min(best, (q[0] - x) ** 2 + (q[1] - z) ** 2);
	return Math.sqrt(best);
};

export const random = (seed: number) => () => {
	seed = (seed + 0x6d2b79f5) | 0;
	let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
	t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
	return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
