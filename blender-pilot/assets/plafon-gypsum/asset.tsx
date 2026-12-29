/**
 * plafon-gypsum — a new gypsum ceiling for the main-house living room (world space, same HOUSE layout, cut at z = 0),
 * modelled in Blender. Built in the real order, each step with its own 0..1 progress:
 *   rangka  hollow 40/40 frame at 60 cm, screwed together, angle hangers up to the trusses (kuda-kuda)
 *   panel   1.2 × 2.4 m boards with tapered edges, staggered, pushed up and screwed one by one, front row first
 *   cat     compound on the joints and screw heads (0 → 0.45), then paint rolled on in lanes (0.5 → 1)
 * Same props and planes as v1.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {geoOf, useGlb, useSkin} from '@bank/core/lib/glb';
import {Built, readSolid, solidMats, type SolidLook} from '@bank/core/lib/solid';
import {HOUSE} from '@bank/core/layout';

const GLB = new URL('./files/plafon.glb', import.meta.url).href;
const ZINC = new URL('./files/galvalum.jpg', import.meta.url).href;
const ZINC_R = new URL('./files/galvalum-relief.jpg', import.meta.url).href;
const KERTAS = new URL('./files/kertas.jpg', import.meta.url).href;
const KERTAS_R = new URL('./files/kertas-relief.jpg', import.meta.url).href;
const CAT = new URL('./files/cat-tembok.jpg', import.meta.url).href;
const CAT_R = new URL('./files/cat-tembok-relief.jpg', import.meta.url).href;
const KOMPON = new URL('./files/kompon.jpg', import.meta.url).href;

const {x0, z0, wallT: T} = HOUSE;
const IX0 = x0 + T;
const DEPTH = -(z0 + T);
const RUNNERS = 9;
const STEPS = RUNNERS + 11; // runners first, then the cross members
const BOARDS = 12;
const NODES = ['rangka-memanjang', 'rangka-melintang', 'gantungan', 'lidah', 'papan', 'sekrup-papan', 'lapisan'] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const f = (x: number) => x.toFixed(4);

/** Where the boards lie: column, row and distance to the joints, from a place on the ceiling (x, z). */
const PLAN = /* glsl */ `
uniform sampler2D uPaint;
uniform sampler2D uPaintRelief;
uniform sampler2D uMud;
uniform float uCat;
uniform float uGlow;
float boardAt(vec2 at) {
	float col = clamp(floor((at.x - ${f(IX0)}) / 1.2), 0.0, 3.0);
	float back = -at.y;
	float row = mod(col, 2.0) > 0.5 ? step(1.2, back) + step(3.6, back) : step(2.4, back) + step(4.8, back);
	return row * 4.0 + col;
}
vec2 sheet(float id) { return vec2(fract(sin(id * 12.99 + 1.7) * 437.58), fract(sin(id * 78.23 + 0.4) * 143.75)) * 1.2; }
vec3 painted(vec2 at) { return texture2D(uPaint, at / 1.2).rgb; }
vec3 tint(vec3 c) { return mix(c, vec3(1.0, 0.76, 0.2) * (0.35 + 0.65 * c.g), uGlow); }`;

export type PlafonGypsumProps = {rangka?: number; panel?: number; cat?: number; highlight?: boolean};

export const PlafonGypsum: React.FC<PlafonGypsumProps> = ({rangka = 1, panel = 1, cat = 1, highlight = false}) => {
	const nodes = useGlb(GLB);
	const zinc = useSkin(ZINC, true);
	const zincR = useSkin(ZINC_R, true, false);
	const kertas = useSkin(KERTAS, true);
	const kertasR = useSkin(KERTAS_R, true, false);
	const paint = useSkin(CAT, true);
	const paintR = useSkin(CAT_R, true, false);
	const kompon = useSkin(KOMPON, true, false);
	const geo = useMemo(() => Object.fromEntries(NODES.map((n) => [n, readSolid(geoOf(nodes, n))])) as Record<(typeof NODES)[number], THREE.BufferGeometry>, [nodes]);

	const {u, mats} = useMemo(() => {
		const u = {uGrid: {value: 0}, uPanel: {value: 0}, uCat: {value: 0}, uSolo: {value: 0}, uGlow: {value: 0}};
		const steel = (key: string, move: string, hide: string): SolidLook => ({
			key: `plafon-${key}`,
			skin: zinc,
			relief: zincR,
			tile: [0.6, 0.6],
			rough: 1,
			shine: 0.25,
			tight: 0.4,
			mirror: 0.32,
			shade: [0.22, 0.24, 0.28],
			dirt: [0.4, 0.37, 0.32],
			drift: 0.15,
			uniforms: {uGrid: u.uGrid},
			head: `uniform float uGrid;\nfloat ease(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }`,
			move,
			hide,
			// variant: 0.67 = screw, 1 = its washer
			tone: 'tone = vState.y > 0.85 ? vec3(0.018) : vState.y > 0.5 ? tone * vec3(0.62, 0.6, 0.55) : tone;',
		});
		const across = `float seat = uGrid - ${RUNNERS}.0 - aPart;\nfloat reach = ${f(IX0)} + ${f(-2 * IX0)} * ease(seat);`;
		const plan = {uPaint: {value: paint}, uPaintRelief: {value: paintR}, uMud: {value: kompon}, uCat: u.uCat, uGlow: u.uGlow};
		const board: Partial<SolidLook> & Pick<SolidLook, 'skin' | 'tile'> = {
			skin: kertas,
			relief: kertasR,
			tile: [1.2, 1.2],
			rough: 0.9,
			shine: 0.03,
			tight: 0,
			shade: [0.45, 0.45, 0.46],
			bounce: 1.9,
			drift: 0,
		};
		const lift = `float seat = clamp(uPanel - aPart, 0.0, 1.0);\np.y -= (1.0 - seat * seat * (3.0 - 2.0 * seat)) * 1.4;`;
		const looks = {
			run: steel('memanjang', `float seat = uGrid - aPart;\np.z = max(p.z, ${f(-DEPTH)} * ease(seat));`, 'seat <= 0.002'),
			cross: steel('melintang', `${across}\np.x = min(p.x, reach);`, 'seat <= 0.002'),
			hang: steel('gantungan', 'float seat = ease((uGrid - aPart - 1.0) * 1.6);\np = aAt + (p - aAt) * seat;', 'seat <= 0.002'),
			tabs: steel('lidah', across, 'seat <= 0.002 || aAt.x > reach'),
			papan: {
				key: 'plafon-papan',
				...board,
				uniforms: {uPanel: u.uPanel, uSolo: u.uSolo, ...plan},
				head: `uniform float uPanel;\nuniform float uSolo; // paint colour while the boards are not all up yet\n${PLAN}`,
				move: lift,
				hide: 'seat <= 0.002',
				// variant 1: the white core at a cut end
				tone: /* glsl */ `
				tone = skinAt(vPos.xz + sheet(floor(vPart + 0.5)));
				tone = mix(tone, painted(vPos.xz), uSolo);
				tone = tint(vState.y < 0.5 ? tone : vPos.z > -0.01 ? vec3(0.83, 0.82, 0.78) * (0.9 + 0.2 * bump.z) : vec3(0.05));`,
			} as SolidLook,
			sekrup: {
				key: 'plafon-sekrup',
				skin: zinc,
				tile: [0.6, 0.6],
				shine: 0.2,
				uniforms: {uPanel: u.uPanel, uCat: u.uCat},
				head: 'uniform float uPanel;\nuniform float uCat;',
				move: lift,
				// driven in once the board is up
				hide: `uPanel - aPart < 0.97 || uCat / 0.45 * 1.12 > 0.04 - p.z / ${f(DEPTH)}`,
				tone: 'tone = vec3(0.03, 0.03, 0.034);',
			} as SolidLook,
			lapis: {
				key: 'plafon-lapisan',
				...board,
				uniforms: plan,
				head: PLAN,
				tone: /* glsl */ `
				vec2 at = vPos.xz;
				vec3 mud = texture2D(uMud, at.yx / vec2(0.9, 0.7)).rgb;
				float back = -at.y;
				// distance to the nearest joint: along the boards, and across at their ends
				float col = clamp(floor((at.x - ${f(IX0)}) / 1.2), 0.0, 3.0);
				float side = abs(at.x - ${f(IX0)} - 1.2 * clamp(floor((at.x - ${f(IX0)}) / 1.2 + 0.5), 1.0, 3.0));
				float butt = mod(col, 2.0) > 0.5 ? min(abs(back - 1.2), abs(back - 3.6)) : min(abs(back - 2.4), abs(back - 4.8));
				// spots over the screw heads
				float line = (at.x - ${f(IX0)}) / 0.6;
				float spot = length(vec2((line - floor(line + 0.5)) * 0.6, (fract((back - 0.1) / 0.2 + 0.5) - 0.5) * 0.2)) + (mud.g - 0.5) * 0.02;
				float work = clamp(uCat / 0.45, 0.0, 1.0) * 1.12;
				float reached = smoothstep(0.0, 0.05, work - back / ${f(DEPTH)} - 0.06 * mud.g);
				float thin = 0.75 + 0.25 * smoothstep(0.25, 0.6, mud.b);
				float cover = max(smoothstep(0.155, 0.095, side + (mud.g - 0.5) * 0.03), smoothstep(0.17, 0.1, butt + (mud.g - 0.5) * 0.035));
				cover = max(cover * thin, smoothstep(0.033, 0.024, spot)) * reached;
				// paint: roller lanes from the front to the back, there and back again
				float lane = floor(back / 0.25);
				float along = (at.x - ${f(IX0)}) / ${f(-2 * IX0)};
				along = mod(lane, 2.0) > 0.5 ? 1.0 - along : along;
				float rolled = clamp((uCat - 0.5) / 0.49, 0.0, 1.0) * ${f(Math.ceil(DEPTH / 0.25) + 0.1)};
				float over = smoothstep(0.0, 0.02, rolled - lane - along - 0.03 * mud.b);
				if (max(cover, over) < 0.004) discard;
				tone = skinAt(at + sheet(boardAt(at)));
				tone = mix(tone, vec3(0.87, 0.85, 0.8) * (0.93 + 0.14 * mud.r), cover);
				float damp = over * smoothstep(3.5, 0.0, rolled - lane - along) * step(rolled, ${f(Math.ceil(DEPTH / 0.25))});
				tone = tint(mix(tone, painted(at) * (1.0 - 0.07 * damp), over));
				bump = mix(mix(bump, vec3(0.5, 0.5, 0.5), cover), texture2D(uPaintRelief, at / 1.2).xyz, over);
				wet = 0.25 * damp;`,
			} as SolidLook,
		};
		return {u, mats: Object.fromEntries(Object.entries(looks).map(([k, l]) => [k, solidMats(l)])) as Record<keyof typeof looks, ReturnType<typeof solidMats>>};
	}, [zinc, zincR, kertas, kertasR, paint, paintR, kompon]);

	const up = panel >= 0.999;
	u.uGrid.value = clamp01(rangka) * STEPS;
	u.uPanel.value = clamp01(panel) * BOARDS;
	u.uCat.value = clamp01(cat);
	u.uSolo.value = up ? 0 : clamp01(cat);
	u.uGlow.value = highlight ? 0.75 : 0;

	return (
		<group>
			{rangka > 0 ? (
				<>
					<Built geo={geo['rangka-memanjang']} mats={mats.run} />
					<Built geo={geo['rangka-melintang']} mats={mats.cross} />
					<Built geo={geo.gantungan} mats={mats.hang} />
					<Built geo={geo.lidah} mats={mats.tabs} cast={false} />
				</>
			) : null}
			{panel > 0 ? (
				<>
					<Built geo={geo.papan} mats={mats.papan} receive={false} />
					<Built geo={geo['sekrup-papan']} mats={mats.sekrup} receive={false} ink={false} cast={false} />
				</>
			) : null}
			{up && cat > 0 ? <Built geo={geo.lapisan} mats={mats.lapis} receive={false} ink={false} cast={false} /> : null}
		</group>
	);
};
