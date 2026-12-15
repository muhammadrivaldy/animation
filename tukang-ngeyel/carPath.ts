/**
 * The police car's drive (world space, heading h: 0 = nose to +z, π/2 = nose to +x).
 *   arrive : from far up the road to the parking spot, braking to a stop;
 *   K-turn : reverse with the rear swinging toward the yard, then forward round to face −z;
 *   leave  : straight down the road, accelerating away.
 * Each segment is a Hermite curve whose end tangents follow the heading; heading comes from the
 * velocity (flipped while reversing), wheel roll from the arc length, steer from the curvature.
 */
import {CAR_DIM} from './MobilPolisi';
import {CAR} from './spots';
import {EV, clamp01} from './story';

type P = {x: number; z: number; h: number};
type Seg = {a: P; b: P; t0: number; t1: number; rev: boolean; ease: (u: number) => number; k?: number};

const f = (h: number) => [Math.sin(h), Math.cos(h)] as const;
const IO = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
const OUT = (u: number) => 1 - Math.pow(1 - u, 2.2);
const IN = (u: number) => Math.pow(u, 1.8);

const P0: P = {x: CAR.x, z: CAR.from, h: 0};
const PARK: P = {x: CAR.x, z: CAR.park, h: 0};
const K1: P = {x: 9.5, z: -4.9, h: (55 * Math.PI) / 180};
const K2: P = {x: 10.85, z: -7.0, h: Math.PI};
const GONE: P = {x: 10.85, z: -58, h: Math.PI};

const [o0, o1] = EV.carOut;
const SEGS: Seg[] = [
	{a: P0, b: PARK, t0: EV.carIn[0], t1: EV.carIn[1], rev: false, ease: OUT},
	{a: PARK, b: K1, t0: o0, t1: o0 + 1.5, rev: true, ease: IO, k: 1.3},
	{a: K1, b: K2, t0: o0 + 1.65, t1: o0 + 3.2, rev: false, ease: IO, k: 1.3},
	{a: K2, b: GONE, t0: o0 + 3.25, t1: o1 + 3.5, rev: false, ease: IN},
];

const herm = (s: Seg, u: number) => {
	const d = Math.hypot(s.b.x - s.a.x, s.b.z - s.a.z) * (s.k ?? 1);
	const sg = s.rev ? -1 : 1;
	const [ax, az] = f(s.a.h);
	const [bx, bz] = f(s.b.h);
	const t0x = sg * ax * d;
	const t0z = sg * az * d;
	const t1x = sg * bx * d;
	const t1z = sg * bz * d;
	const u2 = u * u;
	const u3 = u2 * u;
	const h00 = 2 * u3 - 3 * u2 + 1;
	const h10 = u3 - 2 * u2 + u;
	const h01 = -2 * u3 + 3 * u2;
	const h11 = u3 - u2;
	return {x: h00 * s.a.x + h10 * t0x + h01 * s.b.x + h11 * t1x, z: h00 * s.a.z + h10 * t0z + h01 * s.b.z + h11 * t1z};
};

/** Arc-length tables per segment. */
const TABLES = SEGS.map((s) => {
	const n = 60;
	const len = [0];
	let prev = herm(s, 0);
	for (let i = 1; i <= n; i++) {
		const p = herm(s, i / n);
		len.push(len[i - 1] + Math.hypot(p.x - prev.x, p.z - prev.z));
		prev = p;
	}
	return len;
});
const SEG_LEN = TABLES.map((tb) => tb[tb.length - 1]);

const headingAt = (s: Seg, u: number) => {
	const e = 0.002;
	const a = herm(s, Math.max(0, u - e));
	const b = herm(s, Math.min(1, u + e));
	let vx = b.x - a.x;
	let vz = b.z - a.z;
	if (s.rev) {
		vx = -vx;
		vz = -vz;
	}
	return Math.atan2(vx, vz);
};

export type CarState = {visible: boolean; x: number; z: number; h: number; wheel: number; steer: number; moving: boolean};

export const carAt = (t: number): CarState => {
	if (t < SEGS[0].t0) return {visible: false, x: 0, z: 0, h: 0, wheel: 0, steer: 0, moving: false};
	let roll = 0;
	for (let i = 0; i < SEGS.length; i++) {
		const s = SEGS[i];
		const next = SEGS[i + 1];
		const inside = t < s.t1;
		const u = s.ease(clamp01((t - s.t0) / (s.t1 - s.t0)));
		if (inside || !next || t < next.t0) {
			const p = herm(s, u);
			const tb = TABLES[i];
			const f60 = u * 60;
			const k = Math.min(59, Math.floor(f60));
			const dist = tb[k] + (tb[k + 1] - tb[k]) * (f60 - k);
			roll += (s.rev ? -1 : 1) * dist;
			const h = headingAt(s, Math.min(0.998, Math.max(0.002, u)));
			const h2 = headingAt(s, Math.min(1, u + 0.02));
			const ds = Math.max(0.01, SEG_LEN[i] * 0.02);
			let dh = h2 - h;
			if (dh > Math.PI) dh -= 2 * Math.PI;
			if (dh < -Math.PI) dh += 2 * Math.PI;
			const steer = Math.max(-0.6, Math.min(0.6, Math.atan((CAR_DIM.WB * dh) / ds))) * (s.rev ? -1 : 1);
			const visible = !(i === SEGS.length - 1 && p.z < -52);
			return {visible, x: p.x, z: p.z, h, wheel: roll / CAR_DIM.R, steer: t > s.t1 ? 0 : steer, moving: inside && t > s.t0};
		}
		roll += (s.rev ? -1 : 1) * SEG_LEN[i];
	}
	return {visible: false, x: 0, z: 0, h: 0, wheel: 0, steer: 0, moving: false};
};
