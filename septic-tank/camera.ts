/**
 * Camera: one key list per section (hard cuts between sections, white blink), a slow move inside each.
 * Shot 0 is the glass under the keran by the well; the hook dives into the section (tank + well), and the
 * loop glides back to the glass. Shared by the 3D scene, the pemeran and the 2D labels (same projection).
 */
import * as THREE from 'three';
import {type V3} from './kit/lib/geometry';
import {IO, type Key, lerp3, noise} from './kit/HookScene';
import {EV, SEC, type Sec, secAt} from './story';

const LIN = (x: number) => x;
export type CamPose = {p: V3; tg: V3; fov: number};

const sample = (keys: Key[], t: number): CamPose => {
	let i = 0;
	while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
	const a = keys[i];
	const b = keys[i + 1];
	const k = (b.ease ?? IO)(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
	return {p: lerp3(a.p, b.p, k), tg: lerp3(a.tg, b.tg, k), fov: a.fov + (b.fov - a.fov) * k};
};

/** Shot 0: the glass under the keran, the pompa and the well lip behind. */
export const HOOK0: Key = {t: 0, p: [4.72, 0.36, 0.78], tg: [5.0, 0.2, -0.15], fov: 40};
/** The section through the front tank and the well (hook end, M1). */
const SEC_FRONT: Key = {t: 0, p: [5.05, -0.7, 10.5], tg: [5.05, -1.75, 0], fov: 40};
/** The section through the left-yard tank. */
const SEC_SIDE: Key = {t: 0, p: [-4.8, -0.7, 10], tg: [-4.8, -1.6, 0], fov: 40};
/** Tank + bathroom together. */
const TANK_BATH: Key = {t: 0, p: [-3.2, 0.6, 11.2], tg: [-3.2, -0.37, 0], fov: 40};
const at = (k: Key, t: number, ease?: (x: number) => number): Key => ({...k, t, ease});

const CAM: Partial<Record<Sec | 'end', Key[]>> = {
	hook: [
		HOOK0,
		{t: EV.dive0[0], p: [4.76, 0.34, 0.68], tg: [5.0, 0.2, -0.15], fov: 40, ease: LIN},
		at(SEC_FRONT, EV.dive0[1], IO),
		{t: SEC.hook[1], p: [5.05, -0.75, 10.2], tg: [5.05, -1.8, 0], fov: 40, ease: LIN},
	],
	m1: [
		at(SEC_FRONT, SEC.m1[0]),
		{t: SEC.m1[1], p: [5.1, -0.85, 9.6], tg: [5.1, -1.85, 0], fov: 40, ease: LIN},
	],
	s1: [
		{t: SEC.s1[0], p: [5.1, -0.85, 9.6], tg: [5.1, -1.85, 0], fov: 40},
		at(SEC_FRONT, EV.rewind1[1], IO),
		// pull back to show the whole lot: well on the right, the tank moving to the left yard
		{t: EV.tape1[0], p: [0.65, 0.9, 33], tg: [0.65, -0.15, 0], fov: 40, ease: IO},
		{t: SEC.s1[1], p: [0.65, 0.9, 32.4], tg: [0.65, -0.15, 0], fov: 40, ease: LIN},
	],
	m2: [at(SEC_SIDE, SEC.m2[0]), {t: SEC.m2[1], p: [-4.8, -0.8, 9.4], tg: [-4.8, -1.7, 0], fov: 40, ease: LIN}],
	s2: [
		{t: SEC.s2[0], p: [-4.8, -0.8, 9.4], tg: [-4.8, -1.7, 0], fov: 40},
		{t: EV.rewind2[1], p: [-5.0, -0.5, 8.6], tg: [-5.0, -1.4, 0], fov: 40, ease: IO},
		{t: SEC.s2[1], p: [-5.0, -0.5, 8.2], tg: [-5.0, -1.4, 0], fov: 40, ease: LIN},
	],
	m3: [
		at(TANK_BATH, SEC.m3[0]),
		// push in to the kloset on "WC bau", back out for the lid on "meledak"
		{t: EV.smell3[0], p: [-3.1, 0.6, 10.6], tg: [-3.1, -0.35, 0], fov: 40, ease: LIN},
		{t: EV.smell3[0] + 0.7, p: [-1.7, 1.25, 5.0], tg: [-1.7, 0.75, -0.6], fov: 40, ease: IO},
		{t: EV.smell3[1], p: [-1.75, 1.2, 5.2], tg: [-1.75, 0.7, -0.6], fov: 40, ease: LIN},
		// back out to the tank before its lid jumps on "meledak"
		{t: EV.boom3 - 0.1, p: [-3.8, 0.2, 8.6], tg: [-4.1, -0.45, 0], fov: 40, ease: IO},
		{t: SEC.m3[1], p: [-3.7, 0.25, 9.2], tg: [-3.9, -0.5, 0], fov: 40, ease: LIN},
	],
	s3: [
		{t: SEC.s3[0], p: [-3.7, 0.25, 9.2], tg: [-3.9, -0.5, 0], fov: 40},
		// follow the vent up the wall and past the eave
		{t: EV.vent3[0] + 0.6, p: [-3.6, 0.6, 9.6], tg: [-3.7, -0.1, 0], fov: 40, ease: IO},
		{t: EV.vent3[1], p: [-3.3, 2.7, 10.6], tg: [-3.3, 1.9, -0.3], fov: 40, ease: IO},
		{t: SEC.s3[1], p: [-3.3, 2.8, 11.2], tg: [-3.3, 1.95, -0.3], fov: 40, ease: LIN},
	],
	m4: [at(TANK_BATH, SEC.m4[0]), {t: SEC.m4[1], p: [-3.1, 0.5, 10.4], tg: [-3.1, -0.4, 0], fov: 40, ease: LIN}],
	s4: [
		{t: SEC.s4[0], p: [-4.2, 0.6, 9.8], tg: [-4.2, -0.2, 0], fov: 40},
		{t: SEC.s4[1], p: [-4.25, 0.5, 9.3], tg: [-4.25, -0.28, 0], fov: 40, ease: LIN},
	],
	end: [
		{t: SEC.recap[0], p: [7.2, 3.2, 10.5], tg: [1.8, 0.4, -2.4], fov: 40},
		{t: SEC.cta[0], p: [8.0, 3.8, 12.0], tg: [1.8, 0.6, -2.4], fov: 40, ease: LIN},
		{t: SEC.back[0], p: [8.2, 4.0, 12.4], tg: [1.8, 0.6, -2.4], fov: 40, ease: LIN},
		{t: SEC.back[1], p: HOOK0.p, tg: HOOK0.tg, fov: HOOK0.fov, ease: IO},
	],
};

/** Camera pose at story time t (section path plus a whisper of handheld). */
export const camPose = (t: number): CamPose => {
	const s = secAt(t);
	const keys = s === 'recap' || s === 'cta' || s === 'back' ? CAM.end! : CAM[s]!;
	const pose = sample(keys, t);
	const a = 0.003;
	return {p: [pose.p[0] + noise(t * 0.25, 1) * a, pose.p[1] + noise(t * 0.25, 2) * a, pose.p[2]], tg: pose.tg, fov: pose.fov};
};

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
