/**
 * The pemeran live IN the 3D world: each stands on a real spot at real size and is projected with the
 * scene camera every frame. They are 2D billboards and ALWAYS face the camera (user rule); only `facing`
 * (kanan / kiri) is re-picked per frame. Narrator only, no mouths.
 *   Pak Darmo (pemilik rumah) · Jefri (tukang asal, the masalah) · Pak Joko (tukang senior, the solusi).
 * Nobody stands in the underground close-ups' frame centre; they stand on the ground beside the pit.
 */
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {type TokohProps} from './kit/bank/tokoh-stickman';
import {PakDarmo} from './kit/bank/pak-darmo';
import {Jefri} from './kit/bank/jefri';
import {PakJoko} from './kit/bank/pak-joko';
import {camPose, projector} from './camera';
import {HEIGHT_M, KLOSET, SPOT, TANK_FRONT, TANK_SIDE, type Who, WELL} from './spots';
import {EV, SEC} from './story';

type Look = V3 | 'cam';
type Beat = {at: number; pose?: TokohProps['pose']; expression?: TokohProps['expression']; holding?: TokohProps['holding']; look?: Look};
type Actor = {who: Who; in: number; out: number; pos: (t: number) => V3; beats: Beat[]};

/** Tokoh viewBox: 640 tall, feet at 600, crown ≈ 70. */
const BOX_PER_FIG = 640 / (600 - 70);
const at = (p: V3) => () => p;
const TF: V3 = [(TANK_FRONT.x0 + TANK_FRONT.x1) / 2, 0, -0.4];
const TS: V3 = [(TANK_SIDE.x0 + TANK_SIDE.x1) / 2, 0, -0.4];

const ACTORS: Actor[] = [
	// hook: Pak Darmo by the keran, then kaget as the camera dives
	{
		who: 'darmo',
		in: EV.kaget0,
		out: SEC.hook[1],
		pos: at(SPOT.darmoHook),
		beats: [{at: 0, pose: 'bingung', expression: 'kaget', look: 'cam'}],
	},
	// m1: Jefri, the tank dug right next to the well
	{who: 'jefri', in: SEC.m1[0], out: SEC.m1[1], pos: at(SPOT.jefriM1), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: TF}, {at: EV.seep1[0], pose: 'angkat-bahu', expression: 'senang', look: 'cam'}]},
	// s1: Pak Joko with the meteran at the new spot
	{who: 'joko', in: EV.move1[1] - 0.2, out: SEC.s1[1], pos: at(SPOT.jokoS1), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'meteran', look: [WELL.x, 0, 0]}]},
	// m2: Jefri, the open-bottom brick tank
	{who: 'jefri', in: SEC.m2[0], out: SEC.m2[1], pos: at(SPOT.jefriM2), beats: [{at: 0, pose: 'angkat-bahu', expression: 'senang', look: 'cam'}]},
	// s2: Pak Joko, the sealed tank
	{who: 'joko', in: SEC.s2[0], out: SEC.s2[1], pos: at(SPOT.jokoS2), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: TS}]},
	// m3: Pak Darmo in the bathroom, the smell
	{
		who: 'darmo',
		in: SEC.m3[0],
		out: SEC.m3[1],
		pos: at(SPOT.darmoBath),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'netral', look: KLOSET},
			{at: EV.smell3[0], pose: 'bingung', expression: 'marah', look: 'cam'},
			{at: EV.boom3, pose: 'bingung', expression: 'kaget', look: 'cam'},
		],
	},
	// m4: Pak Darmo, the clogged kloset
	{who: 'darmo', in: SEC.m4[0], out: SEC.m4[1], pos: at(SPOT.darmoBath), beats: [{at: 0, pose: 'berpikir', expression: 'bingung', look: KLOSET}, {at: EV.clog4, pose: 'bingung', expression: 'sedih', look: 'cam'}]},
	// s4: Pak Joko holding the sedot hose
	{who: 'joko', in: SEC.s4[0], out: SEC.s4[1], pos: at(SPOT.jokoS4), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: TS}]},
	// rangkuman: Pak Darmo in the front yard, all good
	{who: 'darmo', in: SEC.recap[0], out: SEC.cta[0] + 1.0, pos: at(SPOT.darmoRecap), beats: [{at: 0, pose: 'melambai', expression: 'senang', look: 'cam'}]},
];

const Figure: React.FC<{who: Who} & TokohProps> = ({who, ...p}) => {
	if (who === 'darmo') return <PakDarmo {...p} />;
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
