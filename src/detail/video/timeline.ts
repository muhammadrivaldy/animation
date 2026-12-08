import * as THREE from 'three';
import {Easing, interpolate} from 'remotion';
import type {V3} from '../geometry';

/** 60 for final, 30 for drafts — everything below is in seconds. */
export const FPS = 60;
export const s = (sec: number) => Math.round(sec * FPS);

const span = (a: number, b: number) => ({from: s(a), to: s(b)});

export const PH = {
	intro: span(0, 4),
	galian: span(4, 13.5),
	cakar: span(13.5, 25),
	sloof: span(25, 34.5),
	dinding: span(34.5, 44),
	mep: span(44, 53),
	atap: span(53, 62),
	outro: span(62, 66),
};
export type Phases = typeof PH;
export const DURATION = PH.outro.to;

// ---------------------------------------------------------------------------
// Camera (perspective) — keyframes eased per segment, pure function of frame
// ---------------------------------------------------------------------------

export type Shot = {frame: number; position: V3; target: V3; fov: number};

const shot = (sec: number, position: V3, target: V3, fov = 32): Shot => ({frame: s(sec), position, target, fov});

const WIDE: [V3, V3, number] = [[10.5, 9.8, 13.5], [0.2, -0.2, -3.2], 34];
const PIT_MED: [V3, V3, number] = [[6.6, 6.2, 10.4], [0.3, -0.75, -1.9], 32];
const CLOSE_CAKAR: [V3, V3, number] = [[4.35, 4.75, 7.35], [0.05, -0.78, -0.75], 31];
const SLOOF_MED: [V3, V3, number] = [[8.6, 5.6, 8.4], [1.8, -0.35, -1.9], 31];
const WALLS: [V3, V3, number] = [[10.8, 8.2, 12.6], [0.2, 1.1, -3.1], 33];
const MEP_CLOSE: [V3, V3, number] = [[6.4, 8.2, 8.6], [3.25, -0.2, -2.3], 40];
const ROOF: [V3, V3, number] = [[12.6, 11.4, 14.4], [0.0, 2.5, -3.1], 33];
const HERO: [V3, V3, number] = [[13.2, 10.2, 13.0], [0.0, 2.2, -3.1], 33];

export const SHOTS: Shot[] = [
	shot(0, [12.5, 11.5, 15.5], WIDE[1], 34),
	shot(3.6, ...WIDE),
	shot(5.0, ...PIT_MED),
	shot(12.8, ...PIT_MED),
	shot(14.6, ...CLOSE_CAKAR),
	shot(24.2, ...CLOSE_CAKAR),
	shot(25.9, ...SLOOF_MED),
	shot(33.8, ...SLOOF_MED),
	shot(35.6, ...WALLS),
	shot(43.2, ...WALLS),
	shot(44.9, ...MEP_CLOSE),
	shot(52.2, ...MEP_CLOSE),
	shot(54.0, ...ROOF),
	shot(61.4, ...ROOF),
	shot(66, ...HERO),
];

const EASE = Easing.inOut(Easing.cubic);

export const sampleShot = (frame: number): Omit<Shot, 'frame'> => {
	const k = SHOTS;
	if (frame <= k[0].frame) return k[0];
	if (frame >= k[k.length - 1].frame) return k[k.length - 1];
	let i = 0;
	while (frame > k[i + 1].frame) i++;
	const a = k[i];
	const b = k[i + 1];
	const t = interpolate(frame, [a.frame, b.frame], [0, 1], {easing: EASE});
	const l = (x: number, y: number) => x + (y - x) * t;
	const l3 = (x: V3, y: V3): V3 => [l(x[0], y[0]), l(x[1], y[1]), l(x[2], y[2])];
	return {position: l3(a.position, b.position), target: l3(a.target, b.target), fov: l(a.fov, b.fov)};
};

/** Screen projection with the exact camera of a frame (for 2D overlays). */
export const makeProjector = (frame: number, width: number, height: number) => {
	const {position, target, fov} = sampleShot(frame);
	const cam = new THREE.PerspectiveCamera(fov, width / height, 0.1, 120);
	cam.position.set(...position);
	cam.lookAt(...target);
	cam.updateMatrixWorld();
	cam.updateProjectionMatrix();
	const v = new THREE.Vector3();
	return (p: V3) => {
		v.set(...p).project(cam);
		return {x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height};
	};
};
export type Projector = ReturnType<typeof makeProjector>;

// ---------------------------------------------------------------------------
// Script (Bahasa Indonesia) — subtitles only, no voice-over
// ---------------------------------------------------------------------------

export const STEPS = [
	{n: 1, title: 'Galian & Lantai Kerja', ph: PH.galian},
	{n: 2, title: 'Pondasi Cakar Ayam', ph: PH.cakar},
	{n: 3, title: 'Urugan & Balok Sloof', ph: PH.sloof},
	{n: 4, title: 'Kolom & Dinding Hebel', ph: PH.dinding},
	{n: 5, title: 'Instalasi Air & Listrik', ph: PH.mep},
	{n: 6, title: 'Ring Balok & Rangka Atap', ph: PH.atap},
];

export const NARRATION: {from: number; to: number; chunks: string[]}[] = [
	{...span(0.4, 4), chunks: ['Rumah yang kokoh dimulai dari bawah tanah.', 'Yuk, kita bedah lapis demi lapis!']},
	{
		...span(4.2, 13.5),
		chunks: [
			'Titik kolom ditandai dulu pakai bouwplank dan benang.',
			'Tanah digali sampai lapisan tanah keras, sekitar 1,4 meter.',
			'Dasarnya diberi pasir 10 cm, lalu lantai kerja 5 cm.',
		],
	},
	{
		...span(13.7, 25),
		chunks: [
			'Anyaman besi diletakkan di atas beton decking, biar nggak nempel ke dasar.',
			'Besi kolom berdiri tegak — dicek pakai unting-unting.',
			'Lalu dicor jadi telapak dan pedestal.',
		],
	},
	{
		...span(25.2, 34.5),
		chunks: ['Lubang diurug kembali dan dipadatkan.', 'Balok sloof mengikat semua kolom, supaya beban tersebar rata.'],
	},
	{
		...span(34.7, 44),
		chunks: ['Kolom dicor di setiap titik pondasi.', 'Dinding hebel dipasang lapis demi lapis di antaranya.'],
	},
	{
		...span(44.2, 53),
		chunks: [
			'Sebelum diplester, pipa air bersih dan kabel listrik ditanam di dinding.',
			'Air kotor dialirkan lewat pipa 4 inci ke septic tank.',
		],
	},
	{
		...span(53.2, 62),
		chunks: ['Ring balok mengunci kepala kolom dan dinding.', 'Rangka atap baja ringan dipasang, lalu reng untuk genteng.'],
	},
	{...span(62.2, 66.1), chunks: ['Rumah kuat dimulai dari bagian yang nggak kelihatan.']},
];
