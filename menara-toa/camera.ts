/**
 * Camera: one key list per section, hard cuts between sections, plus impact shake.
 * Shared by the 3D scene and the pemeran (Cast projects their world positions with the same pose).
 */
import {type V3} from './kit/lib/geometry';
import {IO, type Key, WHIP, lerp3, noise} from './kit/HookScene';
import {HU, MX} from './Menara';
import {EV, SEC, secAt} from './story';

const LIN = (x: number) => x;

export type CamPose = {p: V3; tg: V3; fov: number};

const sample = (keys: Key[], t: number) => {
	let i = 0;
	while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
	const a = keys[i];
	const b = keys[i + 1];
	const raw = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
	const k = (b.ease ?? IO)(raw);
	return {p: lerp3(a.p, b.p, k), tg: lerp3(a.tg, b.tg, k), fov: a.fov + (b.fov - a.fov) * k};
};

export const HOOK0: Key = {t: 0, p: [8.4, 2.3, 23.2], tg: [-0.6, 5.8, -3.0], fov: 42};
const CAM: Record<string, Key[]> = {
	hook: [HOOK0, {t: SEC.hook[1], p: [7.8, 2.2, 21.6], tg: [-0.2, 5.8, -2.8], fov: 42, ease: LIN}],
	m1: [
		{t: 5.0, p: [6.4, 6.0, 17.5], tg: [MX, 5.6, -0.6], fov: 40},
		{t: 7.2, p: [6.0, 5.4, 16.2], tg: [MX, 5.2, -0.6], fov: 40, ease: LIN},
		{t: 7.75, p: [MX + 2.2, 0.55, 6.4], tg: [MX + 0.2, -0.35, 0], fov: 40, ease: WHIP},
		{t: 9.2, p: [MX + 2.0, 0.45, 6.0], tg: [MX + 0.2, -0.4, 0], fov: 40, ease: LIN},
		{t: 10.0, p: [MX + 4.2, 3.2, 13.5], tg: [MX + 0.6, 2.4, 0], fov: 40, ease: IO},
		{t: 11.0, p: [MX + 4.0, 3.0, 13.0], tg: [MX + 0.6, 2.4, 0], fov: 40, ease: LIN},
	],
	s1: [
		{t: 11.0, p: [MX + 4.0, 3.0, 13.0], tg: [MX + 0.6, 2.4, 0], fov: 40},
		{t: 11.75, p: [MX + 4.0, 3.0, 13.0], tg: [MX + 0.6, 2.4, 0], fov: 40, ease: LIN},
		{t: 12.3, p: [MX + 2.8, 2.3, 6.6], tg: [MX + 0.1, -1.9, -0.7], fov: 40, ease: IO},
		{t: 18.1, p: [MX + 2.5, 2.1, 6.1], tg: [MX + 0.1, -2.0, -0.7], fov: 40, ease: LIN},
		{t: 19.3, p: [6.4, 5.0, 16.5], tg: [MX, 4.4, -0.6], fov: 40, ease: IO},
	],
	m2: [
		{t: 19.3, p: [MX + 2.9, 4.9, 5.6], tg: [MX, 4.4, -0.4], fov: 42},
		{t: 22.4, p: [MX + 2.6, 4.7, 5.0], tg: [MX, 4.35, -0.4], fov: 42, ease: LIN},
		{t: 23.1, p: [MX + 5.2, 6.4, 12.2], tg: [MX + 0.4, 5.4, -0.4], fov: 42, ease: IO},
		{t: 25.9, p: [MX + 5.0, 6.2, 11.6], tg: [MX + 0.4, 5.3, -0.4], fov: 42, ease: LIN},
	],
	s2: [
		{t: 25.9, p: [MX + 1.8, 5.0, 4.7], tg: [MX + 0.2, 4.45, -0.4], fov: 40},
		{t: 30.0, p: [MX + 1.65, 5.0, 4.3], tg: [MX + 0.2, 4.5, -0.4], fov: 40, ease: LIN},
		{t: 30.6, p: [MX + 2.6, 5.3, 5.2], tg: [MX, 4.85, -0.4], fov: 42, ease: IO},
		{t: 32.5, p: [MX + 2.5, 5.2, 5.0], tg: [MX, 4.85, -0.4], fov: 42, ease: LIN},
	],
	m3: [
		{t: 32.5, p: [MX + 4.8, 5.4, 13.2], tg: [MX, 4.8, -0.4], fov: 40},
		{t: 35.2, p: [MX + 4.4, 5.2, 12.4], tg: [MX, 4.6, -0.4], fov: 40, ease: LIN},
		{t: 35.8, p: [MX + 2.4, 2.7, 5.5], tg: [MX + 0.5, 2.3, -0.4], fov: 40, ease: WHIP},
		{t: 36.4, p: [MX + 2.3, 2.65, 5.3], tg: [MX + 0.5, 2.28, -0.4], fov: 40, ease: LIN},
		{t: 38.0, p: [MX + 1.25, 2.2, 3.5], tg: [MX + 0.2, 1.95, -0.4], fov: 40, ease: IO},
	],
	s3: [
		{t: 38.0, p: [MX + 3.0, 2.2, 6.6], tg: [MX, 1.5, -0.4], fov: 42},
		{t: 42.6, p: [MX + 2.8, 2.3, 6.2], tg: [MX, 1.7, -0.4], fov: 42, ease: LIN},
		{t: 45.2, p: [MX + 3.6, 3.8, 8.4], tg: [MX, 3.0, -0.4], fov: 42, ease: IO},
	],
	m4: [
		{t: 45.2, p: [MX + 3.7, HU + 0.4, 4.4], tg: [MX + 0.5, HU - 0.45, -0.35], fov: 40},
		{t: 47.3, p: [MX + 3.9, HU + 0.25, 3.9], tg: [MX + 0.5, HU - 0.5, -0.35], fov: 40, ease: LIN},
		// tilt down with the falling (red) horn so it stays in frame, then whip back up to the bare joint
		{t: 47.85, p: [MX + 4.2, HU - 0.5, 4.6], tg: [MX + 0.75, HU - 1.4, -0.35], fov: 42, ease: LIN},
		{t: 48.12, p: [MX + 4.3, HU - 1.5, 4.8], tg: [MX + 0.85, HU - 2.5, -0.35], fov: 42, ease: LIN},
		{t: 48.4, p: [MX + 4.4, HU - 3.1, 5.0], tg: [MX + 1.0, HU - 4.1, -0.35], fov: 42, ease: LIN},
		{t: 49.0, p: [MX + 4.4, HU - 3.0, 5.0], tg: [MX + 1.0, HU - 4.0, -0.35], fov: 42, ease: LIN},
		{t: 49.45, p: [MX + 2.6, HU - 0.1, 3.0], tg: [MX + 0.45, HU - 0.65, -0.3], fov: 40, ease: WHIP},
		{t: 50.7, p: [MX + 2.55, HU - 0.1, 2.9], tg: [MX + 0.45, HU - 0.65, -0.3], fov: 40, ease: LIN},
	],
	s4: [
		{t: 50.7, p: [MX + 3.4, HU + 0.3, 3.9], tg: [MX + 0.5, HU - 0.45, -0.35], fov: 40},
		{t: 53.4, p: [MX + 3.5, HU + 0.2, 3.5], tg: [MX + 0.5, HU - 0.5, -0.35], fov: 40, ease: LIN},
		{t: 54.0, p: [MX + 3.7, HU - 0.3, 4.1], tg: [MX + 0.45, HU - 0.8, -0.35], fov: 40, ease: IO},
		{t: 57.9, p: [MX + 3.8, HU - 0.35, 3.9], tg: [MX + 0.45, HU - 0.8, -0.35], fov: 40, ease: LIN},
	],
	m5: [
		{t: 57.9, p: [7.2, 4.6, 20.5], tg: [MX, 6.4, -0.6], fov: 42},
		{t: 61.1, p: [6.8, 4.4, 19.4], tg: [MX, 6.2, -0.6], fov: 42, ease: LIN},
		{t: 61.6, p: [MX + 1.3, 1.25, 4.3], tg: [MX - 0.35, 0.9, -0.3], fov: 40, ease: WHIP},
		{t: 62.6, p: [MX + 1.2, 1.2, 4.1], tg: [MX - 0.35, 0.9, -0.3], fov: 40, ease: LIN},
		{t: 63.0, p: [MX + 1.6, HU + 0.9, 3.8], tg: [MX, HU + 0.7, -0.3], fov: 40, ease: WHIP},
		{t: 64.5, p: [MX + 1.5, HU + 0.85, 3.5], tg: [MX, HU + 0.7, -0.3], fov: 40, ease: LIN},
	],
	s5: [
		{t: 64.5, p: [MX + 2.4, HU + 1.9, 5.0], tg: [MX, HU + 1.7, -0.3], fov: 40},
		{t: 66.1, p: [MX + 2.3, HU + 2.0, 4.6], tg: [MX, HU + 1.8, -0.3], fov: 40, ease: LIN},
		{t: 66.6, p: [7.4, 5.4, 20.5], tg: [MX + 0.4, 5.8, -0.5], fov: 42, ease: IO},
		{t: 67.4, p: [7.2, 5.2, 20.0], tg: [MX + 0.4, 5.6, -0.5], fov: 42, ease: LIN},
		{t: 67.9, p: [MX + 3.6, 1.0, 8.8], tg: [MX + 1.3, -0.55, 0], fov: 40, ease: IO},
		{t: 69.2, p: [MX + 3.4, 0.9, 8.5], tg: [MX + 1.3, -0.6, 0], fov: 40, ease: LIN},
		{t: 69.6, p: [7.6, 4.6, 21.0], tg: [MX + 0.3, 5.4, -0.5], fov: 42, ease: IO},
		{t: 71.1, p: [7.4, 4.5, 20.5], tg: [MX + 0.3, 5.4, -0.5], fov: 42, ease: LIN},
	],
	end: [
		{t: 71.1, p: [9.0, 4.4, 22.5], tg: [-0.6, 5.0, -3.5], fov: 42},
		{t: 76.1, p: [9.8, 5.0, 24.5], tg: [-0.6, 5.2, -3.5], fov: 42, ease: LIN},
		{t: 84.5, p: [11.5, 7.0, 28.5], tg: [-0.6, 5.8, -3.8], fov: 42, ease: LIN},
		{t: 86.5, p: HOOK0.p, tg: HOOK0.tg, fov: HOOK0.fov, ease: IO},
	],
};
const camKeys = (t: number) => {
	const s = secAt(t);
	if (s === 'recap' || s === 'cta' || s === 'back') return CAM.end;
	return CAM[s];
};

/** Camera pose at story time t, shake included. */
export const camPose = (t: number): CamPose => {
	const s = sample(camKeys(t), t);
	const hit = (t0: number, a: number, d = 0.35) => (t >= t0 && t < t0 + 1.2 ? a * Math.exp(-(t - t0) / d) : 0);
	const amp = hit(EV.jolt, 0.14) + hit(EV.snap[0], 0.05, 0.15) + hit(EV.bolt1, 0.1, 0.2) + hit(EV.bolt2, 0.06, 0.2) + (secAt(t) === 'hook' ? 0.006 : 0);
	const sh: V3 = [noise(t, 1) * amp, noise(t, 2) * amp, noise(t, 3) * amp * 0.5];
	return {p: [s.p[0] + sh[0], s.p[1] + sh[1], s.p[2] + sh[2]], tg: [s.tg[0] + sh[0] * 0.6, s.tg[1] + sh[1] * 0.6, s.tg[2]], fov: s.fov};
};
