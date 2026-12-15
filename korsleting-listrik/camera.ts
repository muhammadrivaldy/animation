/**
 * Camera: one key list per section (hard cuts between sections, white blink), a slow push inside each.
 * Shot 0 looks through the cut into the living room at the left wall (meja, stacked adapters, Bu Rina);
 * the loop glides back to it. Shared by the 3D scene, the pemeran and the 2D labels (same projection).
 */
import * as THREE from 'three';
import {type V3} from './kit/lib/geometry';
import {IO, type Key, lerp3, noise} from './kit/HookScene';
import {PANEL, XR} from './spots';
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

/** Shot 0: from the front-right, through the cut, onto the meja and the stacked adapters on the left wall. */
export const HOOK0: Key = {t: 0, p: [-0.35, 1.5, 1.75], tg: [-2.1, 1.1, -1.2], fov: 40};

const PC: V3 = [XR, (PANEL.y0 + PANEL.y1) / 2, (PANEL.z0 + PANEL.z1) / 2];

const CAM: Partial<Record<Sec | 'end', Key[]>> = {
	hook: [
		HOOK0,
		{t: EV.tilt0, p: [-0.6, 1.75, 1.45], tg: [-2.0, 1.6, -1.2], fov: 40, ease: LIN},
		// crane up past the plafon edge into the attic: the cable melting
		{t: SEC.hook[1], p: [-1.0, 3.65, 1.05], tg: [-1.35, 2.95, -1.0], fov: 40, ease: IO},
	],
	m1: [
		// close-up: the socket, the stacked adapters, the three appliances
		{t: SEC.m1[0], p: [-0.75, 1.55, 0.75], tg: [-2.2, 1.0, -1.2], fov: 40},
		{t: EV.heat1[0], p: [-0.95, 1.45, 0.4], tg: [-2.25, 1.05, -1.22], fov: 40, ease: LIN},
		{t: SEC.m1[1], p: [-1.3, 1.38, -0.05], tg: [-2.3, 1.15, -1.25], fov: 40, ease: IO},
	],
	s1: [
		{t: SEC.s1[0], p: [-1.3, 1.38, -0.05], tg: [-2.3, 1.15, -1.25], fov: 40},
		{t: EV.rewind[1], p: [-0.75, 1.55, 0.75], tg: [-2.2, 1.0, -1.2], fov: 40, ease: IO},
		{t: EV.ok1 - 0.3, p: [-0.85, 1.5, 0.55], tg: [-2.2, 1.0, -1.25], fov: 40, ease: LIN},
		// pull back: Mas Agus beside the meja
		{t: SEC.s1[1], p: [-0.15, 1.6, 1.55], tg: [-1.9, 1.05, -1.35], fov: 40, ease: IO},
	],
	m2: [
		// the right wall's front pier: AC up high, pompa on the floor, the cables in the wall
		{t: SEC.m2[0], p: [-1.75, 1.45, 1.75], tg: [XR, 1.3, -0.8], fov: 42},
		{t: SEC.m2[1], p: [-1.45, 1.45, 1.45], tg: [XR, 1.3, -0.8], fov: 42, ease: LIN},
	],
	s2: [
		{t: SEC.s2[0], p: [-1.75, 1.45, 1.75], tg: [XR, 1.3, -0.8], fov: 42},
		{t: SEC.s2[1], p: [-1.4, 1.4, 1.4], tg: [XR, 1.25, -0.8], fov: 42, ease: LIN},
	],
	m3: [
		// the attic above the plafon, from inside the bay between the first two trusses
		{t: SEC.m3[0], p: [0.2, 3.75, -1.65], tg: [-1.25, 2.96, -1.0], fov: 42},
		{t: EV.bite3[0], p: [0.0, 3.62, -1.6], tg: [-1.2, 2.96, -0.97], fov: 42, ease: LIN},
		{t: SEC.m3[1], p: [-0.15, 3.5, -1.55], tg: [-1.2, 2.96, -0.95], fov: 42, ease: IO},
	],
	s3: [
		{t: SEC.s3[0], p: [0.2, 3.75, -1.65], tg: [-1.25, 2.96, -1.0], fov: 42},
		{t: SEC.s3[1], p: [0.05, 3.65, -1.6], tg: [-1.25, 2.96, -1.0], fov: 42, ease: LIN},
	],
	m4: [
		{t: SEC.m4[0], p: [-0.6, 3.75, -1.7], tg: [0.75, 2.96, -1.1], fov: 42},
		{t: EV.spark4[0], p: [-0.4, 3.55, -1.65], tg: [0.75, 2.96, -1.1], fov: 42, ease: LIN},
		{t: SEC.m4[1], p: [-0.3, 3.45, -1.6], tg: [0.75, 2.97, -1.1], fov: 42, ease: IO},
	],
	s4: [
		{t: SEC.s4[0], p: [-0.55, 3.7, -1.7], tg: [0.75, 2.96, -1.1], fov: 42},
		{t: SEC.s4[1], p: [-0.35, 3.5, -1.65], tg: [0.75, 2.97, -1.1], fov: 42, ease: LIN},
	],
	m5: [
		// the panel MCB and the small cable going up to the plafon
		{t: SEC.m5[0], p: [-0.2, 2.0, 0.9], tg: [XR, 2.0, -1.0], fov: 40},
		{t: EV.hot5[0], p: [0.25, 1.85, 0.55], tg: [XR, 1.85, -1.0], fov: 40, ease: LIN},
		{t: SEC.m5[1], p: [0.9, 1.62, 0.1], tg: PC, fov: 40, ease: IO},
	],
	s5: [
		{t: SEC.s5[0], p: [0.9, 1.62, 0.1], tg: PC, fov: 40},
		{t: EV.fault5, p: [0.95, 1.6, 0.0], tg: PC, fov: 40, ease: LIN},
		// widen: the tripped socket below, the AC and pompa still on
		{t: SEC.s5[1], p: [-0.7, 1.55, 1.0], tg: [XR, 1.35, -0.8], fov: 42, ease: IO},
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
