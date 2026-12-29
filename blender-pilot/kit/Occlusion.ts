/**
 * Occlusion for the 2D pemeran. The cast is an HTML overlay drawn on top of the 3D canvas, so without this a figure
 * standing behind a wall shows straight through it. HARD RULE (user, 2026-12-21): a figure behind a wall, ceiling,
 * closed door … must be hidden by it, exactly where that surface covers it on screen.
 *
 * How: the scene lists its opaque surfaces as planar occluders (a convex outer polygon with optional holes for doors
 * and windows). For each figure, every occluder whose plane separates the camera from the figure is projected to the
 * screen (clipped at the near plane) and cut out of the figure with a CSS mask. A figure in front of a wall, or seen
 * through a hole in it, stays visible.
 *
 *   const view = makeView(pose, width, height);
 *   const mask = occlusionMask(view, OCCLUDERS(t), feet, heightM);   // undefined = fully visible
 *   <div style={{position: 'absolute', inset: 0, ...maskStyle(mask)}}>{figure}</div>
 */
import * as THREE from 'three';
import type React from 'react';
import {type V3} from './lib/geometry';

export type Occluder = {outer: V3[]; holes?: V3[][]};
type Rect2 = {a0: number; a1: number; y0: number; y1: number};

/** A wall in the plane x = const, spanning z0…z1 and y0…y1; holes in (z, y). */
export const wallX = (x: number, z0: number, z1: number, y0: number, y1: number, holes: Rect2[] = []): Occluder => ({
	outer: [
		[x, y0, z0],
		[x, y0, z1],
		[x, y1, z1],
		[x, y1, z0],
	],
	holes: holes.map((h) => [
		[x, h.y0, h.a0],
		[x, h.y0, h.a1],
		[x, h.y1, h.a1],
		[x, h.y1, h.a0],
	]),
});

/** A wall in the plane z = const, spanning x0…x1 and y0…y1; holes in (x, y). */
export const wallZ = (z: number, x0: number, x1: number, y0: number, y1: number, holes: Rect2[] = []): Occluder => ({
	outer: [
		[x0, y0, z],
		[x1, y0, z],
		[x1, y1, z],
		[x0, y1, z],
	],
	holes: holes.map((h) => [
		[h.a0, h.y0, z],
		[h.a1, h.y0, z],
		[h.a1, h.y1, z],
		[h.a0, h.y1, z],
	]),
});

/** A horizontal slab (ceiling, floor above) at height y. */
export const slab = (y: number, x0: number, x1: number, z0: number, z1: number): Occluder => ({
	outer: [
		[x0, y, z0],
		[x1, y, z0],
		[x1, y, z1],
		[x0, y, z1],
	],
});

/** Shift every point of an occluder (local → world). */
export const moved = (o: Occluder, d: V3): Occluder => {
	const m = (p: V3): V3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
	return {outer: o.outer.map(m), holes: o.holes?.map((h) => h.map(m))};
};

export type View = {cam: THREE.PerspectiveCamera; width: number; height: number};

/** A camera matching the scene pose, for projection and near-plane clipping. */
export const makeView = (pose: {p: V3; tg: V3; fov: number}, width: number, height: number, near = 0.05): View => {
	const cam = new THREE.PerspectiveCamera(pose.fov, width / height, near, 600);
	cam.position.set(...pose.p);
	cam.lookAt(...pose.tg);
	cam.updateMatrixWorld();
	cam.updateProjectionMatrix();
	return {cam, width, height};
};

const sideOf = (o: Occluder, q: THREE.Vector3) => {
	const [a, b, c] = o.outer.map((p) => new THREE.Vector3(...p));
	const n = b.clone().sub(a).cross(c.clone().sub(a));
	return Math.sign(n.dot(q.clone().sub(a)));
};

/** Ring → screen polygon, clipped against the near plane in view space. */
const toScreen = (view: View, ring: V3[]): [number, number][] => {
	const near = view.cam.near + 1e-3;
	const vs = ring.map((p) => new THREE.Vector3(...p).applyMatrix4(view.cam.matrixWorldInverse));
	const kept: THREE.Vector3[] = [];
	for (let i = 0; i < vs.length; i++) {
		const a = vs[i];
		const b = vs[(i + 1) % vs.length];
		const ina = -a.z >= near;
		const inb = -b.z >= near;
		if (ina) kept.push(a);
		if (ina !== inb) {
			const k = (-near - a.z) / (b.z - a.z);
			kept.push(a.clone().lerp(b, k));
		}
	}
	return kept.map((v) => {
		const s = v.clone().applyMatrix4(view.cam.projectionMatrix);
		return [((s.x + 1) / 2) * view.width, ((1 - s.y) / 2) * view.height];
	});
};

const pts = (poly: [number, number][]) => poly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/**
 * Mask (CSS url) that cuts out of a figure every occluder between it and the camera, or undefined when nothing hides
 * it. `feet` is where it stands, `hM` its height in metres (the side test uses its middle).
 */
export const occlusionMask = (view: View, occ: Occluder[], feet: V3, hM: number): string | undefined => {
	const mid = new THREE.Vector3(feet[0], feet[1] + hM * 0.5, feet[2]);
	const eye = view.cam.position;
	const shapes: string[] = [];
	for (const o of occ) {
		const se = sideOf(o, eye);
		const sf = sideOf(o, mid);
		if (se === 0 || sf === 0 || se === sf) continue;
		const outer = toScreen(view, o.outer);
		if (outer.length < 3) continue;
		const holes = (o.holes ?? []).map((h) => toScreen(view, h)).filter((h) => h.length >= 3);
		const d = [outer, ...holes].map((r) => `M${pts(r)}Z`).join(' ');
		shapes.push(`<path d='${d}' fill='black' fill-rule='evenodd'/>`);
	}
	if (!shapes.length) return undefined;
	const {width: w, height: h} = view;
	const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><defs><mask id='m' maskUnits='userSpaceOnUse' x='0' y='0' width='${w}' height='${h}'><rect width='${w}' height='${h}' fill='white'/>${shapes.join('')}</mask></defs><rect width='${w}' height='${h}' fill='white' mask='url(#m)'/></svg>`;
	return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
};

/** Style for the full-frame wrapper of one figure. */
export const maskStyle = (mask: string | undefined): React.CSSProperties =>
	mask ? {maskImage: mask, WebkitMaskImage: mask, maskSize: '100% 100%', WebkitMaskSize: '100% 100%', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat'} : {};
