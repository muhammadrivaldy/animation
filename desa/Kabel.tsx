/** Wires between the poles: three for the current, a messy bundle for phone and internet, and a line to every house nearby. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {random} from './geometry';
import {HOUSES} from './layout';
import {TIANG, type Tiang} from './susunan';

type V3 = [number, number, number];
/** A wire hanging `sag` metres low, as a thin square tube. */
const wire = (a: V3, b: V3, sag: number, r: number, pos: number[], idx: number[]) => {
	const n = 14;
	const at = pos.length / 3;
	const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
	const l = Math.hypot(dx, dz) || 1;
	const [sx, sz] = [(-dz / l) * r, (dx / l) * r];
	for (let i = 0; i <= n; i++) {
		const u = i / n;
		const [x, y, z] = [a[0] + dx * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + dz * u];
		pos.push(x + sx, y, z + sz, x, y + r, z, x - sx, y, z - sz, x, y - r, z);
		if (i < n) for (let k = 0; k < 4; k++) {
			const [p, q] = [at + i * 4 + k, at + i * 4 + ((k + 1) % 4)];
			idx.push(p, q, q + 4, p, q + 4, p + 4);
		}
	}
};
const build = () => {
	const [pos, idx]: [number[], number[]] = [[], []];
	const r = random(77);
	const cross = (t: Tiang, off: number, y: number): V3 => [t.x - t.dir[1] * off, y, t.z + t.dir[0] * off];
	for (const chain of TIANG)
		chain.slice(1).forEach((q, i) => {
			const p = chain[i];
			const far = Math.hypot(q.x - p.x, q.z - p.z);
			if (far > 75) return;
			for (const off of [-0.62, 0, 0.62]) wire(cross(p, off, off ? 8.6 : 9.1), cross(q, off, off ? 8.6 : 9.1), far * 0.018, 0.009, pos, idx);
			for (let k = 0; k < 3; k++) wire(cross(p, 0.13, 7.46 + k * 0.12), cross(q, 0.13, 7.46 + k * 0.12), far * 0.02, 0.008, pos, idx);
			for (let k = 0; k < 4; k++) wire(cross(p, 0.1, 6.3 - k * 0.09), cross(q, 0.1, 6.3 - k * 0.09), far * (0.022 + 0.022 * r()), 0.009 + 0.006 * r(), pos, idx);
		});
	const poles = TIANG.flat();
	for (const h of HOUSES) {
		const near = poles.reduce<Tiang | null>((b, p) => (!b || Math.hypot(p.x - h.x, p.z - h.z) < Math.hypot(b.x - h.x, b.z - h.z) ? p : b), null);
		if (!near) continue;
		const d = Math.hypot(near.x - h.x, near.z - h.z);
		if (d > 38 || d < 8) continue;
		const k = (d - 4.4) / d;
		wire(cross(near, 0.1, 6.9), [near.x + (h.x - near.x) * k, h.name === 'rumah 2 lantai' ? 5.8 : 3.0, near.z + (h.z - near.z) * k], d * 0.03, 0.008, pos, idx);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setIndex(idx);
	return g;
};
export const Kabel: React.FC<{eye: V3}> = ({eye}) => {
	const geo = useMemo(build, []);
	return eye[1] > 60 ? null : <mesh geometry={geo}><meshBasicMaterial color="#26282B" side={THREE.DoubleSide} /></mesh>;
};
