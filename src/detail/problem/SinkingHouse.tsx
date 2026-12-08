/**
 * MASALAH #1 — a house built straight on soft topsoil (no foundation) tilts and sinks.
 * Ground is sectioned at z = 0; the strata dip under the heavy side and a red
 * pressure bulb shows where the soil is squeezed. Style comes from a Theme.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {ThreeCanvas} from '@remotion/three';
import {Edges, Line, PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {type V3, boxFromBounds, csgSubtract, worldUV} from '../geometry';
import {mulberry32} from '../textures';
import {Inst} from '../primitives';
import {THEMES, type SceneMats, type StyleId, type Theme, pressureTexture} from './themes';
import {ProblemOverlay} from './ProblemOverlay';

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

export const HOUSE = {x0: -2.5, x1: 2.5, z0: -6.1, slab: 0.15, wallT: 0.15, wallTop: 3.0};
export const TILT = (6 * Math.PI) / 180;
const PIVOT = new THREE.Vector3(HOUSE.x0, 0, 0);
const GROUND = {x: 15, zBack: -26, bottom: -14};
const L = {grass: -0.05, topsoil: -0.6, clay: -2.2};
const dip = (x: number, amp: number, w: number) => amp * Math.exp(-(((x - 1.3) / w) ** 2));
export const b1 = (x: number) => L.topsoil - dip(x, 0.34, 1.7);
export const b2 = (x: number) => L.clay - dip(x, 0.15, 2.3);

const tiltMatrix = new THREE.Matrix4()
	.makeTranslation(PIVOT.x, PIVOT.y, PIVOT.z)
	.multiply(new THREE.Matrix4().makeRotationZ(-TILT))
	.multiply(new THREE.Matrix4().makeTranslation(-PIVOT.x, -PIVOT.y, -PIVOT.z));

/** House-local point → world (after the tilt). */
export const tilted = (p: V3): V3 => {
	const v = new THREE.Vector3(...p).applyMatrix4(tiltMatrix);
	return [v.x, v.y, v.z];
};
/** Slab bottom line in world space (y at x). */
export const pocketY = (x: number) => -(x - HOUSE.x0) * Math.tan(TILT);

const ROOF = {over: 0.55, pitch: Math.PI / 6, t: 0.12};
export const RIDGE_Y = HOUSE.wallTop + HOUSE.x1 * Math.tan(ROOF.pitch) + ROOF.t;

export const CAMERA = {position: [6.8, 9.2, 19.2] as V3, target: [0.3, 1.65, -2.4] as V3, fov: 42};

// ---------------------------------------------------------------------------
// Ground: strata as extruded section profiles; pocket where the slab sank
// ---------------------------------------------------------------------------

const profile = (top: (x: number) => number, bot: (x: number) => number, x0 = -GROUND.x, x1 = GROUND.x) => {
	const xs: number[] = [];
	for (let x = x0; x < x1; x += 0.1) xs.push(x);
	xs.push(x1);
	const s = new THREE.Shape();
	s.moveTo(x0, bot(x0));
	for (const x of xs) s.lineTo(x, bot(x));
	for (const x of [...xs].reverse()) s.lineTo(x, top(x));
	s.closePath();
	const g = new THREE.ExtrudeGeometry(s, {depth: -GROUND.zBack, bevelEnabled: false, curveSegments: 1});
	g.translate(0, 0, GROUND.zBack);
	return g;
};

const Ground: React.FC<{m: SceneMats; theme: Theme}> = ({m, theme}) => {
	const geos = useMemo(() => {
		const pocket = boxFromBounds([HOUSE.x0, 0, HOUSE.z0], [HOUSE.x1, 3, 0.5]).applyMatrix4(tiltMatrix);
		return {
			grass: worldUV(csgSubtract(profile(() => 0, () => L.grass), [pocket]), 1),
			topsoil: worldUV(csgSubtract(profile(() => L.grass, b1), [pocket]), 1),
			clay: worldUV(profile(b1, b2), 1),
			hard: worldUV(profile(b2, () => GROUND.bottom), 1),
		};
	}, []);

	const ink = useMemo(() => {
		const Z = 0.003;
		const xs: number[] = [];
		for (let x = -GROUND.x; x <= GROUND.x + 1e-6; x += 0.1) xs.push(x);
		const top: V3[] = [];
		for (const x of xs) {
			const inHouse = x > HOUSE.x0 && x < HOUSE.x1 - 0.02;
			top.push([x, inHouse ? pocketY(x) : 0, Z]);
		}
		const lines: V3[][] = [
			top,
			xs.map((x): V3 => [x, b1(x), Z]),
			xs.map((x): V3 => [x, b2(x), Z]),
			[[GROUND.x, 0, Z], [GROUND.x, GROUND.bottom, Z]],
			[[-GROUND.x, 0, Z], [-GROUND.x, GROUND.bottom, Z]],
			// right end face strata + top edge
			[[GROUND.x, 0, 0], [GROUND.x, 0, GROUND.zBack]],
			[[GROUND.x, b1(GROUND.x), 0], [GROUND.x, b1(GROUND.x), GROUND.zBack]],
			[[GROUND.x, b2(GROUND.x), 0], [GROUND.x, b2(GROUND.x), GROUND.zBack]],
		];
		if (theme.id !== 'blueprint') lines.splice(2, 0, xs.map((x): V3 => [x, L.grass, Z]).filter(([x]) => x < HOUSE.x0 || x > HOUSE.x1));
		return lines;
	}, [theme.id]);

	return (
		<group>
			<mesh geometry={geos.grass} material={m.grass} receiveShadow />
			<mesh geometry={geos.topsoil} material={m.topsoil} receiveShadow />
			<mesh geometry={geos.clay} material={m.clay} receiveShadow />
			<mesh geometry={geos.hard} material={m.hard} receiveShadow />
			{theme.ink ? ink.map((pts, i) => <Line key={i} points={pts} color={theme.ink!.color} lineWidth={theme.ink!.width} />) : null}
		</group>
	);
};

// ---------------------------------------------------------------------------
// House (built in local coords, then tilted as one piece)
// ---------------------------------------------------------------------------

const Box: React.FC<{min: V3; max: V3; mat: THREE.Material; section?: THREE.Material; theme: Theme; uv?: number}> = ({min, max, mat, section, theme, uv = 1}) => {
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const geo = useMemo(() => worldUV(boxFromBounds(min, max), uv), [min.join(), max.join(), uv]);
	const material = useMemo(() => (section ? [mat, mat, mat, mat, section, mat] : mat), [mat, section]);
	return (
		<mesh geometry={geo} material={material} castShadow receiveShadow>
			{theme.ink ? <Edges threshold={15} color={theme.ink.color} lineWidth={theme.ink.width} /> : null}
		</mesh>
	);
};

const WIN_BACK = {x0: -1.8, x1: -0.6, y0: 1.05, y1: 2.25};
const WIN_RIGHT = {z0: -4.6, z1: -3.2, y0: 1.05, y1: 2.25};

const House: React.FC<{m: SceneMats; theme: Theme}> = ({m, theme}) => {
	const {x0, x1, z0, slab, wallT: t, wallTop} = HOUSE;
	const y0 = slab;
	const sec = m.wallSection;
	const roofs = useMemo(() => {
		const run = x1 + ROOF.over;
		const yEave = wallTop - ROOF.over * Math.tan(ROOF.pitch);
		return [-1, 1].map((side) => {
			const len = run / Math.cos(ROOF.pitch);
			const g = new THREE.BoxGeometry(len, ROOF.t, -z0 + 0.6);
			g.translate(0, ROOF.t / 2, 0);
			g.rotateZ(-side * ROOF.pitch);
			g.translate((side * run) / 2, yEave + (run / 2) * Math.tan(ROOF.pitch), (z0 - 0.6) / 2);
			// keep only z <= 0 (section) by clamping vertices
			const p = g.getAttribute('position');
			for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setZ(i, 0);
			return worldUV(g, 1);
		});
	}, [x1, z0, wallTop]);
	const gable = useMemo(() => {
		const s = new THREE.Shape();
		s.moveTo(x0, wallTop);
		s.lineTo(x1, wallTop);
		s.lineTo(0, wallTop + x1 * Math.tan(ROOF.pitch));
		s.closePath();
		const g = new THREE.ExtrudeGeometry(s, {depth: t, bevelEnabled: false});
		g.translate(0, 0, z0);
		return worldUV(g, 1);
	}, [x0, x1, z0, t, wallTop]);
	const roofMats = useMemo(() => [m.roof, m.roof, m.roof, m.roof, m.roofSection, m.roof], [m]);

	// Cracks (house-local), drawn as ink zigzags
	const cracks = useMemo(() => {
		const rnd = mulberry32(3);
		const zig = (a: V3, b: V3, n: number, amp: number, axis: 'x' | 'z'): V3[] => {
			const out: V3[] = [];
			for (let i = 0; i <= n; i++) {
				const k = i / n;
				const p: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
				if (i > 0 && i < n) {
					const j = (rnd() - 0.5) * amp;
					if (axis === 'z') p[2] += j;
					else p[0] += j;
					p[1] += (rnd() - 0.5) * amp * 0.5;
				}
				out.push(p);
			}
			return out;
		};
		const xr = x1 + 0.004;
		const zb = z0 + t + 0.004;
		return [
			zig([xr, WIN_RIGHT.y0, WIN_RIGHT.z1], [xr, y0 + 0.05, WIN_RIGHT.z1 + 1.3], 9, 0.14, 'z'),
			zig([xr, WIN_RIGHT.y1, WIN_RIGHT.z0], [xr, wallTop - 0.02, WIN_RIGHT.z0 - 0.8], 7, 0.12, 'z'),
			zig([xr, 0.9, -0.5], [xr, 2.6, -1.3], 8, 0.12, 'z'),
			zig([WIN_BACK.x1, WIN_BACK.y1, zb], [WIN_BACK.x1 + 0.9, wallTop - 0.02, zb], 7, 0.12, 'x'),
			zig([WIN_BACK.x1, WIN_BACK.y0, zb], [WIN_BACK.x1 + 1.1, y0 + 0.05, zb], 8, 0.14, 'x'),
		];
	}, [x1, z0, t, y0, wallTop]);
	const crackColor = theme.id === 'blueprint' ? theme.danger : theme.id === 'clay-diorama' ? '#8A5A44' : '#1A1A1A';

	return (
		<group matrixAutoUpdate={false} matrix={tiltMatrix}>
			{/* slab lantai, right on the ground: no foundation */}
			<Box min={[x0, 0, z0]} max={[x1, slab, 0]} mat={m.slab} section={sec} theme={theme} uv={2} />
			{/* side walls (sectioned at z = 0) */}
			<Box min={[x0, y0, z0]} max={[x0 + t, wallTop, 0]} mat={m.wall} section={sec} theme={theme} />
			{/* right wall with window opening */}
			<Box min={[x1 - t, y0, WIN_RIGHT.z1]} max={[x1, wallTop, 0]} mat={m.wall} section={sec} theme={theme} />
			<Box min={[x1 - t, y0, z0]} max={[x1, wallTop, WIN_RIGHT.z0]} mat={m.wall} theme={theme} />
			<Box min={[x1 - t, y0, WIN_RIGHT.z0]} max={[x1, WIN_RIGHT.y0, WIN_RIGHT.z1]} mat={m.wall} theme={theme} />
			<Box min={[x1 - t, WIN_RIGHT.y1, WIN_RIGHT.z0]} max={[x1, wallTop, WIN_RIGHT.z1]} mat={m.wall} theme={theme} />
			{/* back wall with window opening */}
			<Box min={[x0 + t, y0, z0]} max={[WIN_BACK.x0, wallTop, z0 + t]} mat={m.wall} theme={theme} />
			<Box min={[WIN_BACK.x1, y0, z0]} max={[x1 - t, wallTop, z0 + t]} mat={m.wall} theme={theme} />
			<Box min={[WIN_BACK.x0, y0, z0]} max={[WIN_BACK.x1, WIN_BACK.y0, z0 + t]} mat={m.wall} theme={theme} />
			<Box min={[WIN_BACK.x0, WIN_BACK.y1, z0]} max={[WIN_BACK.x1, wallTop, z0 + t]} mat={m.wall} theme={theme} />
			{/* glass */}
			<Box min={[WIN_BACK.x0, WIN_BACK.y0, z0 + 0.06]} max={[WIN_BACK.x1, WIN_BACK.y1, z0 + 0.08]} mat={m.glass} theme={theme} />
			<Box min={[x1 - 0.08, WIN_RIGHT.y0, WIN_RIGHT.z0]} max={[x1 - 0.06, WIN_RIGHT.y1, WIN_RIGHT.z1]} mat={m.glass} theme={theme} />
			{/* gable + roof */}
			<mesh geometry={gable} material={m.wall} castShadow>
				{theme.ink ? <Edges threshold={15} color={theme.ink.color} lineWidth={theme.ink.width} /> : null}
			</mesh>
			{roofs.map((g, i) => (
				<mesh key={i} geometry={g} material={roofMats} castShadow receiveShadow>
					{theme.ink ? <Edges threshold={15} color={theme.ink.color} lineWidth={theme.ink.width} /> : null}
				</mesh>
			))}
			{cracks.map((pts, i) => (
				<Line key={i} points={pts} color={crackColor} lineWidth={theme.id === 'bold-poster' ? 4 : 3} />
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Danger: load arrows, pressure bulb on the section, heave mound
// ---------------------------------------------------------------------------

const Arrow: React.FC<{from: V3; to: V3; r: number; mat: THREE.Material; theme: Theme}> = ({from, to, r, mat, theme}) => {
	const {pos, quat, len} = useMemo(() => {
		const a = new THREE.Vector3(...from);
		const b = new THREE.Vector3(...to);
		const d = b.clone().sub(a);
		return {pos: a, quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), len: d.length()};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [from.join(), to.join()]);
	const head = Math.min(len * 0.45, r * 4.5);
	const geo = useMemo(() => {
		const shaft = new THREE.CylinderGeometry(r, r, len - head, 16);
		shaft.translate(0, (len - head) / 2, 0);
		const cone = new THREE.ConeGeometry(r * 2.4, head, 20);
		cone.translate(0, len - head / 2, 0);
		return mergeGeometries([shaft.toNonIndexed(), cone.toNonIndexed()]);
	}, [r, len, head]);
	return (
		<mesh geometry={geo} material={mat} position={pos} quaternion={quat} renderOrder={5}>
			{theme.ink ? <Edges threshold={30} color={theme.ink.color} lineWidth={theme.ink.width} /> : null}
		</mesh>
	);
};

const Danger: React.FC<{m: SceneMats; theme: Theme}> = ({m, theme}) => {
	const bulb = useMemo(() => {
		const mat = new THREE.MeshBasicMaterial({map: pressureTexture(theme.pressure), transparent: true, depthWrite: false});
		return mat;
	}, [theme.pressure]);
	const Z = 0.02;
	return (
		<group>
			{/* pressure bulb: stronger under the heavy (sinking) side */}
			<mesh position={[1.3, -1.15, 0.006]} scale={[4.2, 2.6, 1]} material={bulb} renderOrder={2}>
				<planeGeometry args={[1, 1]} />
			</mesh>
			<mesh position={[-1.7, -0.75, 0.006]} scale={[2.2, 1.2, 1]} material={bulb} renderOrder={2}>
				<planeGeometry args={[1, 1]} />
			</mesh>
			{/* beban turun langsung ke tanah lunak */}
			{[-2.1, -0.5, 1.0, 2.25].map((x, i) => {
				const y = pocketY(x) - 0.08;
				const len = 0.45 + i * 0.22;
				return <Arrow key={x} from={[x, y, Z]} to={[x, y - len, Z]} r={0.045} mat={m.danger} theme={theme} />;
			})}
			{/* big load arrow above the roof */}
			<Arrow from={[0.35, RIDGE_Y + 1.9, -3]} to={[0.45, RIDGE_Y + 0.45, -3]} r={0.11} mat={m.danger} theme={theme} />
		</group>
	);
};

/** Dashed outline of where the house section *should* be (level, untilted). */
const Ghost: React.FC<{theme: Theme}> = ({theme}) => {
	const {x0, x1, wallTop} = HOUSE;
	const eave = wallTop - ROOF.over * Math.tan(ROOF.pitch);
	const Z = 0.05;
	const pts: V3[] = [
		[x0, 0, Z],
		[x1, 0, Z],
		[x1, wallTop, Z],
		[x1 + ROOF.over, eave, Z],
		[0, RIDGE_Y, Z],
		[x0 - ROOF.over, eave, Z],
		[x0, wallTop, Z],
		[x0, 0, Z],
	];
	const color = theme.id === 'blueprint' ? '#8FC1FF' : theme.id === 'clay-diorama' ? '#7A6A60' : '#1E1E1E';
	return (
		<>
			<Line points={pts} color={color} lineWidth={theme.id === 'bold-poster' ? 3.5 : 2.4} dashed dashSize={0.18} gapSize={0.12} transparent opacity={0.85} />
			<Line points={[[x0 - 1.2, 0, Z], [x1 + 1.2, 0, Z]]} color={theme.danger} lineWidth={theme.id === 'bold-poster' ? 3.5 : 2.4} dashed dashSize={0.18} gapSize={0.12} />
		</>
	);
};

const Bushes: React.FC<{m: SceneMats}> = ({m}) => {
	const pts: [number, number, number, number][] = [
		[-5.2, 0, -2.4, 0.55],
		[-4.6, 0, -1.6, 0.4],
		[5.3, 0, -6.6, 0.6],
		[4.7, 0, -7.4, 0.42],
		[-6.4, 0, -9.0, 0.7],
	];
	return (
		<>
			{pts.map(([x, y, z, r], i) => (
				<mesh key={i} position={[x, y + r * 0.7, z]} material={m.bush} castShadow>
					<sphereGeometry args={[r, 32, 24]} />
				</mesh>
			))}
		</>
	);
};

const Tufts: React.FC<{m: SceneMats}> = ({m}) => {
	const data = useMemo(() => {
		const rnd = mulberry32(77);
		const blades = [0, 1, 2].map((k) => {
			const h = 0.08 + k * 0.025;
			const g = new THREE.ConeGeometry(0.012, h, 3);
			g.translate(0, h / 2, 0);
			g.rotateZ((k - 1) * 0.35);
			g.rotateY(k * 2.1);
			g.translate((k - 1) * 0.012, 0, (k % 2) * 0.01);
			return g;
		});
		const geo = mergeGeometries(blades);
		const out: THREE.Matrix4[] = [];
		while (out.length < 7000) {
			const x = (rnd() - 0.5) * 2 * (GROUND.x - 0.2);
			const z = -0.05 - rnd() ** 1.3 * 22;
			if (x > HOUSE.x0 - 0.15 && x < HOUSE.x1 + 0.2 && z > HOUSE.z0 - 0.15) continue;
			const sc = 0.8 + rnd() * 0.8;
			out.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6.28, 0)), new THREE.Vector3(sc, sc, sc)));
		}
		return {geo, out};
	}, []);
	const mat = useMemo(() => new THREE.MeshToonMaterial({color: '#8C9A62'}), []);
	void m;
	return <Inst geo={data.geo} mat={mat} mats={data.out} />;
};

// ---------------------------------------------------------------------------
// Stage
// ---------------------------------------------------------------------------

const Camera: React.FC = () => {
	const ref = useRef<THREE.PerspectiveCamera>(null);
	useLayoutEffect(() => {
		ref.current?.lookAt(...CAMERA.target);
		ref.current?.updateProjectionMatrix();
	});
	return <PerspectiveCamera ref={ref} makeDefault position={CAMERA.position} fov={CAMERA.fov} near={0.1} far={120} />;
};

const Scene: React.FC<{theme: Theme}> = ({theme}) => {
	const m = useMemo(() => theme.mats(), [theme]);
	const L2 = theme.lights;
	return (
		<>
			{theme.bg2 ? null : <color attach="background" args={[theme.bg]} />}
			{theme.fog ? <fog attach="fog" args={[theme.bg, theme.fog[0], theme.fog[1]]} /> : null}
			<Camera />
			<ambientLight intensity={L2.ambient} />
			{L2.hemi ? <hemisphereLight intensity={L2.hemi} color="#FFFFFF" groundColor="#E8CDB5" /> : null}
			{L2.key ? (
				<directionalLight
					position={L2.keyPos}
					intensity={L2.key}
					castShadow={!!theme.shadows}
					shadow-mapSize={[4096, 4096]}
					shadow-bias={-0.0004}
					shadow-normalBias={0.02}
					shadow-radius={theme.shadows === 'soft' ? 8 : 1}
					shadow-camera-left={-12}
					shadow-camera-right={12}
					shadow-camera-top={12}
					shadow-camera-bottom={-12}
					shadow-camera-near={1}
					shadow-camera-far={45}
				/>
			) : null}
			<Ground m={m} theme={theme} />
			<House m={m} theme={theme} />
			<Danger m={m} theme={theme} />
			<Ghost theme={theme} />
			{theme.bushes ? <Bushes m={m} /> : null}
			{theme.grassTufts ? <Tufts m={m} /> : null}
		</>
	);
};

export const SinkingHouse: React.FC<{style: StyleId; showOverlay?: boolean}> = ({style, showOverlay = true}) => {
	const {width, height} = useVideoConfig();
	const theme = THEMES[style];
	const bg = theme.bg2 ? `linear-gradient(180deg, ${theme.bg} 0%, ${theme.bg2} 100%)` : theme.bg;
	return (
		<AbsoluteFill style={{background: bg}}>
			<ThreeCanvas
				width={width}
				height={height}
				flat
				shadows={theme.shadows === 'soft' ? 'soft' : theme.shadows === 'percentage' ? 'percentage' : false}
				gl={{antialias: true, alpha: !!theme.bg2}}
				onCreated={({gl}) => {
					gl.localClippingEnabled = true;
				}}
			>
				<Scene theme={theme} />
			</ThreeCanvas>
			{showOverlay ? (
				<ProblemOverlay theme={theme} />
			) : null}
		</AbsoluteFill>
	);
};

