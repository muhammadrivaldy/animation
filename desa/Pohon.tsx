/**
 * The approved trees (mango, beringin, bamboo, banana) at every spot of the map. Each is mounted once, unseen; all its trees
 * share that one's shapes and paint, so a hundred cost little memory. Far away a tree keeps every 4th or 16th leaf, larger.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {PohonBambuBlender} from '../blender-pilot/PohonBambuBlender';
import {PohonBeringinBlender} from '../blender-pilot/PohonBeringinBlender';
import {PohonManggaBlender} from '../blender-pilot/PohonManggaBlender';
import {PohonPisangBlender} from '../blender-pilot/PohonPisangBlender';
import {random} from './geometry';
import {TREE_SIZE, TREES, type TreeKind} from './layout';

type V3 = [number, number, number];
const WIND = 0.3;
const JENIS: {kind: TreeKind; build: (t: number) => React.ReactNode; height: number}[] = [
	{kind: 'mangga', build: (t) => <PohonManggaBlender t={t} wind={WIND} fruit={0.7} ripe={0.45} />, height: 6},
	{kind: 'beringin', build: (t) => <PohonBeringinBlender t={t} wind={WIND} />, height: 13},
	{kind: 'bambu', build: (t) => <PohonBambuBlender t={t} wind={WIND} />, height: 9},
	{kind: 'pisang', build: (t) => <PohonPisangBlender t={t} wind={WIND} />, height: 3.4},
];

/** Every `step`th leaf, grown to cover the same area. */
const thin = new WeakMap<THREE.BufferGeometry, Map<number, {geo: THREE.BufferGeometry; at: THREE.InstancedBufferAttribute; n: number}>>();
const thinned = (m: THREE.InstancedMesh, step: number) => {
	const all = thin.get(m.geometry) ?? new Map();
	thin.set(m.geometry, all);
	const hit = all.get(step);
	if (hit) return hit as {geo: THREE.BufferGeometry; at: THREE.InstancedBufferAttribute; n: number};
	const n = Math.ceil(m.count / step);
	const geo = m.geometry.clone();
	for (const [name, a] of Object.entries(m.geometry.attributes)) {
		if (!(a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute) continue;
		const out = new Float32Array(n * a.itemSize);
		for (let i = 0; i < n; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i * step, k);
		geo.setAttribute(name, new THREE.InstancedBufferAttribute(out, a.itemSize));
	}
	const mats = new Float32Array(n * 16);
	const grow = Math.sqrt(step) * 0.92;
	for (let i = 0; i < n; i++) for (let k = 0; k < 16; k++) mats[i * 16 + k] = m.instanceMatrix.array[i * step * 16 + k] * (k < 12 ? grow : 1);
	const made = {geo, at: new THREE.InstancedBufferAttribute(mats, 16), n};
	all.set(step, made);
	return made;
};

/** Trunks and stems from far away: corners within 3 or 9 cm of each other become one, and what falls flat goes. */
const less = new WeakMap<THREE.BufferGeometry, (THREE.BufferGeometry | undefined)[]>();
const ringkas = (geo: THREE.BufferGeometry, level: number) => {
	if (!level || !geo.index || geo.index.count < 3000) return geo;
	const all = less.get(geo) ?? [];
	less.set(geo, all);
	const hit = all[level];
	if (hit) return hit;
	const cell = [0, 0.03, 0.09][level];
	const p = geo.attributes.position;
	// a stem or part of its own may be hidden or sway by itself: never tied to another
	const part = Object.entries(geo.attributes).find(([n, a]) => a.itemSize === 1 && /bagian|batang|part/i.test(n))?.[1];
	const first = new Map<number, number>();
	const to = new Uint32Array(p.count);
	for (let i = 0; i < p.count; i++) {
		const at = (Math.round(p.getX(i) / cell) + 1024) * 4194304 + (Math.round(p.getY(i) / cell) + 1024) * 2048 + Math.round(p.getZ(i) / cell) + 1024 + (part ? Math.round(part.getX(i) * 4) * 2 ** 35 : 0);
		const was = first.get(at);
		if (was === undefined) first.set(at, i);
		to[i] = was ?? i;
	}
	const idx: number[] = [];
	const seen = new Set<string>();
	for (let i = 0; i < geo.index.count; i += 3) {
		const [a, b, c] = [to[geo.index.getX(i)], to[geo.index.getX(i + 1)], to[geo.index.getX(i + 2)]];
		if (a === b || b === c || a === c) continue;
		const low = Math.min(a, b, c);
		const key = low === a ? `${a},${b},${c}` : low === b ? `${b},${c},${a}` : `${c},${a},${b}`;
		if (!seen.has(key)) seen.add(key), idx.push(a, b, c);
	}
	const g = new THREE.BufferGeometry();
	for (const [name, a] of Object.entries(geo.attributes)) g.setAttribute(name, a);
	g.setIndex(idx);
	[g.boundingBox, g.boundingSphere] = [geo.boundingBox, geo.boundingSphere];
	return (all[level] = g);
};

const balls = new WeakMap<THREE.BufferAttribute, THREE.Sphere>();
const lingkup = (m: THREE.InstancedMesh) => {
	let s = balls.get(m.instanceMatrix);
	if (!s) {
		const box = new THREE.Box3();
		const p = new THREE.Vector3();
		for (let i = 0; i < m.count; i++) box.expandByPoint(p.fromArray(m.instanceMatrix.array, i * 16 + 12));
		s = box.getBoundingSphere(new THREE.Sphere());
		s.radius += 1;
		balls.set(m.instanceMatrix, s);
	}
	return s;
};

/** The same tree again: new objects, shared shapes and paint. `level` 0 near, 1 middle, 2 far. */
const salin = (src: THREE.Object3D, level: number): THREE.Object3D => {
	const out = new THREE.Group();
	out.position.copy(src.position);
	out.quaternion.copy(src.quaternion);
	out.scale.copy(src.scale);
	for (const c of src.children) {
		const mesh = c as THREE.Mesh;
		if (!mesh.isMesh) {
			if (level === 0 || c.children.length > 3) out.add(salin(c, level));
			continue;
		}
		const ink = (mesh.material as THREE.MeshBasicMaterial).isMeshBasicMaterial;
		if (ink && level === 2) continue;
		let copy: THREE.Mesh;
		const many = c as THREE.InstancedMesh;
		if (many.isInstancedMesh) {
			const step = [1, 4, 16][level];
			if (many.count < 2000 && level > 0) continue; // fallen leaves
			const t = step === 1 ? {geo: many.geometry, at: many.instanceMatrix, n: many.count} : thinned(many, step);
			const im = new THREE.InstancedMesh(t.geo, many.material, 0);
			im.instanceMatrix = t.at as THREE.InstancedBufferAttribute;
			im.count = t.n;
			copy = im;
		} else copy = new THREE.Mesh(ringkas(mesh.geometry, level), mesh.material);
		copy.position.copy(mesh.position);
		copy.quaternion.copy(mesh.quaternion);
		copy.scale.copy(mesh.scale);
		copy.castShadow = mesh.castShadow;
		copy.receiveShadow = mesh.receiveShadow;
		copy.customDepthMaterial = mesh.customDepthMaterial;
		// leaves are placed by their instances: measure those, so a tree out of sight costs nothing
		if (many.isInstancedMesh) (copy as THREE.InstancedMesh).boundingSphere = lingkup(many);
		out.add(copy);
	}
	return out;
};

const LEVEL = [48, 125];
const Satu: React.FC<{jenis: (typeof JENIS)[number]; eye: V3; t: number; hemat?: boolean}> = ({jenis, eye, t, hemat}) => {
	const cetak = useRef<THREE.Group>(null);
	const kebun = useRef<THREE.Group>(null);
	const spots = useMemo(() => {
		const r = random(jenis.kind.length * 31);
		return TREES.filter((q) => q.kind === jenis.kind).map((q) => ({...q, rot: r() * Math.PI * 2, s: (TREE_SIZE[jenis.kind][0] / jenis.height) * q.size}));
	}, [jenis]);
	const kept = useRef(new Map<string, THREE.Object3D>());
	// filled before the frame is drawn, not by another render, so the very first picture already has its trees
	useLayoutEffect(() => {
		const shown = spots.map((q, i) => {
				const d = Math.hypot(q.x - eye[0], eye[1], q.z - eye[2]);
				const level = hemat ? 2 : d < LEVEL[0] * (jenis.kind === 'beringin' ? 1.8 : 1) ? 0 : d < LEVEL[1] ? 1 : 2;
				const key = `${i}_${level}`;
				let tree = kept.current.get(key);
				if (!tree) {
					tree = new THREE.Group();
					for (const c of cetak.current!.children) tree.add(salin(c, level));
					tree.position.set(q.x, 0, q.z);
					tree.rotation.y = q.rot;
					tree.scale.setScalar(q.s);
					kept.current.set(key, tree);
				}
				return tree;
		});
		const holder = kebun.current!;
		const now = new Set(shown);
		for (const c of [...holder.children]) if (!now.has(c)) holder.remove(c);
		for (const c of shown) if (c.parent !== holder) holder.add(c);
	});
	return (
		<>
			<group ref={cetak} visible={false}>{jenis.build(t)}</group>
			<group ref={kebun} dispose={null} />
		</>
	);
};
export const Pohon: React.FC<{eye: V3; t?: number; hemat?: boolean}> = ({eye, t = 0, hemat}) => (
	<>
		{JENIS.map((j) => (
			<Satu key={j.kind} jenis={j} eye={eye} t={t} hemat={hemat} />
		))}
	</>
);
