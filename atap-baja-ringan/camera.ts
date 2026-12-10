/**
 * Camera: one key list per section (hard cuts between sections) plus the dialogue rig.
 *
 * Dialogue rule (user): while pemeran talk the shot is a close-up on whoever speaks; when the speaker
 * changes the camera SLIDES to them (no cut, no re-frame). The rig frames the speaker's head from the
 * front (+z), and between turns eases the framing from one head to the next. Inside a section the rig
 * blends in and out of the section's own key path.
 * Shared by the 3D scene and the pemeran (Cast projects their world spots with the same pose).
 */
import {Easing} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {IO, type Key, WHIP, lerp3, noise} from './kit/HookScene';
import {LAMP_ANCHOR} from './kit/bank/main-house';
import {HEIGHT_M, KOPONG, SPOT, STACK, WT} from './spots';
import {EV, SEC, type Sec, type Speaker, TURNS, ramp, secAt} from './story';

const LIN = (x: number) => x;
export type CamPose = {p: V3; tg: V3; fov: number};
type CKey = Key & {via?: V3};

/** Keys with an optional `via` control point: that segment follows a quadratic curve (the glide). */
const sample = (keys: CKey[], t: number): CamPose => {
	let i = 0;
	while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
	const a = keys[i];
	const b = keys[i + 1];
	const raw = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
	const k = (b.ease ?? IO)(raw);
	const p: V3 = b.via
		? ([0, 1, 2].map((j) => (1 - k) * (1 - k) * a.p[j] + 2 * k * (1 - k) * b.via![j] + k * k * b.p[j]) as V3)
		: lerp3(a.p, b.p, k);
	// on a curved glide the aim leads the body, so the camera looks down the street at where it is going
	const kt = b.via ? 1 - Math.pow(1 - raw, 3) : k;
	return {p, tg: lerp3(a.tg, b.tg, kt), fov: a.fov + (b.fov - a.fov) * k};
};

// ---------------------------------------------------------------------------
// Dialogue rig
// ---------------------------------------------------------------------------

type Who = Exclude<Speaker, 'narr'>;
type DSec = keyof typeof SPOT;

/** Close-up of one pemeran (the cartoon head is big, so this frames them from the knees up with headroom
 *  under the TopicHeader): camera in front (+z), a touch to the side, aimed at the chest. */
const closeUp = (feet: V3, who: Who, side = 0.25, dist = 4.0): CamPose => {
	const chest = feet[1] + HEIGHT_M[who] * 0.6;
	return {p: [feet[0] + side, chest + 0.3, feet[2] + dist], tg: [feet[0], chest - 0.05, feet[2]], fov: 30};
};

/** Dialogue windows: [section, from, to, who is framed before the first line]. */
const DLG: {sec: DSec; t0: number; t1: number; first: Who; react?: {who: Who; t0: number}[]}[] = [
	{sec: 'masjid', t0: SEC.masjid[0], t1: EV.glide[0], first: 'darmo'},
	{sec: 'kosong', t0: 39.5, t1: 43.8, first: 'jefri'},
	// "Jef! Helm!": slide to Jefri as the helm lands on him, back to Joko for the rest of the line
	{sec: 'genteng', t0: 47.5, t1: 52.9, first: 'joko', react: [{who: 'jefri', t0: EV.helm - 0.05}, {who: 'joko', t0: EV.helm + 1.5}]},
	{sec: 'bongkar', t0: 65.0, t1: SEC.bongkar[1], first: 'joko'},
	{sec: 'rangka', t0: 85.3, t1: SEC.rangka[1], first: 'jefri'},
	{sec: 'beres', t0: 105.6, t1: 111.3, first: 'darmo'},
];
const BLEND = 0.7; // s to ease into / out of the rig inside a section
const SLIDE = 0.6; // s the camera takes to slide to the next speaker

const spotOf = (sec: DSec, who: Who): V3 => (SPOT[sec] as Record<string, V3>)[who];

/** Rig pose for a window at t: framed on the current speaker, sliding when the speaker changes. */
const rigPose = (d: (typeof DLG)[number], t: number): CamPose => {
	const turns = [
		...TURNS.filter((x) => x.sec === d.sec && x.who !== 'narr' && x.t1 > d.t0 - 0.5 && x.t0 < d.t1).map((x) => ({who: x.who, t0: x.t0})),
		...(d.react ?? []).map((r) => ({who: r.who as Speaker, t0: r.t0 + 0.3})),
	].sort((a, b) => a.t0 - b.t0);
	const sideOf = (who: Who) => (spotOf(d.sec, who)[0] < 0 ? -0.25 : 0.25);
	const pose = (who: Who) => {
		if (d.sec === 'bongkar') {
			// Pak Joko + the hollow timber he holds up, a little wider
			const c = closeUp(spotOf('bongkar', 'joko'), 'joko', 0.2, 3.8);
			const tg = lerp3(c.tg, KOPONG, 0.55);
			return {p: [tg[0] + 0.2, c.p[1], c.p[2]] as V3, tg, fov: 33};
		}
		return closeUp(spotOf(d.sec, who), who, sideOf(who));
	};
	let cur = pose(d.first);
	let prev = d.first;
	for (const x of turns) {
		const who = x.who as Who;
		if (who === prev) continue;
		const s0 = x.t0 - 0.3;
		if (t < s0) break;
		const k = ramp(t, s0, s0 + SLIDE);
		const next = pose(who);
		cur = {p: lerp3(cur.p, next.p, k), tg: lerp3(cur.tg, next.tg, k), fov: cur.fov + (next.fov - cur.fov) * k};
		prev = who;
		if (k < 1) break;
	}
	return cur;
};

// ---------------------------------------------------------------------------
// Section paths
// ---------------------------------------------------------------------------

/** Shot 0: Pak Darmo's house from the street, 3/4 front-right, late afternoon. The loop ends here. */
export const HOOK0: CKey = {t: 0, p: [9.6, 4.6, 13.8], tg: [0.1, 2.9, -3.0], fov: 36};

const MCB_AT: V3 = [2.62, 1.6, -0.5];

const CAM: Partial<Record<Sec | 'end', CKey[]>> = {
	hook: [HOOK0, {t: 1.2, p: [8.6, 5.2, 11.6], tg: [0.1, 3.3, -3.0], fov: 35}, {t: SEC.hook[1], p: [6.6, 5.6, 8.6], tg: [0.0, 3.6, -3.0], fov: 34, ease: LIN}],
	kosong: [
		// glide: up off the serambi, over the street, down into the cutaway living room (sore → pagi)
		{t: EV.glide[0], ...closeUp(SPOT.masjid.darmo, 'darmo', -0.25)},
		{t: 32.4, p: [0.6, 14.0, -37.0], tg: [3.0, 6.0, -8.0], fov: 40, ease: Easing.in(Easing.cubic)},
		{t: EV.glide[1], p: [2.9, 2.7, 8.6], tg: [0.2, 1.35, -3.0], fov: 40, via: [9.0, 18.0, 10.0], ease: Easing.out(Easing.cubic)},
		{t: 36.9, p: [2.6, 2.6, 7.9], tg: [0.1, 1.3, -3.0], fov: 40, ease: LIN},
		// MCB, then the lamp
		{t: 37.4, p: [5.6, 2.0, 2.9], tg: [MCB_AT[0], MCB_AT[1] - 0.15, MCB_AT[2] - 0.3], fov: 34, ease: WHIP},
		{t: 38.1, p: [5.4, 2.0, 2.6], tg: [MCB_AT[0], MCB_AT[1] - 0.15, MCB_AT[2] - 0.3], fov: 34, ease: LIN},
		{t: 38.5, p: [1.3, 1.55, 4.4], tg: LAMP_ANCHOR, fov: 36, ease: IO},
		{t: 39.5, p: [1.2, 1.55, 4.1], tg: LAMP_ANCHOR, fov: 36, ease: LIN},
		// (dialogue rig 39.5–43.8), then wide on the sofa going out through the door
		{t: 43.8, p: [3.4, 2.3, 7.4], tg: [1.6, 1.1, -2.6], fov: 40},
		{t: SEC.kosong[1], p: [3.7, 2.3, 7.2], tg: [2.0, 1.0, -2.4], fov: 40, ease: LIN},
	],
	genteng: [
		// roof level from the street side: Jefri up on the tiles, the ladder, the yard below
		{t: SEC.genteng[0], p: [9.4, 5.6, 8.0], tg: [2.0, 3.5, -2.6], fov: 38},
		{t: 47.4, p: [9.0, 5.4, 7.4], tg: [2.2, 3.3, -2.6], fov: 38, ease: LIN},
		{t: 52.9, p: [9.6, 5.8, 8.0], tg: [2.0, 3.2, -3.0], fov: 40},
		{t: SEC.genteng[1], p: [8.2, 4.4, 5.4], tg: [STACK[0] - 1.0, 1.6, -3.6], fov: 40, ease: LIN},
	],
	bongkar: [
		// gable-end cutaway: the whole roof section along the ridge, layer by layer
		{t: SEC.bongkar[0], p: [1.8, 4.4, 11.2], tg: [0.0, 2.9, -3.0], fov: 38},
		{t: 64.8, p: [1.5, 4.1, 10.2], tg: [0.0, 2.7, -3.0], fov: 38, ease: LIN},
		{t: SEC.bongkar[1], p: [1.2, 3.0, 6.0], tg: [0.0, 2.2, -2.0], fov: 38, ease: LIN},
	],
	ring: [
		// no roof: high 3/4 down onto the wall tops, then the drill on the right wall
		{t: SEC.ring[0], p: [9.6, 12.0, 9.4], tg: [0.0, 1.6, -3.3], fov: 38},
		{t: EV.angkur[0] - 0.4, p: [9.0, 11.4, 8.6], tg: [0.0, 1.6, -3.3], fov: 38, ease: LIN},
		{t: EV.angkur[0] + 0.2, p: [4.0, WT + 1.35, -0.5], tg: [2.42, WT + 0.05, -2.84], fov: 34, ease: WHIP},
		{t: SEC.ring[1], p: [3.9, WT + 1.3, -0.65], tg: [2.42, WT + 0.05, -2.84], fov: 34, ease: LIN},
	],
	rangka: [
		// yard: the truss is screwed together flat on the ground
		{t: SEC.rangka[0], p: [3.3, 4.0, 3.2], tg: [7.4, 0.5, -4.0], fov: 40},
		{t: EV.naik[0] - 0.2, p: [3.5, 3.9, 2.8], tg: [7.4, 0.5, -4.0], fov: 40, ease: LIN},
		// up to the wall tops: trusses go up one by one, ±1 m apart, bracing
		{t: EV.naik[0] + 0.6, p: [6.4, 6.6, 5.2], tg: [0.0, 3.6, -3.0], fov: 38, ease: IO},
		{t: EV.jarak[0], p: [6.0, 6.3, 4.6], tg: [0.0, 3.6, -3.0], fov: 38, ease: LIN},
		{t: EV.jarak[0] + 0.5, p: [2.2, 4.8, 1.8], tg: [0.0, 3.9, -1.6], fov: 36, ease: IO},
		{t: 85.3, p: [2.0, 4.7, 1.6], tg: [0.0, 3.9, -1.6], fov: 36, ease: LIN},
	],
	tutup: [
		{t: SEC.tutup[0], p: [8.2, 4.8, 6.2], tg: [1.6, 3.4, -3.0], fov: 38},
		{t: EV.rengJarak[0], p: [7.8, 4.7, 5.8], tg: [1.6, 3.4, -3.0], fov: 38, ease: LIN},
		{t: EV.rengJarak[0] + 0.5, p: [3.9, 4.4, 0.2], tg: [1.7, 3.6, -1.0], fov: 34, ease: IO},
		{t: EV.gentengOn[0], p: [3.8, 4.4, 0.0], tg: [1.7, 3.6, -1.0], fov: 34, ease: LIN},
		{t: EV.gentengOn[0] + 0.6, p: [8.6, 5.2, 6.8], tg: [1.2, 3.4, -3.0], fov: 38, ease: IO},
		{t: SEC.tutup[1], p: [9.2, 5.6, 7.6], tg: [1.0, 3.5, -3.0], fov: 38, ease: LIN},
	],
	plafon: [
		{t: SEC.plafon[0], p: [1.4, 1.7, 6.0], tg: [0.0, 2.3, -3.0], fov: 40},
		{t: EV.lampOn - 0.4, p: [1.2, 1.65, 5.2], tg: [0.0, 2.35, -3.0], fov: 40, ease: LIN},
		{t: SEC.plafon[1], p: [1.0, 1.7, 4.4], tg: LAMP_ANCHOR, fov: 38, ease: IO},
	],
	beres: [
		{t: SEC.beres[0], p: [2.6, 2.3, 7.4], tg: [0.2, 1.2, -3.0], fov: 40},
		{t: 105.6, p: [2.4, 2.2, 7.0], tg: [0.2, 1.2, -3.0], fov: 40, ease: LIN},
		{t: 111.3, p: [2.4, 2.2, 7.0], tg: [0.2, 1.2, -3.0], fov: 40},
		{t: SEC.beres[1], p: [6.0, 3.6, 11.0], tg: [0.1, 2.4, -3.0], fov: 38, ease: IO},
	],
	end: [
		{t: SEC.recap[0], p: [6.0, 3.6, 11.0], tg: [0.1, 2.4, -3.0], fov: 38},
		{t: SEC.cta[0], p: [8.2, 4.2, 12.6], tg: [0.1, 2.7, -3.0], fov: 36, ease: LIN},
		{t: SEC.back[0], p: [10.4, 5.0, 15.0], tg: [0.1, 2.9, -3.0], fov: 36, ease: LIN},
		{t: SEC.back[1], p: HOOK0.p, tg: HOOK0.tg, fov: HOOK0.fov, ease: IO},
	],
};

const pathPose = (t: number): CamPose => {
	const s = secAt(t);
	if (s === 'masjid') return closeUp(SPOT.masjid.darmo, 'darmo', -0.25);
	const keys = s === 'recap' || s === 'cta' || s === 'back' ? CAM.end! : CAM[s]!;
	return sample(keys, t);
};

const mix = (a: CamPose, b: CamPose, k: number): CamPose => ({p: lerp3(a.p, b.p, k), tg: lerp3(a.tg, b.tg, k), fov: a.fov + (b.fov - a.fov) * k});

/** Camera pose at story time t (dialogue rig blended over the section path, plus a whisper of handheld). */
export const camPose = (t: number): CamPose => {
	let pose = pathPose(t);
	const d = DLG.find((x) => t >= x.t0 && t < x.t1);
	if (d) {
		const sec = SEC[d.sec as Sec];
		const kin = d.t0 <= sec[0] ? 1 : ramp(t, d.t0, d.t0 + BLEND);
		const kout = d.t1 >= sec[1] ? 1 : 1 - ramp(t, d.t1 - BLEND, d.t1);
		pose = mix(pose, rigPose(d, t), Math.min(kin, kout));
	}
	const a = 0.004;
	return {p: [pose.p[0] + noise(t * 0.25, 1) * a, pose.p[1] + noise(t * 0.25, 2) * a, pose.p[2]], tg: pose.tg, fov: pose.fov};
};

