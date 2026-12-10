// from animation-bank: rangka-atap-baja-ringan v1 — do not edit here; update it in the bank (update_asset)
/**
 * rangka-atap-baja-ringan — a cold-formed steel (baja ringan, C75 profile) roof frame that sits on
 * the main-house (world space, same HOUSE / ROOF layout, section plane at z = 0, ridge along z).
 *
 * Parts, each with its own 0..1 progress so a video can build it step by step:
 *   angkur   L-brackets + dynabolt on the ring balok, one pair per kuda-kuda (back first)
 *   kudaKuda trusses lowered onto the brackets one by one, ±0.95 m apart (back first)
 *   bracing  X-straps in the roof plane between the trusses
 *   nok      ridge member along the top
 *   reng     hat-channel battens, spaced for the genteng courses (eave first)
 *   rakit    one truss lying flat on the ground being assembled member by member, screws last
 * The top of the reng matches the genteng plane of main-house, so its genteng can go back on as is.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges} from '@react-three/drei';
import {INK} from '../lib/ToonMaterial';
import {worldUV, type V3} from '../lib/geometry';
import {Bar} from '../lib/primitives';
import {HOUSE, ROOF} from '../layout';
import {paint} from '../mats';

const {x0, x1, z0, wallTop: WT} = HOUSE;
const TAN = Math.tan(ROOF.pitch);
const TIE = WT + 0.12;
const EAVE = x1 + ROOF.over;
const ZB = z0 - 0.45;
/** Underside of the reng = top of the top chord (same plane as main-house's usuk top). */
const TOPL = (x: number) => TIE + (x1 - Math.abs(x)) * TAN + 0.12 + 0.07;
const C = 0.075; // C75 web depth
const FL = 0.04; // flange (member thickness in z)
const R_H = 0.03;

/** Truss positions along z, back (by the gable) first. */
export const TRUSS_Z = [-5.82, -4.86, -3.9, -2.94, -1.98, -1.02, -0.22];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const pres = (a: number, k: number, n: number) => clamp01(a * n - k);
const smooth = (x: number) => x * x * (3 - 2 * x);

type Seg = {a: [number, number]; b: [number, number]; th: number};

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

const prismGeo = (pts: [number, number][], za: number, zb: number) => {
	const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
	const g = new THREE.ExtrudeGeometry(s, {depth: zb - za, bevelEnabled: false, curveSegments: 1});
	g.translate(0, 0, za);
	return worldUV(g, 1);
};

const Prism: React.FC<{pts: [number, number][]; za: number; zb: number; mat: THREE.Material; lw?: number}> = ({pts, za, zb, mat, lw = 1.5}) => {
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const geo = useMemo(() => prismGeo(pts, za, zb), [JSON.stringify(pts), za, zb]);
	return (
		<mesh geometry={geo} material={mat} castShadow receiveShadow>
			<Edges threshold={20} color={INK} lineWidth={lw} />
		</mesh>
	);
};

/** Truss members in the xy plane (local to a truss at z), in assembly order. */
export const TRUSS: Seg[] = (() => {
	const out: Seg[] = [];
	const yb = WT + C / 2; // bottom chord centre
	const top = (x: number) => TOPL(x) - C / 2; // top chord centre
	const under = (x: number) => TOPL(x) - C; // underside of the top chord
	out.push({a: [x0, yb], b: [x1, yb], th: C}); // bottom chord
	for (const s of [-1, 1]) out.push({a: [0, top(0)], b: [s * EAVE, top(EAVE)], th: C}); // top chords
	const heel = x1 - 0.075;
	for (const s of [-1, 1]) out.push({a: [s * heel, WT + C], b: [s * heel, under(heel)], th: 0.05});
	out.push({a: [0, WT + C], b: [0, under(0)], th: 0.05}); // king post
	for (const s of [-1, 1]) {
		for (const x of [0.85, 1.7]) out.push({a: [s * x, WT + C], b: [s * x, under(x)], th: 0.045});
		out.push({a: [s * 0.85, WT + C], b: [s * 0.12, under(0.12)], th: 0.045});
		out.push({a: [s * 1.7, WT + C], b: [s * 0.95, under(0.95)], th: 0.045});
		out.push({a: [s * heel, WT + C], b: [s * 1.8, under(1.8)], th: 0.045});
	}
	return out;
})();

/** Screw clusters at the joints (x, y). */
const NODES: [number, number][] = (() => {
	const out: [number, number][] = [[0, WT + C / 2], [0, TOPL(0) - C / 2]];
	for (const s of [-1, 1]) {
		for (const x of [0.85, 1.7, x1 - 0.075]) out.push([s * x, WT + C / 2]);
		for (const x of [0.12, 0.85, 0.95, 1.7, 1.8, x1 - 0.075]) out.push([s * x, TOPL(x) - C / 2]);
	}
	return out;
})();

const Screws: React.FC<{z: number; k: number}> = ({z, k}) => (
	<>
		{NODES.map(([x, y], i) =>
			k * NODES.length > i ? (
				<group key={i}>
					{[-0.014, 0.014].map((d) => (
						<mesh key={d} position={[x + d, y + d * 0.6, z]}>
							<circleGeometry args={[0.009, 8]} />
							<meshBasicMaterial color="#2B2C2E" />
						</mesh>
					))}
				</group>
			) : null,
		)}
	</>
);

const Truss: React.FC<{z: number; mat: THREE.Material; lip: THREE.Material; members?: number; screws?: number}> = ({z, mat, lip, members = 1, screws = 1}) => {
	const n = TRUSS.length;
	return (
		<group>
			{TRUSS.map((s, i) => {
				const p = pres(members, i, n);
				if (p <= 0.002) return null;
				return (
					<group key={i} position={[0, (1 - smooth(p)) * 0.25, 0]}>
						<Prism pts={stick(s.a, s.b, s.th)} za={z - FL / 2} zb={z + FL / 2} mat={mat} />
						{/* the C channel's lip, read as a darker line along the member */}
						<Prism pts={stick(s.a, s.b, s.th * 0.22)} za={z + FL / 2} zb={z + FL / 2 + 0.002} mat={lip} lw={0.6} />
					</group>
				);
			})}
			{screws > 0 ? <Screws z={z + FL / 2 + 0.004} k={screws} /> : null}
		</group>
	);
};

/** Strip lying on the roof line between |x| = ua..ub on side s, from TOPL+off to +off+h. */
const onTop = (s: number, ua: number, ub: number, off: number, h: number): [number, number][] => {
	const a = s * ua;
	const b = s * ub;
	const pts: [number, number][] = [
		[a, TOPL(a) + off],
		[b, TOPL(b) + off],
		[b, TOPL(b) + off + h],
		[a, TOPL(a) + off + h],
	];
	return s > 0 ? pts : (pts.reverse() as [number, number][]);
};

/** Reng positions along the slope (|x| from the ridge), eave first, ≈ one genteng course apart. */
export const RENG_U = (() => {
	const out: number[] = [];
	for (let u = EAVE - 0.08; u > 0.1; u -= 0.3) out.push(u);
	return out;
})();

export const BAJA_PARTS = ['none', 'angkur', 'kuda-kuda', 'bracing', 'nok', 'reng'] as const;
export type BajaPart = (typeof BAJA_PARTS)[number];

export type RangkaAtapBajaRinganProps = {
	angkur?: number;
	kudaKuda?: number;
	bracing?: number;
	nok?: number;
	reng?: number;
	rakit?: number;
	rakitX?: number;
	rakitZ?: number;
	highlight?: BajaPart;
	wipe?: number;
};

export const RangkaAtapBajaRingan: React.FC<RangkaAtapBajaRinganProps> = ({
	angkur = 1,
	kudaKuda = 1,
	bracing = 1,
	nok = 1,
	reng = 1,
	rakit = 0,
	rakitX = 4.2,
	rakitZ = -3,
	highlight = 'none',
	wipe = 1,
}) => {
	const steel = paint('#CDD3D8');
	const lip = paint('#8C949C');
	const yellow = paint('#FFD23F');
	const bolt = paint('#5B6168');
	const mat = (p: BajaPart) => (highlight === p ? yellow : steel);
	const n = TRUSS_Z.length;
	// wipe: the whole frame grows in from the back (hook reveal); 1 = complete
	const wz = ZB + (0.2 - ZB) * clamp01(wipe);
	const shown = (z: number) => z <= wz;
	return (
		<group>
			{/* angkur: L-brackets + dynabolt on the ring balok, both walls */}
			{TRUSS_Z.map((z, k) => {
				const p = pres(angkur, k, n);
				if (p <= 0.002 || !shown(z)) return null;
				return (
					<group key={`a${z}`} scale={[1, smooth(p), 1]} position={[0, WT * (1 - smooth(p)), 0]}>
						{[-1, 1].map((s) => {
							const xc = s * (x1 - HOUSE.wallT / 2);
							return (
								<group key={s}>
									<Prism pts={stick([xc - 0.05, WT + 0.003], [xc + 0.05, WT + 0.003], 0.006)} za={z - FL / 2 - 0.05} zb={z - FL / 2} mat={mat('angkur')} />
									<Prism pts={stick([xc - 0.04, WT], [xc - 0.04, WT + 0.09], 0.006)} za={z - FL / 2 - 0.05} zb={z - FL / 2} mat={mat('angkur')} />
									<mesh position={[xc + 0.025, WT + 0.012, z - FL / 2 - 0.025]} material={bolt}>
										<cylinderGeometry args={[0.012, 0.012, 0.018, 6]} />
									</mesh>
								</group>
							);
						})}
					</group>
				);
			})}
			{/* kuda-kuda lowered in, back first */}
			{TRUSS_Z.map((z, k) => {
				const p = pres(kudaKuda, k, n);
				if (p <= 0.002 || !shown(z)) return null;
				return (
					<group key={`t${z}`} position={[0, (1 - smooth(p)) * 1.6, 0]}>
						<Truss z={z} mat={mat('kuda-kuda')} lip={lip} />
					</group>
				);
			})}
			{/* X-bracing in the roof plane, in the end bays and the middle bay */}
			{[0, 3, 5].flatMap((bay, j) =>
				[-1, 1].flatMap((s) =>
					[0, 1].map((d) => {
						const p = pres(bracing, j * 2 + d, 6);
						if (p <= 0.002) return null;
						const za = TRUSS_Z[bay];
						const zb = TRUSS_Z[bay + 1];
						if (!shown(Math.max(za, zb))) return null;
						const ua = d ? 0.35 : x1 - 0.2;
						const ub = d ? x1 - 0.2 : 0.35;
						const a: V3 = [s * ua, TOPL(ua) + 0.006, za];
						const bFull: V3 = [s * ub, TOPL(ub) + 0.006, zb];
						const b: V3 = [a[0] + (bFull[0] - a[0]) * p, a[1] + (bFull[1] - a[1]) * p, a[2] + (bFull[2] - a[2]) * p];
						return <Bar key={`b${bay}${s}${d}`} a={a} b={b} r={0.009} mat={mat('bracing')} />;
					}),
				),
			)}
			{/* nok (ridge) */}
			{nok > 0.002 && wz > ZB + 0.05 ? (
				<group position={[0, (1 - smooth(clamp01(nok))) * 0.8, 0]}>
					<Prism pts={stick([0, TOPL(0) - 0.01], [0, TOPL(0) + 0.07], 0.07)} za={ZB} zb={Math.min(0, wz)} mat={mat('nok')} />
				</group>
			) : null}
			{/* reng (hat channel), eave first */}
			{[-1, 1].flatMap((s) =>
				RENG_U.map((u, k) => {
					const p = pres(reng, k, RENG_U.length);
					if (p <= 0.002 || wz <= ZB + 0.05) return null;
					return (
						<group key={`r${s}${u}`} position={[0, (1 - smooth(p)) * 0.4, 0]}>
							<Prism pts={onTop(s, u - 0.016, u + 0.016, 0, R_H)} za={ZB} zb={Math.min(0, wz)} mat={mat('reng')} lw={1.1} />
						</group>
					);
				}),
			)}
			{/* one truss lying flat on the ground, assembled member by member, screws last */}
			{rakit > 0.002 ? (
				<group position={[rakitX, 0.03, rakitZ]} rotation={[-Math.PI / 2, 0, 0]}>
					<group position={[0, -WT, 0]}>
						<Truss z={0} mat={mat('kuda-kuda')} lip={lip} members={clamp01(rakit / 0.8)} screws={clamp01((rakit - 0.8) / 0.2)} />
					</group>
				</group>
			) : null}
		</group>
	);
};
