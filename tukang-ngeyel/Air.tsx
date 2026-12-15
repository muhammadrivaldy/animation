/**
 * Water for "Tukang Ngeyel": rain over the kampung (stops under the terbalik roof), run-off down both slopes
 * INTO the middle talang, the talang spilling over onto the plafon, wet stains spreading on the plafon,
 * streams falling through it into the living room, splashes and a puddle on the keramik.
 * Everything is a function of the story clock t (no useFrame, no Math.random).
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Line} from '@react-three/drei';
import {type V3} from './kit/lib/geometry';
import {mulberry32} from './kit/lib/textures';
import {FL, ROOF, underRoof} from './spots';
import {clamp01} from './story';

const frac = (x: number) => x - Math.floor(x);

export const useWaterMats = () =>
	useMemo(
		() => ({
			rain: new THREE.MeshBasicMaterial({color: '#C9DCE8', transparent: true, opacity: 0.55, depthWrite: false}),
			stream: new THREE.MeshPhysicalMaterial({color: '#A9C9DA', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.62, depthWrite: false}),
			drop: new THREE.MeshPhysicalMaterial({color: '#BBD6E5', roughness: 0.05, transparent: true, opacity: 0.8, depthWrite: false}),
			puddle: new THREE.MeshPhysicalMaterial({color: '#A9C3CF', roughness: 0.02, metalness: 0.2, transparent: true, opacity: 0.42, depthWrite: false, clearcoat: 1}),
			stain: new THREE.MeshBasicMaterial({color: '#6F5A3E', transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide}),
		}),
		[],
	);
export type WaterMats = ReturnType<typeof useWaterMats>;

// ---------------------------------------------------------------------------
// Rain
// ---------------------------------------------------------------------------

type Drop = {x: number; z: number; y0: number; v: number; gate: number};
const makeDrops = (n: number, seed: number, box: {x: [number, number]; z: [number, number]}) => {
	const r = mulberry32(seed);
	return Array.from({length: n}, (): Drop => ({x: box.x[0] + r() * (box.x[1] - box.x[0]), z: box.z[0] + r() * (box.z[1] - box.z[0]), y0: r(), v: 9 + r() * 3, gate: r()}));
};
const FAR = makeDrops(5200, 11, {x: [-16, 22], z: [-34, -0.05]});
const NEAR = makeDrops(1600, 23, {x: [-4, 4], z: [-4.5, -0.05]});

/** Instanced rain streaks: a wide layer over the kampung + a dense layer around `near`. */
export const Rain: React.FC<{t: number; k: number; mats: WaterMats; near: V3}> = ({t, k, mats, near}) => {
	const far = useRef<THREE.InstancedMesh>(null);
	const nr = useRef<THREE.InstancedMesh>(null);
	const geo = useMemo(() => {
		const g = new THREE.BoxGeometry(0.012, 0.38, 0.012);
		g.rotateZ(0.1);
		return g;
	}, []);
	useLayoutEffect(() => {
		const m = new THREE.Matrix4();
		const zero = new THREE.Matrix4().makeScale(0, 0, 0);
		const fill = (mesh: THREE.InstancedMesh | null, drops: Drop[], H: number, base: number, off: V3) => {
			if (!mesh) return;
			drops.forEach((d, i) => {
				const x = d.x + off[0];
				const z = Math.min(-0.03, d.z + off[2]);
				const y = base + H - frac(d.y0 + (t * d.v) / H) * H;
				if (d.gate > k || underRoof(x, z, y) || y < 0) mesh.setMatrixAt(i, zero);
				else mesh.setMatrixAt(i, m.makeTranslation(x + (y - base) * 0.1, y, z));
			});
			mesh.instanceMatrix.needsUpdate = true;
		};
		fill(far.current, FAR, 16, 0, [0, 0, 0]);
		fill(nr.current, NEAR, 6, Math.max(0, near[1] - 2), [near[0], 0, near[2]]);
	});
	if (k <= 0.01) return null;
	return (
		<>
			<instancedMesh ref={far} args={[geo, mats.rain, FAR.length]} frustumCulled={false} renderOrder={6} />
			<instancedMesh ref={nr} args={[geo, mats.rain, NEAR.length]} frustumCulled={false} renderOrder={6} />
		</>
	);
};

// ---------------------------------------------------------------------------
// Run-off on the roof: marching water lines from both high eaves into the middle talang
// ---------------------------------------------------------------------------

const RUN_Z = [-0.25, -1.2, -2.3, -3.4, -4.5, -5.6];
export const RunOff: React.FC<{t: number; k: number}> = ({t, k}) => {
	const lines = useMemo(
		() =>
			RUN_Z.flatMap((z, i) =>
				[-1, 1].map((s) => {
					const pts: V3[] = [];
					for (let j = 0; j <= 10; j++) {
						const u = ROOF.eave - 0.1 - (j / 10) * (ROOF.eave - 0.1 - ROOF.talang.w - 0.04);
						const x = s * u;
						pts.push([x, ROOF.tileTop(x) + 0.012, z + Math.sin(j * 1.7 + i) * 0.03]);
					}
					return {pts, key: `${z}${s}`, ph: i * 0.37 + (s > 0 ? 0.2 : 0)};
				}),
			),
		[],
	);
	if (k <= 0.01) return null;
	return (
		<>
			{lines.map((l) => (
				<Line key={l.key} points={l.pts} color="#7FC3EA" lineWidth={5} dashed dashSize={0.22} gapSize={0.16} dashOffset={-(t * 2.4 + l.ph)} transparent opacity={0.85 * k} renderOrder={8} />
			))}
		</>
	);
};

// ---------------------------------------------------------------------------
// Overflow + leaks
// ---------------------------------------------------------------------------

/** Where the talang spills (x = ±rim) and where the water comes through the plafon. */
const SPILL_Z = [-0.12, -0.9, -1.9, -2.9, -3.9, -4.9];
const LEAKS: {x: number; z: number; at: number; r: number}[] = [
	{x: 0.12, z: -0.35, at: 0.0, r: 1},
	{x: -0.22, z: -1.45, at: 0.35, r: 0.8},
	{x: 0.3, z: -2.6, at: 0.7, r: 1.1},
	{x: -0.1, z: -3.7, at: 1.0, r: 0.9},
	{x: 0.18, z: -4.9, at: 1.3, r: 0.8},
];
const PLAFON = ROOF.plafon;

/** A falling stream: a thin translucent column + drops running down it. */
const Stream: React.FC<{top: V3; bottom: number; t: number; k: number; mats: WaterMats; seed: number; r?: number}> = ({top, bottom, t, k, mats, seed, r = 0.011}) => {
	const h = (top[1] - bottom) * k;
	if (h < 0.01) return null;
	const rnd = mulberry32(seed);
	const drops = Array.from({length: 6}, () => ({ph: rnd(), dx: (rnd() - 0.5) * 0.03}));
	return (
		<group>
			<mesh position={[top[0], top[1] - h / 2, top[2]]} material={mats.stream} renderOrder={7}>
				<cylinderGeometry args={[r * 0.8, r * 1.2, h, 8, 1, true]} />
			</mesh>
			{drops.map((d, i) => {
				const y = top[1] - frac(d.ph + t * 1.6) * (top[1] - bottom);
				if (y < top[1] - h) return null;
				return (
					<mesh key={i} position={[top[0] + d.dx, y, top[2]]} scale={[1, 2.6, 1]} material={mats.drop} renderOrder={7}>
						<sphereGeometry args={[r * 1.5, 8, 6]} />
					</mesh>
				);
			})}
		</group>
	);
};

/** Splash crown + droplets where a stream lands. */
const Splash: React.FC<{at: V3; t: number; k: number; mats: WaterMats; seed: number}> = ({at, t, k, mats, seed}) => {
	const seeds = useMemo(() => {
		const r = mulberry32(seed);
		return Array.from({length: 10}, () => ({a: r() * Math.PI * 2, s: 0.4 + r() * 0.6, ph: r()}));
	}, [seed]);
	if (k <= 0.05) return null;
	const life = 0.45;
	return (
		<>
			{seeds.map((s, i) => {
				const ph = frac(s.ph + t / life);
				const up = 0.14 * s.s * 4 * ph * (1 - ph);
				const out = 0.14 * s.s * ph;
				return (
					<mesh key={i} position={[at[0] + Math.cos(s.a) * out, at[1] + up, at[2] + Math.sin(s.a) * out * 0.6]} material={mats.drop} renderOrder={7}>
						<sphereGeometry args={[0.012, 6, 5]} />
					</mesh>
				);
			})}
		</>
	);
};

/**
 * `spill` 0..1: water over the talang rims onto the plafon; `leak` 0..1: stains spread and streams
 * fall through the plafon (each leak starts a bit later); `pool` 0..1: the puddle on the floor.
 */
export const Leaks: React.FC<{t: number; spill: number; leak: number; pool: number; mats: WaterMats}> = ({t, spill, leak, pool, mats}) => {
	const rim = ROOF.talang.rim;
	const w = ROOF.talang.w + 0.015;
	return (
		<group>
			{/* over the rims, down to the plafon top */}
			{spill > 0.01
				? SPILL_Z.flatMap((z, i) =>
						[-1, 1].map((s) => <Stream key={`s${i}${s}`} top={[s * (w + 0.01), rim, z]} bottom={PLAFON + 0.02} t={t + i * 0.13} k={clamp01(spill * 1.3 - i * 0.05)} mats={mats} seed={i * 7 + (s > 0 ? 1 : 2)} r={0.014} />),
					)
				: null}
			{/* sheet of water riding the rim */}
			{spill > 0.01
				? [-1, 1].map((s) => (
						<mesh key={`sheet${s}`} position={[s * (w + 0.004), rim + 0.004, -2.75]} material={mats.stream} renderOrder={7}>
							<boxGeometry args={[0.012, 0.012, 5.5 * clamp01(spill * 1.5)]} />
						</mesh>
					))
				: null}
			{LEAKS.map((l, i) => {
				const kk = clamp01((leak * 2.2 - l.at) / 1);
				if (kk <= 0.01) return null;
				return (
					<group key={i}>
						{/* stain on the underside of the plafon */}
						<mesh position={[l.x, PLAFON - 0.004, l.z]} rotation={[Math.PI / 2, 0, 0]} scale={[0.45 * l.r * kk + 0.05, 0.38 * l.r * kk + 0.05, 1]} material={mats.stain} renderOrder={4}>
							<circleGeometry args={[1, 40]} />
						</mesh>
						<mesh position={[l.x + 0.05, PLAFON - 0.005, l.z - 0.03]} rotation={[Math.PI / 2, 0, 0]} scale={[0.25 * l.r * kk + 0.03, 0.2 * l.r * kk + 0.03, 1]} material={mats.stain} renderOrder={4}>
							<circleGeometry args={[1, 32]} />
						</mesh>
						<Stream top={[l.x, PLAFON - 0.01, l.z]} bottom={FL + 0.005} t={t + i * 0.21} k={clamp01(kk * 1.6 - 0.3)} mats={mats} seed={100 + i} r={0.016 * l.r} />
						<Splash at={[l.x, FL + 0.01, l.z]} t={t + i * 0.11} k={clamp01(kk * 1.6 - 0.6)} mats={mats} seed={200 + i} />
					</group>
				);
			})}
			{/* the puddle spreading over the keramik */}
			{pool > 0.01 ? (
				<>
					<mesh position={[0.05, FL + 0.004, -2.4]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.9 * pool + 0.1, 2.6 * pool + 0.1, 1]} material={mats.puddle} renderOrder={3}>
						<circleGeometry args={[1, 64]} />
					</mesh>
					<mesh position={[0.3, FL + 0.005, -0.9]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.1 * pool + 0.05, 0.85 * pool + 0.05, 1]} material={mats.puddle} renderOrder={3}>
						<circleGeometry args={[1, 48]} />
					</mesh>
				</>
			) : null}
		</group>
	);
};

/** Wet ground after the rain: a darker sheen on the yard that slowly dries. */
export const WetYard: React.FC<{k: number}> = ({k}) => {
	const mat = useMemo(() => new THREE.MeshBasicMaterial({color: '#2D2A22', transparent: true, opacity: 0.18, depthWrite: false}), []);
	mat.opacity = 0.2 * k;
	if (k <= 0.01) return null;
	return (
		<mesh position={[5.0, 0.012, -3.2]} rotation={[-Math.PI / 2, 0, 0]} material={mat} renderOrder={2}>
			<planeGeometry args={[5.0, 6.2]} />
		</mesh>
	);
};
