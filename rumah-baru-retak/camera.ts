/**
 * Camera: one key list per section (hard cuts between sections, white blink), a slow push inside each.
 * Shot 0 is the finished house from the street; the loop glides back to it.
 * Shared by the 3D scene and the pemeran (Cast projects their world spots with the same pose).
 */
import {Easing} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {IO, type Key, WHIP, lerp3, noise} from './kit/HookScene';
import {HEBEL, K, SPLICE} from './spots';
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

/** Shot 0: the house from the street, 3/4 front-right. The loop ends here. */
export const HOOK0: Key = {t: 0, p: [9.6, 4.6, 13.8], tg: [0.1, 2.9, -3.0], fov: 36};

const {cx, cz} = K;
const COL: V3 = [cx, SPLICE.y, cz];

const CAM: Partial<Record<Sec | 'end', Key[]>> = {
	hook: [
		HOOK0,
		{t: 1.6, p: [8.2, 3.6, 10.6], tg: [0.6, 2.2, -2.8], fov: 35},
		{t: SEC.hook[1], p: [6.4, 2.8, 7.6], tg: [1.0, 1.7, -2.6], fov: 34, ease: LIN},
	],
	m1: [
		// ◀◀ pull back while the roof peels off, then the site: wide, then into the splice
		{t: SEC.m1[0], p: [6.4, 2.8, 7.6], tg: [1.0, 1.7, -2.6], fov: 34},
		{t: EV.site, p: [7.8, 4.6, 10.0], tg: [0.8, 1.9, -3.0], fov: 38, ease: Easing.out(Easing.cubic)},
		{t: EV.site + 0.01, p: [6.6, 3.2, 6.8], tg: [2.0, 1.2, -1.6], fov: 38},
		{t: EV.splice - 0.2, p: [5.6, 2.6, 5.2], tg: [2.2, 1.25, -1.0], fov: 38, ease: LIN},
		{t: EV.short, p: [4.05, 1.75, 2.7], tg: COL, fov: 36, ease: WHIP},
		{t: SEC.m1[1], p: [3.9, 1.7, 2.55], tg: COL, fov: 36, ease: LIN},
	],
	s1: [
		{t: SEC.s1[0], p: [3.95, 1.7, 2.6], tg: COL, fov: 35},
		{t: SEC.s1[1], p: [3.7, 1.6, 2.35], tg: [cx, SPLICE.y - 0.02, cz], fov: 35, ease: LIN},
	],
	m2: [
		{t: SEC.m2[0], p: [4.3, 2.2, 3.2], tg: [cx, 1.35, cz], fov: 38},
		{t: EV.rust[0] - 0.3, p: [4.1, 2.0, 2.9], tg: [cx, 1.3, cz], fov: 38, ease: LIN},
		{t: EV.rust[0] + 0.3, p: [4.5, 1.7, 1.5], tg: [cx + 0.05, 1.35, cz], fov: 36, ease: IO},
		{t: SEC.m2[1], p: [4.4, 1.65, 1.4], tg: [cx + 0.05, 1.35, cz], fov: 36, ease: LIN},
	],
	s2: [
		{t: SEC.s2[0], p: [3.95, 1.75, 2.6], tg: [cx, 1.3, cz], fov: 35},
		{t: SEC.s2[1], p: [3.7, 1.65, 2.35], tg: [cx, 1.28, cz], fov: 35, ease: LIN},
	],
	m3: [
		// low, close: the bottom of the bekisting, then up as the pour rises
		{t: SEC.m3[0], p: [3.5, 0.6, 1.55], tg: [cx, 0.1, cz], fov: 34},
		{t: EV.pour3[0], p: [3.4, 0.55, 1.4], tg: [cx, 0.1, cz], fov: 34, ease: LIN},
		{t: EV.pour3[1], p: [3.6, 1.5, 2.1], tg: [cx, 0.8, cz], fov: 36, ease: IO},
		{t: SEC.m3[1], p: [3.5, 1.3, 1.9], tg: [cx, 0.5, cz], fov: 36, ease: LIN},
	],
	s3: [
		// medium: Bu Rina beside the column with her phone
		{t: SEC.s3[0], p: [4.9, 1.45, 3.0], tg: [2.75, 0.85, -0.45], fov: 38},
		{t: EV.pour[0], p: [4.7, 1.4, 2.8], tg: [2.75, 0.85, -0.45], fov: 38, ease: LIN},
		{t: SEC.s3[1], p: [4.9, 2.2, 3.6], tg: [cx, 1.3, -0.3], fov: 38, ease: IO},
	],
	m4: [
		{t: SEC.m4[0], p: [5.0, 2.2, 3.9], tg: [cx, 1.45, -0.4], fov: 36},
		{t: EV.shrink[0] - 0.2, p: [4.7, 2.0, 3.4], tg: [cx, 1.45, -0.3], fov: 36, ease: LIN},
		{t: EV.shrink[0] + 0.4, p: [3.95, 1.85, 2.45], tg: [cx + 0.03, 1.5, cz], fov: 34, ease: IO},
		{t: SEC.m4[1], p: [3.85, 1.8, 2.35], tg: [cx + 0.03, 1.5, cz], fov: 34, ease: LIN},
	],
	s4: [
		{t: SEC.s4[0], p: [4.7, 2.3, 3.4], tg: [cx, 1.55, -0.4], fov: 36},
		{t: SEC.s4[1], p: [4.3, 2.0, 2.9], tg: [cx, 1.45, -0.35], fov: 36, ease: LIN},
	],
	m5: [
		{t: SEC.m5[0], p: [5.6, 1.9, 2.6], tg: [cx, 1.3, -0.9], fov: 38},
		{t: SEC.m5[1], p: [5.0, 1.75, 2.0], tg: [cx, 1.3, -0.8], fov: 38, ease: LIN},
	],
	s5: [
		{t: SEC.s5[0], p: [5.2, 1.8, 2.1], tg: [HEBEL.x, 1.3, -0.75], fov: 38},
		{t: EV.shake2[0] - 0.4, p: [4.7, 1.7, 1.6], tg: [HEBEL.x, 1.3, -0.75], fov: 38, ease: LIN},
		{t: SEC.s5[1], p: [5.2, 1.9, 2.2], tg: [HEBEL.x, 1.4, -0.8], fov: 38, ease: IO},
	],
	m6: [
		// the section under the floor, from the front, a little above floor level
		{t: SEC.m6[0], p: [0.4, 1.3, 3.3], tg: [0.2, -0.32, -0.9], fov: 38},
		{t: SEC.m6[1], p: [0.3, 1.15, 2.9], tg: [0.2, -0.32, -0.9], fov: 38, ease: LIN},
	],
	s6: [
		{t: SEC.s6[0], p: [0.4, 1.3, 3.3], tg: [0.2, -0.32, -0.9], fov: 38},
		{t: SEC.s6[1], p: [0.3, 1.15, 2.9], tg: [0.2, -0.32, -0.9], fov: 38, ease: LIN},
	],
	end: [
		{t: SEC.recap[0], p: [6.0, 3.6, 11.0], tg: [0.1, 2.4, -3.0], fov: 38},
		{t: SEC.cta[0], p: [8.2, 4.2, 12.6], tg: [0.1, 2.7, -3.0], fov: 36, ease: LIN},
		{t: SEC.back[0], p: [10.4, 5.0, 15.0], tg: [0.1, 2.9, -3.0], fov: 36, ease: LIN},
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
