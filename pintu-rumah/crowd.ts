/**
 * The resepsi crowd in the aula (M3/S3): ~28 guests standing in the hall (front area, the queue on the carpet to
 * the pelaminan, the buffet, between the chair rows) plus the couple on the pelaminan.
 *   M3: idle → the fire ("kebakaran") → kaget → everyone rushes to the exit along the lanes → they pack against the
 *       inward door and the crush squeezes them flat against it.
 *   S3: rewind to the packed crowd (no crush) → one push on the panic bar → they stream out one by one through the
 *       door, down the steps and spread over the yard.
 * Pure functions of story time; the cast projects them.
 */
import {type V3} from './kit/lib/geometry';
import {mulberry32} from './kit/lib/textures';
import {AULA_FL, AULA_X, EXIT, EXIT_X} from './spots';
import {EV, SEC, clamp01, ramp} from './story';

const AX = AULA_X;
const ZC = EXIT.zc;
const LANE_R = AX + 4.75; // free lane along the right wall
const FRONT_Z = -3.7; // free band in front of the chair rows

export type Guest = {
	id: number;
	start: [number, number];
	look: {outfit: string; shirt: string; pants: string; hair: string; hairColor: string; skin: string; headwear: string; hat: string; face: string; lashes: boolean};
	h: number;
	onStage: boolean;
};

const OUTFITS = ['batik', 'batik', 'kemeja', 'jas', 'batik', 'kemeja-kotak', 'kemeja', 'kaos'];
const SHIRTS = ['#8A4B2A', '#2E5E7E', '#7B2D3B', '#3E6B4F', '#C49A3C', '#5A4A7A', '#B5603A', '#2F3A4A', '#9C7A5A', '#6E8FA8'];
const PANTS = ['#2B2B2E', '#3A3F4A', '#4A3A2E', '#23262B', '#5A5A60'];
const SKINS = ['#E8B98F', '#D9A57A', '#C98E62', '#B97C50', '#E2B088'];
const HAIRS = ['cepak', 'pendek', 'jambul', 'belah-tengah', 'spiky', 'keriting'];
const HEADS = ['none', 'none', 'hijab', 'peci', 'none', 'kerudung', 'hijab'];
const HATS = ['#C9707A', '#E8D9B0', '#5D7B8F', '#7A3E5A', '#2E2E2E', '#D9A05B'];
const FACES = ['bulat', 'oval', 'kotak', 'hati', 'tembem'];

const STARTS: [number, number][] = [
	// front area (mingling)
	[AX - 3.6, -1.2], [AX - 2.6, -2.0], [AX - 1.5, -1.3], [AX - 0.4, -2.4], [AX + 0.9, -1.0], [AX + 1.8, -2.1],
	[AX + 2.9, -1.4], [AX + 3.6, -2.7], [AX + 2.3, -3.3], [AX - 1.9, -3.3], [AX + 0.4, -3.5], [AX + 4.1, -1.0],
	// buffet line
	[AX - 4.4, -1.4], [AX - 4.45, -2.2], [AX - 4.4, -3.0],
	// queue on the carpet to the pelaminan
	[AX + 0.15, -5.0], [AX - 0.2, -5.8], [AX + 0.2, -6.6], [AX - 0.15, -7.4], [AX + 0.1, -8.2], [AX - 0.2, -9.0],
	// standing between the rows / along the right lane
	[AX + 4.8, -5.6], [AX + 4.75, -7.6], [AX - 4.75, -6.2], [AX + 1.4, -6.0], [AX - 1.4, -8.0],
	// the couple on the pelaminan
	[AX - 0.35, -12.4], [AX + 0.35, -12.4],
];

export const GUESTS: Guest[] = STARTS.map((start, id) => {
	const r = mulberry32(id * 7 + 3);
	const pick = <X,>(xs: X[]) => xs[Math.floor(r() * xs.length)];
	const head = pick(HEADS);
	const female = head === 'hijab' || head === 'kerudung';
	const onStage = id >= STARTS.length - 2;
	const look = {
		outfit: onStage ? (id === STARTS.length - 2 ? 'jas' : 'kemeja') : female ? pick(['kemeja', 'batik', 'kemeja']) : pick(OUTFITS),
		shirt: onStage ? (id === STARTS.length - 2 ? '#F2E9D8' : '#F4EFE6') : pick(SHIRTS),
		pants: onStage ? '#E9DFC9' : pick(PANTS),
		hair: female ? 'panjang' : pick(HAIRS),
		hairColor: r() < 0.15 ? '#8E8A86' : '#231B17',
		skin: pick(SKINS),
		headwear: onStage ? (id === STARTS.length - 2 ? 'peci' : 'hijab') : head,
		hat: onStage ? (id === STARTS.length - 2 ? '#1F1F1F' : '#F4EFE6') : pick(HATS),
		face: pick(FACES),
		lashes: female || (onStage && id === STARTS.length - 1),
	};
	return {id, start, look, h: (female ? 1.56 : 1.66) + r() * 0.08, onStage};
});

// ---------------------------------------------------------------------------
// Packing slots against the exit (inside), nearest first
// ---------------------------------------------------------------------------

const SLOTS: [number, number][] = (() => {
	const out: [number, number][] = [];
	for (let row = 0; row < 7; row++) {
		const n = 3 + row * 2;
		for (let c = 0; c < n; c++) {
			const z = ZC + (c - (n - 1) / 2) * 0.42 + (row % 2 ? 0.1 : 0);
			const x = AX + 5.5 - row * 0.4;
			if (z > -0.5 || z < -6.0) continue;
			out.push([x, z]);
		}
	}
	return out.sort((a, b) => Math.hypot(a[0] - (AX + 5.8), a[1] - ZC) - Math.hypot(b[0] - (AX + 5.8), b[1] - ZC));
})();

/** Order of the guests by their distance to the exit: rank 0 arrives first and leaves first. */
const RANK: number[] = (() => {
	const idx = GUESTS.map((g) => g.id).sort((a, b) => dist(GUESTS[a].start) - dist(GUESTS[b].start));
	const out: number[] = [];
	idx.forEach((id, k) => (out[id] = k));
	return out;
})();
function dist(p: [number, number]) {
	return Math.hypot(p[0] - (AX + 5.8), p[1] - ZC);
}

type Path = [number, number][];
const pathLen = (p: Path) => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
const along = (p: Path, d: number): {xz: [number, number]; dir: [number, number]} => {
	let left = d;
	for (let i = 1; i < p.length; i++) {
		const a = p[i - 1];
		const b = p[i];
		const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
		if (left <= l || i === p.length - 1) {
			const k = l === 0 ? 1 : Math.min(1, left / l);
			return {xz: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], dir: [b[0] - a[0], b[1] - a[1]]};
		}
		left -= l;
	}
	return {xz: p[p.length - 1], dir: [1, 0]};
};

/** Route from the start to the slot: into the nearest lane (aisle or the right wall lane), forward, then across. */
const rushPath = (g: Guest, slot: [number, number]): Path => {
	const [x, z] = g.start;
	if (z > FRONT_Z) return [g.start, slot];
	const lane = x > AX + 2.4 ? LANE_R : AX;
	return [g.start, [lane, z], [lane, FRONT_Z + 0.2], slot];
};

const SPEED = 2.4;
const yAt = (x: number, z: number, onStage: boolean) => {
	if (onStage && z < -11.4) return AULA_FL + 0.4;
	if (x <= EXIT_X) return AULA_FL;
	return AULA_FL * (1 - clamp01((x - EXIT_X - 0.05) / 1.1));
};

export type GuestState = {p: V3; walking: boolean; dirX: number; expression: 'senang' | 'netral' | 'kaget' | 'sedih' | 'marah' | 'bingung'; pose: 'berdiri' | 'jalan' | 'bingung' | 'melambai' | 'semangat'};

export const guestAt = (g: Guest, t: number): GuestState => {
	const rank = RANK[g.id];
	const slot = SLOTS[Math.min(rank, SLOTS.length - 1)];
	const idle = (): GuestState => {
		const sway = Math.sin(t * 1.3 + g.id) * 0.03;
		return {p: [g.start[0] + sway, yAt(g.start[0], g.start[1], g.onStage), g.start[1]], walking: false, dirX: g.start[0] < AX ? 1 : -1, expression: 'senang', pose: g.onStage ? 'melambai' : 'berdiri'};
	};
	const packed = (crush: number): GuestState => {
		// the crush pushes everyone towards the door and squeezes the rows together
		const x = slot[0] + crush * (0.32 + 0.05 * (rank % 3)) - crush * 0.02 * Math.max(0, slot[0] - (AX + 5.0));
		const z = ZC + (slot[1] - ZC) * (1 - 0.28 * crush);
		const jit = crush > 0 ? Math.sin(t * 22 + g.id * 1.7) * 0.025 * crush : 0;
		return {p: [Math.min(AX + 5.62, x + jit), AULA_FL, z], walking: false, dirX: 1, expression: crush > 0.2 ? 'sedih' : 'kaget', pose: 'bingung'};
	};

	if (t < SEC.s3[0]) {
		if (t < EV.fire) return idle();
		if (t < EV.rush[0]) {
			const s = idle();
			return {...s, expression: 'kaget', pose: 'bingung', dirX: -1};
		}
		const path = rushPath(g, slot);
		const t0 = EV.rush[0] + 0.12 * (rank % 9) + (g.onStage ? 0.8 : 0);
		const d = Math.max(0, (t - t0) * SPEED);
		const L = pathLen(path);
		if (d < L) {
			const a = along(path, d);
			return {p: [a.xz[0], yAt(a.xz[0], a.xz[1], g.onStage), a.xz[1]], walking: t > t0, dirX: Math.sign(a.dir[0]) || 1, expression: 'kaget', pose: t > t0 ? 'jalan' : 'bingung'};
		}
		return packed(ramp(t, EV.crush[0] + 0.1 * (rank % 4), EV.shut3 + 0.2));
	}
	// S3: back to the packed crowd (no crush) during the rewind, then the outflow after the push
	const crushLeft = 1 - ramp(t, EV.rewind3[0], EV.rewind3[1], (x) => x);
	const tOut = EV.push3 + 0.15 + rank * 0.13;
	if (t < tOut) return packed(crushLeft);
	const lane = rank % 2 ? 0.35 : -0.35;
	const yard: [number, number] = (() => {
		const r = mulberry32(g.id * 13 + 1);
		return [EXIT_X + 2.2 + r() * 4.0, -0.9 - r() * 7.5];
	})();
	const path: Path = [slot, [AX + 5.6, ZC + lane * 0.6], [EXIT_X + 0.4, ZC + lane], [EXIT_X + 1.4, ZC + lane * 1.4], yard];
	const d = (t - tOut) * SPEED;
	const L = pathLen(path);
	const a = along(path, Math.min(d, L));
	const done = d >= L;
	return {
		p: [a.xz[0], yAt(a.xz[0], a.xz[1], false), a.xz[1]],
		walking: !done,
		dirX: done ? -1 : Math.sign(a.dir[0]) || 1,
		expression: done ? 'senang' : 'kaget',
		pose: done ? 'berdiri' : 'jalan',
	};
};
