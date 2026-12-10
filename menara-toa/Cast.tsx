/**
 * The pemeran live IN the 3D world: each one stands on a real spot (yard, pit floor, scaffold plank,
 * balcony floor) at real-world size (≈1.6–1.7 m next to a 12 m menara) and is projected with the same
 * camera as the scene, so they shrink in wide shots, grow in close-ups and always face the camera
 * (2D billboards). They only appear at moments where a person belongs in the story:
 *   Pak Darmo (pengurus DKM) · Jefri (tukang asal) · Pak Joko (tukang bener) · Mas Agus (teknisi TOA/listrik).
 * Everyone stands just behind the section plane (z < 0), so nothing in the cutaway is in front of them.
 */
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {type TokohProps} from './kit/bank/tokoh-stickman';
import {PakDarmo} from './kit/bank/pak-darmo';
import {Jefri} from './kit/bank/jefri';
import {PakJoko} from './kit/bank/pak-joko';
import {MasAgus} from './kit/bank/mas-agus';
import {camPose} from './camera';
import {GROUND_ROD, HS, MX, MZ, W} from './Menara';
import {EV, SEC, digAt} from './story';

type Who = 'darmo' | 'jefri' | 'joko' | 'agus';
type Beat = {at: number; pose?: TokohProps['pose']; expression?: TokohProps['expression']; holding?: TokohProps['holding']; faceTower?: boolean};
type Actor = {who: Who; in: number; out: number; pos: (t: number) => V3; beats: Beat[]};

/** Body heights in metres (crown of the head; hats add a little). */
const HEIGHT_M: Record<Who, number> = {darmo: 1.62, jefri: 1.7, joko: 1.66, agus: 1.68};
/** Tokoh viewBox: 640 tall, feet at 600, crown ≈ 70. */
const BOX_PER_FIG = 640 / (600 - 70);

// spots
const Z0 = -0.22; // just behind the section plane
const PLANK_Z = MZ - 0.85; // on the scaffold planks (behind the shaft, beside it)
const PLANK = [1.42, 3.02, 4.62];

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
	const k = clamp01(x);
	return k * k * (3 - 2 * k);
};

/** Piecewise path through keys [t, position]; linear between keys (walking speed), held outside. */
const track =
	(keys: [number, V3][]) =>
	(t: number): V3 => {
		if (t <= keys[0][0]) return keys[0][1];
		for (let i = 0; i < keys.length - 1; i++) {
			const [ta, a] = keys[i];
			const [tb, b] = keys[i + 1];
			if (t < tb) {
				const k = (t - ta) / (tb - ta);
				const climb = Math.abs(b[1] - a[1]) > 0.2;
				const kk = climb ? smooth(k) : k;
				const up = climb ? 0.35 * Math.sin(Math.PI * kk) : 0; // climbing: a little hop arc
				return [lerp(a[0], b[0], kk), lerp(a[1], b[1], kk) + up, lerp(a[2], b[2], kk)];
			}
		}
		return keys[keys.length - 1][1];
	};

const ACTORS: Actor[] = [
	// HOOK: Pak Darmo walks out across the musholla yard, the menara jolts, he backs off.
	{
		who: 'darmo',
		in: SEC.hook[0],
		out: SEC.hook[1],
		pos: track([
			[0.0, [-2.8, 0, Z0]],
			[1.25, [-1.6, 0, Z0]],
			[EV.jolt + 0.25, [-1.6, 0, Z0]],
			[EV.jolt + 0.95, [-2.3, 0, Z0]],
		]),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'senang'},
			{at: EV.jolt, pose: 'bingung', expression: 'kaget', faceTower: true},
		],
	},
	// M1: Jefri (built it) relaxed on his phone beside the base; it leans towards him, he steps away.
	{
		who: 'jefri',
		in: SEC.m1[0],
		out: SEC.m1[1],
		pos: track([
			[EV.m1Lean[0] + 0.2, [MX + 1.95, 0, Z0]],
			[EV.m1Lean[0] + 1.0, [MX + 3.0, 0, Z0]],
		]),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'senang', holding: 'hp'},
			{at: EV.m1Press[0] + 0.6, pose: 'berpikir', expression: 'netral', holding: 'hp'},
			{at: EV.m1Lean[0] + 0.2, pose: 'bingung', expression: 'kaget', holding: 'hp', faceTower: true},
		],
	},
	// S1 rewind: Jefri walks backwards into place, then the site is cleared.
	{
		who: 'jefri',
		in: SEC.s1[0],
		out: EV.clear[0],
		pos: track([
			[SEC.s1[0], [MX + 3.0, 0, Z0]],
			[EV.rewind[1] - 0.1, [MX + 1.95, 0, Z0]],
		]),
		beats: [{at: 0, pose: 'bingung', expression: 'kaget', holding: 'hp', faceTower: true}],
	},
	// S1: Pak Joko digs down with the pit (it gets deeper around him), climbs out, measures, watches it rise.
	{
		who: 'joko',
		in: EV.clear[1],
		out: SEC.s1[1],
		pos: (t) => {
			// digs in the middle, then moves to the corner beside the pad (holds the meteran), climbs out before the pour
			const done = EV.digSteps[3] + 0.45;
			if (t < done) return [MX + 0.75, digAt(t), Z0];
			return track([
				[done, [MX + 0.75, digAt(done), Z0]],
				[EV.tape[0], [MX + 1.33, digAt(done), Z0]],
				[EV.pour[0] - 0.1, [MX + 1.33, digAt(done), Z0]],
				[EV.pour[0] + 0.5, [MX + 2.1, 0, Z0]],
			])(t);
		},
		beats: [
			{at: 0, pose: 'semangat', expression: 'senang'},
			{at: EV.tape[0], pose: 'menunjuk', expression: 'senang', holding: 'meteran', faceTower: true},
			{at: EV.rise[0], pose: 'semangat', expression: 'senang', faceTower: true},
		],
	},
	// M2: Jefri on the scaffold, proud of his short laps; the gust snaps the cage and he jumps back.
	{
		who: 'jefri',
		in: SEC.m2[0],
		out: SEC.m2[1],
		pos: track([
			[EV.snap[0], [MX + 0.8, PLANK[1], PLANK_Z]],
			[EV.snap[0] + 0.4, [MX + 1.02, PLANK[1], PLANK_Z]],
		]),
		beats: [
			{at: 0, pose: 'pinggang', expression: 'senang', faceTower: true},
			{at: EV.gust[0], pose: 'berdiri', expression: 'netral', faceTower: true},
			{at: EV.snap[0], pose: 'bingung', expression: 'kaget', faceTower: true},
		],
	},
	// S2: Pak Joko on the same plank ties the long, staggered laps.
	{
		who: 'joko',
		in: SEC.s2[0],
		out: SEC.s2[1],
		pos: () => [MX + 0.62, PLANK[1], PLANK_Z],
		beats: [
			{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'kunci', faceTower: true},
			{at: EV.green2[0], pose: 'semangat', expression: 'senang', holding: 'kunci', faceTower: true},
		],
	},
	// M3: Jefri on the low plank after the one tall pour; shocked at the honeycomb.
	{
		who: 'jefri',
		in: SEC.m3[0],
		out: SEC.m3[1],
		pos: () => [MX + 0.65, PLANK[0], PLANK_Z],
		beats: [
			{at: 0, pose: 'pinggang', expression: 'senang', faceTower: true},
			{at: EV.strip[1], pose: 'bingung', expression: 'kaget', faceTower: true},
			{at: EV.rust[0] + 0.4, pose: 'angkat-bahu', expression: 'sedih', faceTower: true},
		],
	},
	// S3: Pak Joko on the ground for lift 1, then up on the low plank for lifts 2 and 3.
	{
		who: 'joko',
		in: SEC.s3[0],
		out: SEC.s3[1],
		pos: track([
			[EV.lifts[1].form[0] - 0.1, [MX + 1.25, 0, Z0]],
			[EV.lifts[1].form[0] + 0.5, [MX + 0.95, PLANK[0], PLANK_Z]],
		]),
		beats: [
			{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'palu', faceTower: true},
			{at: EV.smooth[0], pose: 'semangat', expression: 'senang', faceTower: true},
		],
	},
	// S4: Mas Agus on the balcony mounts the bracket and closes the box.
	{
		who: 'agus',
		in: SEC.s4[0],
		out: SEC.s4[1],
		pos: () => W([-0.28, HS, 0.25]), // left of the lantern: the bracket, conduit and box stay in view
		beats: [
			{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'kunci', faceTower: true},
			{at: EV.green4[0], pose: 'semangat', expression: 'senang', holding: 'kunci', faceTower: true},
		],
	},
	// M5: Pak Darmo comes over in the rain; the amplifier smokes, he backs off.
	{
		who: 'darmo',
		in: SEC.m5[0],
		out: SEC.m5[1],
		pos: track([
			[SEC.m5[0] + 0.4, [-1.8, 0, Z0]],
			[EV.bolt1 + 0.2, [MX - 1.0, 0, Z0]],
			[EV.smoke[0] + 0.1, [MX - 1.0, 0, Z0]],
			[EV.smoke[0] + 0.6, [MX - 1.4, 0, Z0]],
		]),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'netral'},
			{at: EV.bolt1, pose: 'bingung', expression: 'kaget', faceTower: true},
			{at: EV.smoke[0] + 0.7, pose: 'berpikir', expression: 'sedih', faceTower: true},
		],
	},
	// S5: Mas Agus drives the ground rod; Pak Darmo watches the strike go safely to ground.
	{
		who: 'agus',
		in: SEC.s5[0],
		out: SEC.s5[1],
		pos: track([
			[EV.down[0], [MX + 1.2, 0, Z0]],
			[EV.ground[0], [GROUND_ROD.x + 0.5, 0, Z0]],
		]),
		beats: [
			{at: 0, pose: 'menunjuk', expression: 'senang', faceTower: true},
			{at: EV.ground[0], pose: 'semangat', expression: 'senang', holding: 'palu'},
			{at: EV.bolt2, pose: 'menunjuk', expression: 'senang', faceTower: true},
		],
	},
	{
		who: 'darmo',
		in: SEC.s5[0],
		out: SEC.s5[1],
		pos: () => [MX - 1.4, 0, Z0],
		beats: [
			{at: 0, pose: 'berpikir', expression: 'netral', faceTower: true},
			{at: EV.bolt2 + 0.2, pose: 'semangat', expression: 'senang', faceTower: true},
		],
	},
	// RECAP → CTA → back: Pak Darmo and Pak Joko in the yard; Joko heads off, Darmo ends where the hook starts.
	{
		who: 'darmo',
		in: SEC.recap[0],
		out: SEC.back[1] + 1,
		pos: track([
			[SEC.recap[0] + 0.6, [MX - 1.4, 0, Z0]],
			[SEC.recap[0] + 3.8, [-2.8, 0, Z0]],
		]),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'senang'},
			{at: SEC.recap[0] + 3.9, pose: 'melambai', expression: 'senang'},
			{at: SEC.cta[0] + 1.0, pose: 'berdiri', expression: 'senang'},
		],
	},
	{
		who: 'joko',
		in: SEC.recap[0],
		out: SEC.back[1] + 1,
		pos: track([
			[SEC.cta[0] + 2.0, [MX + 1.6, 0, Z0]],
			[SEC.cta[0] + 7.5, [MX + 8.5, 0, Z0]],
		]),
		beats: [
			{at: 0, pose: 'melambai', expression: 'senang'},
			{at: SEC.cta[0], pose: 'berdiri', expression: 'senang'},
		],
	},
];

const Figure: React.FC<{who: Who} & TokohProps> = ({who, ...p}) => {
	if (who === 'darmo') return <PakDarmo {...p} />;
	if (who === 'jefri') return <Jefri {...p} />;
	if (who === 'joko') return <PakJoko {...p} />;
	return <MasAgus {...p} />;
};

export const Cast: React.FC<{t: number}> = ({t}) => {
	const {width, height} = useVideoConfig();
	const pose = camPose(t);
	const cam = new THREE.PerspectiveCamera(pose.fov, width / height, 0.05, 600);
	cam.position.set(...pose.p);
	cam.lookAt(...pose.tg);
	cam.updateMatrixWorld();
	cam.updateProjectionMatrix();
	const fwd = new THREE.Vector3(...pose.tg).sub(cam.position).normalize();
	const screen = (q: V3) => {
		const v = new THREE.Vector3(...q);
		const depth = v.clone().sub(cam.position).dot(fwd);
		v.project(cam);
		return {x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, depth};
	};

	const live = ACTORS.filter((a) => t >= a.in && t < a.out)
		.map((a, i) => {
			const p = a.pos(t);
			const prev = a.pos(t - 1 / 30);
			const feet = screen(p);
			if (feet.depth < 0.3) return null;
			const head = screen([p[0], p[1] + HEIGHT_M[a.who], p[2]]);
			const figPx = feet.y - head.y;
			if (figPx < 4) return null;
			const pxPerM = figPx / HEIGHT_M[a.who];
			const beat = [...a.beats].reverse().find((b) => t >= (b.at === 0 ? a.in : b.at)) ?? a.beats[0];
			const moveX = feet.x - screen(prev).x;
			const walking = Math.hypot(p[0] - prev[0], p[2] - prev[2]) > 0.004;
			const climbing = Math.abs(p[1] - prev[1]) > 0.004;
			const tower = screen([MX, p[1] + 1, MZ]);
			const faceRight = walking && !beat.faceTower ? moveX > 0 : tower.x > feet.x;
			// a little hop when the beat changes (reaction), in world metres
			const since = t - (beat.at === 0 ? a.in : beat.at);
			const hop = beat.at === 0 || climbing ? 0 : 0.14 * Math.max(0, Math.sin(Math.min(1, since / 0.3) * Math.PI));
			return {
				depth: feet.depth,
				el: (
					<Figure
						key={`${a.who}-${i}`}
						who={a.who}
						x={feet.x}
						y={feet.y - hop * pxPerM}
						height={figPx * BOX_PER_FIG}
						facing={faceRight ? 'kanan' : 'kiri'}
						time={t}
						pop={1}
						pose={walking ? 'jalan' : beat.pose}
						expression={beat.expression}
						holding={beat.holding ?? 'none'}
						outline={false}
					/>
				),
			};
		})
		.filter((x): x is NonNullable<typeof x> => x !== null)
		.sort((a, b) => b.depth - a.depth);

	return <AbsoluteFill style={{pointerEvents: 'none'}}>{live.map((l) => l.el)}</AbsoluteFill>;
};
