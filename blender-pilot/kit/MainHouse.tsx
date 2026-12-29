/**
 * Our house, fully detailed and sectioned at z = 0: slab straight on the soil (no foundation),
 * plastered brick walls, keramik floor, plafon, wooden kuda-kuda + gording + usuk + reng under
 * the genteng, kusen windows / door, furniture. Built in house-local coordinates; the caller
 * applies the tilt/settlement matrix. Cracks grow with `crack` (0..1).
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Line, Outlines} from '@react-three/drei';
import {INK} from './lib/ToonMaterial';
import {type V3, worldUV} from './lib/geometry';
import {mulberry32} from './lib/textures';
import {Block} from './lib/primitives';
import {HOUSE, ROOF} from './layout';
import {type WM, paint, wallPaint} from './mats';
import {ACUnit, Door, Window} from './HouseKit';
import {blobGeo} from './Nature';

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
// Roof structure
// ---------------------------------------------------------------------------

const TRUSS_Z = [-0.32, -2.2, -4.1, -5.95];
const Roof: React.FC<{m: WM}> = ({m}) => {
	const wood = m.timber;
	const usukZ = useMemo(() => {
		const out: number[] = [];
		for (let z = -0.06; z > ZB + 0.05; z -= 0.5) out.push(z);
		return out;
	}, []);
	const rengU = useMemo(() => {
		const out: number[] = [];
		for (let u = 0.12; u < EAVE - 0.05; u += 0.3) out.push(u);
		return out;
	}, []);
	return (
		<group>
			{/* kuda-kuda */}
			{TRUSS_Z.map((z) => (
				<group key={z}>
					<P pts={stick([x0 - 0.05, WT + 0.06], [x1 + 0.05, WT + 0.06], 0.12)} za={z - 0.04} zb={z + 0.04} mat={wood} />
					{[-1, 1].map((s) => (
						<P key={s} pts={onSlope(s, 0, x1 + 0.05, -0.13, 0.13)} za={z - 0.04} zb={z + 0.04} mat={wood} />
					))}
					<P pts={stick([0, TIE - 0.04], [0, yc(0) - 0.05], 0.1)} za={z - 0.04} zb={z + 0.04} mat={wood} />
					{[-1, 1].map((s) => (
						<P key={`s${s}`} pts={stick([0, TIE + 0.25], [s * 1.3, yc(1.3) - 0.1], 0.08)} za={z - 0.035} zb={z + 0.035} mat={wood} />
					))}
				</group>
			))}
			{/* gording along z */}
			{[-1, 1].flatMap((s) =>
				[0.12, 1.25, 2.38].map((u) => <P key={`${s}${u}`} pts={onSlope(s, u - 0.05, u + 0.05, 0, G_H)} za={ZB + 0.1} zb={-0.02} mat={wood} cap={m.timberDark} />),
			)}
			{/* nok (ridge beam) */}
			<P pts={stick([0, yc(0) - 0.02], [0, yc(0) + 0.14], 0.08)} za={ZB} zb={0} mat={wood} cap={m.timberDark} />
			{/* usuk down the slope */}
			{[-1, 1].flatMap((s) =>
				usukZ.map((z) => <P key={`${s}${z}`} pts={onSlope(s, 0.02, EAVE, G_H, U_H, yl)} za={z - 0.025} zb={z + 0.025} mat={wood} edges={z > -1.2} lw={1.4} />),
			)}
			{/* reng along z */}
			{[-1, 1].flatMap((s) =>
				rengU.map((u) => <P key={`${s}${u}`} pts={onSlope(s, u - 0.02, u + 0.02, G_H + U_H, R_H, yl)} za={ZB} zb={0} mat={m.timberDark} lw={1.2} />),
			)}
			{/* genteng */}
			{[-1, 1].map((s) => (
				<P key={s} pts={onSlope(s, 0, EAVE + 0.05, G_H + U_H + R_H, TILE, yl)} za={ZB - 0.05} zb={0} mat={m.genteng} cap={m.roofSection} lw={2} />
			))}
			{/* bubungan */}
			<mesh position={[0, ROOF_TOP(0) + 0.02, (ZB - 0.05) / 2]} rotation={[0, 0, Math.PI / 4]} material={m.ridge} castShadow>
				<boxGeometry args={[0.2, 0.2, -(ZB - 0.05)]} />
				<Edges threshold={15} color={INK} lineWidth={2} />
			</mesh>
			{/* listplang: eaves + back rake */}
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
			{/* plafon (gypsum) */}
			<Block min={[x0 + T, WT - 0.07, z0 + T]} max={[x1 - T, WT - 0.04, 0]} mat={m.white} sectionMat={m.white} />
			{/* soffit under the eaves */}
			{[-1, 1].map((s) => (
				<Block key={`sf${s}`} min={[s > 0 ? x1 : -EAVE, WT + 0.02, ZB]} max={[s > 0 ? EAVE : x0, WT + 0.05, 0]} mat={m.white} edges />
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Interior
// ---------------------------------------------------------------------------

const Furniture: React.FC<{m: WM}> = ({m}) => {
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
	return (
		<group>
			{/* rug + coffee table */}
			<Block min={[-2.0, FL, -4.7]} max={[0.7, FL + 0.012, -2.5]} mat={m.rug} />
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
			{/* sofa against the back wall */}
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
			{/* armchair near the left wall, facing +x */}
			<Block min={[-2.28, FL + 0.08, -3.3]} max={[-1.55, FL + 0.44, -2.55]} mat={chair} />
			<Block min={[-2.3, FL + 0.44, -3.3]} max={[-2.1, FL + 0.95, -2.55]} mat={chair} />
			<Block min={[-2.3, FL + 0.44, -3.3]} max={[-1.55, FL + 0.66, -3.14]} mat={chair} />
			<Block min={[-2.3, FL + 0.44, -2.71]} max={[-1.55, FL + 0.66, -2.55]} mat={chair} />
			{/* bookshelf on the left wall */}
			<Block min={[x0 + T, FL, -4.95]} max={[x0 + T + 0.32, FL + 1.85, -4.05]} mat={m.timberDark} />
			{[FL + 0.42, FL + 0.87, FL + 1.32].map((y) => (
				<Block key={y} min={[x0 + T + 0.3, y, -4.92]} max={[x0 + T + 0.325, y + 0.025, -4.08]} mat={m.timber} edges={false} />
			))}
			{books.map((b, i) => (
				<Block key={i} min={b.min} max={b.max} mat={b.mat} edges={false} />
			))}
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
			{/* side table + floor lamp near the front-right */}
			<Block min={[1.55, FL, -1.25]} max={[2.15, FL + 0.55, -0.75]} mat={m.timber} uvScale={2} />
			<mesh position={[1.85, FL + 0.68, -1.0]} material={m.lamp} castShadow>
				<cylinderGeometry args={[0.08, 0.13, 0.18, 16, 1, true]} />
				<Outlines thickness={0.006} color={INK} />
			</mesh>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Exterior details on the right wall
// ---------------------------------------------------------------------------

const Exterior: React.FC<{m: WM}> = ({m}) => (
	<group>
		{/* door + step */}
		<group position={[x1, FL - 0.02, (DOOR.z0 + DOOR.z1) / 2]} rotation={[0, Math.PI / 2, 0]}>
			<Door m={m} w={DOOR.z1 - DOOR.z0} />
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
			{/* ring balok */}
			<Block min={[x0 - 0.002, WT - 0.15, z0]} max={[x0 + T + 0.002, WT, z]} mat={m.concrete} sectionMat={sec} />
			<Block min={[x1 - T - 0.002, WT - 0.15, z0]} max={[x1 + 0.002, WT, z]} mat={m.concrete} sectionMat={sec} />
		</group>
	);
};

export const MainHouse: React.FC<{m: WM; matrix: THREE.Matrix4; crack: number; good?: boolean}> = ({m, matrix, crack, good = false}) => {
	const wall = wallPaint('#F4EDDF');
	const accent = wallPaint('#9DC3B9');
	return (
		<group matrixAutoUpdate={false} matrix={matrix}>
			{good ? <Structure m={m} /> : null}
			{/* slab + keramik straight on the soil */}
			<Block min={[x0, 0, z0]} max={[x1, SLAB, 0]} mat={m.concrete} sectionMat={m.section} uvScale={1} />
			<Block min={[x0 + T, SLAB, z0 + T]} max={[x1 - T, FL, 0]} mat={m.keramik} sectionMat={m.white} edges={false} />
			<Walls m={m} wall={wall} accent={accent} />
			<Roof m={m} />
			<Furniture m={m} />
			<Exterior m={m} />
			<Cracks k={crack} />
		</group>
	);
};

export const LAMP_ANCHOR: V3 = [0.15, WT - 0.07, -3.2];
