import * as THREE from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Brush, Evaluator, INTERSECTION, SUBTRACTION} from 'three-bvh-csg';
import {mulberry32} from './textures';

export type V3 = [number, number, number];

/**
 * World-scale planar UVs per triangle (dominant normal axis): textures keep
 * the same real size on every face, whatever the box/CSG proportions.
 */
export const worldUV = (geo: THREE.BufferGeometry, scale = 1, offset: V3 = [0, 0, 0]): THREE.BufferGeometry => {
	const g = geo.index ? geo.toNonIndexed() : geo;
	const pos = g.getAttribute('position');
	const uv = new Float32Array(pos.count * 2);
	const a = new THREE.Vector3();
	const b = new THREE.Vector3();
	const c = new THREE.Vector3();
	const n = new THREE.Vector3();
	for (let i = 0; i < pos.count; i += 3) {
		a.fromBufferAttribute(pos, i);
		b.fromBufferAttribute(pos, i + 1);
		c.fromBufferAttribute(pos, i + 2);
		n.subVectors(c, b).cross(a.clone().sub(b)).normalize();
		const ax = Math.abs(n.x);
		const ay = Math.abs(n.y);
		const az = Math.abs(n.z);
		for (let k = 0; k < 3; k++) {
			const p = [a, b, c][k];
			const x = p.x + offset[0];
			const y = p.y + offset[1];
			const z = p.z + offset[2];
			let u: number, v: number;
			if (ay >= ax && ay >= az) [u, v] = [x, -z];
			else if (ax >= az) [u, v] = [z, y];
			else [u, v] = [x, y];
			uv[(i + k) * 2] = u * scale;
			uv[(i + k) * 2 + 1] = v * scale;
		}
	}
	g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	g.computeVertexNormals();
	return g;
};

/** Box from min/max corners, positioned in world space (geometry baked). */
export const boxFromBounds = (min: V3, max: V3): THREE.BufferGeometry => {
	const g = new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
	g.translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
	return g;
};

/** Square frustum (sloped pit / talud) between y0 (half-size h0) and y1 (half-size h1). */
export const squareFrustum = (center: [number, number], y0: number, h0: number, y1: number, h1: number) => {
	const g = new THREE.CylinderGeometry(h1 * Math.SQRT2, h0 * Math.SQRT2, y1 - y0, 4, 1);
	g.rotateY(Math.PI / 4);
	g.translate(center[0], (y0 + y1) / 2, center[1]);
	return g;
};

const evaluator = new Evaluator();
evaluator.attributes = ['position', 'normal'];
evaluator.useGroups = false;

const brush = (g: THREE.BufferGeometry) => {
	const geo = g.clone();
	geo.deleteAttribute('uv');
	const b = new Brush(mergeVertices(geo));
	b.updateMatrixWorld();
	return b;
};

export const csgSubtract = (base: THREE.BufferGeometry, cutters: THREE.BufferGeometry[]) => {
	let result = brush(base);
	for (const c of cutters) {
		result = evaluator.evaluate(result, brush(c), SUBTRACTION);
		result.updateMatrixWorld();
	}
	return result.geometry;
};

export const csgIntersect = (a: THREE.BufferGeometry, b: THREE.BufferGeometry) =>
	evaluator.evaluate(brush(a), brush(b), INTERSECTION).geometry;

/** Everything in front of the section plane z = 0 (to be removed). */
export const FRONT_HALF = boxFromBounds([-50, -50, 0], [50, 50, 50]);

/** Lumpy mound (spoil heap, sand pile): welded icosphere, displaced, squashed to a heap. */
export const mound = (radius: number, height: number, seed: number, detail = 3) => {
	const ico = new THREE.IcosahedronGeometry(1, detail);
	ico.deleteAttribute('uv');
	ico.deleteAttribute('normal');
	const g = mergeVertices(ico); // weld first so displacement can't open cracks
	const rnd = mulberry32(seed);
	const pos = g.getAttribute('position');
	const v = new THREE.Vector3();
	const lobes = Array.from({length: 7}, () => ({
		d: new THREE.Vector3(rnd() - 0.5, rnd() * 0.6, rnd() - 0.5).normalize(),
		k: 0.08 + rnd() * 0.12,
	}));
	const uv = new Float32Array(pos.count * 2);
	for (let i = 0; i < pos.count; i++) {
		v.fromBufferAttribute(pos, i);
		let r = 1;
		for (const l of lobes) r += l.k * Math.max(0, v.dot(l.d)) ** 2;
		r += (rnd() - 0.5) * 0.06;
		v.multiplyScalar(r);
		if (v.y < 0) v.y = -0.02;
		const x = v.x * radius;
		const y = v.y * height;
		const z = v.z * radius;
		pos.setXYZ(i, x, y, z);
		uv[i * 2] = x; // planar top-down UVs, 1 tile per metre
		uv[i * 2 + 1] = z + y * 0.5;
	}
	g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	g.computeVertexNormals();
	return g;
};
