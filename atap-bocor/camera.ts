/**
 * Camera: one key list per section (hard cuts between sections, white blink), a slow push inside each.
 * Shot 0 looks into the cut-away living room (bucket, Bu Rina) with the roof and Jefri above; the loop
 * glides back to it. Shared by the 3D scene, the pemeran and the 2D labels (same projection).
 */
import * as THREE from 'three';
import {type V3} from './kit/lib/geometry';
import {IO, type Key, WHIP, lerp3, noise} from './kit/HookScene';
import {DRIP, SRC, TALANG, tileTop} from './spots';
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

/** Shot 0: front-right, high enough to see Jefri on the roof and the bucket in the cut-away room. */
export const HOOK0: Key = {t: 0, p: [7.4, 5.0, 11.2], tg: [0.8, 2.05, -1.6], fov: 40};

const SRC_P: V3 = [SRC.x, tileTop(SRC.x), SRC.z];

const CAM: Partial<Record<Sec | 'end', Key[]>> = {
	hook: [
		HOOK0,
		{t: 1.9, p: [6.6, 4.5, 9.8], tg: [1.0, 2.05, -1.5], fov: 40, ease: LIN},
		{t: EV.bocor, p: [4.0, 2.0, 4.9], tg: [1.4, 0.85, -0.9], fov: 40, ease: IO},
		{t: SEC.hook[1], p: [3.8, 1.85, 4.5], tg: [1.45, 0.8, -0.9], fov: 40, ease: LIN},
	],
	m1: [
		// the cut face of the roof, x-ray: drip → usuk → the real source
		{t: SEC.m1[0], p: [2.4, 2.7, 4.6], tg: [1.85, 2.75, -0.56], fov: 40},
		{t: EV.path[0], p: [2.1, 3.15, 4.9], tg: [1.65, 3.1, -0.56], fov: 40, ease: IO},
		{t: SEC.m1[1], p: [1.82, 3.4, 5.1], tg: [1.45, 3.33, -0.56], fov: 40, ease: IO},
	],
	s1: [
		{t: SEC.s1[0], p: [2.6, 3.0, 3.4], tg: [DRIP.x - 0.1, 3.1, DRIP.z], fov: 40},
		{t: EV.trace[1], p: [2.0, 4.2, 3.3], tg: [SRC.x + 0.35, 3.8, SRC.z], fov: 40, ease: IO},
		{t: EV.fix1[0], p: [2.0, 5.3, 1.7], tg: [SRC_P[0], SRC_P[1] - 0.15, SRC_P[2] - 0.3], fov: 38, ease: IO},
		{t: SEC.s1[1], p: [1.9, 5.1, 1.5], tg: [SRC_P[0], SRC_P[1] - 0.15, SRC_P[2] - 0.3], fov: 38, ease: LIN},
	],
	m2: [
		{t: SEC.m2[0], p: [3.7, 5.6, 0.6], tg: [1.75, 3.9, -1.6], fov: 38},
		{t: SEC.m2[1], p: [3.3, 5.3, 0.2], tg: [1.75, 3.9, -1.6], fov: 38, ease: LIN},
	],
	s2: [
		{t: SEC.s2[0], p: [3.5, 5.5, 0.4], tg: [1.75, 3.9, -1.6], fov: 38},
		{t: SEC.s2[1], p: [3.2, 5.2, 0.0], tg: [1.75, 3.9, -1.6], fov: 38, ease: LIN},
	],
	m3: [
		// the teras samping's profile on the cut face
		{t: SEC.m3[0], p: [3.5, 2.5, 4.4], tg: [3.25, 2.2, -0.5], fov: 40},
		{t: SEC.m3[1], p: [3.45, 2.45, 4.0], tg: [3.25, 2.2, -0.5], fov: 40, ease: LIN},
	],
	s3: [
		{t: SEC.s3[0], p: [3.5, 2.4, 4.4], tg: [3.25, 2.05, -0.5], fov: 40},
		{t: SEC.s3[1], p: [3.45, 2.35, 4.0], tg: [3.25, 2.0, -0.5], fov: 40, ease: LIN},
	],
	m4: [
		{t: SEC.m4[0], p: [1.9, 6.0, 1.6], tg: [0.05, 4.75, -1.0], fov: 38},
		{t: SEC.m4[1], p: [1.6, 5.8, 1.2], tg: [0.05, 4.75, -1.0], fov: 38, ease: LIN},
	],
	s4: [
		{t: SEC.s4[0], p: [1.8, 5.9, 1.4], tg: [0.05, 4.75, -1.2], fov: 38},
		{t: SEC.s4[1], p: [1.9, 6.1, 0.2], tg: [0.05, 4.75, -2.2], fov: 38, ease: LIN},
	],
	m5: [
		// the wall junction on the cut, from inside-left so the inner face of the wall shows too
		{t: SEC.m5[0], p: [3.6, 2.9, 3.4], tg: [2.7, 2.7, -0.5], fov: 40},
		{t: EV.rembes[0] - 0.2, p: [3.3, 2.85, 3.0], tg: [2.65, 2.7, -0.5], fov: 40, ease: LIN},
		{t: EV.rembes[0] + 0.4, p: [1.0, 2.4, 3.2], tg: [2.2, 2.3, -0.7], fov: 40, ease: IO},
		{t: SEC.m5[1], p: [0.95, 2.35, 2.9], tg: [2.2, 2.3, -0.7], fov: 40, ease: LIN},
	],
	s5: [
		{t: SEC.s5[0], p: [3.6, 2.9, 3.3], tg: [2.75, 2.72, -0.5], fov: 38},
		{t: SEC.s5[1], p: [3.4, 2.85, 2.9], tg: [2.75, 2.72, -0.6], fov: 38, ease: LIN},
	],
	m6: [
		{t: SEC.m6[0], p: [4.6, 3.3, 2.7], tg: [2.9, 2.7, -0.6], fov: 40},
		{t: SEC.m6[1], p: [4.3, 3.2, 2.3], tg: [2.9, 2.7, -0.6], fov: 40, ease: LIN},
	],
	s6: [
		{t: SEC.s6[0], p: [7.6, 3.3, 3.2], tg: [(TALANG.x0 + TALANG.x1) / 2, 2.0, -1.6], fov: 40},
		{t: EV.flow6[0], p: [7.3, 3.2, 2.8], tg: [(TALANG.x0 + TALANG.x1) / 2, 2.0, -1.8], fov: 40, ease: LIN},
		{t: SEC.s6[1], p: [7.8, 3.4, 1.0], tg: [(TALANG.x0 + TALANG.x1) / 2, 1.7, -4.4], fov: 40, ease: IO},
	],
	end: [
		{t: SEC.recap[0], p: [4.4, 2.6, 5.4], tg: [1.0, 1.8, -1.2], fov: 40},
		{t: SEC.cta[0], p: [5.2, 3.8, 6.6], tg: [1.1, 2.5, -1.2], fov: 40, ease: LIN},
		{t: SEC.back[0], p: [6.0, 5.2, 8.2], tg: [1.2, 2.9, -1.2], fov: 40, ease: LIN},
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
