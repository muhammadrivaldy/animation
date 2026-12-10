// from animation-bank: main-house v2 — do not edit here; update it in the bank (update_asset)
/**
 * main-house v2 — the hero house of the caritukang videos (Site Cutaway look).
 *
 * v2 (atap-baja-ringan): every roof layer animates on its own (genteng per course, reng, usuk,
 * gording + nok, kuda-kuda, plafon panels, listplang), the wood can rot (`rayap`), the skin can go
 * x-ray, one layer can be highlighted yellow; the loose furniture is carried out through the door
 * (`perabot`, order PERABOT), a terpal covers the bookshelf, the door swings, an MCB lever and a
 * ceiling lamp. All defaults reproduce v1.
 * Source: animation/cakar-ayam/kit/MainHouse.tsx (+ Window, Door, ACUnit from HouseKit.tsx and
 * blobGeo from Nature.tsx, inlined so this asset depends on @bank/core only).
 *
 * Fully detailed and sectioned at z = 0: slab straight on the soil (no foundation), plastered
 * brick walls, keramik floor, plafon, wooden kuda-kuda + gording + usuk + reng under the genteng,
 * kusen windows / door, furniture. Built in house-local coordinates; the caller applies the
 * tilt/settlement matrix. Cracks grow with `crack` (0..1). `good` adds sloof, kolom praktis and
 * ring balok (the correct structure).
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Line, Outlines} from '@react-three/drei';
import {INK} from '../lib/ToonMaterial';
import {type V3, worldUV} from '../lib/geometry';
import {TEX, mulberry32} from '../lib/textures';
import {Block} from '../lib/primitives';
import {HOUSE, ROOF} from '../layout';
import {type WM, paint, wallPaint} from '../mats';

// ---------------------------------------------------------------------------
// Inlined kit helpers (HouseKit.tsx: Window, Door, ACUnit · Nature.tsx: blobGeo)
// ---------------------------------------------------------------------------

/** Window on the plane z = 0 facing +z (place/rotate with a group). */
const Window: React.FC<{m: WM; w: number; h: number; y: number; frame?: THREE.Material; teralis?: boolean; sill?: boolean}> = ({
	m,
	w,
	h,
	y,
	frame,
	teralis = false,
	sill = true,
}) => {
	const f = 0.06;
	const fm = frame ?? m.frameWhite;
	const x0 = -w / 2;
	const x1 = w / 2;
	return (
		<group>
			<Block min={[x0 + f, y + f, -0.01]} max={[x1 - f, y + h - f, 0.012]} mat={m.glass} />
			<Block min={[x0, y, -0.01]} max={[x0 + f, y + h, 0.045]} mat={fm} />
			<Block min={[x1 - f, y, -0.01]} max={[x1, y + h, 0.045]} mat={fm} />
			<Block min={[x0 + f, y + h - f, -0.01]} max={[x1 - f, y + h, 0.045]} mat={fm} />
			<Block min={[x0 + f, y, -0.01]} max={[x1 - f, y + f, 0.045]} mat={fm} />
			<Block min={[-f / 2, y + f, -0.01]} max={[f / 2, y + h - f, 0.04]} mat={fm} />
			{/* bovenlicht (vent) */}
			<Block min={[x0, y + h + 0.04, -0.01]} max={[x1, y + h + 0.22, 0.045]} mat={fm} />
			<Block min={[x0 + f, y + h + 0.08, 0.0]} max={[x1 - f, y + h + 0.18, 0.05]} mat={m.glassDark} />
			{sill ? <Block min={[x0 - 0.06, y - 0.06, -0.01]} max={[x1 + 0.06, y, 0.09]} mat={m.white} /> : null}
			{teralis
				? Array.from({length: Math.max(2, Math.round(w / 0.14))}, (_, i) => {
						const x = x0 + f + ((w - 2 * f) * (i + 0.5)) / Math.max(2, Math.round(w / 0.14));
						return <Block key={i} min={[x - 0.008, y + f, 0.05]} max={[x + 0.008, y + h - f, 0.066]} mat={m.black} edges={false} />;
					})
				: null}
		</group>
	);
};

const Door: React.FC<{m: WM; w?: number; h?: number; panel?: THREE.Material}> = ({m, w = 0.9, h = 2.1, panel}) => {
	const f = 0.07;
	const pm = panel ?? m.timberDark;
	return (
		<group>
			<Block min={[-w / 2 + f, 0, -0.01]} max={[w / 2 - f, h - f, 0.03]} mat={pm} uvScale={2} />
			{/* raised panels */}
			<Block min={[-w / 2 + 0.16, 0.25, 0.03]} max={[w / 2 - 0.16, 0.95, 0.045]} mat={pm} uvScale={2} />
			<Block min={[-w / 2 + 0.16, 1.15, 0.03]} max={[w / 2 - 0.16, h - 0.25, 0.045]} mat={pm} uvScale={2} />
			<Block min={[-w / 2, 0, -0.01]} max={[-w / 2 + f, h, 0.05]} mat={m.frameBrown} />
			<Block min={[w / 2 - f, 0, -0.01]} max={[w / 2, h, 0.05]} mat={m.frameBrown} />
			<Block min={[-w / 2, h - f, -0.01]} max={[w / 2, h, 0.05]} mat={m.frameBrown} />
			<mesh position={[w / 2 - 0.16, 1.0, 0.07]} material={m.steel}>
				<boxGeometry args={[0.12, 0.025, 0.03]} />
				<Edges threshold={15} color={INK} lineWidth={1.4} />
			</mesh>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Gable roof, ridge along local x
// ---------------------------------------------------------------------------

const ACUnit: React.FC<{m: WM}> = ({m}) => (
	<group>
		<Block min={[-0.38, 0, 0]} max={[0.38, 0.55, 0.28]} mat={m.white} />
		<mesh position={[-0.08, 0.275, 0.285]} material={m.steelDark}>
			<circleGeometry args={[0.2, 28]} />
		</mesh>
		<mesh position={[-0.08, 0.275, 0.29]} material={m.white}>
			<ringGeometry args={[0.05, 0.065, 20]} />
		</mesh>
		<Block min={[-0.4, -0.06, -0.02]} max={[-0.34, 0.0, 0.34]} mat={m.steelDark} edges={false} />
		<Block min={[0.34, -0.06, -0.02]} max={[0.4, 0.0, 0.34]} mat={m.steelDark} edges={false} />
	</group>
);

/** Lumpy blob: icosphere with seeded low-frequency displacement, flattened underside. */
const blobGeo = (r: number, seed: number, detail = 2, lump = 0.16, flatBottom = 0.55) => {
	const g = new THREE.IcosahedronGeometry(r, detail);
	const rnd = mulberry32(seed);
	const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
	const p = g.getAttribute('position');
	const v = new THREE.Vector3();
	for (let i = 0; i < p.count; i++) {
		v.fromBufferAttribute(p, i);
		const n = v.clone().normalize();
		const d =
			1 +
			lump * (Math.sin(n.x * 3.1 + ph[0]) * Math.sin(n.y * 2.7 + ph[1]) + 0.6 * Math.sin(n.z * 4.3 + ph[2]) * Math.cos(n.x * 2.2 + ph[3]));
		v.multiplyScalar(d);
		if (v.y < -r * flatBottom) v.y = -r * flatBottom + (v.y + r * flatBottom) * 0.25;
		p.setXYZ(i, v.x, v.y, v.z);
	}
	g.computeVertexNormals();
	return g;
};



const {x0, x1, z0, wallT: T, wallTop: WT, slab: SLAB} = HOUSE;
const FL = SLAB + HOUSE.keramik; // finished floor
const TAN = Math.tan(ROOF.pitch);
const TIE = WT + 0.12; // top of the truss tie beam
/** Top of the kuda-kuda top chord. */
const yc = (x: number) => TIE + (x1 - Math.abs(x)) * TAN;
const G_H = 0.12; // gording height
const U_H = 0.07; // usuk
const R_H = 0.03; // reng
const TILE = 0.06;
const EAVE = x1 + ROOF.over;
const ZB = z0 - 0.45; // roof back overhang
export const ROOF_TOP = (x: number) => yc(x) + G_H + U_H + R_H + TILE;

// ---------------------------------------------------------------------------
// Prism helpers
// ---------------------------------------------------------------------------

const prismGeo = (pts: [number, number][], za: number, zb: number) => {
	const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
	const g = new THREE.ExtrudeGeometry(s, {depth: zb - za, bevelEnabled: false, curveSegments: 1});
	g.translate(0, 0, za);
	return worldUV(g, 1);
};

const P: React.FC<{pts: [number, number][]; za: number; zb: number; mat: THREE.Material; cap?: THREE.Material; edges?: boolean; lw?: number}> = ({
	pts,
	za,
	zb,
	mat,
	cap,
	edges = true,
	lw = 1.8,
}) => {
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const geo = useMemo(() => prismGeo(pts, za, zb), [JSON.stringify(pts), za, zb]);
	return (
		<mesh geometry={geo} material={[cap ?? mat, mat]} castShadow receiveShadow>
			{edges ? <Edges threshold={20} color={INK} lineWidth={lw} /> : null}
		</mesh>
	);
};

/** Rectangle around segment a→b with perpendicular thickness th (xy). */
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

/** Strip lying on the roof line: between |x| = ua..ub on side s, from yLine+off to +off+h. */
const onSlope = (s: number, ua: number, ub: number, off: number, h: number, line = yc): [number, number][] => {
	const a = s * ua;
	const b = s * ub;
	const pts: [number, number][] = [
		[a, line(a) + off],
		[b, line(b) + off],
		[b, line(b) + off + h],
		[a, line(a) + off + h],
	];
	return s > 0 ? pts : (pts.reverse() as [number, number][]);
};

/** Roof line extended past the walls (same slope). */
const yl = (x: number) => TIE + (x1 - Math.abs(x)) * TAN;

// ---------------------------------------------------------------------------
// Walls
// ---------------------------------------------------------------------------

/** Wall slab with openings. axis 'z': shape in (x, y), extruded z ∈ [at, at+depth].
 *  axis 'x': shape in (z, y), extruded x ∈ [at, at+depth]. */
const HoledWall: React.FC<{outer: [number, number][]; holes: [number, number][][]; axis: 'x' | 'z'; at: number; depth: number; mat: THREE.Material}> = ({
	outer,
	holes,
	axis,
	at,
	depth,
	mat,
}) => {
	const geo = useMemo(() => {
		const sh = new THREE.Shape(outer.map(([u, v]) => new THREE.Vector2(u, v)));
		for (const h of holes) sh.holes.push(new THREE.Path(h.map(([u, v]) => new THREE.Vector2(u, v))));
		const g = new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: false, curveSegments: 1});
		if (axis === 'z') g.translate(0, 0, at);
		else {
			// rotateY(-90°): local x (=z) → world z, local depth → world −x
			g.rotateY(-Math.PI / 2);
			g.translate(at + depth, 0, 0);
		}
		return worldUV(g, 1);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [JSON.stringify(outer), JSON.stringify(holes), axis, at, depth]);
	return (
		<mesh geometry={geo} material={mat} castShadow receiveShadow>
			<Edges threshold={20} color={INK} lineWidth={2} />
		</mesh>
	);
};

export const DOOR = {z0: -2.4, z1: -1.4, y1: FL + 2.1};
export const WIN_R = {z0: -4.9, z1: -3.5, y0: 1.0, y1: 2.2};
export const WIN_B = {x0: 0.45, x1: 1.75, y0: 1.0, y1: 2.2};

const Walls: React.FC<{m: WM; wall: THREE.Material; accent: THREE.Material}> = ({m, wall, accent}) => {
	const sec = m.brickSection;
	const b = FL - 0.02;
	return (
		<group>
			{/* left wall (solid) */}
			<Block min={[x0, b, z0]} max={[x0 + T, WT, 0]} mat={wall} sectionMat={sec} />
			{/* right wall: front pier (sectioned) + one holed piece (no seams around the openings) */}
			<Block min={[x1 - T, b, DOOR.z1]} max={[x1, WT, 0]} mat={wall} sectionMat={sec} />
			<HoledWall
				outer={[
					[z0, b],
					[DOOR.z0, b],
					[DOOR.z0, DOOR.y1],
					[DOOR.z1, DOOR.y1],
					[DOOR.z1, WT],
					[z0, WT],
				]}
				holes={[[[WIN_R.z0, WIN_R.y0], [WIN_R.z1, WIN_R.y0], [WIN_R.z1, WIN_R.y1], [WIN_R.z0, WIN_R.y1]]]}
				axis="x"
				at={x1 - T}
				depth={T}
				mat={wall}
			/>
			{/* back wall with window */}
			<HoledWall
				outer={[
					[x0 + T, b],
					[x1 - T, b],
					[x1 - T, WT],
					[x0 + T, WT],
				]}
				holes={[[[WIN_B.x0, WIN_B.y0], [WIN_B.x1, WIN_B.y0], [WIN_B.x1, WIN_B.y1], [WIN_B.x0, WIN_B.y1]]]}
				axis="z"
				at={z0}
				depth={T}
				mat={wall}
			/>
			{/* accent paint on the inner back wall (left of the window) */}
			<Block min={[x0 + T, FL + 0.1, z0 + T]} max={[WIN_B.x0 - 0.12, WT - 0.06, z0 + T + 0.006]} mat={accent} edges={false} />
			{/* plint (skirting) inside */}
			<Block min={[x0 + T, FL, z0 + T]} max={[x1 - T, FL + 0.1, z0 + T + 0.012]} mat={m.white} edges={false} />
			<Block min={[x0 + T, FL, z0 + T]} max={[x0 + T + 0.012, FL + 0.1, 0]} mat={m.white} edges={false} />
			{/* back gable (brick, plastered) */}
			<P
				pts={[
					[x0, WT],
					[x1, WT],
					[0, yc(0)],
				]}
				za={z0}
				zb={z0 + T}
				mat={wall}
			/>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Animated layers (v2): every roof layer can be taken down / put back member by member
// ---------------------------------------------------------------------------

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Presence 0..1 of a member for a layer amount a (1 = all there). k = keep-order: k 0 leaves last. */
const pres = (a: number, k: number, n: number) => clamp01(a * n - k);
const smooth = (x: number) => x * x * (3 - 2 * x);

/** A member that is lifted off as it leaves (p 1 → 0) and lowered in as it comes back. */
const Lift: React.FC<{p: number; dy?: number; children: React.ReactNode}> = ({p, dy = 0.7, children}) =>
	p <= 0.002 ? null : <group position={[0, (1 - smooth(p)) * dy, 0]}>{children}</group>;

export const ROOF_LAYERS = ['none', 'genteng', 'reng', 'usuk', 'plafon', 'gording', 'kuda-kuda'] as const;
export type RoofLayer = (typeof ROOF_LAYERS)[number];

const timberTex = () => TEX.timber();
const gentengTex = () => TEX.genteng();
const HL = '#FFD23F';

type LayerMats = {
	kuda: THREE.MeshToonMaterial;
	kudaDark: THREE.MeshToonMaterial;
	gording: THREE.MeshToonMaterial;
	gordingCap: THREE.MeshToonMaterial;
	usuk: THREE.MeshToonMaterial;
	reng: THREE.MeshToonMaterial;
	genteng: THREE.MeshToonMaterial;
	gentengCap: THREE.MeshToonMaterial;
	gentengLip: THREE.MeshToonMaterial;
	plafon: THREE.MeshToonMaterial;
};

const mix = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k));

/** Per-instance material clones, recoloured every frame for rayap / highlight / x-ray. */
const useLayerMats = (m: WM, rayap: number, xray: number, hl: RoofLayer): LayerMats => {
	const base = useMemo(
		() => ({
			kuda: paint('#FFFFFF', timberTex, 2).clone(),
			kudaDark: paint('#9A7458', timberTex, 2).clone(),
			gording: paint('#FFFFFF', timberTex, 2).clone(),
			gordingCap: paint('#9A7458', timberTex, 2).clone(),
			usuk: paint('#FFFFFF', timberTex, 2).clone(),
			reng: paint('#9A7458', timberTex, 2).clone(),
			genteng: paint('#FFFFFF', gentengTex, 1).clone(),
			gentengCap: m.roofSection.clone(),
			gentengLip: paint('#C9C3BD', gentengTex, 1).clone(),
			plafon: m.white.clone(),
		}),
		[m],
	);
	const rot = (c: string, cRot: string) => mix(c, cRot, rayap);
	const hi = (layer: RoofLayer, c: THREE.Color) => (hl === layer ? c.lerp(new THREE.Color(HL), 0.85) : c);
	base.kuda.color.copy(hi('kuda-kuda', rot('#FFFFFF', '#C98266')));
	base.kudaDark.color.copy(hi('kuda-kuda', rot('#9A7458', '#7A3E2E')));
	base.gording.color.copy(hi('gording', rot('#FFFFFF', '#CF8C70')));
	base.gordingCap.color.copy(hi('gording', rot('#9A7458', '#7A3E2E')));
	base.usuk.color.copy(hi('usuk', rot('#FFFFFF', '#D49A80')));
	base.reng.color.copy(hi('reng', rot('#9A7458', '#82503C')));
	base.genteng.color.copy(hi('genteng', new THREE.Color('#FFFFFF')));
	base.gentengLip.color.copy(hi('genteng', new THREE.Color('#C9C3BD')));
	base.gentengCap.color.copy(hi('genteng', new THREE.Color('#7A3B27')));
	base.plafon.color.copy(hi('plafon', new THREE.Color('#F7F5F0')));
	// x-ray: the skin (genteng, reng, usuk) turns to glass so the rangka shows
	const op = 1 - 0.85 * clamp01(xray);
	for (const mat of [base.genteng, base.gentengCap, base.gentengLip, base.reng, base.usuk]) {
		mat.transparent = op < 0.999;
		mat.opacity = op;
		mat.depthWrite = op >= 0.999;
	}
	return base;
};

const TRUSS_Z = [-0.32, -2.2, -4.1, -5.95];
const GORDING_U = [0.12, 1.25, 2.38];
const TILE_ROW = 0.3;
/** Genteng courses per side, index 0 = the eave course (laid first, taken down last). */
const TILE_ROWS: [number, number][] = (() => {
	const out: [number, number][] = [];
	let ub = EAVE + 0.05;
	while (ub > 0.001) {
		const ua = Math.max(0, ub - TILE_ROW);
		out.push([ua, ub]);
		ub = ua;
	}
	return out;
})();
const USUK_Z = (() => {
	const out: number[] = [];
	for (let z = -0.06; z > ZB + 0.05; z -= 0.5) out.push(z);
	return out;
})();
/** Reng positions along the slope, eave first. */
const RENG_U = (() => {
	const out: number[] = [];
	for (let u = 0.12; u < EAVE - 0.05; u += 0.3) out.push(u);
	return out.reverse();
})();

/** Termite trails on the front kuda-kuda (drawn on its front face, grow with rayap). */
const TRAILS: V3[][] = (() => {
	const zf = TRUSS_Z[0] + 0.045;
	const rnd = mulberry32(31);
	const out: V3[][] = [];
	const along = (a: [number, number], b: [number, number], n: number, amp: number) => {
		const pts: V3[] = [];
		for (let i = 0; i <= n; i++) {
			const k = i / n;
			pts.push([a[0] + (b[0] - a[0]) * k + (rnd() - 0.5) * amp, a[1] + (b[1] - a[1]) * k + (rnd() - 0.5) * amp, zf]);
		}
		return pts;
	};
	// tie beam
	out.push(along([x0 + 0.1, WT + 0.05], [x0 + 1.6, WT + 0.08], 14, 0.05));
	out.push(along([x1 - 0.2, WT + 0.04], [x1 - 1.3, WT + 0.07], 11, 0.05));
	out.push(along([-0.6, WT + 0.06], [0.7, WT + 0.05], 12, 0.05));
	// rafters (top chord), from the wall up
	for (const s of [-1, 1]) {
		const xa = s * (x1 - 0.1);
		const xb = s * (x1 - 1.4);
		out.push(along([xa, yc(xa) - 0.07], [xb, yc(xb) - 0.07], 12, 0.045));
	}
	// king post
	out.push(along([0, TIE + 0.05], [0, TIE + 0.9], 9, 0.04));
	return out;
})();
const HOLES: V3[] = (() => {
	const zf = TRUSS_Z[0] + 0.046;
	const rnd = mulberry32(37);
	const out: V3[] = [];
	for (let i = 0; i < 18; i++) {
		const x = x0 + 0.2 + rnd() * (x1 - x0 - 0.4);
		out.push([x, WT + 0.02 + rnd() * 0.08, zf]);
	}
	return out;
})();

const Trails: React.FC<{k: number}> = ({k}) => (
	<>
		{TRAILS.map((pts, i) => {
			const kk = clamp01(k * 1.4 - i * 0.06);
			const pp = partial(pts, kk);
			return pp.length > 1 ? <Line key={i} points={pp} color="#4A1E12" lineWidth={2.4} /> : null;
		})}
		{HOLES.map((p, i) =>
			k > 0.25 + (i / HOLES.length) * 0.6 ? (
				<mesh key={`h${i}`} position={p}>
					<circleGeometry args={[0.012 + (i % 3) * 0.006, 10]} />
					<meshBasicMaterial color="#2A120A" />
				</mesh>
			) : null,
		)}
	</>
);

type RoofProps = {
	m: WM;
	mats: LayerMats;
	genteng: number;
	reng: number;
	usuk: number;
	gording: number;
	kudaKuda: number;
	plafon: number;
	listplang: number;
	rayap: number;
};

const Roof: React.FC<RoofProps> = ({m, mats, genteng, reng, usuk, gording, kudaKuda, plafon, listplang, rayap}) => {
	const nT = TILE_ROWS.length;
	const topRow = pres(genteng, nT - 1, nT);
	return (
		<group>
			{/* kuda-kuda: the front one leaves first */}
			{TRUSS_Z.map((z, i) => (
				<Lift key={z} p={pres(kudaKuda, TRUSS_Z.length - 1 - i, TRUSS_Z.length)} dy={1.2}>
					<P pts={stick([x0 - 0.05, WT + 0.06], [x1 + 0.05, WT + 0.06], 0.12)} za={z - 0.04} zb={z + 0.04} mat={mats.kuda} />
					{[-1, 1].map((s) => (
						<P key={s} pts={onSlope(s, 0, x1 + 0.05, -0.13, 0.13)} za={z - 0.04} zb={z + 0.04} mat={mats.kuda} />
					))}
					<P pts={stick([0, TIE - 0.04], [0, yc(0) - 0.05], 0.1)} za={z - 0.04} zb={z + 0.04} mat={mats.kuda} />
					{[-1, 1].map((s) => (
						<P key={`s${s}`} pts={stick([0, TIE + 0.25], [s * 1.3, yc(1.3) - 0.1], 0.08)} za={z - 0.035} zb={z + 0.035} mat={mats.kuda} />
					))}
					{i === 0 && rayap > 0.01 ? <Trails k={rayap} /> : null}
				</Lift>
			))}
			{/* gording (lower first to stay) + nok (leaves first) */}
			{[-1, 1].flatMap((s) =>
				GORDING_U.map((u, j) => (
					<Lift key={`${s}${u}`} p={pres(gording, GORDING_U.length - 1 - j, GORDING_U.length + 1)}>
						<P pts={onSlope(s, u - 0.05, u + 0.05, 0, G_H)} za={ZB + 0.1} zb={-0.02} mat={mats.gording} cap={mats.gordingCap} />
					</Lift>
				)),
			)}
			<Lift p={pres(gording, GORDING_U.length, GORDING_U.length + 1)}>
				<P pts={stick([0, yc(0) - 0.02], [0, yc(0) + 0.14], 0.08)} za={ZB} zb={0} mat={mats.gording} cap={mats.gordingCap} />
			</Lift>
			{/* usuk: the front ones leave first */}
			{[-1, 1].flatMap((s) =>
				USUK_Z.map((z, i) => (
					<Lift key={`${s}${z}`} p={pres(usuk, USUK_Z.length - 1 - i, USUK_Z.length)}>
						<P pts={onSlope(s, 0.02, EAVE, G_H, U_H, yl)} za={z - 0.025} zb={z + 0.025} mat={mats.usuk} edges={z > -1.2} lw={1.4} />
					</Lift>
				)),
			)}
			{/* reng: eave first in, ridge first out */}
			{[-1, 1].flatMap((s) =>
				RENG_U.map((u, k) => (
					<Lift key={`${s}${u}`} p={pres(reng, k, RENG_U.length)} dy={0.5}>
						<P pts={onSlope(s, u - 0.02, u + 0.02, G_H + U_H, R_H, yl)} za={ZB} zb={0} mat={mats.reng} lw={1.2} />
					</Lift>
				)),
			)}
			{/* genteng courses: eave first in, ridge first out */}
			{[-1, 1].flatMap((s) =>
				TILE_ROWS.map(([ua, ub], k) => (
					<Lift key={`${s}${k}`} p={pres(genteng, k, nT)} dy={0.45}>
						<P pts={onSlope(s, ua, ub, G_H + U_H + R_H, TILE, yl)} za={ZB - 0.05} zb={0} mat={mats.genteng} cap={mats.gentengCap} lw={1.6} />
						<P pts={onSlope(s, Math.max(ua, ub - 0.035), ub, G_H + U_H + R_H + TILE, 0.014, yl)} za={ZB - 0.05} zb={0} mat={mats.gentengLip} cap={mats.gentengCap} lw={1.1} />
					</Lift>
				)),
			)}
			{/* bubungan sits on the last course */}
			<Lift p={topRow} dy={0.45}>
				<mesh position={[0, ROOF_TOP(0) + 0.02, (ZB - 0.05) / 2]} rotation={[0, 0, Math.PI / 4]} material={m.ridge} castShadow>
					<boxGeometry args={[0.2, 0.2, -(ZB - 0.05)]} />
					<Edges threshold={15} color={INK} lineWidth={2} />
				</mesh>
			</Lift>
			{/* listplang + soffit */}
			<Lift p={listplang} dy={0.5}>
				{[-1, 1].map((s) => (
					<Block
						key={s}
						min={[s > 0 ? EAVE + 0.02 : -EAVE - 0.05, yl(EAVE) + G_H - 0.1, ZB - 0.06]}
						max={[s > 0 ? EAVE + 0.05 : -EAVE - 0.02, yl(EAVE) + G_H + U_H + R_H + TILE + 0.02, 0]}
						mat={m.listplang}
					/>
				))}
				{[-1, 1].map((s) => (
					<P key={`r${s}`} pts={onSlope(s, 0, EAVE + 0.05, G_H - 0.08, 0.32, yl)} za={ZB - 0.09} zb={ZB - 0.05} mat={m.listplang} />
				))}
				{[-1, 1].map((s) => (
					<Block key={`sf${s}`} min={[s > 0 ? x1 : -EAVE, WT + 0.02, ZB]} max={[s > 0 ? EAVE : x0, WT + 0.05, 0]} mat={m.white} edges />
				))}
			</Lift>
			<Plafon mat={mats.plafon} amount={plafon} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Plafon (gypsum panels): falls panel by panel, front first, as `plafon` goes 1 → 0
// ---------------------------------------------------------------------------

const PANELS: {min: V3; max: V3; k: number}[] = (() => {
	const xs = [x0 + T, -1.2, 0, 1.2, x1 - T];
	const zs = [0, -1.2, -2.4, -3.6, -4.8, z0 + T];
	const out: {min: V3; max: V3; k: number}[] = [];
	for (let j = 0; j < zs.length - 1; j++)
		for (let i = 0; i < xs.length - 1; i++) out.push({min: [xs[i], WT - 0.07, zs[j + 1]], max: [xs[i + 1], WT - 0.04, zs[j]], k: 0});
	// back panels stay longest
	const n = out.length;
	out.forEach((p, idx) => (p.k = n - 1 - idx));
	return out;
})();

const Plafon: React.FC<{mat: THREE.Material; amount: number}> = ({mat, amount}) => (
	<group>
		{PANELS.map((pn, i) => {
			const p = pres(amount, pn.k, PANELS.length);
			if (p <= 0.002) return null;
			const fall = 1 - smooth(p);
			const cx = (pn.min[0] + pn.max[0]) / 2;
			const cz = (pn.min[2] + pn.max[2]) / 2;
			return (
				<group key={i} position={[cx, -fall * (WT - 0.6), cz]} rotation={[fall * 0.5 * (i % 2 ? 1 : -1), 0, fall * 0.3]}>
					<Block min={[pn.min[0] - cx, pn.min[1], pn.min[2] - cz]} max={[pn.max[0] - cx, pn.max[1], pn.max[2] - cz]} mat={mat} sectionMat={mat} />
				</group>
			);
		})}
	</group>
);

// ---------------------------------------------------------------------------
// Interior (v2): the loose furniture can be carried out through the front door one piece at a time
// ---------------------------------------------------------------------------

/** Order the loose pieces leave in as `perabot` goes 0 → 1 (and come back in reverse). */
export const PERABOT = ['meja', 'kursi', 'sofa', 'meja-samping', 'tanaman'] as const;
export type Perabot = (typeof PERABOT)[number];
/** The `perabot` window [from, to] in which a piece is carried out. */
export const perabotWindow = (p: Perabot): [number, number] => {
	const i = PERABOT.indexOf(p);
	return [i / PERABOT.length, (i + 1) / PERABOT.length];
};
const HOME: Record<Perabot, [number, number]> = {
	meja: [-1.05, -3.85],
	kursi: [-1.9, -2.9],
	sofa: [-0.95, -5.5],
	'meja-samping': [1.85, -1.0],
	tanaman: [1.95, -5.45],
};
const DOOR_IN: [number, number] = [x1 - 0.45, (DOOR.z0 + DOOR.z1) / 2];
const DOOR_OUT: [number, number] = [x1 + 1.7, (DOOR.z0 + DOOR.z1) / 2];

/** Carries its children from home to the door and out into the yard (q 0 → 1); gone at 1. */
const Mover: React.FC<{p: Perabot; amount: number; children: React.ReactNode}> = ({p, amount, children}) => {
	const [a, b] = perabotWindow(p);
	const q = clamp01((amount - a) / (b - a));
	if (q >= 0.999) return null;
	const h = HOME[p];
	let x = h[0];
	let z = h[1];
	let y = 0;
	if (q > 0) {
		if (q < 0.6) {
			const k = smooth(q / 0.6);
			x = h[0] + (DOOR_IN[0] - h[0]) * k;
			z = h[1] + (DOOR_IN[1] - h[1]) * k;
		} else {
			const k = smooth((q - 0.6) / 0.4);
			x = DOOR_IN[0] + (DOOR_OUT[0] - DOOR_IN[0]) * k;
			z = DOOR_IN[1];
			y = -FL * k;
		}
		y += 0.12 * Math.sin(Math.min(1, q * 1.2) * Math.PI); // carried a little off the floor
	}
	return <group position={[x - h[0], y, z - h[1]]}>{children}</group>;
};

const Furniture: React.FC<{m: WM; perabot: number; terpal: number}> = ({m, perabot, terpal}) => {
	const sofa = m.fabricTeal;
	const chair = m.fabricRust;
	const zb = z0 + T;
	const leaf = useMemo(() => [blobGeo(0.28, 5, 1, 0.2, 0.3), blobGeo(0.22, 6, 1, 0.2, 0.3)], []);
	const books = useMemo(() => {
		const rnd = mulberry32(8);
		const cols = ['#C8553D', '#2F6690', '#F2C14E', '#5C946E', '#8E5572', '#E8E1D3'];
		const out: {min: V3; max: V3; mat: THREE.Material}[] = [];
		for (const y of [FL + 0.45, FL + 0.9, FL + 1.35]) {
			let z = -4.85;
			while (z < -4.1) {
				const w = 0.04 + rnd() * 0.04;
				const h = 0.24 + rnd() * 0.12;
				out.push({min: [x0 + T + 0.04, y, z], max: [x0 + T + 0.26, y + h, z + w], mat: paint(cols[Math.floor(rnd() * cols.length)])});
				z += w + 0.006;
			}
		}
		return out;
	}, []);
	const tarp = paint('#2F6FB5');
	const tarpDark = paint('#25588F');
	const tk = smooth(clamp01(terpal));
	return (
		<group>
			{/* rug stays */}
			<Block min={[-2.0, FL, -4.7]} max={[0.7, FL + 0.012, -2.5]} mat={m.rug} />
			{/* coffee table + cup + vase */}
			<Mover p="meja" amount={perabot}>
				<Block min={[-1.55, FL + 0.38, -4.15]} max={[-0.55, FL + 0.43, -3.55]} mat={m.timber} uvScale={2} />
				{[-1.5, -0.6].flatMap((x) => [-4.1, -3.6].map((z) => <Block key={`${x}${z}`} min={[x - 0.025, FL, z - 0.025]} max={[x + 0.025, FL + 0.38, z + 0.025]} mat={m.timberDark} edges={false} />))}
				<mesh position={[-1.25, FL + 0.5, -3.85]} material={m.white} castShadow>
					<cylinderGeometry args={[0.04, 0.035, 0.1, 14]} />
					<Outlines thickness={0.006} color={INK} />
				</mesh>
				<mesh position={[-0.8, FL + 0.53, -3.85]} material={m.pot} castShadow>
					<cylinderGeometry args={[0.05, 0.04, 0.16, 14]} />
					<Outlines thickness={0.006} color={INK} />
				</mesh>
				<mesh position={[-0.8, FL + 0.66, -3.85]} material={m.flowerYellow}>
					<icosahedronGeometry args={[0.06, 0]} />
				</mesh>
			</Mover>
			{/* sofa against the back wall */}
			<Mover p="sofa" amount={perabot}>
				<Block min={[-1.95, FL + 0.08, zb + 0.02]} max={[0.05, FL + 0.44, zb + 0.86]} mat={sofa} />
				<Block min={[-1.95, FL + 0.44, zb + 0.02]} max={[0.05, FL + 0.98, zb + 0.24]} mat={sofa} />
				<Block min={[-1.95, FL + 0.44, zb + 0.02]} max={[-1.77, FL + 0.7, zb + 0.86]} mat={sofa} />
				<Block min={[-0.13, FL + 0.44, zb + 0.02]} max={[0.05, FL + 0.7, zb + 0.86]} mat={sofa} />
				{[-1.77, -0.95].map((x) => (
					<Block key={x} min={[x, FL + 0.44, zb + 0.24]} max={[x + 0.82, FL + 0.55, zb + 0.84]} mat={sofa} />
				))}
				<Block min={[-1.6, FL + 0.55, zb + 0.24]} max={[-1.25, FL + 0.86, zb + 0.34]} mat={m.flowerYellow} />
				<Block min={[-0.5, FL + 0.55, zb + 0.24]} max={[-0.18, FL + 0.84, zb + 0.34]} mat={chair} />
				{[-1.9, 0].flatMap((x) => [zb + 0.07, zb + 0.8].map((z) => <Block key={`${x}${z}`} min={[x - 0.02, FL, z - 0.02]} max={[x + 0.02, FL + 0.08, z + 0.02]} mat={m.black} edges={false} />))}
			</Mover>
			{/* armchair near the left wall, facing +x */}
			<Mover p="kursi" amount={perabot}>
				<Block min={[-2.28, FL + 0.08, -3.3]} max={[-1.55, FL + 0.44, -2.55]} mat={chair} />
				<Block min={[-2.3, FL + 0.44, -3.3]} max={[-2.1, FL + 0.95, -2.55]} mat={chair} />
				<Block min={[-2.3, FL + 0.44, -3.3]} max={[-1.55, FL + 0.66, -3.14]} mat={chair} />
				<Block min={[-2.3, FL + 0.44, -2.71]} max={[-1.55, FL + 0.66, -2.55]} mat={chair} />
			</Mover>
			{/* bookshelf on the left wall (heavy: stays, covered by the terpal) */}
			<Block min={[x0 + T, FL, -4.95]} max={[x0 + T + 0.32, FL + 1.85, -4.05]} mat={m.timberDark} />
			{[FL + 0.42, FL + 0.87, FL + 1.32].map((y) => (
				<Block key={y} min={[x0 + T + 0.3, y, -4.92]} max={[x0 + T + 0.325, y + 0.025, -4.08]} mat={m.timber} edges={false} />
			))}
			{books.map((b, i) => (
				<Block key={i} min={b.min} max={b.max} mat={b.mat} edges={false} />
			))}
			{tk > 0.002 ? (
				<group>
					{/* terpal drops over the shelf from the top */}
					<Block min={[x0 + T + 0.005, FL + 1.93 - 1.93 * tk, -5.0]} max={[x0 + T + 0.4, FL + 1.93, -4.0]} mat={tarp} />
					<Block min={[x0 + T + 0.4, FL + 1.93 - 1.93 * tk, -4.7]} max={[x0 + T + 0.405, FL + 1.93 - 0.05, -4.66]} mat={tarpDark} edges={false} />
					<Block min={[x0 + T + 0.4, FL + 1.93 - 1.93 * tk, -4.35]} max={[x0 + T + 0.405, FL + 1.93 - 0.05, -4.31]} mat={tarpDark} edges={false} />
				</group>
			) : null}
			{/* picture above the sofa */}
			<Block min={[-1.45, 1.55, zb]} max={[-0.45, 2.2, zb + 0.03]} mat={m.frameBrown} />
			<Block min={[-1.39, 1.61, zb + 0.03]} max={[-0.51, 2.14, zb + 0.035]} mat={paint('#9CC6D9')} edges={false} />
			<P
				pts={[
					[-1.39, 1.61],
					[-0.51, 1.61],
					[-0.51, 1.8],
					[-0.8, 1.98],
					[-1.0, 1.84],
					[-1.2, 1.95],
					[-1.39, 1.78],
				]}
				za={zb + 0.035}
				zb={zb + 0.04}
				mat={paint('#6E9A5A')}
				edges={false}
			/>
			{/* wall clock (left wall) */}
			<group position={[x0 + T + 0.02, 2.35, -2.0]} rotation={[0, 0, Math.PI / 2]}>
				<mesh material={m.white}>
					<cylinderGeometry args={[0.17, 0.17, 0.04, 28]} />
					<Outlines thickness={0.008} color={INK} />
				</mesh>
			</group>
			<Line
				points={[
					[x0 + T + 0.045, 2.35, -2.0],
					[x0 + T + 0.045, 2.45, -2.0],
				]}
				color={INK}
				lineWidth={2}
			/>
			<Line
				points={[
					[x0 + T + 0.045, 2.35, -2.0],
					[x0 + T + 0.045, 2.35, -1.92],
				]}
				color={INK}
				lineWidth={2}
			/>
			{/* curtains + rod at the back window */}
			<Block min={[WIN_B.x0 - 0.28, 0.85, zb + 0.06]} max={[WIN_B.x0 - 0.02, 2.4, zb + 0.1]} mat={m.fabricRust} />
			<Block min={[WIN_B.x1 + 0.02, 0.85, zb + 0.06]} max={[WIN_B.x1 + 0.28, 2.4, zb + 0.1]} mat={m.fabricRust} />
			<Block min={[WIN_B.x0 - 0.35, 2.42, zb + 0.06]} max={[WIN_B.x1 + 0.35, 2.45, zb + 0.09]} mat={m.black} edges={false} />
			{/* potted plant in the corner */}
			<Mover p="tanaman" amount={perabot}>
				<group position={[1.95, FL, -5.45]}>
					<mesh position={[0, 0.2, 0]} material={m.pot} castShadow>
						<cylinderGeometry args={[0.2, 0.15, 0.4, 16]} />
						<Outlines thickness={0.008} color={INK} />
					</mesh>
					<mesh geometry={leaf[0]} position={[0, 0.72, 0]} material={m.leaf1} castShadow>
						<Outlines thickness={0.01} color={INK} />
					</mesh>
					<mesh geometry={leaf[1]} position={[0.1, 0.98, 0.06]} material={m.leaf2} castShadow>
						<Outlines thickness={0.01} color={INK} />
					</mesh>
				</group>
			</Mover>
			{/* side table + floor lamp near the front-right */}
			<Mover p="meja-samping" amount={perabot}>
				<Block min={[1.55, FL, -1.25]} max={[2.15, FL + 0.55, -0.75]} mat={m.timber} uvScale={2} />
				<mesh position={[1.85, FL + 0.68, -1.0]} material={m.lamp} castShadow>
					<cylinderGeometry args={[0.08, 0.13, 0.18, 16, 1, true]} />
					<Outlines thickness={0.006} color={INK} />
				</mesh>
			</Mover>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Ceiling lamp (hangs at LAMP_ANCHOR)
// ---------------------------------------------------------------------------

export const LAMPU = ['none', 'mati', 'nyala'] as const;
export type Lampu = (typeof LAMPU)[number];

const CeilingLamp: React.FC<{m: WM; state: Lampu}> = ({m, state}) => {
	if (state === 'none') return null;
	const [x, y, z] = [0.15, WT - 0.07, -3.2];
	const on = state === 'nyala';
	return (
		<group position={[x, y, z]}>
			<mesh position={[0, -0.015, 0]} material={m.white}>
				<cylinderGeometry args={[0.07, 0.07, 0.03, 18]} />
				<Outlines thickness={0.006} color={INK} />
			</mesh>
			<mesh position={[0, -0.08, 0]}>
				<sphereGeometry args={[0.055, 16, 12]} />
				{on ? <meshBasicMaterial color="#FFF1B8" /> : <meshToonMaterial color="#E8E6E0" />}
				<Outlines thickness={0.006} color={INK} />
			</mesh>
			{on ? (
				<mesh position={[0, -0.08, 0]}>
					<sphereGeometry args={[0.16, 16, 12]} />
					<meshBasicMaterial color="#FFE58A" transparent opacity={0.25} depthWrite={false} />
				</mesh>
			) : null}
			{on ? <pointLight position={[0, -0.12, 0]} intensity={1.2} distance={4} color="#FFE7A8" /> : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Exterior details on the right wall (v2: the door swings open, MCB box with a lever)
// ---------------------------------------------------------------------------

const Exterior: React.FC<{m: WM; pintu: number; mcb: number}> = ({m, pintu, mcb}) => {
	const w = DOOR.z1 - DOOR.z0;
	const swing = smooth(clamp01(pintu)) * 1.7;
	return (
		<group>
			{/* door (hinged at the front jamb, opens outwards) + step */}
			<group position={[x1, FL - 0.02, (DOOR.z0 + DOOR.z1) / 2]} rotation={[0, Math.PI / 2, 0]}>
				<group position={[-w / 2, 0, 0]} rotation={[0, -swing, 0]}>
					<group position={[w / 2, 0, 0]}>
						<Door m={m} w={w} />
					</group>
				</group>
			</group>
			<Block min={[x1, 0, DOOR.z0 - 0.15]} max={[x1 + 0.55, FL - 0.02, DOOR.z1 + 0.15]} mat={m.keramik} />
			{/* window with teralis */}
			<group position={[x1, 0, (WIN_R.z0 + WIN_R.z1) / 2]} rotation={[0, Math.PI / 2, 0]}>
				<Window m={m} w={WIN_R.z1 - WIN_R.z0} h={WIN_R.y1 - WIN_R.y0} y={WIN_R.y0} teralis />
			</group>
			{/* back window frame (seen from inside) */}
			<group position={[(WIN_B.x0 + WIN_B.x1) / 2, 0, z0 + T]}>
				<Window m={m} w={WIN_B.x1 - WIN_B.x0} h={WIN_B.y1 - WIN_B.y0} y={WIN_B.y0} sill={false} />
			</group>
			{/* AC outdoor unit on brackets */}
			<group position={[x1, 0.55, -5.35]} rotation={[0, Math.PI / 2, 0]}>
				<ACUnit m={m} />
			</group>
			{/* kWh meter box */}
			<Block min={[x1, 1.45, -0.95]} max={[x1 + 0.12, 1.85, -0.65]} mat={m.white} />
			<Block min={[x1 + 0.12, 1.6, -0.9]} max={[x1 + 0.125, 1.78, -0.7]} mat={m.glassDark} edges={false} />
			{/* MCB box beside it: lever up = on */}
			<Block min={[x1, 1.5, -0.6]} max={[x1 + 0.09, 1.76, -0.4]} mat={m.white} />
			<Block min={[x1 + 0.09, 1.58, -0.56]} max={[x1 + 0.095, 1.7, -0.44]} mat={m.black} edges={false} />
			<Block
				min={[x1 + 0.095, 1.6 + 0.06 * clamp01(mcb), -0.53]}
				max={[x1 + 0.14, 1.63 + 0.06 * clamp01(mcb), -0.47]}
				mat={mcb > 0.5 ? paint('#2BB673') : paint('#E5383B')}
			/>
			{/* talang (downpipe) at the back corner */}
			<mesh position={[x1 + 0.07, 1.5, z0 + 0.12]} material={m.white} castShadow>
				<cylinderGeometry args={[0.035, 0.035, 3.0, 10]} />
				<Outlines thickness={0.008} color={INK} />
			</mesh>
			{/* plinth paint band (outside, right wall) */}
			<Block min={[x1, FL - 0.02, z0]} max={[x1 + 0.012, 0.45, DOOR.z0]} mat={paint('#8E8A82')} edges={false} />
			<Block min={[x1, FL - 0.02, DOOR.z1]} max={[x1 + 0.012, 0.45, 0]} mat={paint('#8E8A82')} edges={false} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Cracks (grow 0..1)
// ---------------------------------------------------------------------------

const zig = (a: V3, b: V3, n: number, amp: number, axis: 0 | 2, seed: number): V3[] => {
	const rnd = mulberry32(seed);
	const out: V3[] = [];
	for (let i = 0; i <= n; i++) {
		const k = i / n;
		const p: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
		if (i > 0 && i < n) {
			p[axis] += (rnd() - 0.5) * amp;
			p[1] += (rnd() - 0.5) * amp * 0.6;
		}
		out.push(p);
	}
	return out;
};

const partial = (pts: V3[], k: number): V3[] => {
	if (k <= 0) return [];
	const f = k * (pts.length - 1);
	const i = Math.floor(f);
	const out = pts.slice(0, i + 1);
	if (i < pts.length - 1) {
		const t = f - i;
		const a = pts[i];
		const b = pts[i + 1];
		out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
	}
	return out;
};

export const CRACKS: {pts: V3[]; at: number; w: number}[] = (() => {
	const xr = x1 + 0.006;
	const zs = 0.004;
	const zbIn = z0 + T + 0.008;
	return [
		// exterior right wall: from the window + door corners (classic diagonal settlement cracks)
		{pts: zig([xr, WIN_R.y0, WIN_R.z1], [xr, FL + 0.05, WIN_R.z1 + 0.95], 9, 0.12, 2, 1), at: 0, w: 3.2},
		{pts: zig([xr, WIN_R.y1 + 0.22, WIN_R.z0], [xr, WT - 0.02, WIN_R.z0 - 0.55], 6, 0.1, 2, 2), at: 0.1, w: 3},
		{pts: zig([xr, DOOR.y1, DOOR.z1], [xr, WT - 0.02, DOOR.z1 + 0.6], 6, 0.1, 2, 3), at: 0.2, w: 3},
		{pts: zig([xr, DOOR.y1, DOOR.z0], [xr, WIN_R.y1 + 0.1, WIN_R.z1 + 0.25], 6, 0.1, 2, 4), at: 0.35, w: 2.6},
		{pts: zig([xr, 0.6, -0.15], [xr, 1.9, -0.85], 8, 0.12, 2, 5), at: 0.3, w: 2.6},
		// section face of the right wall + slab
		{pts: zig([x1 - 0.07, WT - 0.05, zs], [x1 - 0.06, 1.2, zs], 8, 0.05, 0, 6), at: 0.25, w: 2.6},
		{pts: zig([1.2, SLAB, zs], [1.35, 0.01, zs], 3, 0.04, 0, 7), at: 0.15, w: 2.6},
		// inside: back wall from the window corner, floor tiles
		{pts: zig([WIN_B.x0, WIN_B.y0, zbIn], [WIN_B.x0 - 0.9, FL + 0.15, zbIn], 8, 0.12, 0, 8), at: 0.2, w: 2.6},
		{pts: zig([WIN_B.x1, WIN_B.y1 + 0.22, zbIn], [WIN_B.x1 + 0.5, WT - 0.08, zbIn], 5, 0.1, 0, 9), at: 0.3, w: 2.4},
		{pts: zig([1.25, FL + 0.004, -0.02], [1.55, FL + 0.004, -2.4], 10, 0.14, 0, 10).map(([x, y, z]): V3 => [x, y, z]), at: 0.1, w: 2.4},
	];
})();

const Cracks: React.FC<{k: number}> = ({k}) => (
	<>
		{CRACKS.map((c, i) => {
			const kk = Math.min(1, Math.max(0, (k - c.at) / (1 - c.at)));
			const pts = partial(c.pts, kk);
			return pts.length > 1 ? <Line key={i} points={pts} color="#141414" lineWidth={c.w} /> : null;
		})}
	</>
);

// ---------------------------------------------------------------------------
// House
// ---------------------------------------------------------------------------

/** The right way: sloof under the walls, kolom praktis at the corners, ring balok on top (all cut at z = 0). */
const Structure: React.FC<{m: WM}> = ({m}) => {
	const z = 0.003;
	const sec = m.section;
	return (
		<group>
			{/* sloof 15/20 under the walls */}
			<Block min={[x0, -0.2, z0]} max={[x0 + T, 0, z]} mat={m.concrete} sectionMat={sec} />
			<Block min={[x1 - T, -0.2, z0]} max={[x1, 0, z]} mat={m.concrete} sectionMat={sec} />
			<Block min={[x0 + T, -0.2, z0]} max={[x1 - T, 0, z0 + T]} mat={m.concrete} />
			{/* kolom praktis at the front corners (cut) */}
			<Block min={[x0 - 0.002, SLAB, -0.15]} max={[x0 + T + 0.002, WT - 0.15, z]} mat={m.concrete} sectionMat={sec} />
			<Block min={[x1 - T - 0.002, SLAB, -0.15]} max={[x1 + 0.002, WT - 0.15, z]} mat={m.concrete} sectionMat={sec} />
			{/* ring balok on the side walls + along the back wall */}
			<Block min={[x0 - 0.002, WT - 0.15, z0]} max={[x0 + T + 0.002, WT, z]} mat={m.concrete} sectionMat={sec} />
			<Block min={[x1 - T - 0.002, WT - 0.15, z0]} max={[x1 + 0.002, WT, z]} mat={m.concrete} sectionMat={sec} />
			<Block min={[x0 + T, WT - 0.15, z0 - 0.002]} max={[x1 - T, WT, z0 + T + 0.002]} mat={m.concrete} />
		</group>
	);
};

export type MainHouseProps = {
	m: WM;
	matrix: THREE.Matrix4;
	crack: number;
	good?: boolean;
	genteng?: number;
	reng?: number;
	usuk?: number;
	gording?: number;
	kudaKuda?: number;
	plafon?: number;
	listplang?: number;
	rayap?: number;
	xray?: number;
	highlight?: RoofLayer;
	perabot?: number;
	terpal?: number;
	pintu?: number;
	mcb?: number;
	lampu?: Lampu;
};

export const MainHouse: React.FC<MainHouseProps> = ({
	m,
	matrix,
	crack,
	good = false,
	genteng = 1,
	reng = 1,
	usuk = 1,
	gording = 1,
	kudaKuda = 1,
	plafon = 1,
	listplang = 1,
	rayap = 0,
	xray = 0,
	highlight = 'none',
	perabot = 0,
	terpal = 0,
	pintu = 0,
	mcb = 1,
	lampu = 'none',
}) => {
	const wall = wallPaint('#F4EDDF');
	const accent = wallPaint('#9DC3B9');
	const mats = useLayerMats(m, rayap, xray, highlight);
	return (
		<group matrixAutoUpdate={false} matrix={matrix}>
			{good ? <Structure m={m} /> : null}
			{/* slab + keramik straight on the soil */}
			<Block min={[x0, 0, z0]} max={[x1, SLAB, 0]} mat={m.concrete} sectionMat={m.section} uvScale={1} />
			<Block min={[x0 + T, SLAB, z0 + T]} max={[x1 - T, FL, 0]} mat={m.keramik} sectionMat={m.white} edges={false} />
			<Walls m={m} wall={wall} accent={accent} />
			<Roof
				m={m}
				mats={mats}
				genteng={genteng}
				reng={reng}
				usuk={usuk}
				gording={gording}
				kudaKuda={kudaKuda}
				plafon={plafon}
				listplang={listplang}
				rayap={rayap}
			/>
			<CeilingLamp m={m} state={lampu} />
			<Furniture m={m} perabot={perabot} terpal={terpal} />
			<Exterior m={m} pintu={pintu} mcb={mcb} />
			<Cracks k={crack} />
		</group>
	);
};

export const LAMP_ANCHOR: V3 = [0.15, WT - 0.07, -3.2];
/** Top of the wall / ring balok and the eave line, for parts that sit on this house (e.g. a new rangka). */
export const HOUSE_ROOF = {wallTop: WT, tie: TIE, eave: EAVE, back: ZB, gordingH: G_H, usukH: U_H, rengH: R_H, tile: TILE};
