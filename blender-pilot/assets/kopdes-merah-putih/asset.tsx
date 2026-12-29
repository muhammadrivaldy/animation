/**
 * Koperasi Desa / Kelurahan Merah Putih (KDKMP): the standard 30 x 20 m shop and warehouse, modelled in Blender at real
 * size from the official drawings, finished like the buildings that stand. Local space: ground at y = 0, centred, front
 * towards +z. Walls 30 x 20 m, roof 32 x 22.3 m, ridge 8.95 m above the ground.
 *  - left to right: six shop bays of 3.5 m with folding doors and glass behind, the sign wall (4 m), the loading bay (5 m)
 *  - `doors` slides the shop doors open one after another, `gate` the warehouse gate
 *  - `roof` lays the roof sheets one by one; at 0 the trusses, purlins and rooms are in view
 *  - `acSpeed` turns the fans of the two outdoor units (asset ac-outdoor) on the left wall
 *  - `village` sets the raised letters under the sign
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {geoOf, useGlb, useSkin} from '@bank/core/lib/glb';
import {Built, readSolid, solidMats, type SolidLook} from '@bank/core/lib/solid';
import {AcOutdoor} from '@bank/assets/ac-outdoor/v1/asset';

const GLB = new URL('./files/kopdes.glb', import.meta.url).href;
const CAT = new URL('./files/cat.jpg', import.meta.url).href;
const CAT_R = new URL('./files/cat-relief.jpg', import.meta.url).href;
const BESI = new URL('./files/cat-besi.jpg', import.meta.url).href;
const BESI_R = new URL('./files/cat-besi-relief.jpg', import.meta.url).href;
const SENG = new URL('./files/galvalum.jpg', import.meta.url).href;
const SENG_R = new URL('./files/galvalum-relief.jpg', import.meta.url).href;
const BETON = new URL('./files/beton.jpg', import.meta.url).href;
const BETON_R = new URL('./files/beton-relief.jpg', import.meta.url).href;
const KERAMIK = new URL('./files/keramik.jpg', import.meta.url).href;
const NODA = new URL('./files/noda.jpg', import.meta.url).href;

// places and sizes shared with source/kopdes.py
const FL = 0.4;
const GRID = [0, 3.5, 7, 10.5, 14, 17.5, 21, 25, 30].map((g) => g - 15);
const DOOR = {z: 10.055, y: FL + 0.012, jamb: 0.172, slats: 15, slat: 0.1128, order: [5, 4, 3, 2, 1, 0]};
const GATE = {x0: 10.78 + 0.032, x1: 14.78 - 0.032, y: FL - 0.1 + 0.014, z: 5.125, slats: 16, slat: 0.1128 * 1.18};
const STILE = 0.05;
const SIGN = {x: (GRID[6] + 0.15 + GRID[7] - 0.2) / 2, y: FL + 1.265, z: 10.11, cap: 0.165, wide: 2.9};
const AC = {x: -15.07, y: 1.28, z: [8.35, 6.65]}; // on the left wall, between the columns and below the cladding

const BODY = ['tembok', 'beton', 'keramik', 'besi', 'jaring', 'seng', 'benda', 'kaca', 'papan', 'isi', 'halaman'] as const;
const LEAF = ['bilah', 'bilah-gerbang', 'stil-kiri', 'stil-kanan', 'stil-gerbang-kiri', 'stil-gerbang-kanan'] as const;

const rgb = (...hex: string[]) => ({value: hex.map((h) => new THREE.Color(h))});
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);

const PAINT = ['#F5F5F4', '#6E7478', '#EFECE3', '#F5F3EE', '#A9A59C', '#C0141D', '#FFFFFF', '#FFFFFF'];
const SHEET = ['#A23F42', '#A7A79C', '#C3CBD1', '#FFFFFF'];
const THING = [
	'#ECEBE6', '#D8121D', '#F4F3EF', '#2B2D30', '#DDE1E2', '#B9BDC0', '#1B1C1E', '#9AA3A9', '#FFFBEA', '#A9AEB1', '#98141F', '#3E8E47', '#2D63A8', '#E9B72E', '#DE7A2B', '#D8C39A',
	'#B08A5A', '#7A4E30', '#EFE3C6', '#2C8C8A', '#6E4A8E', '#B8743C', ...Array(10).fill('#FFFFFF'),
];
const STAIN = 'uniform sampler2D uNoda;\nvec3 stain(vec2 m) { return texture2D(uNoda, m).rgb; }';

/** One leaf of a folding door, `open` 0..1: slats zigzag from the jamb (x = 0) to the closing stile, towards `side`. */
const leafOf = (slat: THREE.BufferGeometry, stile: THREE.BufferGeometry, width: number, n: number, w: number, side: 1 | -1, open: number) => {
	const shut = (width - STILE) / n;
	const pitch = shut + (0.021 - shut) * open;
	const turn = Math.acos(Math.min(1, pitch / w));
	const parts = Array.from({length: n}, (_, i) => slat.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(i % 2 ? turn : -turn).setPosition(side * (i + 0.5) * pitch, 0, 0)));
	parts.push(stile.clone().translate(side * (n * pitch + STILE / 2), 0, 0));
	const out = mergeGeometries(parts)!;
	// the ink direction turns with its slat
	const a = out.getAttribute('aOut') as THREE.BufferAttribute;
	const per = slat.getAttribute('position').count;
	for (let i = 0; i < n; i++) {
		const q = i % 2 ? turn : -turn;
		for (let k = i * per; k < (i + 1) * per; k++) a.setXYZ(k, a.getX(k) * Math.cos(q) + a.getZ(k) * Math.sin(q), a.getY(k), a.getZ(k) * Math.cos(q) - a.getX(k) * Math.sin(q));
	}
	return out;
};

export type KopdesMerahPutihProps = {t?: number; doors?: number; gate?: number; roof?: number; village?: string; stock?: boolean; yard?: boolean; acSpeed?: number};

export const KopdesMerahPutih: React.FC<KopdesMerahPutihProps> = ({t = 0, doors = 0, gate = 0, roof = 1, village = '', stock = true, yard = true, acSpeed = 0}) => {
	const nodes = useGlb(GLB);
	const s = {
		cat: useSkin(CAT, true),
		catR: useSkin(CAT_R, true, false),
		besi: useSkin(BESI, true),
		besiR: useSkin(BESI_R, true, false),
		seng: useSkin(SENG, true),
		sengR: useSkin(SENG_R, true, false),
		beton: useSkin(BETON, true),
		betonR: useSkin(BETON_R, true, false),
		keramik: useSkin(KERAMIK, true),
		noda: useSkin(NODA, true, false),
	};
	const geo = useMemo(() => Object.fromEntries([...BODY, ...LEAF].map((n) => [n, readSolid(geoOf(nodes, n))])) as Record<string, THREE.BufferGeometry>, [nodes]);
	const uRoof = useMemo(() => ({value: 1}), []);

	const mats = useMemo(() => {
		const noda = {value: s.noda};
		const things = (key: string, more: Partial<SolidLook> = {}): SolidLook => ({
			key: `kopdes-${key}`,
			skin: s.cat,
			tile: [1.2, 1.2],
			shine: 0.12,
			tight: 0.6,
			mirror: 0.03,
			bounce: 1.2,
			shade: [0.32, 0.33, 0.36],
			dirt: [0.24, 0.2, 0.15],
			drift: 0,
			uniforms: {uThing: rgb(...THING), uNoda: noda},
			head: `uniform vec3 uThing[32];\n${STAIN}`,
			tone: /* glsl */ `
			int kind = int(vState.y * 32.0 + 0.5);
			tone = uThing[kind] * (0.93 + 0.09 * tone.r);
			// aluminium, steel, copper
			if (kind == 8) tone *= 3.2;
			if (kind == 2 || kind == 4) tone *= 1.3; // white print and aluminium stay bright under the canopy
			wet = kind == 4 ? 0.5 : kind == 5 || kind == 21 ? 1.5 : kind == 15 || kind == 16 || kind == 3 ? -0.2 : 0.1;
			${more.tone ?? ''}`,
			...(more.mirror === undefined ? {} : {mirror: more.mirror}),
		});
		const looks: Record<string, SolidLook> = {
			tembok: {
				key: 'kopdes-tembok',
				skin: s.cat,
				relief: s.catR,
				tile: [1.2, 1.2],
				rough: 0.7,
				shine: 0.02,
				bounce: 0.7,
				shade: [0.52, 0.52, 0.55],
				dirt: [0.24, 0.2, 0.15],
				drift: 0.3,
				uniforms: {uPaint: rgb(...PAINT), uNoda: noda},
				head: `uniform vec3 uPaint[8];\n${STAIN}`,
				tone: /* glsl */ `
				int kind = int(vState.y * 8.0 + 0.5);
				tone = uPaint[kind] * (0.55 + 0.45 * tone / vec3(0.5)) * (kind == 1 ? 1.12 : kind == 0 ? 1.4 : 1.22);
				if (kind < 2) {
					// earth splashed up by the rain, and thin runs below the top of the wall
					float run = abs(vPos.x) > 14.95 ? vPos.z : vPos.x;
					vec3 a = stain(vec2(run, vPos.y) * vec2(0.21, 0.3));
					vec3 b = stain(vec2(run, vPos.y) * vec2(1.3, 0.16) + 0.37);
					float splash = 1.0 - smoothstep(0.0, 0.3 + 0.7 * a.r, vPos.y - 0.12);
					tone = mix(tone, vec3(0.34, 0.27, 0.19), splash * (0.35 + 0.5 * b.g) * 0.5);
					float top = kind == 1 ? 4.42 : abs(vPos.x) > 14.95 || vPos.z < -9.9 ? 2.4 : 4.4;
					float runs = smoothstep(0.42, 0.95, b.r) * (1.0 - smoothstep(0.0, 1.5, top - vPos.y));
					tone *= 1.0 - 0.2 * runs - 0.05 * a.g;
				}`,
			},
			beton: {
				key: 'kopdes-beton',
				skin: s.beton,
				relief: s.betonR,
				tile: [1, 1],
				rough: 0.7,
				shade: [0.32, 0.32, 0.34],
				dirt: [0.2, 0.17, 0.12],
				drift: 0.3,
				uniforms: {uNoda: noda},
				head: STAIN,
				// trowelled cement: calmer than cut concrete, darker where feet and tyres go
				tone: /* glsl */ `
				vec3 a = stain(vPos.xz * 0.13 + vPos.y * 0.2), b = stain(vPos.zx * 0.47 + 0.3);
				tone = mix(tone, vec3(0.5, 0.485, 0.45), 0.55) * (vState.y > 0.25 ? 0.94 : 1.08);
				tone *= 0.9 + 0.2 * a.r - 0.13 * b.g;`,
			},
			halaman: {
				key: 'kopdes-halaman',
				skin: s.beton,
				relief: s.betonR,
				tile: [1.7, 1.7],
				rough: 0.6,
				shade: [0.34, 0.34, 0.36],
				dirt: [0.24, 0.2, 0.14],
				drift: 0.2,
				uniforms: {uNoda: noda},
				head: STAIN,
				tone: /* glsl */ `
				vec3 a = stain(vPos.xz * 0.045), b = stain(vPos.zx * 0.19 + 0.3), c = stain(vPos.xz * 0.71);
				tone = mix(tone, vec3(0.62, 0.595, 0.54), 0.68);
				tone *= 0.86 + 0.24 * a.r - 0.12 * b.g + 0.06 * c.r;
				if (vState.y < 0.25 && vPos.y > 0.09) {
					// poured in 5 x 3 m bays with sawn joints, a few hair cracks, tyre marks to the gate
					vec2 bay = abs(fract(vec2(vPos.x / 5.0, (vPos.z - 10.1) / 3.17)) - 0.5) * vec2(5.0, 3.17);
					vec2 off = vec2(2.5, 1.585) - bay;
					float joint = min(off.x, off.y);
					float px = length(fwidth(vPos.xz));
					tone *= 1.0 - 0.55 * min(1.0, 0.02 / px) * (1.0 - smoothstep(0.004, 0.012 + px, joint)) - 0.1 * (1.0 - smoothstep(0.0, 0.22, joint)) * b.r;
					float lane = exp(-pow((abs(vPos.x - 12.5) - 0.8) * 4.0, 2.0));
					tone *= 1.0 - 0.16 * lane * (0.4 + 0.8 * c.r);
				}`,
			},
			keramik: {key: 'kopdes-keramik', skin: s.keramik, tile: [1.2, 1.2], shine: 0.2, tight: 0.8, mirror: 0.12, shade: [0.42, 0.41, 0.4], drift: 0, tone: /* glsl */ `
				vec2 cell = abs(fract(vPos.xz / 0.6) - 0.5) * 0.6;
				float joint = 0.3 - max(cell.x, cell.y), px = length(fwidth(vPos.xz));
				tone = mix(tone * 1.12, vec3(0.5, 0.48, 0.44), (1.0 - smoothstep(0.0015, 0.003 + px, joint)) * 0.6 * min(1.0, 0.01 / px));`},
			besi: {
				key: 'kopdes-besi',
				skin: s.besi,
				relief: s.besiR,
				tile: [0.8, 0.8],
				rough: 0.8,
				shine: 0.12,
				tight: 0.3,
				mirror: 0.05,
				shade: [0.4, 0.4, 0.44],
				dirt: [0.12, 0.1, 0.08],
				drift: 0,
				tone: 'tone = vec3(0.021, 0.022, 0.025) * (0.7 + 0.8 * bump.z);',
			},
			jaring: {key: 'kopdes-jaring', skin: s.cat, tile: [1.2, 1.2], drift: 0, shade: [1, 1, 1], tone: 'tone = vec3(0.011, 0.012, 0.014);'},
			seng: {
				key: 'kopdes-seng',
				skin: s.seng,
				relief: s.sengR,
				tile: [0.6, 0.6],
				rough: 0.45,
				shine: 0.2,
				tight: 0.25,
				mirror: 0.1,
				shade: [0.36, 0.37, 0.4],
				dirt: [0.26, 0.23, 0.19],
				drift: 0.25,
				uniforms: {uSheet: rgb(...SHEET), uRoof, uNoda: noda},
				head: `uniform vec3 uSheet[4];\nuniform float uRoof;\n${STAIN}`,
				// sheets go on from the left, front and back slope together; ridge and trim close it
				move: /* glsl */ `
				float turn = aPart < 63.5 ? mod(aPart, 32.0) * 0.9 + (aPart > 31.5 ? 0.5 : 0.0) : aPart < 64.5 ? 29.6 : 30.0;
				float seat = aPart < -0.5 ? 1.0 : clamp(uRoof * 32.0 - turn, 0.0, 1.0);
				p.y += (1.0 - seat * seat * (3.0 - 2.0 * seat)) * 1.6;`,
				hide: 'seat <= 0.002',
				tone: /* glsl */ `
				int kind = int(vState.y * 4.0 + 0.5);
				float grey = dot(tone, vec3(0.333)) / 0.5;
				float own = fract(sin((abs(vPart) + 1.7) * 91.3) * 437.5); // each sheet from its own coil
				bool lying = vPart > -0.5 && vPart < 64.5;
				vec3 a = stain(vPos.xz * vec2(0.11, 0.06) + own), b = stain(vec2(vPos.x + vPos.z, vPos.y) * vec2(0.55, 0.1) + own);
				tone = uSheet[kind];
				if (kind == 0) {
					// baked paint going chalky in the sun, with dust washed towards the eaves
					tone *= 0.93 + 0.1 * own + 0.06 * (grey - 1.0);
					tone = mix(tone, vec3(0.42, 0.24, 0.22), 0.05 + 0.2 * a.r);
					tone = mix(tone, vec3(0.3, 0.22, 0.18), smoothstep(6.0, 11.0, abs(vPos.z)) * b.g * 0.3);
					wet = -0.25;
				} else if (kind == 2) {
					tone *= mix(1.0, grey, 0.55) * (0.93 + 0.1 * own) * (0.94 + 0.12 * a.r);
					tone = mix(tone, vec3(0.4, 0.37, 0.32), b.g * (lying ? 0.0 : 0.16));
					wet = 0.45;
				} else tone *= mix(1.0, grey, 0.4);`,
			},
			benda: things('benda'),
			pintu: things('pintu', {
				tone: /* glsl */ `
				if (kind == 10) {
					vec3 a = stain(vec2(vPos.x * 0.7, vPos.y * 0.23));
					tone *= (0.95 + 0.14 * a.r) * (1.06 - 0.6 * smoothstep(0.72, 1.0, vPart));
					tone = mix(tone, vec3(0.3, 0.2, 0.16), (1.0 - smoothstep(0.0, 0.3, vPos.y)) * 0.3 * a.g);
				}`,
			}),
			papan: things('papan'),
			isi: things('isi', {
				// packs carry a printed band, lighter or darker than the pack
				tone: /* glsl */ `
				if (kind > 9) {
					float up = vPos.y - 0.4;
					float shelf = up < 0.5 ? 0.14 : up < 0.86 ? 0.5 : up < 1.2 ? 0.86 : up < 1.52 ? 1.2 : 1.52;
					float own = fract(sin(floor(vPos.x * 9.0) * 12.9 + floor(vPos.z) * 7.3 + shelf * 51.0) * 4375.5);
					float band = step(0.035 + 0.03 * own, up - shelf) * step(up - shelf, 0.085 + 0.04 * own);
					tone = mix(tone, mix(vec3(0.85, 0.83, 0.76), tone * 0.35, step(0.72, own)), band * 0.8);
				}`,
			}),
			kaca: {key: 'kopdes-kaca', skin: s.cat, tile: [1.2, 1.2], shine: 0.5, tight: 0.85, mirror: 0.5, shade: [1, 1, 1], drift: 0, tone: 'tone = vec3(0.17, 0.22, 0.23);'},
		};
		const made = Object.fromEntries(Object.entries(looks).map(([k, l]) => [k, solidMats(l)]));
		const thin = (k: string, opacity: number) => {
			made[k].body.transparent = true;
			made[k].body.opacity = opacity;
			made[k].body.depthWrite = false;
		};
		thin('kaca', 0.4);
		thin('jaring', 0.8);
		return made;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, Object.values(s));

	uRoof.value = clamp01(roof);

	const leaves = useMemo(() => {
		const kept = new Map<string, THREE.BufferGeometry>();
		return (kind: 'toko' | 'gerbang', side: 1 | -1, open: number) => {
			const key = `${kind}${side}${open.toFixed(4)}`;
			if (!kept.has(key)) {
				const end = side > 0 ? 'kiri' : 'kanan';
				if (kept.size > 24) kept.clear();
				kept.set(
					key,
					kind === 'toko'
						? leafOf(geo.bilah, geo[`stil-${end}`], (3.2 - 2 * (DOOR.jamb - 0.15)) / 2, DOOR.slats, DOOR.slat, side, open)
						: leafOf(geo['bilah-gerbang'], geo[`stil-gerbang-${end}`], (GATE.x1 - GATE.x0) / 2, GATE.slats, GATE.slat, side, open),
				);
			}
			return kept.get(key)!;
		};
	}, [geo]);
	const Leaf = (x: number, y: number, z: number, g: THREE.BufferGeometry, key: string) => (
		<group key={key} position={[x, y, z]}>
			<Built geo={g} mats={mats.pintu} />
		</group>
	);

	const letters = useMemo(() => {
		const sets: {g: THREE.BufferGeometry; x: number}[] = [];
		let x = 0;
		for (const c of village.toUpperCase()) {
			const name = c === '.' ? 'h-titik' : c === '-' ? 'h-strip' : `h-${c}`;
			if (nodes[name]) {
				const g = readSolid(geoOf(nodes, name));
				g.computeBoundingBox();
				sets.push({g, x});
				x += g.boundingBox!.max.x + 0.075;
			} else x += 0.32;
		}
		const size = Math.min(SIGN.cap / 0.688, SIGN.wide / Math.max(x, 0.01));
		return {sets, size, x0: SIGN.x - (x * size) / 2};
	}, [village, nodes]);

	return (
		<group>
			{(['tembok', 'beton', 'besi', 'seng', 'benda', 'papan'] as const).map((k) => (
				<Built key={k} geo={geo[k]} mats={mats[k]} />
			))}
			<Built geo={geo.keramik} mats={mats.keramik} ink={false} cast={false} />
			<Built geo={geo.jaring} mats={mats.jaring} ink={false} cast={false} receive={false} />
			{stock ? <Built geo={geo.isi} mats={mats.isi} /> : null}
			{yard ? <Built geo={geo.halaman} mats={mats.halaman} cast={false} /> : null}
			{DOOR.order.flatMap((bay, rank) => {
				const open = smooth(clamp01(doors - rank));
				return [
					Leaf(GRID[bay] + DOOR.jamb, DOOR.y, DOOR.z, leaves('toko', 1, open), `l${bay}`),
					Leaf(GRID[bay + 1] - DOOR.jamb, DOOR.y, DOOR.z, leaves('toko', -1, open), `r${bay}`),
				];
			})}
			{Leaf(GATE.x0, GATE.y, GATE.z, leaves('gerbang', 1, smooth(clamp01(gate))), 'gl')}
			{Leaf(GATE.x1, GATE.y, GATE.z, leaves('gerbang', -1, smooth(clamp01(gate))), 'gr')}
			{AC.z.map((z) => (
				<group key={z} position={[AC.x, AC.y, z]} rotation={[0, -Math.PI / 2, 0]}>
					<AcOutdoor t={t + z} speed={acSpeed} color="#FFFFFF" />
				</group>
			))}
			{letters.sets.map(({g, x}, i) => (
				<group key={i} position={[letters.x0 + x * letters.size, SIGN.y, SIGN.z]} scale={[letters.size, letters.size, 1]}>
					<Built geo={g} mats={mats.papan} />
				</group>
			))}
			<Built geo={geo.kaca} mats={mats.kaca} ink={false} cast={false} receive={false} />
		</group>
	);
};
