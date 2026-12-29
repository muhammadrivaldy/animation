/**
 * Pohon mangga grown and painted in Blender (source/pohon_mangga.py), lit here for the Site Cutaway scenes.
 * The model is 6 m tall. `t` drives the wind; `fruit`, `ripe` and `grow` are 0..1 and can follow the voice-over.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {INK} from './kit/lib/ToonMaterial';
import {BarkLook, clamp01, easeOutBack, leafInk, leafMaterial, leafShadow, Leaves, LeafLook, Parts, patch, readLeaves, readWood, SKYLIGHT, softRamp, swap, windField, woodInk, woodMaterial, woodShadow} from './plantKit';
import {geoOf, useGlb, useSkin} from './useGlb';

const file = {
	model: new URL('./models/pohon-mangga.glb', import.meta.url).href,
	leaf: new URL('./models/pohon-mangga-daun.png', import.meta.url).href,
	bark: new URL('./models/pohon-mangga-kulit.png', import.meta.url).href,
	relief: new URL('./models/pohon-mangga-kulit-relief.png', import.meta.url).href,
	young: new URL('./models/pohon-mangga-buah-muda.png', import.meta.url).href,
	ripe: new URL('./models/pohon-mangga-buah-matang.png', import.meta.url).href,
};
const MODEL_H = 6;
const GUST = {high: [0.9, 6] as [number, number], outer: [0.4, 2.8] as [number, number], lean: 0.09, limb: 0.035, uniforms: {uFruit: {value: 0}}};
const BARK: BarkLook = {
	tile: [0.42, 0.84],
	twig: [[0.17, 0.165, 0.075], [0.2, 0.15, 0.1]],
	twigR: [0.005, 0.02],
	oldR: [0.011, 0.06],
	lichen: [0.42, 0.42, 0.29],
	dirt: [0.13, 0.08, 0.045],
	tint: [1.1, 1.02, 0.9],
};
/** Fruit stalks are part of the wood: state.y = 1 marks them, state.z is their turn. They wait for their mango. */
const STALKS: Parts = {
	hide: 'aState.y > 0.95 && aRadii.x < 0.008 && aState.z > uFruit',
	tone: 'barkTone = mix(barkTone, vec3(0.23, 0.19, 0.055), step(0.95, vState.y) * step(thick, 0.008));',
};
const LEAF: LeafLook = {rows: 7};

/** One mango leaf, unit length along +x, half width along z in `side` (-1..1). uv = (along, side). */
const leafBlade = (() => {
	let g: THREE.BufferGeometry | null = null;
	return () => {
		if (g) return g;
		const shape = [[0, 0.012], [0.07, 0.031], [0.18, 0.068], [0.33, 0.098], [0.5, 0.107], [0.67, 0.093], [0.83, 0.056], [0.94, 0.021], [1, 0.003]];
		const pos: number[] = [];
		const uv: number[] = [];
		const idx: number[] = [];
		shape.forEach(([u, w], i) => {
			for (const v of [-1, 0, 1]) {
				// halves fold up from the midrib, and the margin ripples
				pos.push(u, Math.abs(v) * w * 0.34 + v * 0.012 * Math.sin(u * 11), v * w);
				uv.push(u, v);
			}
			if (i < shape.length - 1)
				for (const j of [0, 1]) {
					const a = i * 3 + j;
					idx.push(a, a + 1, a + 4, a, a + 4, a + 3);
				}
		});
		g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
		g.setIndex(idx);
		g.computeVertexNormals();
		return g;
	};
})();

// ---------------------------------------------------------------------------
// Fruit
// ---------------------------------------------------------------------------

/** Mango skin: young and ripe skins blended by its own ripeness, a soft bloom, a highlight and a shaded rim. */
const mangoSkin = (young: THREE.Texture, ripe: THREE.Texture) => {
	const ripeness = {value: 0};
	const material = patch(new THREE.MeshToonMaterial({map: young, gradientMap: softRamp()}), 'mango', {ripeMap: {value: ripe}, ripeness}, (s) => {
		s.fragmentShader = swap(s.fragmentShader, 'common', '#include <common>\nuniform sampler2D ripeMap;\nuniform float ripeness;');
		s.fragmentShader = swap(
			s.fragmentShader,
			'map_fragment',
			// ripens from the tip up, the way the colour spreads on the fruit
			`float turned = smoothstep(0.0, 1.0, ripeness * 1.8 - (1.0 - vMapUv.y) * 0.8);
			diffuseColor *= mix(texture2D(map, vMapUv), texture2D(ripeMap, vMapUv), turned);`,
		);
		s.fragmentShader = swap(
			s.fragmentShader,
			'opaque_fragment',
			/* glsl */ `vec3 eye = normalize(vViewPosition);
			float shine = dot(normal, normalize(directionalLights[0].direction + eye));
			float rim = 1.0 - max(dot(normal, eye), 0.0);
			outgoingLight *= mix(1.0, 0.6, smoothstep(0.45, 0.95, rim));
			outgoingLight += vec3(0.8, 0.9, 0.85) * 0.09 * smoothstep(0.35, 0.8, rim) * max(normal.y, 0.0);
			outgoingLight += vec3(1.0, 0.94, 0.78) * (0.1 * smoothstep(0.7, 0.97, shine) + 0.42 * smoothstep(0.965, 0.992, shine));
			#include <opaque_fragment>`,
		);
	});
	return {material, ripeness};
};

/** Same colour and skylight as the stalks that are part of the wood mesh, so the join never shows. */
const stalkMaterial = () =>
	patch(new THREE.MeshToonMaterial({color: new THREE.Color(0.23, 0.19, 0.055), gradientMap: softRamp()}), 'stalk', {}, (s) => {
		s.fragmentShader = swap(
			s.fragmentShader,
			'opaque_fragment',
			SKYLIGHT,
		);
	});

const fruitInk = () =>
	patch(new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide}), 'fruit-ink', {}, (s) => {
		s.vertexShader = swap(s.vertexShader, 'begin_vertex', 'vec3 transformed = position + normal * 0.008;');
	});

// ---------------------------------------------------------------------------
// Tree
// ---------------------------------------------------------------------------

type Props = {t?: number; height?: number; fruit?: number; ripe?: number; wind?: number; grow?: number; litter?: boolean};

export const PohonManggaBlender: React.FC<Props> = ({t = 0, height = MODEL_H, fruit = 0.6, ripe = 0, wind = 0.3, grow = 1, litter = true}) => {
	const nodes = useGlb(file.model);
	const leafSkin = useSkin(file.leaf);
	const bark = useSkin(file.bark, true);
	const relief = useSkin(file.relief, true, false);
	const young = useSkin(file.young);
	const ripeSkin = useSkin(file.ripe);

	const model = useMemo(() => {
		const wood = readWood(geoOf(nodes, 'Kayu'));
		const fruits = Object.keys(nodes)
			.filter((n) => n.startsWith('Buah_'))
			.sort()
			.map((n, i) => ({at: nodes[n].position, yaw: nodes[n].rotation.y, size: nodes[n].scale.x, stalk: nodes[n].scale.y, late: ((i * 11) % 9) / 9}));
		return {wood, leaves: readLeaves(geoOf(nodes, 'Daun'), leafBlade()), fallen: readLeaves(geoOf(nodes, 'Gugur'), leafBlade()), fruits, mango: geoOf(nodes, 'Mangga')};
	}, [nodes]);

	const air = useMemo(() => windField('mangga', GUST), []);
	const still = useMemo(() => windField('mangga', GUST), []);
	const mats = useMemo(
		() => ({
			wood: woodMaterial(air, bark, relief, BARK, STALKS),
			woodInk: woodInk(air, STALKS),
			woodShadow: woodShadow(air, STALKS),
			leaf: leafMaterial(air, leafSkin, LEAF),
			leafInk: leafInk(air, LEAF, 0.006, 0.55),
			leafShadow: leafShadow(air, LEAF),
			fallen: leafMaterial(still, leafSkin, LEAF),
			fallenInk: leafInk(still, LEAF, 0.0025, 0.01),
			fallenShadow: leafShadow(still, LEAF),
			stalk: stalkMaterial(),
			fruitInk: fruitInk(),
		}),
		[air, still, bark, relief, leafSkin],
	);
	// one skin per fruit, so they ripen at their own pace
	const skins = useMemo(() => model.fruits.map(() => mangoSkin(young, ripeSkin)), [model, young, ripeSkin]);

	const w = clamp01(wind);
	air.uniforms.uT.value = t;
	air.uniforms.uWind.value = w;
	model.fruits.forEach((f, i) => (skins[i].ripeness.value = clamp01(clamp01(ripe) * 1.45 - f.late * 0.45)));
	const shown = Math.round(clamp01(fruit) * model.fruits.length);
	air.uniforms.uFruit.value = shown / 64;

	return (
		<group scale={Math.max(0.001, easeOutBack(clamp01(grow))) * (height / MODEL_H)}>
			<mesh geometry={model.wood} material={mats.wood} customDepthMaterial={mats.woodShadow} castShadow receiveShadow />
			<mesh geometry={model.wood} material={mats.woodInk} />
			<Leaves data={model.leaves} material={mats.leaf} shadow={mats.leafShadow} />
			<Leaves data={model.leaves} material={mats.leafInk} />
			{litter ? (
				<>
					<Leaves data={model.fallen} material={mats.fallen} shadow={mats.fallenShadow} />
					<Leaves data={model.fallen} material={mats.fallenInk} />
				</>
			) : null}
			{model.fruits.slice(0, shown).map((f, i) => {
				const s = air.at(f.at, t, w);
				return (
					<group key={i} position={[f.at.x + s[0], f.at.y + s[1], f.at.z + s[2]]} rotation={[w * 0.1 * Math.sin(t * 2.1 + i), f.yaw, w * 0.1 * Math.sin(t * 1.7 + i * 1.3)]}>
						<mesh position={[0, -f.stalk / 2, 0]} material={mats.stalk} castShadow receiveShadow>
							<cylinderGeometry args={[0.0046, 0.0052, f.stalk, 6]} />
						</mesh>
						<mesh position={[0, -f.stalk - 0.012, 0]} scale={[1, 0.55, 1]} material={mats.stalk}>
							<sphereGeometry args={[0.013, 8, 6]} />
						</mesh>
						<mesh geometry={model.mango} material={skins[i].material} position={[0, -f.stalk, 0]} scale={f.size} castShadow receiveShadow />
						<mesh geometry={model.mango} material={mats.fruitInk} position={[0, -f.stalk, 0]} scale={f.size} />
					</group>
				);
			})}
		</group>
	);
};
