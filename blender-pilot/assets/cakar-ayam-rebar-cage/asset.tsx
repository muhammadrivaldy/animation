/**
 * Cakar ayam footing, from bare rebar cage to poured concrete (local space), modelled in Blender.
 * Origin = centre of the lowest mat bar, on the column axis. The cage rests on 5 cm tahu beton (decking) over the
 * lantai kerja, whose top face sits at y = -(0.05 + R). Same places, sizes and props as v1.
 *  - telapak mat: D13 @15 both ways, two layers, bottom mat bent UP and top mat bent DOWN into a box, tied with kawat
 *  - column stek: 4 D13 bars with L-feet in the mat, up to y = 2.24
 *  - sengkang: Ø8 with two 135° hooks, turned a corner each time; 4 near the foot, 6 up the column (`hoops`)
 *  - pour: telapak 90 x 90 x 25 cm, then pedestal 20 x 20 cm up to y = 1.04, wet while it rises
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges} from '@react-three/drei';
import {geoOf, useGlb, useSkin} from '@bank/core/lib/glb';
import {Built, readSolid, solidMats, type SolidLook} from '@bank/core/lib/solid';
import {INK} from '@bank/core/lib/ToonMaterial';

const GLB = new URL('./files/cakar-ayam.glb', import.meta.url).href;
const BESI = new URL('./files/besi.jpg', import.meta.url).href;
const ULIR = new URL('./files/ulir.jpg', import.meta.url).href;
const KARAT = new URL('./files/karat.jpg', import.meta.url).href;
const BETON = new URL('./files/beton.jpg', import.meta.url).href;
const BETON_R = new URL('./files/beton-relief.jpg', import.meta.url).href;
const COR = new URL('./files/cor.jpg', import.meta.url).href;
const COR_R = new URL('./files/cor-relief.jpg', import.meta.url).href;

const R = 0.008; // D13, drawn a touch thicker for legibility
const LK_TOP = -(0.05 + R); // top of the lantai kerja = underside of the telapak
const PLATE_TOP = LK_TOP + 0.25; // telapak 25 cm
const PED_TOP = 1.042; // the column goes on above as bare stek
const PIVOT = [0, 0.042, 0] as const; // the stek pivots where it is tied to the mat
const NODES = ['anyaman', 'stek', 'sengkang-bawah', 'sengkang-atas', 'serpih', 'lantai-kerja', 'tahu-beton', 'telapak', 'pedestal'] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export type CakarAyamRebarCageProps = {
	drop?: number;
	hoops?: number;
	rust?: number;
	tilt?: number;
	pour?: number;
	pourStyle?: 'solid' | 'ghost';
	base?: boolean;
};

export const CakarAyamRebarCage: React.FC<CakarAyamRebarCageProps> = ({drop = 1, hoops = 1, rust = 0, tilt = 0, pour = 0, pourStyle = 'solid', base = true}) => {
	const nodes = useGlb(GLB);
	const besi = useSkin(BESI, true);
	const ulir = useSkin(ULIR, true, false);
	const karat = useSkin(KARAT, true);
	const beton = useSkin(BETON, true);
	const betonR = useSkin(BETON_R, true, false);
	const cor = useSkin(COR, true);
	const corR = useSkin(COR_R, true, false);

	const geo = useMemo(() => Object.fromEntries(NODES.map((n) => [n, readSolid(geoOf(nodes, n))])) as Record<(typeof NODES)[number], THREE.BufferGeometry>, [nodes]);
	const u = useMemo(() => ({uRust: {value: 0}, uKarat: {value: karat}, uPlate: {value: 0}, uPed: {value: 0}, uWet: {value: 0}}), [karat]);
	const mats = useMemo(() => {
		// variant: 0 = deformed bar, 0.5 = plain Ø8, 1 = tie wire
		const steel: SolidLook = {
			key: 'cakar-besi',
			skin: besi,
			relief: ulir,
			tile: [0.4, 0.4],
			reliefTile: [0.096, 2 * Math.PI * R],
			rough: 1,
			shine: 0.32,
			tight: 0.35,
			mirror: 0.1,
			shade: [0.2, 0.2, 0.22],
			dirt: [0.33, 0.29, 0.23],
			drift: 0.5,
			uniforms: {uRust: u.uRust, uKarat: u.uKarat},
			head: 'uniform float uRust;\nuniform sampler2D uKarat;',
			tone: /* glsl */ `
			if (vState.y > 0.25) bump = vec3(0.5, 0.5, 0.55);
			tone *= mix(1.0, 0.55, step(0.75, vState.y));
			tone *= 0.74 + 0.42 * smoothstep(0.2, 0.75, bump.z); // grime between the ribs, rubbed tops
			// rust starts in patches and closes up
			vec3 red = texture2D(uKarat, vMetres / 0.3).rgb;
			float where_ = texture2D(uKarat, vMetres.yx * vec2(1.7, 0.9) + 0.2).r;
			float k = smoothstep(where_ - 0.12, where_ + 0.16, uRust * 1.3 - 0.14);
			tone = mix(tone, red * (0.7 + 0.4 * bump.z), k);`,
		};
		const rise = (uniform: 'uPlate' | 'uPed'): SolidLook => ({
			key: `cakar-cor-${uniform}`,
			skin: cor,
			relief: corR,
			tile: [1, 1],
			rough: 1,
			shine: 0.05,
			tight: 0.1,
			shade: [0.42, 0.42, 0.43],
			drift: 0.2,
			uniforms: {uLevel: u[uniform], uWet: u.uWet, uTop: {value: beton}, uTopRelief: {value: betonR}},
			head: 'uniform float uLevel;\nuniform float uWet;\nuniform sampler2D uTop;\nuniform sampler2D uTopRelief;',
			// the top face rides on the rising concrete, lumpier while it is being poured
			move: `float top = ${uniform === 'uPlate' ? PLATE_TOP.toFixed(4) : PED_TOP.toFixed(4)};
			p.y = aPart > 0.5 ? uLevel + (p.y - top) * (p.y > top ? 1.0 + 2.5 * uWet : 1.0) : min(p.y, uLevel - 0.0065);`,
			tone: /* glsl */ `
			// trowelled on top, plank marks only on the sides
			float face = smoothstep(0.9, 1.0, vPart);
			tone = mix(tone, texture2D(uTop, vMetres).rgb * 1.06, face);
			bump = mix(bump, texture2D(uTopRelief, vMetres).xyz, face);
			wet = uWet * (0.35 + 0.65 * vPart);
			tone *= 1.0 - 0.3 * wet;
			// darker, damp band just under the surface
			tone *= 1.0 - 0.16 * uWet * (1.0 - vPart) * smoothstep(0.09, 0.0, uLevel - vPos.y);`,
		});
		const stone: SolidLook = {key: 'cakar-lantai', skin: beton, relief: betonR, tile: [1, 1], rough: 1.1, shine: 0.03, tight: 0, shade: [0.36, 0.35, 0.34], dirt: [0.24, 0.17, 0.1], drift: 0.3, tone: 'tone *= mix(vec3(1.0), vec3(0.24, 0.23, 0.22), step(0.75, vState.y));'};
		return {
			steel: solidMats(steel),
			serpih: solidMats({
				key: 'cakar-serpih',
				skin: karat,
				tile: [0.3, 0.3],
				shine: 0,
				uniforms: {uRust: u.uRust},
				head: 'uniform float uRust;',
				move: 'p = aAt + (p - aAt) * clamp((uRust - aPart * 0.7) * 3.0, 0.0, 1.0);',
				tone: 'tone *= 1.25;',
			}),
			stone: solidMats(stone),
			plate: solidMats(rise('uPlate')),
			ped: solidMats(rise('uPed')),
			ghost: new THREE.MeshBasicMaterial({color: '#BDBAB3', transparent: true, opacity: 0.38, depthWrite: false}),
		};
	}, [besi, ulir, karat, beton, betonR, cor, corR, u]);

	const kPlate = clamp01(pour * 2);
	const kPed = clamp01(pour * 2 - 1);
	const plateY = LK_TOP + (PLATE_TOP - LK_TOP) * kPlate;
	const pedY = PLATE_TOP + (PED_TOP - PLATE_TOP) * kPed;
	u.uRust.value = clamp01(rust);
	u.uPlate.value = plateY;
	u.uPed.value = pedY;
	u.uWet.value = pour > 0 ? 1 - 0.75 * clamp01((pour - 0.85) / 0.15) : 0;

	const ghost = pourStyle === 'ghost';
	const block = (half: number, y0: number, y1: number) => (
		<mesh position={[0, (y0 + y1) / 2, 0]} material={mats.ghost} renderOrder={3}>
			<boxGeometry args={[half * 2, y1 - y0, half * 2]} />
			<Edges threshold={15} color={INK} lineWidth={1.6} />
		</mesh>
	);

	return (
		<group>
			{base ? (
				<>
					<Built geo={geo['lantai-kerja']} mats={mats.stone} />
					<Built geo={geo['tahu-beton']} mats={mats.stone} />
				</>
			) : null}
			<group position={[0, (1 - drop) * 1.6, 0]}>
				<Built geo={geo.anyaman} mats={mats.steel} />
				{rust > 0 ? <Built geo={geo.serpih} mats={mats.serpih} /> : null}
				{/* column stek + sengkang lean as one piece */}
				<group position={[0.07 * tilt + PIVOT[0], PIVOT[1], PIVOT[2]]} rotation={[0, 0, -((9 * Math.PI) / 180) * tilt]}>
					<group position={[-PIVOT[0], -PIVOT[1], -PIVOT[2]]}>
						<Built geo={geo.stek} mats={mats.steel} />
						<Built geo={geo['sengkang-bawah']} mats={mats.steel} />
						{hoops > 0 ? (
							<group scale={[hoops, 1, hoops]}>
								<Built geo={geo['sengkang-atas']} mats={mats.steel} />
							</group>
						) : null}
					</group>
				</group>
			</group>
			{/* the concrete stays straight: it does not follow a crooked stek */}
			{kPlate > 0 ? ghost ? block(0.45, LK_TOP, plateY) : <Built geo={geo.telapak} mats={mats.plate} /> : null}
			{kPed > 0 ? ghost ? block(0.1, PLATE_TOP, pedY) : <Built geo={geo.pedestal} mats={mats.ped} /> : null}
		</group>
	);
};
