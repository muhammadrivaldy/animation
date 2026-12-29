/**
 * AC outdoor unit (split, about 1 PK), 78 x 54 x 28 cm, modelled in Blender and finished on every side.
 * Local space: the wall is the plane z = 0 and the unit faces +z; x = 0 is its middle, y = 0 the bottom of its feet.
 *  - on a wall: put it at the wall face, 0.4 m or more above the ground (the brackets reach 0.36 m down, the pipes enter
 *    the wall 0.95 m up)
 *  - on the ground or a roof slab: `bracket={false}`, y = 0 on the floor
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {geoOf, useGlb, useSkin} from '@bank/core/lib/glb';
import {Built, readSolid, solidMats, type SolidLook} from '@bank/core/lib/solid';

const GLB = new URL('./files/ac-outdoor.glb', import.meta.url).href;
const CAT = new URL('./files/cat.jpg', import.meta.url).href;
const NODA = new URL('./files/noda.jpg', import.meta.url).href;

const NODES = ['badan', 'kipas', 'siku', 'pipa'] as const;
type Node = (typeof NODES)[number];
const FAN: [number, number, number] = [-0.09, 0.285, 0.315];
// white (from `color`), grey, rubber, dark, iron, steel, brass, coil, rating plate: the order in source/ac_outdoor.py
const PARTS = ['#FFFFFF', '#B4B8B7', '#141517', '#28353A', '#26282B', '#B9BDC0', '#B8924E', '#CDD1D1', '#C9CCCB', ...Array(7).fill('#FFFFFF')].map((h) => new THREE.Color(h));

export type AcOutdoorProps = {t?: number; speed?: number; bracket?: boolean; pipes?: boolean; dirt?: number; color?: string};

export const AcOutdoor: React.FC<AcOutdoorProps> = ({t = 0, speed = 0, bracket = true, pipes = true, dirt = 0.25, color = '#F1F0EA'}) => {
	const nodes = useGlb(GLB);
	const cat = useSkin(CAT, true);
	const noda = useSkin(NODA, true, false);
	const geo = useMemo(() => Object.fromEntries(NODES.map((n) => [n, readSolid(geoOf(nodes, n))])) as Record<Node, THREE.BufferGeometry>, [nodes]);
	const u = useMemo(() => ({dirt: {value: 0}, color: {value: new THREE.Color()}}), []);

	const mats = useMemo(() => {
		const look = (key: Node, extra = ''): SolidLook => ({
			key: `ac-outdoor-${key}`,
			skin: cat,
			tile: [1.2, 1.2],
			shine: 0.14,
			tight: 0.65,
			mirror: 0.035,
			shade: [0.3, 0.31, 0.34],
			dirt: [0.22, 0.17, 0.12],
			drift: 0,
			uniforms: {uPart: {value: PARTS}, uColor: u.color, uDirt: u.dirt, uNoda: {value: noda}},
			head: 'uniform vec3 uPart[16];\nuniform vec3 uColor;\nuniform float uDirt;\nuniform sampler2D uNoda;\nvec3 stain(vec2 m) { return texture2D(uNoda, m).rgb; }',
			tone: /* glsl */ `
			int kind = int(vState.y * 16.0 + 0.5);
			tone = (kind == 0 ? uColor * 1.1 : uPart[kind]) * (0.93 + 0.09 * tone.r);
			wet = kind == 5 ? 1.7 : kind == 6 ? 1.3 : kind == 2 || kind == 7 ? -0.2 : 0.0;
			${extra}`,
		});
		return {
			badan: solidMats(
				look(
					'badan',
					/* glsl */ `
			vec2 flat_ = vec2(vPos.x + vPos.z * 0.8, vPos.y);
			vec3 a = stain(flat_ * vec2(0.9, 0.7)), b = stain(flat_ * vec2(5.1, 0.55) + 0.37), c = stain(vPos.xz * 1.3 + 0.2);
			if (kind == 7) {
				// thin upright fins on the coil; too fine to draw from far away
				float px = fwidth(vPos.x);
				float fin = 0.5 + 0.5 * sin(vPos.x * 2513.0);
				float bend = smoothstep(0.55, 0.9, stain(vPos.xy * 2.3).r);
				tone *= mix(0.74, mix(0.4, 1.08, fin), 1.0 - smoothstep(0.0004, 0.0012, px)) * (1.0 - 0.25 * bend);
				tone = mix(tone, vec3(0.2, 0.18, 0.15), uDirt * (0.45 + 0.55 * a.r));
			} else if (kind == 0) {
				// rain streaks from the lid and seams, dust on top and along the bottom, sun-yellowed plastic paint
				float runs = smoothstep(0.38, 0.95, b.r) * smoothstep(0.1, 0.5, vPos.y);
				float low = 1.0 - smoothstep(0.0, 0.05 + 0.16 * a.r, vPos.y - 0.012);
				float lid = smoothstep(0.546, 0.549, vPos.y) * (0.35 + 0.65 * c.r);
				tone = mix(tone, vec3(0.27, 0.23, 0.17), clamp(uDirt * (0.42 * runs + 0.6 * low + 0.75 * lid + 0.14 * a.g), 0.0, 0.85));
				tone *= mix(vec3(1.0), vec3(0.95, 0.91, 0.8), uDirt * 0.7);
			} else tone = mix(tone, vec3(0.24, 0.2, 0.15), uDirt * 0.3 * a.r);`,
				),
			),
			kipas: solidMats(look('kipas', 'tone = mix(tone, vec3(0.22, 0.19, 0.15), uDirt * (0.2 + 0.7 * smoothstep(0.08, 0.19, length(vPos.xy))) * 0.7);')),
			siku: solidMats(look('siku', 'vec2 q = vec2(vPos.z + vPos.x * 1.3, vPos.y + vPos.x * 0.7);\n\t\t\tfloat rust = stain(q * 6.1).r * 0.6 + stain(q.yx * 17.0).r * 0.4;\n\t\t\tif (kind == 4) tone = mix(tone, vec3(0.2, 0.078, 0.036) * (0.6 + 0.8 * stain(q * 29.0).r), smoothstep(0.62 - 0.4 * uDirt, 0.9 - 0.3 * uDirt, rust) * uDirt);')),
			pipa: solidMats(
				look(
					'pipa',
					/* glsl */ `
			if (kind == 0) {
				// foam sleeve under wound tape
				tone = vec3(0.86, 0.85, 0.8);
				float turn = abs(fract(vPos.y / 0.034 + 0.12 * sin(vPos.x * 90.0)) - 0.5);
				tone *= 1.0 - 0.24 * smoothstep(0.44, 0.5, turn);
				tone = mix(tone, vec3(0.3, 0.26, 0.2), uDirt * 0.5 * stain(vPos.xy * 1.9).r);
			}`,
				),
			),
		};
	}, [cat, noda, u]);

	u.dirt.value = Math.min(1, Math.max(0, dirt));
	u.color.value.set(color);

	return (
		<group>
			<Built geo={geo.badan} mats={mats.badan} />
			<group position={FAN} rotation={[0, 0, -t * speed * Math.PI * 2]}>
				<Built geo={geo.kipas} mats={mats.kipas} />
			</group>
			{bracket ? <Built geo={geo.siku} mats={mats.siku} /> : null}
			{pipes ? <Built geo={geo.pipa} mats={mats.pipa} /> : null}
		</group>
	);
};
