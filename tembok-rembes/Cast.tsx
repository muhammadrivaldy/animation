/**
 * The pemeran live IN the 3D world: each stands on a real spot at real size (on the genteng when they
 * work on the roof) and is projected with the scene camera every frame. They are 2D billboards and ALWAYS
 * face the camera (user rule); only `facing` (kanan / kiri) is re-picked per frame. Narrator only, no mouths.
 *   Bu Rina (pemilik rumah) · Jefri (tukang asal, the masalah) · Pak Joko (tukang bener, the solusi).
 * Tools (roller, meter) are 3D props next to them; the figures only point and react.
 */
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {type TokohProps} from './kit/bank/tokoh-stickman';
import {BuRina} from './kit/bank/bu-rina';
import {Jefri} from './kit/bank/jefri';
import {PakJoko} from './kit/bank/pak-joko';
import {camPose, projector} from './camera';
import {FL, HEIGHT_M, JOINT, LEMARI, METER, PANEL, SINK, SPOT, type Who, XI, XO} from './spots';
import {EV, SEC} from './story';

type Look = V3 | 'cam';
type Beat = {at: number; pose?: TokohProps['pose']; expression?: TokohProps['expression']; holding?: TokohProps['holding']; look?: Look};
type Actor = {who: Who; in: number; out: number; pos: (t: number) => V3; beats: Beat[]};

/** Tokoh viewBox: 640 tall, feet at 600, crown ≈ 70. */
const BOX_PER_FIG = 640 / (600 - 70);
const at = (p: V3) => () => p;
const WALL_IN: V3 = [XI, 0.9, -1.8];
const PANEL_P: V3 = [(PANEL.x0 + PANEL.x1) / 2, 1.8, PANEL.z];
const OUT_P: V3 = [XO, 1.6, -0.8];

const ACTORS: Actor[] = [
	// hook: Bu Rina by the lemari, kaget when the mould spreads
	{
		who: 'rina',
		in: 0,
		out: SEC.m1[0],
		pos: at(SPOT.rinaHome),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'netral', look: [LEMARI.x1, 1.0, (LEMARI.z0 + LEMARI.z1) / 2]},
			{at: EV.kaget, pose: 'bingung', expression: 'kaget', look: WALL_IN},
		],
	},
	// s1: Pak Joko at the wall base (after the rewind)
	{who: 'joko', in: EV.rewind[1], out: SEC.s1[1], pos: at(SPOT.jokoBase), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'meteran', look: [XI, 0.3, -0.4]}]},
	// m2: Bu Rina at the wet patch by the wastafel
	{who: 'rina', in: SEC.m2[0], out: SEC.m2[1], pos: at(SPOT.rinaSink), beats: [{at: 0, pose: 'bingung', expression: 'kaget', look: [XI, JOINT[1], SINK.z]}]},
	// s2: Pak Joko at the meter outside, then at the opened wall
	{who: 'joko', in: EV.meter[0], out: EV.bongkar[0], pos: at(SPOT.jokoMeter), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'hp', look: METER}]},
	{who: 'joko', in: EV.bongkar[0], out: SEC.s2[1], pos: at(SPOT.jokoSink), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'kunci', look: [XI, JOINT[1], SINK.z]}]},
	// m3 / s3: painting the back panel
	{who: 'jefri', in: SEC.m3[0], out: SEC.m3[1], pos: at(SPOT.jefriPanel), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: PANEL_P}, {at: EV.bubble3[0] + 0.4, pose: 'angkat-bahu', expression: 'senang', look: 'cam'}]},
	{who: 'joko', in: SEC.s3[0], out: SEC.s3[1], pos: at(SPOT.jokoPanel), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'clipboard', look: PANEL_P}]},
	// m4: Jefri outside, shrugging at the crack ("dibiarin aja")
	{who: 'jefri', in: SEC.m4[0], out: SEC.m4[1], pos: at(SPOT.jefriOut), beats: [{at: 0, pose: 'angkat-bahu', expression: 'senang', look: 'cam'}]},
	// s4 / s5: Pak Joko at the outer wall
	{who: 'joko', in: SEC.s4[0], out: SEC.s4[1], pos: at(SPOT.jokoOut), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: OUT_P}]},
	{who: 'joko', in: SEC.s5[0], out: SEC.s5[1], pos: at(SPOT.jokoCoat), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: OUT_P}]},
	// rangkuman: Bu Rina at home, dry wall
	{who: 'rina', in: SEC.recap[0], out: SEC.cta[0] + 1.0, pos: at(SPOT.rinaRecap), beats: [{at: 0, pose: 'melambai', expression: 'senang', look: 'cam'}]},
];

const Figure: React.FC<{who: Who} & TokohProps> = ({who, ...p}) => {
	if (who === 'rina') return <BuRina {...p} />;
	if (who === 'jefri') return <Jefri {...p} />;
	return <PakJoko {...p} />;
};

export const Cast: React.FC<{t: number}> = ({t}) => {
	const {width, height} = useVideoConfig();
	const screen = projector(camPose(t), width, height);
	const els = ACTORS.filter((a) => t >= a.in && t < a.out)
		.map((a, i) => {
			const p = a.pos(t);
			const feet = screen(p);
			if (feet.depth < 0.3) return null;
			const head = screen([p[0], p[1] + HEIGHT_M[a.who], p[2]]);
			const figPx = feet.y - head.y;
			if (figPx < 4) return null;
			const beat = [...a.beats].reverse().find((b) => t >= (b.at === 0 ? a.in : b.at)) ?? a.beats[0];
			const look = beat.look ?? 'cam';
			const faceRight = look === 'cam' ? feet.x < width / 2 : screen(look).x > feet.x;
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
						pose={beat.pose}
						expression={beat.expression}
						holding={beat.holding ?? 'none'}
						outline={false}
					/>
				),
			};
		})
		.filter((x): x is NonNullable<typeof x> => x !== null)
		.sort((a, b) => b.depth - a.depth);
	return <AbsoluteFill style={{pointerEvents: 'none'}}>{els.map((l) => l.el)}</AbsoluteFill>;
};
