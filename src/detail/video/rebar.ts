/** Merged rebar geometry builders (one mesh per cage keeps draw calls low). */
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {V3} from '../geometry';

/** Tube along a polyline with rounded bends (bar with hooks / L-feet). */
export const barGeo = (pts: V3[], r: number, bend = 0.04): THREE.BufferGeometry => {
	const v = pts.map((p) => new THREE.Vector3(...p));
	const path = new THREE.CurvePath<THREE.Vector3>();
	let cursor = v[0].clone();
	for (let i = 1; i < v.length; i++) {
		if (i === v.length - 1) {
			path.add(new THREE.LineCurve3(cursor, v[i].clone()));
			break;
		}
		const inD = v[i].clone().sub(v[i - 1]).normalize();
		const outD = v[i + 1].clone().sub(v[i]).normalize();
		const p0 = v[i].clone().sub(inD.multiplyScalar(bend));
		const p1 = v[i].clone().add(outD.multiplyScalar(bend));
		path.add(new THREE.LineCurve3(cursor, p0));
		path.add(new THREE.QuadraticBezierCurve3(p0, v[i].clone(), p1));
		cursor = p1;
	}
	const segs = Math.max(2, (v.length - 1) * 12);
	return new THREE.TubeGeometry(path, segs, r, 8, false);
};

/** Closed rounded-rectangle hoop (sengkang). plane: 'xz' (column), 'yz' (beam along x), 'xy' (beam along z). */
export const hoopGeo = (c: V3, a: number, b: number, r: number, plane: 'xz' | 'yz' | 'xy', corner = 0.02): THREE.BufferGeometry => {
	const ha = a / 2 - corner;
	const hb = b / 2 - corner;
	const pts: THREE.Vector3[] = [];
	const corners: [number, number, number][] = [[ha, hb, 0], [-ha, hb, Math.PI / 2], [-ha, -hb, Math.PI], [ha, -hb, -Math.PI / 2]];
	for (const [cu, cv, a0] of corners)
		for (let i = 0; i <= 3; i++) {
			const ang = a0 + (i / 3) * (Math.PI / 2);
			const u = cu + Math.cos(ang) * corner;
			const w = cv + Math.sin(ang) * corner;
			if (plane === 'xz') pts.push(new THREE.Vector3(c[0] + u, c[1], c[2] + w));
			else if (plane === 'yz') pts.push(new THREE.Vector3(c[0], c[1] + w, c[2] + u));
			else pts.push(new THREE.Vector3(c[0] + u, c[1] + w, c[2]));
		}
	return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), 32, r, 6, true);
};

export const merge = (geos: THREE.BufferGeometry[]) => {
	const g = mergeGeometries(geos.map((x) => (x.index ? x : x)));
	geos.forEach((x) => x.dispose());
	return g;
};

/** Evenly spaced values from a to b (inclusive) with roughly `step` spacing. */
export const spaced = (a: number, b: number, step: number) => {
	const n = Math.max(1, Math.round((b - a) / step));
	return Array.from({length: n + 1}, (_, i) => a + ((b - a) * i) / n);
};
