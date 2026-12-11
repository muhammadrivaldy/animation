/**
 * The pemeran live IN the 3D world: each stands on a real spot at real size and is projected with the
 * scene camera every frame, so they slide, shrink and grow with every camera move. They are 2D
 * billboards and ALWAYS face the camera (user rule); only `facing` (kanan / kiri) is re-picked per frame
 * from where their target is on screen. Nobody speaks in this video (narrator only), so no mouths.
 *   Bu Rina (pemilik rumah) · Jefri (tukang asal, does the masalah) · Pak Joko (tukang bener, the solusi).
 */
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {type TokohProps} from './kit/bank/tokoh-stickman';
import {BuRina} from './kit/bank/bu-rina';
import {Jefri} from './kit/bank/jefri';
import {PakJoko} from './kit/bank/pak-joko';
import {camPose} from './camera';
import {FILL, HEIGHT_M, K, SPLICE, SPOT, type Who} from './spots';
import {EV, SEC} from './story';
import {siteAt} from './Proyek';

type Look = V3 | 'cam';
type Beat = {at: number; pose?: TokohProps['pose']; expression?: TokohProps['expression']; holding?: TokohProps['holding']; look?: Look};
type Actor = {who: Who; in: number; out: number; pos: (t: number) => V3; beats: Beat[]; hat?: TokohProps['headwear']};

/** Tokoh viewBox: 640 tall, feet at 600, crown ≈ 70. */
const BOX_PER_FIG = 640 / (600 - 70);
const at = (p: V3) => () => p;
const COL: V3 = [K.cx, SPLICE.y, K.cz];

/** S6: the stamper runs left → right over layer 1, right → left over layer 2. */
export const stamperAt = (t: number): V3 => {
	const st = siteAt(t);
	const y = st.layer2 > 0.5 ? FILL.top - 0.02 * st.tamp1 - 0.02 * st.tamp2 : FILL.mid - 0.02 * st.tamp1;
	const k = st.layer2 > 0.5 ? 1 - st.tamp2 : st.tamp1;
	return [-0.55 + k * 1.3, Math.max(FILL.bottom, y), -1.0];
};

const ACTORS: Actor[] = [
	// hook: Bu Rina in her living room, startled by the cracks
	{
		who: 'rina',
		in: 0,
		out: EV.site,
		pos: at(SPOT.rinaHome),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'senang', look: 'cam'},
			{at: EV.kaget, pose: 'bingung', expression: 'kaget', look: [2.5, 1.5, -0.5]},
		],
	},
	// m1: Jefri ties the short splice
	{
		who: 'jefri',
		in: EV.site,
		out: SEC.m1[1],
		pos: at(SPOT.jefriCol),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'senang', holding: 'kunci', look: COL},
			{at: EV.tie, pose: 'angkat-bahu', expression: 'senang', look: 'cam'},
		],
	},
	// s1: Pak Joko does the long lap + three ties
	{who: 'joko', in: SEC.s1[0], out: SEC.s1[1], pos: at(SPOT.jokoCol), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'kunci', look: COL}]},
	// m2: Jefri pushes the cage against the board
	{who: 'jefri', in: SEC.m2[0], out: SEC.m2[1], pos: at(SPOT.jefriCol), beats: [{at: 0, pose: 'pinggang', expression: 'senang', look: COL}]},
	// s2: Pak Joko with the decking
	{who: 'joko', in: SEC.s2[0], out: SEC.s2[1], pos: at(SPOT.jokoCol), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: COL}]},
	// m3: Jefri on his phone while the rubbish goes in
	{who: 'jefri', in: SEC.m3[0], out: SEC.m3[1], pos: at(SPOT.jefriCol), beats: [{at: 0, pose: 'berdiri', expression: 'senang', holding: 'hp', look: 'cam'}]},
	// s3: Bu Rina photographs the clean bekisting; Pak Joko behind her
	{
		who: 'rina',
		in: SEC.s3[0],
		out: SEC.s3[1],
		pos: at(SPOT.rinaSite),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'netral', holding: 'hp', look: COL},
			{at: EV.foto, pose: 'menunjuk', expression: 'senang', holding: 'hp', look: COL},
		],
	},
	{who: 'joko', in: SEC.s3[0], out: SEC.s3[1], pos: at([1.9, 0, -3.0]), beats: [{at: 0, pose: 'berdiri', expression: 'senang', look: COL}]},
	// m4: Jefri walks off and leaves the column in the sun
	{who: 'jefri', in: SEC.m4[0], out: SEC.m4[1], pos: at([2.8, 0, -1.0]), beats: [{at: 0, pose: 'angkat-bahu', expression: 'senang', holding: 'hp', look: 'cam'}]},
	// s4: Pak Joko waters and wraps
	{who: 'joko', in: SEC.s4[0], out: SEC.s4[1], pos: at(SPOT.jokoCol), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: COL}]},
	// m5 / s5: the wall
	{who: 'jefri', in: SEC.m5[0], out: SEC.m5[1], pos: at(SPOT.jefriWall), beats: [{at: 0, pose: 'berdiri', expression: 'senang', holding: 'palu', look: COL}]},
	{who: 'joko', in: SEC.s5[0], out: SEC.s5[1], pos: at(SPOT.jokoWall), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'palu', look: COL}]},
	// m6: Jefri on the sinking floor
	{who: 'jefri', in: SEC.m6[0], out: SEC.m6[1], pos: at(SPOT.jefriFloor), beats: [{at: 0, pose: 'berdiri', expression: 'senang', look: 'cam'}, {at: EV.tiles[0], pose: 'bingung', expression: 'kaget', look: 'cam'}]},
	// s6: Pak Joko walks behind the stamper
	{
		who: 'joko',
		in: SEC.s6[0],
		out: SEC.s6[1],
		pos: (t) => {
			const p = stamperAt(t);
			return [p[0] - 0.15, p[1], p[2] - 0.55];
		},
		beats: [{at: 0, pose: 'pinggang', expression: 'senang', look: 'cam'}],
	},
	// rangkuman: Bu Rina at home again, happy
	{who: 'rina', in: SEC.recap[0], out: SEC.cta[0] + 1.0, pos: at(SPOT.rinaHome), beats: [{at: 0, pose: 'melambai', expression: 'senang', look: 'cam'}]},
];

const Figure: React.FC<{who: Who} & TokohProps> = ({who, ...p}) => {
	if (who === 'rina') return <BuRina {...p} />;
	if (who === 'jefri') return <Jefri {...p} />;
	return <PakJoko {...p} />;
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

	const els = ACTORS.filter((a) => t >= a.in && t < a.out)
		.map((a, i) => {
			const p = a.pos(t);
			const prev = a.pos(t - 1 / 30);
			const feet = screen(p);
			if (feet.depth < 0.3) return null;
			const head = screen([p[0], p[1] + HEIGHT_M[a.who], p[2]]);
			const figPx = feet.y - head.y;
			if (figPx < 4) return null;
			const beat = [...a.beats].reverse().find((b) => t >= (b.at === 0 ? a.in : b.at)) ?? a.beats[0];
			const walking = Math.hypot(p[0] - prev[0], p[2] - prev[2]) > 0.004;
			const look = beat.look ?? 'cam';
			let faceRight = feet.x < width / 2;
			if (walking) faceRight = feet.x - screen(prev).x > 0;
			else if (look !== 'cam') faceRight = screen(look).x > feet.x;
			const since = t - (beat.at === 0 ? a.in : beat.at);
			const hop = beat.at === 0 ? 0 : 0.12 * Math.max(0, Math.sin(Math.min(1, since / 0.3) * Math.PI));
			const pxPerM = figPx / HEIGHT_M[a.who];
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
						{...(a.hat ? {headwear: a.hat} : {})}
						outline={false}
					/>
				),
			};
		})
		.filter((x): x is NonNullable<typeof x> => x !== null)
		.sort((a, b) => b.depth - a.depth);

	return <AbsoluteFill style={{pointerEvents: 'none'}}>{els.map((l) => l.el)}</AbsoluteFill>;
};
