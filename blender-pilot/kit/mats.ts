/** Site Cutaway materials for the neighborhood scenes (toon 3-band + procedural textures). */
import * as THREE from 'three';
import {getToonGradient} from './lib/ToonMaterial';
import {TEX, tiled} from './lib/textures';

const cache = new Map<string, THREE.MeshToonMaterial>();

/** Cached toon material: colour multiplies the (optional) texture. */
export const paint = (color: string, map?: () => THREE.Texture, repeat = 1, opts: {side?: THREE.Side; rot?: number; offset?: number} = {}) => {
	const key = `${color}|${map ? map.name + repeat + (opts.rot ?? 0) : ''}|${opts.side ?? 0}|${opts.offset ?? 1}`;
	const hit = cache.get(key);
	if (hit) return hit;
	let tex: THREE.Texture | null = null;
	if (map) {
		tex = tiled(map(), repeat);
		if (opts.rot) {
			tex.center.set(0.5, 0.5);
			tex.rotation = opts.rot;
		}
	}
	const m = new THREE.MeshToonMaterial({
		color,
		map: tex,
		gradientMap: getToonGradient(3),
		side: opts.side ?? THREE.FrontSide,
		polygonOffset: true,
		polygonOffsetFactor: opts.offset ?? 1,
		polygonOffsetUnits: opts.offset ?? 1,
	});
	cache.set(key, m);
	return m;
};

const grass = () => TEX.grass();
const humus = () => TEX.humus();
const clay = () => TEX.clay();
const hard = () => TEX.hard();
const sand = () => TEX.sand();
const plaster = () => TEX.plaster();
const asphalt = () => TEX.asphalt();
const keramik = () => TEX.keramik();
const paving = () => TEX.paving();
const timber = () => TEX.timber();
const genteng = () => TEX.genteng();
const concrete = () => TEX.concrete();
const concreteSection = () => TEX.concreteSection();
const brickSection = () => TEX.brickSection();
const bark = () => TEX.bark();
const palmBark = () => TEX.palmBark();
const fieldGrass = () => TEX.fieldGrass();

export const M = () => ({
	grass: paint('#FFFFFF', grass, 1),
	field: paint('#FFFFFF', fieldGrass, 0.5),
	humus: paint('#FFFFFF', humus, 1),
	clay: paint('#FFFFFF', clay, 1),
	hard: paint('#FFFFFF', hard, 1),
	sand: paint('#FFFFFF', sand, 2),
	gravel: paint('#D8D2C6', hard, 3, {offset: -1}),
	asphalt: paint('#FFFFFF', asphalt, 1, {offset: -2}),
	roadMark: paint('#F4F1E8', undefined, 1, {offset: -3}),
	curbWhite: paint('#F1EEE6', undefined, 1, {offset: -2}),
	curbBlack: paint('#2E2F31', undefined, 1, {offset: -2}),
	drain: paint('#B9B5AC', concrete, 2, {offset: -2}),
	drainSection: paint('#FFFFFF', concreteSection, 1.4, {offset: -2}),
	drainWater: paint('#4D5A4E', undefined, 1, {offset: -2}),
	paving: paint('#FFFFFF', paving, 1),
	concrete: paint('#FFFFFF', concrete, 2),
	section: paint('#FFFFFF', concreteSection, 1.4),
	brickSection: paint('#FFFFFF', brickSection, 2),
	keramik: paint('#FFFFFF', keramik, 1),
	timber: paint('#FFFFFF', timber, 2),
	timberDark: paint('#9A7458', timber, 2),
	listplang: paint('#F4F1EA', plaster, 1),
	genteng: paint('#FFFFFF', genteng, 1),
	gentengX: paint('#FFFFFF', genteng, 1, {rot: Math.PI / 2}),
	gentengDark: paint('#C9C3BD', genteng, 1, {rot: Math.PI / 2}),
	ridge: paint('#8E3F2A'),
	roofSection: paint('#7A3B27'),
	glass: paint('#9CC4D2'),
	glassDark: paint('#5F8796'),
	frameWhite: paint('#F3F1EC'),
	frameBrown: paint('#6E4A33'),
	steel: paint('#9AA0A6'),
	steelDark: paint('#4A4F55'),
	black: paint('#2B2C2E'),
	bark: paint('#FFFFFF', bark, 2),
	palmBark: paint('#FFFFFF', palmBark, 2),
	leaf1: paint('#6F9A4B'),
	leaf2: paint('#86AE5A'),
	leaf3: paint('#5C8540'),
	leafPalm: paint('#7FA64F', undefined, 1, {side: THREE.DoubleSide}),
	leafBanana: paint('#8DB85A', undefined, 1, {side: THREE.DoubleSide}),
	bush: paint('#6E9447'),
	flowerRed: paint('#E05A4F'),
	flowerYellow: paint('#F2C14E'),
	flowerPink: paint('#EE8FB0'),
	pot: paint('#B8644A'),
	toren: paint('#3E7CC0'),
	torenOrange: paint('#E98A3B'),
	pole: paint('#B9B6AF', concrete, 2),
	wire: paint('#2B2C2E'),
	white: paint('#F7F5F0'),
	goal: paint('#F7F5F0'),
	chalk: paint('#F7F5F0', undefined, 1, {offset: -2}),
	fabricTeal: paint('#4F8A8B'),
	fabricRust: paint('#C0694A'),
	rug: paint('#B99C6B'),
	lamp: paint('#F6E7A8'),
	danger: paint('#E5383B'),
	dust: new THREE.MeshBasicMaterial({color: '#CDBFA8', transparent: true, depthWrite: false}),
	cloud: paint('#FFFFFF'),
	mountain: paint('#A8B6B0'),
	mountain2: paint('#B9C4BC'),
});
export type WM = ReturnType<typeof M>;

/** Wall paint (plaster texture multiplied). */
export const wallPaint = (color: string) => paint(color, plaster, 1);
