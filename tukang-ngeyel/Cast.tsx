/**
 * The pemeran live IN the 3D world: each stands on a world spot at real size and is projected with the scene
 * camera every frame. They are 2D billboards and ALWAYS face the camera (user rule); only `facing` is re-picked
 * per frame from who/what they look at. Mouths flap on their lines (estimated word timings until the VO).
 *
 *   Bu Rina (pemilik rumah) · Jefri (tukang ngeyel) · Pak Bambang (polisi) · Pak Joko (tukang senior)
 *   + warga: stickman cameo NPCs (not in the bank) who gather, film on their HPs and cheer.
 *
 * Billboards are drawn over the 3D canvas, so anyone standing behind the police car is clipped by the car's
 * projected silhouette (evenodd clip-path), and Jefri disappears into its rear door.
 */
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {mulberry32} from './kit/lib/textures';
import {Tokoh, type TokohProps, mouthOpen} from './kit/bank/tokoh-stickman';
import {BuRina} from './kit/bank/bu-rina';
import {Jefri} from './kit/bank/jefri';
import {PakJoko} from './kit/bank/pak-joko';
import {PakBambang} from './kit/bank/pak-bambang';
import {type CamPose, camPose, projector} from './camera';
import {carAt} from './carPath';
import {CAR_DIM} from './MobilPolisi';
import {CAR, HEIGHT_M, SPOT, type Who} from './spots';
import {VO_ENV} from './voEnv';
import {B, EV, LINES, type Spk, clamp01, inB, ramp} from './story';

type Look = V3 | 'cam';
type State = {pos: V3; pose: TokohProps['pose']; expression: TokohProps['expression']; holding?: TokohProps['holding']; look: Look; hop?: number; alpha?: number; scale?: number};

const lerpV = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const speaking = (t: number, spk: Spk) => LINES.some((l) => l.spk === spk && t >= l.s0 && t < l.s1);
/** Mouth openness from the VO take's loudness envelope (voEnv.ts, 30 per second); estimated words if no take. */
const talk = (t: number, spk: Spk) => {
	const l = LINES.find((x) => x.spk === spk && t >= x.s0 - 0.05 && t < x.s1 + 0.1);
	if (!l) return 0;
	const env = VO_ENV[l.id];
	if (!env) return mouthOpen(t, l.words);
	const i = Math.floor((t - l.s0) * 30);
	return i < 0 || i >= env.length ? 0 : Number(env[i]) / 9;
};
/** Little hop when a beat starts (0 → 0.12 m → 0). */
const hopAt = (t: number, a: number, h = 0.12) => (t < a || t > a + 0.3 ? 0 : h * Math.sin(((t - a) / 0.3) * Math.PI));
const walk = (t: number, a: number, b: number, from: V3, to: V3) => lerpV(from, to, clamp01((t - a) / (b - a)));
const moving = (t: number, a: number, b: number) => t > a && t < b;

// ---------------------------------------------------------------------------
// The four pemeran
// ---------------------------------------------------------------------------

const JOKO_Y: V3 = [5.4, 0, -2.6];
const BAMBANG_OUT: V3 = [CAR.x - 1.15, 0, CAR.park + 0.55];

const rina = (t: number): State | null => {
	const r = SPOT.rina;
	// in her living room from the first frame: on her phone until the talang spills, then startled
	if (t < EV.bocor + 0.2) return {pos: SPOT.rinaIn, pose: 'berdiri', expression: 'senang', look: 'cam', holding: 'hp'};
	if (t < B('keluar').t0) return {pos: SPOT.rinaIn, pose: 'bingung', expression: 'kaget', look: 'cam', hop: hopAt(t, EV.bocor + 0.2) || hopAt(t, B('rina1').t0 + 0.2)};
	if (t < B('keluar').t1 - 0.2) {
		const a = B('keluar').t0 + 0.2;
		const b = B('keluar').t1 - 0.3;
		return {pos: walk(t, a, b, SPOT.door, r), pose: moving(t, a, b) ? 'jalan' : 'pinggang', expression: 'marah', look: SPOT.jefri};
	}
	if (t < B('sirene').t0) {
		const sp = speaking(t, 'rina');
		return {pos: r, pose: sp ? 'menunjuk' : 'pinggang', expression: 'marah', look: SPOT.jefri, hop: inB(t, 'ribut') ? hopAt(t % 0.8 < 0.4 ? t : t - 0.4, Math.floor(t / 0.4) * 0.4, 0.05) : 0};
	}
	if (t < B('pergi').t0) {
		if (inB(t, 'rina5')) return {pos: r, pose: 'menunjuk', expression: 'sedih', look: SPOT.bambang};
		if (t < B('bambang1').t1) return {pos: r, pose: 'bingung', expression: 'kaget', look: SPOT.bambang};
		return {pos: r, pose: 'pinggang', expression: 'marah', look: SPOT.jefri};
	}
	if (t < B('bongkar').t0) {
		if (inB(t, 'pergi')) return {pos: r, pose: t > B('pergi').t1 - 2 ? 'melambai' : 'berdiri', expression: 'senang', look: [CAR.x, 0, -20]};
		return {pos: r, pose: speaking(t, 'rina') ? 'menunjuk' : 'berdiri', expression: 'senang', look: JOKO_Y};
	}
	if (t < B('reveal').t0) return null;
	const r2 = SPOT.rinaR2;
	const j2 = SPOT.jokoR2;
	if (t < B('rinaT').t0) return {pos: r2, pose: 'semangat', expression: 'senang', look: inB(t, 'reveal') ? 'cam' : j2, hop: hopAt(t, B('rina7').t0 + 0.2, 0.2) + hopAt(t, B('rina7').t0 + 0.9, 0.16)};
	// thanks → gemes → compliments (shy, hand to chin) before she dares to ask
	if (t < B('jokoT').t0) return {pos: r2, pose: 'semangat', expression: 'senang', look: j2, hop: hopAt(t, B('rinaT').t0 + 1.6, 0.12) + hopAt(t, B('rinaT').t0 + 2.1, 0.1) + hopAt(t, B('rinaT').t0 + 2.6, 0.08)};
	if (t < B('rinaP').t0) return {pos: r2, pose: 'berdiri', expression: 'senang', look: j2};
	if (t < B('jokoP').t0) return {pos: r2, pose: t < B('rinaP').t0 + 2.2 ? 'semangat' : 'berpikir', expression: 'senang', look: j2};
	if (t < B('rina8').t0) return {pos: r2, pose: 'berpikir', expression: 'senang', look: j2, hop: hopAt(t, B('jokoP').t0 + 0.8, 0.06)};
	if (t < B('joko6').t0) return {pos: r2, pose: 'berdiri', expression: 'senang', look: j2};
	if (t < B('rina9').t0) return {pos: r2, pose: 'bingung', expression: t < B('joko6').t0 + 1.2 ? 'kaget' : 'sedih', look: j2};
	if (t < B('tamat').t0) return {pos: r2, pose: t < B('rina9').t0 + 1.0 ? 'angkat-bahu' : 'melambai', expression: t < B('rina9').t0 + 1.0 ? 'sedih' : 'senang', look: j2};
	return {pos: r2, pose: 'melambai', expression: 'senang', look: 'cam'};
};

const jefri = (t: number): State | null => {
	const j = SPOT.jefri;
	if (t < B('keluar').t0 || t > EV.masuk + 0.45) return null;
	if (t < B('rina2').t0 + 0.6) return {pos: j, pose: 'berdiri', expression: 'senang', holding: 'hp', look: [6.5, 1, -2]};
	if (t < B('sirene').t0) {
		if (inB(t, 'jefri3') || inB(t, 'ribut')) return {pos: j, pose: 'menunjuk', expression: 'marah', look: SPOT.rina};
		if (speaking(t, 'jefri')) return {pos: j, pose: 'angkat-bahu', expression: 'senang', look: SPOT.rina};
		return {pos: j, pose: 'pinggang', expression: 'netral', look: SPOT.rina, holding: 'hp'};
	}
	if (t < B('tangkap').t0) {
		if (inB(t, 'jefri4')) return {pos: j, pose: 'menunjuk', expression: 'marah', look: SPOT.joko};
		if (inB(t, 'joko4')) return {pos: j, pose: 'bingung', expression: 'kaget', look: SPOT.joko, hop: hopAt(t, B('joko4').t1 - 1.0)};
		if (inB(t, 'bambang2')) return {pos: j, pose: 'bingung', expression: 'kaget', look: SPOT.bambang, hop: hopAt(t, B('bambang2').t1 - 1.2)};
		if (inB(t, 'jefri5')) return {pos: j, pose: 'bingung', expression: 'sedih', look: SPOT.bambang};
		return {pos: j, pose: 'angkat-bahu', expression: 'bingung', look: SPOT.bambang};
	}
	const [a, b] = EV.walk;
	const alpha = 1 - ramp(t, EV.masuk, EV.masuk + 0.4);
	return {pos: walk(t, a, b, j, SPOT.carDoor), pose: moving(t, a, b) ? 'jalan' : 'berdiri', expression: 'sedih', look: SPOT.carDoor, alpha, scale: 1 - 0.12 * ramp(t, EV.masuk, EV.masuk + 0.4)};
};

const bambang = (t: number): State | null => {
	const s = SPOT.bambang;
	if (t < EV.bambangOut || t > EV.carOut[0] - 0.3) return null;
	if (t < B('bambang1').t0 + 0.4) {
		const a = EV.bambangOut + 0.15;
		const b = B('bambang1').t0 + 0.3;
		return {pos: walk(t, a, b, BAMBANG_OUT, s), pose: moving(t, a, b) ? 'jalan' : 'berdiri', expression: 'marah', look: SPOT.rina};
	}
	if (t < B('tangkap').t0) {
		if (inB(t, 'bambang1')) return {pos: s, pose: 'pinggang', expression: 'marah', look: SPOT.rina};
		if (inB(t, 'bambang2')) return {pos: s, pose: 'menunjuk', expression: 'marah', look: SPOT.jefri};
		return {pos: s, pose: 'berpikir', expression: 'netral', look: speaking(t, 'joko') ? SPOT.joko : SPOT.rina};
	}
	const [a, b] = EV.walk;
	const beside: V3 = [SPOT.carDoor[0] + 0.25, 0, SPOT.carDoor[2] + 0.75];
	if (t < EV.masuk + 0.4) return {pos: walk(t, a, b, [s[0] - 0.4, 0, s[2] - 0.5], beside), pose: moving(t, a, b) ? 'jalan' : 'menunjuk', expression: 'netral', look: SPOT.carDoor};
	const a2 = EV.masuk + 0.5;
	const b2 = B('tangkap').t1 - 0.2;
	const alpha = 1 - ramp(t, b2 - 0.1, b2 + 0.3);
	return {pos: walk(t, a2, b2, beside, BAMBANG_OUT), pose: moving(t, a2, b2) ? 'jalan' : 'berdiri', expression: 'netral', look: BAMBANG_OUT, alpha};
};

const joko = (t: number): State | null => {
	const s = SPOT.joko;
	if (t < EV.jokoIn[0]) return null;
	if (t < EV.jokoIn[1]) {
		const [a, b] = EV.jokoIn;
		return {pos: walk(t, a, b, SPOT.jokoFrom, s), pose: 'jalan', expression: 'netral', look: s};
	}
	if (t < B('tangkap').t0) {
		if (inB(t, 'joko1') || inB(t, 'joko2') || inB(t, 'joko3')) return {pos: s, pose: inB(t, 'joko1') ? 'berpikir' : 'menunjuk', expression: 'netral', look: [0, 4, -3]};
		if (inB(t, 'joko4')) return {pos: s, pose: 'pinggang', expression: 'senang', look: SPOT.jefri};
		return {pos: s, pose: 'berdiri', expression: 'netral', look: speaking(t, 'bambang') ? SPOT.bambang : SPOT.rina};
	}
	if (t < B('bongkar').t0) {
		const [a, b] = EV.walk;
		const pos = walk(t, a + 0.3, b, s, JOKO_Y);
		if (inB(t, 'joko5')) return {pos, pose: 'semangat', expression: 'senang', look: SPOT.rina};
		return {pos, pose: moving(t, a + 0.3, b) ? 'jalan' : 'berdiri', expression: 'senang', look: inB(t, 'pergi') ? [CAR.x, 0, -20] : SPOT.rina};
	}
	if (t < B('kartu').t0) return {pos: [3.6, 0, -3.4], pose: 'menunjuk', expression: 'senang', holding: 'palu', look: [0, 4, -3]};
	if (t < B('reveal').t0) return null;
	const j2 = SPOT.jokoR2;
	const r2 = SPOT.rinaR2;
	if (inB(t, 'jokoT')) return {pos: j2, pose: 'angkat-bahu', expression: 'senang', look: r2};
	if (inB(t, 'jokoP')) return {pos: j2, pose: 'bingung', expression: 'senang', look: 'cam', hop: hopAt(t, B('jokoP').t0 + 0.2, 0.08)};
	if (t < B('kaget').t0) return {pos: j2, pose: 'berdiri', expression: 'senang', look: inB(t, 'reveal') ? 'cam' : r2};
	if (t < B('bayang').t0) return {pos: j2, pose: 'bingung', expression: 'kaget', look: r2, hop: hopAt(t, B('kaget').t0 + 0.15, 0.22)};
	if (t < B('joko6').t0) return {pos: j2, pose: 'berpikir', expression: 'senang', look: 'cam'};
	if (t < B('rina9').t0) return {pos: j2, pose: 'angkat-bahu', expression: 'senang', look: r2};
	if (t < B('tamat').t0) return {pos: j2, pose: 'berdiri', expression: 'senang', look: r2};
	return {pos: j2, pose: 'melambai', expression: 'senang', look: 'cam'};
};

// ---------------------------------------------------------------------------
// Warga (cameo NPCs): gather in the yard, along the near kerb and across the road
// ---------------------------------------------------------------------------

type Npc = {spot: V3; from: V3; at: number; leave: number; out: V3[]; props: Partial<TokohProps>; h: number; hp: boolean; seed: number};

const SKINS = ['#E8B98F', '#C68E62', '#A86F4C', '#D9A47A', '#B8805A', '#8E5B3F'];
const SHIRTS = ['#C0392B', '#2E86C1', '#F4D03F', '#7DCEA0', '#E59866', '#AF7AC5', '#5D6D7E', '#F5F5F5', '#1ABC9C', '#E74C3C', '#34495E', '#D35400'];
const PANTS = ['#2C3E50', '#5D4037', '#3F5D8A', '#4E4E4E', '#7B6A58', '#1F2A33'];
const NPC_SPOTS: V3[] = [
	// our yard, behind the argument
	[4.3, 0, -5.3], [5.1, 0, -5.7], [5.9, 0, -5.1], [3.5, 0, -6.2], [4.7, 0, -6.6], [5.8, 0, -6.6], [6.2, 0, -4.4],
	// across the road, in front of the neighbours' fences
	[13.6, 0, -1.6], [14.3, 0, -2.4], [13.8, 0, -3.5], [14.8, 0, -1.2], [14.5, 0, -4.6], [13.5, 0, -5.6], [15.2, 0, -3.3], [14.0, 0, -7.0], [13.6, 0, -8.6], [14.9, 0, -6.2], [13.7, 0, -10.2], [14.6, 0, -9.4],
];
const NPCS: Npc[] = (() => {
	const r = mulberry32(2026);
	const pick = <X,>(xs: readonly X[]) => xs[Math.floor(r() * xs.length)];
	const [a, b] = EV.crowd;
	const order = NPC_SPOTS.map((_, i) => i).sort(() => r() - 0.5);
	return NPC_SPOTS.map((spot, i) => {
		const female = r() < 0.45;
		const kid = r() < 0.15;
		const hair = female ? pick(['panjang', 'bob', 'kuncir', 'keriting'] as const) : pick(['cepak', 'pendek', 'jambul', 'botak', 'belah-tengah', 'spiky', 'keriting'] as const);
		const headwear = female ? pick(['hijab', 'kerudung', 'none', 'none'] as const) : pick(['none', 'none', 'peci', 'topi', 'kupluk', 'caping'] as const);
		const outfit = female ? pick(['daster', 'kaos', 'kemeja', 'batik'] as const) : pick(['kaos', 'kemeja', 'kemeja-kotak', 'batik', 'singlet', 'jaket', 'celemek'] as const);
		const dir = spot[0] > 12 ? 1 : -1;
		const from: V3 = spot[0] > 12 ? [spot[0] + 0.6, 0, spot[2] - 3.5] : spot[0] > 8 ? [spot[0], 0, spot[2] - 4] : [spot[0] + 1.2, 0, spot[2] - 2.5 * dir];
		// going home: the yard group walks out onto the road and down it, the far-side group back towards their houses
		const across = spot[0] > 12;
		const lane = 8.9 + (i % 3) * 0.25;
		const out: V3[] = across
			? [spot, [spot[0] + 0.7 + (i % 2) * 0.4, 0, spot[2] - 1.2], [spot[0] + 0.9 + (i % 2) * 0.4, 0, -34]]
			: [spot, [lane - 0.9, 0, spot[2] + 0.4], [lane, 0, spot[2] - 0.6], [lane, 0, -34]];
		return {
			spot,
			from,
			out,
			leave: EV.carOut[0] + 3.4 + r() * 0.6 + (order.indexOf(i) / NPC_SPOTS.length) * 6.5,
			at: a + (order.indexOf(i) / NPC_SPOTS.length) * (b - a),
			h: kid ? 1.15 + r() * 0.15 : female ? 1.52 + r() * 0.1 : 1.62 + r() * 0.14,
			hp: r() < 0.4,
			seed: i,
			props: {
				faceShape: pick(['bulat', 'oval', 'kotak', 'hati', 'tembem'] as const),
				skin: pick(SKINS),
				hair,
				hairColor: r() < 0.2 ? '#8A8A86' : '#1F1A18',
				headwear,
				hatColor: pick(['#3D5A80', '#7A3E48', '#C9707A', '#E9E2D0', '#2F4F4F', '#8E6C3A']),
				lashes: female,
				outfit,
				shirtColor: pick(SHIRTS),
				pantsColor: pick(PANTS),
				eyewear: r() < 0.12 ? 'kacamata' : 'none',
			},
		};
	});
})();

/** Point `d` metres along a polyline (clamped), plus the next corner to look at and whether the end is reached. */
const along = (pts: V3[], d: number): {p: V3; next: V3; done: boolean} => {
	for (let i = 0; i < pts.length - 1; i++) {
		const a = pts[i];
		const b = pts[i + 1];
		const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
		if (d <= L) return {p: lerpV(a, b, L > 0 ? d / L : 1), next: b, done: false};
		d -= L;
	}
	const e = pts[pts.length - 1];
	return {p: e, next: e, done: true};
};
const NPC_SPEED = 1.2; // m/s, an unhurried stroll home

const npcState = (n: Npc, t: number): State | null => {
	const end = B('bongkar').t0 + 1.2; // the time-lapse takes whoever is still strolling
	if (t < n.at || t > end) return null;
	const walkT = 1.6;
	if (t > n.leave) {
		// bubar pelan-pelan: turn, chat a little, stroll off; fade only once they are far down the road / at their gate
		const g = along(n.out, Math.max(0, t - n.leave - 0.5) * NPC_SPEED);
		const far = (1 - ramp(-g.p[2], 17, 22)) * (1 - ramp(t, end - 1.2, end));
		if (far <= 0.01) return null;
		return {pos: g.p, pose: t < n.leave + 0.5 ? 'berdiri' : 'jalan', expression: (n.seed % 3) === 0 ? 'netral' : 'senang', look: g.next, alpha: far};
	}
	const alpha = 1;
	const pos = walk(t, n.at, n.at + walkT, n.from, n.spot);
	if (t < n.at + walkT) return {pos, pose: 'jalan', expression: 'kaget', look: n.spot, alpha: ramp(t, n.at, n.at + 0.3)};
	const ph = (n.seed * 0.37) % 1;
	const focus: V3 = [5.1, 1, -2.1];
	if (t > EV.carOut[0] + 0.5) return {pos, pose: ph < 0.5 ? 'semangat' : 'melambai', expression: 'senang', look: [CAR.x, 0, -20], hop: hopAt(t, EV.carOut[0] + 0.5 + ph * 1.5, 0.14), alpha};
	if (t > EV.masuk - 0.4) return {pos, pose: ph < 0.6 ? 'semangat' : 'menunjuk', expression: 'senang', look: SPOT.carDoor, alpha};
	if (n.hp) return {pos, pose: 'berdiri', expression: ph < 0.5 ? 'kaget' : 'netral', holding: 'hp', look: focus};
	const poses: TokohProps['pose'][] = ['berpikir', 'pinggang', 'menunjuk', 'bingung', 'berdiri'];
	const exprs: TokohProps['expression'][] = ['kaget', 'bingung', 'netral', 'kaget', 'sedih'];
	const k = Math.floor((t + ph * 7) / 2.3 + n.seed) % poses.length;
	return {pos, pose: poses[k], expression: exprs[(k + n.seed) % exprs.length], look: focus};
};

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

const Figure: React.FC<{who: Who | 'npc'; npc?: Npc} & TokohProps> = ({who, npc, ...p}) => {
	if (who === 'rina') return <BuRina {...p} />;
	if (who === 'jefri') return <Jefri {...p} />;
	if (who === 'joko') return <PakJoko {...p} />;
	if (who === 'bambang') return <PakBambang {...p} />;
	return <Tokoh {...npc!.props} {...p} />;
};

/** Tokoh viewBox: 640 tall, feet at 600, crown ≈ 70. */
const BOX_PER_FIG = 640 / (600 - 70);

/** The police car's silhouette on screen (convex hull of its box) + its depth. */
const carHull = (t: number, pose: CamPose, width: number, height: number) => {
	const c = carAt(t);
	if (!c.visible) return null;
	const screen = projector(pose, width, height);
	const hw = CAR_DIM.W / 2 + 0.08;
	const hl = CAR_DIM.L / 2 + 0.04;
	const cs = Math.cos(c.h);
	const sn = Math.sin(c.h);
	const pts: {x: number; y: number}[] = [];
	let depth = Infinity;
	for (const lx of [-hw, hw])
		for (const lz of [-hl, hl])
			for (const y of [0, 1.0, 1.72]) {
				const inset = y > 1.5 ? 0.82 : 1;
				const wx = c.x + lx * inset * cs + lz * (y > 1.5 ? 0.78 : 1) * sn;
				const wz = c.z - lx * inset * sn + lz * (y > 1.5 ? 0.78 : 1) * cs;
				const s = screen([wx, y, wz]);
				if (s.depth < 0.2) return null;
				depth = Math.min(depth, s.depth);
				pts.push({x: s.x, y: s.y});
			}
	// convex hull (monotone chain)
	pts.sort((a, b) => a.x - b.x || a.y - b.y);
	const cross = (o: {x: number; y: number}, a: {x: number; y: number}, b: {x: number; y: number}) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
	const lower: typeof pts = [];
	for (const p of pts) {
		while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
		lower.push(p);
	}
	const upper: typeof pts = [];
	for (const p of [...pts].reverse()) {
		while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
		upper.push(p);
	}
	const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)];
	/** Does the box sit between the camera and world point q (slab test in car space)? */
	const toLocal = (q: V3) => {
		const dx = q[0] - c.x;
		const dz = q[2] - c.z;
		return [dx * cs - dz * sn, q[1], dx * sn + dz * cs] as V3;
	};
	const cam = toLocal(pose.p);
	const occludes = (q: V3) => {
		const b = toLocal(q);
		let t0 = 0;
		let t1 = 1;
		const lo = [-hw + 0.08, 0.1, -hl];
		const hi = [hw - 0.08, 1.55, hl];
		for (let a = 0; a < 3; a++) {
			const d = b[a] - cam[a];
			if (Math.abs(d) < 1e-6) {
				if (cam[a] < lo[a] || cam[a] > hi[a]) return false;
				continue;
			}
			let u0 = (lo[a] - cam[a]) / d;
			let u1 = (hi[a] - cam[a]) / d;
			if (u0 > u1) [u0, u1] = [u1, u0];
			t0 = Math.max(t0, u0);
			t1 = Math.min(t1, u1);
			if (t0 > t1) return false;
		}
		return t1 < 0.999;
	};
	return {depth, occludes, path: `M0 0 H${width} V${height} H0 Z M${hull.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L')} Z`};
};

export const Cast: React.FC<{t: number}> = ({t}) => {
	const {width, height} = useVideoConfig();
	const pose = camPose(t);
	const screen = projector(pose, width, height);
	const hull = carHull(t, pose, width, height);
	const all: {who: Who | 'npc'; s: State; h: number; npc?: Npc; spk?: Spk}[] = [];
	const push = (who: Who, s: State | null) => s && all.push({who, s, h: HEIGHT_M[who], spk: who});
	push('rina', rina(t));
	push('jefri', jefri(t));
	push('bambang', bambang(t));
	push('joko', joko(t));
	for (const n of NPCS) {
		const s = npcState(n, t);
		if (s) all.push({who: 'npc', s, h: n.h, npc: n});
	}
	const els = all
		.map(({who, s, h, npc, spk}, i) => {
			const p = s.pos;
			const feet = screen(p);
			if (feet.depth < 0.3) return null;
			const head = screen([p[0], p[1] + h, p[2]]);
			const figPx = (feet.y - head.y) * (s.scale ?? 1);
			if (figPx < 4 || feet.x < -400 || feet.x > width + 400) return null;
			const faceRight = s.look === 'cam' ? feet.x < width / 2 : screen(s.look).x > feet.x;
			const pxPerM = figPx / h;
			const fig = (
				<Figure
					who={who}
					npc={npc}
					x={feet.x}
					y={feet.y - (s.hop ?? 0) * pxPerM}
					height={figPx * BOX_PER_FIG}
					facing={faceRight ? 'kanan' : 'kiri'}
					time={t + (npc ? npc.seed * 0.7 : 0)}
					pop={1}
					pose={s.pose}
					expression={s.expression}
					holding={s.holding ?? 'none'}
					talk={spk ? talk(t, spk) : 0}
					outline={false}
				/>
			);
			const behindCar = hull && (hull.occludes([p[0], p[1] + 0.3, p[2]]) || hull.occludes([p[0], p[1] + h * 0.8, p[2]]));
			return {
				depth: feet.depth,
				el: (
					<AbsoluteFill key={`${who}-${npc?.seed ?? i}`} style={{opacity: s.alpha ?? 1, clipPath: behindCar ? `path(evenodd, '${hull!.path}')` : undefined}}>
						{fig}
					</AbsoluteFill>
				),
			};
		})
		.filter((x): x is NonNullable<typeof x> => x !== null)
		.sort((a, b) => b.depth - a.depth);
	return <AbsoluteFill style={{pointerEvents: 'none'}}>{els.map((l) => l.el)}</AbsoluteFill>;
};
