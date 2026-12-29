/**
 * Loads a GLB made in Blender and returns its nodes by name. Suspends while loading: <ThreeCanvas> holds the
 * Remotion render until suspended children are ready, so no frame is captured without the model.
 */
import {use} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

export type Nodes = Record<string, THREE.Object3D>;
const cache = new Map<string, Promise<Nodes>>();

const load = (url: string) => {
	const hit = cache.get(url);
	if (hit) return hit;
	const p = new GLTFLoader().loadAsync(url).then(({scene}) => {
		const nodes: Nodes = {};
		scene.traverse((o) => (nodes[o.name] = o));
		return nodes;
	});
	cache.set(url, p);
	return p;
};

export const useGlb = (url: string): Nodes => use(load(url));

export const geoOf = (nodes: Nodes, name: string) => (nodes[name] as THREE.Mesh).geometry;

const skins = new Map<string, Promise<THREE.Texture>>();

/**
 * A surface painted by the Blender script. Suspends like useGlb.
 * tiles: repeats both ways with v up (bark); otherwise laid out for GLB UVs. color: false for data such as relief.
 */
export const useSkin = (url: string, tiles = false, color = true): THREE.Texture => {
	let p = skins.get(url);
	if (!p) {
		p = new THREE.TextureLoader().loadAsync(url).then((tex) => {
			tex.flipY = tiles;
			tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
			tex.wrapS = THREE.RepeatWrapping;
			tex.wrapT = tiles ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
			tex.anisotropy = 8;
			return tex;
		});
		skins.set(url, p);
	}
	return use(p);
};
