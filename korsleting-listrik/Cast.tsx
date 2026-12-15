/**
 * The pemeran live IN the 3D world: each stands on a real spot at real size and is projected with the
 * scene camera every frame. They are 2D billboards and ALWAYS face the camera (user rule); only `facing`
 * (kanan / kiri) is re-picked per frame. Narrator only, no mouths.
 *   Bu Rina (pemilik rumah) · Jefri (tukang asal, the masalah) · Mas Agus (teknisi listrik, the solusi).
 * Nobody goes into the attic (M3/S3, M4/S4) or into the panel close-ups (M5/S5).
 */
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {type TokohProps} from './kit/bank/tokoh-stickman';
import {BuRina} from './kit/bank/bu-rina';
import {Jefri} from './kit/bank/jefri';
import {MasAgus} from './kit/bank/mas-agus';
import {camPose, projector} from './camera';
import {AC_IN, HEIGHT_M, PUMP, SOCK, SOCKS_S1, SPOT, type Who, XR} from './spots';
import {EV, SEC} from './story';

type Look = V3 | 'cam';
type Beat = {at: number; pose?: TokohProps['pose']; expression?: TokohProps['expression']; holding?: TokohProps['holding']; look?: Look};
type Actor = {who: Who; in: number; out: number; pos: (t: number) => V3; beats: Beat[]};

/** Tokoh viewBox: 640 tall, feet at 600, crown ≈ 70. */
const BOX_PER_FIG = 640 / (600 - 70);
const at = (p: V3) => () => p;
const AC_P: V3 = [XR, (AC_IN.y0 + AC_IN.y1) / 2, (AC_IN.z0 + AC_IN.z1) / 2];

const ACTORS: Actor[] = [
	// hook: Bu Rina by the meja, kaget at the smoke
	{
		who: 'rina',
		in: 0,
		out: EV.tilt0 + 0.5,
		pos: at(SPOT.rinaHook),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'netral', look: SOCK},
			{at: EV.kaget, pose: 'bingung', expression: 'kaget', look: [-1.8, 2.9, -1.2]},
		],
	},
	// s1: Mas Agus beside the meja, seen when the camera pulls back
	{who: 'agus', in: EV.ok1 - 0.3, out: SEC.s1[1], pos: at(SPOT.agusS1), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: SOCKS_S1[1]}]},
	// m2: Jefri, shrugging at the thin cable
	{who: 'jefri', in: SEC.m2[0], out: SEC.m2[1], pos: at(SPOT.jefriM2), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: AC_P}, {at: EV.hot2[0], pose: 'angkat-bahu', expression: 'senang', look: 'cam'}]},
	// s2: Mas Agus with the thicker cable
	{who: 'agus', in: SEC.s2[0], out: SEC.s2[1], pos: at(SPOT.agusS2), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'kunci', look: PUMP}]},
	// rangkuman: Bu Rina at home, all safe
	{who: 'rina', in: SEC.recap[0], out: SEC.cta[0] + 1.0, pos: at(SPOT.rinaRecap), beats: [{at: 0, pose: 'melambai', expression: 'senang', look: 'cam'}]},
];

const Figure: React.FC<{who: Who} & TokohProps> = ({who, ...p}) => {
	if (who === 'rina') return <BuRina {...p} />;
	if (who === 'jefri') return <Jefri {...p} />;
	return <MasAgus {...p} />;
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
