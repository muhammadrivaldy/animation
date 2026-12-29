/**
 * Toren air (rooftop water tank, ~1000 L) on an angle-steel stand, modelled in Blender. Local space, ground at y = 0.
 * Same places, sizes and props as v2:
 *  - tank: roto-moulded ribbed body with mould seams, stiffened shoulder, screw lid with vent, dust, scuffs and algae
 *  - wall: 3 layers (colour / black anti-lumut / white food-grade), visible on the cutaway faces
 *  - inside (prop `cutaway`): water up to `level`, float valve whose arm follows the water, stream (prop `inflow`)
 *  - pipes: glued PVC elbows and sockets, inlet riser into the shoulder, overflow, outlet with stop kran (prop `valve`)
 *  - stand: angle legs on bolted base plates, gussets, flat-bar bracing, ladder, channel platform with chequer plate
 * The cutaway wedge is centred on +z (up to +/-50 deg); the sticker sits just right of it (52..104 deg).
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {geoOf, useGlb, useSkin} from '@bank/core/lib/glb';
import {type V3} from '@bank/core/lib/geometry';
import {patch, swap} from '@bank/core/lib/plants';
import {Built, readSolid, solidMats, type SolidLook} from '@bank/core/lib/solid';

const GLB = new URL('./files/toren.glb', import.meta.url).href;
const PLASTIK = new URL('./files/plastik.jpg', import.meta.url).href;
const PLASTIK_R = new URL('./files/plastik-relief.jpg', import.meta.url).href;
const CAT = new URL('./files/cat-besi.jpg', import.meta.url).href;
const CAT_R = new URL('./files/cat-besi-relief.jpg', import.meta.url).href;
const BORDES_R = new URL('./files/bordes-relief.jpg', import.meta.url).href;
const AIR_R = new URL('./files/air-relief.jpg', import.meta.url).href;
const STIKER = new URL('./files/stiker.jpg', import.meta.url).href;

const DEG = Math.PI / 180;
const WALL = 0.03;
const WALL_TOP = 1.1;
const CUT_MAX = 100 * DEG;
const HREF = 2.6; // height the stand is modelled at
const IN = -60 * DEG;
const OUT = 120 * DEG;
const ARM = 0.32;
const NODES = ['kulit', 'dalam', 'potongan', 'tutup', 'pipa', 'mulut-pipa', 'pelampung-badan', 'pelampung-lengan', 'pelampung-bola', 'kran', 'kran-tuas', 'stiker', 'rangka-toren', 'anak-tangga', 'alas', 'bordes'] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const polar = (phi: number, r: number, y: number): V3 => [r * Math.sin(phi), y, r * Math.cos(phi)];

/** Inside of the tank (r, y): flat floor, rounded corner, ribbed wall. */
const RIBS = [0.2, 0.32, 0.92, 1.02];
const innerR = (y: number) => {
	if (y < 0.05) return 0.49 + Math.sqrt(Math.max(0, 0.02 ** 2 - (0.05 - y) ** 2));
	return 0.51 + RIBS.reduce((s, c) => (Math.abs(y - c) < 0.03 ? s + 0.008 * (1 + Math.cos((Math.PI * Math.abs(y - c)) / 0.03)) : s), 0);
};

const WATER = /* glsl */ `
	uniform sampler2D uRipple;
	uniform float uTop;
	uniform float uTime;
	uniform vec3 uFall; // x, z of the stream, and how strong it is
	varying vec3 vAt;
	varying vec3 vWorld;
	vec2 slope(vec2 m) {
		vec2 a = texture2D(uRipple, m / 0.8 + vec2(uTime * 0.021, uTime * 0.013)).xy;
		vec2 b = texture2D(uRipple, m.yx / 0.53 - vec2(uTime * 0.017, uTime * -0.024)).yx;
		return (a + b - 1.0);
	}
	vec3 skyAt(vec3 r) { return mix(vec3(0.86, 0.88, 0.84), vec3(0.34, 0.55, 0.72), smoothstep(0.02, 0.75, r.y)); }`;

export type TorenDetailProps = {
	t?: number;
	color?: string;
	level?: number;
	cutaway?: number;
	inflow?: number;
	valve?: number;
	standHeight?: number;
	label?: boolean;
};

export const TorenDetail: React.FC<TorenDetailProps> = ({t = 0, color = '#E98A3B', level = 0.7, cutaway = 0, inflow = 0, valve = 1, standHeight = HREF, label = true}) => {
	const nodes = useGlb(GLB);
	const plastik = useSkin(PLASTIK, true, false);
	const plastikR = useSkin(PLASTIK_R, true, false);
	const cat = useSkin(CAT, true);
	const catR = useSkin(CAT_R, true, false);
	const bordesR = useSkin(BORDES_R, true, false);
	const airR = useSkin(AIR_R, true, false);
	const stiker = useSkin(STIKER, true);

	const geo = useMemo(() => Object.fromEntries(NODES.map((n) => [n, readSolid(geoOf(nodes, n))])) as Record<(typeof NODES)[number], THREE.BufferGeometry>, [nodes]);
	const u = useMemo(
		() => ({cut: {value: 0}, grow: {value: 0}, base: {value: 0}, color: {value: new THREE.Color()}, top: {value: 0}, time: {value: 0}, fall: {value: new THREE.Vector3()}}),
		[],
	);

	const mats = useMemo(() => {
		// plastik.jpg is data: r = lighter or darker, g = dust streaks, b = scuffs
		const plastic = (key: string, tint: string, extra: Partial<SolidLook> = {}): SolidLook => ({
			key: `toren-${key}`,
			skin: plastik,
			relief: plastikR,
			tile: [1.131, 1],
			rough: 0.8,
			shine: 0.42,
			tight: 0.25,
			mirror: 0.12,
			shade: [0.42, 0.36, 0.38],
			dirt: [0.4, 0.35, 0.27],
			drift: 0,
			...extra,
			head: `uniform vec3 uColor;\nuniform float uCut;\n${extra.head ?? ''}`,
			uniforms: {uColor: u.color, uCut: u.cut, ...extra.uniforms},
			tone: /* glsl */ `
			vec3 data = skinAt(vMetres);
			vec3 own = ${tint};
			tone = own * (0.92 + 0.42 * data.r);
			tone = mix(tone, vec3(dot(own, vec3(0.333))) * 0.5 + own * 0.62 + 0.03, 0.16 * data.g); // sun-bleached streaks
			tone = mix(tone, own * 0.45 + 0.3, 0.4 * data.b);
			tone = mix(tone, vec3(0.4, 0.35, 0.27), vState.z * (0.25 + 0.55 * data.g));
			${extra.tone ?? ''}`,
		});
		const wedge = 'uCut > 0.0 && abs(atan(vPos.x, vPos.z)) < uCut * 0.5';
		const steel = (key: string, extra: Partial<SolidLook> = {}): SolidLook => ({
			key: `toren-${key}`,
			skin: cat,
			relief: catR,
			tile: [0.8, 0.8],
			rough: 1,
			shine: 0.16,
			tight: 0.3,
			mirror: 0.09,
			shade: [0.26, 0.27, 0.31],
			dirt: [0.3, 0.24, 0.17],
			drift: 0.35,
			...extra,
			// variant: how far rust has taken over
			tone: `tone = mix(tone, vec3(0.2, 0.075, 0.03) * (0.6 + 0.9 * bump.z), smoothstep(0.25, 0.85, vState.y * (0.55 + 0.9 * bump.z)) * 0.85);\n${extra.tone ?? ''}`,
		});
		const brass = 'vec3(0.62, 0.4, 0.13)';
		const metal: Partial<SolidLook> = {mirror: 0.34, shine: 0.5, tight: 0.5, rough: 0.5, shade: [0.3, 0.24, 0.2]};

		const waterMat = (key: string, transparent: boolean, body: string) =>
			patch(new THREE.MeshBasicMaterial({color: '#FFFFFF', side: THREE.DoubleSide, transparent, depthWrite: !transparent}), `toren-air-${key}`, {uRipple: {value: airR}, uTop: u.top, uTime: u.time, uFall: u.fall}, (s) => {
				s.vertexShader = swap(s.vertexShader, 'common', '#include <common>\nvarying vec3 vAt;\nvarying vec3 vWorld;');
				s.vertexShader = swap(s.vertexShader, 'project_vertex', '#include <project_vertex>\nvAt = transformed;\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
				s.fragmentShader = swap(s.fragmentShader, 'common', `#include <common>\n${WATER}`);
				s.fragmentShader = swap(s.fragmentShader, 'map_fragment', body);
			});
		return {
			kulit: solidMats(
				plastic('kulit', 'uColor', {
					cut: wedge,
					side: THREE.DoubleSide,
					// variant: algae and lime under the overflow, inlet and outlet
					tone: /* glsl */ `
					float runs = smoothstep(0.3, 0.7, skinAt(vec2(vMetres.x * 3.1, vMetres.y * 0.22)).r + 0.25 * vState.y);
					tone = mix(tone, mix(vec3(0.1, 0.12, 0.05), vec3(0.5, 0.48, 0.4), step(0.7, data.g) * 0.6), vState.y * (0.25 + 0.6 * runs));`,
				}),
			),
			dalam: solidMats(plastic('dalam', 'vec3(0.92, 0.88, 0.78)', {cut: wedge, shine: 0.06, mirror: 0.02, shade: [0.5, 0.5, 0.52], side: THREE.DoubleSide, dirt: [0.4, 0.34, 0.22]})),
			potong: solidMats(
				plastic('potong', 'vState.y < 0.25 ? uColor * 1.06 : vState.y < 0.75 ? vec3(0.022, 0.024, 0.027) : vec3(0.8, 0.77, 0.69)', {shine: 0.05, mirror: 0, rough: 1.6, side: THREE.DoubleSide}),
			),
			tutup: solidMats(plastic('tutup', 'uColor * 0.94')),
			pipa: solidMats(
				plastic('pipa', 'vec3(0.76, 0.76, 0.73)', {
					shine: 0.35,
					mirror: 0.1,
					head: 'uniform float uBase;',
					uniforms: {uBase: u.base},
					// the ground end drops with the stand's height; a low stand folds the spare length away
					move: `float squeeze = min(1.0, uBase / 0.6);
					p.y = aAt.y > 0.5 ? (p.y + ${(HREF + 0.06).toFixed(2)}) * squeeze - uBase : p.y < 0.0 ? max(p.y, -0.5 * uBase) : p.y;`,
					tone: 'tone = mix(tone, vec3(0.5, 0.42, 0.24), vState.y * 0.7);',
				}),
			),
			lubang: solidMats(plastic('lubang', 'vec3(0.015)', {shine: 0, mirror: 0})),
			brass: solidMats(plastic('kuningan', brass, metal)),
			bola: solidMats(plastic('bola', 'vec3(0.8, 0.78, 0.72)', {shine: 0.5})),
			// variant: 1 = bare metal, 0 = the red dipped grip
			tuas: solidMats(plastic('tuas', 'mix(vec3(0.6, 0.02, 0.025), vec3(0.5, 0.5, 0.48), step(0.5, vState.y))', {shine: 0.5, tight: 0.5, mirror: 0.14})),
			stiker: solidMats({
				key: 'toren-stiker',
				skin: stiker,
				tile: [1, 1],
				shine: 0.3,
				tight: 0.2,
				mirror: 0.07,
				shade: [0.4, 0.4, 0.42],
				drift: 0,
			}),
			stand: solidMats(steel('rangka', {head: 'uniform float uGrow;', uniforms: {uGrow: u.grow}, move: 'p.y += aAt.y * uGrow;'})),
			steel: solidMats(steel('alas')),
			bordes: solidMats(steel('bordes', {relief: bordesR, reliefTile: [0.24, 0.24], rough: 1.3, tone: 'tone *= 0.72 + 0.5 * smoothstep(0.3, 0.75, bump.z);'})),
			// water: looking into its cut face, and its surface
			body: waterMat(
				'badan',
				true,
				/* glsl */ `
				float deep = max(0.0, uTop - vAt.y);
				vec2 w = vec2(length(vAt.xz), vAt.y);
				float shaft = texture2D(uRipple, vec2(w.x * 1.7 + w.y * 0.35 + uTime * 0.03, uTime * 0.02)).z;
				vec3 c = mix(vec3(0.32, 0.62, 0.7), vec3(0.045, 0.21, 0.33), smoothstep(0.0, 0.95, deep));
				c += vec3(0.1, 0.15, 0.14) * (shaft - 0.45) * exp(-deep * 2.2);
				c = mix(c, vec3(0.8, 0.92, 0.93), smoothstep(0.007, 0.001, deep) * 0.75);
				diffuseColor = vec4(c, 0.86);`,
			),
			surface: waterMat(
				'muka',
				false,
				/* glsl */ `
				vec2 s = slope(vAt.xz);
				vec2 away = vAt.xz - uFall.xy;
				float d = length(away);
				s += away / max(d, 0.01) * cos(d * 95.0 - uTime * 15.0) * 0.9 * uFall.z * exp(-d * 7.5);
				vec3 n = normalize(vec3(-s.x * 0.34, 1.0, -s.y * 0.34));
				vec3 eye = normalize(cameraPosition - vWorld);
				float f = 0.05 + 0.95 * pow(1.0 - max(dot(n, eye), 0.0), 4.0);
				vec3 c = mix(vec3(0.075, 0.31, 0.42), vec3(0.2, 0.5, 0.58), 0.5 + 0.9 * (s.x + s.y));
				c = mix(c, skyAt(reflect(-eye, n)), clamp(f + 0.12, 0.0, 0.85));
				c += vec3(0.9) * pow(max(dot(reflect(-eye, n), normalize(vec3(0.45, 0.75, 0.5))), 0.0), 60.0);
				c = mix(c, vec3(0.88, 0.95, 0.95), uFall.z * smoothstep(0.055, 0.012, d + 0.02 * s.x) * 0.85); // foam where it lands
				diffuseColor = vec4(c, 1.0);`,
			),
			stream: waterMat(
				'pancuran',
				true,
				/* glsl */ `
				float run = texture2D(uRipple, vec2(atan(vAt.x, vAt.z) * 0.35, vAt.y * 0.5 + uTime * 0.9)).z;
				diffuseColor = vec4(mix(vec3(0.42, 0.7, 0.78), vec3(0.95, 0.99, 1.0), smoothstep(0.35, 0.7, run)), 0.62 + 0.3 * run);`,
			),
		};
	}, [plastik, plastikR, cat, catR, bordesR, airR, stiker, u]);

	const H = standHeight >= 0.3 ? standHeight : 0;
	const baseY = H + 0.06;
	const wedge = clamp01(cutaway) * CUT_MAX;
	const open = wedge > 0;
	const lv = clamp01(level);
	const waterTop = WALL + lv * (WALL_TOP - 0.01 - WALL);
	const P = polar(IN, 0.3, 1.05);
	const streamOn = inflow > 0 && lv < 0.985 && open;
	const streamTop = P[1] - 0.054;
	const streamLen = Math.max(0.001, streamTop - waterTop);

	u.cut.value = wedge;
	u.grow.value = H - HREF;
	u.base.value = baseY;
	u.color.value.set(color);
	u.top.value = waterTop;
	u.time.value = t;
	u.fall.value.set(P[0], P[2], streamOn ? Math.min(1, inflow) : 0);

	const wet = open && waterTop > WALL + 0.004;
	const water = useMemo(() => {
		if (!wet) return null;
		const steps = Math.max(2, Math.ceil((waterTop - WALL) / 0.006));
		const side = Array.from({length: steps + 1}, (_, i) => WALL + ((waterTop - WALL) * i) / steps).map((y) => new THREE.Vector2(innerR(y) - 0.0006, y));
		const cap = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, WALL), ...side, new THREE.Vector2(0, waterTop)]));
		const faces = [wedge / 2, -wedge / 2].map((phi) => cap.clone().rotateY(phi - Math.PI / 2));
		const top = new THREE.CircleGeometry(innerR(waterTop) - 0.0006, 72, wedge / 2 - Math.PI / 2, 2 * Math.PI - wedge).rotateX(-Math.PI / 2).translate(0, waterTop, 0);
		return {faces, top};
	}, [wet, waterTop, wedge]);

	const yaw = Math.atan2(-(0.3 - P[2]), 0 - P[0]);
	const pitch = Math.asin(Math.min(0.05, Math.max(-0.9, (waterTop + 0.01 - P[1]) / ARM)));
	const valveAng = (1 - clamp01(valve)) * (Math.PI / 2);
	const rungs = H > 0 ? Math.floor((H + 0.4) / 0.3) : 0;

	return (
		<group>
			{H > 0 ? (
				<>
					<Built geo={geo['rangka-toren']} mats={mats.stand} />
					{Array.from({length: rungs}, (_, i) => (
						<group key={i} position={[0, 0.3 + i * 0.3, -0.605]}>
							<Built geo={geo['anak-tangga']} mats={mats.steel} />
						</group>
					))}
				</>
			) : null}
			<group position={[0, H, 0]}>
				<Built geo={geo.alas} mats={mats.steel} />
				<Built geo={geo.bordes} mats={mats.bordes} />
			</group>
			<group position={[0, baseY, 0]}>
				<Built geo={geo.kulit} mats={mats.kulit} />
				<Built geo={geo.tutup} mats={mats.tutup} />
				<Built geo={geo.pipa} mats={mats.pipa} />
				<Built geo={geo['mulut-pipa']} mats={mats.lubang} ink={false} cast={false} />
				{label ? <Built geo={geo.stiker} mats={mats.stiker} ink={false} cast={false} /> : null}
				{open ? (
					<>
						<Built geo={geo.dalam} mats={mats.dalam} ink={false} cast={false} />
						{[wedge / 2, -wedge / 2].map((phi, i) => (
							<group key={i} rotation={[0, phi - Math.PI / 2, 0]}>
								<Built geo={geo.potongan} mats={mats.potong} ink={false} cast={false} />
							</group>
						))}
						<group position={P}>
							<group rotation={[0, yaw, 0]}>
								<Built geo={geo['pelampung-badan']} mats={mats.brass} />
							</group>
							<group rotation={[0, yaw, pitch]}>
								<Built geo={geo['pelampung-lengan']} mats={mats.brass} />
								<Built geo={geo['pelampung-bola']} mats={mats.bola} />
							</group>
						</group>
					</>
				) : null}
				{water ? (
					<>
						<mesh geometry={water.top} material={mats.surface} />
						{water.faces.map((g, i) => (
							<mesh key={i} geometry={g} material={mats.body} renderOrder={3} />
						))}
					</>
				) : null}
				{streamOn ? (
					<mesh position={[P[0], waterTop + streamLen / 2, P[2]]} material={mats.stream} renderOrder={4} scale={[Math.min(1, 0.4 + inflow), 1, Math.min(1, 0.4 + inflow)]}>
						<cylinderGeometry args={[0.011, 0.0075, streamLen, 16, 12, true]} />
					</mesh>
				) : null}
				<group position={polar(OUT, 0.66, 0.09)} rotation={[0, OUT, 0]}>
					<Built geo={geo.kran} mats={mats.brass} />
					<group position={[0, 0.058, 0]} rotation={[0, valveAng, 0]}>
						<Built geo={geo['kran-tuas']} mats={mats.tuas} />
					</group>
				</group>
			</group>
		</group>
	);
};
