/**
 * The pemeran live IN the 3D world: each stands on a real spot at real size and is projected with the scene camera
 * every frame. They are 2D billboards and ALWAYS face the camera (user rule); only `facing` (kanan / kiri) is
 * re-picked per frame. Narrator only, no mouths.
 *   Mas Bima (the new owner) · the maling (night replay, M1/S1/S2) · Pak Bambang (police, the morning after) ·
 *   Pak Joko (tukang senior, the fixes) · the resepsi guests in the aula (M3/S3, crowd.ts).
 */
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {Tokoh, type TokohProps} from './kit/bank/tokoh-stickman';
import {MasBima} from './kit/bank/mas-bima';
import {PakJoko} from './kit/bank/pak-joko';
import {PakBambang} from './kit/bank/pak-bambang';
import {camPose, projector} from './camera';
import {makeView, maskStyle, occlusionMask} from './kit/Occlusion';
import {occludersAt} from './occluders';
import {GUESTS, guestAt} from './crowd';
import {HEIGHT_M, HINGE_MID, LOCK, SPOT, type Who} from './spots';
import {EV, SEC} from './story';

type Look = V3 | 'cam';
type Beat = {at: number; pose?: TokohProps['pose']; expression?: TokohProps['expression']; holding?: TokohProps['holding']; look?: Look};
type Actor = {who: Who; in: number; out: number; pos: (t: number) => V3; beats: Beat[]};

/** Tokoh viewBox: 640 tall, feet at 600, crown ≈ 70. */
const BOX_PER_FIG = 640 / (600 - 70);
const at = (p: V3) => () => p;
const DOOR_MID: V3 = [2.5, 1.1, -1.9];

const ACTORS: Actor[] = [
	// hook: Bima inside by the door, key in hand; he locks up and looks at the deadbolt
	{
		who: 'bima',
		in: 0,
		out: EV.dawn[0] + 0.2,
		pos: at(SPOT.bimaLock),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'senang', look: DOOR_MID},
			{at: EV.lock0[0], pose: 'menunjuk', expression: 'senang', look: LOCK},
		],
	},
	// hook morning: Bima outside, staring at the door hanging off; Pak Bambang takes notes
	{who: 'bima', in: EV.robbed, out: SEC.m1[0], pos: at(SPOT.bimaPagi), beats: [{at: 0, pose: 'bingung', expression: 'kaget', look: DOOR_MID}]},
	{who: 'bambang', in: EV.robbed + 0.25, out: SEC.m1[0], pos: at(SPOT.bambangPagi), beats: [{at: 0, pose: 'berdiri', expression: 'netral', holding: 'clipboard', look: DOOR_MID}]},
	// m1 night replay: the maling at the hinge side, hammer in hand
	{
		who: 'maling',
		in: EV.hinge1[0] + 0.6,
		out: EV.bolt1[0] + 0.4,
		pos: at(SPOT.maling),
		beats: [
			{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'palu', look: HINGE_MID},
			{at: EV.lift1[0], pose: 'semangat', expression: 'senang', holding: 'none', look: DOOR_MID},
		],
	},
	// s1: Bima swings the inward door open from inside; outside the maling finds nothing to work on; Pak Joko approves
	{who: 'bima', in: EV.swing1[0] - 0.3, out: EV.hingeIn[0] + 0.15, pos: at(SPOT.bimaS1), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: DOOR_MID}]},
	{who: 'maling', in: EV.nope1 + 0.4, out: SEC.s1[1], pos: at(SPOT.maling), beats: [{at: 0, pose: 'bingung', expression: 'bingung', holding: 'palu', look: DOOR_MID}]},
	{who: 'joko', in: EV.ok1 - 0.9, out: SEC.s1[1], pos: at(SPOT.jokoS1), beats: [{at: 0, pose: 'menunjuk', expression: 'senang', look: DOOR_MID}]},
	// s2: the maling tries to lift the leaf off and gives up
	{
		who: 'maling',
		in: EV.try2[0] - 0.2,
		out: SEC.s2[1],
		pos: at(SPOT.maling),
		beats: [
			{at: 0, pose: 'semangat', expression: 'marah', holding: 'palu', look: DOOR_MID},
			{at: EV.ok2 - 0.4, pose: 'angkat-bahu', expression: 'sedih', holding: 'palu', look: 'cam'},
		],
	},
	// rangkuman: Bima on the path by his (now inward) door, Pak Joko beside him
	{who: 'bima', in: SEC.recap[0], out: SEC.cta[0] + 1.2, pos: at(SPOT.bimaRecap), beats: [{at: 0, pose: 'melambai', expression: 'senang', look: 'cam'}]},
	{who: 'joko', in: SEC.recap[0] + 0.3, out: SEC.cta[0] + 1.2, pos: at([SPOT.bimaRecap[0] - 0.1, 0.02, SPOT.bimaRecap[2] + 1.2]), beats: [{at: 0, pose: 'semangat', expression: 'senang', look: 'cam'}]},
];

const Figure: React.FC<{who: Who} & TokohProps> = ({who, ...p}) => {
	if (who === 'bima') return <MasBima {...p} />;
	if (who === 'joko') return <PakJoko {...p} />;
	if (who === 'bambang') return <PakBambang {...p} />;
	if (who === 'maling') return <Tokoh {...p} faceShape="kotak" skin="#B98058" hair="cepak" hairColor="#1A1A1A" headwear="kupluk" hatColor="#202124" mask="bandana" outfit="jaket" shirtColor="#26282C" pantsColor="#1C1D20" />;
	return <Tokoh {...p} />;
};

export const Cast: React.FC<{t: number; night: number}> = ({t, night}) => {
	const {width, height} = useVideoConfig();
	const pose = camPose(t);
	const screen = projector(pose, width, height);
	// hard rule: whatever stands behind a wall / ceiling / shut door is hidden by it (kit/Occlusion.ts)
	const view = makeView(pose, width, height);
	const occ = occludersAt(t);
	type L = {depth: number; el: React.ReactNode};
	const place = (key: string, p: V3, hM: number, look: Look, render: (x: number, y: number, h: number, faceRight: boolean) => React.ReactNode, near = 0.3): L | null => {
		const feet = screen(p);
		if (feet.depth < near) return null;
		const head = screen([p[0], p[1] + hM, p[2]]);
		const figPx = feet.y - head.y;
		if (figPx < 4 || feet.y < -400 || feet.y > height + 900 || feet.x < -400 || feet.x > width + 400) return null;
		const faceRight = look === 'cam' ? feet.x < width / 2 : screen(look).x > feet.x;
		const mask = occlusionMask(view, occ, p, hM);
		const el = render(feet.x, feet.y, figPx * BOX_PER_FIG, faceRight);
		return {
			depth: feet.depth,
			el: mask ? (
				<div key={key} style={{position: 'absolute', inset: 0, ...maskStyle(mask)}}>
					{el}
				</div>
			) : (
				<React.Fragment key={key}>{el}</React.Fragment>
			),
		};
	};
	const els: L[] = [];
	ACTORS.filter((a) => t >= a.in && t < a.out).forEach((a, i) => {
		const beat = [...a.beats].reverse().find((b) => t >= (b.at === 0 ? a.in : b.at)) ?? a.beats[0];
		const since = t - (beat.at === 0 ? a.in : beat.at);
		const hop = beat.at === 0 ? 0 : 0.1 * Math.max(0, Math.sin(Math.min(1, since / 0.3) * Math.PI));
		const p = a.pos(t);
		const l = place(`${a.who}-${i}`, [p[0], p[1] + hop, p[2]], HEIGHT_M[a.who], beat.look ?? 'cam', (x, y, h, fr) => (
			<Figure who={a.who} x={x} y={y} height={h} facing={fr ? 'kanan' : 'kiri'} time={t} pop={1} pose={beat.pose} expression={beat.expression} holding={beat.holding ?? 'none'} outline={false} />
		));
		if (l) els.push(l);
	});
	// the resepsi guests
	if (t >= SEC.m3[0] && t < SEC.s3[1]) {
		for (const g of GUESTS) {
			const s = guestAt(g, t);
			const look = g.look;
			const l = place(`g${g.id}`, s.p, g.h, [s.p[0] + s.dirX, s.p[1] + 1, s.p[2]], (x, y, h, fr) => (
				<Tokoh
					x={x}
					y={y}
					height={h}
					facing={fr ? 'kanan' : 'kiri'}
					time={t + g.id * 0.37}
					pop={1}
					pose={s.pose}
					expression={s.expression}
					outline={false}
					faceShape={look.face as TokohProps['faceShape']}
					skin={look.skin}
					hair={look.hair as TokohProps['hair']}
					hairColor={look.hairColor}
					headwear={look.headwear as TokohProps['headwear']}
					hatColor={look.hat}
					outfit={look.outfit as TokohProps['outfit']}
					shirtColor={look.shirt}
					pantsColor={look.pants}
					lashes={look.lashes}
				/>
			), t >= EV.bar3[0] && t < EV.push3 + 0.35 ? 2.7 : 1.6);
			if (l) els.push(l);
		}
	}
	els.sort((a, b) => b.depth - a.depth);
	// at night the figures sit in the dark too
	const dim = 1 - 0.15 * night;
	return <AbsoluteFill style={{pointerEvents: 'none', filter: night > 0.02 ? `brightness(${dim}) saturate(${1 - 0.3 * night})` : undefined}}>{els.map((l) => l.el)}</AbsoluteFill>;
};
