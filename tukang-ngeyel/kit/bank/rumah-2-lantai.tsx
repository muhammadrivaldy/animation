/**
 * Rumah 2 lantai v2 — photoreal pass. Detailed two-storey house with a cutaway, local space, ground at y = 0, front facade
 * facing +z (front wall face at z = 0), 7.2 x 10.2 m footprint, front-gable roof (ridge along z).
 *
 * Lantai 1: kamar tidur 3, ruang tamu, ruang keluarga, tangga (straight concrete stair), KM bawah,
 *           dapur + ruang makan (L kitchen set), teras with stone-clad columns, carport under a kanopi.
 * Lantai 2: kamar tidur utama (+ balkon over the teras), kamar tidur 2, KM atas, lounge, void over the
 *           stair, hall with a prayer corner, area cuci & jemuran behind a roster wall.
 * Structure: sand fill + slab on sloof, plastered brick walls with kolom praktis, latei over every
 *           opening, balok + plat lantai, ring balok, baja ringan trusses, reng, genteng.
 *
 * Cutaway (prop `cutaway`, 0..1, two `mode`s):
 *  - "section": a vertical cut sweeps in from the front to `cutDepth`; walls, slabs, furniture, roof
 *    are cut exactly, with section faces (brick / concrete / sand / tile).
 *  - "plan": the roof lifts off, the upper-floor walls are cut down to sill height (architect's plan
 *    cut), then the whole upper floor lifts up and the ground floor is cut the same way.
 * The walls of each floor are one seamless shell built on a grid (holes for doors / windows, section
 * caps where the cut passes).
  *
 * v2 look: no ink lines or toon shading. Physically based materials with procedural texture families
 * (weathered plaster, brick / concrete / sand sections, keramik, timber, fabric, galvanised steel,
 * twin-wall polycarbonate, lawn), real clay genteng laid course by course (each tile its own fired
 * colour, a few mm off by hand, dirt and lichen on the exposed tails, half-round ridge tiles on mortar;
 * the section cut takes whole tiles away), sky + room environments for reflections, a filmic response
 * in our own shaders, and baked-look ambient occlusion, contact shadows, rain splash and run-off that
 * follow the cut. The toren is a ribbed polyethylene tank on a 3 m galvanised tower.
 */
import React, {createContext, useContext, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {type V3, boxFromBounds, worldUV} from '../lib/geometry';
import {mulberry32} from '../lib/textures';
import type {WM} from '../mats';

// ===========================================================================
// Dimensions (metres)
// ===========================================================================

const X0 = -3.6;
const X1 = 3.6;
const ZB = -10.2; // back wall face (front wall face is z = 0)
const T = 0.15;
const H2 = T / 2;
const FILL = 0.3; // top of the sand fill
const S1 = 0.4; // top of the ground slab
const FL1 = 0.42; // finished floor, lantai 1
const BM = 3.37; // underside of the balok under plat lantai 2
const S2B = 3.67; // underside of plat lantai 2
const S2T = 3.79; // top of plat lantai 2
const FL2 = 3.82; // finished floor, lantai 2
const RB2 = 6.62; // underside of the ring balok
const WT2 = 6.82; // top of the upper walls
const PL1 = 3.28; // plafon lantai 1
const PL2 = 6.52; // plafon lantai 2
const TAN = Math.tan(Math.PI / 6);
const EAVE = 4.25;
const OVF = 0.6; // roof overhang past the front wall
const OVB = ZB - 0.6;
/** Top of the truss top chord at x. */
const yc = (x: number) => WT2 + 0.1 + (X1 - Math.abs(x)) * TAN;
// stair (19 risers, the 19th is the floor of lantai 2)
const STX0 = -3.45;
const STX1 = -2.42;
const ST_Z0 = -3.75;
const RISE = (FL2 - FL1) / 19;
const TREAD = 0.26;
const ST_TOP = ST_Z0 - 18 * TREAD; // -8.43
// wall centre lines of the outer walls
const FC = -H2;
const BC = ZB + H2;
const LC = X0 + H2;
const RC = X1 - H2;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = THREE.MathUtils.lerp;
const BIG = 1e6;

// ===========================================================================
// Cut + transform contexts. Everything box-shaped is clipped analytically against the keep box
// (y <= keep.y, z <= keep.z); small round props are shown/hidden by their anchor point.
// ===========================================================================

type Keep = {y: number; z: number};
const KeepCtx = createContext<Keep>({y: BIG, z: BIG});
type Xf = {o: V3; r: number};
const XfCtx = createContext<Xf>({o: [0, 0, 0], r: 0});
const rotP = (r: number, p: V3): V3 => {
	const rr = ((r % 4) + 4) % 4;
	const [x, y, z] = p;
	return rr === 0 ? [x, y, z] : rr === 1 ? [z, y, -x] : rr === 2 ? [-x, y, -z] : [-z, y, x];
};
const apply = (xf: Xf, p: V3): V3 => {
	const q = rotP(xf.r, p);
	return [xf.o[0] + q[0], xf.o[1] + q[1], xf.o[2] + q[2]];
};

/** Local frame for a piece of furniture: origin o (in the parent frame), turned r x 90deg (local +z -> r=1: +x, 2: -z, 3: -x). */
const Furn: React.FC<{o: V3; r?: number; children: React.ReactNode}> = ({o, r = 0, children}) => {
	const parent = useContext(XfCtx);
	const xf = useMemo(() => ({o: apply(parent, o), r: parent.r + r}), [parent, o[0], o[1], o[2], r]); // eslint-disable-line react-hooks/exhaustive-deps
	return <XfCtx.Provider value={xf}>{children}</XfCtx.Provider>;
};

/** Clipped box (local min/max). Faces on the cut get the section material. */
const CB: React.FC<{min: V3; max: V3; mat: THREE.Material; sec?: THREE.Material; edges?: boolean; uv?: number; lw?: number; shadow?: boolean}> = ({
	min,
	max,
	mat,
	sec,
	edges = true,
	uv = 1,
	lw = 1.4,
	shadow = true,
}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const a = apply(xf, min);
	const b = apply(xf, max);
	const lo: V3 = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])];
	const hi: V3 = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])];
	const cy = hi[1] > k.y;
	const cz = hi[2] > k.z;
	const top = cy ? k.y : hi[1];
	const front = cz ? k.z : hi[2];
	const ok = top > lo[1] + 1e-4 && front > lo[2] + 1e-4;
	const key = `${lo.join(',')}|${hi[0]}|${top}|${front}|${uv}|${ok}`;
	const geo = useMemo(() => (ok ? worldUV(boxFromBounds(lo, [hi[0], top, front]), uv) : null), [key]); // eslint-disable-line react-hooks/exhaustive-deps
	const mats = useMemo(() => [mat, mat, cy ? (sec ?? mat) : mat, mat, cz ? (sec ?? mat) : mat, mat], [mat, sec, cy, cz]);
	if (!geo) return null;
	return (
		<mesh geometry={geo} material={mats} castShadow={shadow} receiveShadow>
					</mesh>
	);
};

/** Show children at local point p (turned with the frame) while p is inside the keep box. */
const At: React.FC<{p: V3; rot?: number; children: React.ReactNode}> = ({p, rot = 0, children}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const w = apply(xf, p);
	if (w[1] > k.y + 1e-4 || w[2] > k.z + 1e-4) return null;
	return (
		<group position={w} rotation={[0, (xf.r * Math.PI) / 2 + rot, 0]}>
			{children}
		</group>
	);
};

const Cyl: React.FC<{p: V3; r: number; r2?: number; h: number; mat: THREE.Material; seg?: number; ol?: number; sx?: number; sz?: number}> = ({
	p,
	r,
	r2,
	h,
	mat,
	seg = 18,
	ol = 0.004,
	sx = 1,
	sz = 1,
}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const w = apply(xf, p);
	const hh = Math.min(h, k.y - w[1]);
	if (hh < 0.005) return null;
	const rt = r + ((r2 ?? r) - r) * (hh / h);
	return (
		<At p={p}>
			<mesh position={[0, hh / 2, 0]} scale={[sx, 1, sz]} material={mat} castShadow>
				<cylinderGeometry args={[rt, r, hh, seg]} />
							</mesh>
		</At>
	);
};

/** Round bar a -> b (local), clipped to the keep box. */
const Rod: React.FC<{a: V3; b: V3; r: number; mat: THREE.Material; ol?: number; seg?: number}> = ({a, b, r, mat, ol = 0.003, seg = 8}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const wa = apply(xf, a);
	const wb = apply(xf, b);
	if (wa[1] > k.y + 1e-4 || wa[2] > k.z + 1e-4) return null;
	let tm = 1;
	if (wb[1] > k.y) tm = Math.min(tm, (k.y - wa[1]) / (wb[1] - wa[1]));
	if (wb[2] > k.z) tm = Math.min(tm, (k.z - wa[2]) / (wb[2] - wa[2]));
	const d = new THREE.Vector3(wb[0] - wa[0], wb[1] - wa[1], wb[2] - wa[2]).multiplyScalar(tm);
	const len = d.length();
	if (len < 0.005) return null;
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
	return (
		<mesh position={[wa[0] + d.x / 2, wa[1] + d.y / 2, wa[2] + d.z / 2]} quaternion={q} material={mat} castShadow>
			<cylinderGeometry args={[r, r, len, seg]} />
					</mesh>
	);
};

/** Soft rounded box centred at p (pillows, cushions). */
const Soft: React.FC<{p: V3; s: V3; mat: THREE.Material; rot?: [number, number, number]; r?: number}> = ({p, s, mat, rot = [0, 0, 0], r = 0.04}) => (
	<At p={p}>
		<RoundedBox args={s} radius={Math.min(r, Math.min(...s) / 2.2)} smoothness={3} rotation={rot} material={mat} castShadow receiveShadow>
		</RoundedBox>
	</At>
);

/** Prism along z (roof parts), clipped at keep.z. */
const prismGeo = (pts: [number, number][], za: number, zb: number) => {
	const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
	const g = new THREE.ExtrudeGeometry(s, {depth: zb - za, bevelEnabled: false, curveSegments: 1});
	g.translate(0, 0, za);
	return worldUV(g, 1);
};
const PZ: React.FC<{pts: [number, number][]; za: number; zb: number; mat: THREE.Material; cap?: THREE.Material; edges?: boolean; lw?: number}> = ({
	pts,
	za,
	zb,
	mat,
	cap,
	edges = true,
	lw = 1.6,
}) => {
	const k = useContext(KeepCtx);
	const z1 = Math.min(zb, k.z);
	const ok = z1 > za + 1e-3;
	const geo = useMemo(() => (ok ? prismGeo(pts, za, z1) : null), [JSON.stringify(pts), za, z1, ok]); // eslint-disable-line react-hooks/exhaustive-deps
	if (!geo) return null;
	return (
		<mesh geometry={geo} material={[cap ?? mat, mat]} castShadow receiveShadow>
					</mesh>
	);
};

/** Rectangle around segment a -> b with thickness th (xy). */
const stick = (a: [number, number], b: [number, number], th: number): [number, number][] => {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const l = Math.hypot(dx, dy);
	const nx = (-dy / l) * (th / 2);
	const ny = (dx / l) * (th / 2);
	return [
		[a[0] - nx, a[1] - ny],
		[b[0] - nx, b[1] - ny],
		[b[0] + nx, b[1] + ny],
		[a[0] + nx, a[1] + ny],
	];
};
/** Strip on the roof line: |x| from ua to ub on side s, from yc+off to yc+off+h. */
const onSlope = (s: number, ua: number, ub: number, off: number, h: number): [number, number][] => {
	const a = s * ua;
	const b = s * ub;
	const pts: [number, number][] = [
		[a, yc(a) + off],
		[b, yc(b) + off],
		[b, yc(b) + off + h],
		[a, yc(a) + off + h],
	];
	return s > 0 ? pts : (pts.reverse() as [number, number][]);
};

// ===========================================================================
// Materials (physically based)
// ===========================================================================

const dim = (hex: string, k: number) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

/** Lawn: dense blades over soil, 1 m. */
const grassFam = () =>
	family('r-grass', 111, 512, 1, (a, b, r, rnd, S) => {
		a.fillStyle = '#4E5E2C';
		a.fillRect(0, 0, S, S);
		blobs(a, rnd, S, 40, 30, 90, () => pick(rnd, ['#5F7333', '#45552A', '#6E7D3A', '#57682F']), 0.6, 20);
		b.fillStyle = gray(60);
		b.fillRect(0, 0, S, S);
		a.lineCap = 'round';
		for (let i = 0; i < 16000; i++) {
			const x = rnd() * S;
			const y = rnd() * S;
			const len = 4 + rnd() * 11;
			const ang = -Math.PI / 2 + (rnd() - 0.5) * 1.4;
			const ex = x + Math.cos(ang) * len;
			const ey = y + Math.sin(ang) * len;
			a.strokeStyle = pick(rnd, ['#6C8A3A', '#7E9B45', '#5B7632', '#8FA94F', '#4C6A2C', '#9AA85A', '#A59A5C']);
			a.lineWidth = 0.8 + rnd() * 1.2;
			a.beginPath();
			a.moveTo(x, y);
			a.lineTo(ex, ey);
			a.stroke();
			b.strokeStyle = gray(120 + rnd() * 135);
			b.lineWidth = 1;
			b.beginPath();
			b.moveTo(x, y);
			b.lineTo(ex, ey);
			b.stroke();
		}
	});

/** Lambersering: 10 cm tongue-and-groove boards, 1 m. */
const planksFam = () =>
	family('r-planks', 61, 512, 1, (a, b, r, rnd, S) => {
		const BW = S / 10;
		for (let i = 0; i < 10; i++) {
			a.fillStyle = gray(190 + rnd() * 40);
			a.fillRect(i * BW, 0, BW, S);
			for (let l = 0; l < 14; l++) {
				a.globalAlpha = 0.25;
				a.strokeStyle = gray(120 + rnd() * 60);
				a.lineWidth = 0.6 + rnd() * 1.5;
				const x = i * BW + rnd() * BW;
				a.beginPath();
				a.moveTo(x, 0);
				a.bezierCurveTo(x + (rnd() - 0.5) * 8, S * 0.3, x + (rnd() - 0.5) * 8, S * 0.7, x, S);
				a.stroke();
				a.globalAlpha = 1;
			}
			a.fillStyle = 'rgba(40,25,10,0.55)';
			a.fillRect(i * BW, 0, 2.5, S);
			b.fillStyle = gray(30);
			b.fillRect(i * BW, 0, 3, S);
		}
		r.fillStyle = gray(200);
		r.fillRect(0, 0, S, S);
	});

/** Clay mottling for genteng (neutral: the tiles carry their fired colour as vertex colours), 0.3 m. */
const clayFam = () =>
	family('r-clay', 101, 256, 0.3, (a, b, r, rnd, S) => {
		a.fillStyle = '#E9E9E9';
		a.fillRect(0, 0, S, S);
		blobs(a, rnd, S, 30, 8, 30, () => pick(rnd, ['#D4D4D4', '#F7F7F7', '#C6C6C6', '#DDDDDD']), 0.5, 7);
		specks(a, rnd, S, 2500, 1, 2, () => pick(rnd, ['#9A9A9A', '#FFFFFF', '#B5B5B5']), 0.35);
		specks(b, rnd, S, 9000, 1, 2, () => gray(rnd() * 255), 0.5);
		r.fillStyle = gray(220);
		r.fillRect(0, 0, S, S);
	});

/** Twin-wall polycarbonate: flutes every 1 cm along the length (u across, v along), 0.1 m. */
const polyFam = () =>
	family('r-poly', 201, 128, 0.1, (a, b, r, rnd, S) => {
		a.fillStyle = '#FFFFFF';
		a.fillRect(0, 0, S, S);
		b.fillStyle = gray(150);
		b.fillRect(0, 0, S, S);
		for (let x = 0; x < S; x += S / 10) {
			a.fillStyle = 'rgba(150,175,185,0.6)';
			a.fillRect(x, 0, 2, S);
			b.fillStyle = gray(60);
			b.fillRect(x, 0, 2, S);
		}
		specks(a, rnd, S, 300, 1, 2, () => 'rgba(120,110,90,0.4)', 1);
	});

/** Surfaces for one-off colours in the furniture (paint = satin finish, cloth = woven). */
let PAINT_ENVS: Envs | null = null;
const SURF = new WeakMap<Envs, Map<string, THREE.Material>>();
const surface = (kind: 'paint' | 'cloth', color: string): THREE.Material => {
	const envs = PAINT_ENVS!;
	let m = SURF.get(envs);
	if (!m) {
		m = new Map();
		SURF.set(envs, m);
	}
	const key = `${kind}|${color}`;
	let mat = m.get(key);
	if (!mat) {
		const std = stdMaker(envs);
		mat =
			kind === 'cloth'
				? std({color, tex: TX.fabric(), bump: 0.8, rough: 0.97, env: 0.15, room: true})
				: std({color, tex: TX.enamel(), bump: 0.12, rough: 0.5, env: 0.4, room: true});
		m.set(key, mat);
	}
	return mat;
};
const paint = (color: string) => surface('paint', color);
const cloth = (color: string) => surface('cloth', color);

const makeHM = (envs: Envs, wallColor: string, accentColor: string) => {
	const std = stdMaker(envs);
	const plaster = TX.plaster();
	const plasterOut = TX.plasterOut();
	const keramik = TX.keramik();
	const enamel = TX.enamel();
	const fabric = TX.fabric();
	const wood = TX.wood();
	const woodV = rescale(wood, 1.2, true);
	const conc = TX.concrete();
	const galvT = TX.galv();
	const wallInt = (c: string) => std({color: c, tex: plaster, bump: 0.6, rough: 0.93, room: true});
	return {
		std,
		// shell
		int: wallInt('#F1EDE4'),
		ext: std({color: dim(wallColor, 0.93), tex: plasterOut, bump: 0.9, rough: 0.92}),
		plinth: std({color: '#77736C', tex: TX.castConcrete(), bump: 0.9, rough: 0.9}),
		secBrick: std({color: '#FFFFFF', tex: TX.brick(), bump: 1.4, rough: 0.95, env: 0.15}),
		secConc: std({color: '#FFFFFF', tex: conc, bump: 1.2, rough: 0.95, env: 0.15}),
		secSand: std({color: '#FFFFFF', tex: TX.sand(), bump: 1.2, rough: 1, env: 0.1}),
		secTile: std({color: '#E9E6DE', rough: 0.3, env: 0.4}),
		keramik: std({color: '#DCD6CA', tex: rescale(keramik, 1.2), bump: 0.8, rough: 1, roughMap: true, env: 0.5, room: true}),
		keramikKM: std({color: '#B9CDD1', tex: rescale(keramik, 0.5), bump: 0.8, rough: 1, roughMap: true, env: 0.5, room: true}),
		kmWall: std({color: '#E1EBEC', tex: rescale(keramik, 0.6), bump: 0.6, rough: 1, roughMap: true, env: 0.6, room: true}),
		splash: std({color: '#D2E0D7', tex: rescale(keramik, 0.3), bump: 0.6, rough: 1, roughMap: true, env: 0.6, room: true}),
		ceiling: std({color: '#F6F4EF', tex: TX.plaster(), bump: 0.25, rough: 0.95, room: true, env: 0.2}),
		concrete: std({color: '#B9B5AC', tex: TX.castConcrete(), bump: 0.8, rough: 0.9}),
		trim: std({color: '#F1EFEA', tex: plaster, bump: 0.3, rough: 0.6, room: true}),
		acc0: wallInt('#A3B99E'),
		acc1: wallInt('#5A6872'),
		acc2: wallInt('#CC9A79'),
		acc3: wallInt('#506A85'),
		acc4: wallInt('#D6B35A'),
		facade: std({color: accentColor, tex: plasterOut, bump: 0.6, rough: 0.8}),
		// finishes + furniture
		wood: std({color: '#9A6A42', tex: wood, bump: 0.35, rough: 0.5, env: 0.45, room: true}),
		woodDark: std({color: '#5A3820', tex: wood, bump: 0.35, rough: 0.42, env: 0.55, room: true}),
		woodV: std({color: '#8E6040', tex: woodV, bump: 0.35, rough: 0.55, env: 0.4}),
		woodLight: std({color: '#D7BC93', tex: wood, bump: 0.35, rough: 0.5, env: 0.4, room: true}),
		frame: std({color: '#5C3B22', tex: woodV, bump: 0.3, rough: 0.48, env: 0.5}),
		steel: std({color: '#C6CACD', tex: enamel, bump: 0.08, rough: 0.28, metal: 0.95, env: 1, room: true}),
		steelDark: std({color: '#4A4D50', tex: enamel, bump: 0.15, rough: 0.5, metal: 0.6, env: 0.7}),
		black: std({color: '#1E1F21', tex: enamel, bump: 0.15, rough: 0.45, env: 0.5}),
		white: std({color: '#EEEDE8', tex: enamel, bump: 0.1, rough: 0.42, env: 0.5}),
		alu: std({color: '#2E3135', tex: enamel, bump: 0.1, rough: 0.38, metal: 0.7, env: 0.8}),
		glass: glassMaker(envs, '#7E9AA0', 0.32),
		mirror: std({color: '#DCE3E6', rough: 0.02, metal: 1, env: 1.3, room: true}),
		chrome: std({color: '#E3E6E8', rough: 0.12, metal: 1, env: 1.2, room: true}),
		porcelain: std({color: '#F4F3EE', rough: 0.15, env: 0.9, room: true}),
		granite: std({color: '#38393C', tex: TX.concrete(), bump: 0.2, rough: 0.2, env: 0.8, room: true}),
		stone: std({color: '#FFFFFF', tex: TX.stone(), bump: 2.2, rough: 0.92}),
		lamp: std({color: '#FFF4D6', emissive: '#FFE2A0', emissiveI: 0.9, rough: 0.3}),
		water: realize(
			new THREE.MeshPhysicalMaterial({color: '#7FB6C4', roughness: 0.02, envMap: envs.room, envMapIntensity: 1.2, transparent: true, opacity: 0.7, depthWrite: false}),
		),
		soil: std({color: '#FFFFFF', tex: TX.soil(), bump: 1.2, rough: 1, env: 0.1}),
		grass: std({color: '#FFFFFF', tex: grassFam(), bump: 1.6, rough: 0.95, env: 0.25}),
		leaf1: std({color: '#3C6A2E', tex: TX.foliage(), bump: 2, rough: 0.6, env: 0.35}),
		leaf2: std({color: '#5A8A3A', tex: TX.foliage(), bump: 2, rough: 0.6, env: 0.35}),
		pot: std({color: '#A8553A', tex: plasterOut, bump: 0.5, rough: 0.85}),
		upholster: std({color: '#D4C5AD', tex: fabric, bump: 0.8, rough: 0.97, env: 0.15, room: true}),
		sofaA: std({color: '#557884', tex: fabric, bump: 0.8, rough: 0.97, env: 0.15, room: true}),
		sofaB: std({color: '#B8744F', tex: fabric, bump: 0.8, rough: 0.97, env: 0.15, room: true}),
		sofaC: std({color: '#849466', tex: fabric, bump: 0.8, rough: 0.97, env: 0.15, room: true}),
		cushionA: std({color: '#E6B746', tex: fabric, bump: 0.8, rough: 0.97, env: 0.15, room: true}),
		cushionB: std({color: '#E6DFD1', tex: fabric, bump: 0.8, rough: 0.97, env: 0.15, room: true}),
		cushionC: std({color: '#BF5139', tex: fabric, bump: 0.8, rough: 0.97, env: 0.15, room: true}),
		rugA: std({color: '#AF9264', tex: fabric, bump: 1.4, rough: 1, env: 0.1, room: true}),
		rugB: std({color: '#7891A1', tex: fabric, bump: 1.4, rough: 1, env: 0.1, room: true}),
		rugC: std({color: '#C2A387', tex: fabric, bump: 1.4, rough: 1, env: 0.1, room: true}),
		curtain: std({color: '#E3D9C3', tex: fabric, bump: 0.6, rough: 0.97, env: 0.1, room: true, side: THREE.DoubleSide}),
		curtainB: std({color: '#97AEA3', tex: fabric, bump: 0.6, rough: 0.97, env: 0.1, room: true, side: THREE.DoubleSide}),
		tv: std({color: '#1C1D20', tex: enamel, bump: 0.1, rough: 0.35, env: 0.6, room: true}),
		screen: std({color: '#141A20', rough: 0.05, env: 1.2, room: true, emissive: '#2E4256', emissiveI: 0.25}),
		cabinetW: std({color: '#EFECE6', tex: enamel, bump: 0.1, rough: 0.35, env: 0.5, room: true}),
		cabinetG: std({color: '#6A8577', tex: enamel, bump: 0.1, rough: 0.4, env: 0.5, room: true}),
		fridge: std({color: '#D3D7DA', tex: enamel, bump: 0.08, rough: 0.25, metal: 0.5, env: 0.9, room: true}),
		gas: std({color: '#3A9149', tex: enamel, bump: 0.2, rough: 0.35, metal: 0.3, env: 0.6, room: true}),
		galon: realize(
			new THREE.MeshPhysicalMaterial({color: '#8FCBEA', roughness: 0.1, envMap: envs.room, envMapIntensity: 1, transparent: true, opacity: 0.6, depthWrite: false}),
		),
		red: std({color: '#C2362E', rough: 0.6}),
		yellow: std({color: '#E3B53A', rough: 0.6}),
		pink: std({color: '#E38FA8', rough: 0.6}),
		// roof, kanopi, toren
		genteng: std({color: '#FFFFFF', tex: clayFam(), bump: 0.6, rough: 0.85, vc: true}),
		ridge: std({color: '#A6492D', tex: clayFam(), bump: 0.6, rough: 0.85, side: THREE.DoubleSide}),
		mortar: std({color: '#9C978E', tex: rescale(conc, 3), bump: 0.6, rough: 0.95}),
		listplang: std({color: '#4B3B2F', tex: woodV, bump: 0.3, rough: 0.55, env: 0.5}),
		galv: std({color: '#C4C8CB', tex: galvT, bump: 0.25, rough: 0.4, roughMap: true, metal: 0.85, env: 1}),
		poly: realize(
			new THREE.MeshPhysicalMaterial({
				color: '#BFDCE6',
				map: polyFam().map,
				bumpMap: polyFam().bump,
				bumpScale: 0.6,
				roughness: 0.15,
				envMap: envs.sky,
				envMapIntensity: 1,
				transparent: true,
				opacity: 0.55,
				side: THREE.DoubleSide,
				depthWrite: false,
			}),
		),
		fascia: std({color: '#EFEBE2', tex: enamel, bump: 0.08, rough: 0.55, env: 0.4}),
		soffit: std({color: '#B98A5C', tex: planksFam(), bump: 1, rough: 0.6, env: 0.35, side: THREE.DoubleSide}),
		pvcGrey: std({color: '#8E9196', rough: 0.4, env: 0.6}),
		pvcWhite: std({color: '#E8E8E4', rough: 0.35, env: 0.6}),
		pvcDouble: std({color: '#E8E8E4', rough: 0.35, env: 0.6, side: THREE.DoubleSide}),
		plastic: std({color: '#EDEDE8', rough: 0.4, env: 0.5}),
		plasticGrey: std({color: '#B9BBB8', rough: 0.45, env: 0.5}),
		rubber: std({color: '#2A2B2D', rough: 0.8}),
		ironBlack: std({color: '#1F2022', rough: 0.45, metal: 0.6, env: 0.6}),
		zinc: std({color: '#B3B9BF', tex: enamel, bump: 0.1, rough: 0.38, metal: 0.85, env: 0.9}),
		alderon: std({color: '#8A9BA6', tex: enamel, bump: 0.2, rough: 0.45, env: 0.6, side: THREE.DoubleSide}),
		tank: std({color: '#2F6FB4', tex: enamel, bump: 0.2, rough: 0.35, env: 0.8}),
		tankLid: std({color: '#2A62A0', tex: enamel, bump: 0.2, rough: 0.4, env: 0.7}),
		pvc: std({color: '#9BA1A6', rough: 0.4, env: 0.6}),
		ao: aoMat(),
		contact: contactMat(0.85),
	};
};
type HM = ReturnType<typeof makeHM>;

// ===========================================================================
// Openings
// ===========================================================================

type OpKind = 'win' | 'high' | 'door' | 'door2' | 'kmdoor' | 'slide' | 'open' | 'roster';
type Op = {ax: 'z' | 'x'; c: number; a0: number; a1: number; y0: number; y1: number; kind: OpKind; out?: 1 | -1; lvl: 1 | 2};

const OPS: Op[] = [
	// ---- lantai 1 ----
	{ax: 'z', c: FC, a0: -2.7, a1: -1.3, y0: FL1 + 0.9, y1: FL1 + 2.3, kind: 'win', out: 1, lvl: 1}, // KT3
	{ax: 'z', c: FC, a0: 0.0, a1: 1.2, y0: FL1 + 0.9, y1: FL1 + 2.3, kind: 'win', out: 1, lvl: 1}, // ruang tamu
	{ax: 'z', c: FC, a0: 1.75, a1: 3.05, y0: S1, y1: FL1 + 2.4, kind: 'door2', out: 1, lvl: 1}, // pintu utama
	{ax: 'x', c: RC, a0: -2.4, a1: -1.0, y0: FL1 + 0.9, y1: FL1 + 2.3, kind: 'win', out: 1, lvl: 1}, // ruang tamu side
	{ax: 'x', c: RC, a0: -5.4, a1: -4.6, y0: FL1 + 1.75, y1: FL1 + 2.35, kind: 'high', out: 1, lvl: 1}, // KM bawah
	{ax: 'x', c: LC, a0: -6.2, a1: -5.0, y0: FL1 + 1.8, y1: FL1 + 2.6, kind: 'high', out: -1, lvl: 1}, // tangga
	{ax: 'z', c: BC, a0: 1.9, a1: 3.1, y0: FL1 + 1.15, y1: FL1 + 2.2, kind: 'win', out: -1, lvl: 1}, // dapur
	{ax: 'z', c: BC, a0: -1.6, a1: -0.7, y0: S1, y1: FL1 + 2.1, kind: 'door', out: -1, lvl: 1}, // pintu belakang
	{ax: 'z', c: -3.6, a0: -1.3, a1: -0.5, y0: S1, y1: FL1 + 2.1, kind: 'door', lvl: 1}, // KT3
	{ax: 'z', c: -3.6, a0: 0.2, a1: 1.4, y0: S1, y1: FL1 + 2.4, kind: 'open', lvl: 1}, // tamu -> keluarga
	{ax: 'x', c: 1.65, a0: -4.6, a1: -3.85, y0: S1, y1: FL1 + 2.1, kind: 'kmdoor', lvl: 1}, // KM bawah
	// ---- lantai 2 ----
	{ax: 'z', c: FC, a0: -3.0, a1: -1.2, y0: FL2 + 0.9, y1: FL2 + 2.3, kind: 'win', out: 1, lvl: 2}, // lounge
	{ax: 'z', c: FC, a0: 0.8, a1: 2.6, y0: S2T, y1: FL2 + 2.3, kind: 'slide', out: 1, lvl: 2}, // balkon
	{ax: 'x', c: RC, a0: -2.6, a1: -1.2, y0: FL2 + 0.9, y1: FL2 + 2.3, kind: 'win', out: 1, lvl: 2}, // KT1
	{ax: 'x', c: RC, a0: -5.8, a1: -4.4, y0: FL2 + 0.9, y1: FL2 + 2.3, kind: 'win', out: 1, lvl: 2}, // KT2
	{ax: 'x', c: RC, a0: -9.6, a1: -7.4, y0: FL2 + 0.8, y1: FL2 + 2.5, kind: 'roster', out: 1, lvl: 2}, // jemuran
	{ax: 'x', c: LC, a0: -2.6, a1: -1.0, y0: FL2 + 0.9, y1: FL2 + 2.3, kind: 'win', out: -1, lvl: 2}, // lounge side
	{ax: 'x', c: LC, a0: -6.2, a1: -4.6, y0: FL2 + 1.2, y1: FL2 + 2.4, kind: 'win', out: -1, lvl: 2}, // void
	{ax: 'x', c: LC, a0: -9.6, a1: -8.8, y0: FL2 + 1.2, y1: FL2 + 2.3, kind: 'win', out: -1, lvl: 2}, // landing
	{ax: 'z', c: BC, a0: -1.6, a1: -0.2, y0: FL2 + 0.9, y1: FL2 + 2.3, kind: 'win', out: -1, lvl: 2}, // hall
	{ax: 'x', c: -0.6, a0: -3.4, a1: -2.65, y0: S2T, y1: FL2 + 2.1, kind: 'door', lvl: 2}, // KT1
	{ax: 'x', c: -1.3, a0: -4.75, a1: -4.0, y0: S2T, y1: FL2 + 2.1, kind: 'kmdoor', lvl: 2}, // KM atas
	{ax: 'z', c: -6.8, a0: 0.7, a1: 1.45, y0: S2T, y1: FL2 + 2.1, kind: 'door', lvl: 2}, // KT2
];

/** Hole box of an opening (through the whole wall). */
const opHole = (op: Op): [V3, V3] =>
	op.ax === 'z' ? [[op.a0, op.y0, op.c - H2 - 0.01], [op.a1, op.y1, op.c + H2 + 0.01]] : [[op.c - H2 - 0.01, op.y0, op.a0], [op.c + H2 + 0.01, op.y1, op.a1]];

// ===========================================================================
// Wall shell on a grid: union of boxes minus holes, clipped to the keep box. Only faces towards
// empty cells are emitted, so coplanar faces share edges and the ink edges show real corners only.
// ===========================================================================

const K = {wall: 0, col: 1, beam: 2, slab: 3, fill: 4, tile: 5, tileKM: 6} as const;
type GB = {min: V3; max: V3; k: number};
type Accent = {ax: 0 | 2; dir: 1 | -1; at: number; u: [number, number]; y: [number, number]; key: MatKey};
type TileRect = {min: V3; max: V3; key: MatKey};
type ShellDef = {boxes: GB[]; holes: [V3, V3][]; after: GB[]; extra: {x: number[]; y: number[]; z: number[]}; accents: Accent[]; tiled: TileRect[]};

const KEYS = [
	'int', 'ext', 'plinth', 'secBrick', 'secConc', 'secSand', 'secTile', 'keramik', 'keramikKM', 'kmWall', 'splash',
	'ceiling', 'concrete', 'trim', 'acc0', 'acc1', 'acc2', 'acc3', 'acc4',
] as const;
type MatKey = (typeof KEYS)[number];

const gb = (k: number, min: V3, max: V3): GB => ({min, max, k});
const wallX = (z: number, xa: number, xb: number, y0: number, y1: number) => gb(K.wall, [xa, y0, z - H2], [xb, y1, z + H2]);
const wallZ = (x: number, za: number, zb: number, y0: number, y1: number) => gb(K.wall, [x - H2, y0, Math.min(za, zb)], [x + H2, y1, Math.max(za, zb)]);
const outer = (y0: number, y1: number): GB[] => [
	gb(K.wall, [X0, y0, -T], [X1, y1, 0]),
	gb(K.wall, [X0, y0, ZB], [X1, y1, ZB + T]),
	gb(K.wall, [X0, y0, ZB], [X0 + T, y1, 0]),
	gb(K.wall, [X1 - T, y0, ZB], [X1, y1, 0]),
];
const colAt = (x: number, z: number, y0: number, y1: number) => gb(K.col, [x - H2, y0, z - H2], [x + H2, y1, z + H2]);
const lintels = (lvl: 1 | 2, top: number): GB[] =>
	OPS.filter((o) => o.lvl === lvl && o.y1 + 0.16 < top).map((o) =>
		o.ax === 'z' ? gb(K.beam, [o.a0 - 0.15, o.y1, o.c - H2], [o.a1 + 0.15, o.y1 + 0.15, o.c + H2]) : gb(K.beam, [o.c - H2, o.y1, o.a0 - 0.15], [o.c + H2, o.y1 + 0.15, o.a1 + 0.15]),
	);
const thresholds = (lvl: 1 | 2, y0: number, y1: number): GB[] =>
	OPS.filter((o) => o.lvl === lvl && o.y0 <= y0 + 0.001 && o.kind !== 'slide').map((o) => {
		const [a, b] = opHole(o);
		return gb(K.tile, [a[0], y0, a[2]], [b[0], y1, b[2]]);
	});

const L1_WALLS: GB[] = [
	...outer(S1, S2B),
	wallX(-3.6, X0, X1, S1, S2B),
	wallZ(-0.4, -3.6, 0, S1, S2B),
	wallZ(1.65, -6.8, -3.6, S1, S2B),
	wallX(-6.8, 1.65, X1, S1, S2B),
];
const L1_COLS: [number, number][] = [[LC, FC], [RC, FC], [LC, BC], [RC, BC], [LC, -3.6], [RC, -3.6], [LC, -6.8], [RC, -6.8], [-0.4, FC], [-0.4, -3.6], [1.65, -3.6], [1.65, -6.8], [RC, -8.6], [LC, -8.6]];
const L1_DEF: ShellDef = {
	boxes: [
		gb(K.tileKM, [1.725, S1, -6.725], [3.45, FL1, -3.675]),
		...L1_COLS.map(([x, z]) => colAt(x, z, 0.1, S2B)),
		...lintels(1, BM),
		...L1_WALLS.map((w) => gb(K.beam, [w.min[0], BM, w.min[2]], [w.max[0], S2B, w.max[2]])), // balok
		...L1_WALLS.map((w) => gb(K.beam, [w.min[0], 0.1, w.min[2]], [w.max[0], S1, w.max[2]])), // sloof
		...L1_WALLS,
		gb(K.slab, [X0, FILL, ZB], [X1, S1, 0]),
		gb(K.fill, [X0, 0, ZB], [X1, FILL, 0]),
		gb(K.tile, [X0 + T, S1, ZB + T], [X1 - T, FL1, -T]),
	],
	holes: OPS.filter((o) => o.lvl === 1).map(opHole),
	after: thresholds(1, S1, FL1),
	extra: {x: [1.6, -2.9, -0.9], y: [FL1 + 1.8, FL1 + 0.88, FL1 + 1.5, PL1], z: [-2.9, -0.9, -7.6, -4.75]},
	accents: [
		{ax: 0, dir: 1, at: X0 + T, u: [-2.9, -0.9], y: [S1, PL1], key: 'acc0'}, // KT3 bed wall
		{ax: 0, dir: -1, at: 1.575, u: [-6.725, -4.75], y: [S1, PL1], key: 'acc1'}, // TV wall
		{ax: 0, dir: 1, at: -0.325, u: [-3.525, -0.15], y: [S1, PL1], key: 'acc2'}, // ruang tamu
	],
	tiled: [
		{min: [1.724, S1, -6.726], max: [3.451, FL1 + 1.8, -3.674], key: 'kmWall'},
		{min: [1.6, FL1 + 0.88, -10.051], max: [3.451, FL1 + 1.5, -10.049], key: 'splash'},
		{min: [3.449, FL1 + 0.88, -10.05], max: [3.451, FL1 + 1.5, -7.6], key: 'splash'},
	],
};

const L2_WALLS: GB[] = [
	...outer(S2T, WT2),
	wallX(-3.6, -1.3, X1, S2T, WT2),
	wallZ(-0.6, -3.6, 0, S2T, WT2),
	wallZ(-1.3, -6.8, -3.6, S2T, WT2),
	wallZ(0.4, -6.8, -3.6, S2T, WT2),
	wallX(-6.8, -1.3, X1, S2T, WT2),
];
const L2_COLS: [number, number][] = [[LC, FC], [RC, FC], [LC, BC], [RC, BC], [LC, -3.6], [RC, -3.6], [LC, -6.8], [RC, -6.8], [-0.6, FC], [-0.6, -3.6], [-1.3, -3.6], [-1.3, -6.8], [0.4, -3.6], [0.4, -6.8], [RC, -8.6], [LC, -8.6]];
const L2_DEF: ShellDef = {
	boxes: [
		gb(K.tileKM, [-1.225, S2T, -6.725], [0.325, FL2, -3.675]),
		...L2_COLS.map(([x, z]) => colAt(x, z, S2T, WT2)),
		...lintels(2, RB2),
		...L2_WALLS.map((w) => gb(K.beam, [w.min[0], RB2, w.min[2]], [w.max[0], WT2, w.max[2]])), // ring balok
		...L2_WALLS,
		gb(K.slab, [X0, S2B, ZB], [X1, S2T, 0]),
		gb(K.slab, [0.4, S2B - 0.12, 0], [X1, S2T, 1.8]), // dak balkon (over the teras)
		gb(K.tile, [0.4, S2T, 0], [X1, FL2 - 0.015, 1.8]),
		gb(K.tile, [X0 + T, S2T, ZB + T], [X1 - T, FL2, -T]),
	],
	holes: [...OPS.filter((o) => o.lvl === 2).map(opHole), [[STX0, S2B - 0.01, ST_TOP], [-2.4, FL2 + 0.01, -3.675]]],
	after: thresholds(2, S2T, FL2),
	extra: {x: [0.4, 2.8, 2.0], y: [FL2 + 1.8, PL2], z: []},
	accents: [
		{ax: 2, dir: 1, at: -3.525, u: [0.4, 2.8], y: [S2T, PL2], key: 'acc3'}, // KT1 bed wall
		{ax: 2, dir: 1, at: -6.725, u: [2.0, 3.45], y: [S2T, PL2], key: 'acc4'}, // KT2 bed wall
	],
	tiled: [{min: [-1.226, S2T, -6.726], max: [0.326, FL2 + 1.8, -3.674], key: 'kmWall'}],
};

const q3 = (v: number) => Math.round(v * 1000) / 1000;

const faceKey = (S: ShellDef, kind: number, axis: number, dir: number, c: V3, cut: boolean, outside: boolean): MatKey => {
	if (cut) return kind === K.wall ? 'secBrick' : kind === K.fill ? 'secSand' : kind === K.tile || kind === K.tileKM ? 'secTile' : 'secConc';
	if (kind === K.tile || kind === K.tileKM) return axis === 1 && dir > 0 ? (kind === K.tileKM ? 'keramikKM' : 'keramik') : 'trim';
	if (outside) return c[1] < FL1 ? 'plinth' : 'ext';
	if (kind === K.slab && axis === 1) return dir < 0 ? 'ceiling' : 'concrete';
	if (kind === K.fill) return 'concrete';
	for (const a of S.accents) {
		if (axis !== a.ax || dir !== a.dir || Math.abs(c[axis] - a.at) > 0.002) continue;
		const u = axis === 0 ? c[2] : c[0];
		if (u > a.u[0] && u < a.u[1] && c[1] > a.y[0] && c[1] < a.y[1]) return a.key;
	}
	for (const r of S.tiled) if (c[0] >= r.min[0] && c[0] <= r.max[0] && c[1] >= r.min[1] && c[1] <= r.max[1] && c[2] >= r.min[2] && c[2] <= r.max[2]) return r.key;
	return 'int';
};

const buildShell = (S: ShellDef, keepY: number, keepZ: number) => {
	const sx = new Set<number>(S.extra.x.map(q3));
	const sy = new Set<number>(S.extra.y.map(q3));
	const sz = new Set<number>(S.extra.z.map(q3));
	const add = (a: V3, b: V3) => {
		sx.add(q3(a[0])).add(q3(b[0]));
		sy.add(q3(a[1])).add(q3(b[1]));
		sz.add(q3(a[2])).add(q3(b[2]));
	};
	S.boxes.forEach((b) => add(b.min, b.max));
	S.after.forEach((b) => add(b.min, b.max));
	S.holes.forEach(([a, b]) => add(a, b));
	const sorted = (s: Set<number>) => [...s].sort((a, b) => a - b);
	let X = sorted(sx);
	let Y = sorted(sy);
	let Z = sorted(sz);
	const qy = q3(keepY);
	const qz = q3(keepZ);
	if (qy > Y[0] && qy < Y[Y.length - 1]) Y = sorted(new Set([...Y, qy]));
	if (qz > Z[0] && qz < Z[Z.length - 1]) Z = sorted(new Set([...Z, qz]));
	X = X.filter((v, i) => i === 0 || v - X[i - 1] > 1e-4);
	const nx = X.length - 1;
	const ny = Y.length - 1;
	const nz = Z.length - 1;
	const kinds = new Int8Array(nx * ny * nz).fill(-1);
	const I = (i: number, j: number, k: number) => (i * ny + j) * nz + k;
	const at = (arr: number[], v: number) => {
		const t = q3(v);
		let lo = 0;
		let hi = arr.length - 1;
		while (lo < hi) {
			const mid = (lo + hi) >> 1;
			if (arr[mid] < t - 1e-6) lo = mid + 1;
			else hi = mid;
		}
		return lo;
	};
	const fill = (a: V3, b: V3, val: number, onlyEmpty = false) => {
		const i0 = at(X, a[0]);
		const i1 = at(X, b[0]);
		const j0 = at(Y, a[1]);
		const j1 = at(Y, b[1]);
		const k0 = at(Z, a[2]);
		const k1 = at(Z, b[2]);
		for (let i = i0; i < i1; i++)
			for (let j = j0; j < j1; j++)
				for (let k = k0; k < k1; k++) {
					const id = I(i, j, k);
					if (!onlyEmpty || kinds[id] < 0) kinds[id] = val;
				}
	};
	for (let b = S.boxes.length - 1; b >= 0; b--) fill(S.boxes[b].min, S.boxes[b].max, S.boxes[b].k);
	for (const [a, b] of S.holes) fill(a, b, -1);
	for (const b of S.after) fill(b.min, b.max, b.k, true);
	// the cut
	if (qy < Y[ny]) {
		const j0 = at(Y, qy);
		for (let i = 0; i < nx; i++) for (let j = j0; j < ny; j++) for (let k = 0; k < nz; k++) kinds[I(i, j, k)] = -1;
	}
	if (qz < Z[nz]) {
		const k0 = at(Z, qz);
		for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = k0; k < nz; k++) kinds[I(i, j, k)] = -1;
	}
	// faces
	const buckets: number[][] = KEYS.map(() => []);
	const uvs: number[][] = KEYS.map(() => []);
	const nrm: number[][] = KEYS.map(() => []);
	const keyIdx = new Map<MatKey, number>(KEYS.map((k, i) => [k, i]));
	const B = [X, Y, Z];
	const P = (axis: number, w: number, u: number, v: number): V3 => (axis === 0 ? [w, u, v] : axis === 1 ? [v, w, u] : [u, v, w]);
	const UV = (axis: number, p: V3): [number, number] => (axis === 0 ? [p[2], p[1]] : axis === 1 ? [p[0], -p[2]] : [p[0], p[1]]);
	for (let i = 0; i < nx; i++)
		for (let j = 0; j < ny; j++)
			for (let k = 0; k < nz; k++) {
				const kind = kinds[I(i, j, k)];
				if (kind < 0) continue;
				const idx = [i, j, k];
				for (let axis = 0; axis < 3; axis++)
					for (const dir of [-1, 1]) {
						const n = [i, j, k];
						n[axis] += dir;
						const inside = n[0] >= 0 && n[0] < nx && n[1] >= 0 && n[1] < ny && n[2] >= 0 && n[2] < nz;
						if (inside && kinds[I(n[0], n[1], n[2])] >= 0) continue;
						const arr = B[axis];
						const w = dir > 0 ? arr[idx[axis] + 1] : arr[idx[axis]];
						const ua = (axis + 1) % 3;
						const va = (axis + 2) % 3;
						const u0 = B[ua][idx[ua]];
						const u1 = B[ua][idx[ua] + 1];
						const v0 = B[va][idx[va]];
						const v1 = B[va][idx[va] + 1];
						const c: V3 = [0, 0, 0];
						c[axis] = w;
						c[ua] = (u0 + u1) / 2;
						c[va] = (v0 + v1) / 2;
						const cut = dir > 0 && ((axis === 1 && Math.abs(w - qy) < 1e-6) || (axis === 2 && Math.abs(w - qz) < 1e-6));
						const o: V3 = [c[0], c[1], c[2]];
						o[axis] += dir * 0.02;
						const outside = o[0] < X0 || o[0] > X1 || o[2] < ZB || o[2] > 0 || o[1] < 0 || (o[2] > -0.001 && o[1] < BIG);
						const key = faceKey(S, kind, axis, dir, c, cut, outside && !(o[2] > 0 && o[0] > 0.4 && o[1] > S2B - 0.13 && o[1] < S2T && false));
						const bi = keyIdx.get(key)!;
						const a = P(axis, w, u0, v0);
						const b = P(axis, w, u1, v0);
						const cc = P(axis, w, u1, v1);
						const d = P(axis, w, u0, v1);
						const quad = dir > 0 ? [a, b, cc, a, cc, d] : [a, d, cc, a, cc, b];
						for (const p of quad) {
							buckets[bi].push(p[0], p[1], p[2]);
							const t = UV(axis, p);
							uvs[bi].push(t[0], t[1]);
							nrm[bi].push(axis === 0 ? dir : 0, axis === 1 ? dir : 0, axis === 2 ? dir : 0);
						}
					}
			}
	const g = new THREE.BufferGeometry();
	const pos: number[] = [];
	const uv: number[] = [];
	const nn: number[] = [];
	buckets.forEach((bk, bi) => {
		if (!bk.length) return;
		g.addGroup(pos.length / 3, bk.length / 3, bi);
		pos.push(...bk);
		uv.push(...uvs[bi]);
		nn.push(...nrm[bi]);
	});
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	return g;
};

const Shell: React.FC<{def: ShellDef; hm: HM}> = ({def, hm}) => {
	const k = useContext(KeepCtx);
	const ky = Math.round(k.y * 100) / 100;
	const kz = Math.round(k.z * 100) / 100;
	const geo = useMemo(() => buildShell(def, ky, kz), [def, ky, kz]);
	const mats = useMemo(() => KEYS.map((key) => hm[key]), [hm]);
	return (
		<mesh geometry={geo} material={mats} castShadow receiveShadow>
		</mesh>
	);
};

// ===========================================================================
// Windows + doors (world space, from OPS)
// ===========================================================================

const OpFrame: React.FC<{hm: HM; op: Op}> = ({hm, op}) => {
	const {a0, a1, y0, y1} = op;
	const o = op.out ?? 1;
	const fl = op.lvl === 1 ? FL1 : FL2;
	const parts: React.ReactNode[] = [];
	let n = 0;
	const B = (u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, mat: THREE.Material, edges = true, lw = 1.1) => {
		const wa = Math.min(w0, w1);
		const wb = Math.max(w0, w1);
		const [mn, mx]: [V3, V3] = op.ax === 'z' ? [[u0, v0, op.c + wa], [u1, v1, op.c + wb]] : [[op.c + wa, v0, u0], [op.c + wb, v1, u1]];
		parts.push(<CB key={n++} min={mn} max={mx} mat={mat} edges={edges} lw={lw} />);
	};
	const f = 0.05;
	const fd = 0.035;
	const glassPane = (u0: number, u1: number, v0: number, v1: number, w = 0) => B(u0, u1, v0, v1, w - 0.004, w + 0.004, hm.glass, false);
	const ring = (u0: number, u1: number, v0: number, v1: number, t: number, w0: number, w1: number, mat: THREE.Material) => {
		B(u0, u0 + t, v0, v1, w0, w1, mat);
		B(u1 - t, u1, v0, v1, w0, w1, mat);
		B(u0 + t, u1 - t, v1 - t, v1, w0, w1, mat);
		B(u0 + t, u1 - t, v0, v0 + t, w0, w1, mat);
	};
	const sills = () => {
		if (op.out) B(a0 - 0.05, a1 + 0.05, y0 - 0.05, y0, o * H2, o * (H2 + 0.07), hm.white);
		B(a0 - 0.03, a1 + 0.03, y0 - 0.03, y0, -o * H2, -o * (H2 + 0.04), hm.trim);
	};
	if (op.kind === 'win') {
		ring(a0, a1, y0, y1, f, -fd, fd, hm.alu);
		const tr = y1 - y0 > 1.0 ? y1 - 0.42 : null;
		if (tr) {
			B(a0 + f, a1 - f, tr - 0.025, tr + 0.025, -fd, fd, hm.alu);
			glassPane(a0 + f, a1 - f, tr + 0.025, y1 - f);
		}
		const top = tr ? tr - 0.025 : y1 - f;
		const leaves = a1 - a0 > 1.0 ? 2 : 1;
		const lw = (a1 - a0 - 2 * f) / leaves;
		for (let l = 0; l < leaves; l++) {
			const u0 = a0 + f + l * lw;
			const u1 = u0 + lw;
			ring(u0 + 0.005, u1 - 0.005, y0 + f, top, 0.035, -0.02, 0.025, hm.alu); // casement sash
			glassPane(u0 + 0.04, u1 - 0.04, y0 + f + 0.035, top - 0.035);
			const hu = l === 0 && leaves === 2 ? u1 - 0.07 : u0 + 0.07;
			B(hu - 0.012, hu + 0.012, (y0 + top) / 2 - 0.07, (y0 + top) / 2 + 0.07, -o * 0.02, -o * 0.05, hm.chrome, false);
		}
		sills();
	} else if (op.kind === 'high') {
		ring(a0, a1, y0, y1, f, -fd, fd, hm.alu);
		const nL = 5;
		for (let i = 0; i < nL; i++) {
			const v = y0 + f + ((i + 0.5) * (y1 - y0 - 2 * f)) / nL;
			B(a0 + f, a1 - f, v - 0.007, v + 0.007, -0.045, 0.045, hm.glass, true, 0.8); // nako louvres
		}
		B(a0 + f + 0.03, a0 + f + 0.045, y0 + f, y1 - f, -0.05, 0.05, hm.alu, false);
		B(a1 - f - 0.045, a1 - f - 0.03, y0 + f, y1 - f, -0.05, 0.05, hm.alu, false);
		sills();
	} else if (op.kind === 'roster') {
		const step = 0.2;
		for (let u = a0; u <= a1 + 1e-6; u += step) B(Math.max(a0, u - 0.025), Math.min(a1, u + 0.025), y0, y1, -H2, H2, hm.concrete, true, 1);
		for (let v = y0; v <= y1 + 1e-6; v += step) B(a0, a1, Math.max(y0, v - 0.025), Math.min(y1, v + 0.025), -H2, H2, hm.concrete, true, 1);
	} else if (op.kind === 'door' || op.kind === 'kmdoor' || op.kind === 'door2') {
		const kd = op.kind === 'door2' ? hm.woodDark : hm.frame;
		const kt = 0.06;
		B(a0, a0 + kt, fl, y1, -0.06, 0.06, kd);
		B(a1 - kt, a1, fl, y1, -0.06, 0.06, kd);
		B(a0, a1, y1 - kt, y1, -0.06, 0.06, kd);
		const leafMat = op.kind === 'kmdoor' ? paint('#C9D3D6') : op.kind === 'door2' ? hm.wood : hm.woodLight;
		const leaves = op.kind === 'door2' ? 2 : 1;
		const lw = (a1 - a0 - 2 * kt) / leaves;
		for (let l = 0; l < leaves; l++) {
			const u0 = a0 + kt + l * lw + 0.004;
			const u1 = u0 + lw - 0.008;
			B(u0, u1, fl + 0.006, y1 - kt - 0.004, -0.02, 0.02, leafMat, true, 1.2);
			if (op.kind === 'door2') {
				for (let g = 1; g < 4; g++) {
					const u = u0 + ((u1 - u0) * g) / 4;
					B(u - 0.006, u + 0.006, fl + 0.12, y1 - kt - 0.12, o * 0.02, o * 0.024, hm.woodDark, false);
				}
				const hu = l === 0 ? u1 - 0.08 : u0 + 0.08;
				B(hu - 0.015, hu + 0.015, fl + 0.7, fl + 1.5, o * 0.04, o * 0.07, hm.black);
				B(hu - 0.012, hu + 0.012, fl + 0.9, fl + 0.93, o * 0.02, o * 0.07, hm.black, false);
			} else if (op.kind === 'kmdoor') {
				for (let s = 0; s < 4; s++) B(u0 + 0.12, u1 - 0.12, fl + 0.12 + s * 0.05, fl + 0.14 + s * 0.05, -0.026, 0.026, hm.steelDark, false); // vent louvre
				for (const sd of [-1, 1]) B(u1 - 0.14, u1 - 0.05, fl + 1.0, fl + 1.025, sd * 0.02, sd * 0.06, hm.chrome, false);
			} else {
				for (const sd of [-1, 1]) {
					B(u0 + 0.12, u1 - 0.12, fl + 0.25, fl + 0.95, sd * 0.02, sd * 0.03, leafMat, true, 0.9);
					B(u0 + 0.12, u1 - 0.12, fl + 1.15, y1 - kt - 0.2, sd * 0.02, sd * 0.03, leafMat, true, 0.9);
					B(u1 - 0.16, u1 - 0.05, fl + 1.02, fl + 1.045, sd * 0.02, sd * 0.065, hm.chrome, false);
				}
			}
		}
	} else if (op.kind === 'slide') {
		ring(a0, a1, y0, y1, f, -0.045, 0.045, hm.alu);
		const mid = (a0 + a1) / 2;
		ring(a0 + f, mid + 0.03, fl, y1 - f, 0.045, -0.035, -0.005, hm.alu);
		glassPane(a0 + f + 0.045, mid - 0.015, fl + 0.045, y1 - f - 0.045, -0.02);
		ring(mid - 0.03, a1 - f, fl, y1 - f, 0.045, 0.005, 0.035, hm.alu);
		glassPane(mid + 0.015, a1 - f - 0.045, fl + 0.045, y1 - f - 0.045, 0.02);
		B(mid - 0.015, mid + 0.015, fl + 0.9, fl + 1.2, -0.06, -0.035, hm.chrome, false);
	}
	return <>{parts}</>;
};

// ===========================================================================
// Furniture (local frames, facing +z, origin = back centre on the floor)
// ===========================================================================

const Legs: React.FC<{hm: HM; x: number; z0: number; z1: number; h: number; s?: number; mat?: THREE.Material}> = ({hm, x, z0, z1, h, s = 0.03, mat}) => (
	<>
		{[-x, x].flatMap((xx) =>
			[z0, z1].map((zz) => <CB key={`${xx}${zz}`} min={[xx - s, 0, zz - s]} max={[xx + s, h, zz + s]} mat={mat ?? hm.black} edges={false} />),
		)}
	</>
);

const Bed: React.FC<{hm: HM; w: number; l?: number; sheet: string; blanket: string; pillows?: number}> = ({hm, w, l = 2.0, sheet, blanket, pillows = 2}) => {
	const hw = w / 2;
	const pw = (w - 0.12) / pillows;
	return (
		<>
			<CB min={[-hw - 0.06, 0, 0]} max={[hw + 0.06, 1.1, 0.07]} mat={hm.woodDark} uv={2} />
			<CB min={[-hw + 0.04, 0.5, 0.07]} max={[hw - 0.04, 1.0, 0.11]} mat={hm.upholster} lw={1.1} />
			{[-1, 0, 1].map((i) => (
				<CB key={i} min={[i * (w / 3) - 0.004, 0.52, 0.11]} max={[i * (w / 3) + 0.004, 0.98, 0.112]} mat={hm.woodDark} edges={false} />
			))}
			<CB min={[-hw, 0.1, 0.07]} max={[hw, 0.32, l]} mat={hm.wood} uv={2} />
			<Legs hm={hm} x={hw - 0.05} z0={0.15} z1={l - 0.06} h={0.1} mat={hm.woodDark} />
			<CB min={[-hw + 0.03, 0.32, 0.09]} max={[hw - 0.03, 0.55, l - 0.03]} mat={cloth(sheet)} lw={1.1} />
			<CB min={[-hw - 0.012, 0.34, 0.85]} max={[hw + 0.012, 0.58, l + 0.01]} mat={cloth(blanket)} lw={1.1} />
			<CB min={[-hw - 0.016, 0.34, 0.85]} max={[hw + 0.016, 0.6, 1.08]} mat={cloth(sheet)} lw={1.1} />
			{Array.from({length: pillows}, (_, i) => (
				<Soft key={i} p={[-hw + 0.06 + pw * (i + 0.5), 0.63, 0.3]} s={[pw - 0.08, 0.14, 0.4]} mat={hm.cushionB} rot={[0.25, 0, 0]} />
			))}
			<Soft p={[hw * 0.3, 0.66, 0.55]} s={[0.36, 0.14, 0.12]} mat={hm.cushionA} rot={[0.5, 0.2, 0]} />
			<CB min={[-hw - 0.2, 0, 1.2]} max={[hw + 0.2, 0.012, l + 0.5]} mat={hm.rugC} edges={false} />
		</>
	);
};

const Nightstand: React.FC<{hm: HM; lampOn?: boolean}> = ({hm}) => (
	<>
		<CB min={[-0.23, 0.06, 0.02]} max={[0.23, 0.52, 0.44]} mat={hm.wood} uv={2} />
		{[0.09, 0.3].map((y) => (
			<CB key={y} min={[-0.2, y, 0.44]} max={[0.2, y + 0.17, 0.455]} mat={hm.woodDark} lw={0.9} />
		))}
		{[0.175, 0.385].map((y) => (
			<CB key={y} min={[-0.04, y - 0.01, 0.455]} max={[0.04, y + 0.01, 0.47]} mat={hm.chrome} edges={false} />
		))}
		<Legs hm={hm} x={0.2} z0={0.05} z1={0.41} h={0.06} />
		<Cyl p={[0.06, 0.52, 0.2]} r={0.06} h={0.05} mat={hm.woodDark} />
		<Rod a={[0.06, 0.57, 0.2]} b={[0.06, 0.8, 0.2]} r={0.008} mat={hm.chrome} />
		<Cyl p={[0.06, 0.78, 0.2]} r={0.13} r2={0.08} h={0.16} mat={hm.lamp} />
		<CB min={[-0.18, 0.52, 0.12]} max={[-0.04, 0.56, 0.32]} mat={hm.red} lw={0.8} />
	</>
);

const Wardrobe: React.FC<{hm: HM; w: number; h?: number; d?: number; doors?: number; body?: THREE.Material; front?: THREE.Material}> = ({hm, w, h = 2.15, d = 0.6, doors = 2, body, front}) => {
	const hw = w / 2;
	const dw = (w - 0.04) / doors;
	return (
		<>
			<CB min={[-hw, 0.06, 0]} max={[hw, h, d]} mat={body ?? hm.woodLight} uv={2} />
			<CB min={[-hw + 0.02, 0, 0.02]} max={[hw - 0.02, 0.06, d - 0.04]} mat={hm.black} edges={false} />
			{Array.from({length: doors}, (_, i) => {
				const u0 = -hw + 0.02 + i * dw + 0.004;
				const u1 = u0 + dw - 0.008;
				const hx = i % 2 === 0 ? u1 - 0.05 : u0 + 0.05;
				return (
					<React.Fragment key={i}>
						<CB min={[u0, 0.09, d]} max={[u1, h - 0.03, d + 0.02]} mat={front ?? hm.cabinetW} lw={1} />
						<CB min={[hx - 0.012, 0.9, d + 0.02]} max={[hx + 0.012, 1.3, d + 0.045]} mat={hm.steelDark} edges={false} />
					</React.Fragment>
				);
			})}
			<CB min={[-hw - 0.02, h, -0.0]} max={[hw + 0.02, h + 0.04, d + 0.04]} mat={body ?? hm.woodLight} lw={1} />
		</>
	);
};

const Chair: React.FC<{hm: HM; seat: THREE.Material; frame?: THREE.Material}> = ({hm, seat, frame}) => (
	<>
		<CB min={[-0.22, 0.43, -0.2]} max={[0.22, 0.48, 0.22]} mat={seat} lw={1} />
		<CB min={[-0.21, 0.48, -0.22]} max={[0.21, 0.92, -0.18]} mat={frame ?? seat} lw={1} />
		<Legs hm={hm} x={0.19} z0={-0.19} z1={0.19} h={0.43} s={0.018} mat={frame ?? hm.woodDark} />
	</>
);

const Desk: React.FC<{hm: HM; w?: number; d?: number; top?: THREE.Material; chair?: THREE.Material}> = ({hm, w = 1.2, d = 0.6, top, chair}) => {
	const hw = w / 2;
	return (
		<>
			<CB min={[-hw, 0.72, 0]} max={[hw, 0.75, d]} mat={top ?? hm.woodLight} uv={2} />
			<CB min={[-hw, 0, 0.02]} max={[-hw + 0.03, 0.72, d - 0.02]} mat={hm.cabinetW} lw={1} />
			<CB min={[hw - 0.42, 0, 0.02]} max={[hw, 0.72, d - 0.02]} mat={hm.cabinetW} lw={1} />
			{[0.05, 0.28, 0.5].map((y) => (
				<React.Fragment key={y}>
					<CB min={[hw - 0.4, y, d - 0.02]} max={[hw - 0.02, y + 0.2, d - 0.005]} mat={hm.cabinetW} lw={0.9} />
					<CB min={[hw - 0.25, y + 0.09, d - 0.005]} max={[hw - 0.17, y + 0.11, d + 0.01]} mat={hm.steelDark} edges={false} />
				</React.Fragment>
			))}
			{/* laptop */}
			<CB min={[-0.22, 0.75, 0.22]} max={[0.12, 0.765, 0.46]} mat={hm.steel} lw={0.9} />
			<At p={[-0.05, 0.765, 0.22]} rot={0}>
				<mesh position={[0, 0.11, -0.03]} rotation={[-0.25, 0, 0]} material={hm.steel} castShadow>
					<boxGeometry args={[0.34, 0.22, 0.01]} />
				</mesh>
				<mesh position={[0, 0.11, -0.023]} rotation={[-0.25, 0, 0]} material={hm.screen}>
					<planeGeometry args={[0.3, 0.18]} />
				</mesh>
			</At>
			{/* lamp + books + mug */}
			<Cyl p={[hw - 0.15, 0.75, 0.12]} r={0.06} h={0.02} mat={hm.black} />
			<Rod a={[hw - 0.15, 0.77, 0.12]} b={[hw - 0.2, 1.1, 0.2]} r={0.008} mat={hm.black} />
			<Cyl p={[hw - 0.21, 1.02, 0.22]} r={0.07} r2={0.03} h={0.1} mat={hm.yellow} />
			{['#2F6690', '#C8553D', '#F2C14E'].map((c, i) => (
				<CB key={c} min={[-hw + 0.06, 0.75 + i * 0.035, 0.1]} max={[-hw + 0.3, 0.783 + i * 0.035, 0.28]} mat={paint(c)} lw={0.8} />
			))}
			<Cyl p={[0.28, 0.75, 0.3]} r={0.035} h={0.09} mat={hm.white} />
			<Furn o={[-0.1, 0, d + 0.35]} r={2}>
				<Chair hm={hm} seat={chair ?? hm.black} frame={hm.steelDark} />
			</Furn>
		</>
	);
};

const Sofa: React.FC<{hm: HM; w: number; d?: number; fab: THREE.Material; seats?: number; cush?: THREE.Material[]}> = ({hm, w, d = 0.88, fab, seats = 3, cush}) => {
	const hw = w / 2;
	const arm = 0.16;
	const sw = (w - 2 * arm) / seats;
	const cs = cush ?? [hm.cushionA, hm.cushionB, hm.cushionC];
	return (
		<>
			<CB min={[-hw, 0.1, 0]} max={[hw, 0.42, d]} mat={fab} lw={1.2} />
			<CB min={[-hw, 0.42, 0]} max={[hw, 0.86, 0.2]} mat={fab} lw={1.2} />
			<CB min={[-hw, 0.42, 0]} max={[-hw + arm, 0.64, d]} mat={fab} lw={1.2} />
			<CB min={[hw - arm, 0.42, 0]} max={[hw, 0.64, d]} mat={fab} lw={1.2} />
			{Array.from({length: seats}, (_, i) => (
				<CB key={i} min={[-hw + arm + i * sw + 0.008, 0.42, 0.2]} max={[-hw + arm + (i + 1) * sw - 0.008, 0.54, d - 0.02]} mat={fab} lw={1} />
			))}
			{Array.from({length: seats}, (_, i) => (
				<Soft key={`b${i}`} p={[-hw + arm + (i + 0.5) * sw, 0.7, 0.3]} s={[sw - 0.06, 0.34, 0.14]} mat={fab} rot={[-0.15, 0, 0]} />
			))}
			<Soft p={[-hw + arm + 0.22, 0.68, 0.42]} s={[0.36, 0.34, 0.12]} mat={cs[0]} rot={[-0.2, 0.3, 0]} />
			<Soft p={[hw - arm - 0.22, 0.68, 0.42]} s={[0.36, 0.34, 0.12]} mat={cs[2 % cs.length]} rot={[-0.2, -0.3, 0]} />
			<Legs hm={hm} x={hw - 0.06} z0={0.06} z1={d - 0.06} h={0.1} s={0.02} mat={hm.woodDark} />
		</>
	);
};

const Armchair: React.FC<{hm: HM; fab: THREE.Material}> = ({hm, fab}) => <Sofa hm={hm} w={0.85} d={0.8} fab={fab} seats={1} cush={[hm.cushionA, hm.cushionA, hm.cushionC]} />;

const CoffeeTable: React.FC<{hm: HM; w?: number; d?: number}> = ({hm, w = 1.0, d = 0.55}) => (
	<>
		<CB min={[-w / 2, 0.36, 0]} max={[w / 2, 0.41, d]} mat={hm.wood} uv={2} />
		<CB min={[-w / 2 + 0.05, 0.12, 0.05]} max={[w / 2 - 0.05, 0.14, d - 0.05]} mat={hm.woodDark} lw={1} />
		<Legs hm={hm} x={w / 2 - 0.05} z0={0.05} z1={d - 0.05} h={0.36} s={0.022} mat={hm.woodDark} />
		<Cyl p={[w * 0.25, 0.41, d / 2]} r={0.05} r2={0.035} h={0.14} mat={hm.pot} />
		<At p={[w * 0.25, 0.6, d / 2]}>
			<mesh material={hm.pink}>
				<icosahedronGeometry args={[0.06, 0]} />
			</mesh>
		</At>
		<CB min={[-w * 0.35, 0.41, 0.12]} max={[-w * 0.05, 0.44, 0.34]} mat={hm.cushionC} lw={0.8} />
		<Cyl p={[-w * 0.2, 0.41, d - 0.12]} r={0.035} h={0.08} mat={hm.white} />
	</>
);

const Rug: React.FC<{min: V3; max: V3; mat: THREE.Material; border?: THREE.Material}> = ({min, max, mat, border}) => (
	<>
		<CB min={[min[0], 0, min[2]]} max={[max[0], 0.012, max[2]]} mat={border ?? mat} edges={false} />
		{border ? <CB min={[min[0] + 0.08, 0.012, min[2] + 0.08]} max={[max[0] - 0.08, 0.014, max[2] - 0.08]} mat={mat} edges={false} /> : null}
	</>
);

const Books: React.FC<{x0: number; x1: number; y: number; z0: number; z1: number; seed: number}> = ({x0, x1, y, z0, z1, seed}) => {
	const list = useMemo(() => {
		const rnd = mulberry32(seed);
		const cols = ['#C8553D', '#2F6690', '#F2C14E', '#5C946E', '#8E5572', '#E8E1D3', '#3A3D40'];
		const out: {a: number; b: number; h: number; c: string}[] = [];
		let x = x0;
		while (x < x1 - 0.05) {
			const w = 0.025 + rnd() * 0.035;
			if (rnd() < 0.12) {
				x += 0.08;
				continue;
			}
			out.push({a: x, b: x + w, h: 0.18 + rnd() * 0.1, c: cols[Math.floor(rnd() * cols.length)]});
			x += w + 0.004;
		}
		return out;
	}, [x0, x1, seed]);
	return (
		<>
			{list.map((b, i) => (
				<CB key={i} min={[b.a, y, z0]} max={[b.b, y + b.h, z1]} mat={paint(b.c)} edges={false} />
			))}
		</>
	);
};

const Shelf: React.FC<{hm: HM; w: number; h: number; d?: number; seed: number}> = ({hm, w, h, d = 0.32, seed}) => {
	const hw = w / 2;
	const ys = [0.08, 0.45, 0.85, 1.25, 1.65].filter((y) => y < h - 0.1);
	return (
		<>
			<CB min={[-hw, 0, 0]} max={[-hw + 0.025, h, d]} mat={hm.woodLight} lw={1} />
			<CB min={[hw - 0.025, 0, 0]} max={[hw, h, d]} mat={hm.woodLight} lw={1} />
			<CB min={[-hw, h - 0.025, 0]} max={[hw, h, d]} mat={hm.woodLight} lw={1} />
			<CB min={[-hw, 0, 0]} max={[hw, h, 0.01]} mat={hm.woodDark} edges={false} />
			{ys.map((y, i) => (
				<React.Fragment key={y}>
					<CB min={[-hw + 0.025, y - 0.02, 0]} max={[hw - 0.025, y, d]} mat={hm.woodLight} lw={0.9} />
					<Books x0={-hw + 0.04} x1={i % 2 ? hw - 0.25 : hw - 0.04} y={y} z0={0.04} z1={d - 0.04} seed={seed + i} />
					{i % 2 ? <Cyl p={[hw - 0.13, y, d / 2]} r={0.05} r2={0.04} h={0.12} mat={hm.pot} /> : null}
				</React.Fragment>
			))}
		</>
	);
};

const Plant: React.FC<{hm: HM; p: V3; s?: number; seed?: number}> = ({hm, p, s = 1, seed = 3}) => {
	const geo = useMemo(() => {
		const g = new THREE.IcosahedronGeometry(0.26 * s, 1);
		const rnd = mulberry32(seed);
		const pp = g.getAttribute('position');
		for (let i = 0; i < pp.count; i++) {
			const k = 1 + (rnd() - 0.5) * 0.35;
			pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * k * 1.15, pp.getZ(i) * k);
		}
		g.computeVertexNormals();
		return g;
	}, [s, seed]);
	return (
		<At p={p}>
			<mesh position={[0, 0.2 * s, 0]} material={hm.pot} castShadow>
				<cylinderGeometry args={[0.17 * s, 0.13 * s, 0.4 * s, 16]} />
			</mesh>
			<mesh geometry={geo} position={[0, 0.66 * s, 0]} material={hm.leaf1} castShadow>
			</mesh>
			<mesh geometry={geo} position={[0.08 * s, 0.9 * s, 0.05 * s]} scale={0.7} material={hm.leaf2} castShadow>
			</mesh>
		</At>
	);
};

/** Curtains for a window of width w, hung on the wall plane (local z = 0 is the wall face, room is +z). */
const Curtains: React.FC<{hm: HM; w: number; y0: number; y1: number; mat?: THREE.Material}> = ({hm, w, y0, y1, mat}) => {
	const cm = mat ?? hm.curtain;
	const panel = (x0: number) =>
		[0, 1, 2, 3].map((i) => <CB key={`${x0}${i}`} min={[x0 + i * 0.075, y0, 0.06 + (i % 2) * 0.03]} max={[x0 + i * 0.075 + 0.08, y1 - 0.05, 0.1 + (i % 2) * 0.03]} mat={cm} lw={0.8} />);
	return (
		<>
			<Rod a={[-w / 2 - 0.25, y1, 0.09]} b={[w / 2 + 0.25, y1, 0.09]} r={0.012} mat={hm.black} />
			{panel(-w / 2 - 0.22)}
			{panel(w / 2 - 0.08)}
		</>
	);
};

const ACIndoor: React.FC<{hm: HM}> = ({hm}) => (
	<>
		<CB min={[-0.42, 0, 0]} max={[0.42, 0.28, 0.21]} mat={hm.white} />
		<CB min={[-0.38, 0.02, 0.21]} max={[0.38, 0.06, 0.215]} mat={hm.steelDark} edges={false} />
		<CB min={[0.25, 0.2, 0.21]} max={[0.32, 0.215, 0.214]} mat={paint('#4DB6E8')} edges={false} />
		<Rod a={[0.4, 0.05, 0.05]} b={[0.6, 0.05, 0.05]} r={0.012} mat={hm.white} />
	</>
);

const Frame: React.FC<{hm: HM; w: number; h: number; y: number; art: string}> = ({hm, w, h, y, art}) => (
	<>
		<CB min={[-w / 2, y, 0]} max={[w / 2, y + h, 0.03]} mat={hm.black} lw={1} />
		<CB min={[-w / 2 + 0.04, y + 0.04, 0.03]} max={[w / 2 - 0.04, y + h - 0.04, 0.033]} mat={hm.white} edges={false} />
		<CB min={[-w / 2 + 0.08, y + 0.08, 0.033]} max={[w / 2 - 0.08, y + h - 0.08, 0.036]} mat={paint(art)} edges={false} />
	</>
);

const Downlight: React.FC<{hm: HM; p: V3}> = ({hm, p}) => (
	<At p={p}>
		<mesh position={[0, -0.006, 0]} material={hm.lamp}>
			<cylinderGeometry args={[0.06, 0.06, 0.012, 16]} />
		</mesh>
	</At>
);

// ---- bathroom ----

const Toilet: React.FC<{hm: HM}> = ({hm}) => (
	<>
		<CB min={[-0.2, 0.42, 0.02]} max={[0.2, 0.8, 0.2]} mat={hm.porcelain} />
		<CB min={[-0.215, 0.8, 0.01]} max={[0.215, 0.835, 0.21]} mat={hm.porcelain} lw={1} />
		<Cyl p={[0, 0.835, 0.11]} r={0.03} h={0.01} mat={hm.chrome} ol={0.002} />
		<At p={[0, 0, 0.42]}>
			<mesh position={[0, 0.19, 0]} scale={[1, 1, 1.25]} material={hm.porcelain} castShadow>
				<cylinderGeometry args={[0.15, 0.12, 0.38, 22]} />
			</mesh>
			<mesh position={[0, 0.4, 0]} scale={[1, 1, 1.3]} material={hm.porcelain} castShadow>
				<cylinderGeometry args={[0.185, 0.175, 0.04, 26]} />
			</mesh>
			<mesh position={[0, 0.421, 0.01]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1.25, 1]} material={hm.water}>
				<circleGeometry args={[0.13, 24]} />
			</mesh>
			<mesh position={[0, 0.66, -0.2]} rotation={[Math.PI / 2 - 0.12, 0, 0]} scale={[1, 1, 1.3]} material={hm.porcelain} castShadow>
				<cylinderGeometry args={[0.18, 0.18, 0.03, 26]} />
			</mesh>
		</At>
		{/* jet washer (bidet spray) */}
		<CB min={[0.26, 0.55, 0]} max={[0.3, 0.6, 0.04]} mat={hm.chrome} edges={false} />
		<Rod a={[0.28, 0.57, 0.04]} b={[0.28, 0.72, 0.07]} r={0.012} mat={hm.white} />
		<Rod a={[0.28, 0.55, 0.03]} b={[0.32, 0.25, 0.06]} r={0.006} mat={hm.chrome} />
		{/* tissue holder */}
		<CB min={[-0.38, 0.65, 0]} max={[-0.26, 0.75, 0.1]} mat={hm.chrome} lw={0.8} />
	</>
);

const Vanity: React.FC<{hm: HM; w?: number}> = ({hm, w = 0.7}) => {
	const hw = w / 2;
	return (
		<>
			<CB min={[-hw, 0.15, 0]} max={[hw, 0.8, 0.46]} mat={hm.wood} uv={2} />
			<CB min={[-hw + 0.01, 0.17, 0.46]} max={[-0.005, 0.76, 0.475]} mat={hm.woodLight} lw={0.9} />
			<CB min={[0.005, 0.17, 0.46]} max={[hw - 0.01, 0.76, 0.475]} mat={hm.woodLight} lw={0.9} />
			<CB min={[-hw - 0.01, 0.8, 0]} max={[hw + 0.01, 0.83, 0.5]} mat={hm.granite} lw={1} />
			<At p={[0, 0.83, 0.27]}>
				<mesh position={[0, 0.06, 0]} scale={[1, 1, 0.75]} material={hm.porcelain} castShadow>
					<cylinderGeometry args={[0.2, 0.16, 0.12, 28]} />
				</mesh>
				<mesh position={[0, 0.121, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.75, 1]} material={hm.steel}>
					<circleGeometry args={[0.17, 24]} />
				</mesh>
			</At>
			<Rod a={[0, 0.83, 0.06]} b={[0, 1.08, 0.06]} r={0.014} mat={hm.chrome} />
			<Rod a={[0, 1.08, 0.06]} b={[0, 1.06, 0.18]} r={0.01} mat={hm.chrome} />
			<CB min={[-0.27, 1.05, 0]} max={[0.27, 1.85, 0.02]} mat={hm.black} lw={1} />
			<CB min={[-0.24, 1.08, 0.02]} max={[0.24, 1.82, 0.025]} mat={hm.mirror} edges={false} />
			<CB min={[-0.22, 1.9, 0]} max={[0.22, 1.94, 0.07]} mat={hm.lamp} lw={0.9} />
			<Cyl p={[hw - 0.08, 0.83, 0.1]} r={0.03} h={0.1} mat={paint('#7FC3E8')} />
			<Cyl p={[-hw + 0.08, 0.83, 0.1]} r={0.025} h={0.14} mat={hm.pink} />
		</>
	);
};

/** Shower corner in the back of a bathroom (local x in [-w/2, w/2], z in [0, d]). */
const Shower: React.FC<{hm: HM; w: number; d: number}> = ({hm, w, d}) => {
	const hw = w / 2;
	return (
		<>
			{/* glass screen (fixed panel), aluminium profiles */}
			<CB min={[-hw, 0, d - 0.01]} max={[hw - 0.55, 2.0, d + 0.01]} mat={hm.glass} lw={0.9} />
			<CB min={[-hw, 0, d - 0.02]} max={[-hw + 0.03, 2.0, d + 0.02]} mat={hm.chrome} edges={false} />
			<CB min={[hw - 0.58, 0, d - 0.02]} max={[hw - 0.55, 2.0, d + 0.02]} mat={hm.chrome} edges={false} />
			<CB min={[-hw, 0, d - 0.03]} max={[hw, 0.05, d + 0.03]} mat={hm.white} lw={0.9} />
			{/* riser + head + mixer */}
			<CB min={[-0.08, 1.0, 0]} max={[0.08, 1.14, 0.05]} mat={hm.chrome} lw={0.9} />
			<Rod a={[0, 1.14, 0.03]} b={[0, 2.05, 0.03]} r={0.012} mat={hm.chrome} />
			<Rod a={[0, 2.05, 0.03]} b={[0, 2.05, 0.3]} r={0.01} mat={hm.chrome} />
			<Cyl p={[0, 2.02, 0.32]} r={0.11} h={0.025} mat={hm.chrome} ol={0.003} />
			<Rod a={[0.08, 1.05, 0.04]} b={[0.12, 0.4, 0.1]} r={0.006} mat={hm.chrome} />
			<CB min={[0.2, 1.2, 0]} max={[0.26, 1.45, 0.06]} mat={hm.chrome} edges={false} />
			{/* niche shelf with bottles */}
			<CB min={[-hw + 0.1, 1.25, 0]} max={[-hw + 0.5, 1.27, 0.14]} mat={hm.granite} edges={false} />
			{['#E05A4F', '#F2C14E', '#7FC3E8'].map((c, i) => (
				<Cyl key={c} p={[-hw + 0.17 + i * 0.11, 1.27, 0.07]} r={0.03} h={0.14 + (i % 2) * 0.05} mat={paint(c)} ol={0.003} />
			))}
			{/* floor drain */}
			<CB min={[-0.06, 0, d / 2 - 0.06]} max={[0.06, 0.004, d / 2 + 0.06]} mat={hm.chrome} lw={0.7} />
		</>
	);
};

const TowelRail: React.FC<{hm: HM; color: string}> = ({hm, color}) => (
	<>
		<Rod a={[-0.3, 1.25, 0.08]} b={[0.3, 1.25, 0.08]} r={0.012} mat={hm.chrome} />
		<CB min={[-0.32, 1.2, 0]} max={[-0.29, 1.3, 0.09]} mat={hm.chrome} edges={false} />
		<CB min={[0.29, 1.2, 0]} max={[0.32, 1.3, 0.09]} mat={hm.chrome} edges={false} />
		<CB min={[-0.24, 0.75, 0.065]} max={[0.24, 1.27, 0.095]} mat={paint(color)} lw={0.9} />
	</>
);

const WaterHeater: React.FC<{hm: HM}> = ({hm}) => (
	<>
		<CB min={[-0.22, 0, 0]} max={[0.22, 0.55, 0.3]} mat={hm.white} />
		<Cyl p={[0, 0.25, 0.3]} r={0.04} h={0.012} mat={hm.chrome} ol={0.002} />
		<CB min={[-0.1, 0.42, 0.3]} max={[0.1, 0.47, 0.305]} mat={paint('#4DB6E8')} edges={false} />
		<Rod a={[-0.1, 0, 0.12]} b={[-0.1, -0.35, 0.12]} r={0.012} mat={hm.chrome} />
		<Rod a={[0.1, 0, 0.12]} b={[0.1, -0.35, 0.12]} r={0.012} mat={hm.red} />
	</>
);

// ---- kitchen ----

const KitchenRun: React.FC<{hm: HM; len: number; sink?: number; stove?: number; uppers?: [number, number]; front?: THREE.Material}> = ({hm, len, sink, stove, uppers, front}) => {
	const mods = Math.max(1, Math.round(len / 0.5));
	const mw = len / mods;
	const fm = front ?? hm.cabinetG;
	return (
		<>
			<CB min={[0, 0, 0.04]} max={[len, 0.1, 0.54]} mat={hm.black} edges={false} />
			<CB min={[0, 0.1, 0]} max={[len, 0.85, 0.56]} mat={hm.cabinetW} />
			{Array.from({length: mods}, (_, i) => (
				<React.Fragment key={i}>
					<CB min={[i * mw + 0.004, 0.12, 0.56]} max={[(i + 1) * mw - 0.004, 0.83, 0.58]} mat={fm} lw={1} />
					<CB min={[i * mw + 0.06, 0.76, 0.58]} max={[(i + 1) * mw - 0.06, 0.78, 0.6]} mat={hm.steelDark} edges={false} />
				</React.Fragment>
			))}
			<CB min={[0, 0.85, 0]} max={[len, 0.89, 0.62]} mat={hm.granite} />
			{sink !== undefined ? (
				<>
					<CB min={[sink - 0.4, 0.89, 0.1]} max={[sink + 0.4, 0.895, 0.52]} mat={hm.steel} lw={1} />
					<CB min={[sink - 0.36, 0.895, 0.14]} max={[sink - 0.02, 0.898, 0.48]} mat={hm.steelDark} edges={false} />
					<CB min={[sink + 0.02, 0.895, 0.14]} max={[sink + 0.36, 0.898, 0.48]} mat={hm.steelDark} edges={false} />
					<Rod a={[sink, 0.89, 0.06]} b={[sink, 1.2, 0.06]} r={0.014} mat={hm.chrome} />
					<Rod a={[sink, 1.2, 0.06]} b={[sink, 1.13, 0.28]} r={0.011} mat={hm.chrome} />
					<Cyl p={[sink + 0.5, 0.89, 0.12]} r={0.035} h={0.16} mat={paint('#7FC3E8')} />
				</>
			) : null}
			{stove !== undefined ? (
				<>
					<CB min={[stove - 0.36, 0.89, 0.1]} max={[stove + 0.36, 0.9, 0.5]} mat={hm.black} lw={1} />
					{[-0.17, 0.17].map((dx) => (
						<At key={dx} p={[stove + dx, 0.9, 0.3]}>
							<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} material={hm.steelDark}>
								<torusGeometry args={[0.08, 0.012, 6, 20]} />
							</mesh>
							<mesh position={[0, 0.02, 0]} material={hm.steel}>
								<cylinderGeometry args={[0.035, 0.035, 0.02, 12]} />
							</mesh>
						</At>
					))}
					{[-0.17, 0.17].map((dx) => (
						<Cyl key={`k${dx}`} p={[stove + dx, 0.9, 0.46]} r={0.022} h={0.02} mat={hm.steel} ol={0.002} />
					))}
					{/* wajan + panci */}
					<Cyl p={[stove - 0.17, 0.92, 0.3]} r={0.16} r2={0.11} h={0.06} mat={hm.steelDark} />
					<Cyl p={[stove + 0.17, 0.92, 0.3]} r={0.11} h={0.14} mat={hm.red} />
					{/* cooker hood */}
					<CB min={[stove - 0.36, 1.55, 0]} max={[stove + 0.36, 1.68, 0.5]} mat={hm.steel} />
					<CB min={[stove - 0.13, 1.68, 0]} max={[stove + 0.13, 2.4, 0.26]} mat={hm.steel} />
				</>
			) : null}
			{uppers ? (
				<>
					<CB min={[uppers[0], 1.55, 0]} max={[uppers[1], 2.25, 0.34]} mat={hm.cabinetW} />
					{Array.from({length: Math.max(1, Math.round((uppers[1] - uppers[0]) / 0.45))}, (_, i) => {
						const uw = (uppers[1] - uppers[0]) / Math.max(1, Math.round((uppers[1] - uppers[0]) / 0.45));
						const u0 = uppers[0] + i * uw;
						return (
							<React.Fragment key={i}>
								<CB min={[u0 + 0.004, 1.56, 0.34]} max={[u0 + uw - 0.004, 2.24, 0.355]} mat={fm} lw={0.9} />
								<CB min={[u0 + uw / 2 - 0.08, 1.6, 0.355]} max={[u0 + uw / 2 + 0.08, 1.615, 0.37]} mat={hm.steelDark} edges={false} />
							</React.Fragment>
						);
					})}
				</>
			) : null}
		</>
	);
};

const Fridge: React.FC<{hm: HM}> = ({hm}) => (
	<>
		<CB min={[-0.34, 0.02, 0]} max={[0.34, 1.75, 0.66]} mat={hm.fridge} />
		<CB min={[-0.33, 1.15, 0.66]} max={[0.33, 1.74, 0.68]} mat={hm.fridge} lw={1} />
		<CB min={[-0.33, 0.04, 0.66]} max={[0.33, 1.13, 0.68]} mat={hm.fridge} lw={1} />
		<CB min={[-0.3, 1.2, 0.68]} max={[-0.27, 1.45, 0.71]} mat={hm.steelDark} edges={false} />
		<CB min={[-0.3, 0.75, 0.68]} max={[-0.27, 1.05, 0.71]} mat={hm.steelDark} edges={false} />
		<CB min={[0.12, 1.5, 0.68]} max={[0.26, 1.6, 0.685]} mat={hm.screen} edges={false} />
		{/* magnets / notes */}
		<CB min={[0.05, 1.3, 0.68]} max={[0.15, 1.42, 0.684]} mat={hm.yellow} edges={false} />
	</>
);

const Dispenser: React.FC<{hm: HM}> = ({hm}) => (
	<>
		<CB min={[-0.16, 0, 0]} max={[0.16, 0.95, 0.32]} mat={hm.white} />
		<CB min={[-0.12, 0.42, 0.32]} max={[0.12, 0.44, 0.34]} mat={hm.steelDark} edges={false} />
		<CB min={[-0.08, 0.5, 0.32]} max={[-0.03, 0.56, 0.36]} mat={hm.red} edges={false} />
		<CB min={[0.03, 0.5, 0.32]} max={[0.08, 0.56, 0.36]} mat={paint('#3E7CC0')} edges={false} />
		<At p={[0, 0.95, 0.16]}>
			<mesh position={[0, 0.05, 0]} material={hm.galon}>
				<cylinderGeometry args={[0.05, 0.05, 0.1, 14]} />
			</mesh>
			<mesh position={[0, 0.27, 0]} material={hm.galon} castShadow>
				<cylinderGeometry args={[0.14, 0.14, 0.34, 22]} />
			</mesh>
			<mesh position={[0, 0.46, 0]} material={hm.galon}>
				<sphereGeometry args={[0.14, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
			</mesh>
		</At>
	</>
);

const LpgMelon: React.FC<{hm: HM; p: V3}> = ({hm, p}) => (
	<At p={p}>
		<mesh position={[0, 0.16, 0]} material={hm.gas} castShadow>
			<cylinderGeometry args={[0.15, 0.13, 0.26, 20]} />
		</mesh>
		<mesh position={[0, 0.29, 0]} material={hm.gas} castShadow>
			<sphereGeometry args={[0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
		</mesh>
		<mesh position={[0, 0.46, 0]} material={hm.gas}>
			<torusGeometry args={[0.07, 0.015, 6, 16]} />
		</mesh>
		<mesh position={[0, 0.46, 0]} material={hm.steel}>
			<cylinderGeometry args={[0.03, 0.03, 0.08, 10]} />
		</mesh>
	</At>
);

const DiningSet: React.FC<{hm: HM}> = ({hm}) => (
	<>
		<CB min={[-0.75, 0.73, -0.45]} max={[0.75, 0.77, 0.45]} mat={hm.wood} uv={2} />
		<Legs hm={hm} x={0.68} z0={-0.38} z1={0.38} h={0.73} s={0.03} mat={hm.woodDark} />
		{[-0.38, 0.38].flatMap((x) => [
			<Furn key={`a${x}`} o={[x, 0, 0.62]} r={2}>
				<Chair hm={hm} seat={hm.wood} frame={hm.woodDark} />
			</Furn>,
			<Furn key={`b${x}`} o={[x, 0, -0.62]} r={0}>
				<Chair hm={hm} seat={hm.wood} frame={hm.woodDark} />
			</Furn>,
		])}
		<Cyl p={[0, 0.77, 0]} r={0.15} r2={0.1} h={0.07} mat={hm.white} />
		{[hm.red, hm.yellow, hm.leaf2].map((mm, i) => (
			<At key={i} p={[Math.cos(i * 2.1) * 0.06, 0.86, Math.sin(i * 2.1) * 0.06]}>
				<mesh material={mm}>
					<sphereGeometry args={[0.045, 10, 8]} />
				</mesh>
			</At>
		))}
		<CB min={[0.25, 0.77, -0.3]} max={[0.55, 0.775, -0.1]} mat={hm.cushionB} edges={false} />
		<Cyl p={[-0.45, 0.77, 0.2]} r={0.04} h={0.1} mat={hm.white} />
	</>
);

const Pendant: React.FC<{hm: HM; p: V3; drop: number}> = ({hm, p, drop}) => (
	<At p={p}>
		<mesh position={[0, -drop / 2, 0]} material={hm.black}>
			<cylinderGeometry args={[0.004, 0.004, drop, 4]} />
		</mesh>
		<mesh position={[0, -drop - 0.08, 0]} material={hm.cushionA} castShadow>
			<coneGeometry args={[0.2, 0.18, 20, 1, true]} />
		</mesh>
	</At>
);

// ---- laundry ----

const Washer: React.FC<{hm: HM}> = ({hm}) => (
	<>
		<CB min={[-0.3, 0, 0]} max={[0.3, 0.85, 0.6]} mat={hm.white} />
		<CB min={[-0.29, 0.72, 0.6]} max={[0.29, 0.84, 0.61]} mat={hm.fridge} lw={0.9} />
		<CB min={[0.05, 0.75, 0.61]} max={[0.2, 0.81, 0.615]} mat={hm.screen} edges={false} />
		<At p={[0, 0.4, 0.6]}>
			<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.02]} material={hm.steel}>
				<torusGeometry args={[0.19, 0.03, 8, 28]} />
			</mesh>
			<mesh position={[0, 0, 0.025]} material={hm.glass}>
				<circleGeometry args={[0.17, 28]} />
			</mesh>
		</At>
	</>
);

const DryingRack: React.FC<{hm: HM}> = ({hm}) => {
	const clothes = ['#E05A4F', '#F2C14E', '#3E7CC0', '#F7F5F0', '#5C946E', '#EE8FB0', '#2F6690', '#E98A3B'];
	return (
		<>
			{[-0.75, 0.75].map((x) => (
				<React.Fragment key={x}>
					<Rod a={[x, 0, -0.35]} b={[x, 1.5, 0]} r={0.012} mat={hm.chrome} />
					<Rod a={[x, 0, 0.35]} b={[x, 1.5, 0]} r={0.012} mat={hm.chrome} />
				</React.Fragment>
			))}
			{[-0.15, 0.15].map((z) => (
				<Rod key={z} a={[-0.78, 1.42, z]} b={[0.78, 1.42, z]} r={0.008} mat={hm.chrome} />
			))}
			{clothes.map((c, i) => {
				const x = -0.66 + i * 0.18;
				const z = i % 2 ? 0.15 : -0.15;
				const h = 0.45 + ((i * 7) % 5) * 0.07;
				return <CB key={c} min={[x - 0.075, 1.42 - h, z - 0.012]} max={[x + 0.075, 1.42, z + 0.012]} mat={paint(c)} lw={0.8} />;
			})}
		</>
	);
};

// ===========================================================================
// Stair + railings
// ===========================================================================

const Stair: React.FC<{hm: HM}> = ({hm}) => {
	const steps = Array.from({length: 18}, (_, i) => i + 1);
	return (
		<>
			{steps.map((i) => {
				const yTop = FL1 + i * RISE;
				const z1 = ST_Z0 - (i - 1) * TREAD;
				const z0 = z1 - TREAD;
				return (
					<React.Fragment key={i}>
						<CB min={[STX0, yTop - RISE - 0.16, z0]} max={[STX1, yTop - 0.025, z1]} mat={hm.white} sec={hm.secConc} lw={1.2} />
						<CB min={[STX0, yTop - 0.025, z0]} max={[STX1 + 0.02, yTop, z1 + 0.02]} mat={hm.wood} uv={2} lw={1.1} />
					</React.Fragment>
				);
			})}
			{/* railing on the open side: posts + sloped handrail */}
			{steps
				.filter((i) => i % 3 === 1)
				.map((i) => {
					const yTop = FL1 + i * RISE;
					const z = ST_Z0 - (i - 0.5) * TREAD;
					return <CB key={i} min={[STX1 - 0.04, yTop, z - 0.018]} max={[STX1 - 0.005, yTop + 0.92, z + 0.018]} mat={hm.black} edges={false} />;
				})}
			{steps
				.filter((i) => i % 1 === 0)
				.map((i) => {
					const yTop = FL1 + i * RISE;
					const z = ST_Z0 - (i - 0.5) * TREAD;
					return <CB key={`b${i}`} min={[STX1 - 0.03, yTop, z - 0.007]} max={[STX1 - 0.015, yTop + 0.9, z + 0.007]} mat={hm.black} edges={false} />;
				})}
			<Rod a={[STX1 - 0.022, FL1 + 0.5 * RISE + 0.92, ST_Z0 - 0.5 * TREAD + 0.2]} b={[STX1 - 0.022, FL1 + 18.5 * RISE + 0.92, ST_Z0 - 18.5 * TREAD - 0.15]} r={0.025} mat={hm.wood} ol={0.004} />
			{/* storage under the stair */}
			<Furn o={[STX0, FL1, -7.4]} r={1}>
				<Shelf hm={hm} w={1.3} h={1.7} d={0.4} seed={41} />
			</Furn>
			<CB min={[-3.4, FL1, -6.4]} max={[-2.95, FL1 + 0.35, -5.95]} mat={paint('#C9A87C')} lw={1} />
			<CB min={[-3.38, FL1 + 0.35, -6.35]} max={[-3.0, FL1 + 0.62, -6.0]} mat={paint('#B08D5E')} lw={1} />
		</>
	);
};

/** Straight railing along a line (posts, top rail, balusters). */
const Railing: React.FC<{hm: HM; a: V3; b: V3; h?: number}> = ({hm, a, b, h = 1.0}) => {
	const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
	const n = Math.max(2, Math.round(len / 0.11));
	const alongX = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]);
	const box = (t0: number, t1: number, y0: number, y1: number, th: number, mat: THREE.Material, edges = false) => {
		const p0 = [lerp(a[0], b[0], t0), lerp(a[2], b[2], t0)];
		const p1 = [lerp(a[0], b[0], t1), lerp(a[2], b[2], t1)];
		const mn: V3 = alongX ? [Math.min(p0[0], p1[0]), y0, p0[1] - th] : [p0[0] - th, y0, Math.min(p0[1], p1[1])];
		const mx: V3 = alongX ? [Math.max(p0[0], p1[0]), y1, p0[1] + th] : [p0[0] + th, y1, Math.max(p0[1], p1[1])];
		return <CB key={`${t0}${y0}${th}`} min={mn} max={mx} mat={mat} edges={edges} lw={1} />;
	};
	return (
		<>
			{box(0, 1, a[1] + h - 0.05, a[1] + h, 0.03, hm.wood, true)}
			{box(0, 1, a[1] + 0.08, a[1] + 0.1, 0.012, hm.black)}
			{Array.from({length: n + 1}, (_, i) => {
				const t = i / n;
				const w = 0.006 / Math.max(0.5, len);
				return box(Math.max(0, t - w), Math.min(1, t + w), a[1], a[1] + h - 0.05, 0.007, hm.black);
			})}
			{[0, 0.5, 1].map((t) => box(Math.max(0, t - 0.02 / len), Math.min(1, t + 0.02 / len), a[1], a[1] + h - 0.05, 0.02, hm.black, true))}
		</>
	);
};

// ===========================================================================
// Floors: furniture per room
// ===========================================================================

const Floor1Interior: React.FC<{hm: HM}> = ({hm}) => (
	<>
		{/* plafon lantai 1 (gypsum), open over the stair */}
		<CB min={[-2.4, PL1, ZB + T]} max={[X1 - T, PL1 + 0.012, -T]} mat={hm.white} edges={false} />
		<CB min={[X0 + T, PL1, -3.6]} max={[-2.4, PL1 + 0.012, -T]} mat={hm.white} edges={false} />
		<CB min={[X0 + T, PL1, ZB + T]} max={[-2.4, PL1 + 0.012, ST_TOP]} mat={hm.white} edges={false} />
		{[[-1.9, -1.9], [1.6, -1.9], [-0.4, -5.2], [2.6, -5.2], [0.4, -8.2], [2.6, -8.8]].map(([x, z]) => (
			<Downlight key={`${x}${z}`} hm={hm} p={[x, PL1, z]} />
		))}

		{/* ---- KT3 ---- */}
		<Furn o={[X0 + T, FL1, -1.9]} r={1}>
			<Bed hm={hm} w={1.6} l={2.0} sheet="#E8E1D3" blanket="#5C946E" />
			<Frame hm={hm} w={1.0} h={0.6} y={1.35} art="#E9B872" />
		</Furn>
		<Furn o={[X0 + T, FL1, -0.68]} r={1}>
			<Nightstand hm={hm} />
		</Furn>
		<Furn o={[-0.475, FL1, -1.35]} r={3}>
			<Wardrobe hm={hm} w={1.6} />
		</Furn>
		<Furn o={[-0.475, FL1 + 2.4, -1.35]} r={3}>
			<ACIndoor hm={hm} />
		</Furn>
		<Furn o={[-2.0, FL1, -T]} r={2}>
			<Curtains hm={hm} w={1.4} y0={FL1 + 0.75 - FL1} y1={2.5} mat={hm.curtainB} />
		</Furn>

		{/* ---- ruang tamu ---- */}
		<Furn o={[-0.325, FL1, -2.25]} r={1}>
			<Sofa hm={hm} w={2.1} fab={hm.sofaA} />
			<Frame hm={hm} w={0.7} h={0.5} y={1.45} art="#7FA7C9" />
		</Furn>
		<Furn o={[0.4, FL1, -1.75]} r={1}>
			<Frame hm={hm} w={0.0001} h={0.0001} y={0} art="#FFFFFF" />
		</Furn>
		<Furn o={[0.68, FL1, -2.25]} r={1}>
			<CoffeeTable hm={hm} w={1.0} d={0.55} />
			<Rug min={[-1.2, 0, -0.4]} max={[1.2, 0, 1.1]} mat={hm.rugA} border={hm.rugC} />
		</Furn>
		<Furn o={[2.45, FL1, -1.75]} r={3}>
			<Armchair hm={hm} fab={hm.sofaB} />
		</Furn>
		<Furn o={[2.45, FL1, -2.85]} r={3}>
			<Armchair hm={hm} fab={hm.sofaB} />
		</Furn>
		<Furn o={[X1 - T, FL1, -0.55]} r={3}>
			<CB min={[-0.4, 0, 0]} max={[0.4, 0.9, 0.34]} mat={hm.woodLight} />
			{[0.3, 0.6].map((y) => (
				<CB key={y} min={[-0.38, y, 0.34]} max={[0.38, y + 0.02, 0.345]} mat={hm.woodDark} edges={false} />
			))}
			<Plant hm={hm} p={[0.2, 0.9, 0.17]} s={0.45} seed={8} />
		</Furn>
		<Furn o={[0.6, FL1, -T]} r={2}>
			<Curtains hm={hm} w={1.2} y0={0.75} y1={2.5} />
		</Furn>
		<Furn o={[X1 - T, FL1, -1.7]} r={3}>
			<Curtains hm={hm} w={1.4} y0={0.75} y1={2.5} />
		</Furn>
		<Plant hm={hm} p={[-0.1, FL1, -0.45]} s={1} seed={4} />
		<Cyl p={[-0.1, FL1, -3.25]} r={0.12} h={0.03} mat={hm.black} />
		<Rod a={[-0.1, FL1 + 0.03, -3.25]} b={[-0.1, FL1 + 1.5, -3.25]} r={0.01} mat={hm.black} />
		<Cyl p={[-0.1, FL1 + 1.45, -3.25]} r={0.2} r2={0.13} h={0.24} mat={hm.lamp} />
		{/* wall clock */}
		<At p={[X1 - T - 0.02, FL1 + 2.2, -2.85]} rot={Math.PI / 2}>
			<mesh rotation={[Math.PI / 2, 0, 0]} material={hm.white}>
				<cylinderGeometry args={[0.17, 0.17, 0.04, 26]} />
			</mesh>
		</At>

		{/* ---- tangga ---- */}
		<Stair hm={hm} />

		{/* ---- ruang keluarga ---- */}
		<Furn o={[1.575, FL1, -5.75]} r={3}>
			<CB min={[-0.9, 0, 0]} max={[0.9, 0.45, 0.42]} mat={hm.woodLight} />
			{[-0.6, 0, 0.6].map((x) => (
				<CB key={x} min={[x - 0.29, 0.05, 0.42]} max={[x + 0.29, 0.4, 0.435]} mat={hm.cabinetW} lw={0.9} />
			))}
			{/* wood slat wall panel behind the TV */}
			{Array.from({length: 13}, (_, i) => (
				<CB key={`s${i}`} min={[-0.75 + i * 0.12, 0.45, 0]} max={[-0.75 + i * 0.12 + 0.07, 2.5, 0.03]} mat={hm.wood} lw={0.8} />
			))}
			<CB min={[-0.68, 1.0, 0.03]} max={[0.68, 1.78, 0.07]} mat={hm.tv} />
			<CB min={[-0.65, 1.03, 0.07]} max={[0.65, 1.75, 0.072]} mat={hm.screen} edges={false} />
			<CB min={[-0.45, 0.45, 0.12]} max={[0.45, 0.53, 0.24]} mat={hm.tv} lw={0.9} />
			<Plant hm={hm} p={[0.72, 0.45, 0.22]} s={0.4} seed={11} />
			<Books x0={-0.85} x1={-0.6} y={0.45} z0={0.08} z1={0.3} seed={5} />
		</Furn>
		<Furn o={[-1.92, FL1, -5.75]} r={1}>
			<Sofa hm={hm} w={2.2} fab={hm.sofaC} cush={[hm.cushionC, hm.cushionB, hm.cushionA]} />
		</Furn>
		<Furn o={[-0.45, FL1, -5.75]} r={1}>
			<CoffeeTable hm={hm} w={1.1} d={0.6} />
			<Rug min={[-1.3, 0, -0.5]} max={[1.3, 0, 1.3]} mat={hm.rugB} border={hm.rugC} />
		</Furn>
		<Furn o={[-1.9, FL1, -3.675]} r={2}>
			<Shelf hm={hm} w={0.8} h={1.8} seed={17} />
		</Furn>
		<Soft p={[-0.35, FL1 + 0.12, -4.5]} s={[0.5, 0.18, 0.5]} mat={hm.cushionA} />

		{/* ---- KM bawah ---- */}
		<Furn o={[2.8, FL1, -3.675]} r={2}>
			<Vanity hm={hm} />
		</Furn>
		<Furn o={[X1 - T, FL1, -5.05]} r={3}>
			<Toilet hm={hm} />
		</Furn>
		<Furn o={[2.59, FL1, -6.725]} r={0}>
			<Shower hm={hm} w={1.72} d={0.95} />
		</Furn>
		<Furn o={[1.725, FL1, -5.1]} r={1}>
			<TowelRail hm={hm} color="#7FC3E8" />
		</Furn>
		<CB min={[2.2, FL1, -4.9]} max={[2.75, FL1 + 0.012, -4.5]} mat={hm.cushionB} edges={false} />
		<Downlight hm={hm} p={[2.6, PL1, -4.6]} />
		<At p={[2.6, PL1, -5.6]}>
			<mesh position={[0, -0.01, 0]} material={hm.white}>
				<boxGeometry args={[0.22, 0.02, 0.22]} />
			</mesh>
		</At>

		{/* ---- dapur + ruang makan ---- */}
		<Furn o={[1.55, FL1, ZB + T]} r={0}>
			<KitchenRun hm={hm} len={1.9} sink={0.95} />
			<Cyl p={[0.25, 0.89, 0.3]} r={0.13} h={0.2} mat={hm.white} />
			<Cyl p={[0.25, 1.09, 0.3]} r={0.11} r2={0.05} h={0.05} mat={hm.white} />
		</Furn>
		<Furn o={[X1 - T, FL1, -9.45]} r={3}>
			<KitchenRun hm={hm} len={1.85} stove={0.95} uppers={[0, 1.85]} />
		</Furn>
		<Furn o={[1.1, FL1, ZB + T]} r={0}>
			<Fridge hm={hm} />
		</Furn>
		<Furn o={[-0.2, FL1, ZB + T]} r={0}>
			<Dispenser hm={hm} />
		</Furn>
		<Furn o={[0.15, FL1, -8.25]} r={0}>
			<DiningSet hm={hm} />
		</Furn>
		<Pendant hm={hm} p={[0.15, PL1, -8.25]} drop={1.0} />
		<LpgMelon hm={hm} p={[-3.05, FL1, -9.75]} />
		<Furn o={[-2.95, FL1, ZB + T]} r={0}>
			<Shelf hm={hm} w={0.9} h={1.5} d={0.3} seed={29} />
		</Furn>
		<Furn o={[1.0, FL1 + 1.9, ZB + T]} r={0}>
			<At p={[0, 0, 0.02]}>
				<mesh rotation={[Math.PI / 2, 0, 0]} material={hm.white}>
					<cylinderGeometry args={[0.14, 0.14, 0.03, 24]} />
				</mesh>
			</At>
		</Furn>
	</>
);

const Floor2Interior: React.FC<{hm: HM}> = ({hm}) => (
	<>
		<CB min={[X0 + T, PL2, ZB + T]} max={[X1 - T, PL2 + 0.012, -T]} mat={hm.white} edges={false} />
		{[[-2.0, -1.9], [1.5, -1.9], [2.0, -5.2], [-0.45, -5.2], [-1.0, -8.5], [2.6, -8.5], [-2.9, -6.0]].map(([x, z]) => (
			<Downlight key={`${x}${z}`} hm={hm} p={[x, PL2, z]} />
		))}

		{/* ---- lounge ---- */}
		<Furn o={[X0 + T, FL2, -1.8]} r={1}>
			<Sofa hm={hm} w={1.9} fab={hm.sofaB} seats={2} cush={[hm.cushionB, hm.cushionA, hm.cushionC]} />
		</Furn>
		<Furn o={[-0.675, FL2, -1.3]} r={3}>
			<Shelf hm={hm} w={1.4} h={1.9} d={0.35} seed={23} />
		</Furn>
		<At p={[-1.7, FL2, -1.6]}>
			<mesh position={[0, 0.22, 0]} scale={[1, 0.6, 1]} material={hm.cushionC} castShadow>
				<sphereGeometry args={[0.38, 20, 14]} />
			</mesh>
		</At>
		<Furn o={[-2.1, FL2, -1.8]} r={0}>
			<Rug min={[-1.0, 0, -0.9]} max={[1.0, 0, 0.9]} mat={hm.rugC} border={hm.rugA} />
		</Furn>
		<Plant hm={hm} p={[-3.2, FL2, -0.45]} s={0.9} seed={7} />
		<Furn o={[-2.1, FL2, -T]} r={2}>
			<Curtains hm={hm} w={1.8} y0={0.75} y1={2.5} mat={hm.curtainB} />
		</Furn>

		{/* ---- void railings (stair opening) ---- */}
		<Railing hm={hm} a={[STX1 + 0.02, FL2, -3.64]} b={[STX1 + 0.02, FL2, ST_TOP]} />
		<Railing hm={hm} a={[STX0, FL2, -3.64]} b={[STX1 + 0.02, FL2, -3.64]} />

		{/* ---- KT1 (master) ---- */}
		<Furn o={[1.5, FL2, -3.525]} r={0}>
			<Bed hm={hm} w={1.8} l={2.05} sheet="#F4F1EA" blanket="#4F6D8A" pillows={2} />
			<Frame hm={hm} w={1.2} h={0.5} y={1.35} art="#E0C9A6" />
		</Furn>
		<Furn o={[0.36, FL2, -3.525]} r={0}>
			<Nightstand hm={hm} />
		</Furn>
		<Furn o={[2.68, FL2, -3.525]} r={0}>
			<Nightstand hm={hm} />
		</Furn>
		<Furn o={[1.5, FL2 + 2.3, -3.525]} r={0}>
			<ACIndoor hm={hm} />
		</Furn>
		<Furn o={[-0.525, FL2, -1.1]} r={1}>
			<Wardrobe hm={hm} w={1.8} doors={3} body={hm.woodDark} front={hm.woodLight} />
		</Furn>
		<Furn o={[X1 - T, FL2, -1.9]} r={3}>
			<Desk hm={hm} w={1.2} d={0.55} chair={hm.upholster} />
		</Furn>
		<Furn o={[1.7, FL2, -T]} r={2}>
			<Curtains hm={hm} w={1.8} y0={0.0} y1={2.45} />
		</Furn>
		<Plant hm={hm} p={[3.1, FL2, -3.2]} s={0.8} seed={12} />

		{/* ---- KT2 ---- */}
		<Furn o={[2.7, FL2, -6.725]} r={0}>
			<Bed hm={hm} w={1.2} l={2.0} sheet="#F2E6D0" blanket="#D9A441" pillows={1} />
			<Frame hm={hm} w={0.5} h={0.7} y={1.25} art="#5C946E" />
		</Furn>
		<Furn o={[1.75, FL2, -6.725]} r={0}>
			<Nightstand hm={hm} />
		</Furn>
		<Furn o={[1.6, FL2, -3.675]} r={2}>
			<Desk hm={hm} w={1.2} d={0.55} chair={hm.cushionC} />
			<Shelf hm={hm} w={1.0} h={0.45} d={0.22} seed={31} />
		</Furn>
		<Furn o={[1.6, FL2 + 2.3, -3.675]} r={2}>
			<ACIndoor hm={hm} />
		</Furn>
		<Furn o={[0.475, FL2, -4.6]} r={1}>
			<Wardrobe hm={hm} w={1.2} />
		</Furn>
		<Furn o={[X1 - T, FL2, -5.1]} r={3}>
			<Curtains hm={hm} w={1.4} y0={0.75} y1={2.5} mat={hm.curtainB} />
		</Furn>

		{/* ---- KM atas ---- */}
		<Furn o={[-0.45, FL2, -3.675]} r={2}>
			<Vanity hm={hm} w={0.6} />
		</Furn>
		<Furn o={[0.325, FL2, -5.1]} r={3}>
			<Toilet hm={hm} />
		</Furn>
		<Furn o={[-0.45, FL2, -6.725]} r={0}>
			<Shower hm={hm} w={1.55} d={0.95} />
		</Furn>
		<Furn o={[-1.225, FL2, -5.1]} r={1}>
			<TowelRail hm={hm} color="#EE8FB0" />
		</Furn>
		<Furn o={[-1.225, FL2 + 1.65, -5.15]} r={1}>
			<WaterHeater hm={hm} />
		</Furn>
		<At p={[-0.45, PL2, -4.6]}>
			<mesh position={[0, -0.01, 0]} material={hm.white}>
				<boxGeometry args={[0.22, 0.02, 0.22]} />
			</mesh>
		</At>

		{/* ---- corridor + hall ---- */}
		<Furn o={[-1.375, FL2, -5.6]} r={3}>
			<Frame hm={hm} w={0.5} h={0.7} y={1.3} art="#C98F6E" />
		</Furn>
		<Furn o={[-0.45, FL2, -6.875]} r={2}>
			<CB min={[-0.7, 0.1, 0]} max={[0.7, 0.45, 0.42]} mat={hm.woodLight} />
			<Legs hm={hm} x={0.65} z0={0.04} z1={0.38} h={0.1} s={0.02} mat={hm.woodDark} />
			<Soft p={[-0.35, 0.52, 0.21]} s={[0.55, 0.12, 0.36]} mat={hm.cushionB} />
			<Soft p={[0.32, 0.52, 0.21]} s={[0.55, 0.12, 0.36]} mat={hm.cushionB} />
		</Furn>
		{/* prayer corner: sajadah + low shelf */}
		<Furn o={[-0.7, FL2, -9.6]} r={0}>
			<CB min={[-0.35, 0, -0.1]} max={[0.35, 0.01, 1.1]} mat={cloth('#2E6B4F')} edges={false} />
			<CB min={[-0.28, 0.01, 0.0]} max={[0.28, 0.013, 1.0]} mat={cloth('#C9A24B')} edges={false} />
			<CB min={[-0.24, 0.013, 0.04]} max={[0.24, 0.016, 0.96]} mat={cloth('#8E2C2C')} edges={false} />
		</Furn>
		<Furn o={[0.85, FL2, ZB + T]} r={0}>
			<Wardrobe hm={hm} w={1.0} h={1.2} d={0.45} doors={2} />
			<Plant hm={hm} p={[0.25, 1.24, 0.22]} s={0.4} seed={15} />
		</Furn>
		<Plant hm={hm} p={[-2.0, FL2, -9.7]} s={0.85} seed={19} />

		{/* ---- area cuci + jemuran ---- */}
		<Furn o={[3.0, FL2, ZB + T]} r={0}>
			<Washer hm={hm} />
		</Furn>
		<Furn o={[2.2, FL2, ZB + T]} r={0}>
			<CB min={[-0.3, 0, 0]} max={[0.3, 0.8, 0.5]} mat={hm.white} />
			<CB min={[-0.26, 0.7, 0.05]} max={[0.26, 0.8, 0.45]} mat={hm.steel} />
			<Rod a={[0, 0.8, 0.04]} b={[0, 1.0, 0.04]} r={0.012} mat={hm.chrome} />
			<Rod a={[0, 1.0, 0.04]} b={[0, 0.95, 0.2]} r={0.01} mat={hm.chrome} />
		</Furn>
		<Furn o={[2.55, FL2, -8.4]} r={1}>
			<DryingRack hm={hm} />
		</Furn>
		<Cyl p={[1.95, FL2, -7.4]} r={0.22} r2={0.2} h={0.4} mat={paint('#E98A3B')} />
		<Cyl p={[3.1, FL2, -7.3]} r={0.17} r2={0.14} h={0.26} mat={paint('#3E7CC0')} />
	</>
);

// ===========================================================================
// Exterior: teras, balkon, facade details, roof, kanopi
// ===========================================================================

const Teras: React.FC<{hm: HM}> = ({hm}) => (
	<>
		<CB min={[0.4, 0, 0]} max={[X1, 0.37, 1.8]} mat={hm.plinth} sec={hm.secConc} />
		<CB min={[0.4, 0.37, 0]} max={[X1, 0.39, 1.8]} mat={hm.keramik} sec={hm.secTile} />
		<CB min={[1.5, 0, 1.8]} max={[3.3, 0.26, 2.1]} mat={hm.keramik} sec={hm.secConc} />
		<CB min={[1.5, 0, 2.1]} max={[3.3, 0.13, 2.4]} mat={hm.keramik} sec={hm.secConc} />
		{[0.58, 3.42].map((x) => (
			<React.Fragment key={x}>
				<CB min={[x - 0.125, 0.39, 1.55]} max={[x + 0.125, S2B - 0.12, 1.78]} mat={hm.ext} sec={hm.secConc} />
				<CB min={[x - 0.145, 0.39, 1.53]} max={[x + 0.145, 1.45, 1.8]} mat={hm.stone} sec={hm.secConc} />
				<CB min={[x - 0.16, 1.45, 1.515]} max={[x + 0.16, 1.5, 1.815]} mat={hm.white} />
				<CB min={[x - 0.06, 2.1, 1.8]} max={[x + 0.06, 2.3, 1.86]} mat={hm.black} />
				<CB min={[x - 0.04, 2.13, 1.86]} max={[x + 0.04, 2.27, 1.87]} mat={hm.lamp} edges={false} />
			</React.Fragment>
		))}
		{/* house number + kWh meter + bel */}
		<CB min={[3.18, 1.95, 1.8]} max={[3.66, 2.05, 1.82]} mat={hm.black} />
		<CB min={[3.25, 1.97, 1.82]} max={[3.59, 2.03, 1.825]} mat={hm.white} edges={false} />
		<CB min={[3.2, 1.4, 0]} max={[3.5, 1.85, 0.14]} mat={hm.white} />
		<CB min={[3.25, 1.6, 0.14]} max={[3.45, 1.78, 0.145]} mat={hm.screen} edges={false} />
		{/* kursi teras + meja */}
		{[0.85, 1.55].map((x, i) => (
			<Furn key={x} o={[x, 0.39, 0.25]} r={0}>
				<CB min={[-0.25, 0.4, 0]} max={[0.25, 0.46, 0.5]} mat={paint('#B88A5A')} lw={1} />
				<CB min={[-0.25, 0.46, 0]} max={[0.25, 0.85, 0.06]} mat={paint('#B88A5A')} lw={1} />
				<Legs hm={hm} x={0.22} z0={0.04} z1={0.46} h={0.4} s={0.02} mat={hm.woodDark} />
				<Soft p={[0, 0.5, 0.25]} s={[0.42, 0.07, 0.42]} mat={i ? hm.cushionA : hm.cushionC} />
			</Furn>
		))}
		<Cyl p={[1.2, 0.39, 0.5]} r={0.24} h={0.5} mat={paint('#8A6A45')} />
		<Cyl p={[1.2, 0.89, 0.5]} r={0.05} h={0.1} mat={hm.white} />
		<CB min={[2.05, 0.39, 0.0]} max={[2.75, 0.4, 0.45]} mat={paint('#6E5A44')} edges={false} />
		<Plant hm={hm} p={[3.3, 0.39, 0.4]} s={1.1} seed={21} />
		<Plant hm={hm} p={[1.65, 0, 2.6]} s={0.7} seed={22} />
	</>
);

/** Box mesh in the current local frame (for parts inside one <At>). */
const LB: React.FC<{min: V3; max: V3; mat: THREE.Material}> = ({min, max, mat}) => (
	<mesh position={[(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]} material={mat} castShadow receiveShadow>
		<boxGeometry args={[max[0] - min[0], max[1] - min[1], max[2] - min[2]]} />
	</mesh>
);
const LRod: React.FC<{a: V3; b: V3; r: number; mat: THREE.Material}> = ({a, b, r, mat}) => {
	const [pos, quat, len] = useMemo(() => {
		const va = new THREE.Vector3(...a);
		const vb = new THREE.Vector3(...b);
		const d = vb.clone().sub(va);
		return [va.add(vb).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), d.length()] as const;
	}, [a.join(), b.join()]); // eslint-disable-line react-hooks/exhaustive-deps
	return (
		<mesh position={pos} quaternion={quat} material={mat} castShadow>
			<cylinderGeometry args={[r, r, len, 10]} />
		</mesh>
	);
};

/** Split-AC outdoor unit on wall brackets, 8 cm off the wall (local +z = out of the wall, y = 0 is the unit's base). */
const ACUnit: React.FC<{hm: HM}> = ({hm}) => {
	const fanGeo = useMemo(() => new THREE.CircleGeometry(0.19, 40), []);
	return (
		<At p={[0, 0, 0.08]}>
			<RoundedBox args={[0.78, 0.55, 0.28]} radius={0.02} smoothness={3} position={[0, 0.275, 0.14]} material={hm.plastic} castShadow receiveShadow />
			<mesh geometry={fanGeo} position={[-0.09, 0.275, 0.2805]} material={hm.rubber} />
			{[0.04, 0.07, 0.1, 0.13, 0.16, 0.185].map((r) => (
				<mesh key={r} position={[-0.09, 0.275, 0.286]} material={hm.plasticGrey}>
					<torusGeometry args={[r, 0.0018, 5, 48]} />
				</mesh>
			))}
			{[0, 1, 2].map((i) => (
				<mesh key={i} position={[-0.09, 0.275, 0.272]} rotation={[0, 0.35, (i / 3) * Math.PI * 2]} material={hm.plasticGrey}>
					<boxGeometry args={[0.15, 0.06, 0.004]} />
				</mesh>
			))}
			<mesh position={[-0.09, 0.275, 0.283]} rotation={[Math.PI / 2, 0, 0]} material={hm.plasticGrey}>
				<cylinderGeometry args={[0.03, 0.03, 0.01, 20]} />
			</mesh>
			{Array.from({length: 7}, (_, i) => (
				<LB key={i} min={[0.17, 0.08 + i * 0.055, 0.279]} max={[0.35, 0.09 + i * 0.055, 0.283]} mat={hm.plasticGrey} />
			))}
			{/* brand plate + service valve cover */}
			<LB min={[-0.3, 0.47, 0.279]} max={[-0.18, 0.5, 0.282]} mat={hm.plasticGrey} />
			<LB min={[0.39, 0.03, 0.04]} max={[0.395, 0.2, 0.22]} mat={hm.plasticGrey} />
			{/* brackets */}
			{[-0.3, 0.3].map((x) => (
				<group key={x}>
					<LB min={[x - 0.015, -0.04, -0.1]} max={[x + 0.015, 0.0, 0.34]} mat={hm.ironBlack} />
					<LRod a={[x, -0.02, 0.3]} b={[x, -0.32, -0.08]} r={0.01} mat={hm.ironBlack} />
					<LB min={[x - 0.03, -0.36, -0.085]} max={[x + 0.03, 0.02, -0.075]} mat={hm.ironBlack} />
				</group>
			))}
			{/* rubber feet */}
			{[-0.3, 0.3].flatMap((x) => [0.04, 0.24].map((z) => <LB key={`${x}${z}`} min={[x - 0.03, -0.0, z - 0.03]} max={[x + 0.03, 0.012, z + 0.03]} mat={hm.rubber} />))}
			{/* insulated copper pipes + drain hose into the wall */}
			{[0.05, 0.11].map((y) => (
				<group key={y}>
					<LRod a={[0.39, y, 0.12]} b={[0.46, y, 0.12]} r={0.014} mat={hm.plastic} />
					<LRod a={[0.46, y, 0.12]} b={[0.46, y + 0.75, 0.12]} r={0.014} mat={hm.plastic} />
					<LRod a={[0.46, y + 0.75, 0.12]} b={[0.46, y + 0.75, -0.08]} r={0.014} mat={hm.plastic} />
				</group>
			))}
			<LRod a={[0.42, 0.79, 0.12]} b={[0.42, 0.79, -0.08]} r={0.012} mat={hm.pvcGrey} />
			<LRod a={[-0.2, 0.01, 0.2]} b={[-0.2, -0.45, 0.24]} r={0.008} mat={hm.pvcGrey} />
		</At>
	);
};

const FacadeL1: React.FC<{hm: HM}> = ({hm}) => (
	<>
		{/* luifel (small concrete canopies) over the front windows */}
		{[[-2.85, -1.15], [-0.15, 1.35]].map(([a, b]) => (
			<CB key={a} min={[a, FL1 + 2.45, 0]} max={[b, FL1 + 2.55, 0.5]} mat={hm.ext} sec={hm.secConc} />
		))}
		<CB min={[X1, FL1 + 2.45, -2.55]} max={[X1 + 0.45, FL1 + 2.55, -0.85]} mat={hm.ext} sec={hm.secConc} />
		{/* downpipes (talang tegak) */}
		<DownPipes hm={hm} y0={0.2} y1={S2T} clamps={[0.9, 2.0, 3.1]} foot />
		{/* AC outdoor unit (KT3) on the left wall */}
		<Furn o={[X0, 0.62, -1.6]} r={3}>
			<ACUnit hm={hm} />
		</Furn>
		{/* outdoor tap */}
		<Rod a={[X1 + 0.02, 0.6, -0.9]} b={[X1 + 0.1, 0.6, -0.9]} r={0.012} mat={hm.chrome} />
		{/* back step */}
		<CB min={[-1.75, 0, ZB - 0.45]} max={[-0.55, 0.2, ZB]} mat={hm.concrete} sec={hm.secConc} />
	</>
);

const FacadeL2: React.FC<{hm: HM}> = ({hm}) => (
	<>
		{/* balcony railing */}
		<Railing hm={hm} a={[0.45, FL2, 1.75]} b={[3.55, FL2, 1.75]} />
		<Railing hm={hm} a={[0.45, FL2, 0.02]} b={[0.45, FL2, 1.75]} />
		<Railing hm={hm} a={[3.55, FL2, 0.02]} b={[3.55, FL2, 1.75]} />
		<Plant hm={hm} p={[3.2, FL2 - 0.015, 1.3]} s={0.8} seed={25} />
		<Furn o={[1.0, FL2 - 0.015, 0.9]} r={1}>
			<Chair hm={hm} seat={paint('#B88A5A')} frame={hm.black} />
		</Furn>
		{/* dark facade frame around the lounge window + wood slats beside it */}
		<CB min={[-3.25, FL2 + 0.7, 0]} max={[-0.95, FL2 + 0.8, 0.25]} mat={hm.facade} sec={hm.secConc} />
		<CB min={[-3.25, FL2 + 2.4, 0]} max={[-0.95, FL2 + 2.5, 0.25]} mat={hm.facade} sec={hm.secConc} />
		<CB min={[-3.25, FL2 + 0.7, 0]} max={[-3.15, FL2 + 2.5, 0.25]} mat={hm.facade} sec={hm.secConc} />
		<CB min={[-1.05, FL2 + 0.7, 0]} max={[-0.95, FL2 + 2.5, 0.25]} mat={hm.facade} sec={hm.secConc} />
		{Array.from({length: 7}, (_, i) => (
			<CB key={i} min={[-0.75 + i * 0.13, FL2 + 0.1, 0]} max={[-0.68 + i * 0.13, WT2 - 0.3, 0.06]} mat={hm.woodV} lw={0.9} />
		))}
		{/* AC outdoor units (KT1, KT2) on the right wall */}
		{[-0.78, -6.4].map((z) => (
			<Furn key={z} o={[X1, FL2 + 0.35, z]} r={1}>
				<ACUnit hm={hm} />
			</Furn>
		))}
		<DownPipes hm={hm} y0={S2T} y1={PIPE_TOP + 0.02} clamps={[FL2 + 0.9, FL2 + 2.1]} />
	</>
);

// ===========================================================================
// Roof: baja ringan trusses, reng, and real clay genteng — one merged mesh per course, every tile its
// own fired colour, laid a few mm off by hand. The section cut takes tiles away whole.
// ===========================================================================

const TRUSS_Z = Array.from({length: 9}, (_, i) => -0.15 - i * 1.2375);
const BATTENS = (() => {
	const out: number[] = [];
	for (let x = 0.12; x < EAVE - 0.05; x += 0.3) out.push(x);
	return out;
})();

const R_BASE = 0.035; // tiles rest on the 3.5 cm reng
const ROOF_F = OVF + 0.04;
const ROOF_B = OVB - 0.04;
const RT_COUNT = Math.round((ROOF_F - ROOF_B) / 0.21);
const RT_W = (ROOF_F - ROOF_B) / RT_COUNT;
const RT_ROW = 0.3;
const RT_LAP = 0.075;
const RT_A = 0.036; // wave height
const RT_T = 0.013;
const RT_LIFT = 0.022;
const RT_ROWS: [number, number][] = (() => {
	const out: [number, number][] = [];
	let ub = EAVE + 0.04;
	while (ub > 0.001) {
		const ua = Math.max(0, ub - RT_ROW);
		out.push([ua, ub]);
		ub = ua;
	}
	return out;
})();
const smooth = (x: number) => x * x * (3 - 2 * x);

const tileGeo = (len: number) => {
	const W = RT_W + 0.026;
	const n = 10;
	const bot: THREE.Vector2[] = [];
	const top: THREE.Vector2[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const w = -W / 2 + W * t;
		const h = RT_A * Math.pow(Math.sin(Math.PI * t), 2) + 0.007 * t;
		bot.push(new THREE.Vector2(w, h));
		top.push(new THREE.Vector2(w, h + RT_T));
	}
	const shape = new THREE.Shape([...bot, ...top.reverse()]);
	const g = new THREE.ExtrudeGeometry(shape, {depth: len, bevelEnabled: false, curveSegments: 1, steps: 1});
	g.deleteAttribute('uv');
	return worldUV(g, 1);
};

const CLAY = ['#A8482B', '#B3532F', '#9B4027', '#B75D39', '#A14A30', '#AE5233', '#95432B', '#BC6441'];
type CourseG = {geo: THREE.BufferGeometry; vpt: number};
const COURSES = new Map<string, CourseG>();
const courseGeo = (s: number, kk: number): CourseG => {
	const key = `${s}:${kk}`;
	const hit = COURSES.get(key);
	if (hit) return hit;
	const [ua, ub] = RT_ROWS[kk];
	const uTop = Math.max(0, ua - RT_LAP);
	const top = new THREE.Vector3(s * uTop, yc(uTop) + R_BASE, 0);
	const low = new THREE.Vector3(s * ub, yc(ub) + R_BASE + RT_LIFT, 0);
	const D = low.clone().sub(top);
	const len = D.length();
	D.normalize();
	const N = s > 0 ? new THREE.Vector3(-D.y, D.x, 0) : new THREE.Vector3(D.y, -D.x, 0);
	const A = new THREE.Vector3(0, 0, -s);
	const proto = tileGeo(len);
	const rnd = mulberry32(2000 + kk * 17 + (s > 0 ? 7 : 0));
	const parts: THREE.BufferGeometry[] = [];
	const dirt = new THREE.Color('#4A3326');
	const moss = new THREE.Color('#6E6C48');
	const v = new THREE.Color();
	for (let j = 0; j < RT_COUNT; j++) {
		const zc = ROOF_F - RT_W / 2 - j * RT_W;
		const jig = new THREE.Matrix4()
			.makeRotationX((rnd() - 0.5) * 0.02)
			.multiply(new THREE.Matrix4().makeRotationY((rnd() - 0.5) * 0.018))
			.multiply(new THREE.Matrix4().makeRotationZ((rnd() - 0.5) * 0.02))
			.setPosition((rnd() - 0.5) * 0.006, rnd() * 0.003, (rnd() - 0.5) * 0.006);
		const m = new THREE.Matrix4().makeBasis(A, N, D).setPosition(top.x, top.y, zc).multiply(jig);
		const g = proto.clone();
		const c = new THREE.Color(pick(rnd, CLAY));
		if (rnd() > 0.86) c.lerp(new THREE.Color('#5E3A28'), 0.35);
		c.multiplyScalar(0.92 + rnd() * 0.14);
		const lichen = rnd() < 0.08 + kk * 0.01 ? 0.25 + rnd() * 0.3 : 0;
		const lp = g.getAttribute('position');
		const col = new Float32Array(lp.count * 3);
		const TW = RT_W + 0.026;
		for (let i = 0; i < lp.count; i++) {
			const t = lp.getZ(i) / len;
			const wv = Math.pow(Math.sin(Math.PI * clamp01(lp.getX(i) / TW + 0.5)), 2);
			v.copy(c).lerp(dirt, 0.18 * smooth(clamp01((t - 0.45) / 0.55)));
			if (lichen) v.lerp(moss, lichen * smooth(clamp01((t - 0.3) / 0.7)) * (0.6 + 0.4 * Math.sin(lp.getX(i) * 60 + j)));
			const sh = (0.72 + 0.28 * wv) * (0.86 + 0.14 * smooth(clamp01(t / 0.35)));
			col.set([v.r * sh, v.g * sh, v.b * sh], i * 3);
		}
		g.setAttribute('color', new THREE.BufferAttribute(col, 3));
		g.applyMatrix4(m);
		parts.push(g);
	}
	const out = {geo: mergeGeometries(parts, false) ?? proto, vpt: proto.getAttribute('position').count};
	COURSES.set(key, out);
	return out;
};

/** One course; tiles in front of the cut are left out (draw range), the rest share the cached mesh. */
const Course: React.FC<{s: number; kk: number; mat: THREE.Material}> = ({s, kk, mat}) => {
	const k = useContext(KeepCtx);
	const base = useMemo(() => courseGeo(s, kk), [s, kk]);
	const j0 = k.z >= ROOF_F ? 0 : Math.max(0, Math.ceil((ROOF_F - k.z) / RT_W - 1e-6));
	const geo = useMemo(() => {
		const g = new THREE.BufferGeometry();
		for (const [n, a] of Object.entries(base.geo.attributes)) g.setAttribute(n, a);
		g.setDrawRange(j0 * base.vpt, (RT_COUNT - j0) * base.vpt);
		g.boundingSphere = base.geo.boundingSphere ?? (base.geo.computeBoundingSphere(), base.geo.boundingSphere);
		return g;
	}, [base, j0]);
	if (j0 >= RT_COUNT) return null;
	return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
};

/** Half-round ridge tiles on a mortar bed. */
const RIDGE_Y = yc(0) + R_BASE + 0.005;
const RIDGE_SEGS = (() => {
	const L = ROOF_F - ROOF_B;
	const n = Math.ceil(L / 0.36);
	const sp = L / n;
	return Array.from({length: n}, (_, i) => {
		const len = i < n - 1 ? sp + 0.04 : sp;
		return {z: ROOF_F - i * sp - len / 2, len};
	});
})();
const RidgeCap: React.FC<{hm: HM}> = ({hm}) => {
	const k = useContext(KeepCtx);
	const ytop = (x: number) => yc(x) + R_BASE + RT_A * 0.6;
	return (
		<group>
			<PZ
				pts={[
					[-0.18, ytop(0.18)],
					[0.18, ytop(0.18)],
					[0.12, RIDGE_Y + 0.02],
					[-0.12, RIDGE_Y + 0.02],
				]}
				za={ROOF_B}
				zb={ROOF_F - 0.01}
				mat={hm.mortar}
			/>
			{RIDGE_SEGS.filter(({z, len}) => z + len / 2 <= k.z + 1e-4).map(({z, len}) => (
				<mesh key={z} position={[0, RIDGE_Y, z]} rotation={[Math.PI / 2, 0, 0]} material={hm.ridge} castShadow receiveShadow>
					<cylinderGeometry args={[0.118, 0.136, len, 22, 1, true, Math.PI / 2, Math.PI]} />
				</mesh>
			))}
		</group>
	);
};

const Roof: React.FC<{hm: HM}> = ({hm}) => {
	const k = useContext(KeepCtx);
	const bc = WT2 + 0.04;
	return (
		<group>
			{/* gable walls (sopi-sopi) front + back */}
			{[[-T, 0], [ZB, ZB + T]].map(([za, zb]) => (
				<PZ key={za} pts={[[X0, WT2], [X1, WT2], [X1, yc(X1)], [0, yc(0)], [X0, yc(X0)]]} za={za} zb={zb} mat={hm.ext} cap={k.z < zb - 1e-3 ? hm.secBrick : hm.ext} />
			))}
			{/* GRC wood slats on the front gable */}
			{Array.from({length: 49}, (_, i) => {
				const x = X0 + 0.15 + i * 0.14;
				return <CB key={i} min={[x - 0.045, WT2 + 0.06, 0]} max={[x + 0.045, yc(x) - 0.06, 0.035]} mat={hm.woodV} />;
			})}
			<CB min={[-0.35, WT2 + 0.7, 0.035]} max={[0.35, WT2 + 1.1, 0.07]} mat={hm.facade} />
			{/* baja ringan trusses */}
			{TRUSS_Z.filter((z) => z - 0.02 < k.z).map((z) => {
				const za = z - 0.02;
				const zb = z + 0.02;
				const tp = (x: number) => yc(x) - 0.04;
				const members: [[number, number], [number, number]][] = [
					[[X0, bc], [X1, bc]],
					[[-EAVE, tp(-EAVE)], [0, tp(0)]],
					[[0, tp(0)], [EAVE, tp(EAVE)]],
					[[0, bc], [0, tp(0)]],
					...[-1, 1].flatMap((s): [[number, number], [number, number]][] => [
						[[s * 1.2, bc], [s * 1.2, tp(s * 1.2)]],
						[[s * 2.4, bc], [s * 2.4, tp(s * 2.4)]],
						[[0, bc], [s * 1.2, tp(s * 1.2)]],
						[[s * 1.2, bc], [s * 2.4, tp(s * 2.4)]],
						[[s * 2.4, bc], [s * 3.4, tp(s * 3.4)]],
					]),
				];
				return members.map(([a, b], i) => <PZ key={`${z}${i}`} pts={stick(a, b, i < 3 ? 0.075 : 0.05)} za={za} zb={zb} mat={hm.zinc} />);
			})}
			{/* reng (battens) */}
			{[-1, 1].flatMap((s) => BATTENS.map((x) => <PZ key={`${s}${x}`} pts={onSlope(s, x - 0.02, x + 0.02, 0, R_BASE)} za={OVB} zb={OVF} mat={hm.zinc} />))}
			{/* genteng courses + ridge */}
			{[-1, 1].flatMap((s) => RT_ROWS.map((_, kk) => <Course key={`${s}${kk}`} s={s} kk={kk} mat={hm.genteng} />))}
			<RidgeCap hm={hm} />
			{/* fascia (listplang) along the eaves, verge boards on the gable ends */}
			{[-1, 1].map((s) => (
				<CB key={`f${s}`} min={[s > 0 ? EAVE : -EAVE - 0.025, FASCIA_BOT, ROOF_B - 0.04]} max={[s > 0 ? EAVE + 0.025 : -EAVE, FASCIA_TOP, ROOF_F + 0.04]} mat={hm.fascia} />
			))}
			{[ROOF_F + 0.015, ROOF_B - 0.04].flatMap((z) => [-1, 1].map((s) => <PZ key={`v${z}${s}`} pts={onSlope(s, 0, EAVE + 0.025, -0.13, 0.27)} za={z} zb={z + 0.025} mat={hm.fascia} />))}
			{/* lambersering soffit under every overhang, following the rafters */}
			{[-1, 1].map((s) => (
				<React.Fragment key={`s${s}`}>
					<PZ pts={onSlope(s, X1, EAVE, -0.1, 0.012)} za={ZB} zb={0.035} mat={hm.soffit} />
					<PZ pts={onSlope(s, 0, EAVE, -0.1, 0.012)} za={0.035} zb={ROOF_F + 0.015} mat={hm.soffit} />
					<PZ pts={onSlope(s, 0, EAVE, -0.1, 0.012)} za={ROOF_B - 0.015} zb={ZB} mat={hm.soffit} />
				</React.Fragment>
			))}
			<Gutter hm={hm} s={1} />
			<Gutter hm={hm} s={-1} />
			{/* weathering on the gables under the overhang */}
			<Strips list={ROOF_AO} mat={hm.ao} />
		</group>
	);
};
const FASCIA_TOP = yc(EAVE) + 0.03;
const FASCIA_BOT = yc(EAVE) - 0.13;
const GUTTER_Y = yc(EAVE) - 0.03; // rim just under the tile tails
const GUTTER_X = EAVE + 0.095;
const PIPE_Z = [-0.15, ZB + 0.15];
const PIPE_TOP = GUTTER_Y - 0.42;

/** Half-round PVC talang open to the sky, rolled bead, end caps, outlets + offset bends to the downpipes. */
const Gutter: React.FC<{hm: HM; s: number}> = ({hm, s}) => {
	const k = useContext(KeepCtx);
	const z0 = ROOF_B - 0.03;
	const z1 = Math.min(ROOF_F + 0.03, k.z);
	const x = s * GUTTER_X;
	const geo = useMemo(() => {
		if (z1 <= z0 + 0.01) return null;
		const g = new THREE.CylinderGeometry(0.065, 0.065, z1 - z0, 18, 1, true, Math.PI / 2, Math.PI);
		g.rotateX(-Math.PI / 2);
		return g;
	}, [z1, z0]);
	const capGeo = useMemo(() => new THREE.CircleGeometry(0.065, 16, Math.PI, Math.PI), []);
	if (!geo) return null;
	return (
		<group>
			<mesh geometry={geo} position={[x, GUTTER_Y, (z0 + z1) / 2]} material={hm.pvcDouble} castShadow receiveShadow />
			<Rod a={[x + s * 0.065, GUTTER_Y, z0]} b={[x + s * 0.065, GUTTER_Y, z1]} r={0.009} mat={hm.pvcWhite} />
			<mesh geometry={capGeo} position={[x, GUTTER_Y, z0]} material={hm.pvcDouble} />
			{z1 >= ROOF_F + 0.029 ? <mesh geometry={capGeo} position={[x, GUTTER_Y, z1]} material={hm.pvcDouble} /> : null}
			{PIPE_Z.map((z) => (
				<React.Fragment key={z}>
					<Rod a={[x, GUTTER_Y - 0.05, z]} b={[x, GUTTER_Y - 0.14, z]} r={0.036} mat={hm.pvcWhite} />
					<Rod a={[x, GUTTER_Y - 0.14, z]} b={[s * (X1 + 0.08), PIPE_TOP, z]} r={0.036} mat={hm.pvcWhite} />
				</React.Fragment>
			))}
		</group>
	);
};

/** Downpipe on one storey: clamped to the side wall; the lowest one kicks out over a splash block. */
const DownPipes: React.FC<{hm: HM; y0: number; y1: number; clamps: number[]; foot?: boolean}> = ({hm, y0, y1, clamps, foot}) => (
	<>
		{[-1, 1].flatMap((s) =>
			PIPE_Z.map((z) => {
				const x = s * (X1 + 0.08);
				return (
					<React.Fragment key={`${s}${z}`}>
						<Rod a={[x, y0, z]} b={[x, y1, z]} r={0.038} mat={hm.pvcWhite} />
						{clamps.map((y) => (
							<CB key={y} min={[s > 0 ? X1 : X0 - 0.13, y, z - 0.022]} max={[s > 0 ? X1 + 0.13 : X0, y + 0.03, z + 0.022]} mat={hm.pvcGrey} />
						))}
						{foot ? (
							<>
								<Rod a={[x, y0 + 0.01, z]} b={[x + s * 0.13, y0 - 0.12, z]} r={0.038} mat={hm.pvcWhite} />
								<CB min={[s > 0 ? X1 + 0.12 : X0 - 0.5, 0, z - 0.15]} max={[s > 0 ? X1 + 0.5 : X0 - 0.12, 0.05, z + 0.15]} mat={hm.concrete} sec={hm.secConc} />
							</>
						) : null}
					</React.Fragment>
				);
			}),
		)}
	</>
);

const ROOF_AO: AOStrip[] = [
	[[X0, WT2 - 0.02, 0.003], [X1, WT2 - 0.02, 0.003], [0, -0.45, 0], 0.4],
	[[X0, WT2 - 0.02, ZB - 0.003], [X1, WT2 - 0.02, ZB - 0.003], [0, -0.45, 0], 0.4],
];

// ===========================================================================
// Toren: ribbed polyethylene tank on a 3 m galvanised angle-steel tower
// ===========================================================================

const TANK_PROF = (y0: number): PP[] => {
	const R = 0.5;
	const out: PP[] = [[0, y0, 0]];
	for (let i = 0; i <= 26; i++) {
		const y = y0 + (i / 26) * 1.05;
		out.push([R + 0.012 * Math.pow(Math.sin((i / 26) * Math.PI * 6), 2), y, 0]);
	}
	for (let i = 1; i <= 8; i++) {
		const a = (i / 8) * (Math.PI / 2);
		out.push([Math.max(0.12, R * Math.cos(a)), y0 + 1.05 + 0.16 * Math.sin(a), 0]);
	}
	out.push([0.12, y0 + 1.23, 1], [0, y0 + 1.23, 1]);
	return out;
};

const Toren: React.FC<{hm: HM}> = ({hm}) => {
	const H = 3.0;
	const L = 0.45;
	const legs: [number, number][] = [
		[-L, -L],
		[L, -L],
		[L, L],
		[-L, L],
	];
	const lv = [0.1, 1.05, 2.0, H - 0.05];
	return (
		<>
			{legs.map(([x, z]) => (
				<React.Fragment key={`${x}${z}`}>
					<CB min={[x - 0.15, 0, z - 0.15]} max={[x + 0.15, 0.2, z + 0.15]} mat={hm.concrete} sec={hm.secConc} />
					<CB min={[x - 0.025, 0.2, z - 0.025]} max={[x + 0.025, H, z + 0.025]} mat={hm.galv} sec={hm.steelDark} />
				</React.Fragment>
			))}
			{legs.flatMap(([xa, za], i) => {
				const [xb, zb] = legs[(i + 1) % 4];
				return lv.flatMap((y, j) => {
					const out = [<Rod key={`h${i}${j}`} a={[xa, y, za]} b={[xb, y, zb]} r={0.015} mat={hm.galv} />];
					if (j < lv.length - 1) out.push(<Rod key={`d${i}${j}`} a={[xa, y, za]} b={[xb, lv[j + 1], zb]} r={0.011} mat={hm.galv} />);
					return out;
				});
			})}
			<CB min={[-L - 0.03, H, -L - 0.03]} max={[L + 0.03, H + 0.03, L + 0.03]} mat={hm.galv} sec={hm.steelDark} />
			<Rev p={[0, 0, 0]} prof={TANK_PROF(H + 0.03)} mats={[hm.tank, hm.tankLid]} sec={hm.tank} seg={48} />
			<Rev p={[0, 0, 0]} prof={ring(0, 0.2, H + 1.26, H + 1.33)} mats={[hm.tankLid]} sec={hm.tankLid} seg={32} />
			<Band p={[0, 0, 0]} y0={H + 0.032} y1={H + 0.3} r0={0.505} a={0.35} mat={hm.ao} seed={41} streak={0.2} />
			{/* outlet pipe down to the house */}
			<Rod a={[0.3, H + 0.1, 0.38]} b={[0.3, 0.3, 0.38]} r={0.022} mat={hm.pvc} />
			<Rod a={[0.3, 0.3, 0.38]} b={[0.3, 0.3, 1.25]} r={0.022} mat={hm.pvc} />
			<Decal x0={-1.1} x1={1.1} z0={-1.1} z1={1.1} y={0.004} mat={hm.contact} />
		</>
	);
};

// ===========================================================================
// Baked shading + weathering
// ===========================================================================

const E = 0.003;
const SOFFIT_Y = WT2 - 0.005;
const HOUSE_GROUND: AOStrip[] = [
	[[X1 + E, 0.003, ZB], [X1 + E, 0.003, 0], [0.7, 0, 0], 0.5],
	[[X0 - E, 0.003, ZB], [X0 - E, 0.003, 0], [-0.7, 0, 0], 0.5],
	[[X0, 0.003, ZB - E], [X1, 0.003, ZB - E], [0, 0, -0.7], 0.5],
	[[X0, 0.033, E], [0.3, 0.033, E], [0, 0, 0.6], 0.45],
	[[0.4, 0.003, 1.8 + E], [1.5, 0.003, 1.8 + E], [0, 0, 0.5], 0.45],
	[[3.3, 0.003, 1.8 + E], [X1, 0.003, 1.8 + E], [0, 0, 0.5], 0.45],
	[[1.5, 0.003, 2.4 + E], [3.3, 0.003, 2.4 + E], [0, 0, 0.4], 0.4],
	[[X1 + E, 0.003, 0], [X1 + E, 0.003, 1.8], [0.5, 0, 0], 0.45],
];
const HOUSE_SPLASH: AOStrip[] = [
	[[X1 + E, FL1 + 0.002, ZB], [X1 + E, FL1 + 0.002, 0], [0, 0.55, 0], 0.32],
	[[X0 - E, FL1 + 0.002, ZB], [X0 - E, FL1 + 0.002, 0], [0, 0.55, 0], 0.32],
	[[X0, FL1 + 0.002, ZB - E], [-1.6, FL1 + 0.002, ZB - E], [0, 0.55, 0], 0.32],
	[[-0.7, FL1 + 0.002, ZB - E], [X1, FL1 + 0.002, ZB - E], [0, 0.55, 0], 0.32],
	[[X0, FL1 + 0.002, E], [0.4, FL1 + 0.002, E], [0, 0.55, 0], 0.32],
];
const HOUSE_RUNOFF: AOStrip[] = [
	[[X1 + E, SOFFIT_Y, ZB], [X1 + E, SOFFIT_Y, 0], [0, -2.0, 0], 0.24],
	[[X0 - E, SOFFIT_Y, ZB], [X0 - E, SOFFIT_Y, 0], [0, -2.0, 0], 0.24],
	[[0.4, S2B - 0.12, 1.8 + E], [X1, S2B - 0.12, 1.8 + E], [0, -0.25, 0], 0.18],
	[[-2.85, FL1 + 2.45, E], [-1.15, FL1 + 2.45, E], [0, -0.06, 0], 0.15],
	[[-0.15, FL1 + 2.45, E], [1.35, FL1 + 2.45, E], [0, -0.06, 0], 0.15],
];
const HOUSE_SOFFIT_AO: AOStrip[] = [
	[[X1 + E, SOFFIT_Y, ZB], [X1 + E, SOFFIT_Y, 0], [0, -0.6, 0], 0.4],
	[[X0 - E, SOFFIT_Y, ZB], [X0 - E, SOFFIT_Y, 0], [0, -0.6, 0], 0.4],
];
const HOUSE_EAVE_AO: AOStrip[] = [
	// under the luifels, the balcony slab and the teras ceiling
	[[-2.85, FL1 + 2.448, E], [-1.15, FL1 + 2.448, E], [0, -0.3, 0], 0.3],
	[[-0.15, FL1 + 2.448, E], [0.4, FL1 + 2.448, E], [0, -0.3, 0], 0.3],
	[[0.4, S2B - 0.122, E], [X1, S2B - 0.122, E], [0, -0.5, 0], 0.35],
	// teras floor along the front wall
	[[0.4, 0.392, E], [1.75, 0.392, E], [0, 0, 0.4], 0.4],
	[[3.05, 0.392, E], [X1, 0.392, E], [0, 0, 0.4], 0.4],
];

/** Floor AO along both faces of every interior wall face of one storey (never the outside). */
const floorAO = (walls: GB[], y: number): AOStrip[] =>
	walls.flatMap((w): AOStrip[] => {
		const alongX = w.max[0] - w.min[0] > w.max[2] - w.min[2];
		const out: AOStrip[] = [];
		if (alongX) {
			for (const [z, dz] of [
				[w.min[2], -1],
				[w.max[2], 1],
			] as [number, number][]) {
				if (Math.abs(z) < 1e-3 || Math.abs(z - ZB) < 1e-3) continue;
				out.push([[Math.max(w.min[0], X0 + T), y, z + dz * 0.002], [Math.min(w.max[0], X1 - T), y, z + dz * 0.002], [0, 0, dz * 0.38], 0.38]);
			}
		} else {
			for (const [x, dx] of [
				[w.min[0], -1],
				[w.max[0], 1],
			] as [number, number][]) {
				if (Math.abs(x - X0) < 1e-3 || Math.abs(x - X1) < 1e-3) continue;
				out.push([[x + dx * 0.002, y, Math.max(w.min[2], ZB + T)], [x + dx * 0.002, y, Math.min(w.max[2], -T)], [dx * 0.38, 0, 0], 0.38]);
			}
		}
		return out;
	});
const L1_FLOOR_AO = floorAO(L1_WALLS, FL1 + 0.003);
const L2_FLOOR_AO = floorAO(L2_WALLS, FL2 + 0.003);

const Weather1: React.FC<{hm: HM}> = ({hm}) => (
	<>
		<Strips list={HOUSE_GROUND} mat={hm.ao} />
		<Strips list={HOUSE_EAVE_AO} mat={hm.ao} />
		<Strips list={HOUSE_SPLASH} mat={hm.ao} rgb={GRIME} streak={0.6} />
		<Strips list={L1_FLOOR_AO} mat={hm.ao} />
	</>
);
const Weather2: React.FC<{hm: HM}> = ({hm}) => (
	<>
		<Strips list={HOUSE_RUNOFF} mat={hm.ao} rgb={GRIME} streak={0.85} />
		<Strips list={HOUSE_SOFFIT_AO} mat={hm.ao} />
		<Strips list={L2_FLOOR_AO} mat={hm.ao} />
	</>
);

const Kanopi: React.FC<{hm: HM; roof: 'polycarbonate' | 'alderon'}> = ({hm, roof}) => {
	const zf = 5.25;
	const yH = 3.36; // top of the wall ledger
	const yF = 3.0; // top of the front beam
	const L = zf + 0.15;
	const slope = Math.atan2(yH - yF, zf);
	const yAt = (z: number) => lerp(yH, yF, z / zf);
	const frame = hm.alu;
	const sheet = useMemo(() => {
		if (roof === 'polycarbonate') return null;
		const s = new THREE.Shape();
		const W = 4.0;
		const n = 16;
		s.moveTo(-W / 2, 0);
		for (let i = 0; i <= n * 4; i++) {
			const x = -W / 2 + (W * i) / (n * 4);
			const ph = i % 4;
			s.lineTo(x, ph === 1 || ph === 2 ? 0.03 : 0);
		}
		s.lineTo(W / 2, -0.005);
		s.lineTo(-W / 2, -0.005);
		s.closePath();
		const g = new THREE.ExtrudeGeometry(s, {depth: L, bevelEnabled: false, curveSegments: 1});
		return g;
	}, [roof, L]);
	const beam = (a: V3, b: V3, w: number, h: number, key: string) => {
		const A = new THREE.Vector3(...a);
		const B = new THREE.Vector3(...b);
		const d = B.clone().sub(A);
		const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize());
		return (
			<mesh key={key} position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q} material={frame} castShadow>
				<boxGeometry args={[w, h, d.length()]} />
			</mesh>
		);
	};
	const xs = [-3.5, -2.6, -1.7, -0.8, 0.2];
	return (
		<group>
			{/* carport floor: grass + two concrete wheel strips + edge */}
			<CB min={[X0, 0, 0]} max={[0.3, 0.03, 5.6]} mat={hm.grass} edges={false} />
			{[[-3.0, -2.3], [-1.45, -0.75]].map(([a, b]) => (
				<CB key={a} min={[a, 0, 0]} max={[b, 0.05, 5.6]} mat={hm.concrete} lw={1.2} />
			))}
			<CB min={[X0, 0, 5.6]} max={[0.3, 0.06, 5.75]} mat={hm.concrete} lw={1.2} />
			{/* posts + base plates */}
			{[-3.45, 0.15].map((x) => (
				<React.Fragment key={x}>
					<CB min={[x - 0.05, 0, zf - 0.05]} max={[x + 0.05, yF - 0.15, zf + 0.05]} mat={frame} lw={1.2} />
					<CB min={[x - 0.12, 0, zf - 0.12]} max={[x + 0.12, 0.012, zf + 0.12]} mat={hm.steelDark} lw={1} />
				</React.Fragment>
			))}
			{/* front beam, wall ledger, side + intermediate rafters, purlins */}
			<CB min={[-3.55, yF - 0.15, zf - 0.05]} max={[0.25, yF, zf + 0.05]} mat={frame} lw={1.2} />
			<CB min={[-3.55, yH - 0.14, 0]} max={[0.25, yH, 0.08]} mat={frame} lw={1.2} />
			{xs.map((x) => beam([x, yH - 0.05, 0.04], [x, yF + 0.0, zf + 0.1], 0.05, 0.1, `r${x}`))}
			{[1.2, 2.5, 3.8].map((z) => (
				<CB key={z} min={[-3.55, yAt(z) + 0.0, z - 0.025]} max={[0.25, yAt(z) + 0.04, z + 0.025]} mat={frame} lw={1} />
			))}
			{/* roof sheet */}
			{roof === 'polycarbonate' ? (
				<mesh position={[-1.65, (yH + yF) / 2 + 0.05, (zf + 0.1) / 2]} rotation={[slope, 0, 0]} material={hm.poly}>
					<boxGeometry args={[4.0, 0.012, L]} />
				</mesh>
			) : (
				<mesh geometry={sheet!} position={[-1.65, yH + 0.06, -0.02]} rotation={[slope, 0, 0]} material={hm.alderon} castShadow>
				</mesh>
			)}
			{/* talang + downpipe at the front */}
			<CB min={[-3.6, yF - 0.08, zf + 0.06]} max={[0.3, yF + 0.04, zf + 0.18]} mat={hm.white} lw={1} />
			<Cyl p={[0.28, 0, zf + 0.12]} r={0.035} h={yF - 0.08} mat={hm.white} />
			{/* lamps under the kanopi */}
			{[1.6, 3.8].map((z) => (
				<mesh key={z} position={[-1.65, yAt(z) - 0.03, z]} material={hm.lamp}>
					<cylinderGeometry args={[0.07, 0.07, 0.03, 16]} />
				</mesh>
			))}
		</group>
	);
};

// ===========================================================================
// House
// ===========================================================================

export const Rumah2Lantai: React.FC<{
	/** stage materials (unused since v2: the house brings its own PBR kit) */
	m?: WM;
	t?: number;
	cutaway?: number;
	mode?: 'section' | 'plan';
	cutDepth?: number;
	kanopi?: boolean;
	kanopiRoof?: 'polycarbonate' | 'alderon';
	toren?: boolean;
	wallColor?: string;
	accentColor?: string;
}> = ({cutaway = 1, mode = 'section', cutDepth = 0.45, kanopi = true, kanopiRoof = 'polycarbonate', toren = true, wallColor = '#EEE7D9', accentColor = '#3F4A52'}) => {
	const envs = useEnvs();
	PAINT_ENVS = envs;
	const hm = useMemo(() => makeHM(envs, wallColor, accentColor), [envs, wallColor, accentColor]);
	const c = clamp01(cutaway);
	const q = (v: number) => Math.round(v * 100) / 100;
	let keepZ = BIG;
	let keepY1 = BIG;
	let keepY2 = BIG;
	let roofLift = 0;
	let roofShow = true;
	let lift2 = 0;
	if (mode === 'section') {
		if (c > 0) keepZ = q(lerp(2.6, -clamp01(cutDepth) * -ZB, ease(c)));
	} else {
		roofLift = ease(clamp01(c / 0.3)) * 7;
		roofShow = c < 0.3;
		if (c > 0.3) keepY2 = q(lerp(WT2 + 2.6, FL2 + 1.15, ease(clamp01((c - 0.3) / 0.3))));
		if (c > 0.6) {
			const s3 = ease(clamp01((c - 0.6) / 0.4));
			lift2 = s3 * 4.4;
			keepY1 = q(lerp(S2B + 0.02, FL1 + 1.15, s3));
		}
	}
	const k1 = useMemo(() => ({y: keepY1, z: keepZ}), [keepY1, keepZ]);
	const k2 = useMemo(() => ({y: keepY2, z: keepZ}), [keepY2, keepZ]);
	const kr = useMemo(() => ({y: BIG, z: keepZ}), [keepZ]);
	return (
		<group>
			{/* ---- lantai 1 ---- */}
			<KeepCtx.Provider value={k1}>
				<Shell def={L1_DEF} hm={hm} />
				{OPS.filter((o) => o.lvl === 1).map((o, i) => (
					<OpFrame key={i} hm={hm} op={o} />
				))}
				<Floor1Interior hm={hm} />
				<Teras hm={hm} />
				<FacadeL1 hm={hm} />
				<Weather1 hm={hm} />
			</KeepCtx.Provider>
			{/* ---- lantai 2 (lifts in plan mode) ---- */}
			<group position={[0, lift2, 0]}>
				<KeepCtx.Provider value={k2}>
					<Shell def={L2_DEF} hm={hm} />
					{OPS.filter((o) => o.lvl === 2).map((o, i) => (
						<OpFrame key={i} hm={hm} op={o} />
					))}
					<Floor2Interior hm={hm} />
					<FacadeL2 hm={hm} />
					<Weather2 hm={hm} />
				</KeepCtx.Provider>
				{/* ---- roof ---- */}
				{roofShow ? (
					<group position={[0, roofLift, 0]}>
						<KeepCtx.Provider value={kr}>
							<Roof hm={hm} />
						</KeepCtx.Provider>
					</group>
				) : null}
			</group>
			{/* ---- site: kanopi + carport, toren in the back yard ---- */}
			{kanopi ? <Kanopi hm={hm} roof={kanopiRoof} /> : null}
			{toren ? (
				<group position={[2.3, 0, ZB - 1.3]}>
					<Toren hm={hm} />
				</group>
			) : null}
		</group>
	);
};

// ===========================================================================
// Surface of revolution, cut exactly by the keep box.
// The profile is a closed polygon in (r, y), counter-clockwise; the third number of each point is the
// material index of the edge from that point to the next. Rings beyond the cut are trimmed, the plane
// z = keep.z gets a section face, and y = keep.y caps are added with the section material.
// ===========================================================================

type PP = [number, number] | [number, number, number];
type Pt = {r: number; y: number; m: number};

const clipHalf = (pts: Pt[], f: (p: Pt) => number, cutM: number): Pt[] => {
	const out: Pt[] = [];
	const n = pts.length;
	for (let i = 0; i < n; i++) {
		const a = pts[i];
		const b = pts[(i + 1) % n];
		const fa = f(a);
		const fb = f(b);
		if (fa >= 0) out.push({...a});
		if (fa >= 0 !== fb >= 0) {
			const t = fa / (fa - fb);
			out.push({r: a.r + (b.r - a.r) * t, y: a.y + (b.y - a.y) * t, m: fa >= 0 ? cutM : a.m});
		}
	}
	return out;
};

const revGeo = (P: Pt[], kz: number, seg: number, secM: number, uvA = 0) => {
	const buckets = new Map<number, {p: number[]; n: number[]; u: number[]}>();
	const bucket = (mi: number) => {
		let b = buckets.get(mi);
		if (!b) {
			b = {p: [], n: [], u: []};
			buckets.set(mi, b);
		}
		return b;
	};
	const tri = (mi: number, v: V3[], nv: V3[], uv: [number, number][]) => {
		const e1 = new THREE.Vector3(v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]);
		const e2 = new THREE.Vector3(v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]);
		const c = e1.cross(e2);
		if (c.lengthSq() < 1e-14) return;
		const avg = nv[0][0] + nv[1][0] + nv[2][0];
		const dot = c.x * avg + c.y * (nv[0][1] + nv[1][1] + nv[2][1]) + c.z * (nv[0][2] + nv[1][2] + nv[2][2]);
		const order = dot >= 0 ? [0, 1, 2] : [0, 2, 1];
		const b = bucket(mi);
		for (const i of order) {
			b.p.push(...v[i]);
			b.n.push(...nv[i]);
			b.u.push(...uv[i]);
		}
	};
	const n = P.length;
	const en = P.map((a, i) => {
		const b = P[(i + 1) % n];
		const dr = b.r - a.r;
		const dy = b.y - a.y;
		const l = Math.hypot(dr, dy) || 1;
		return [dy / l, -dr / l] as [number, number];
	});
	const cosS = Math.cos((40 * Math.PI) / 180);
	const blend = (a: [number, number], b: [number, number]): [number, number] => {
		if (a[0] * b[0] + a[1] * b[1] < cosS) return b;
		const x = a[0] + b[0];
		const y = a[1] + b[1];
		const l = Math.hypot(x, y) || 1;
		return [x / l, y / l];
	};
	const ring = (r: number): [number, number] | null => {
		if (kz >= r - 1e-9) return [0, Math.PI * 2];
		if (kz <= -r) return null;
		const t0 = Math.acos(kz / r);
		return [t0, Math.PI * 2 - t0];
	};
	for (let i = 0; i < n; i++) {
		const a = P[i];
		const b = P[(i + 1) % n];
		if (a.r < 1e-6 && b.r < 1e-6) continue;
		if (Math.hypot(b.r - a.r, b.y - a.y) < 1e-6) continue;
		const e = en[i];
		const na = blend(en[(i - 1 + n) % n], e);
		const nbRaw = blend(en[(i + 1) % n], e);
		const ta = ring(a.r);
		const tb = ring(b.r);
		if (!ta && !tb) continue;
		const A = ta ?? tb!;
		const Bt = tb ?? ta!;
		for (let j = 0; j < seg; j++) {
			const u0 = j / seg;
			const u1 = (j + 1) / seg;
			const angA0 = A[0] + u0 * (A[1] - A[0]);
			const angA1 = A[0] + u1 * (A[1] - A[0]);
			const angB0 = Bt[0] + u0 * (Bt[1] - Bt[0]);
			const angB1 = Bt[0] + u1 * (Bt[1] - Bt[0]);
			const pt = (r: number, y: number, ok: boolean, t: number): V3 => (ok ? [r * Math.sin(t), y, r * Math.cos(t)] : [0, y, kz]);
			const nn = (nv: [number, number], t: number): V3 => [nv[0] * Math.sin(t), nv[1], nv[0] * Math.cos(t)];
			const a0 = pt(a.r, a.y, !!ta, angA0);
			const a1 = pt(a.r, a.y, !!ta, angA1);
			const b0 = pt(b.r, b.y, !!tb, angB0);
			const b1 = pt(b.r, b.y, !!tb, angB1);
			const na0 = nn(na, angA0);
			const na1 = nn(na, angA1);
			const nb0 = nn(nbRaw, angB0);
			const nb1 = nn(nbRaw, angB1);
			// near-horizontal rings get planar (x, z) UVs, so tiles / slabs are not smeared into circles
			const flat = uvA === 0 && Math.abs(b.y - a.y) < 0.35 * Math.abs(b.r - a.r);
			const uv = (r: number, t: number, y: number): [number, number] =>
				flat ? [r * Math.sin(t), r * Math.cos(t)] : [uvA > 0 ? (t * uvA) / (Math.PI * 2) : t * Math.max(r, 0.05), y];
			tri(a.m, [a0, a1, b1], [na0, na1, nb1], [uv(a.r, angA0, a.y), uv(a.r, angA1, a.y), uv(b.r, angB1, b.y)]);
			tri(a.m, [a0, b1, b0], [na0, nb1, nb0], [uv(a.r, angA0, a.y), uv(b.r, angB1, b.y), uv(b.r, angB0, b.y)]);
		}
	}
	// section face on z = kz
	const rmax = Math.max(...P.map((p) => p.r));
	if (kz < rmax) {
		const az = Math.abs(kz);
		const dense: Pt[] = [];
		for (let i = 0; i < n; i++) {
			const a = P[i];
			const b = P[(i + 1) % n];
			const k = 6;
			for (let s = 0; s < k; s++) dense.push({r: a.r + ((b.r - a.r) * s) / k, y: a.y + ((b.y - a.y) * s) / k, m: 0});
		}
		const cl = clipHalf(dense, (p) => p.r - az, 0);
		const pts: THREE.Vector2[] = [];
		for (const p of cl) {
			const v = new THREE.Vector2(Math.sqrt(Math.max(0, p.r * p.r - kz * kz)), p.y);
			if (!pts.length || pts[pts.length - 1].distanceTo(v) > 1e-5) pts.push(v);
		}
		if (pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-5) pts.pop();
		if (pts.length >= 3) {
			const tris = THREE.ShapeUtils.triangulateShape(pts, []);
			const nz: V3 = [0, 0, 1];
			for (const t of tris) {
				for (const side of [1, -1]) {
					const v = t.map((i) => [side * pts[i].x, pts[i].y, kz] as V3);
					tri(secM, v, [nz, nz, nz], t.map((i) => [side * pts[i].x, pts[i].y] as [number, number]));
				}
			}
		}
	}
	const g = new THREE.BufferGeometry();
	const pos: number[] = [];
	const nor: number[] = [];
	const uvs: number[] = [];
	[...buckets.keys()]
		.sort((x, y) => x - y)
		.forEach((mi) => {
			const b = buckets.get(mi)!;
			g.addGroup(pos.length / 3, b.p.length / 3, mi);
			pos.push(...b.p);
			nor.push(...b.n);
			uvs.push(...b.u);
		});
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
	return g;
};

/** uvA > 0: u counts uvA units per full turn (panels that converge at the tip), else u = arc length. */
const Rev: React.FC<{p: V3; prof: PP[]; mats: THREE.Material[]; sec?: THREE.Material; seg?: number; edges?: boolean; lw?: number; uvA?: number}> = ({
	p,
	prof,
	mats,
	sec,
	seg = 28,
	uvA = 0,
}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const w = apply(xf, p);
	const kz = k.z >= BIG / 2 ? BIG : q3(k.z - w[2]);
	const ky = k.y >= BIG / 2 ? BIG : q3(k.y - w[1]);
	const secM = mats.length;
	const sig = JSON.stringify(prof);
	const geo = useMemo(() => {
		let pts: Pt[] = prof.map((v) => ({r: v[0], y: v[1], m: v[2] ?? 0}));
		let area = 0;
		for (let i = 0; i < pts.length; i++) {
			const a = pts[i];
			const b = pts[(i + 1) % pts.length];
			area += a.r * b.y - b.r * a.y;
		}
		if (area < 0) {
			const old = pts;
			const nn = old.length;
			pts = old.map((_, i) => ({...old[nn - 1 - i], m: old[(2 * nn - 2 - i) % nn].m}));
		}
		if (ky < BIG / 2) pts = clipHalf(pts, (v) => ky - v.y, secM);
		if (pts.length < 3) return null;
		const rmax = Math.max(...pts.map((v) => v.r));
		if (kz <= -rmax) return null;
		return revGeo(pts, kz >= rmax ? BIG : kz, Math.max(seg, Math.round(rmax * 40)), secM, uvA);
	}, [sig, kz, ky, seg, secM, uvA]); // eslint-disable-line react-hooks/exhaustive-deps
	const all = useMemo(() => [...mats, sec ?? mats[0]], [mats, sec]);
	if (!geo) return null;
	return <mesh geometry={geo} material={all} position={w} castShadow receiveShadow />;
};

/** Profile helpers. */
const ring = (r0: number, r1: number, y0: number, y1: number, m = 0): PP[] => [
	[r0, y0, m],
	[r1, y0, m],
	[r1, y1, m],
	[r0, y1, m],
];
const ballPts = (r: number, cy: number, n = 8, m = 0): PP[] => {
	const out: PP[] = [];
	for (let i = 0; i <= n; i++) {
		const a = -Math.PI / 2 + (Math.PI * i) / n;
		out.push([Math.max(0.004, r * Math.cos(a)), cy + r * Math.sin(a), m]);
	}
	return out;
};
/** Onion dome outer points from (r0, y0) to the tip at height h (solid, closed on the axis). */
const onion = (r0: number, y0: number, h: number, m = 0, n = 22): PP[] => {
	const out: PP[] = [[0, y0, m]];
	for (let i = 0; i <= n; i++) {
		const s = i / n;
		const g = Math.pow(1 - s, 0.7) * (1 + 1.6 * s);
		out.push([Math.max(0, r0 * g), y0 + s * h, m]);
	}
	return out;
};


// ===========================================================================
// Realism kit: procedural PBR texture families, a sky environment for reflections, and a filmic
// response inside our own shaders (the stage keeps its flat lights; we shape them here).
// ===========================================================================

type Ctx = CanvasRenderingContext2D;
type Fam = {map: THREE.CanvasTexture; bump: THREE.CanvasTexture; rough: THREE.CanvasTexture};
const FAMS = new Map<string, Fam>();

const toTex = (c: HTMLCanvasElement, color: boolean, metres: number) => {
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.anisotropy = 8;
	t.repeat.set(1 / metres, 1 / metres);
	t.needsUpdate = true;
	return t;
};

const family = (key: string, seed: number, S: number, metres: number, draw: (a: Ctx, b: Ctx, r: Ctx, rnd: () => number, S: number) => void): Fam => {
	const hit = FAMS.get(key);
	if (hit) return hit;
	const cv = [0, 1, 2].map(() => {
		const c = document.createElement('canvas');
		c.width = c.height = S;
		return c;
	});
	const [a, b, r] = cv.map((c) => c.getContext('2d')!);
	b.fillStyle = '#808080';
	b.fillRect(0, 0, S, S);
	r.fillStyle = '#FFFFFF';
	r.fillRect(0, 0, S, S);
	draw(a, b, r, mulberry32(seed), S);
	const out = {map: toTex(cv[0], true, metres), bump: toTex(cv[1], false, metres), rough: toTex(cv[2], false, metres)};
	FAMS.set(key, out);
	return out;
};

/** Same images at another real-world size (optionally turned 90°). */
const rescale = (f: Fam, metresU: number, turn = false, metresV = metresU): Fam => {
	const c = (t: THREE.CanvasTexture) => {
		const n = t.clone();
		n.repeat.set(1 / metresU, 1 / metresV);
		if (turn) {
			n.center.set(0.5, 0.5);
			n.rotation = Math.PI / 2;
		}
		n.needsUpdate = true;
		return n;
	};
	return {map: c(f.map), bump: c(f.bump), rough: c(f.rough)};
};

const gray = (v: number) => {
	const k = Math.round(Math.min(255, Math.max(0, v)));
	return `rgb(${k},${k},${k})`;
};

const specks = (c: Ctx, rnd: () => number, S: number, n: number, sMin: number, sMax: number, col: () => string, alpha: number) => {
	c.globalAlpha = alpha;
	for (let i = 0; i < n; i++) {
		const s = sMin + rnd() * (sMax - sMin);
		c.fillStyle = col();
		c.fillRect(rnd() * S, rnd() * S, s, s);
	}
	c.globalAlpha = 1;
};

/** Soft blobs drawn with wrapped copies so the tile stays seamless. */
const blobs = (c: Ctx, rnd: () => number, S: number, n: number, rMin: number, rMax: number, col: () => string, alpha: number, blur: number) => {
	c.save();
	c.filter = `blur(${blur}px)`;
	c.globalAlpha = alpha;
	for (let i = 0; i < n; i++) {
		const r = rMin + rnd() * (rMax - rMin);
		const x = rnd() * S;
		const y = rnd() * S;
		const e = 0.55 + rnd() * 0.45;
		const rot = rnd() * Math.PI;
		c.fillStyle = col();
		for (const dx of [-S, 0, S])
			for (const dy of [-S, 0, S]) {
				if (x + dx + r * 2 < 0 || y + dy + r * 2 < 0 || x + dx - r * 2 > S || y + dy - r * 2 > S) continue;
				c.beginPath();
				c.ellipse(x + dx, y + dy, r, r * e, rot, 0, Math.PI * 2);
				c.fill();
			}
	}
	c.restore();
};

/** Vertical run-off streaks (wrapped horizontally), on top of what is drawn. */
const streaks = (c: Ctx, rnd: () => number, S: number, n: number, col: string, aMin: number, aMax: number, blur: number) => {
	c.save();
	c.filter = `blur(${blur}px)`;
	for (let i = 0; i < n; i++) {
		const x = rnd() * S;
		const y = rnd() * S;
		const len = S * (0.15 + Math.pow(rnd(), 1.4) * 0.6);
		const w = 2 + rnd() * 10;
		const a = aMin + rnd() * (aMax - aMin);
		for (const dx of [-S, 0, S])
			for (const dy of [-S, 0, S]) {
				const g = c.createLinearGradient(0, y + dy, 0, y + dy + len);
				g.addColorStop(0, `rgba(${col},${a})`);
				g.addColorStop(1, `rgba(${col},0)`);
				c.fillStyle = g;
				c.fillRect(x + dx, y + dy, w, len);
			}
	}
	c.restore();
};

const pick = <X,>(rnd: () => number, xs: X[]) => xs[Math.floor(rnd() * xs.length)];

const TX = {
	/** Sand-finish plaster under paint, with faint run-off, 1 m (neutral: the material colour tints it). */
	plaster: () =>
		family('r-plaster', 11, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#F3F3F3';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 80, 25, 95, () => pick(rnd, ['#E7E7E7', '#FFFFFF', '#ECECEC', '#E2E2E2']), 0.45, 22);
			specks(a, rnd, S, 7000, 1, 2, () => gray(205 + rnd() * 50), 0.3);
			blobs(b, rnd, S, 40, 30, 80, () => gray(110 + rnd() * 40), 0.45, 14);
			specks(b, rnd, S, 32000, 1, 2.2, () => gray(50 + rnd() * 160), 0.55);
			r.fillStyle = gray(240);
			r.fillRect(0, 0, S, S);
		}),
	/** Weathered outdoor plaster: same base plus algae / dust run-off, 2 m. */
	plasterOut: () =>
		family('r-plasterOut', 12, 512, 2, (a, b, r, rnd, S) => {
			a.fillStyle = '#F3F3F3';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 70, 20, 80, () => pick(rnd, ['#E5E5E5', '#FFFFFF', '#EAEAEA', '#DEDEDE']), 0.45, 18);
			specks(a, rnd, S, 9000, 1, 2, () => gray(200 + rnd() * 55), 0.3);
			streaks(a, rnd, S, 40, '96,92,80', 0.03, 0.09, 4);
			blobs(a, rnd, S, 12, 30, 80, () => pick(rnd, ['#D6D6CE', '#DEDCD3']), 0.2, 30);
			blobs(b, rnd, S, 40, 20, 60, () => gray(110 + rnd() * 40), 0.45, 10);
			specks(b, rnd, S, 40000, 1, 2, () => gray(50 + rnd() * 160), 0.5);
			r.fillStyle = gray(240);
			r.fillRect(0, 0, S, S);
		}),
	/** Bata merah courses in mortar as seen in a cut wall, 1 m. */
	brick: () =>
		family('r-brick', 21, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#B7AD9D';
			a.fillRect(0, 0, S, S);
			specks(a, rnd, S, 9000, 1, 2, () => pick(rnd, ['#A39886', '#CABFAE', '#9A8F7E']), 0.5);
			b.fillStyle = gray(70);
			b.fillRect(0, 0, S, S);
			const CH = 32;
			const BW = 128;
			const J = 3.5;
			for (let j = 0; j < S / CH; j++) {
				const off = (j % 2) * (BW / 2) + Math.round((rnd() - 0.5) * 10);
				for (let i = -1; i <= S / BW; i++) {
					const x = i * BW + off + J;
					const y = j * CH + J;
					const w = BW - 2 * J + (rnd() - 0.5) * 3;
					const h = CH - 2 * J;
					a.fillStyle = pick(rnd, ['#A44A2C', '#B15634', '#983F25', '#BC6440', '#A8512F', '#8E3B23', '#C06C48']);
					a.fillRect(x, y, w, h);
					a.save();
					a.beginPath();
					a.rect(x, y, w, h);
					a.clip();
					specks(a, rnd, S, 160, 1, 3, () => pick(rnd, ['#6E2A17', '#D18560', '#7C3420', '#C9774F', '#5A2414']), 0.35);
					a.restore();
					b.fillStyle = gray(165 + rnd() * 40);
					b.fillRect(x, y, w, h);
				}
			}
			specks(b, rnd, S, 9000, 1, 2, () => gray(60 + rnd() * 180), 0.35);
			r.fillStyle = gray(245);
			r.fillRect(0, 0, S, S);
		}),
	/** Cut concrete: cement paste with crushed aggregate, 1 m. */
	concrete: () =>
		family('r-concrete', 31, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#A9A59D';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 50, 20, 70, () => pick(rnd, ['#9E9A92', '#B4B0A7', '#A29C90']), 0.5, 16);
			b.fillStyle = gray(115);
			b.fillRect(0, 0, S, S);
			for (let i = 0; i < 1100; i++) {
				const cx = rnd() * S;
				const cy = rnd() * S;
				const rr = 1.5 + Math.pow(rnd(), 2) * 9;
				const n = 5 + Math.floor(rnd() * 3);
				const col = pick(rnd, ['#8C877E', '#C4BFB5', '#7B746A', '#B7AB97', '#6D6862', '#D0CBC0', '#968B7B']);
				const pts: [number, number][] = [];
				for (let k = 0; k < n; k++) {
					const ang = (k / n) * Math.PI * 2 + rnd() * 0.6;
					const rad = rr * (0.6 + rnd() * 0.5);
					pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
				}
				for (const [c, fill] of [
					[a, col],
					[b, gray(170 + rnd() * 50)],
				] as [Ctx, string][]) {
					c.fillStyle = fill;
					c.beginPath();
					pts.forEach(([px, py], k) => (k ? c.lineTo(px, py) : c.moveTo(px, py)));
					c.closePath();
					c.fill();
				}
			}
			specks(a, rnd, S, 9000, 1, 1.6, () => gray(120 + rnd() * 100), 0.35);
			specks(b, rnd, S, 9000, 1, 1.6, () => gray(40 + rnd() * 120), 0.4);
		}),
	/** Cast concrete surface (bekisting marks, pores, stains), 2 m. */
	castConcrete: () =>
		family('r-cast', 33, 512, 2, (a, b, r, rnd, S) => {
			a.fillStyle = '#E2E2E0';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 60, 20, 80, () => pick(rnd, ['#D2D2CF', '#ECECEA', '#C9C9C4', '#DADAD6']), 0.5, 18);
			streaks(a, rnd, S, 30, '80,78,70', 0.05, 0.14, 3);
			specks(a, rnd, S, 4000, 1, 2.5, () => gray(120 + rnd() * 60), 0.35);
			blobs(b, rnd, S, 30, 20, 70, () => gray(110 + rnd() * 40), 0.4, 12);
			specks(b, rnd, S, 3500, 1, 2.5, () => gray(20 + rnd() * 50), 0.7);
			b.fillStyle = gray(100);
			for (let y = 0; y < S; y += S / 4) b.fillRect(0, y, S, 1.5);
			r.fillStyle = gray(235);
			r.fillRect(0, 0, S, S);
		}),
	/** 40 × 40 cm glossy keramik with faint marbling and grout, 0.8 m. */
	keramik: () =>
		family('r-keramik', 41, 512, 0.8, (a, b, r, rnd, S) => {
			const TW = S / 2;
			for (let i = 0; i < 2; i++)
				for (let j = 0; j < 2; j++) {
					const x = i * TW;
					const y = j * TW;
					a.fillStyle = pick(rnd, ['#EEEEEE', '#EBEBEB', '#F1F1F1', '#E9E9E9']);
					a.fillRect(x, y, TW, TW);
					a.save();
					a.beginPath();
					a.rect(x, y, TW, TW);
					a.clip();
					blobs(a, rnd, S, 14, 20, 60, () => pick(rnd, ['#E0E0E0', '#F7F7F7', '#E5E5E5']), 0.4, 18);
					a.lineCap = 'round';
					for (let v = 0; v < 5; v++) {
						a.strokeStyle = `rgba(140,140,140,${0.08 + rnd() * 0.12})`;
						a.lineWidth = 0.6 + rnd() * 1.8;
						a.beginPath();
						a.moveTo(x + rnd() * TW, y + rnd() * TW);
						a.bezierCurveTo(x + rnd() * TW, y + rnd() * TW, x + rnd() * TW, y + rnd() * TW, x + rnd() * TW, y + rnd() * TW);
						a.stroke();
					}
					a.restore();
				}
			r.fillStyle = gray(38);
			r.fillRect(0, 0, S, S);
			b.fillStyle = gray(200);
			b.fillRect(0, 0, S, S);
			const G = 2.2;
			for (const [c, col] of [
				[a, '#B9B6AE'],
				[r, gray(235)],
				[b, gray(45)],
			] as [Ctx, string][]) {
				c.fillStyle = col;
				for (const p of [0, TW, S]) {
					c.fillRect(p - G, 0, 2 * G, S);
					c.fillRect(0, p - G, S, 2 * G);
				}
			}
		}),
	/** Timber grain along u, 1 m (neutral grey: the material colour gives the species). */
	wood: () =>
		family('r-wood', 51, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#D2D2D2';
			a.fillRect(0, 0, S, S);
			b.fillStyle = gray(140);
			b.fillRect(0, 0, S, S);
			for (let i = 0; i < 150; i++) {
				const y0 = rnd() * S;
				const amp = 1 + rnd() * 5;
				const ph = rnd() * 6.28;
				const fr = (1 + Math.floor(rnd() * 3)) * ((Math.PI * 2) / S);
				const lw = 0.6 + rnd() * 3.2;
				const v = 115 + rnd() * 90;
				for (const [c, col, al] of [
					[a, gray(v), 0.35],
					[b, gray(v - 50), 0.5],
				] as [Ctx, string, number][]) {
					c.globalAlpha = al;
					c.strokeStyle = col;
					c.lineWidth = lw;
					for (const dy of [-S, 0, S]) {
						c.beginPath();
						for (let x = 0; x <= S; x += 8) {
							const y = y0 + dy + Math.sin(x * fr + ph) * amp;
							if (x === 0) c.moveTo(x, y);
							else c.lineTo(x, y);
						}
						c.stroke();
					}
					c.globalAlpha = 1;
				}
			}
			specks(a, rnd, S, 3000, 1, 2, () => gray(150 + rnd() * 80), 0.25);
			r.fillStyle = gray(230);
			r.fillRect(0, 0, S, S);
		}),
	/** Batu alam (split-face stone strips), 1 m. */
	stone: () =>
		family('r-stone', 71, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#3B3833';
			a.fillRect(0, 0, S, S);
			b.fillStyle = gray(25);
			b.fillRect(0, 0, S, S);
			let y = 0;
			while (y < S) {
				const h = Math.min(S - y, 34 + Math.floor(rnd() * 46));
				let x = -rnd() * 80;
				while (x < S) {
					const w = 50 + rnd() * 140;
					const col = pick(rnd, ['#8A8378', '#9B9184', '#6E685F', '#A79C8B', '#7C7468', '#5F5A53', '#B0A592', '#857B6C']);
					const J = 2.5;
					a.save();
					a.beginPath();
					a.rect(x + J, y + J, w - 2 * J, h - 2 * J);
					a.clip();
					a.fillStyle = col;
					a.fillRect(x, y, w, h);
					blobs(a, rnd, S, 3, 8, 26, () => pick(rnd, ['#4F4A43', '#B8AE9C', '#6C6458']), 0.35, 6);
					specks(a, rnd, S, 120, 1, 3, () => pick(rnd, ['#3C3833', '#CFC6B6', '#2E2B27']), 0.3);
					a.restore();
					b.fillStyle = gray(140 + rnd() * 80);
					b.fillRect(x + J, y + J, w - 2 * J, h - 2 * J);
					x += w;
				}
				y += h;
			}
			specks(b, rnd, S, 20000, 1, 3, () => gray(rnd() * 255), 0.3);
			r.fillStyle = gray(235);
			r.fillRect(0, 0, S, S);
		}),
	/** Cut soil: topsoil over clay with pebbles and roots, 1 m. */
	soil: () =>
		family('r-soil', 121, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#5E4631';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 60, 10, 40, () => pick(rnd, ['#3E3124', '#6B5038', '#80623F', '#54402D']), 0.5, 8);
			specks(a, rnd, S, 9000, 1, 3, () => pick(rnd, ['#2E241A', '#6E5840', '#7A6248', '#3A2C20']), 0.35);
			for (let i = 0; i < 55; i++) {
				const x = rnd() * S;
				const y = rnd() * S;
				const rr = 2 + rnd() * 5;
				a.fillStyle = pick(rnd, ['#7D7466', '#8A8070', '#6A6258', '#5E554A']);
				a.beginPath();
				a.ellipse(x, y, rr, rr * 0.7, rnd() * 3, 0, Math.PI * 2);
				a.fill();
				b.fillStyle = gray(210);
				b.beginPath();
				b.ellipse(x, y, rr, rr * 0.7, 0, 0, Math.PI * 2);
				b.fill();
			}
			specks(b, rnd, S, 20000, 1, 2, () => gray(rnd() * 255), 0.4);
		}),
	/** Compacted sand fill (urug pasir), 1 m. */
	sand: () =>
		family('r-sand', 125, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#C7B28C';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 50, 10, 40, () => pick(rnd, ['#BBA47D', '#D3C09B', '#B19A72']), 0.4, 8);
			specks(a, rnd, S, 30000, 1, 2, () => pick(rnd, ['#8F7C5C', '#E3D4B4', '#A08B67', '#F0E6CF']), 0.5);
			specks(b, rnd, S, 40000, 1, 2, () => gray(rnd() * 255), 0.6);
		}),
	/** Hot-dip galvanised zinc: spangle crystals and dull patches, 0.5 m (neutral). */
	galv: () =>
		family('r-galv', 141, 512, 0.5, (a, b, r, rnd, S) => {
			a.fillStyle = '#CFCFCF';
			a.fillRect(0, 0, S, S);
			for (let i = 0; i < 420; i++) {
				const cx = rnd() * S;
				const cy = rnd() * S;
				const rr = 6 + rnd() * 22;
				const n = 5 + Math.floor(rnd() * 3);
				const v = 170 + rnd() * 70;
				a.fillStyle = gray(v);
				r.fillStyle = gray(70 + rnd() * 120);
				for (const c of [a, r]) {
					c.beginPath();
					for (let k = 0; k < n; k++) {
						const ang = (k / n) * Math.PI * 2 + rnd() * 0.5;
						const rad = rr * (0.6 + rnd() * 0.5);
						const px = cx + Math.cos(ang) * rad;
						const py = cy + Math.sin(ang) * rad;
						if (k) c.lineTo(px, py);
						else c.moveTo(px, py);
					}
					c.closePath();
					c.fill();
				}
			}
			blobs(a, rnd, S, 20, 20, 70, () => pick(rnd, ['#A9A9A9', '#BDBDBD', '#E2E2E2']), 0.35, 14);
			streaks(a, rnd, S, 18, '90,86,78', 0.06, 0.18, 2);
			specks(b, rnd, S, 9000, 1, 2, () => gray(90 + rnd() * 80), 0.35);
		}),
	/** Powder-coated / enamel painted metal with fine orange peel and dust, 0.5 m (neutral). */
	enamel: () =>
		family('r-enamel', 151, 256, 0.5, (a, b, r, rnd, S) => {
			a.fillStyle = '#F2F2F2';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 30, 10, 40, () => pick(rnd, ['#E6E6E6', '#FFFFFF', '#DCDCDC']), 0.35, 10);
			specks(a, rnd, S, 1500, 1, 2, () => gray(150 + rnd() * 80), 0.25);
			specks(b, rnd, S, 20000, 1, 2, () => gray(100 + rnd() * 60), 0.5);
			blobs(r, rnd, S, 30, 10, 40, () => gray(180 + rnd() * 60), 0.5, 10);
		}),
	/** Surface rust for rebar / old bolts, 0.3 m. */
	rust: () =>
		family('r-rust', 161, 256, 0.3, (a, b, r, rnd, S) => {
			a.fillStyle = '#7A4A30';
			a.fillRect(0, 0, S, S);
			blobs(a, rnd, S, 40, 5, 25, () => pick(rnd, ['#5E3320', '#9A5A34', '#6B3B26', '#A8683C', '#4E2C1C']), 0.6, 4);
			specks(a, rnd, S, 5000, 1, 2, () => pick(rnd, ['#3B2216', '#B5703F', '#2E1B12']), 0.5);
			specks(b, rnd, S, 15000, 1, 2, () => gray(rnd() * 255), 0.6);
		}),
	/** Concrete block paving (paving blok) 20 × 10 cm herringbone-ish stretcher bond, 1 m. */
	paving: () =>
		family('r-paving', 171, 512, 1, (a, b, r, rnd, S) => {
			a.fillStyle = '#5C5852';
			a.fillRect(0, 0, S, S);
			b.fillStyle = gray(30);
			b.fillRect(0, 0, S, S);
			const U = S / 10;
			for (let j = 0; j < 10; j++) {
				const off = j % 2 ? U : 0;
				for (let i = -1; i < 5; i++) {
					const x = i * 2 * U + off + 1.5;
					const y = j * U + 1.5;
					const w = 2 * U - 3;
					const h = U - 3;
					a.fillStyle = pick(rnd, ['#A39D92', '#ABA59A', '#9A9489', '#B3ADA2', '#958F84', '#A8A296']);
					a.fillRect(x, y, w, h);
					a.save();
					a.beginPath();
					a.rect(x, y, w, h);
					a.clip();
					specks(a, rnd, S, 90, 1, 2.5, () => pick(rnd, ['#7E786E', '#C7C1B6', '#6E685F']), 0.35);
					a.restore();
					b.fillStyle = gray(170 + rnd() * 40);
					b.fillRect(x, y, w, h);
				}
			}
			blobs(a, rnd, S, 18, 20, 70, () => pick(rnd, ['#4D4A44', '#6E6A60']), 0.18, 18);
			specks(b, rnd, S, 12000, 1, 2, () => gray(rnd() * 255), 0.25);
			r.fillStyle = gray(235);
			r.fillRect(0, 0, S, S);
		}),
	/** Woven fabric / carpet pile bump, 0.2 m. */
	fabric: () =>
		family('r-fabric', 91, 256, 0.18, (a, b, r, rnd, S) => {
			a.fillStyle = '#DADADA';
			a.fillRect(0, 0, S, S);
			for (let i = 0; i < S; i += 4) {
				for (const [c, v1, v2] of [
					[a, 200, 235],
					[b, 90, 190],
				] as [Ctx, number, number][]) {
					c.fillStyle = gray(i % 8 ? v1 : v2);
					c.fillRect(i, 0, 2, S);
					c.fillStyle = gray(i % 8 ? v2 : v1);
					c.globalAlpha = 0.5;
					c.fillRect(0, i, S, 2);
					c.globalAlpha = 1;
				}
			}
			specks(a, rnd, S, 3000, 1, 2, () => gray(170 + rnd() * 80), 0.3);
		}),
	/** Leaf clusters for shrubs, 0.35 m. */
	foliage: () =>
		family('r-foliage', 181, 256, 0.35, (a, b, r, rnd, S) => {
			a.fillStyle = '#5A5A5A';
			a.fillRect(0, 0, S, S);
			b.fillStyle = gray(30);
			b.fillRect(0, 0, S, S);
			for (let i = 0; i < 900; i++) {
				const x = rnd() * S;
				const y = rnd() * S;
				const l = 5 + rnd() * 8;
				const rot = rnd() * Math.PI * 2;
				a.fillStyle = gray(150 + rnd() * 105);
				a.beginPath();
				a.ellipse(x, y, l, l * 0.45, rot, 0, Math.PI * 2);
				a.fill();
				b.fillStyle = gray(90 + rnd() * 165);
				b.beginPath();
				b.ellipse(x, y, l, l * 0.45, rot, 0, Math.PI * 2);
				b.fill();
			}
		}),
};

/**
 * Dome cladding: enamel-coated steel panels, one panel per unit of u (the lathe maps u to the angle,
 * so the standing seams converge at the tip), v in metres.
 */
const domeFam = () =>
	family('r-dome', 191, 256, 1, (a, b, r, rnd, S) => {
		a.fillStyle = '#EEEEEE';
		a.fillRect(0, 0, S, S);
		blobs(a, rnd, S, 10, 20, 60, () => pick(rnd, ['#E6E6E6', '#FAFAFA']), 0.3, 18);
		streaks(a, rnd, S, 6, '70,70,62', 0.03, 0.08, 5);
		a.fillStyle = 'rgba(40,40,40,0.55)';
		a.fillRect(0, 0, 3, S);
		a.fillStyle = 'rgba(255,255,255,0.5)';
		a.fillRect(3, 0, 2, S);
		b.fillStyle = gray(128);
		b.fillRect(0, 0, S, S);
		b.fillStyle = gray(255);
		b.fillRect(0, 0, 5, S);
		b.fillStyle = gray(40);
		b.fillRect(5, 0, 2, S);
		b.fillRect(S - 2, 0, 2, S);
		r.fillStyle = gray(200);
		r.fillRect(0, 0, S, S);
		blobs(r, rnd, S, 20, 10, 40, () => gray(230 + rnd() * 25), 0.5, 10);
	});

/** Single non-repeating canvas (UV 0..1). */
const PICS = new Map<string, THREE.CanvasTexture>();
const picture = (key: string, seed: number, w: number, h: number, draw: (c: Ctx, rnd: () => number, w: number, h: number) => void, alpha = false) => {
	const hit = PICS.get(key);
	if (hit) return hit;
	const cv = document.createElement('canvas');
	cv.width = w;
	cv.height = h;
	const c = cv.getContext('2d')!;
	draw(c, mulberry32(seed), w, h);
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	if (alpha) t.format = THREE.RGBAFormat;
	PICS.set(key, t);
	return t;
};

/** Soft contact shadow (radial falloff). */
const contactTex = () =>
	picture(
		'r-contact',
		17,
		128,
		128,
		(c, _rnd, W, H) => {
			c.clearRect(0, 0, W, H);
			const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
			g.addColorStop(0, 'rgba(0,0,0,0.6)');
			g.addColorStop(0.5, 'rgba(0,0,0,0.35)');
			g.addColorStop(1, 'rgba(0,0,0,0)');
			c.fillStyle = g;
			c.fillRect(0, 0, W, H);
		},
		true,
	);

/** Outdoor environment: sky dome (zenith → hazy horizon → warm ground) with an HDR sun where the stage sun is. */
const skyScene = () => {
	const sc = new THREE.Scene();
	const geo = new THREE.SphereGeometry(50, 64, 32);
	const pos = geo.getAttribute('position');
	const col = new Float32Array(pos.count * 3);
	const zen = new THREE.Color('#4F86C2');
	const hor = new THREE.Color('#D9E4E8');
	const gHor = new THREE.Color('#B9B09C');
	const gnd = new THREE.Color('#5E5748');
	const c = new THREE.Color();
	for (let i = 0; i < pos.count; i++) {
		const t = pos.getY(i) / 50;
		if (t >= 0) c.copy(hor).lerp(zen, Math.pow(t, 0.55));
		else c.copy(gHor).lerp(gnd, Math.pow(-t, 0.45));
		c.multiplyScalar(1.15);
		col.set([c.r, c.g, c.b], i * 3);
	}
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
	sc.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
	const sun = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshBasicMaterial({color: new THREE.Color().setRGB(14, 12.5, 10.5)}));
	sun.position.copy(new THREE.Vector3(11, 21, 15).normalize().multiplyScalar(44));
	sc.add(sun);
	return sc;
};

type Envs = {room: THREE.Texture; sky: THREE.Texture};
const ENVS = new WeakMap<object, Envs>();
const envFor = (gl: THREE.WebGLRenderer): Envs => {
	let e = ENVS.get(gl);
	if (!e) {
		const pm = new THREE.PMREMGenerator(gl);
		e = {room: pm.fromScene(new RoomEnvironment(), 0.04).texture, sky: pm.fromScene(skyScene(), 0.02).texture};
		pm.dispose();
		ENVS.set(gl, e);
	}
	return e;
};
const useEnvs = () => {
	const gl = useThree((s) => s.gl);
	return useMemo(() => envFor(gl), [gl]);
};

/** Cut back the stage's flat ambient fill, then exposure + Khronos PBR Neutral roll-off. */
const FILMIC = /* glsl */ `
vec3 hmNeutral(vec3 color) {
	const float startC = 0.76;
	const float desat = 0.15;
	float x = min(color.r, min(color.g, color.b));
	float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= off;
	float peak = max(color.r, max(color.g, color.b));
	if (peak < startC) return color;
	const float d = 1.0 - startC;
	float newPeak = 1.0 - d * d / (peak + d - startC);
	color *= newPeak / peak;
	float g = 1.0 - 1.0 / (desat * (peak - newPeak) + 1.0);
	return mix(color, vec3(newPeak), g);
}
`;
const INDIRECT = 0.66;
const EXPOSURE = 1.28;
const realize = <X extends THREE.Material>(m: X): X => {
	m.onBeforeCompile = (sh) => {
		sh.fragmentShader = sh.fragmentShader
			.replace('void main() {', `${FILMIC}\nvoid main() {`)
			.replace(
				'#include <aomap_fragment>',
				`#include <aomap_fragment>\n\treflectedLight.indirectDiffuse *= ${INDIRECT.toFixed(3)};\n\treflectedLight.indirectSpecular *= ${(0.5 + INDIRECT / 2).toFixed(3)};`,
			)
			.replace('#include <tonemapping_fragment>', `gl_FragColor.rgb = hmNeutral(gl_FragColor.rgb * ${EXPOSURE.toFixed(3)});`);
	};
	m.customProgramCacheKey = () => `bank-filmic-${INDIRECT}-${EXPOSURE}`;
	return m;
};
/** Unlit materials (decals, glows) get the same exposure curve. */
const realizeBasic = <X extends THREE.Material>(m: X): X => {
	m.onBeforeCompile = (sh) => {
		sh.fragmentShader = sh.fragmentShader
			.replace('void main() {', `${FILMIC}\nvoid main() {`)
			.replace('#include <tonemapping_fragment>', `gl_FragColor.rgb = hmNeutral(gl_FragColor.rgb * ${EXPOSURE.toFixed(3)});`);
	};
	m.customProgramCacheKey = () => `bank-filmic-basic-${EXPOSURE}`;
	return m;
};

type SO = {
	color: string;
	tex?: Fam;
	map?: THREE.Texture;
	bump?: number;
	rough?: number;
	roughMap?: boolean;
	metal?: number;
	env?: number;
	side?: THREE.Side;
	vc?: boolean;
	offset?: number;
	emissive?: string;
	emissiveI?: number;
	/** reflect the room instead of the outdoor sky */
	room?: boolean;
	transparent?: boolean;
	opacity?: number;
};
const stdMaker = (envs: Envs) => (o: SO) =>
	realize(
		new THREE.MeshStandardMaterial({
			color: o.color,
			map: o.map ?? o.tex?.map ?? null,
			bumpMap: o.tex && o.bump !== 0 ? o.tex.bump : null,
			bumpScale: o.bump ?? 1,
			roughnessMap: o.tex && o.roughMap ? o.tex.rough : null,
			roughness: o.rough ?? 0.9,
			metalness: o.metal ?? 0,
			envMap: o.room ? envs.room : envs.sky,
			envMapIntensity: o.env ?? (o.room ? 0.3 : 0.45),
			side: o.side ?? THREE.FrontSide,
			vertexColors: o.vc ?? false,
			emissive: o.emissive ?? '#000000',
			emissiveIntensity: o.emissiveI ?? 1,
			transparent: o.transparent ?? false,
			opacity: o.opacity ?? 1,
			depthWrite: !(o.transparent ?? false),
			polygonOffset: o.offset !== undefined,
			polygonOffsetFactor: o.offset ?? 0,
			polygonOffsetUnits: o.offset ?? 0,
		}),
	);
const glassMaker = (envs: Envs, color: string, opacity: number, env = 1.3) =>
	realize(
		new THREE.MeshPhysicalMaterial({
			color,
			roughness: 0.04,
			metalness: 0,
			envMap: envs.sky,
			envMapIntensity: env,
			transparent: true,
			opacity,
			side: THREE.DoubleSide,
			depthWrite: false,
		}),
	);
/** Vertex-colour + vertex-alpha decal material (ambient occlusion, grime). */
const aoMat = () =>
	new THREE.MeshBasicMaterial({color: '#FFFFFF', vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});
const contactMat = (opacity = 1) =>
	new THREE.MeshBasicMaterial({map: contactTex(), transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});

/** Flat AO / grime strip from edge p0→p1, fading along d. */
const aoGeo = (p0: V3, p1: V3, d: V3, a: number, rgb: V3 = [0, 0, 0]) => {
	const n = 7;
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		for (const p of [p0, p1]) {
			pos.push(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t);
			col.push(rgb[0], rgb[1], rgb[2], a * Math.pow(1 - t, 2.2));
		}
		if (i < n) {
			const b = i * 2;
			idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
	g.setIndex(idx);
	return g;
};

/**
 * Grime / AO band wrapped around an upright axis: radius r(y) from y0 to y1, alpha falls off from the
 * edge at y0 towards y1 (up or down), broken up by streaks around the circumference. Only the part with
 * z <= kz (local) is built, so it follows the section cut.
 */
const bandGeo = (r: (y: number) => number, y0: number, y1: number, a: number, rgb: V3, kz: number, seed: number, streak = 0.6) => {
	const rnd = mulberry32(seed);
	const N = 72;
	const M = 8;
	const ph = Array.from({length: 6}, () => rnd() * Math.PI * 2);
	const fq = [3, 5, 7, 11, 13, 17];
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	const rMax = Math.max(r(y0), r(y1));
	let t0 = 0;
	let t1 = Math.PI * 2;
	if (kz < rMax) {
		if (kz <= -rMax) return null;
		t0 = Math.acos(Math.max(-1, Math.min(1, kz / rMax)));
		t1 = Math.PI * 2 - t0;
	}
	for (let i = 0; i <= N; i++) {
		const t = t0 + ((t1 - t0) * i) / N;
		let s = 0;
		for (let k = 0; k < 6; k++) s += Math.sin(t * fq[k] + ph[k]) / (k + 1);
		const brk = 1 - streak + streak * Math.min(1, Math.max(0, 0.5 + s * 0.45));
		for (let j = 0; j <= M; j++) {
			const f = j / M;
			const y = y0 + (y1 - y0) * f * (0.55 + 0.45 * brk);
			const rr = r(y);
			const x = rr * Math.sin(t);
			const z = Math.min(rr * Math.cos(t), kz);
			pos.push(x, y, z);
			col.push(rgb[0], rgb[1], rgb[2], a * brk * Math.pow(1 - f, 1.8));
		}
	}
	for (let i = 0; i < N; i++)
		for (let j = 0; j < M; j++) {
			const p = i * (M + 1) + j;
			idx.push(p, p + 1, p + M + 1, p + 1, p + M + 2, p + M + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
	g.setIndex(idx);
	return g;
};

/** Like aoGeo, but long and broken up into streaks along its length (rain run-off, splash). */
const streakGeo = (p0: V3, p1: V3, d: V3, a: number, rgb: V3, streak: number, seed: number) => {
	const rnd = mulberry32(seed);
	const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
	const N = Math.max(8, Math.round(len * 14));
	const M = 6;
	const ph = Array.from({length: 5}, () => rnd() * Math.PI * 2);
	const fq = [1.3, 2.9, 5.3, 9.7, 17.1];
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	for (let i = 0; i <= N; i++) {
		const u = i / N;
		const s = u * len;
		let n = 0;
		for (let k = 0; k < 5; k++) n += Math.sin(s * fq[k] + ph[k]) / (k + 1);
		const brk = 1 - streak + streak * Math.min(1, Math.max(0, 0.45 + n * 0.5));
		const reach = 0.45 + 0.55 * brk;
		for (let j = 0; j <= M; j++) {
			const f = j / M;
			pos.push(p0[0] + (p1[0] - p0[0]) * u + d[0] * f * reach, p0[1] + (p1[1] - p0[1]) * u + d[1] * f * reach, p0[2] + (p1[2] - p0[2]) * u + d[2] * f * reach);
			col.push(rgb[0], rgb[1], rgb[2], a * brk * Math.pow(1 - f, 1.8));
		}
	}
	for (let i = 0; i < N; i++)
		for (let j = 0; j < M; j++) {
			const p = i * (M + 1) + j;
			idx.push(p, p + 1, p + M + 1, p + 1, p + M + 2, p + M + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
	g.setIndex(idx);
	return g;
};

// ===========================================================================
// Baked-look decals that follow the cut: ambient occlusion, grime, contact shadows
// ===========================================================================

/** [edge start, edge end, falloff vector, strength] in local coordinates */
type AOStrip = [V3, V3, V3, number];
const GRIME: V3 = [0.24, 0.19, 0.14];
const RUST: V3 = [0.36, 0.17, 0.07];

const Strips: React.FC<{list: AOStrip[]; mat: THREE.Material; rgb?: V3; streak?: number}> = ({list, mat, rgb = [0, 0, 0], streak = 0}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const geos = useMemo(
		() =>
			list.flatMap(([p0, p1, d, a]) => {
				const w0 = apply(xf, p0);
				const w1 = apply(xf, p1);
				const wd = rotP(xf.r, d);
				if (Math.max(w0[1], w1[1], w0[1] + wd[1], w1[1] + wd[1]) > k.y + 1e-4) return [];
				if (w0[2] > k.z + 1e-4 && w1[2] > k.z + 1e-4) return [];
				const g = streak > 0 ? streakGeo(w0, w1, wd, a, rgb, streak, Math.round((w0[0] * 7 + w0[2] * 13 + w0[1] * 3) * 100)) : aoGeo(w0, w1, wd, a, rgb);
				if (k.z < BIG / 2) {
					const pos = g.getAttribute('position');
					for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.min(pos.getZ(i), k.z));
				}
				return [g];
			}),
		[list, xf, k.y, k.z, rgb, streak],
	);
	return (
		<>
			{geos.map((g, i) => (
				<mesh key={i} geometry={g} material={mat} renderOrder={2} />
			))}
		</>
	);
};

/** Grime / AO band around the upright axis through p, radius r0 at y0 → r1 at y1 (fades towards y1). */
const Band: React.FC<{p: V3; y0: number; y1: number; r0: number; r1?: number; a: number; mat: THREE.Material; rgb?: V3; seed?: number; streak?: number}> = ({
	p,
	y0,
	y1,
	r0,
	r1,
	a,
	mat,
	rgb = [0, 0, 0],
	seed = 1,
	streak = 0.6,
}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const w = apply(xf, p);
	const kz = k.z >= BIG / 2 ? BIG : q3(k.z - w[2]);
	const hidden = Math.max(y0, y1) + w[1] > k.y + 1e-4;
	const rr1 = r1 ?? r0;
	const geo = useMemo(
		() => (hidden ? null : bandGeo((y) => lerp(r0, rr1, (y - y0) / (y1 - y0 || 1)), y0, y1, a, rgb, kz, seed, streak)),
		[hidden, r0, rr1, y0, y1, a, rgb, kz, seed, streak],
	);
	if (!geo) return null;
	return <mesh geometry={geo} material={mat} position={w} renderOrder={2} />;
};

/** Horizontal decal (contact shadow on the ground / a slab), clipped by the cut. */
const Decal: React.FC<{x0: number; x1: number; z0: number; z1: number; y: number; mat: THREE.Material}> = ({x0, x1, z0, z1, y, mat}) => {
	const xf = useContext(XfCtx);
	const k = useContext(KeepCtx);
	const a = apply(xf, [x0, y, z0]);
	const b = apply(xf, [x1, y, z1]);
	const lx = Math.min(a[0], b[0]);
	const hx = Math.max(a[0], b[0]);
	const lz = Math.min(a[2], b[2]);
	const hz = Math.max(a[2], b[2]);
	const zc = Math.min(hz, k.z);
	const yy = a[1];
	const ok = yy <= k.y + 1e-4 && zc > lz + 1e-3;
	const geo = useMemo(() => {
		if (!ok) return null;
		const vc = (zc - lz) / (hz - lz);
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute([lx, yy, lz, lx, yy, zc, hx, yy, zc, hx, yy, lz], 3));
		g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, vc, 1, vc, 1, 0], 2));
		g.setIndex([0, 1, 2, 0, 2, 3]);
		return g;
	}, [ok, lx, hx, lz, hz, zc, yy]);
	if (!geo) return null;
	return <mesh geometry={geo} material={mat} renderOrder={2} />;
};
