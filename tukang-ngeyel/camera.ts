/**
 * Camera: one key list over the whole story. Inside an act the camera slides (dialog = close-up on the
 * speaker, slide to the next speaker, no cut); a key with `cut` jumps. Shared by the 3D scene, the cast
 * billboards and the 2D overlays (same projection).
 */
import * as THREE from 'three';
import {type V3} from './kit/lib/geometry';
import {noise} from './kit/HookScene';
import {SPOT} from './spots';
import {B, IOC, LIN, EV} from './story';

export type CamPose = {p: V3; tg: V3; fov: number};
type Key = {t: number; p: V3; tg: V3; fov?: number; ease?: (x: number) => number; cut?: boolean};

const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Medium close-up on someone standing at `s` (feet), nudged toward a partner (dx). */
const cu = (s: V3, dx = 0, dist = 3.8, h = 1.32): {p: V3; tg: V3} => ({p: [s[0] + dx * 0.35, s[1] + h, s[2] + dist], tg: [s[0] + dx * 0.25, s[1] + 1.0, s[2]]});
/** Speaker close-up for a beat: slide in over `slide` s from the previous key. */
const say = (id: string, s: V3, dx = 0, dist = 3.8, slide = 0.55): Key[] => {
	const b = B(id);
	const c = cu(s, dx, dist);
	return [
		{t: b.t0 + slide, ...c, ease: IOC},
		{t: b.t1, p: add(c.p, [0, 0, -0.18]), tg: c.tg, ease: LIN},
	];
};

const BAMBANG = SPOT.bambang;
const JOKO_Y: V3 = [5.4, 0, -2.6];

const KEYS: Key[] = [
	// ---- HUJAN: drone down onto the roof, into the section, Bu Rina ----
	{t: 0, p: [17, 15, 31], tg: [2.5, 2.2, -6], fov: 38, cut: true},
	{t: B('est').t1, p: [5.6, 7.6, 13.6], tg: [0.3, 3.1, -3], fov: 38, ease: IOC},
	{t: B('flow').t1, p: [1.1, 6.1, 8.4], tg: [0, 3.75, -2.6], fov: 38, ease: IOC},
	{t: B('luber').t0 + 0.5, p: [1.0, 5.9, 8.1], tg: [0, 3.65, -2.6], fov: 38, ease: LIN},
	{t: B('luber').t1, p: [0.55, 2.75, 6.3], tg: [0, 2.15, -2.6], fov: 38, ease: IOC},
	{t: B('rina1').t0 + 0.7, p: [0.7, 1.6, 3.9], tg: [0.5, 1.3, -1.8], fov: 40, ease: IOC},
	{t: B('rina1').t1, p: [0.7, 1.58, 3.6], tg: [0.5, 1.28, -1.8], fov: 40, ease: LIN},
	// ---- RIBUT ----
	{t: B('keluar').t0, p: [4.6, 1.65, 7.0], tg: [4.4, 1.0, -2.0], fov: 40, cut: true},
	{t: B('keluar').t1, p: [4.7, 1.6, 6.6], tg: [4.5, 1.0, -2.0], fov: 40, ease: LIN},
	...say('rina2', SPOT.rina, 1),
	...say('jefri1', SPOT.jefri, -1),
	...say('rina3', SPOT.rina, 1, 3.5),
	...say('jefri2', SPOT.jefri, -1, 3.5),
	...say('rina4', SPOT.rina, 1, 3.2),
	...say('jefri3', SPOT.jefri, -1, 3.2),
	{t: B('ribut').t0 + 2.6, p: [10.2, 6.8, 15.5], tg: [6.6, 0.9, -4.6], fov: 40, ease: IOC},
	{t: B('ribut').t1, p: [10.4, 7.0, 16.0], tg: [6.6, 0.9, -4.6], fov: 40, ease: LIN},
	// ---- POLISI ----
	{t: B('sirene').t0, p: [8.2, 1.55, 4.4], tg: [9.9, 1.0, -12], fov: 40, cut: true},
	{t: EV.carIn[1] - 0.3, p: [8.0, 1.6, 4.6], tg: [9.6, 1.0, -6], fov: 40, ease: IOC},
	{t: B('sirene').t1, p: [7.4, 1.65, 4.9], tg: [7.8, 1.0, -2.2], fov: 40, ease: IOC},
	...say('bambang1', BAMBANG, -1),
	...say('rina5', SPOT.rina, 1),
	...say('joko1', SPOT.joko, 1),
	// Pak Joko explains: the roof, then the section
	{t: B('joko2').t0 + 0.9, p: [0.5, 6.6, 15.2], tg: [0, 3.6, -2.6], fov: 38, ease: IOC},
	{t: B('joko2').t1, p: [0.45, 6.5, 14.6], tg: [0, 3.6, -2.6], fov: 38, ease: LIN},
	{t: B('joko3').t0 + 0.8, p: [0.4, 3.0, 9.4], tg: [0, 2.45, -2.6], fov: 38, ease: IOC},
	{t: B('joko3').t1, p: [0.4, 2.95, 8.9], tg: [0, 2.45, -2.6], fov: 38, ease: LIN},
	{t: B('jefri4').t0, ...cu(SPOT.jefri, 1), cut: true},
	{t: B('jefri4').t1, ...cu(SPOT.jefri, 1, 3.2), ease: LIN},
	...say('joko4', SPOT.joko, 1),
	...say('bambang2', BAMBANG, -1),
	...say('jefri5', SPOT.jefri, 1, 3.0),
	// arrest: walk to the car
	{t: B('tangkap').t0 + 0.6, p: [7.6, 2.1, 7.6], tg: [8.0, 0.95, -2.6], fov: 40, ease: IOC},
	{t: B('tangkap').t1, p: [7.8, 2.1, 7.2], tg: [8.3, 0.95, -2.8], fov: 40, ease: LIN},
	// the car turns and goes, the camera follows it down the road, then the crowd cheers
	{t: B('pergi').t0 + 0.8, p: [6.4, 3.2, 9.2], tg: [9.6, 0.8, -5.5], fov: 40, ease: IOC},
	{t: EV.carOut[0] + 3.4, p: [6.6, 3.3, 9.0], tg: [10.4, 0.8, -9], fov: 40, ease: IOC},
	{t: B('pergi').t1 - 1.2, p: [7.2, 3.0, 7.5], tg: [10.8, 0.8, -24], fov: 40, ease: IOC},
	{t: B('pergi').t1, p: [6.8, 2.0, 7.4], tg: [5.6, 1.0, -3], fov: 40, ease: IOC},
	// ---- BANGUN ----
	...say('rina6', SPOT.rina, 1, 3.4, 0.6),
	...say('joko5', JOKO_Y, -1),
	{t: B('bongkar').t0, p: [9.0, 6.6, 13.0], tg: [0.3, 2.7, -3], fov: 40, cut: true},
	{t: B('bongkar').t1, p: [8.2, 6.0, 12.0], tg: [0.3, 2.7, -3], fov: 40, ease: LIN},
	{t: B('kartu').t1, p: [8.0, 5.9, 11.8], tg: [0.3, 2.7, -3], fov: 40, ease: LIN},
	{t: B('bangun').t0, p: [14.5, 11.5, 15.5], tg: [0.2, 3.4, -10.5], fov: 40, cut: true},
	{t: B('bangun').t1, p: [7.2, 4.6, 14.6], tg: [0.3, 3.4, -9.5], fov: 40, ease: IOC},
	{t: B('reveal').t1, p: [3.4, 1.65, 9.6], tg: [0.6, 3.5, -8], fov: 40, ease: IOC},
	// ---- LAMAR ----
	...say('rina7', SPOT.rinaR2, -1, 3.6),
	...say('rinaT', SPOT.rinaR2, -1, 3.4),
	...say('jokoT', SPOT.jokoR2, 1, 3.4),
	...say('rinaP', SPOT.rinaR2, -1, 3.2),
	...say('jokoP', SPOT.jokoR2, 1, 3.0),
	...say('rina8', SPOT.rinaR2, -1, 3.0),
	{t: B('kaget').t0 + 0.25, p: [1.3, 1.45, 0.6], tg: [1.25, 1.2, -2.55], ease: (x) => 1 - Math.pow(1 - x, 4)},
	{t: B('kaget').t1, p: [1.3, 1.45, 0.5], tg: [1.25, 1.2, -2.55], ease: LIN},
	{t: B('bayang').t0 + 0.6, p: [1.55, 1.75, 3.9], tg: [1.45, 1.75, -2.55], fov: 40, ease: IOC},
	{t: B('joko6').t1, p: [1.55, 1.72, 3.7], tg: [1.45, 1.72, -2.55], fov: 40, ease: LIN},
	...say('rina9', SPOT.rinaR2, -1, 3.2),
	{t: B('tamat').t1, p: [5.0, 2.6, 11.8], tg: [0.8, 2.8, -6], fov: 40, ease: IOC},
	{t: B('cta').t1, p: [5.6, 2.9, 13.2], tg: [0.8, 2.9, -6], fov: 40, ease: LIN},
];

const pose = (k: Key): CamPose => ({p: k.p, tg: k.tg, fov: k.fov ?? 40});

/** Camera pose at story time t (plus a whisper of handheld). */
export const camPose = (t: number): CamPose => {
	let i = 0;
	while (i < KEYS.length - 1 && t >= KEYS[i + 1].t) i++;
	const a = KEYS[i];
	const b = KEYS[i + 1];
	let out = pose(a);
	if (b && !b.cut) {
		const k = (b.ease ?? IOC)(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
		out = {p: lerp3(a.p, b.p, k), tg: lerp3(a.tg, b.tg, k), fov: (a.fov ?? 40) + ((b.fov ?? 40) - (a.fov ?? 40)) * k};
	}
	const amp = 0.006;
	return {p: [out.p[0] + noise(t * 0.25, 1) * amp, out.p[1] + noise(t * 0.25, 2) * amp, out.p[2]], tg: out.tg, fov: out.fov};
};

/** Times where the picture cuts (a white blink). */
export const CUT_TIMES = KEYS.filter((k) => k.cut && k.t > 0).map((k) => k.t);

/** Project a world point with the pose: screen px + depth along the view. */
export const projector = (pose: CamPose, width: number, height: number) => {
	const cam = new THREE.PerspectiveCamera(pose.fov, width / height, 0.05, 600);
	cam.position.set(...pose.p);
	cam.lookAt(...pose.tg);
	cam.updateMatrixWorld();
	cam.updateProjectionMatrix();
	const fwd = new THREE.Vector3(...pose.tg).sub(cam.position).normalize();
	return (q: V3) => {
		const v = new THREE.Vector3(...q);
		const depth = v.clone().sub(cam.position).dot(fwd);
		v.project(cam);
		return {x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, depth};
	};
};
