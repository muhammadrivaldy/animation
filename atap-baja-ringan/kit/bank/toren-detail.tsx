// from animation-bank: toren-detail v2 — do not edit here; update it in the bank (update_asset)
/**
 * Detailed toren air (rooftop water tank) on a steel stand, local space, ground at y = 0.
 *  - tank: ~1000 L roto-moulded body with corrugation ribs, rounded base, domed shoulder, screw lid with vent
 *  - wall: 3 layers (colour / black anti-lumut / white food-grade), visible on the cutaway faces
 *  - inside (prop `cutaway`): water up to `level`, float valve (pelampung) whose arm follows the water,
 *    inflow stream with ripples (prop `inflow`, animated with t)
 *  - pipes: inlet riser into the lid dome, overflow spout, outlet with stop kran (prop `valve`)
 *  - stand: 4 hollow-section legs with base plates, ring beams, X-bracing, ladder at the back, platform
 * The cutaway wedge is centred on +z (up to +/-50 deg); the sticker sits just right of it (52..104 deg),
 * so a front-right camera sees both the inside and the label.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Outlines} from '@react-three/drei';
import {INK} from '../lib/ToonMaterial';
import {type V3} from '../lib/geometry';
import {Block} from '../lib/primitives';
import {barGeo} from '../lib/rebar';
import {type WM, paint} from '../mats';

const DEG = Math.PI / 180;
const T_LAYER = 0.01; // each wall layer (drawn thick for legibility)
const WALL = 3 * T_LAYER;
const WALL_TOP = 1.1; // top of the straight wall (tank local)
const CUT_CENTER = 0;
const CUT_MAX = 100 * DEG;
const PIPE_R = 0.02;
const polar = (phi: number, r: number, y: number): V3 => [r * Math.sin(phi), y, r * Math.cos(phi)];

// ---------------------------------------------------------------------------
// Tank profile (r, y) from the bottom centre up to the neck, with outward normals
// ---------------------------------------------------------------------------

const RIBS = [0.2, 0.32, 0.92, 1.02]; // label band stays smooth between 0.4 and 0.85
const ribs = (y: number) =>
	RIBS.reduce((s, c) => {
		const d = Math.abs(y - c);
		return d < 0.03 ? s + 0.016 * 0.5 * (1 + Math.cos((Math.PI * d) / 0.03)) : s;
	}, 0);

const buildProfile = () => {
	const p: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(0.25, 0), new THREE.Vector2(0.49, 0)];
	for (let i = 1; i <= 6; i++) {
		const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
		p.push(new THREE.Vector2(0.49 + 0.05 * Math.cos(a), 0.05 + 0.05 * Math.sin(a)));
	}
	for (let y = 0.06; y < WALL_TOP - 0.001; y += 0.01) p.push(new THREE.Vector2(0.54 + ribs(y), y));
	const shoulder = new THREE.CubicBezierCurve(new THREE.Vector2(0.54, WALL_TOP), new THREE.Vector2(0.54, 1.23), new THREE.Vector2(0.36, 1.3), new THREE.Vector2(0.22, 1.3));
	shoulder.getPoints(18).forEach((v) => p.push(v));
	p.push(new THREE.Vector2(0.2, 1.3), new THREE.Vector2(0.2, 1.335), new THREE.Vector2(0.2, 1.37));
	// outward normals (segment (dr, dy) -> (dy, -dr)), averaged at the joints
	const segN = p.slice(1).map((b, i) => new THREE.Vector2(b.y - p[i].y, -(b.x - p[i].x)).normalize());
	const n = p.map((_, i) => (i === 0 ? segN[0] : i === p.length - 1 ? segN[i - 1] : segN[i - 1].clone().add(segN[i]).normalize()));
	return {p, n};
};
const PROFILE = buildProfile();
/** Profile offset along its normal: d > 0 outwards, d < 0 into the wall. */
const off = (d: number) => PROFILE.p.map((v, i) => new THREE.Vector2(Math.max(0, v.x + PROFILE.n[i].x * d), v.y + PROFILE.n[i].y * d));

/** Inner radius of the straight wall at height y (water surface). */
const innerR = (y: number) => {
	const pts = off(-WALL);
	for (let i = 1; i < pts.length; i++)
		if (pts[i].y >= y) {
			const a = pts[i - 1];
			const b = pts[i];
			const k = b.y === a.y ? 1 : (y - a.y) / (b.y - a.y);
			return a.x + (b.x - a.x) * k;
		}
	return pts[pts.length - 1].x;
};

const lathe = (pts: THREE.Vector2[], phiStart: number, phiLength: number) =>
	new THREE.LatheGeometry(pts, Math.max(8, Math.round((64 * phiLength) / (2 * Math.PI))), phiStart, phiLength);

const capGeo = (outline: THREE.Vector2[]) => new THREE.ShapeGeometry(new THREE.Shape(outline));
const ring = (a: THREE.Vector2[], b: THREE.Vector2[]) => [...a, ...b.slice().reverse()];

// ---------------------------------------------------------------------------
// Small parts
// ---------------------------------------------------------------------------

/** Box beam between two points (w x t section). */
const Strut: React.FC<{a: V3; b: V3; w: number; t?: number; mat: THREE.Material}> = ({a, b, w, t, mat}) => {
	const A = new THREE.Vector3(...a);
	const B = new THREE.Vector3(...b);
	const dir = B.clone().sub(A);
	const len = dir.length();
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
	return (
		<mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q} material={mat} castShadow>
			<boxGeometry args={[w, len, t ?? w]} />
			<Edges threshold={15} color={INK} lineWidth={1.2} />
		</mesh>
	);
};

/** Pipe socket / tank adaptor: short fat cylinder at p along dir. */
const Collar: React.FC<{p: V3; dir: V3; mat: THREE.Material; len?: number; r?: number}> = ({p, dir, mat, len = 0.045, r = PIPE_R * 1.45}) => {
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
	return (
		<mesh position={p} quaternion={q} material={mat} castShadow>
			<cylinderGeometry args={[r, r, len, 18]} />
			<Edges threshold={30} color={INK} lineWidth={1.2} />
		</mesh>
	);
};

const Pipe: React.FC<{pts: V3[]; mat: THREE.Material}> = ({pts, mat}) => {
	const geo = useMemo(() => barGeo(pts, PIPE_R, 0.06), [JSON.stringify(pts)]); // eslint-disable-line react-hooks/exhaustive-deps
	return (
		<mesh geometry={geo} material={mat} castShadow>
			<Outlines thickness={0.004} color={INK} />
		</mesh>
	);
};

const labelTexture = () => {
	const c = document.createElement('canvas');
	c.width = 1024;
	c.height = 512;
	const g = c.getContext('2d')!;
	g.fillStyle = '#F6F3EC';
	const rr = (x: number, y: number, w: number, h: number, r: number) => {
		g.beginPath();
		g.moveTo(x + r, y);
		g.arcTo(x + w, y, x + w, y + h, r);
		g.arcTo(x + w, y + h, x, y + h, r);
		g.arcTo(x, y + h, x, y, r);
		g.arcTo(x, y, x + w, y, r);
		g.closePath();
	};
	rr(8, 8, 1008, 496, 48);
	g.fill();
	g.lineWidth = 10;
	g.strokeStyle = '#1E1E1E';
	g.stroke();
	// waves
	g.fillStyle = '#3E7CC0';
	g.beginPath();
	g.moveTo(8, 380);
	for (let x = 8; x <= 1016; x += 8) g.lineTo(x, 380 + Math.sin(x / 60) * 18);
	g.lineTo(1016, 456);
	g.quadraticCurveTo(1016, 504, 968, 504);
	g.lineTo(56, 504);
	g.quadraticCurveTo(8, 504, 8, 456);
	g.closePath();
	g.fill();
	// drop
	g.fillStyle = '#3E7CC0';
	g.beginPath();
	g.moveTo(130, 70);
	g.bezierCurveTo(190, 150, 210, 200, 210, 235);
	g.arc(130, 235, 80, 0, Math.PI);
	g.bezierCurveTo(50, 200, 70, 150, 130, 70);
	g.fill();
	g.fillStyle = '#1E1E1E';
	g.font = 'bold 120px "DejaVu Sans", sans-serif';
	g.fillText('1050 L', 260, 210);
	g.font = 'bold 52px "DejaVu Sans", sans-serif';
	g.fillText('TANDON AIR', 266, 290);
	g.font = '36px "DejaVu Sans", sans-serif';
	g.fillText('3 lapis · anti lumut', 266, 345);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};

// ---------------------------------------------------------------------------
// Toren
// ---------------------------------------------------------------------------

export const TorenDetail: React.FC<{
	m: WM;
	t?: number;
	color?: string;
	level?: number;
	cutaway?: number;
	inflow?: number;
	valve?: number;
	standHeight?: number;
	label?: boolean;
}> = ({m, t = 0, color = '#E98A3B', level = 0.7, cutaway = 0, inflow = 0, valve = 1, standHeight = 2.6, label = true}) => {
	const H = standHeight >= 0.3 ? standHeight : 0;
	const baseY = H + 0.06; // tank underside sits on the platform

	const mats = useMemo(() => {
		const ds = {side: THREE.DoubleSide};
		return {
			shell: paint(color, undefined, 1, ds),
			lid: paint(color),
			black: paint('#26282B', undefined, 1, ds),
			inner: paint('#EFE9DC', undefined, 1, ds),
			ink: new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide}),
			water: paint('#4FA3D9', undefined, 1, ds),
			pvc: paint('#DCD9D2'),
			brass: paint('#C9A227'),
			handle: paint('#D7263D'),
			float: paint('#F2F2EE'),
			stream: new THREE.MeshBasicMaterial({color: '#A9DBF5', transparent: true, opacity: 0.9, depthWrite: false}),
			surface: paint('#7EC3EA', undefined, 1, {offset: -2}),
			ripples: [0, 1, 2].map(() => new THREE.MeshBasicMaterial({color: '#E8F6FF', transparent: true, depthWrite: false, side: THREE.DoubleSide})),
			label: new THREE.MeshToonMaterial({map: labelTexture(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}),
		};
	}, [color]);

	// ---- body (rebuilt only when the cutaway wedge changes) ----
	const W = Math.round(Math.min(1, Math.max(0, cutaway)) * 200) / 200;
	const body = useMemo(() => {
		const wedge = W * CUT_MAX;
		const phiStart = wedge > 0 ? CUT_CENTER + wedge / 2 : 0;
		const phiLength = 2 * Math.PI - wedge;
		const L0 = off(0);
		const L1 = off(-T_LAYER);
		const L2 = off(-2 * T_LAYER);
		const L3 = off(-WALL);
		return {
			phiStart,
			phiLength,
			cut: wedge > 0,
			outer: lathe(L0, phiStart, phiLength),
			inner: lathe(L3, phiStart, phiLength),
			ink: lathe(off(0.007), phiStart, phiLength),
			caps: wedge > 0 ? {outer: capGeo(ring(L0, L1)), black: capGeo(ring(L1, L2)), inner: capGeo(ring(L2, L3))} : null,
		};
	}, [W]);

	// ---- water ----
	const lv = Math.round(Math.min(1, Math.max(0, level)) * 500) / 500;
	const waterTop = WALL + lv * (WALL_TOP - 0.01 - WALL);
	const water = useMemo(() => {
		if (!body.cut || waterTop < WALL + 0.004) return null;
		const pts = off(-WALL).filter((v) => v.y < waterTop);
		pts.push(new THREE.Vector2(innerR(waterTop), waterTop), new THREE.Vector2(0, waterTop));
		return {body: lathe(pts, body.phiStart, body.phiLength), cap: capGeo(pts), r: innerR(waterTop)};
	}, [body, waterTop]);

	// ---- float valve: pivot under the inlet, arm towards the cutaway; the ball rides the water ----
	const inletPhi = -60 * DEG;
	const P = polar(inletPhi, 0.3, 1.05);
	const toward = polar(CUT_CENTER, 0.3, 0);
	const dxz = new THREE.Vector2(toward[0] - P[0], toward[2] - P[2]).normalize();
	const yaw = Math.atan2(-dxz.y, dxz.x);
	const ARM = 0.32;
	const BALL = 0.07;
	const pitch = Math.asin(Math.min(0.05, Math.max(-0.9, (waterTop + 0.01 - P[1]) / ARM)));
	const streamOn = inflow > 0 && lv < 0.985 && body.cut;
	const streamTop = P[1] - 0.05;
	const streamLen = Math.max(0.001, streamTop - waterTop);

	// ---- pipes (tank-local coordinates; ground is y = -baseY) ----
	const g = -baseY;
	const outPhi = 120 * DEG;
	const ovPhi = -95 * DEG;
	const inlet: V3[] = [polar(inletPhi, 0.78, g), polar(inletPhi, 0.78, 1.48), polar(inletPhi, 0.3, 1.48), polar(inletPhi, 0.3, 1.0)];
	const outlet: V3[] = [polar(outPhi, 0.46, 0.09), polar(outPhi, 0.79, 0.09), polar(outPhi, 0.79, g)];
	const overflow: V3[] = [polar(ovPhi, 0.48, 1.02), polar(ovPhi, 0.7, 1.02), polar(ovPhi, 0.7, 0.62)];
	const radial = (phi: number): V3 => [Math.sin(phi), 0, Math.cos(phi)];
	const valveAng = (1 - Math.min(1, Math.max(0, valve))) * (Math.PI / 2);

	// ---- stand ----
	const LEG = 0.52;
	const legs: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
	const rings = H > 0 ? [H / 3, (2 * H) / 3] : [];
	const levels = H > 0 ? [0.12, ...rings, H - 0.04] : [];

	return (
		<group>
			{/* ---------- stand ---------- */}
			{H > 0 ? (
				<group>
					{legs.map(([sx, sz]) => (
						<group key={`${sx}${sz}`}>
							<Block min={[sx * LEG - 0.025, 0, sz * LEG - 0.025]} max={[sx * LEG + 0.025, H, sz * LEG + 0.025]} mat={m.steelDark} />
							<Block min={[sx * LEG - 0.07, 0, sz * LEG - 0.07]} max={[sx * LEG + 0.07, 0.012, sz * LEG + 0.07]} mat={m.steel} />
							{[-1, 1].flatMap((bx) =>
								[-1, 1].map((bz) => (
									<mesh key={`${bx}${bz}`} position={[sx * LEG + bx * 0.048, 0.02, sz * LEG + bz * 0.048]} material={m.black}>
										<cylinderGeometry args={[0.008, 0.008, 0.018, 8]} />
									</mesh>
								)),
							)}
						</group>
					))}
					{/* ring beams (angle steel) */}
					{rings.map((y) => (
						<group key={y}>
							<Block min={[-LEG, y, -LEG - 0.02]} max={[LEG, y + 0.04, -LEG + 0.02]} mat={m.steelDark} />
							<Block min={[-LEG, y, LEG - 0.02]} max={[LEG, y + 0.04, LEG + 0.02]} mat={m.steelDark} />
							<Block min={[-LEG - 0.02, y, -LEG]} max={[-LEG + 0.02, y + 0.04, LEG]} mat={m.steelDark} />
							<Block min={[LEG - 0.02, y, -LEG]} max={[LEG + 0.02, y + 0.04, LEG]} mat={m.steelDark} />
						</group>
					))}
					{/* X-bracing (flat bar) on the front and side faces */}
					{levels.slice(0, -1).flatMap((y0, i) => {
						const y1 = levels[i + 1];
						const faces: [V3, V3, V3, V3][] = [
							[[-LEG, y0, LEG + 0.03], [LEG, y1, LEG + 0.03], [LEG, y0, LEG + 0.03], [-LEG, y1, LEG + 0.03]],
							[[LEG + 0.03, y0, -LEG], [LEG + 0.03, y1, LEG], [LEG + 0.03, y0, LEG], [LEG + 0.03, y1, -LEG]],
							[[-LEG - 0.03, y0, -LEG], [-LEG - 0.03, y1, LEG], [-LEG - 0.03, y0, LEG], [-LEG - 0.03, y1, -LEG]],
						];
						return faces.flatMap(([a, b, c, d], f) => [
							<Strut key={`${i}${f}a`} a={a} b={b} w={0.03} t={0.008} mat={m.steel} />,
							<Strut key={`${i}${f}b`} a={c} b={d} w={0.03} t={0.008} mat={m.steel} />,
						]);
					})}
					{/* ladder at the back */}
					{[-0.18, 0.18].map((x) => (
						<Block key={x} min={[x - 0.015, 0, -LEG - 0.1]} max={[x + 0.015, H + 0.5, -LEG - 0.07]} mat={m.steel} />
					))}
					{Array.from({length: Math.floor((H + 0.4) / 0.3)}, (_, i) => (
						<mesh key={i} position={[0, 0.3 + i * 0.3, -LEG - 0.085]} rotation={[0, 0, Math.PI / 2]} material={m.steel}>
							<cylinderGeometry args={[0.011, 0.011, 0.36, 8]} />
						</mesh>
					))}
				</group>
			) : null}
			{/* platform: steel frame + plate */}
			<Block min={[-0.62, H, -0.62]} max={[0.62, H + 0.045, 0.62]} mat={m.steelDark} />
			<Block min={[-0.6, H + 0.045, -0.6]} max={[0.6, H + 0.06, 0.6]} mat={m.steel} />

			{/* ---------- tank ---------- */}
			<group position={[0, baseY, 0]}>
				<mesh geometry={body.ink} material={mats.ink} />
				<mesh geometry={body.outer} material={mats.shell} castShadow receiveShadow />
				<mesh geometry={body.inner} material={mats.inner} receiveShadow />
				{body.caps
					? [body.phiStart, body.phiStart + body.phiLength].map((phi) => (
							<group key={phi} rotation={[0, phi - Math.PI / 2, 0]}>
								<mesh geometry={body.caps!.outer} material={mats.shell}>
									<Edges threshold={15} color={INK} lineWidth={1.4} />
								</mesh>
								<mesh geometry={body.caps!.black} material={mats.black} />
								<mesh geometry={body.caps!.inner} material={mats.inner}>
									<Edges threshold={15} color={INK} lineWidth={1.4} />
								</mesh>
							</group>
						))
					: null}

				{/* water */}
				{water ? (
					<group>
						<mesh geometry={water.body} material={mats.water} />
						<mesh position={[0, waterTop + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.surface}>
							<circleGeometry args={[water.r, 48, body.phiStart - Math.PI / 2, body.phiLength]} />
						</mesh>
						{[body.phiStart, body.phiStart + body.phiLength].map((phi) => (
							<mesh key={phi} geometry={water.cap} material={mats.water} rotation={[0, phi - Math.PI / 2, 0]}>
								<Edges threshold={15} color="#2F6E99" lineWidth={1.2} />
							</mesh>
						))}
					</group>
				) : null}

				{/* label sticker */}
				{label ? (
					<mesh material={mats.label}>
						<latheGeometry args={[[new THREE.Vector2(0.5435, 0.44), new THREE.Vector2(0.5435, 0.83)], 24, 52 * DEG, 52 * DEG]} />
					</mesh>
				) : null}

				{/* screw lid + vent */}
				<group position={[0, 1.37, 0]}>
					<mesh position={[0, -0.005, 0]} material={mats.lid} castShadow>
						<cylinderGeometry args={[0.225, 0.228, 0.07, 32]} />
						<Outlines thickness={0.006} color={INK} />
					</mesh>
					{Array.from({length: 20}, (_, i) => {
						const a = (i / 20) * Math.PI * 2;
						return (
							<mesh key={i} position={[Math.sin(a) * 0.229, -0.005, Math.cos(a) * 0.229]} rotation={[0, a, 0]} material={mats.lid}>
								<boxGeometry args={[0.018, 0.06, 0.012]} />
							</mesh>
						);
					})}
					<mesh position={[0, 0.045, 0]} material={mats.lid}>
						<cylinderGeometry args={[0.03, 0.03, 0.04, 14]} />
						<Outlines thickness={0.004} color={INK} />
					</mesh>
					<mesh position={[0, 0.075, 0]} material={mats.lid}>
						<cylinderGeometry args={[0.03, 0.06, 0.025, 18]} />
						<Outlines thickness={0.004} color={INK} />
					</mesh>
				</group>

				{/* inlet riser into the dome, float valve inside */}
				<Pipe pts={inlet} mat={mats.pvc} />
				<Collar p={polar(inletPhi, 0.3, 1.28)} dir={[0, 1, 0]} mat={mats.pvc} len={0.05} />
				<Collar p={polar(inletPhi, 0.78, 0.2 + g)} dir={[0, 1, 0]} mat={mats.pvc} />
				<group position={P}>
					<mesh position={[0, 0.01, 0]} material={mats.brass} castShadow>
						<cylinderGeometry args={[0.03, 0.03, 0.08, 14]} />
						<Outlines thickness={0.003} color={INK} />
					</mesh>
					<mesh position={[0, -0.04, 0]} material={mats.brass}>
						<cylinderGeometry args={[0.012, 0.016, 0.03, 10]} />
					</mesh>
					<group rotation={[0, yaw, pitch]}>
						<mesh position={[ARM / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.brass}>
							<cylinderGeometry args={[0.006, 0.006, ARM, 8]} />
						</mesh>
						<mesh position={[ARM + BALL * 0.7, 0, 0]} material={mats.float} castShadow>
							<sphereGeometry args={[BALL, 20, 14]} />
							<Outlines thickness={0.004} color={INK} />
						</mesh>
					</group>
				</group>
				{streamOn ? (
					<group position={[P[0], 0, P[2]]}>
						<mesh position={[0, waterTop + streamLen / 2, 0]} material={mats.stream} renderOrder={4}>
							<cylinderGeometry args={[0.014, 0.019, streamLen, 12]} />
						</mesh>
						{[0, 1, 2, 3].map((i) => {
							const ph = (((t * 1.6 + i / 4) % 1) + 1) % 1;
							return (
								<mesh key={i} position={[0, streamTop - ph * streamLen, 0]} material={mats.stream} scale={0.6 + ph * 0.6} renderOrder={4}>
									<sphereGeometry args={[0.022, 8, 6]} />
								</mesh>
							);
						})}
						{mats.ripples.map((mat, i) => {
							const ph = (((t * 1.1 + i / 3) % 1) + 1) % 1;
							mat.opacity = 0.85 * (1 - ph) * Math.min(1, inflow);
							return (
								<mesh key={i} position={[0, waterTop + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.02 + ph * 0.13} material={mat} renderOrder={5}>
									<ringGeometry args={[0.8, 1, 32]} />
								</mesh>
							);
						})}
					</group>
				) : null}

				{/* overflow spout */}
				<Pipe pts={overflow} mat={mats.pvc} />
				<Collar p={polar(ovPhi, 0.555, 1.02)} dir={radial(ovPhi)} mat={mats.pvc} />
				<mesh position={polar(ovPhi, 0.7, 0.62)} material={mats.black}>
					<cylinderGeometry args={[PIPE_R * 0.8, PIPE_R * 0.8, 0.004, 14]} />
				</mesh>

				{/* outlet + stop kran */}
				<Pipe pts={outlet} mat={mats.pvc} />
				<Collar p={polar(outPhi, 0.555, 0.09)} dir={radial(outPhi)} mat={mats.pvc} />
				<group position={polar(outPhi, 0.66, 0.09)} rotation={[0, outPhi, 0]}>
					<mesh rotation={[Math.PI / 2, 0, 0]} material={mats.brass} castShadow>
						<cylinderGeometry args={[0.032, 0.032, 0.08, 6]} />
						<Outlines thickness={0.003} color={INK} />
					</mesh>
					<mesh position={[0, 0.04, 0]} material={mats.brass}>
						<cylinderGeometry args={[0.009, 0.009, 0.03, 8]} />
					</mesh>
					<group position={[0, 0.058, 0]} rotation={[0, valveAng, 0]}>
						<mesh position={[0, 0, 0.05]} material={mats.handle} castShadow>
							<boxGeometry args={[0.03, 0.012, 0.12]} />
							<Edges threshold={15} color={INK} lineWidth={1.2} />
						</mesh>
					</group>
				</group>
			</group>
		</group>
	);
};
