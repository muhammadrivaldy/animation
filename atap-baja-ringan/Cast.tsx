/**
 * The pemeran live IN the 3D world: each stands on a real spot (serambi, living-room floor, roof, ladder,
 * wall top) at real size and is projected with the scene camera every frame, so they slide, shrink and
 * grow with every camera move. They are 2D billboards and ALWAYS face the camera, whatever the orbit
 * (user rule); only `facing` (kanan / kiri) is re-picked per frame from where their partner or target is
 * on screen, so after an orbit they still look at each other.
 *   Pak Darmo (pemilik rumah, ketua RT) · Pak Joko (tukang senior) · Jefri (kenek).
 * Mouths: talk = mouthOpen(t, words) from the speaker's word windows (estimated from TURNS until the
 * VO is transcribed; timing.ts then supplies the Scribe words mapped to the story clock).
 */
import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {type TokohProps} from './kit/bank/tokoh-stickman';
import {PakDarmo, type SpokenWord, mouthOpen} from './kit/bank/pak-darmo';
import {Jefri} from './kit/bank/jefri';
import {PakJoko} from './kit/bank/pak-joko';
import {HOUSE} from './kit/layout';
import {ROOF_TOP} from './kit/bank/main-house';
import {camPose} from './camera';
import {FL, HEIGHT_M, KOPONG, RAKIT, SPOT, onLadder} from './spots';
import {EV, SEC, type Speaker, TURNS, clamp01, ramp} from './story';
import {SPOKEN} from './timing';

type Who = Exclude<Speaker, 'narr'>;
type Look = Who | V3 | 'cam';
type Beat = {at: number; pose?: TokohProps['pose']; expression?: TokohProps['expression']; holding?: TokohProps['holding']; look?: Look};
type Actor = {who: Who; in: number; out: number; pos: (t: number) => V3; beats: Beat[]; headwear?: (t: number) => {hat: TokohProps['headwear']; pop: number}};

/** Tokoh viewBox: 640 tall, feet at 600, crown ≈ 70. */
const BOX_PER_FIG = 640 / (600 - 70);

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (x: number) => {
	const k = clamp01(x);
	return k * k * (3 - 2 * k);
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const at = (p: V3) => () => p;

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
				return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
			}
		}
		return keys[keys.length - 1][1];
	};

// ---------------------------------------------------------------------------
// Furniture carriers: same path as main-house's Mover (home → inside the door → out into the yard)
// ---------------------------------------------------------------------------

type Piece = 'meja' | 'kursi' | 'sofa';
const HOME: Record<Piece, [number, number]> = {meja: [-1.05, -3.85], kursi: [-1.9, -2.9], sofa: [-0.95, -5.5]};
const WINDOW: Record<Piece, [number, number]> = {meja: [0, 0.2], kursi: [0.2, 0.4], sofa: [0.4, 0.6]};
const DOOR_IN: [number, number] = [HOUSE.x1 - 0.45, -1.9];
const DOOR_OUT: [number, number] = [HOUSE.x1 + 1.7, -1.9];

/** `perabot` at story time t (main-house prop): out in tahap 1, back in at the end. */
export const perabotAt = (t: number) => {
	if (t >= SEC.beres[0]) return 1 - ramp(t, EV.perabotBack[0], EV.perabotBack[1], (x) => x);
	if (t >= EV.perabotB[0]) return 0.6 + 0.4 * ramp(t, EV.perabotB[0], EV.perabotB[1], (x) => x);
	if (t >= EV.sofa[0]) return 0.4 + 0.2 * ramp(t, EV.sofa[0], EV.sofa[1], (x) => x);
	if (t >= SEC.kosong[0]) return 0.4 * ramp(t, EV.perabotA[0], EV.perabotA[1], (x) => x);
	return 0;
};

/** Where a carrier walks: the piece's displacement applied to `from` (a spot beside the piece at home). */
const carry =
	(p: Piece, from: V3) =>
	(t: number): V3 => {
		const [a, b] = WINDOW[p];
		const q = clamp01((perabotAt(t) - a) / (b - a));
		const h = HOME[p];
		let x = h[0];
		let z = h[1];
		let dy = 0;
		if (q < 0.6) {
			const k = smooth(q / 0.6);
			x = lerp(h[0], DOOR_IN[0], k);
			z = lerp(h[1], DOOR_IN[1], k);
		} else {
			const k = smooth((q - 0.6) / 0.4);
			x = lerp(DOOR_IN[0], DOOR_OUT[0], k);
			z = DOOR_IN[1];
			dy = -FL * k;
		}
		return [from[0] + x - h[0], from[1] + dy, from[2] + z - h[1]];
	};

// ---------------------------------------------------------------------------
// The cast, section by section
// ---------------------------------------------------------------------------

const S = SPOT;
const T = (who: Who, n: number) => TURNS.filter((x) => x.who === who)[n];

const ACTORS: Actor[] = [
	// MASJID: Darmo (left) asks, Joko (right) explains; the camera slides between them.
	{
		who: 'darmo',
		in: SEC.masjid[0],
		out: SEC.kosong[0] + 1.2,
		pos: at(S.masjid.darmo),
		beats: [
			{at: 0, pose: 'bingung', expression: 'bingung', look: 'joko'},
			{at: 12.6, pose: 'berpikir', expression: 'netral', look: 'joko'},
			{at: 20.4, pose: 'berpikir', expression: 'bingung', look: 'joko'},
			{at: 22.4, pose: 'berdiri', expression: 'netral', look: 'joko'},
			{at: EV.rtJoke, pose: 'bingung', expression: 'kaget', look: 'cam'},
			{at: 29.0, pose: 'angkat-bahu', expression: 'senang', look: 'joko'},
		],
	},
	{
		who: 'joko',
		in: SEC.masjid[0],
		out: SEC.kosong[0] + 1.2,
		pos: at(S.masjid.joko),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'senang', look: 'darmo'},
			{at: EV.pertama, pose: 'menunjuk', expression: 'senang', look: 'darmo'},
			{at: 15.2, pose: 'berpikir', expression: 'netral', look: 'darmo'},
			{at: EV.kedua, pose: 'menunjuk', expression: 'senang', look: 'darmo'},
			{at: T('joko', 1).t0, pose: 'pinggang', expression: 'netral', look: 'darmo'},
			{at: 29.0, pose: 'semangat', expression: 'senang', look: 'darmo'},
		],
	},

	// TAHAP 1: meja + kursi carried out, then the sofa gag at either end of the sofa, then both carry it out.
	{
		who: 'jefri',
		in: EV.glide[1] - 0.3,
		out: EV.mcb[0],
		pos: carry('meja', [-1.05, FL, -3.35]),
		beats: [{at: 0, pose: 'semangat', expression: 'senang', look: [4, 1, -1.9]}],
	},
	{
		who: 'joko',
		in: EV.glide[1] - 0.3,
		out: EV.mcb[0],
		pos: carry('kursi', [-1.6, FL, -2.3]),
		beats: [{at: 0, pose: 'berdiri', expression: 'senang', look: [4, 1, -1.9]}],
	},
	{
		who: 'jefri',
		in: 39.0,
		out: SEC.kosong[1],
		pos: (t) => (t < EV.sofa[0] ? S.kosong.jefri : carry('sofa', S.kosong.jefri)(t)),
		beats: [
			{at: 0, pose: 'semangat', expression: 'senang', look: 'joko'},
			{at: 41.2, pose: 'bingung', expression: 'kaget', look: 'joko'}, // it does not budge
			{at: 42.5, pose: 'angkat-bahu', expression: 'senang', look: 'joko'},
			{at: EV.sofa[0], pose: 'semangat', expression: 'senang', look: [4, 1, -1.9]},
		],
	},
	{
		who: 'joko',
		in: 39.0,
		out: SEC.kosong[1],
		pos: (t) => (t < EV.sofa[0] ? S.kosong.joko : carry('sofa', S.kosong.joko)(t)),
		beats: [
			{at: 0, pose: 'pinggang', expression: 'netral', look: 'jefri'},
			{at: T('joko', 2).t0 - 0.2, pose: 'menunjuk', expression: 'marah', look: 'jefri'},
			{at: EV.sofa[0], pose: 'semangat', expression: 'senang', look: [4, 1, -1.9]},
		],
	},

	// TAHAP 2: Jefri bare-headed on the roof throws a tile; Joko on the ladder: "Jef! Helm!" → helm pops on.
	{
		who: 'jefri',
		in: SEC.genteng[0],
		out: SEC.genteng[1],
		pos: (t) => (t < 53.0 ? S.genteng.jefri : track([[53.0, S.genteng.jefri], [54.2, [2.1, S.genteng.jefri[1] - 0.5, -2.4]]])(t)),
		beats: [
			{at: 0, pose: 'semangat', expression: 'senang', look: [6, 0, -3]},
			{at: EV.throwTile[1], pose: 'angkat-bahu', expression: 'senang', look: 'joko'},
			{at: EV.helm, pose: 'bingung', expression: 'kaget', look: 'joko'},
			{at: 50.4, pose: 'berdiri', expression: 'sedih', look: 'joko'},
			{at: 53.0, pose: 'semangat', expression: 'senang', look: [4, 0, -4.5]},
		],
		headwear: (t) => ({hat: t >= EV.helm ? 'helm-proyek' : 'none', pop: ramp(t, EV.helm, EV.helm + 0.25)}),
	},
	{
		who: 'joko',
		in: SEC.genteng[0],
		out: SEC.genteng[1],
		pos: at(S.genteng.joko),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'netral', look: 'jefri'},
			{at: EV.throwTile[1], pose: 'bingung', expression: 'kaget', look: 'jefri'},
			{at: T('joko', 3).t0 - 0.1, pose: 'menunjuk', expression: 'marah', look: 'jefri'},
			{at: 50.9, pose: 'menunjuk', expression: 'netral', look: 'jefri'},
			{at: 51.6, pose: 'semangat', expression: 'senang', look: 'jefri'},
		],
	},

	// TAHAP 3: Joko shows Darmo the hollow timber.
	{
		who: 'joko',
		in: 64.9,
		out: SEC.bongkar[1],
		pos: at(S.bongkar.joko),
		beats: [
			{at: 0, pose: 'menunjuk', expression: 'netral', look: KOPONG},
			{at: EV.kopong, pose: 'menunjuk', expression: 'sedih', look: 'darmo'},
		],
	},
	{
		who: 'darmo',
		in: 64.9,
		out: SEC.bongkar[1],
		pos: at(S.bongkar.darmo),
		beats: [
			{at: 0, pose: 'berpikir', expression: 'netral', look: KOPONG},
			{at: EV.kopong + 0.1, pose: 'bingung', expression: 'kaget', look: KOPONG},
		],
	},

	// TAHAP 4: Joko on the ladder drills the angkur holes.
	{
		who: 'joko',
		in: SEC.ring[0],
		out: EV.angkur[0] - 0.2,
		pos: at(onLadder(1.85)),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'netral', look: [0, 3, -3]},
			{at: EV.angkur[0], pose: 'menunjuk', expression: 'senang', holding: 'kunci', look: [2.4, 3, -2.94]},
		],
	},

	// TAHAP 5: the truss is screwed together in the yard; then both are up on the wall tops.
	{
		who: 'joko',
		in: SEC.rangka[0],
		out: SEC.rangka[1],
		pos: (t) => (t < EV.naik[0] + 0.3 ? [RAKIT[0] - 1.2, 0, RAKIT[2] + 2.3] : S.rangka.joko),
		beats: [
			{at: 0, pose: 'menunjuk', expression: 'senang', holding: 'kunci', look: RAKIT},
			{at: EV.naik[0] + 0.3, pose: 'berdiri', expression: 'senang', look: [0, 4, -3]},
			{at: T('jefri', 1).t0, pose: 'pinggang', expression: 'netral', look: 'jefri'},
			{at: T('joko', 5).t0, pose: 'menunjuk', expression: 'senang', look: 'jefri'},
			{at: EV.sekrup, pose: 'semangat', expression: 'senang', look: 'jefri'},
		],
	},
	{
		who: 'jefri',
		in: SEC.rangka[0],
		out: SEC.rangka[1],
		pos: (t) => (t < EV.naik[0] + 0.3 ? [RAKIT[0] + 1.3, 0, RAKIT[2] - 2.4] : S.rangka.jefri),
		beats: [
			{at: 0, pose: 'semangat', expression: 'senang', look: RAKIT},
			{at: EV.naik[0] + 0.3, pose: 'berdiri', expression: 'senang', look: [0, 4, -3]},
			{at: T('jefri', 1).t0 - 0.1, pose: 'semangat', expression: 'senang', look: 'joko'},
			{at: T('joko', 5).t0 + 0.4, pose: 'angkat-bahu', expression: 'senang', look: 'joko'},
		],
		headwear: () => ({hat: 'helm-proyek', pop: 1}),
	},

	// TAHAP 6: Joko lays the tiles, Jefri hands them up from the ladder.
	{
		who: 'joko',
		in: SEC.tutup[0],
		out: SEC.tutup[1],
		pos: at([-1.2, ROOF_TOP(-1.2) - 0.05, -4.2]), // on the far slope, laying the courses
		beats: [{at: 0, pose: 'semangat', expression: 'senang', look: [2.5, 3, -3]}],
	},
	{
		who: 'jefri',
		in: SEC.tutup[0],
		out: SEC.tutup[1],
		pos: at(onLadder(1.75)),
		beats: [{at: 0, pose: 'berdiri', expression: 'senang', look: [0, 4, -3]}],
		headwear: () => ({hat: 'helm-proyek', pop: 1}),
	},

	// TAHAP 7: Joko points up at the new ceiling.
	{
		who: 'joko',
		in: SEC.plafon[0],
		out: SEC.plafon[1],
		pos: at([0.85, FL, -2.4]),
		beats: [
			{at: 0, pose: 'menunjuk', expression: 'senang', look: [0, 3, -3]},
			{at: EV.lampOn, pose: 'semangat', expression: 'senang', look: [0, 3, -3]},
		],
	},

	// BERES → RANGKUMAN → CTA: Darmo + Joko in the finished living room; Jefri waves; then they leave.
	{
		who: 'darmo',
		in: SEC.beres[0],
		out: SEC.cta[0] + 3.2,
		pos: track([
			[SEC.beres[1] + 1.0, S.beres.darmo],
			[SEC.beres[1] + 3.6, [1.9, FL, -1.9]],
			[SEC.cta[0] + 0.8, [1.9, FL, -1.9]],
			[SEC.cta[0] + 3.2, [-1.2, FL, -4.3]],
		]),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'senang', look: [0, 3, -3]},
			{at: T('darmo', 3).t0 - 0.1, pose: 'semangat', expression: 'senang', look: 'cam'},
			{at: T('joko', 6).t0, pose: 'berdiri', expression: 'senang', look: 'joko'},
			{at: SEC.recap[0] + 3.8, pose: 'melambai', expression: 'senang', look: 'cam'},
		],
	},
	{
		who: 'joko',
		in: SEC.beres[0],
		out: SEC.cta[0] + 4.0,
		pos: track([
			[SEC.beres[1] + 1.0, S.beres.joko],
			[SEC.beres[1] + 3.4, [DOOR_IN[0], FL, DOOR_IN[1]]],
			[SEC.cta[0] + 1.6, [DOOR_OUT[0], 0, DOOR_OUT[1]]],
			[SEC.cta[0] + 4.0, [4.4, 0, -8.5]],
		]),
		beats: [
			{at: 0, pose: 'berdiri', expression: 'senang', look: 'darmo'},
			{at: T('joko', 6).t0, pose: 'menunjuk', expression: 'senang', look: 'darmo'},
			{at: SEC.beres[1], pose: 'melambai', expression: 'senang', look: 'darmo'},
		],
	},
	{
		who: 'jefri',
		in: SEC.beres[0] + 1.0,
		out: SEC.cta[0] + 2.0,
		pos: track([
			[SEC.recap[0] + 1.0, [1.85, FL, -3.3]],
			[SEC.cta[0] + 2.0, [4.4, 0, -6.5]],
		]),
		beats: [{at: 0, pose: 'melambai', expression: 'senang', look: 'cam'}],
		headwear: () => ({hat: 'helm-proyek', pop: 1}),
	},
];

const Figure: React.FC<{who: Who} & TokohProps> = ({who, ...p}) => {
	if (who === 'darmo') return <PakDarmo {...p} />;
	if (who === 'jefri') return <Jefri {...p} />;
	return <PakJoko {...p} />;
};

/** Mouth flap for a speaker at story time t (only while their own line plays). */
const talkOf = (who: Who, t: number) => mouthOpen(t, SPOKEN[who] as readonly SpokenWord[]);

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

	const live = ACTORS.filter((a) => t >= a.in && t < a.out);
	const posOf = (who: Who) => live.find((a) => a.who === who)?.pos(t);

	const els = live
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
			// facing: towards the partner / target on screen (re-picked every frame, so orbits never break it)
			const look = beat.look ?? 'cam';
			let faceRight = feet.x < width / 2;
			if (walking) faceRight = feet.x - screen(prev).x > 0;
			else if (look !== 'cam') {
				const q = typeof look === 'string' ? posOf(look) : look;
				if (q) faceRight = screen(q).x > feet.x;
			}
			const since = t - (beat.at === 0 ? a.in : beat.at);
			const hop = beat.at === 0 ? 0 : 0.12 * Math.max(0, Math.sin(Math.min(1, since / 0.3) * Math.PI));
			const pxPerM = figPx / HEIGHT_M[a.who];
			const hw = a.headwear?.(t);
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
						talk={walking ? 0 : talkOf(a.who, t)}
						pose={walking ? 'jalan' : beat.pose}
						expression={beat.expression}
						holding={beat.holding ?? 'none'}
						{...(hw ? {headwear: hw.hat} : {})}
						outline={false}
					/>
				),
			};
		})
		.filter((x): x is NonNullable<typeof x> => x !== null)
		.sort((a, b) => b.depth - a.depth);

	return <AbsoluteFill style={{pointerEvents: 'none'}}>{els.map((l) => l.el)}</AbsoluteFill>;
};
