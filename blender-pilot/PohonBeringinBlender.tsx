/**
 * Pohon beringin grown and painted in Blender (source/pohon_beringin.py), lit here for the Site Cutaway scenes.
 * The model is 11 m tall and about 13 m wide. `roots` lowers the akar gantung (0 none, 1 full, pillars in the ground).
 */
import React, {useMemo} from 'react';
import {BarkLook, clamp01, easeOutBack, leafInk, leafMaterial, leafShadow, Leaves, LeafLook, Parts, readLeaves, readSprig, readWood, singleLeaf, windField, woodInk, woodMaterial, woodShadow} from './plantKit';
import {geoOf, useGlb, useSkin} from './useGlb';

const file = {
	model: new URL('./models/pohon-beringin.glb', import.meta.url).href,
	leaf: new URL('./models/pohon-beringin-daun.png', import.meta.url).href,
	bark: new URL('./models/pohon-beringin-kulit.png', import.meta.url).href,
	relief: new URL('./models/pohon-beringin-kulit-relief.png', import.meta.url).href,
};
const MODEL_H = 11;
const GUST = {
	high: [2.5, 11] as [number, number],
	outer: [1.6, 6.5] as [number, number],
	lean: 0.07,
	limb: 0.06,
	ground: [0.1, 3.5] as [number, number],
	uniforms: {uSpread: {value: 1}, uRoots: {value: 1}},
	// a wider or narrower crown; the trunk keeps its shape
	also: 'vec3(p.x, 0.0, p.z) * (uSpread - 1.0) * smoothstep(1.3, 4.0, length(p.xz))',
};
const BARK: BarkLook = {
	tile: [0.8, 1.6],
	twig: [[0.2, 0.17, 0.09], [0.24, 0.19, 0.13]],
	twigR: [0.01, 0.03],
	oldR: [0.018, 0.08],
	lichen: [0.27, 0.31, 0.18],
	dirt: [0.13, 0.08, 0.045],
	tint: [1.02, 0.98, 0.9],
};
/** aTumbuh = height a root hangs from, how late it starts, its radius while young. It comes down thin, then thickens. */
const HANGING: Parts = {
	key: 'akar',
	head: 'attribute vec3 aTumbuh;\nfloat rootsAt() { return clamp(uRoots * 1.6 - aTumbuh.y * 0.6, 0.0, 1.0); }',
	grow: /* glsl */ `
	float g = rootsAt();
	p -= normal * max(aRadii.x - aTumbuh.z, 0.0) * (1.0 - smoothstep(0.7, 1.0, g));
	p.y = aTumbuh.x + (p.y - aTumbuh.x) * g;`,
	hide: 'rootsAt() < 0.002',
	tone: 'barkTone = mix(barkTone, vec3(0.3, 0.19, 0.11) * (0.75 + 0.5 * barkRelief.z), 0.55 * (1.0 - smoothstep(0.012, 0.04, thick)));',
};
const LEAF: LeafLook = {rows: 7, sprig: 10, under: [0.2, 0.3, 0.12], shade: [0.2, 0.28, 0.2], mass: 0.9, wax: 0.16};

type Props = {t?: number; height?: number; spread?: number; roots?: number; wind?: number; grow?: number; litter?: boolean};

export const PohonBeringinBlender: React.FC<Props> = ({t = 0, height = MODEL_H, spread = 1, roots = 1, wind = 0.3, grow = 1, litter = true}) => {
	const nodes = useGlb(file.model);
	const leafSkin = useSkin(file.leaf);
	const bark = useSkin(file.bark, true);
	const relief = useSkin(file.relief, true, false);

	const model = useMemo(() => {
		const twig = readSprig(geoOf(nodes, 'Ranting'));
		const hanging = readWood(geoOf(nodes, 'Akar'));
		hanging.setAttribute('aTumbuh', hanging.getAttribute('_tumbuh'));
		return {wood: readWood(geoOf(nodes, 'Kayu')), hanging, leaves: readLeaves(geoOf(nodes, 'Daun'), twig), fallen: readLeaves(geoOf(nodes, 'Gugur'), singleLeaf(twig))};
	}, [nodes]);
	const air = useMemo(() => windField('beringin', GUST), []);
	const still = useMemo(() => windField('beringin', GUST), []);
	const mats = useMemo(
		() => ({
			wood: woodMaterial(air, bark, relief, BARK),
			woodInk: woodInk(air, {}, 0.013),
			woodShadow: woodShadow(air),
			roots: woodMaterial(air, bark, relief, BARK, HANGING),
			rootsInk: woodInk(air, HANGING, 0.008),
			rootsShadow: woodShadow(air, HANGING),
			leaf: leafMaterial(air, leafSkin, LEAF),
			leafInk: leafInk(air, LEAF, 0.012, 1.1),
			leafShadow: leafShadow(air, LEAF),
			fallen: leafMaterial(still, leafSkin, LEAF),
			fallenInk: leafInk(still, LEAF, 0.004, 0.015),
		}),
		[air, still, bark, relief, leafSkin],
	);
	air.uniforms.uT.value = t;
	air.uniforms.uWind.value = clamp01(wind);
	air.uniforms.uSpread.value = spread;
	air.uniforms.uRoots.value = clamp01(roots);

	return (
		<group scale={Math.max(0.001, easeOutBack(clamp01(grow))) * (height / MODEL_H)}>
			<mesh geometry={model.wood} material={mats.wood} customDepthMaterial={mats.woodShadow} castShadow receiveShadow frustumCulled={false} />
			<mesh geometry={model.wood} material={mats.woodInk} frustumCulled={false} />
			<mesh geometry={model.hanging} material={mats.roots} customDepthMaterial={mats.rootsShadow} castShadow receiveShadow frustumCulled={false} />
			<mesh geometry={model.hanging} material={mats.rootsInk} frustumCulled={false} />
			<Leaves data={model.leaves} material={mats.leaf} shadow={mats.leafShadow} />
			<Leaves data={model.leaves} material={mats.leafInk} />
			{litter ? (
				<>
					<Leaves data={model.fallen} material={mats.fallen} />
					<Leaves data={model.fallen} material={mats.fallenInk} />
				</>
			) : null}
		</group>
	);
};
