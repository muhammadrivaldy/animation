/**
 * rangka-atap-baja-ringan — a cold-formed steel (baja ringan C75) roof frame that sits on the main-house (world space,
 * same HOUSE / ROOF layout, section plane at z = 0, ridge along z), modelled in Blender. Same props and planes as v1.
 *
 * Parts, each with its own 0..1 progress so a video can build it step by step:
 *   angkur   bent brackets + dynabolt on the ring balok, one pair per kuda-kuda (back first)
 *   kudaKuda trusses of lipped C75, webs lapped over the chords with three screws each, lowered in one by one
 *   bracing  steel straps crossing in the roof plane between the trusses
 *   nok      ridge member along the top
 *   reng     hat-channel battens, two screws on every truss, spaced for the genteng courses (eave first)
 *   rakit    one truss lying flat on the ground being assembled member by member, screws last
 * The top of the reng matches the genteng plane of main-house, so its genteng can go back on as is.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {geoOf, useGlb, useSkin} from '@bank/core/lib/glb';
import {type V3} from '@bank/core/lib/geometry';
import {Built, readSolid, solidMats, type SolidLook} from '@bank/core/lib/solid';
import {HOUSE, ROOF} from '@bank/core/layout';

const GLB = new URL('./files/rangka-atap.glb', import.meta.url).href;
const ZINC = new URL('./files/galvalum.jpg', import.meta.url).href;
const ZINC_R = new URL('./files/galvalum-relief.jpg', import.meta.url).href;

const {x1, z0, wallTop: WT} = HOUSE;
const TAN = Math.tan(ROOF.pitch);
const EAVE = x1 + ROOF.over;
const ZB = z0 - 0.45;
/** Underside of the reng = top of the top chord (same plane as main-house's usuk top). */
const TOPL = (x: number) => WT + 0.12 + (x1 - Math.abs(x)) * TAN + 0.12 + 0.07;

/** Truss positions along z, back (by the gable) first. */
export const TRUSS_Z = [-5.82, -4.86, -3.9, -2.94, -1.98, -1.02, -0.22];
/** Reng positions along the slope (|x| from the ridge), eave first, ≈ one genteng course apart. */
export const RENG_U = (() => {
	const out: number[] = [];
	for (let u = EAVE - 0.08; u > 0.1; u -= 0.3) out.push(u);
	return out;
})();
/** Members of one truss, in assembly order (`_part` in the model). */
const MEMBERS = 16;
const NODES = ['kuda-kuda', 'sekrup', 'reng', 'sekrup-reng', 'nok', 'bracing', 'bracing-ujung', 'angkur'] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const pres = (a: number, k: number, n: number) => clamp01(a * n - k);
const smooth = (x: number) => x * x * (3 - 2 * x);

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

type Num = {value: number};
/** Turns a unit strap (along +x, up = +y) onto the line a → b, lying flat on the roof slope of side s. */
const strapMatrix = (a: V3, b: V3, s: number) => {
	const A = new THREE.Vector3(...a);
	const x = new THREE.Vector3(...b).sub(A);
	const len = x.length();
	x.normalize();
	const up = new THREE.Vector3(s * Math.sin(ROOF.pitch), Math.cos(ROOF.pitch), 0);
	const z = new THREE.Vector3().crossVectors(x, up).normalize();
	const y = new THREE.Vector3().crossVectors(z, x);
	return {turn: new THREE.Matrix4().makeBasis(x, y, z).setPosition(A), len};
};
const Placed: React.FC<{m: THREE.Matrix4; children: React.ReactNode}> = ({m, children}) => (
	<group matrixAutoUpdate={false} matrix={m}>
		{children}
	</group>
);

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
	const nodes = useGlb(GLB);
	const zinc = useSkin(ZINC, true);
	const relief = useSkin(ZINC_R, true, false);
	const geo = useMemo(() => Object.fromEntries(NODES.map((n) => [n, readSolid(geoOf(nodes, n))])) as Record<(typeof NODES)[number], THREE.BufferGeometry>, [nodes]);

	const set = useMemo(() => {
		const u = {wipe: {value: 0} as Num, reng: {value: 1} as Num, members: {value: 1} as Num, screws: {value: 1} as Num, one: {value: 1} as Num};
		// variant: 0.67 = screw or bolt, 1 = its rubber washer
		const look = (key: string, extra: Partial<SolidLook> = {}): SolidLook & {glow: Num} => {
			const glow = {value: 0};
			return {
				key: `baja-${key}`,
				skin: zinc,
				relief,
				tile: [0.6, 0.6],
				rough: 1,
				shine: 0.3,
				tight: 0.45,
				mirror: 0.4,
				shade: [0.2, 0.22, 0.26],
				dirt: [0.4, 0.37, 0.32],
				drift: 0.15,
				tone: /* glsl */ `
				tone = vState.y > 0.85 ? vec3(0.018) : vState.y > 0.5 ? tone * vec3(0.62, 0.6, 0.55) : tone;
				tone = mix(tone, vec3(1.0, 0.62, 0.05) * (0.5 + 0.7 * dot(tone, vec3(0.333))), uGlow * step(vState.y, 0.5));`,
				...extra,
				uniforms: {uGlow: glow, ...extra.uniforms},
				head: `uniform float uGlow;\n${extra.head ?? ''}`,
				glow,
			};
		};
		const truss = (key: string, members: Num, screws: Num) => [
			look(key, {
				uniforms: {uMembers: members},
				head: 'uniform float uMembers;',
				move: `float seat = clamp(uMembers * ${MEMBERS}.0 - aPart, 0.0, 1.0);\np.y += (1.0 - seat * seat * (3.0 - 2.0 * seat)) * 0.25;`,
				hide: 'seat <= 0.002',
			}),
			look(`${key}-sekrup`, {
				uniforms: {uScrews: screws},
				head: 'uniform float uScrews;',
				move: 'float turn = clamp((uScrews * 1.12 - aPart) * 9.0, 0.0, 1.0);\np = aAt + (p - aAt) * turn + vec3(0.0, 0.0, (1.0 - turn) * 0.03);',
				hide: 'turn <= 0.0',
				mirror: 0.2,
			}),
		];
		const course = `float seat = clamp(uReng * ${RENG_U.length}.0 - aPart, 0.0, 1.0);`;
		const rengU = {uReng: u.reng, uWipe: u.wipe};
		const looks = {
			kuda: truss('kuda', u.one, u.one),
			rakit: truss('rakit', u.members, u.screws),
			reng: [
				look('reng', {uniforms: rengU, head: 'uniform float uReng;\nuniform float uWipe;', move: `${course}\np.y += (1.0 - seat * seat * (3.0 - 2.0 * seat)) * 0.4;\np.z = min(p.z, uWipe);`, hide: 'seat <= 0.002'}),
				look('reng-sekrup', {
					uniforms: rengU,
					head: 'uniform float uReng;\nuniform float uWipe;',
					move: `${course}\np = aAt + (p - aAt) * smoothstep(0.86, 1.0, seat);`,
					hide: 'seat <= 0.86 || aAt.z > uWipe',
					mirror: 0.2,
				}),
			],
			nok: [look('nok', {uniforms: {uWipe: u.wipe}, head: 'uniform float uWipe;', move: 'p.z = min(p.z, uWipe);'})],
			bracing: [look('bracing', {mirror: 0.42})],
			angkur: [look('angkur', {mirror: 0.26})],
		};
		const mats = Object.fromEntries(Object.entries(looks).map(([k, ls]) => [k, ls.map((l) => solidMats(l))])) as Record<keyof typeof looks, ReturnType<typeof solidMats>[]>;
		const straps = [0, 3, 5].flatMap((bay, j) =>
			[-1, 1].flatMap((s) =>
				[0, 1].map((d) => {
					const ua = d ? 0.35 : x1 - 0.2;
					const ub = d ? x1 - 0.2 : 0.35;
					const lift = 0.0015 + d * 0.0014; // the second strap lies on the first
					const a: V3 = [s * ua, TOPL(ua) + lift, TRUSS_Z[bay] - 0.017];
					const b: V3 = [s * ub, TOPL(ub) + lift, TRUSS_Z[bay + 1] - 0.017];
					return {k: j * 2 + d, front: TRUSS_Z[bay + 1], ...strapMatrix(a, b, s)};
				}),
			),
		);
		return {u, looks, mats, straps};
	}, [zinc, relief]);

	const wz = ZB + (0.2 - ZB) * clamp01(wipe);
	const shown = (z: number) => z <= wz;
	const {u, looks, mats, straps} = set;
	u.wipe.value = Math.min(0, wz);
	u.reng.value = clamp01(reng);
	u.members.value = clamp01(rakit / 0.8);
	u.screws.value = clamp01((rakit - 0.8) / 0.2);
	const glow = (k: keyof typeof looks, part: BajaPart) => looks[k].forEach((l) => (l.glow.value = highlight === part ? 0.85 : 0));
	glow('kuda', 'kuda-kuda');
	glow('rakit', 'kuda-kuda');
	glow('reng', 'reng');
	glow('nok', 'nok');
	glow('bracing', 'bracing');
	glow('angkur', 'angkur');
	const n = TRUSS_Z.length;

	return (
		<group>
			{TRUSS_Z.map((z, k) => {
				const p = pres(angkur, k, n);
				if (p <= 0.002 || !shown(z)) return null;
				return [-1, 1].map((s) => (
					<group key={`a${z}${s}`} position={[s * (x1 - HOUSE.wallT / 2), WT + 0.0005, z + 0.0008]} scale={smooth(p)}>
						<Built geo={geo.angkur} mats={mats.angkur[0]} />
					</group>
				));
			})}
			{/* kuda-kuda lowered in, back first */}
			{TRUSS_Z.map((z, k) => {
				const p = pres(kudaKuda, k, n);
				if (p <= 0.002 || !shown(z)) return null;
				return (
					<group key={`t${z}`} position={[0, (1 - smooth(p)) * 1.6, z]}>
						<Built geo={geo['kuda-kuda']} mats={mats.kuda[0]} />
						<Built geo={geo.sekrup} mats={mats.kuda[1]} cast={false} />
					</group>
				);
			})}
			{/* straps drawn out one after the other in the end bays and the middle bay */}
			{straps.map(({k, front, turn, len}, i) => {
				const p = pres(bracing, k, 6);
				if (p <= 0.002 || !shown(front)) return null;
				return (
					<Placed key={`b${i}`} m={turn}>
						<group scale={[len * p, 1, 1]}>
							<Built geo={geo.bracing} mats={mats.bracing[0]} />
						</group>
						<Built geo={geo['bracing-ujung']} mats={mats.bracing[0]} />
						{p > 0.999 ? (
							<group position={[len, 0, 0]} rotation={[0, Math.PI, 0]}>
								<Built geo={geo['bracing-ujung']} mats={mats.bracing[0]} />
							</group>
						) : null}
					</Placed>
				);
			})}
			{nok > 0.002 && wz > ZB + 0.05 ? (
				<group position={[0, (1 - smooth(clamp01(nok))) * 0.8, 0]}>
					<Built geo={geo.nok} mats={mats.nok[0]} />
				</group>
			) : null}
			{reng > 0.002 && wz > ZB + 0.05 ? (
				<>
					<Built geo={geo.reng} mats={mats.reng[0]} />
					<Built geo={geo['sekrup-reng']} mats={mats.reng[1]} cast={false} />
				</>
			) : null}
			{/* one truss lying flat on the ground, assembled member by member, screws last */}
			{rakit > 0.002 ? (
				<group position={[rakitX, 0.04, rakitZ]} rotation={[-Math.PI / 2, 0, 0]}>
					<group position={[0, -WT, 0]}>
						<Built geo={geo['kuda-kuda']} mats={mats.rakit[0]} />
						<Built geo={geo.sekrup} mats={mats.rakit[1]} cast={false} />
					</group>
				</group>
			) : null}
		</group>
	);
};
