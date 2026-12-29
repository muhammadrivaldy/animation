/**
 * The whole desa in one place: every road, river, lot, building and tree, at real sizes in metres.
 * x = east, z = south, ground y = 0. A lot's own frame has its front at +z.
 * It should look grown, not planned: roads wind, houses scatter, sawah fills what is left. Public places are set by hand
 * below; houses, footpaths, trees and sawah grow around them from fixed seeds, so the desa is the same every time.
 * To move something, change it here, then run desa/check.sh.
 */
import {direction, lineDistance, overlap, type P, random, type Rect, rectDistance, smooth, toLocal, toWorld} from './geometry';

// ---------------------------------------------------------------------------
// Roads and water
// ---------------------------------------------------------------------------

export type Road = {id: string; name: string; w: number; surface: 'aspal' | 'beton' | 'paving' | 'tanah'; line: P[]};
const road = (id: string, name: string, w: number, surface: Road['surface'], pts: P[]): Road => ({id, name, w, surface, line: smooth(pts)});
/** Open drain (got) beside the asphalt and concrete roads; the small ones have none. */
export const gotOf = (r: Road) => (r.surface === 'aspal' || r.surface === 'beton' ? 0.6 : 0);
/** The point of a road nearest to x (or z), for roads that branch off it. */
export const on = (r: Road, at: number, axis: 0 | 1 = 0): P => r.line.reduce((b, p) => (Math.abs(p[axis] - at) < Math.abs(b[axis] - at) ? p : b));

const desa = road('desa', 'Jalan Desa', 5.2, 'aspal', [[-420, 66], [-300, 22], [-215, 44], [-165, 28], [-122, 37], [-85, 39], [-48, 33], [-8, 37], [38, 30], [72, 37], [104, 45], [140, 36], [190, 14], [280, 30], [420, 4]]);
const utara = road('utara', 'Jalan Kampung Utara', 3.2, 'beton', [on(desa, -122), [-127, 8], [-117, -22], [-90, -43], [-56, -51], [-22, -43], [10, -53], [40, -47], [74, -59], [107, -51], [129, -27], [135, 4], on(desa, 143)]);
const selatan = road('selatan', 'Jalan Kampung Selatan', 2.8, 'paving', [on(desa, -134), [-131, 62], [-121, 95], [-86, 106], [-48, 95], [-14, 109], [28, 98], [62, 108], [100, 117], [140, 115], [163, 92], [157, 58], on(desa, 152)]);
const jembatan = road('jembatan', 'Jalan Jembatan', 3.8, 'aspal', [on(desa, 24), [30, 6], [23, -22], on(utara, 33), [29, -76], [37, -106], [35, -130]]);
export const ROADS = {
	desa, utara, selatan, jembatan,
	masjid: road('masjid', 'Jalan Masjid', 3.4, 'aspal', [on(desa, -52), [-57, 10], [-50, -18], on(utara, -58)]),
	timur: road('timur', 'Gang Timur', 2.2, 'paving', [on(utara, 111), [117, -22], [108, 6], on(desa, 113)]),
	kopdes: road('kopdes', 'Gang Kopdes', 2.2, 'paving', [on(desa, -34), [-27, 52], [-41, 72], on(selatan, -36)]),
	smp: road('smp', 'Jalan SMP', 2.8, 'paving', [on(desa, 66), [59, 62], [64, 86], on(selatan, 58)]),
	makam: road('makam', 'Jalan Makam', 2, 'tanah', [on(utara, 76), [84, -75], [101, -83]]),
	buntuSelatan: road('buntu-selatan', 'Gang Buntu', 2, 'tanah', [on(selatan, -14), [-20, 128], [-6, 146], [-10, 160]]),
	buntuBarat: road('buntu-barat', 'Gang Buntu', 2, 'tanah', [on(selatan, -90), [-96, 126], [-84, 141]]),
	buntuTimur: road('buntu-timur', 'Gang Buntu', 2, 'tanah', [on(utara, -6, 1), [156, -14], [172, -2], [190, -10]]),
	buntuTenggara: road('buntu-tenggara', 'Gang Buntu', 2, 'tanah', [on(selatan, 64), [71, 130], [92, 143]]),
	sawah: road('sawah', 'Jalan Usaha Tani', 2.6, 'tanah', [[35, -130], [22, -165], [44, -215], [28, -270], [40, -340]]),
};
export const ROAD_LIST: Road[] = Object.values(ROADS);

export type Stream = {id: string; name: string; w: number; bank: number; depth: number; line: P[]};
export const KALI: Stream = {id: 'kali', name: 'Kali', w: 7, bank: 3, depth: 2.4, line: smooth([[-420, -152], [-310, -104], [-225, -130], [-150, -103], [-92, -116], [-36, -95], [36, -109], [84, -127], [142, -104], [205, -122], [300, -88], [420, -112]])};
export const IRIGASI: Stream = {id: 'irigasi', name: 'Irigasi', w: 1.5, bank: 0.4, depth: 0.9, line: smooth([[-152, -103], [-141, -62], [-150, -18], [-143, 32], [-151, 78], [-139, 130], [-154, 210], [-140, 330]])};
export const STREAMS = [KALI, IRIGASI];

// ---------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------

/** kampung = gable, limasan = hip with a ridge, joglo = low skirt with a steep crown, tajug = stacked pyramids. */
export type RoofKind = 'kampung' | 'limasan' | 'joglo' | 'tajug' | 'datar';
export type Part = {name?: string; at: P; size: [w: number, h: number, d: number]; rot?: number; roof?: RoofKind; roofH?: number; over?: number; open?: boolean; y?: number};
export type PatchKind = 'paving' | 'rumput' | 'kolam' | 'pasir' | 'lapangan' | 'tanah' | 'aspal';
/** `soft`: an uneven outline instead of a neat rectangle. */
export type Patch = {at: P; size: P; kind: PatchKind; soft?: boolean};
export type Kind = 'umum' | 'rumah' | 'usaha' | 'terbuka';
export type Place = Rect & {id: string; name?: string; kind: Kind; parts: Part[]; patches?: Patch[]; fence?: number; gate?: number; labelY?: number; path?: P[]};

const flag = (at: P): Part => ({name: 'tiang bendera', at, size: [0.12, 8, 0.12], roof: 'datar'});

/** The masjid turns to the qibla (24.5° north of west in Central Java), whatever way its lot lies. */
const MASJID_LOT = 83;
const QIBLA = 65.5 - MASJID_LOT;
const shaf = (at: P): P => toWorld({x: 0, z: -1, rot: QIBLA}, at);

const PUBLIC: Place[] = [
	{
		id: 'masjid', name: 'Masjid', kind: 'umum', x: -80, z: -4, w: 38, d: 40, rot: MASJID_LOT, fence: 1.2, gate: 8, labelY: 15,
		parts: [
			{name: 'ruang sholat', at: shaf([0, -4]), size: [16, 5, 16], rot: QIBLA, roof: 'tajug', roofH: 9, over: 1.2},
			{name: 'mihrab', at: shaf([0, -12.9]), size: [3, 3.6, 1.8], rot: QIBLA, roof: 'datar'},
			{name: 'serambi', at: shaf([0, 7.2]), size: [16, 3.6, 6], rot: QIBLA, roof: 'limasan', roofH: 2, over: 0.6, open: true},
			{name: 'tempat wudhu', at: [16, -14], size: [6, 3, 10], roof: 'datar'},
			{name: 'menara TOA', at: [-15, 13], size: [3, 18, 3], roof: 'tajug', roofH: 2.5, over: 0.4},
		],
		patches: [{at: [2, 15], size: [28, 9], kind: 'paving'}],
	},
	{id: 'makam', name: 'Makam', kind: 'terbuka', x: 115.5, z: -84, w: 21, d: 25, rot: -78, fence: 0.7, gate: 3, labelY: 4, parts: [{name: 'cungkup', at: [0, -9], size: [5, 2.8, 5], roof: 'limasan', roofH: 1.8, open: true}], patches: [{at: [0, 3], size: [17, 17], kind: 'tanah', soft: true}]},
	{
		id: 'lapangan', name: 'Lapangan', kind: 'terbuka', x: -16, z: -12.5, w: 59, d: 37, rot: 5, labelY: 3,
		parts: [{name: 'gawang barat', at: [-27, 0], size: [1.2, 2.44, 7.3], open: true}, {name: 'gawang timur', at: [27, 0], size: [1.2, 2.44, 7.3], open: true}],
		patches: [{at: [0, 0], size: [54, 33], kind: 'lapangan'}],
	},
	{id: 'voli', name: 'Lapangan voli', kind: 'terbuka', x: 124.6, z: -4, w: 13, d: 22, rot: 9, labelY: 3, parts: [{name: 'net', at: [0, 0], size: [9.5, 2.4, 0.08], open: true}], patches: [{at: [0, 0], size: [9, 18], kind: 'pasir'}]},
	{
		id: 'taman', name: 'Taman desa', kind: 'terbuka', x: -19, z: 20.4, w: 56, d: 16, rot: 2, labelY: 13,
		parts: [
			{name: 'gazebo', at: [18, -2], size: [4.5, 2.6, 4.5], rot: 20, roof: 'tajug', roofH: 2.2, open: true},
			{name: 'ayunan', at: [-24, -3], size: [4, 2.2, 1.6], rot: 14, open: true},
			{name: 'perosotan', at: [-18, 0], size: [1, 2, 3.5], rot: -30, open: true},
			{name: 'gerobak bakso', at: [5, 7], size: [1.6, 2, 0.8], roof: 'kampung', roofH: 0.4},
			{name: 'gerobak es', at: [9.5, 6.6], size: [1.6, 2, 0.8], rot: 12, roof: 'kampung', roofH: 0.4},
		],
		patches: [{at: [-4, 0], size: [15, 14], kind: 'tanah', soft: true}, {at: [-21, -1], size: [13, 10], kind: 'pasir', soft: true}, {at: [8, 6.4], size: [18, 3], kind: 'paving'}],
	},
	{
		id: 'balai-desa', name: 'Balai desa', kind: 'umum', x: 53, z: 5.5, w: 34, d: 40, rot: -6, fence: 1.1, gate: 7, labelY: 11,
		parts: [
			{name: 'pendopo', at: [0, 1], size: [14, 3.4, 14], roof: 'joglo', roofH: 6, over: 1.2, open: true},
			{name: 'kantor desa', at: [0, -14.5], size: [28, 3.6, 8], roof: 'limasan', roofH: 3, over: 0.9},
			flag([9, 14]),
		],
		patches: [{at: [0, 13.5], size: [30, 11], kind: 'paving'}],
	},
	{id: 'gedung-serbaguna', name: 'Gedung serbaguna', kind: 'umum', x: 88, z: 17, w: 20, d: 36, rot: 7, fence: 1.1, gate: 6, labelY: 11, parts: [{name: 'aula', at: [0, -6], size: [12, 5.6, 14], roof: 'kampung', roofH: 2.4, over: 0.8}, {name: 'teras', at: [0, 2.4], size: [4.5, 3.6, 2.8], roof: 'datar'}], patches: [{at: [0, 11], size: [18, 14], kind: 'paving'}]},
	{
		id: 'sd', name: 'SD', kind: 'umum', x: -92, z: 66.5, w: 52, d: 44, rot: 183, fence: 1.5, gate: 5, labelY: 9,
		parts: [
			{name: '4 ruang kelas', at: [0, -16.5], size: [36, 3.5, 9], roof: 'limasan', roofH: 2.8, over: 1},
			{name: '2 ruang kelas', at: [-20.5, 0], size: [9, 3.5, 20], roof: 'limasan', roofH: 2.6, over: 0.9},
			{name: 'kantor guru', at: [20.5, 0], size: [9, 3.5, 18], roof: 'limasan', roofH: 2.6, over: 0.9},
			{name: 'toilet', at: [22, -17], size: [4, 2.8, 7], roof: 'datar'},
			{name: 'kantin', at: [20.5, 14], size: [8, 2.7, 5], roof: 'kampung', roofH: 1.2},
			flag([0, 8]),
		],
		patches: [{at: [0, 2], size: [28, 24], kind: 'paving'}],
	},
	{
		id: 'smp', name: 'SMP', kind: 'umum', x: 109, z: 79.5, w: 74, d: 56, rot: 176, fence: 1.7, gate: 7, labelY: 13,
		parts: [
			{name: 'kelas 2 lantai', at: [0, -21.5], size: [56, 7.4, 10], roof: 'limasan', roofH: 3, over: 1},
			{name: 'kelas dan lab 2 lantai', at: [-31, 0], size: [10, 7.4, 30], roof: 'limasan', roofH: 3, over: 1},
			{name: 'perpustakaan dan kantor', at: [29, -1], size: [12, 3.8, 24], roof: 'limasan', roofH: 3, over: 1},
			{name: 'parkir motor', at: [26, 21], size: [18, 2.4, 5], roof: 'datar', open: true},
			{name: 'pos satpam', at: [-7, 24.5], size: [2.5, 2.8, 2.5], roof: 'datar'},
			flag([0, 14]),
		],
		patches: [{at: [-1, 2], size: [44, 32], kind: 'paving'}, {at: [-2, -5], size: [28, 15], kind: 'lapangan'}],
	},
	{id: 'kopdes', name: 'Kopdes Merah Putih', kind: 'umum', x: 33, z: 56, w: 40, d: 36, rot: 185, labelY: 12, parts: [{name: 'toko dan gudang', at: [0, -6], size: [30, 5, 20], roof: 'kampung', roofH: 3.4, over: 1.1}, flag([17, 14])], patches: [{at: [0, 10.8], size: [38, 13], kind: 'paving'}]},
	{
		id: 'pemancingan', name: 'Pemancingan', kind: 'usaha', x: -92, z: -71.5, w: 60, d: 44, rot: 9, gate: 6, labelY: 6,
		parts: [
			{name: 'warung makan', at: [-22, 13], size: [12, 3, 8], roof: 'limasan', roofH: 2.2, open: true},
			...([[-24, -19.5], [-15, -19.5], [-6, -19.5], [3, -19.5]] as P[]).map((at): Part => ({name: 'saung', at, size: [3, 2.4, 3], roof: 'kampung', roofH: 1.4, open: true})),
			...([[28.5, -12], [28.5, -4], [28.5, 4]] as P[]).map((at): Part => ({name: 'saung', at, size: [3, 2.4, 3], roof: 'kampung', roofH: 1.4, open: true})),
			{name: 'loket dan toilet', at: [10, 17], size: [6, 2.8, 4], roof: 'datar'},
		],
		patches: [{at: [-10.5, -6], size: [35, 23], kind: 'kolam', soft: true}, {at: [18, -4], size: [16, 23], kind: 'kolam', soft: true}, {at: [21, 15], size: [16, 12], kind: 'tanah', soft: true}],
	},
	{id: 'posyandu', name: 'Posyandu', kind: 'umum', x: -2, z: 50, w: 15, d: 17, rot: 178, fence: 1, gate: 3.5, labelY: 7, parts: [{name: 'posyandu', at: [0, -2], size: [9, 3.2, 8], roof: 'limasan', roofH: 2.2}]},
	{id: 'penggilingan-padi', name: 'Penggilingan padi', kind: 'usaha', x: 143, z: -53, w: 28, d: 28, rot: -42, labelY: 9, parts: [{name: 'gilingan', at: [-6, -4], size: [12, 5, 16], roof: 'kampung', roofH: 2.6}], patches: [{at: [7, -1], size: [12, 22], kind: 'paving'}]},
	{id: 'peternakan-kambing', name: 'Peternakan kambing', kind: 'usaha', x: 46.8, z: -84, w: 18, d: 18, rot: -72, fence: 1.1, gate: 3, labelY: 6, parts: [{name: 'kandang panggung', at: [-0.5, -3], size: [14, 3.6, 5.2], roof: 'kampung', roofH: 1.4, over: 0.7, open: true}, {name: 'gudang pakan', at: [6.4, 4.6], size: [3, 2.5, 3.6], roof: 'datar'}], patches: [{at: [-1.5, 4.5], size: [12, 7], kind: 'tanah', soft: true}]},
	{
		id: 'peternakan-sapi', name: 'Peternakan sapi', kind: 'usaha', x: -190, z: 8.4, w: 38, d: 32, rot: -4, fence: 1.2, gate: 5, labelY: 7,
		parts: [
			{name: 'kandang sapi', at: [-3, -7], size: [26, 3.6, 9.5], roof: 'kampung', roofH: 2, over: 0.9, open: true},
			{name: 'gudang pakan', at: [14.5, -8.5], size: [6, 3.6, 9], roof: 'kampung', roofH: 1.4, over: 0.5},
			{name: 'rumah penjaga', at: [-14, 9], size: [6, 2.9, 5], roof: 'kampung', roofH: 1.5, over: 0.5},
			{name: 'tempat kompos', at: [14, 6], size: [6, 2.4, 5], roof: 'datar', open: true},
		],
		patches: [{at: [1, 6], size: [20, 14], kind: 'tanah', soft: true}],
	},
	{
		id: 'peternakan-ayam', name: 'Peternakan ayam', kind: 'usaha', x: 221, z: -12, w: 34, d: 54, rot: -92, fence: 1.5, gate: 4.5, labelY: 8,
		parts: [
			{name: 'kandang ayam 1', at: [-9, -4], size: [8, 4.4, 40], roof: 'kampung', roofH: 1.9, over: 0.8, open: true},
			{name: 'kandang ayam 2', at: [6, -4], size: [8, 4.4, 40], roof: 'kampung', roofH: 1.9, over: 0.8, open: true},
			{name: 'gudang pakan', at: [-10, 22], size: [7, 3, 5], roof: 'kampung', roofH: 1.3, over: 0.4},
			{name: 'mess penjaga', at: [10, 22], size: [6, 2.9, 5], roof: 'kampung', roofH: 1.4, over: 0.4},
		],
		patches: [{at: [0, 20], size: [10, 10], kind: 'tanah', soft: true}],
	},
	{id: 'bengkel', name: 'Bengkel motor', kind: 'usaha', x: -83, z: 29.6, w: 9, d: 8, rot: 2, labelY: 6, parts: [{name: 'bengkel', at: [0, -0.6], size: [7, 3.2, 6], roof: 'kampung', roofH: 1.2, over: 0.4}]},
	{id: 'warung-1', name: 'Warung', kind: 'usaha', x: -66, z: 27.1, w: 8, d: 7.5, rot: -9, labelY: 6, parts: [{name: 'warung', at: [0, -0.6], size: [6, 2.8, 5], roof: 'kampung', roofH: 1.2, over: 0.4}]},
	{id: 'warung-2', name: 'Warung kopi', kind: 'usaha', x: 45, z: -55.4, w: 8, d: 7.5, rot: 14, labelY: 6, parts: [{name: 'warung', at: [0, -0.4], size: [6, 2.8, 5], roof: 'kampung', roofH: 1.2, over: 0.4}]},
	{id: 'pos-ronda-1', name: 'Pos ronda', kind: 'umum', x: -114, z: 30, w: 4, d: 4, rot: 8, labelY: 5, parts: [{name: 'pos', at: [0, 0], size: [2.5, 2.4, 2.5], roof: 'limasan', roofH: 1.2, over: 0.4, open: true}]},
	{id: 'pos-ronda-2', name: 'Pos ronda', kind: 'umum', x: 52, z: 99, w: 4, d: 4, rot: 16, labelY: 5, parts: [{name: 'pos', at: [0, 0], size: [2.5, 2.4, 2.5], roof: 'limasan', roofH: 1.2, over: 0.4, open: true}]},
];

const facing = (r: Road, x: number) => {
	const i = r.line.indexOf(on(r, x));
	const [dx, dz] = direction(r.line, i);
	return (Math.atan2(dx, dz) * 180) / Math.PI;
};
/** Gapura over Jalan Desa where the village starts: two pillars and a beam across the road. */
export const GAPURA = {x: on(desa, -166)[0], z: on(desa, -166)[1], rot: facing(desa, -166), span: 8.4, h: 6, name: 'Gapura desa'};
const crossing = jembatan.line.reduce((b, p) => (lineDistance(KALI.line, p) < lineDistance(KALI.line, b) ? p : b));
export const JEMBATAN = {x: crossing[0], z: crossing[1], rot: facing(jembatan, crossing[0]), w: 4.8, length: 16, name: 'Jembatan'};

// ---------------------------------------------------------------------------
// Houses: scattered along the roads and behind them
// ---------------------------------------------------------------------------

/** Room one house takes at normal size: building, a little yard and its extra rooms. */
const LOT = {w: 12, d: 15.4};
const HOUSE_TYPES: {name: string; share: number; old: boolean; parts: Part[]}[] = [
	{name: 'rumah limasan', share: 0.29, old: true, parts: [{at: [0, -1.2], size: [9, 3, 9], roof: 'limasan', roofH: 2.8, over: 0.8}, {name: 'teras', at: [0, 4.4], size: [7, 2.6, 2.2], roof: 'datar', open: true}]},
	{name: 'rumah kampung', share: 0.33, old: true, parts: [{at: [-1, -0.8], size: [7.5, 3, 10], roof: 'kampung', roofH: 2.4, over: 0.7}, {name: 'dapur', at: [4.4, -4], size: [2.8, 2.5, 4], roof: 'datar'}]},
	{name: 'rumah joglo', share: 0.12, old: true, parts: [{at: [0, -0.6], size: [10, 2.8, 10], roof: 'joglo', roofH: 4.6, over: 0.7}]},
	{name: 'rumah modern', share: 0.18, old: false, parts: [{at: [-1.5, -1.2], size: [7, 3.2, 10], roof: 'limasan', roofH: 2.2, over: 0.6}, {name: 'carport', at: [4, 1.6], size: [3, 2.6, 5.5], roof: 'datar', open: true}]},
	{name: 'rumah 2 lantai', share: 0.08, old: false, parts: [{at: [-1.4, -1.2], size: [7.2, 6.4, 10.2], roof: 'limasan', roofH: 2.2, over: 0.7}, {name: 'kanopi', at: [4, 1.6], size: [3, 2.6, 5.5], roof: 'datar', open: true}]},
];

/** Is a lot clear of roads, water, other lots and footpaths? */
const fits = (r: Rect, taken: Place[], room: number) => {
	const wide = {...r, w: r.w + room * 2, d: r.d + room * 2};
	return (
		taken.every((p) => Math.hypot(p.x - r.x, p.z - r.z) > 70 || (!overlap(wide, p) && (p.path ?? []).every((q) => rectDistance(r, q) > 1))) &&
		ROAD_LIST.every((q) => q.line.every((p) => rectDistance(r, p) > q.w / 2 + gotOf(q) + 0.3)) &&
		STREAMS.every((q) => q.line.every((p) => rectDistance(r, p) > q.w / 2 + q.bank + 2))
	);
};

const houses = (): Place[] => {
	const out: Place[] = [];
	const rnd = random(29);
	const between = (a: number, b: number) => a + rnd() * (b - a);
	const make = (x: number, z: number, rot: number, type: (typeof HOUSE_TYPES)[number]): Place => {
		const s = between(0.86, 1.14);
		const flip = rnd() < 0.5 ? -1 : 1;
		return {
			id: `rumah-${out.length + 1}`, kind: 'rumah', name: type.name, x, z, w: LOT.w * s, d: LOT.d * s, rot,
			parts: type.parts.map((p) => ({...p, at: [p.at[0] * flip * s, p.at[1] * s], size: [p.size[0] * s, p.size[1] * (0.94 + s * 0.06), p.size[2] * s]})),
			fence: rnd() < 0.3 ? 0.9 : undefined, gate: 3.4,
		};
	};
	const pickType = () => {
		let pick = rnd();
		return HOUSE_TYPES.find((h) => (pick -= h.share) < 0) ?? HOUSE_TYPES[0];
	};
	const inside = ([x, z]: P) => x > -136 && x < 186 && z > -100 && z < 158;
	// along the roads: uneven gaps and setbacks; old houses often face south, as Javanese houses traditionally do
	for (const r of ROAD_LIST) {
		if (r.id === 'sawah') continue;
		for (const side of [-1, 1]) {
			for (let i = Math.floor(between(4, 14)); i < r.line.length; ) {
				const [tx, tz] = direction(r.line, i);
				const [nx, nz] = [-tz * side, tx * side];
				const type = pickType();
				const toRoad = (Math.atan2(-nx, -nz) * 180) / Math.PI;
				const south = type.old && rnd() < 0.45;
				const rot = south ? between(-9, 9) : toRoad + between(-11, 11);
				const off = r.w / 2 + gotOf(r) + between(1, 7) + LOT.d / 2;
				const h = make(r.line[i][0] + nx * off, r.line[i][1] + nz * off, rot, type);
				const ok = inside([h.x, h.z]) && fits(h, [...PUBLIC, ...out], 0.45);
				if (ok) out.push(h);
				// neighbours stand close together, then comes a wide gap
				i += Math.round(!ok ? between(1, 4) : rnd() < 0.72 ? between(12.5, 16) : between(26, 46));
			}
		}
	}
	// behind them: houses with no road of their own, reached by a footpath
	for (let k = 0, n = 0; k < 9000 && n < 18; k++) {
		const type = pickType();
		const h = make(between(-134, 184), between(-98, 156), between(-14, 14) + (rnd() < 0.7 ? 0 : 90), type);
		const taken = [...PUBLIC, ...out];
		if (!inside([h.x, h.z]) || taken.some((p) => overlap(h, p)) || !fits(h, taken, 1.2)) continue;
		const door = toWorld(h, [0, h.d / 2 + 0.4]);
		const near = ROAD_LIST.filter((r) => r.id !== 'sawah').flatMap((r) => r.line).reduce((b, p) => (Math.hypot(p[0] - door[0], p[1] - door[1]) < Math.hypot(b[0] - door[0], b[1] - door[1]) ? p : b));
		const far = Math.hypot(near[0] - door[0], near[1] - door[1]);
		if (far < 9 || far > 55) continue;
		const bend: P = [(door[0] + near[0]) / 2 + between(-3, 3), (door[1] + near[1]) / 2 + between(-3, 3)];
		const path = smooth([door, bend, near]);
		if (!path.every((p) => taken.every((q) => rectDistance(q, p) > 0.9)) || !path.every((p) => rectDistance(h, p) > 0.1)) continue;
		out.push({...h, path});
		n++;
	}
	return out;
};
export const HOUSES = houses();
export const PLACES: Place[] = [...PUBLIC, ...HOUSES];
export const PATHS = HOUSES.flatMap((h) => (h.path ? [h.path] : []));
export const partRect = (place: Place, part: Part, grow = 0): Rect => {
	const [x, z] = toWorld(place, part.at);
	return {x, z, w: part.size[0] + grow * 2, d: part.size[2] + grow * 2, rot: place.rot + (part.rot ?? 0)};
};

// ---------------------------------------------------------------------------
// Trees
// ---------------------------------------------------------------------------

export type TreeKind = 'beringin' | 'mangga' | 'pisang' | 'bambu' | 'kelapa' | 'peneduh';
/** Height and crown radius. */
export const TREE_SIZE: Record<TreeKind, [number, number]> = {beringin: [13, 7], mangga: [6, 2.7], pisang: [3.4, 1.4], bambu: [9, 2.6], kelapa: [11, 2.6], peneduh: [7, 2.6]};
export type Tree = {kind: TreeKind; x: number; z: number; size: number};

const patchRect = (p: Place, q: Patch): Rect => {
	const [x, z] = toWorld(p, q.at);
	return {x, z, w: q.size[0], d: q.size[1], rot: p.rot};
};
/** Is this spot free of roads, paths, water, buildings and pools? */
export const free = ([x, z]: P, room: number) =>
	ROAD_LIST.every((r) => lineDistance(r.line, [x, z]) > r.w / 2 + gotOf(r) + room) &&
	PATHS.every((l) => lineDistance(l, [x, z]) > 0.8 + room) &&
	STREAMS.every((s) => lineDistance(s.line, [x, z]) > s.w / 2 + s.bank + room) &&
	PLACES.every((p) => {
		if (rectDistance(p, [x, z]) > 6) return true;
		const solid = (r: Rect) => rectDistance(r, [x, z]) > room;
		return p.parts.every((q) => solid(partRect(p, q))) && (p.patches ?? []).filter((q) => q.kind !== 'rumput' && q.kind !== 'tanah').every((q) => solid(patchRect(p, q)));
	});

const trees = (): Tree[] => {
	const rnd = random(5);
	const out: Tree[] = [];
	const add = (kind: TreeKind, x: number, z: number, room = 0.5) => {
		const size = 0.78 + rnd() * 0.44;
		if (free([x, z], room) && out.every((t) => Math.hypot(t.x - x, t.z - z) > (TREE_SIZE[kind][1] + TREE_SIZE[t.kind][1]) * 0.55)) out.push({kind, x, z, size});
	};
	const taman = PUBLIC.find((p) => p.id === 'taman')!;
	const [bx, bz] = toWorld(taman, [-4, 0]);
	out.push({kind: 'beringin', x: bx, z: bz, size: 1});
	// loose shade around the lapangan, the taman and the public yards
	for (const [id, n] of [['lapangan', 26], ['taman', 14], ['sd', 9], ['smp', 11], ['balai-desa', 8], ['masjid', 8], ['gedung-serbaguna', 6], ['posyandu', 3], ['kopdes', 4], ['pemancingan', 14], ['makam', 16], ['penggilingan-padi', 5], ['voli', 6]] as [string, number][]) {
		const p = PUBLIC.find((q) => q.id === id)!;
		for (let i = 0; i < n; i++) {
			const edge = rnd() * 4;
			const u = rnd() - 0.5;
			const v = 0.5 - rnd() * 0.06;
			const at: P = edge < 1 ? [u, -v] : edge < 2 ? [u, v] : edge < 3 ? [-v, u] : [v, u];
			add(id === 'pemancingan' ? (rnd() < 0.6 ? 'kelapa' : 'pisang') : rnd() < 0.8 ? 'peneduh' : 'kelapa', ...toWorld(p, [at[0] * p.w, at[1] * p.d]), 0.3);
		}
	}
	// pekarangan: every house has a few fruit trees of its own
	for (const h of HOUSES)
		for (let i = 0, n = 1 + Math.floor(rnd() * 4); i < n; i++) {
			const a = rnd() * Math.PI * 2;
			const k = rnd();
			add(k < 0.36 ? 'mangga' : k < 0.66 ? 'pisang' : k < 0.86 ? 'kelapa' : 'bambu', h.x + Math.cos(a) * (6 + rnd() * 5), h.z + Math.sin(a) * (7 + rnd() * 5), 0.4);
		}
	// kebun: clumps in the open ground between the houses
	for (let c = 0; c < 46; c++) {
		const [cx, cz] = [-134 + rnd() * 318, -96 + rnd() * 250];
		if (Math.min(...HOUSES.map((h) => Math.hypot(h.x - cx, h.z - cz))) > 34) continue;
		const main = (['pisang', 'kelapa', 'mangga', 'bambu'] as const)[Math.floor(rnd() * 4)];
		for (let i = 0; i < 9; i++) add(rnd() < 0.7 ? main : 'pisang', cx + (rnd() - 0.5) * 20, cz + (rnd() - 0.5) * 18, 0.8);
	}
	// bamboo and coconut on the banks, in clumps with gaps
	for (const s of STREAMS)
		s.line.forEach((p, i) => {
			if (Math.abs(p[0]) > 210 || p[1] > 190 || Math.sin(i * 0.11) + Math.sin(i * 0.043) < 0.35 || rnd() > 0.3) return;
			const [tx, tz] = direction(s.line, i);
			const off = (rnd() < 0.5 ? -1 : 1) * (s.w / 2 + s.bank + 0.8 + rnd() * 3);
			add(s === KALI ? 'bambu' : 'kelapa', p[0] - tz * off, p[1] + tx * off, 0.2);
		});
	return out;
};
const GROWN = trees();
/** Nobody lets a tree stand in a gateway. */
export const TREES = GROWN.filter((t) => PUBLIC.every((p) => {
	if (!p.gate) return true;
	const [x, z] = toLocal(p, [t.x, t.z]);
	return Math.abs(x) > p.gate / 2 + 1.2 || z < p.d / 2 - 9 || z > p.d / 2 + 8;
}));

// ---------------------------------------------------------------------------
// Sawah
// ---------------------------------------------------------------------------

/** One field: its near edge and far edge, both running west to east. */
export type Petak = {top: P[]; bottom: P[]; tone: number};
/** Terraces follow slow curves, every field has its own width, and they reach right up to the yards. */
export const SAWAH: Petak[] = (() => {
	const out: Petak[] = [];
	const rnd = random(3);
	const rows: number[] = [-340];
	while (rows[rows.length - 1] < 340) rows.push(rows[rows.length - 1] + 7 + rnd() * 7);
	const bend = (z: number, x: number) => z + 9 * Math.sin(x / 71 + z / 190) + 4 * Math.sin(x / 29 + z / 47);
	const open = (pts: P[]) =>
		pts.every(
			(p) =>
				ROAD_LIST.every((r) => lineDistance(r.line, p) > r.w / 2 + gotOf(r) + 0.7) &&
				STREAMS.every((s) => lineDistance(s.line, p) > s.w / 2 + s.bank + 0.3) &&
				PATHS.every((l) => lineDistance(l, p) > 1.2) &&
				PLACES.every((q) => Math.abs(q.x - p[0]) > 60 || rectDistance(q, p) > 3.5) &&
				GROWN.every((t) => Math.abs(t.x - p[0]) > 6 || Math.hypot(t.x - p[0], t.z - p[1]) > 1.8),
		);
	const field = (z0: number, z1: number, a: number, b: number, lean: number) => {
		const n = Math.max(2, Math.ceil((b - a) / 4));
		const edge = (z: number, inset: number, slip: number): P[] =>
			Array.from({length: n + 1}, (_, i) => {
				const x = a + 0.35 + ((b - a - 0.7) * i) / n + slip;
				return [x, bend(z, x) + inset];
			});
		const [top, bottom] = [edge(z0, 0.35, 0), edge(z1, -0.35, lean)];
		const mid = top.map((p, i): P => [(p[0] + bottom[i][0]) / 2, (p[1] + bottom[i][1]) / 2]);
		if (open([...top, ...mid, ...bottom])) return void out.push({top, bottom, tone: rnd()});
		if (b - a > 11) {
			const cut = a + (b - a) * (0.4 + rnd() * 0.2);
			field(z0, z1, a, cut, lean);
			field(z0, z1, cut, b, lean);
		}
	};
	for (let k = 0; k < rows.length - 1; k++) {
		const lean = (rnd() - 0.5) * 5;
		for (let x = -350 - rnd() * 20; x < 350; ) {
			const w = 13 + rnd() * rnd() * 30;
			field(rows[k], rows[k + 1], x, x + w, lean);
			x += w;
		}
	}
	// a lone scrap of field between the houses looks wrong: a field needs neighbours
	const middle = (p: Petak): P => {
		const k = Math.floor(p.top.length / 2);
		return [(p.top[k][0] + p.bottom[k][0]) / 2, (p.top[k][1] + p.bottom[k][1]) / 2];
	};
	const centres = out.map(middle);
	return out.filter((_, i) => centres.filter((c) => Math.hypot(c[0] - centres[i][0], c[1] - centres[i][1]) < 24).length > 4);
})();
