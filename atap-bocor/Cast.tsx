/**
 * The pemeran live IN the 3D world: each stands on a real spot at real size (on the genteng when they
 * work on the roof) and is projected with the scene camera every frame. They are 2D billboards and ALWAYS
 * face the camera (user rule); only `facing` (kanan / kiri) is re-picked per frame. Narrator only, no mouths.
 *   Bu Rina (pemilik rumah) · Jefri (tukang asal, the masalah) · Pak Joko (tukang bener, the solusi).
 */
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {type TokohProps} from './kit/bank/tokoh-stickman';
import {BuRina} from './kit/bank/bu-rina';
import {Jefri} from './kit/bank/jefri';
import {PakJoko} from './kit/bank/pak-joko';
import {camPose, projector} from './camera';
import {BUCKET, DRIP, FL, HEIGHT_M, SPOT, TALANG, TB, type Who, tileTop} from './spots';
import {EV, SEC} from './story';

type Look = V3 | 'cam';
type Beat = {at: number; pose?: TokohProps['pose']; expression?: TokohProps['expression']; holding?: TokohProps['holding']; look?: Look};
type Actor = {who: Who; in: number; out: number; pos: (t: number) => V3; beats: Beat[]};

/** Tokoh viewBox: 640 tall, feet at 600, crown ≈ 70. */
const BOX_PER_FIG = 640 / (600 - 70);
const at = (p: V3) => () => p;
const PATCH_P: V3 = [DRIP.x, tileTop(DRIP.x), DRIP.z];
const TB_P: V3 = [TB.xw, TB.top, -0.6];
const TALANG_P: V3 = [TALANG.x0, TALANG.y1, -1.6];

const ACTORS: Actor[] = [
	// hook: Bu Rina by the bucket, Jefri on the roof slapping on patch #3
	{
		who: 'rina',
		in: 0,
		out: SEC.m1[0],
		pos: at(SPOT.rinaHome),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'netral', look: BUCKET},
			{at: EV.kaget, pose: 'bingung', expression: 'kaget', look: BUCKET},
		],
	},
	{
		who: 'jefri',
		in: 0,
		out: SEC.m1[0],
		pos: at(SPOT.jefriPatch),
		beats: [
			{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'palu', look: PATCH_P},
			{at: EV.bocor, pose: 'angkat-bahu', expression: 'senang', look: 'cam'},
		],
	},
	// m3 / s3: under the teras belakang
	{who: 'rina', in: SEC.m3[0], out: SEC.m3[1], pos: at([3.05, 0, -1.25]), beats: [{at: 0, pose: 'bingung', expression: 'kaget', look: 'cam'}]},
	{who: 'joko', in: SEC.s3[0], out: SEC.s3[1], pos: at([3.45, 0, -1.0]), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'meteran', look: TB_P}]},
	// m5: Bu Rina inside at the wet back wall (after the whip)
	{who: 'rina', in: EV.rembes[0], out: SEC.m5[1], pos: at([1.85, FL, -2.6]), beats: [{at: 0, pose: 'bingung', expression: 'kaget', look: [2.35, 2.4, -0.6]}]},
	// m6: Jefri in the side yard, shrugging at the overflowing talang
	{who: 'jefri', in: SEC.m6[0], out: SEC.m6[1], pos: at(SPOT.jefriTalang), beats: [{at: 0, pose: 'angkat-bahu', expression: 'senang', look: 'cam'}]},
	// s6: Pak Joko up the ladder
	{who: 'joko', in: SEC.s6[0], out: SEC.s6[1], pos: at(SPOT.jokoTalang), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: TALANG_P}]},
	// rangkuman: Bu Rina at home, dry
	{who: 'rina', in: SEC.recap[0], out: SEC.cta[0] + 1.0, pos: at(SPOT.rinaHome), beats: [{at: 0, pose: 'melambai', expression: 'senang', look: 'cam'}]},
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
