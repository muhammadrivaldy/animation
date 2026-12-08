import type {CameraKeyframe, Vec3} from './components/stage/IsometricStage';

/** 60 for the final render, 30 for quick drafts — everything below scales. */
export const FPS = 60;
export const s = (sec: number) => Math.round(sec * FPS);

export const PHASES = {
	intro: {from: s(0), to: s(3)},
	galian: {from: s(3), to: s(10)},
	cakarAyam: {from: s(10), to: s(18)},
	sloof: {from: s(18), to: s(25)},
	dinding: {from: s(25), to: s(34)},
	mep: {from: s(34), to: s(42)},
	atap: {from: s(42), to: s(50)},
	outro: {from: s(50), to: s(54)},
} as const;

export type Phases = typeof PHASES;
export const DURATION = PHASES.outro.to;

/** Keep position − target on the [d, d, d] diagonal → true isometric. */
const ISO = 20;
const cam = (frame: number, target: Vec3, zoom: number): CameraKeyframe => ({
	frame,
	target,
	position: [target[0] + ISO, target[1] + ISO, target[2] + ISO],
	zoom,
});

export const CAMERA: CameraKeyframe[] = [
	cam(0, [0, -0.4, 0], 66),
	cam(s(2.6), [0, -0.4, 0], 70),
	cam(s(3.8), [0.6, -0.7, 0.6], 82), // galian
	cam(s(9.6), [0.6, -0.7, 0.6], 86),
	cam(s(11.0), [3, -0.55, 3], 250), // close-up cakar ayam (sudut depan)
	cam(s(17.0), [3, -0.55, 3], 265),
	cam(s(18.4), [0.5, -0.3, 0.5], 84), // sloof
	cam(s(24.6), [0.5, -0.3, 0.5], 88),
	cam(s(26.0), [0, 0.8, 0], 76), // kolom & dinding
	cam(s(33.6), [0, 0.8, 0], 80),
	cam(s(35.0), [3.2, 1.0, -1.5], 158), // MEP close-up dinding kanan
	cam(s(41.6), [3.2, 1.0, -1.5], 164),
	cam(s(43.2), [0, 1.6, 0], 70), // ring balok & atap
	cam(s(49.6), [0, 1.6, 0], 72),
	cam(s(54), [0, 1.4, 0], 66), // outro hero
];
