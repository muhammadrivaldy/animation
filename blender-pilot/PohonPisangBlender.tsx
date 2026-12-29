/**
 * Pohon pisang modelled and painted in Blender (source/pohon_pisang.py), lit here for the Site Cutaway scenes.
 * The model is 3.4 m tall. `tattered` tears the leaves along their veins, `ripe` turns the tandan yellow from the top.
 */
import React, {useMemo} from 'react';
import {clamp01, easeOutBack, Parts, readSkin, sheetInk, skinInk, skinMaterial, skinShadow, Solid, windField} from './plantKit';
import {geoOf, useGlb, useSkin} from './useGlb';

const file = {
	model: new URL('./models/pohon-pisang.glb', import.meta.url).href,
	stem: new URL('./models/pohon-pisang-batang.png', import.meta.url).href,
	leaf: new URL('./models/pohon-pisang-daun.png', import.meta.url).href,
	fruit: new URL('./models/pohon-pisang-tandan.png', import.meta.url).href,
	soil: new URL('./models/pohon-pisang-tanah.png', import.meta.url).href,
};
const MODEL_H = 3.4;
const GUST = {
	high: [0.9, 3.4] as [number, number],
	outer: [0.25, 2] as [number, number],
	lean: 0.1,
	limb: 0.045,
	ground: [0.15, 0.9] as [number, number],
	uniforms: {uSuckers: {value: 2}, uKlaras: {value: 1}, uSobek: {value: 0.7}, uRipe: {value: 0}},
};
/** aBagian: 0 the plant, 1-3 anakan, 4 klaras */
const HIDE = '(aBagian > 3.5 ? uKlaras < 0.5 : aBagian > uSuckers + 0.5)';
const STEM: Parts = {key: 'batang', head: 'attribute float aBagian;', hide: HIDE};
const BLADE: Parts = {
	key: 'helai',
	head: 'attribute float aBagian;\nattribute vec3 aSobek;\nattribute vec3 aLambai;\nattribute float aFase;',
	grow: /* glsl */ `
	float torn = aBagian > 3.5 ? 1.0 : uSobek;
	p += aSobek * torn + aLambai * torn * uWind * (sin(uT * 3.4 + aFase) + 0.5 * sin(uT * 5.3 + aFase * 1.7));`,
	hide: HIDE,
	// torn rims dry out
	tone: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.105, 0.035), smoothstep(0.72, 1.0, vState.y) * uSobek * 0.6);',
};
const FRUIT: Parts = {
	key: 'tandan',
	tone: /* glsl */ `
	float ripe = smoothstep(0.0, 1.0, uRipe * 1.7 - vState.y * 0.7);
	diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map, vMapUv + vec2(0.0, -0.5)).rgb, ripe);`,
};

type Props = {t?: number; height?: number; suckers?: number; fruit?: boolean; ripe?: number; dryLeaves?: boolean; tattered?: number; wind?: number; grow?: number};

export const PohonPisangBlender: React.FC<Props> = ({t = 0, height = MODEL_H, suckers = 2, fruit = true, ripe = 0, dryLeaves = true, tattered = 0.7, wind = 0.3, grow = 1}) => {
	const nodes = useGlb(file.model);
	const stemSkin = useSkin(file.stem);
	const leafSkin = useSkin(file.leaf);
	const fruitSkin = useSkin(file.fruit);
	const soilSkin = useSkin(file.soil, true);

	const model = useMemo(
		() => ({
			stem: readSkin(geoOf(nodes, 'Batang'), 'bagian'),
			blades: readSkin(geoOf(nodes, 'Helai'), 'bagian', 'sobek', 'lambai', 'fase', 'tepi'),
			fruit: readSkin(geoOf(nodes, 'Tandan')),
			soil: readSkin(geoOf(nodes, 'Tanah')),
		}),
		[nodes],
	);
	const air = useMemo(() => windField('pisang', GUST), []);
	const still = useMemo(() => windField('pisang', GUST), []);
	const mats = useMemo(
		() => ({
			stem: skinMaterial(air, stemSkin, {gloss: 0.08, shade: [0.2, 0.2, 0.14]}, STEM),
			stemInk: skinInk(air, STEM, 0.005),
			stemShadow: skinShadow(air, STEM),
			blade: skinMaterial(air, leafSkin, {gloss: 0.05, shade: [0.26, 0.34, 0.2]}, BLADE),
			bladeInk: sheetInk(air, BLADE, 0.0055, 0.02),
			bladeShadow: skinShadow(air, BLADE),
			fruit: skinMaterial(air, fruitSkin, {gloss: 0.2, shade: [0.2, 0.22, 0.12]}, FRUIT),
			fruitInk: skinInk(air, {key: 'tandan'}, 0.0035),
			fruitShadow: skinShadow(air, {key: 'tandan'}),
			soil: skinMaterial(still, soilSkin, {}, {key: 'tanah'}),
		}),
		[air, still, stemSkin, leafSkin, fruitSkin, soilSkin],
	);
	Object.assign(air.uniforms.uT, {value: t});
	air.uniforms.uWind.value = clamp01(wind);
	air.uniforms.uSuckers.value = Math.round(suckers);
	air.uniforms.uKlaras.value = dryLeaves ? 1 : 0;
	air.uniforms.uSobek.value = clamp01(tattered);
	air.uniforms.uRipe.value = clamp01(ripe);

	return (
		<group scale={Math.max(0.001, easeOutBack(clamp01(grow))) * (height / MODEL_H)}>
			<Solid geometry={model.stem} material={mats.stem} ink={mats.stemInk} shadow={mats.stemShadow} />
			<Solid geometry={model.blades} material={mats.blade} ink={mats.bladeInk} shadow={mats.bladeShadow} />
			{fruit ? <Solid geometry={model.fruit} material={mats.fruit} ink={mats.fruitInk} shadow={mats.fruitShadow} /> : null}
			<Solid geometry={model.soil} material={mats.soil} />
		</group>
	);
};
