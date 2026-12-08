/** Shared materials, primitives and site props for the detail scenes. */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Edges, Line, Outlines} from '@react-three/drei';
import {getToonGradient, INK} from '../components/materials/ToonMaterial';
import {TEX, mulberry32, tiled} from './textures';
import {type V3, boxFromBounds, mound, worldUV} from './geometry';

export const COLORS = {
	rebar: '#E8641E',
	rebarRest: '#8E8780',
	string: '#F2B84B',
	bucket: '#3E4043',
	wheel: '#2F3133',
	trayGreen: '#5E7D6A',
	steel: '#9AA0A6',
};

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

// Non-indexed geometry from worldUV() already gives faceted normals where wanted.
export const toon = (opts: {map?: THREE.Texture; color?: THREE.ColorRepresentation; side?: THREE.Side; flat?: boolean}) =>
	new THREE.MeshToonMaterial({
		color: opts.color ?? (opts.map ? '#FFFFFF' : '#CCCCCC'),
		map: opts.map ?? null,
		gradientMap: getToonGradient(3),
		side: opts.side ?? THREE.FrontSide,
		polygonOffset: true,
		polygonOffsetFactor: 1,
		polygonOffsetUnits: 1,
	});

export const useMats = () =>
	useMemo(
		() => ({
			grass: toon({map: tiled(TEX.grass(), 1)}),
			humus: toon({map: tiled(TEX.humus(), 1)}),
			clay: toon({map: tiled(TEX.clay(), 1)}),
			hard: toon({map: tiled(TEX.hard(), 1)}),
			sand: toon({map: tiled(TEX.sand(), 2)}),
			concrete: toon({map: tiled(TEX.concrete(), 2)}),
			section: toon({map: tiled(TEX.concreteSection(), 1.4)}),
			timber: toon({map: tiled(TEX.timber(), 2)}),
			spoil: toon({map: tiled(TEX.clay(), 1), flat: true}),
			sandPile: toon({map: tiled(TEX.sand(), 1.5), flat: true}),
			rebar: toon({color: COLORS.rebar}),
			rebarRest: toon({color: COLORS.rebarRest}),
			steel: toon({color: COLORS.steel}),
			string: toon({color: COLORS.string}),
			bucket: toon({color: COLORS.bucket, side: THREE.DoubleSide}),
			wheel: toon({color: COLORS.wheel}),
			tray: toon({color: COLORS.trayGreen, side: THREE.DoubleSide}),
			bag: toon({map: TEX.cementBag()}),
			grassBlade: toon({color: '#8C9A62'}),
			grassBlade2: toon({color: '#A4AE74'}),
			pebble: toon({color: '#B8AFA2', flat: true}),
		}),
		[],
	);
export type Mats = ReturnType<typeof useMats>;

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------

/** Box between world-space bounds with world UVs, ink edges and an optional section face (+z). */
export const Block: React.FC<{
	min: V3;
	max: V3;
	mat: THREE.Material;
	sectionMat?: THREE.Material;
	edges?: boolean;
	uvScale?: number;
	uvOffset?: V3;
}> = ({min, max, mat, sectionMat, edges = true, uvScale = 1, uvOffset}) => {
	// eslint-disable-next-line react-hooks/exhaustive-deps
	const geo = useMemo(() => worldUV(boxFromBounds(min, max), uvScale, uvOffset), [min.join(), max.join(), uvScale, uvOffset?.join()]);
	const material = useMemo(() => (sectionMat ? [mat, mat, mat, mat, sectionMat, mat] : mat), [mat, sectionMat]);
	return (
		<mesh geometry={geo} material={material} castShadow receiveShadow>
			{edges ? <Edges threshold={15} color={INK} lineWidth={2} /> : null}
		</mesh>
	);
};

export const Ink: React.FC<{lines: V3[][]; width?: number; color?: string}> = ({lines, width = 2, color = INK}) => (
	<>
		{lines.map((pts, i) => (
			<Line key={i} points={pts} color={color} lineWidth={width} />
		))}
	</>
);

/** Round bar between two points (rebar, handles, strings). */
export const Bar: React.FC<{a: V3; b: V3; r: number; mat: THREE.Material; outline?: number; cast?: boolean}> = ({a, b, r, mat, outline = 0.006, cast = true}) => {
	const {position, quaternion, length} = useMemo(() => {
		const va = new THREE.Vector3(...a);
		const vb = new THREE.Vector3(...b);
		const dir = vb.clone().sub(va);
		const len = dir.length();
		const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
		return {position: va.add(vb).multiplyScalar(0.5), quaternion: q, length: len};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [a.join(), b.join()]);
	return (
		<mesh position={position} quaternion={quaternion} material={mat} castShadow={cast}>
			<cylinderGeometry args={[r, r, length, 10]} />
			{outline > 0 ? <Outlines thickness={outline} color={INK} /> : null}
		</mesh>
	);
};

/** Bent bar along a polyline with rounded corners. */
export const BentBar: React.FC<{pts: V3[]; r: number; mat: THREE.Material; bend?: number}> = ({pts, r, mat, bend = 0.05}) => {
	const geo = useMemo(() => {
		const v = pts.map((p) => new THREE.Vector3(...p));
		const path = new THREE.CurvePath<THREE.Vector3>();
		let cursor = v[0].clone();
		for (let i = 1; i < v.length; i++) {
			if (i === v.length - 1) {
				path.add(new THREE.LineCurve3(cursor, v[i].clone()));
				break;
			}
			const inD = v[i].clone().sub(v[i - 1]).normalize();
			const outD = v[i + 1].clone().sub(v[i]).normalize();
			const p0 = v[i].clone().sub(inD.multiplyScalar(bend));
			const p1 = v[i].clone().add(outD.multiplyScalar(bend));
			path.add(new THREE.LineCurve3(cursor, p0));
			path.add(new THREE.QuadraticBezierCurve3(p0, v[i].clone(), p1));
			cursor = p1;
		}
		return new THREE.TubeGeometry(path, 80, r, 10, false);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [JSON.stringify(pts), r, bend]);
	return (
		<mesh geometry={geo} material={mat} castShadow>
			<Outlines thickness={0.006} color={INK} />
		</mesh>
	);
};


export const SpoilHeap: React.FC<{m: Mats; at: V3; r: number; h: number; seed: number; mat: THREE.Material}> = ({at, r, h, seed, mat}) => {
	const geo = useMemo(() => mound(r, h, seed), [r, h, seed]);
	return (
		<mesh geometry={geo} material={mat} position={at} castShadow receiveShadow>
			<Outlines thickness={0.02} color={INK} />
		</mesh>
	);
};

export const Cangkul: React.FC<{m: Mats}> = ({m}) => (
	<group position={[-2.35, 0.32, -2.05]} rotation={[0.25, 0.4, -0.55]}>
		<Bar a={[0, 0, 0]} b={[0, 1.15, 0]} r={0.02} mat={m.timber} />
		<mesh position={[0.1, 0.02, 0]} material={m.steel} castShadow>
			<boxGeometry args={[0.22, 0.18, 0.012]} />
			<Edges threshold={15} color={INK} lineWidth={1.6} />
		</mesh>
	</group>
);

export const Ember: React.FC<{m: Mats; at: V3}> = ({m, at}) => (
	<group position={at}>
		<mesh position={[0, 0.11, 0]} material={m.bucket} castShadow>
			<cylinderGeometry args={[0.15, 0.12, 0.22, 24, 1, true]} />
			<Outlines thickness={0.008} color={INK} />
		</mesh>
		<mesh position={[0, 0.005, 0]} material={m.bucket}>
			<cylinderGeometry args={[0.12, 0.12, 0.01, 24]} />
		</mesh>
		<mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.sand}>
			<circleGeometry args={[0.14, 24]} />
		</mesh>
	</group>
);

export const Gerobak: React.FC<{m: Mats; at: V3; rot: number}> = ({m, at, rot}) => {
	const tray = useMemo(() => {
		const g = new THREE.CylinderGeometry(0.42 * Math.SQRT2, 0.28 * Math.SQRT2, 0.3, 4, 1, true);
		g.rotateY(Math.PI / 4);
		g.scale(1.25, 1, 0.85);
		return g;
	}, []);
	return (
		<group position={at} rotation={[0, rot, 0]}>
			<mesh geometry={tray} position={[0, 0.5, 0]} material={m.tray} castShadow>
				<Edges threshold={15} color={INK} lineWidth={2} />
			</mesh>
			{/* adukan beton inside */}
			<mesh position={[0, 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.2, 0.82, 1]} material={m.concrete}>
				<planeGeometry args={[0.7, 0.7]} />
			</mesh>
			<mesh position={[0.78, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.wheel} castShadow>
				<torusGeometry args={[0.17, 0.05, 12, 28]} />
				<Outlines thickness={0.01} color={INK} />
			</mesh>
			{[-0.2, 0.2].map((z) => (
				<React.Fragment key={z}>
					<Bar a={[0.8, 0.2, z * 0.4]} b={[-0.95, 0.62, z * 1.3]} r={0.018} mat={m.steel} />
					<Bar a={[-0.35, 0.36, z * 1.1]} b={[-0.42, 0.0, z * 1.1]} r={0.016} mat={m.steel} />
				</React.Fragment>
			))}
		</group>
	);
};

export const CementBags: React.FC<{m: Mats; at: V3}> = ({m, at}) => (
	<group position={at}>
		{[
			[0, 0.065, 0, 0],
			[0.02, 0.19, 0.03, 0.08],
			[-0.03, 0.315, -0.02, -0.06],
		].map(([x, y, z, r], i) => (
			<mesh key={i} position={[x, y, z]} rotation={[0, r, 0]} material={m.bag} castShadow receiveShadow>
				<boxGeometry args={[0.62, 0.12, 0.42]} />
				<Edges threshold={15} color={INK} lineWidth={2} />
			</mesh>
		))}
	</group>
);

export const RebarBundle: React.FC<{m: Mats; at: V3}> = ({m, at}) => {
	const rnd = mulberry32(7);
	const bars = Array.from({length: 14}, (_, i) => ({
		z: (i % 5) * 0.03 - 0.06 + (rnd() - 0.5) * 0.01,
		y: 0.12 + Math.floor(i / 5) * 0.026,
		x: (rnd() - 0.5) * 0.3,
	}));
	return (
		<group position={at}>
			{[-1.0, 1.0].map((x) => (
				<Block key={x} min={[x - 0.06, 0, -0.25]} max={[x + 0.06, 0.1, 0.25]} mat={m.timber} uvScale={3} />
			))}
			{bars.map((b, i) => (
				<Bar key={i} a={[b.x - 1.6, b.y, b.z]} b={[b.x + 1.6, b.y, b.z]} r={0.012} mat={m.rebarRest} outline={0.004} />
			))}
		</group>
	);
};


/** Static instanced set (matrices computed once). */
export const Inst: React.FC<{geo: THREE.BufferGeometry; mat: THREE.Material; mats: THREE.Matrix4[]; outline?: number}> = ({geo, mat, mats, outline}) => {
	const ref = useRef<THREE.InstancedMesh>(null);
	useLayoutEffect(() => {
		mats.forEach((mm, i) => ref.current!.setMatrixAt(i, mm));
		ref.current!.instanceMatrix.needsUpdate = true;
		ref.current!.computeBoundingSphere();
	}, [mats]);
	return (
		<instancedMesh ref={ref} args={[geo, mat, mats.length]} castShadow receiveShadow frustumCulled={false}>
			{outline ? <Outlines thickness={outline} color={INK} /> : null}
		</instancedMesh>
	);
};


