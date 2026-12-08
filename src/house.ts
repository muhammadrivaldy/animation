/**
 * Shared house dimensions (1 unit = 1 m). A 6 × 6 m one-storey house on a
 * 3 × 3 column grid, cakar ayam footings, hebel walls, baja ringan gable roof.
 */
import * as THREE from 'three';
import type {InstanceTransform, Vec3} from './components/construction/ConstructionPart';

export const GRID = [-3, 0, 3] as const;
export const COLUMNS: Vec3[] = GRID.flatMap((x) => GRID.map((z) => [x, 0, z] as Vec3));

/** Front corner nearest the camera — used for close-ups. */
export const FRONT_CORNER: Vec3 = [3, 0, 3];

export const LEVEL = {
	soilBottom: -1.45,
	pitBottom: -1.15, // dasar galian (±1 m below ground + lantai kerja)
	lantaiKerjaTop: -1.1,
	sloofBottom: 0,
	sloofTop: 0.2,
	wallTop: 3.0,
	ringTop: 3.2,
	floor: 0.3,
} as const;

export const SLOOF = {w: 0.15, h: 0.2};
export const RING = {w: 0.15, h: 0.2};
export const KOLOM_PRAKTIS = 0.13;
export const WALL_T = 0.1;

// --- Hebel wall layout -------------------------------------------------------

export const COURSES = 13;
export const COURSE_PITCH = (LEVEL.wallTop - LEVEL.sloofTop) / COURSES; // ≈ 0.215 m
export const HEBEL = {l: 0.6, h: COURSE_PITCH - 0.01, t: WALL_T, joint: 0.01};

/** Opening in course units: courses [k0, k1) are cut over [a, b]; course k1 becomes a lintel. */
export type Opening = {a: number; b: number; k0: number; k1: number; kind: 'pintu' | 'jendela'};

export type WallRun = {
	axis: 'x' | 'z';
	/** The fixed coordinate (z for axis x, x for axis z). */
	at: number;
	from: number;
	to: number;
	openings?: Opening[];
};

const half = KOLOM_PRAKTIS / 2;
const spans: [number, number][] = [
	[-3 + half, -half],
	[half, 3 - half],
];

export const DOOR: Opening = {a: 1.0, b: 1.9, k0: 0, k1: 10, kind: 'pintu'};
export const WINDOW: Opening = {a: 0.9, b: 2.1, k0: 4, k1: 10, kind: 'jendela'};

export const WALL_RUNS: WallRun[] = [
	// back walls first (build order: far → near)
	...spans.map(([from, to]) => ({axis: 'x' as const, at: -3, from, to})),
	...spans.map(([from, to]) => ({axis: 'z' as const, at: -3, from, to})),
	{axis: 'z', at: 0, from: -3 + half, to: -half}, // dinding dalam
	{axis: 'x', at: 3, from: spans[0][0], to: spans[0][1]},
	{axis: 'x', at: 3, from: spans[1][0], to: spans[1][1], openings: [DOOR]},
	{axis: 'z', at: 3, from: spans[0][0], to: spans[0][1]},
	{axis: 'z', at: 3, from: spans[1][0], to: spans[1][1], openings: [WINDOW]},
];

const courseY = (k: number) => LEVEL.sloofTop + k * COURSE_PITCH + COURSE_PITCH / 2 - HEBEL.joint / 2;

const place = (run: WallRun, along: number, y: number): Vec3 =>
	run.axis === 'x' ? [along, y, run.at] : [run.at, y, along];

/** Running-bond hebel layout with cut pieces at column faces and openings. Sorted course by course. */
export const hebelLayout = (): InstanceTransform[] => {
	const pieces: {k: number; run: number; t: InstanceTransform}[] = [];
	const pitch = HEBEL.l + HEBEL.joint;

	WALL_RUNS.forEach((run, r) => {
		for (let k = 0; k < COURSES; k++) {
			// Free intervals of this course after removing openings and lintels.
			let free: [number, number][] = [[run.from, run.to]];
			for (const o of run.openings ?? []) {
				const cut: [number, number] | null =
					k >= o.k0 && k < o.k1 ? [o.a, o.b] : k === o.k1 ? [o.a - 0.15, o.b + 0.15] : null;
				if (!cut) continue;
				free = free.flatMap(([u0, u1]) => {
					const out: [number, number][] = [];
					if (cut[0] > u0) out.push([u0, Math.min(u1, cut[0] - HEBEL.joint)]);
					if (cut[1] < u1) out.push([Math.max(u0, cut[1] + HEBEL.joint), u1]);
					return out.filter(([a, b]) => b - a > 0.02);
				});
			}
			const offset = k % 2 === 0 ? 0 : pitch / 2;
			for (const [u0, u1] of free) {
				for (let j = run.from - offset; j < u1; j += pitch) {
					const a = Math.max(u0, j);
					const b = Math.min(u1, j + HEBEL.l);
					if (b - a < 0.05) continue;
					pieces.push({
						k,
						run: r,
						t: {
							position: place(run, (a + b) / 2, courseY(k)),
							rotation: run.axis === 'x' ? [0, 0, 0] : [0, Math.PI / 2, 0],
							scale: [(b - a) / HEBEL.l, 1, 1],
						},
					});
				}
			}
		}
	});

	return pieces.sort((p, q) => p.k - q.k || p.run - q.run).map((p) => p.t);
};

/** Lintel (balok latei) boxes above each opening. */
export const lintels = () =>
	WALL_RUNS.flatMap((run) =>
		(run.openings ?? []).map((o) => {
			const len = o.b - o.a + 0.3;
			const size: Vec3 = run.axis === 'x' ? [len, HEBEL.h, WALL_T + 0.01] : [WALL_T + 0.01, HEBEL.h, len];
			return {size, position: place(run, (o.a + o.b) / 2, courseY(o.k1)), opening: o, run};
		}),
	);

/** Bottom/top Y of an opening in world metres. */
export const openingY = (o: Opening) => ({
	y0: LEVEL.sloofTop + o.k0 * COURSE_PITCH,
	y1: LEVEL.sloofTop + o.k1 * COURSE_PITCH,
});

// --- Geometry helpers --------------------------------------------------------

/** Position + Euler rotation that aligns a +Z-extruded member from a to b. */
export const member = (a: Vec3, b: Vec3, roll = 0) => {
	const va = new THREE.Vector3(...a);
	const vb = new THREE.Vector3(...b);
	const dir = vb.clone().sub(va);
	const length = dir.length();
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
	if (roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
	const e = new THREE.Euler().setFromQuaternion(q);
	const mid = va.add(vb).multiplyScalar(0.5);
	return {position: [mid.x, mid.y, mid.z] as Vec3, rotation: [e.x, e.y, e.z] as Vec3, length};
};

/** Polyline with rounded corners as a Curve (for pipes & conduits). */
export const roundedPath = (pts: Vec3[], radius = 0.08): THREE.CurvePath<THREE.Vector3> => {
	const v = pts.map((p) => new THREE.Vector3(...p));
	const path = new THREE.CurvePath<THREE.Vector3>();
	let cursor = v[0].clone();
	for (let i = 1; i < v.length; i++) {
		const corner = v[i];
		if (i === v.length - 1) {
			path.add(new THREE.LineCurve3(cursor, corner.clone()));
			break;
		}
		const inDir = corner.clone().sub(v[i - 1]).normalize();
		const outDir = v[i + 1].clone().sub(corner).normalize();
		const r = Math.min(radius, corner.distanceTo(v[i - 1]) / 2, corner.distanceTo(v[i + 1]) / 2);
		const p0 = corner.clone().sub(inDir.multiplyScalar(r));
		const p1 = corner.clone().add(outDir.multiplyScalar(r));
		path.add(new THREE.LineCurve3(cursor, p0));
		path.add(new THREE.QuadraticBezierCurve3(p0, corner.clone(), p1));
		cursor = p1;
	}
	return path;
};
