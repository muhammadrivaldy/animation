/**
 * Rumpun bambu grown and painted in Blender (source/pohon_bambu.py), lit here for the Site Cutaway scenes.
 * The model's tallest culms are 10 m. `culms` shows 4 to 30 of them; `variant` is bambu hijau or bambu kuning.
 */
import React, {useMemo} from 'react';
import {clamp01, easeOutBack, leafInk, leafMaterial, leafShadow, Leaves, LeafLook, Parts, readLeaves, readSkin, readSprig, singleLeaf, skinInk, skinMaterial, skinShadow, Solid, windField} from './plantKit';
import {geoOf, useGlb, useSkin} from './useGlb';

const file = {
	model: new URL('./models/pohon-bambu.glb', import.meta.url).href,
	leaf: new URL('./models/pohon-bambu-daun.png', import.meta.url).href,
	hijau: new URL('./models/pohon-bambu-hijau.png', import.meta.url).href,
	kuning: new URL('./models/pohon-bambu-kuning.png', import.meta.url).href,
	soil: new URL('./models/pohon-bambu-tanah.png', import.meta.url).href,
};
const MODEL_H = 10;
const GUST = {high: [0, 10] as [number, number], outer: [0.4, 3.6] as [number, number], lean: 0.42, limb: 0.09, ground: [0.3, 3] as [number, number], uniforms: {uCulms: {value: 1}}};
const CULMS: Parts = {head: 'attribute float aBatang;', hide: 'aBatang > uCulms'};
const LEAF: LeafLook = {rows: 7, sprig: 10, hide: 'aGroup > uCulms', under: [0.26, 0.34, 0.2], shade: [0.26, 0.34, 0.24], mass: 0.7, wax: 0.1};

type Props = {t?: number; height?: number; culms?: number; variant?: 'hijau' | 'kuning'; shoots?: boolean; wind?: number; grow?: number; litter?: boolean};

export const PohonBambuBlender: React.FC<Props> = ({t = 0, height = MODEL_H, culms = 26, variant = 'hijau', shoots = true, wind = 0.3, grow = 1, litter = true}) => {
	const nodes = useGlb(file.model);
	const leafSkin = useSkin(file.leaf);
	const culmSkin = useSkin(file[variant]);
	const soilSkin = useSkin(file.soil, true);

	const model = useMemo(() => {
		const twig = readSprig(geoOf(nodes, 'Ranting'));
		return {
			culms: readSkin(geoOf(nodes, 'Batang'), 'batang'),
			shoots: readSkin(geoOf(nodes, 'Rebung'), 'batang'),
			soil: readSkin(geoOf(nodes, 'Tanah')),
			leaves: readLeaves(geoOf(nodes, 'Daun'), twig),
			fallen: readLeaves(geoOf(nodes, 'Gugur'), singleLeaf(twig)),
		};
	}, [nodes]);
	const air = useMemo(() => windField('bambu', GUST), []);
	const still = useMemo(() => windField('bambu', GUST), []);
	const mats = useMemo(
		() => ({
			culm: skinMaterial(air, culmSkin, {gloss: 0.16, shade: [0.22, 0.25, 0.2]}, CULMS),
			culmInk: skinInk(air, CULMS, 0.0075),
			culmShadow: skinShadow(air, CULMS),
			soil: skinMaterial(still, soilSkin, {}, {key: 'soil'}),
			leaf: leafMaterial(air, leafSkin, LEAF),
			leafInk: leafInk(air, LEAF, 0.006, 0.8),
			leafShadow: leafShadow(air, LEAF),
			fallen: leafMaterial(still, leafSkin, LEAF),
			fallenInk: leafInk(still, LEAF, 0.002, 0.01),
		}),
		[air, still, culmSkin, soilSkin, leafSkin],
	);
	air.uniforms.uT.value = t;
	air.uniforms.uWind.value = clamp01(wind);
	air.uniforms.uCulms.value = Math.max(1, Math.round(culms)) / 64;

	return (
		<group scale={Math.max(0.001, easeOutBack(clamp01(grow))) * (height / MODEL_H)}>
			<Solid geometry={model.culms} material={mats.culm} ink={mats.culmInk} shadow={mats.culmShadow} />
			{shoots ? <Solid geometry={model.shoots} material={mats.culm} ink={mats.culmInk} shadow={mats.culmShadow} /> : null}
			<Solid geometry={model.soil} material={mats.soil} />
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
