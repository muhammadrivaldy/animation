/**
 * Detail scene: pondasi cakar ayam di dalam tanah — full-bleed site cutaway.
 * The ground is sliced at z = 0 through the pit and the footing, so the
 * section shows soil strata, sand, lantai kerja, concrete and rebar.
 * 1 unit = 1 m. Rebar & strings are drawn ~1.7× thicker than real for legibility.
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {ThreeCanvas} from '@remotion/three';
import {Outlines, PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {INK} from '../components/materials/ToonMaterial';
import {stirrupGeometry} from '../components/construction/ProceduralRecipes';
import {mulberry32} from './textures';
import {Bar, BentBar, Block, CementBags, Cangkul, Ember, Gerobak, Ink, Inst, RebarBundle, SpoilHeap, type Mats, useMats} from './primitives';
import {type V3, boxFromBounds, csgSubtract, squareFrustum, worldUV} from './geometry';
import {DetailOverlay} from './DetailOverlay';
import {BACK_PITS, BLOCK, CAMERA, L, MAIN_PIT, PIT, pitHalfAt} from './config';

// ---------------------------------------------------------------------------
// Dimensions
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Ground: strata cut by the pits, sliced at z = 0
// ---------------------------------------------------------------------------

const pitCutter = (c: [number, number]) => {
	const extra = 0.6;
	return squareFrustum(c, L.pitBottom, PIT.bottom, extra, pitHalfAt(extra));
};

const Ground: React.FC<{m: Mats}> = ({m}) => {
	const layers = useMemo(() => {
		const cutters = [MAIN_PIT, ...BACK_PITS].map(pitCutter);
		const layer = (top: number, bottom: number) =>
			worldUV(csgSubtract(boxFromBounds([-BLOCK.x, bottom, BLOCK.zBack], [BLOCK.x, top, 0]), cutters), 1);
		return {
			grass: layer(0, L.grass),
			humus: layer(L.grass, L.humus),
			clay: layer(L.humus, L.clay),
			hard: layer(L.clay, L.hard),
		};
	}, []);

	const ink = useMemo(() => {
		const lines: V3[][] = [];
		const X = BLOCK.x;
		const h = pitHalfAt;
		// Section face (z = 0): top edge, strata boundaries, pit trapezoid
		const z = 0.002;
		for (const y of [0, L.humus, L.clay]) {
			lines.push([[-X, y, z], [-h(y), y, z]], [[h(y), y, z], [X, y, z]]);
		}
		lines.push([[-h(0), 0, z], [-PIT.bottom, L.pitBottom, z], [PIT.bottom, L.pitBottom, z], [h(0), 0, z]]);
		// Main pit (half): rim, back corners, bottom, strata rings on the walls
		const ring = (cx: number, cz: number, y: number, full: boolean): V3[] => {
			const s = h(y);
			return full
				? [[cx - s, y, cz - s], [cx + s, y, cz - s], [cx + s, y, cz + s], [cx - s, y, cz + s], [cx - s, y, cz - s]]
				: [[cx - s, y, 0], [cx - s, y, cz - s], [cx + s, y, cz - s], [cx + s, y, 0]];
		};
		for (const y of [0, L.humus, L.clay, L.pitBottom]) lines.push(ring(0, 0, y, false));
		for (const sx of [-1, 1]) lines.push([[sx * h(0), 0, -h(0)], [sx * PIT.bottom, L.pitBottom, -PIT.bottom]]);
		// Back pits (full)
		for (const [cx, cz] of BACK_PITS) {
			for (const y of [0, L.humus, L.clay, L.pitBottom]) lines.push(ring(cx, cz, y, true));
			for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
				lines.push([[cx + sx * h(0), 0, cz + sz * h(0)], [cx + sx * PIT.bottom, L.pitBottom, cz + sz * PIT.bottom]]);
		}
		return lines;
	}, []);

	return (
		<group>
			<mesh geometry={layers.grass} material={m.grass} receiveShadow />
			<mesh geometry={layers.humus} material={m.humus} receiveShadow />
			<mesh geometry={layers.clay} material={m.clay} receiveShadow />
			<mesh geometry={layers.hard} material={m.hard} receiveShadow />
			<Ink lines={ink} />
		</group>
	);
};

// ---------------------------------------------------------------------------
// Main foundation in section
// ---------------------------------------------------------------------------

const R13 = 0.011; // D13, drawn ~1.7×
const R8 = 0.0075; // Ø8, drawn ~1.9×

const MainFoundation: React.FC<{m: Mats}> = ({m}) => {
	const sandGeo = useMemo(() => {
		const half = (y: number) => pitHalfAt(y) - 0.002;
		const g = squareFrustum([0, 0], L.pitBottom, half(L.pitBottom), L.sandTop, half(L.sandTop));
		return worldUV(csgSubtract(g, [boxFromBounds([-9, -9, 0], [9, 9, 9])]), 2);
	}, []);

	const yMat = L.lkTop + 0.05 + R13; // bottom mat with 5 cm decking
	const stirrupsAbove = useMemo(() => {
		const out: THREE.BufferGeometry[] = [];
		for (let y = L.pedTop + 0.12; y < L.stekTop - 0.05; y += 0.15) {
			const g = stirrupGeometry(0.17, 0.17, R8, 0.025);
			g.translate(0, y, -0.06);
			out.push(g);
		}
		return mergeGeometries(out);
	}, []);

	const zBars = [-0.3, -0.15, 0, 0.15, 0.3];
	const colX = [-0.06, 0.06];

	return (
		<group>
			{/* Urugan pasir 10 cm */}
			<mesh geometry={sandGeo} material={m.sand} receiveShadow />
			<Ink lines={[[[-pitHalfAt(L.sandTop), L.sandTop, 0.002], [pitHalfAt(L.sandTop), L.sandTop, 0.002]]]} width={1.5} />

			{/* Lantai kerja 5 cm */}
			<Block min={[-0.5, L.sandTop, -0.56]} max={[0.5, L.lkTop, 0]} mat={m.concrete} sectionMat={m.section} uvScale={2} />

			{/* Beton decking (tahu beton) 5 cm */}
			{[[-0.25, -0.05], [0.25, -0.05], [-0.25, -0.33], [0.25, -0.33]].map(([x, z], i) => (
				<Block key={i} min={[x - 0.025, L.lkTop, z - 0.025]} max={[x + 0.025, L.lkTop + 0.05, z + 0.025]} mat={m.concrete} />
			))}

			{/* Telapak 80×80×25 + kolom pedestal 20×20 (back half, sectioned) */}
			<Block min={[-0.4, L.lkTop, -0.46]} max={[0.4, L.footTop, 0]} mat={m.concrete} sectionMat={m.section} uvScale={2} />
			<Block min={[-0.1, L.footTop, -0.16]} max={[0.1, L.pedTop, 0]} mat={m.concrete} sectionMat={m.section} uvScale={2} />

			{/* Anyaman besi bawah: bar along X on the section face + cut bars along Z */}
			<BentBar pts={[[-0.36, yMat + 0.16, 0], [-0.36, yMat, 0], [0.36, yMat, 0], [0.36, yMat + 0.16, 0]]} r={R13} mat={m.rebar} bend={0.03} />
			{zBars.map((x) => (
				<Bar key={x} a={[x, yMat + 2 * R13, -0.41]} b={[x, yMat + 2 * R13, 0.003]} r={R13} mat={m.rebar} outline={0.004} />
			))}

			{/* Stek kolom 4D13 with kaki (L-bend) into the footing */}
			{colX.flatMap((x) =>
				[0, -0.12].map((z) => (
					<BentBar key={`${x}${z}`} pts={[[x * 4.6, yMat + 4 * R13, z], [x, yMat + 4 * R13, z], [x, L.stekTop, z]]} r={R13} mat={m.rebar} bend={0.04} />
				)),
			)}

			{/* Sengkang Ø8 - 15 cm: cut ends inside the pedestal, full hoops above */}
			{Array.from({length: 6}, (_, i) => L.footTop + 0.08 + i * 0.15).flatMap((y) =>
				[-0.08, 0.08].map((x) => <Bar key={`${x}${y}`} a={[x, y, -0.03]} b={[x, y, 0.003]} r={R8} mat={m.rebar} outline={0.003} />),
			)}
			<mesh geometry={stirrupsAbove} material={m.rebar} castShadow>
				<Outlines thickness={0.004} color={INK} />
			</mesh>
		</group>
	);
};

/** Back-row footings: already cast, stek bars waiting for the sloof. */
const BackFoundation: React.FC<{c: [number, number]; m: Mats}> = ({c: [cx, cz], m}) => {
	const stir = useMemo(() => {
		const out: THREE.BufferGeometry[] = [];
		for (const y of [0.05, 0.25, 0.45]) {
			const g = stirrupGeometry(0.17, 0.17, R8, 0.025);
			g.translate(cx, y, cz);
			out.push(g);
		}
		return mergeGeometries(out);
	}, [cx, cz]);
	return (
		<group>
			<Block min={[cx - pitHalfAt(L.sandTop) + 0.01, L.pitBottom, cz - pitHalfAt(L.sandTop) + 0.01]} max={[cx + pitHalfAt(L.sandTop) - 0.01, L.sandTop, cz + pitHalfAt(L.sandTop) - 0.01]} mat={m.sand} edges={false} uvScale={2} />
			<Block min={[cx - 0.4, L.sandTop, cz - 0.4]} max={[cx + 0.4, L.footTop, cz + 0.4]} mat={m.concrete} uvScale={2} />
			<Block min={[cx - 0.1, L.footTop, cz - 0.1]} max={[cx + 0.1, L.pedTop, cz + 0.1]} mat={m.concrete} uvScale={2} />
			{[-0.06, 0.06].flatMap((x) =>
				[-0.06, 0.06].map((z) => <Bar key={`${x}${z}`} a={[cx + x, L.pedTop, cz + z]} b={[cx + x, 0.6, cz + z]} r={R13} mat={m.rebarRest} />),
			)}
			<mesh geometry={stir} material={m.rebarRest} castShadow>
				<Outlines thickness={0.004} color={INK} />
			</mesh>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Site props
// ---------------------------------------------------------------------------

const Bouwplank: React.FC<{m: Mats}> = ({m}) => {
	const S = 1.75;
	const yTop = 0.7;
	const stake = (x: number, z: number, k: string) => (
		<Block key={k} min={[x - 0.025, -0.3, z - 0.025]} max={[x + 0.025, yTop, z + 0.025]} mat={m.timber} uvScale={3} />
	);
	const R = 0.006;
	return (
		<group>
			{/* main pit frame */}
			{[-S, S].map((x) => stake(x, -S, `bs${x}`))}
			{[-S, S].map((x) => stake(x, -0.12, `bf${x}`))}
			<Block min={[-S - 0.15, yTop - 0.14, -S - 0.045]} max={[S + 0.15, yTop, -S - 0.025]} mat={m.timber} uvScale={3} />
			{[-S, S].map((x) => (
				<Block key={`side${x}`} min={[x + (x < 0 ? -0.045 : 0.025), yTop - 0.14, -S - 0.15]} max={[x + (x < 0 ? -0.025 : 0.045), yTop, -0.02]} mat={m.timber} uvScale={3} />
			))}
			{/* benang as kolom (exaggerated thickness) */}
			<Bar a={[-S - 0.05, yTop + 0.006, -0.06]} b={[S + 0.05, yTop + 0.006, -0.06]} r={R} mat={m.string} outline={0} cast={false} />
			<Bar a={[0, yTop + 0.006, -S - 0.05]} b={[0, yTop + 0.006, 0]} r={R} mat={m.string} outline={0} cast={false} />
			{/* unting-unting: plumb line from the string crossing to the stek */}
			<Bar a={[0, yTop, -0.06]} b={[0, L.stekTop + 0.12, -0.06]} r={0.003} mat={m.string} outline={0} cast={false} />
			<mesh position={[0, L.stekTop + 0.09, -0.06]} rotation={[Math.PI, 0, 0]} material={m.steel}>
				<coneGeometry args={[0.025, 0.06, 12]} />
				<Outlines thickness={0.004} color={INK} />
			</mesh>

			{/* back row line */}
			{[-4.2, 4.2].map((x) => stake(x, -3.06, `rs${x}`))}
			<Bar a={[-4.2, yTop - 0.02, -3.06]} b={[4.2, yTop - 0.02, -3.06]} r={R} mat={m.string} outline={0} cast={false} />
			{[-3, 0, 3].map((x) => (
				<Bar key={`zs${x}`} a={[x, yTop - 0.02, -S]} b={[x, yTop - 0.02, -5.2]} r={R} mat={m.string} outline={0} cast={false} />
			))}
			<Block min={[-4.4, yTop - 0.16, -5.245]} max={[4.4, yTop - 0.02, -5.225]} mat={m.timber} uvScale={3} />
			{[-4.2, -1.5, 1.5, 4.2].map((x) => stake(x, -5.2, `bb${x}`))}
		</group>
	);
};

/** Grass tufts & pebbles scattered on the topsoil, avoiding pits and props. */
const Scatter: React.FC<{m: Mats}> = ({m}) => {
	const {tufts, tufts2, stones, tuftGeo, stoneGeo} = useMemo(() => {
		const rnd = mulberry32(2024);
		const blades = [0, 1, 2].map((k) => {
			const hgt = 0.075 + k * 0.025;
			const g = new THREE.ConeGeometry(0.011, hgt, 3);
			g.translate(0, hgt / 2, 0);
			g.rotateZ((k - 1) * 0.35);
			g.rotateY(k * 2.1);
			g.translate((k - 1) * 0.012, 0, (k % 2) * 0.01);
			return g;
		});
		const tuftGeo = mergeGeometries(blades);
		const stoneGeo = new THREE.DodecahedronGeometry(0.04, 0);
		const blocked = (x: number, z: number) => {
			const pits = [MAIN_PIT, ...BACK_PITS];
			if (pits.some(([px, pz]) => Math.abs(x - px) < PIT.top + 0.12 && Math.abs(z - pz) < PIT.top + 0.12)) return true;
			if (Math.hypot(x + 2.8, z + 2.5) < 1.2) return true; // spoil heap
			if (Math.hypot(x - 0.9, z + 7.2) < 1.3) return true; // sand pile
			if (Math.hypot(x - 1.55, z + 4.95) < 1.0) return true; // gerobak
			if (Math.abs(x + 2.2) < 0.45 && Math.abs(z + 0.5) < 0.35) return true; // bags
			return false;
		};
		const mk = (n: number, scale: [number, number]) => {
			const out: THREE.Matrix4[] = [];
			let guard = 0;
			while (out.length < n && guard++ < n * 20) {
				const x = (rnd() - 0.5) * 2 * (BLOCK.x - 0.2);
				const z = -0.04 - rnd() ** 1.4 * 12;
				if (blocked(x, z)) continue;
				const s = scale[0] + rnd() * (scale[1] - scale[0]);
				out.push(
					new THREE.Matrix4().compose(
						new THREE.Vector3(x, 0, z),
						new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.3, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.3)),
						new THREE.Vector3(s, s * (0.8 + rnd() * 0.5), s),
					),
				);
			}
			return out;
		};
		return {tufts: mk(2600, [0.7, 1.4]), tufts2: mk(2200, [0.6, 1.2]), stones: mk(320, [0.35, 1.2]), tuftGeo, stoneGeo};
	}, []);

	return (
		<>
			<Inst geo={tuftGeo} mat={m.grassBlade} mats={tufts} />
			<Inst geo={tuftGeo} mat={m.grassBlade2} mats={tufts2} />
			<Inst geo={stoneGeo} mat={m.pebble} mats={stones} outline={0.006} />
		</>
	);
};

// ---------------------------------------------------------------------------
// Stage
// ---------------------------------------------------------------------------

const BG = '#E9E2D3';

const Camera: React.FC = () => {
	const ref = useRef<THREE.PerspectiveCamera>(null);
	useLayoutEffect(() => {
		ref.current?.lookAt(...CAMERA.target);
		ref.current?.updateProjectionMatrix();
	});
	return <PerspectiveCamera ref={ref} makeDefault position={CAMERA.position} fov={CAMERA.fov} near={0.1} far={80} />;
};

const Scene: React.FC = () => {
	const m = useMats();
	return (
		<>
			<color attach="background" args={[BG]} />
			<fog attach="fog" args={[BG, 14, 34]} />
			<Camera />
			<ambientLight intensity={1.25} />
			<hemisphereLight intensity={0.35} color="#FFFFFF" groundColor="#D9CBB4" />
			<directionalLight
				position={[-5, 11, 9]}
				intensity={1.7}
				castShadow
				shadow-mapSize={[4096, 4096]}
				shadow-bias={-0.0004}
				shadow-normalBias={0.02}
				shadow-camera-left={-9}
				shadow-camera-right={9}
				shadow-camera-top={9}
				shadow-camera-bottom={-9}
				shadow-camera-near={1}
				shadow-camera-far={40}
			/>
			<Ground m={m} />
			<MainFoundation m={m} />
			{BACK_PITS.map((c) => (
				<BackFoundation key={c.join()} c={c} m={m} />
			))}
			<Bouwplank m={m} />
			<SpoilHeap m={m} at={[-2.8, 0, -2.5]} r={0.95} h={0.62} seed={5} mat={m.spoil} />
			<SpoilHeap m={m} at={[0.9, 0, -7.2]} r={1.0} h={0.55} seed={9} mat={m.sandPile} />
			<Cangkul m={m} />
			<Ember m={m} at={[1.42, 0, -0.55]} />
			<Gerobak m={m} at={[1.55, 0, -4.95]} rot={0.35} />
			<CementBags m={m} at={[-2.2, 0, -0.5]} />
			<RebarBundle m={m} at={[-1.4, 0, -6.0]} />
			<Scatter m={m} />
		</>
	);
};

export const CakarAyamDetail: React.FC<{showOverlay?: boolean}> = ({showOverlay = true}) => {
	const {width, height} = useVideoConfig();
	return (
		<AbsoluteFill style={{backgroundColor: BG}}>
			<ThreeCanvas
				width={width}
				height={height}
				flat
				shadows="percentage"
				gl={{antialias: true, alpha: false}}
				onCreated={({gl}) => {
					gl.localClippingEnabled = true;
				}}
			>
				<Scene />
			</ThreeCanvas>
			{showOverlay ? <DetailOverlay /> : null}
		</AbsoluteFill>
	);
};
