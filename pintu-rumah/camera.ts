/**
 * Camera: one key list per section (hard cuts between sections, white blink), a slow push inside each.
 * Shot 0 looks at Mas Bima's house at night from the front-right, through the cut into the living room and at the
 * front door in the right wall; the loop glides back to it. Shared by the 3D scene, the pemeran and the 2D labels.
 */
import * as THREE from 'three';
import {type V3} from './kit/lib/geometry';
import {IO, type Key, lerp3, noise} from './kit/HookScene';
import {AULA_X, EXIT} from './spots';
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

/** Shot 0: front-right of the house at night, through the cut into the living room, the front door on the right. */
export const HOOK0: Key = {t: 0, p: [3.4, 2.3, 6.4], tg: [1.3, 1.1, -2.3], fov: 42};

const AX = AULA_X;
const EZ = EXIT.zc;
/** Outside the house door, a little off its front (the door reads square on). */
const DOOR_OUT: Key = {t: 0, p: [6.4, 1.7, 1.8], tg: [2.6, 1.1, -1.7], fov: 40};
const DOOR_IN: Key = {t: 0, p: [0.15, 2.25, -6.0], tg: [2.2, 0.8, -1.9], fov: 42};
const HALL: Key = {t: 0, p: [AX + 7.2, 5.4, 6.0], tg: [AX + 1.0, 1.0, -6.0], fov: 42};
const EXIT_IN: Key = {t: 0, p: [AX + 3.4, 3.4, 3.4], tg: [AX + 5.2, 0.9, EZ - 0.6], fov: 42};
const at = (k: Key, t: number, ease?: (x: number) => number): Key => ({...k, t, ease});

const CAM: Partial<Record<Sec | 'end', Key[]>> = {
	hook: [
		HOOK0,
		// push in through the cut onto the door from inside while Bima turns the key
		{t: EV.lock0[0] - 0.5, p: [-0.3, 1.75, 1.6], tg: [2.1, 1.0, -2.3], fov: 40, ease: IO},
		{t: EV.dawn[0], p: [-0.1, 1.7, 1.3], tg: [2.15, 1.0, -2.3], fov: 40, ease: LIN},
		// dawn: swing round outside onto the robbed door
		{t: EV.robbed, p: [6.0, 1.6, 2.4], tg: [2.7, 1.0, -1.7], fov: 42, ease: IO},
		{t: SEC.hook[1], p: [5.8, 1.55, 2.15], tg: [2.7, 1.0, -1.75], fov: 42, ease: LIN},
	],
	m1: [
		at(DOOR_OUT, SEC.m1[0]),
		{t: EV.hinge1[0], p: [6.0, 1.65, 1.4], tg: [2.6, 1.1, -1.75], fov: 40, ease: LIN},
		// the hinge side, from beyond the lock edge: hinges in front, the maling behind them
		{t: EV.hinge1[0] + 1.0, p: [5.6, 1.7, -4.0], tg: [2.95, 1.15, -1.2], fov: 36, ease: IO},
		{t: EV.pins1[1], p: [5.4, 1.65, -3.8], tg: [2.95, 1.15, -1.2], fov: 36, ease: LIN},
		// pull back for the lift-out
		{t: EV.lift1[1], p: [6.4, 1.7, 0.8], tg: [2.6, 1.0, -1.8], fov: 40, ease: IO},
		// round to the lock edge: the deadbolt still in its strike
		{t: EV.bolt1[0] + 0.9, p: [4.4, 1.35, -3.6], tg: [2.5, 0.98, -2.2], fov: 38, ease: IO},
		{t: SEC.m1[1], p: [4.25, 1.32, -3.45], tg: [2.5, 0.98, -2.2], fov: 38, ease: LIN},
	],
	s1: [
		{t: SEC.s1[0], p: [4.25, 1.32, -3.45], tg: [2.5, 0.98, -2.2], fov: 38},
		{t: EV.rewind1[1], p: DOOR_OUT.p, tg: DOOR_OUT.tg, fov: 40, ease: IO},
		// inside, high: the leaf swings in over the green arc
		{t: EV.swing1[0] - 0.3, p: DOOR_IN.p, tg: DOOR_IN.tg, fov: 42, ease: IO},
		{t: EV.hingeIn[0], p: [0.3, 2.2, -5.7], tg: [2.2, 0.8, -1.9], fov: 42, ease: LIN},
		// the hinges, now inside
		{t: EV.hingeIn[0] + 0.9, p: [1.1, 1.5, -3.5], tg: [2.4, 1.15, -1.5], fov: 40, ease: IO},
		{t: EV.nope1 - 0.1, p: [1.15, 1.48, -3.4], tg: [2.4, 1.15, -1.5], fov: 40, ease: LIN},
		// outside again: a flat face, nothing to work on
		{t: EV.nope1 + 0.7, p: [5.6, 1.6, 1.3], tg: [2.6, 1.05, -1.8], fov: 42, ease: IO},
		{t: SEC.s1[1], p: [5.9, 1.7, 1.7], tg: [2.6, 1.05, -1.75], fov: 42, ease: LIN},
	],
	m2: [
		// macro: the top hinge from outside
		{t: SEC.m2[0], p: [3.05, 2.05, -0.95], tg: [2.5, 1.97, -1.45], fov: 36},
		{t: SEC.m2[1], p: [2.95, 2.03, -1.05], tg: [2.5, 1.99, -1.45], fov: 36, ease: LIN},
	],
	s2: [
		{t: SEC.s2[0], p: [3.05, 2.05, -0.95], tg: [2.5, 1.97, -1.45], fov: 36},
		// the leaf opens: the hinge edge with its two bolts faces us
		// x-ray: the hinge bolts sit in the jamb, the pins come out, the bolts still hold
		{t: EV.open2[0], p: [3.45, 1.15, -0.55], tg: [2.5, 1.0, -1.5], fov: 38, ease: IO},
		{t: EV.pins2[0], p: [3.55, 1.25, -0.45], tg: [2.5, 1.05, -1.5], fov: 38, ease: LIN},
		{t: EV.try2[0], p: [6.2, 1.7, 1.2], tg: [2.6, 1.05, -1.8], fov: 40, ease: IO},
		{t: SEC.s2[1], p: [6.4, 1.75, 1.45], tg: [2.6, 1.05, -1.8], fov: 40, ease: LIN},
	],
	m3: [
		// establishing: the aula with janur, guests inside through the cut
		{t: SEC.m3[0], p: [AX + 17, 6.6, 12.5], tg: [AX + 1.5, 1.8, -5.5], fov: 42},
		{t: EV.fire - 0.4, p: [AX + 13, 6.0, 9.5], tg: [AX + 0.5, 1.6, -6.0], fov: 42, ease: LIN},
		// inside, high: the fire at the pelaminan, the crowd turns to the exit
		{t: EV.fire, p: HALL.p, tg: HALL.tg, fov: 42, ease: IO},
		{t: EV.rush[1] - 0.6, p: [AX + 6.0, 4.6, 4.6], tg: [AX + 3.0, 1.0, -4.5], fov: 42, ease: LIN},
		// at the exit: the door opens inwards and the crush shuts it
		{t: EV.pull3[0], p: EXIT_IN.p, tg: EXIT_IN.tg, fov: 42, ease: IO},
		{t: SEC.m3[1], p: [AX + 3.8, 3.1, 2.8], tg: [AX + 5.3, 0.9, EZ - 0.4], fov: 42, ease: LIN},
	],
	s3: [
		{t: SEC.s3[0], p: [AX + 3.8, 3.1, 2.8], tg: [AX + 5.3, 0.9, EZ - 0.4], fov: 42},
		{t: EV.rewind3[1], p: EXIT_IN.p, tg: EXIT_IN.tg, fov: 42, ease: IO},
		{t: EV.bar3[0], p: [AX + 3.9, 2.6, 1.6], tg: [AX + 5.5, 0.95, EZ - 0.2], fov: 40, ease: LIN},
		// the panic bar
		{t: EV.bar3[0] + 0.8, p: [AX + 4.3, 2.3, -1.4], tg: [AX + 5.85, 1.0, EZ - 0.3], fov: 40, ease: IO},
		{t: EV.push3, p: [AX + 4.2, 2.35, -1.25], tg: [AX + 5.8, 1.0, EZ - 0.3], fov: 40, ease: LIN},
		// wide: everyone streams out into the yard
		{t: EV.push3 + 1.0, p: [AX + 13.5, 4.8, 7.5], tg: [AX + 6.5, 0.9, -4.0], fov: 42, ease: IO},
		{t: SEC.s3[1], p: [AX + 14.5, 5.0, 8.3], tg: [AX + 6.8, 0.9, -4.2], fov: 42, ease: LIN},
	],
	end: [
		{t: SEC.recap[0], p: [6.2, 2.4, 5.0], tg: [1.0, 1.2, -2.4], fov: 42},
		{t: SEC.cta[0], p: [6.6, 2.6, 5.6], tg: [1.0, 1.3, -2.4], fov: 42, ease: LIN},
		{t: SEC.back[0], p: [6.8, 2.7, 5.9], tg: [1.0, 1.3, -2.4], fov: 42, ease: LIN},
		{t: SEC.back[1], p: HOOK0.p, tg: HOOK0.tg, fov: HOOK0.fov, ease: IO},
	],
};

/** Camera pose at story time t (section path, a whisper of handheld, a shake on the crush). */
export const camPose = (t: number): CamPose => {
	const s = secAt(t);
	const keys = s === 'recap' || s === 'cta' || s === 'back' ? CAM.end! : CAM[s]!;
	const pose = sample(keys, t);
	const crush = s === 'm3' && t >= EV.crush[0] && t < EV.shut3 + 0.6 ? 0.012 : 0;
	const a = 0.003 + crush;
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
