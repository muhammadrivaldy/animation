/** "Keliling desa": a ride in shots, at the height of someone on a scooter, through the gates and into the places. */
import {direction, type P, toWorld} from './geometry';
import {GAPURA, on, PLACES, type Road, ROADS} from './layout';

type V3 = [number, number, number];
type Key = [p: V3, look: V3];
export type Shot = {id: string; nama: string; seconds: number; keys: Key[]; fov?: number; reach?: number};

const at = (id: string, [x, z]: P, y: number): V3 => {
	const [wx, wz] = toWorld(PLACES.find((q) => q.id === id)!, [x, z]);
	return [wx, y, wz];
};
/** Along a road from one x (or z) to another, looking ahead. `aside`: metres to the right of the middle. */
const ride = (q: Road, from: number, to: number, y: number, o: {axis?: 0 | 1; ahead?: number; aside?: number; lookY?: number; turn?: number} = {}): Key[] => {
	const [a, b] = [q.line.indexOf(on(q, from, o.axis)), q.line.indexOf(on(q, to, o.axis))];
	const s = Math.sign(b - a);
	const n = Math.max(3, Math.round(Math.abs(b - a) / 4));
	const spot = (i: number, side: number, h: number): V3 => {
		const k = Math.max(0, Math.min(q.line.length - 1, Math.round(i)));
		const [tx, tz] = direction(q.line, k);
		return [q.line[k][0] - tz * s * side, h, q.line[k][1] + tx * s * side];
	};
	return Array.from({length: n + 1}, (_, j) => {
		const i = a + ((b - a) * j) / n;
		return [spot(i, o.aside ?? -0.9, y), spot(i + s * (o.ahead ?? 16), (o.aside ?? -0.9) + (o.turn ?? 0), o.lookY ?? y - 0.1)];
	});
};
/** Inside the masjid, which stands turned to the qibla in its lot. */
const shaf = (p: P, y: number) => at('masjid', toWorld({x: 0, z: -1, rot: PLACES.find((q) => q.id === 'masjid')!.parts[0].rot!}, p), y);
const kopdes = (p: P, y: number) => at('kopdes', p, y);

export const SHOTS: Shot[] = [
	{id: 'gapura', nama: 'Gapura desa', seconds: 9, keys: ride(ROADS.desa, GAPURA.x - 34, GAPURA.x + 22, 2.1, {lookY: 2.7})},
	{id: 'sd', nama: 'SD Negeri 1', seconds: 6, keys: [[at('sd', [1.6, 30], 2.4), at('sd', [0, 6], 2.8)], [at('sd', [-1.6, 20], 2.1), at('sd', [-1, -4], 2.6)], [at('sd', [-4.4, 8], 1.9), at('sd', [-2, -14], 2.2)]]},
	{id: 'kelas', nama: 'Ruang kelas', seconds: 4.5, keys: [[at('sd', [-1.0, -14.9], 1.9), at('sd', [-6.4, -20.5], 1.2)], [at('sd', [-2.4, -15.4], 1.75), at('sd', [-6.6, -21], 1.35)]], fov: 62, reach: 24},
	{id: 'masjid', nama: 'Masjid Al-Ikhlas', seconds: 7, keys: [[at('masjid', [0.6, 25], 2.8), at('masjid', [0, 0], 5.2)], [at('masjid', [1.4, 18], 2.3), at('masjid', [0, 0], 4.4)], [at('masjid', [0.6, 11.5], 2), at('masjid', [-1.5, -2], 2.7)]]},
	{id: 'masjid-dalam', nama: 'Ruang sholat', seconds: 4.5, keys: [[shaf([0.5, 2.6], 2), shaf([0, -10], 2)], [shaf([0.2, 0.6], 1.9), shaf([0, -11], 1.9)]], fov: 64, reach: 26},
	{id: 'kampung-utara', nama: 'Kampung utara', seconds: 7.5, keys: ride(ROADS.utara, -52, 4, 2, {lookY: 1.9, aside: -0.3, ahead: 13})},
	{id: 'pemancingan', nama: 'Pemancingan', seconds: 6, keys: [[at('pemancingan', [9, 6], 2.1), at('pemancingan', [-8, -18], 1)], [at('pemancingan', [3, -1.5], 1.5), at('pemancingan', [-10, -19.5], 1.1)], [at('pemancingan', [-3, -8], 1.35), at('pemancingan', [-15, -19.5], 1.1)]]},
	{id: 'jembatan', nama: 'Jembatan dan sawah', seconds: 7, keys: ride(ROADS.jembatan, -72, -122, 2.1, {axis: 1, lookY: 1.8, aside: 0, ahead: 12})},
	{id: 'kambing', nama: 'Peternakan kambing', seconds: 5, keys: [[at('peternakan-kambing', [-7, 6.5], 1.9), at('peternakan-kambing', [-1, -3], 1.5)], [at('peternakan-kambing', [-3.4, 4.2], 1.75), at('peternakan-kambing', [2, -3], 1.45)]], reach: 26},
	{id: 'taman', nama: 'Taman desa', seconds: 7, keys: [[at('taman', [23, 6.4], 2), at('taman', [6, 5], 1.9)], [at('taman', [13.6, 5.2], 1.8), at('taman', [1, 2], 2.6)], [at('taman', [7.4, 3.2], 1.7), at('taman', [-5, 0], 4)]]},
	{id: 'balai-desa', nama: 'Balai desa', seconds: 6.5, keys: [[at('balai-desa', [3, 24], 2.2), at('balai-desa', [0, 0], 4)], [at('balai-desa', [1, 14], 2), at('balai-desa', [0, 0], 3)], [at('balai-desa', [0.8, 6.4], 1.8), at('balai-desa', [-1.2, -6], 2.6)]]},
	{id: 'kopdes', nama: 'Kopdes Merah Putih', seconds: 5.5, keys: [[kopdes([13, 18.5], 2.2), kopdes([2, 3], 2.6)], [kopdes([3, 14.5], 1.9), kopdes([-3, 3], 2.1)], [kopdes([-3, 11.5], 1.75), kopdes([-6, 2], 1.7)]]},
	{id: 'smp', nama: 'SMP Negeri 2', seconds: 6, keys: [[at('smp', [1, 32], 2.4), at('smp', [0, 0], 4)], [at('smp', [4.6, 19], 2.1), at('smp', [-6, -12], 3.6)], [at('smp', [5, 10], 1.9), at('smp', [-7, -14], 3.2)]]},
	{id: 'kampung-selatan', nama: 'Kampung selatan', seconds: 8, keys: ride(ROADS.selatan, -46, 16, 1.9, {lookY: 1.8, aside: 0, ahead: 12})},
	{id: 'sapi', nama: 'Peternakan sapi', seconds: 5, keys: [[at('peternakan-sapi', [8.8, -6.7], 2.05), at('peternakan-sapi', [0, -9], 1.2)], [at('peternakan-sapi', [4.6, -7], 1.85), at('peternakan-sapi', [-4, -9.4], 1.1)]], fov: 62, reach: 30},
	{id: 'ayam', nama: 'Peternakan ayam', seconds: 5, keys: [[at('peternakan-ayam', [-10.4, 14.4], 2.9), at('peternakan-ayam', [-8.8, 2], 1.8)], [at('peternakan-ayam', [-10.4, 9], 2.7), at('peternakan-ayam', [-8.8, -5], 1.7)]], fov: 62, reach: 30},
	{id: 'udara', nama: 'Desa Sumber Asri', seconds: 11, keys: [[[37, 5, 34], [0, 3.4, 18]], [[42, 24, 62], [-8, 5, 8]], [[52, 58, 140], [-24, 9, -20]], [[62, 95, 235], [-45, 12, -60]]], fov: 48},
];
export const DETIK = SHOTS.reduce((s, q) => s + q.seconds, 0);

/** The shot at a moment, and its camera: smooth through its keys, easing in and out only a little so the ride keeps moving. */
export const kelilingAt = (t: number): {shot: Shot; u: number; p: V3; look: V3} => {
	let rest = Math.max(0, Math.min(DETIK - 1e-6, t));
	const shot = SHOTS.find((q) => (rest < q.seconds ? true : ((rest -= q.seconds), false)))!;
	const u = rest / shot.seconds;
	const eased = u * 0.7 + 0.3 * u * u * (3 - 2 * u);
	const n = shot.keys.length - 1;
	const x = eased * n;
	const i = Math.min(n - 1, Math.floor(x));
	const v = x - i;
	const mix = (k: 0 | 1): V3 =>
		[0, 1, 2].map((a) => {
			const g = (j: number) => (j < 0 ? 2 * shot.keys[0][k][a] - shot.keys[1][k][a] : j > n ? 2 * shot.keys[n][k][a] - shot.keys[n - 1][k][a] : shot.keys[j][k][a]);
			const [a0, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
			return 0.5 * (2 * b + (c - a0) * v + (2 * a0 - 5 * b + 4 * c - d) * v * v + (3 * b - 3 * c + d - a0) * v ** 3);
		}) as V3;
	return {shot, u, p: mix(0), look: mix(1)};
};
