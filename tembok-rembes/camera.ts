/**
 * Camera: one key list per section (hard cuts between sections, white blink), a slow push inside each.
 * Shot 0 looks through the cut into the living room at the left wall (lemari, damp band, Bu Rina); the
 * loop glides back to it. Shared by the 3D scene, the pemeran and the 2D labels (same projection).
 */
import * as THREE from 'three';
import {type V3} from './kit/lib/geometry';
import {IO, type Key, WHIP, lerp3, noise} from './kit/HookScene';
import {CRACK_Y, JOINT, METER, SINK, XI, XO} from './spots';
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

/** Shot 0: from the front-right, through the cut, onto the inner left wall (lemari, damp, mould). */
export const HOOK0: Key = {t: 0, p: [0.9, 1.7, 2.3], tg: [-2.2, 0.95, -2.0], fov: 40};

const CAM: Partial<Record<Sec | 'end', Key[]>> = {
	hook: [
		HOOK0,
		{t: EV.blister[0], p: [0.45, 1.55, 1.75], tg: [-2.3, 0.85, -1.95], fov: 40, ease: LIN},
		{t: SEC.hook[1], p: [0.05, 1.4, 1.3], tg: [-2.35, 0.8, -1.9], fov: 40, ease: IO},
	],
	m1: [
		// the cut through the wall base: soil, sloof, bata; the water climbs
		{t: SEC.m1[0], p: [-1.8, 0.5, 1.35], tg: [-2.42, 0.32, -0.25], fov: 38},
		{t: EV.rise[1], p: [-1.65, 0.85, 1.55], tg: [-2.42, 0.6, -0.3], fov: 38, ease: IO},
		{t: SEC.m1[1], p: [-1.55, 0.9, 1.65], tg: [-2.4, 0.6, -0.35], fov: 38, ease: LIN},
	],
	s1: [
		{t: SEC.s1[0], p: [-1.65, 0.85, 1.55], tg: [-2.42, 0.6, -0.3], fov: 38},
		{t: EV.rewind[1], p: [-1.8, 0.5, 1.35], tg: [-2.42, 0.32, -0.25], fov: 38, ease: IO},
		{t: EV.tape1[0], p: [-1.55, 0.65, 1.6], tg: [-2.38, 0.33, -0.5], fov: 38, ease: IO},
		{t: SEC.s1[1], p: [-1.45, 0.75, 1.75], tg: [-2.36, 0.35, -0.6], fov: 38, ease: LIN},
	],
	m2: [
		// the wastafel and the wet patch; then the x-ray to the pipe joint
		{t: SEC.m2[0], p: [-0.35, 1.25, 1.35], tg: [XI, 0.75, SINK.z - 0.1], fov: 40},
		{t: EV.xray2[0], p: [-0.6, 1.1, 1.05], tg: [XI, 0.7, SINK.z - 0.1], fov: 40, ease: LIN},
		{t: SEC.m2[1], p: [-0.9, 0.95, 0.8], tg: [XI, JOINT[1] + 0.08, SINK.z], fov: 40, ease: IO},
	],
	s2: [
		{t: SEC.s2[0], p: [-0.85, 1.5, 0.9], tg: [XI + 0.1, SINK.y + 0.12, SINK.z], fov: 40},
		{t: EV.keran[1], p: [-0.95, 1.45, 0.8], tg: [XI + 0.1, SINK.y + 0.12, SINK.z], fov: 40, ease: LIN},
		{t: EV.meter[0] + 0.35, p: [METER[0] - 0.75, METER[1] + 0.95, METER[2] + 1.35], tg: [METER[0] + 0.1, METER[1], METER[2]], fov: 40, ease: WHIP},
		{t: EV.meter[1], p: [METER[0] - 0.7, METER[1] + 0.9, METER[2] + 1.25], tg: [METER[0] + 0.1, METER[1], METER[2]], fov: 40, ease: LIN},
		{t: EV.bongkar[0] + 0.3, p: [-1.0, 1.0, 1.05], tg: [XI, 0.6, SINK.z], fov: 40, ease: WHIP},
		{t: SEC.s2[1], p: [-1.05, 1.0, 0.95], tg: [XI, 0.6, SINK.z], fov: 40, ease: LIN},
	],
	m3: [
		// the back wall's left panel, from inside the room (furniture moved out for the repaint)
		{t: SEC.m3[0], p: [0.35, 1.6, -0.9], tg: [-0.6, 1.65, -5.95], fov: 40},
		{t: EV.bubble3[0], p: [0.2, 1.62, -1.4], tg: [-0.75, 1.7, -5.95], fov: 40, ease: LIN},
		{t: SEC.m3[1], p: [-0.2, 1.65, -2.3], tg: [-0.95, 1.8, -5.95], fov: 40, ease: IO},
	],
	s3: [
		{t: SEC.s3[0], p: [0.35, 1.6, -0.9], tg: [-0.6, 1.65, -5.95], fov: 40},
		{t: SEC.s3[1], p: [0.2, 1.62, -1.5], tg: [-0.7, 1.7, -5.95], fov: 40, ease: LIN},
	],
	m4: [
		// outside, front-left, above the banana: the outer face and the wall in section
		{t: SEC.m4[0], p: [-4.5, 2.45, 2.6], tg: [XO, 1.75, -0.6], fov: 40},
		{t: EV.leak4[0], p: [-4.2, 2.3, 2.2], tg: [XO, 1.75, -0.55], fov: 40, ease: LIN},
		{t: SEC.m4[1], p: [-3.5, 2.0, 1.6], tg: [XO + 0.05, CRACK_Y + 0.1, -0.25], fov: 38, ease: IO},
	],
	s4: [
		{t: SEC.s4[0], p: [-4.3, 2.35, 2.3], tg: [XO, 1.75, -0.55], fov: 40},
		{t: SEC.s4[1], p: [-4.1, 2.3, 2.1], tg: [XO, 1.75, -0.55], fov: 40, ease: LIN},
	],
	m5: [
		{t: SEC.m5[0], p: [-3.9, 3.4, 3.3], tg: [XO, 1.35, -1.2], fov: 40},
		{t: EV.through[0], p: [-3.75, 3.1, 2.9], tg: [XO, 1.35, -1.0], fov: 40, ease: LIN},
		{t: SEC.m5[1], p: [-3.35, 1.7, 1.45], tg: [XO + 0.07, 1.4, -0.1], fov: 38, ease: IO},
	],
	s5: [
		{t: SEC.s5[0], p: [-3.9, 3.4, 3.3], tg: [XO, 1.35, -1.2], fov: 40},
		{t: EV.runoff[0], p: [-3.75, 3.1, 2.9], tg: [XO, 1.35, -1.0], fov: 40, ease: LIN},
		{t: SEC.s5[1], p: [-3.45, 1.75, 1.5], tg: [XO + 0.07, 1.4, -0.1], fov: 38, ease: IO},
	],
	end: [
		{t: SEC.recap[0], p: [1.6, 2.1, 3.6], tg: [-1.6, 1.15, -2.2], fov: 40},
		{t: SEC.cta[0], p: [2.2, 2.6, 4.6], tg: [-1.4, 1.3, -2.2], fov: 40, ease: LIN},
		{t: SEC.back[0], p: [2.4, 2.8, 5.0], tg: [-1.4, 1.3, -2.2], fov: 40, ease: LIN},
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
