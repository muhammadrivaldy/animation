/**
 * ConstructionPart.tsx
 * ---------------------------------------------------------------------------
 * The building block for every structural element in the explainer.
 *
 *  <ConstructionPart>           one mesh: drop-in / grow / pop spring entrance,
 *                               automatic <Edges> or <Outlines>, active-step
 *                               accent highlight, X-ray opacity, section cuts.
 *  <InstancedConstructionParts> the same behaviour for hundreds of repeats
 *                               (bata, hebel, besi beton, reng, stud) in ONE
 *                               draw call, with per-instance staggered springs.
 *
 * Everything is a pure function of useCurrentFrame(); there is no useFrame,
 * no Date.now(), no Math.random() at render time, so every frame renders the
 * same way on every machine.
 *
 * Copy to: src/components/construction/ConstructionPart.tsx
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Edges, Outlines} from '@react-three/drei';
import {interpolate, spring, useCurrentFrame, useVideoConfig, type SpringConfig} from 'remotion';
import {ACCENT, INK, PALETTE, ToonMaterial, createToonMaterial} from '../materials/ToonMaterial';

// ---------------------------------------------------------------------------
// Shared types & helpers
// ---------------------------------------------------------------------------

export type Vec3 = [number, number, number];

/** How a part enters the scene. */
export type EntranceMode =
	| 'drop' // falls from `drop` units above with a spring settle (default)
	| 'grow' // scales up along Y from its base (concrete pour, columns, walls)
	| 'pop' // uniform scale 0 → 1 (fittings, callout markers)
	| 'none'; // already there

/** Which ink treatment the part gets. */
export type OutlineMode =
	| 'edges' // hard architectural edges — slabs, walls, bricks, beams
	| 'outlines' // inverted-hull silhouette — pipes, rebar, conduits, curves
	| 'none';

/** One highlight window on the timeline (frames, absolute to the composition). */
export type HighlightWindow = {
	from: number;
	to: number;
	color?: THREE.ColorRepresentation; // defaults to ACCENT.active
	fade?: number; // frames to blend in / out, default 12
};

/** Gentle, "engineered" settle — small overshoot, no wobble. */
export const DEFAULT_SPRING: Partial<SpringConfig> = {
	damping: 14,
	stiffness: 120,
	mass: 0.8,
};

/**
 * After this many seconds a spring is treated as settled (progress = 1).
 * spring() simulates from frame 0 every call, so skipping settled parts keeps
 * late frames fast when hundreds of instances are on screen.
 */
const SETTLED_SECONDS = 4;

const tmpColor = new THREE.Color();
const tmpBase = new THREE.Color();

/** Blends base color toward accent for every active highlight window. */
const resolveHighlight = (
	frame: number,
	base: THREE.ColorRepresentation,
	highlight: HighlightWindow | HighlightWindow[] | undefined,
): {color: THREE.Color; amount: number} => {
	tmpBase.set(base);
	const out = new THREE.Color().copy(tmpBase);
	if (!highlight) return {color: out, amount: 0};

	let amount = 0;
	for (const w of Array.isArray(highlight) ? highlight : [highlight]) {
		const fade = Math.min(w.fade ?? 12, Math.max(1, (w.to - w.from) / 2));
		const t = interpolate(frame, [w.from, w.from + fade, w.to - fade, w.to], [0, 1, 1, 0], {
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
		});
		if (t > 0) {
			tmpColor.set(w.color ?? ACCENT.active);
			out.lerp(tmpColor, t);
			amount = Math.max(amount, t);
		}
	}
	return {color: out, amount};
};

/** Spring progress (0 → ~1) that starts at `delay`; 0 before it. */
const useEntrance = (delay: number, config: Partial<SpringConfig>, durationInFrames?: number) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const local = frame - delay;
	const progress =
		local < 0 ? 0 : local > SETTLED_SECONDS * fps ? 1 : spring({frame: local, fps, config, durationInFrames});
	return {frame, progress, visible: local >= 0};
};

/** Maps entrance progress to a local transform offset. */
const entranceTransform = (
	mode: EntranceMode,
	progress: number,
	drop: number,
	height: number,
): {offsetY: number; scale: Vec3} => {
	switch (mode) {
		case 'drop':
			return {offsetY: (1 - progress) * drop, scale: [1, 1, 1]};
		case 'grow': {
			// Grow from the base: scale Y and shift so the bottom stays planted.
			const s = Math.max(0.0001, progress);
			return {offsetY: -((1 - s) * height) / 2, scale: [1, s, 1]};
		}
		case 'pop': {
			const s = Math.max(0.0001, progress);
			return {offsetY: 0, scale: [s, s, s]};
		}
		default:
			return {offsetY: 0, scale: [1, 1, 1]};
	}
};

// ---------------------------------------------------------------------------
// <ConstructionPart>
// ---------------------------------------------------------------------------

export type ConstructionPartProps = {
	/** Box shortcut: [width, height, depth]. Omit and pass a geometry child instead. */
	size?: Vec3;
	/** A geometry element, e.g. <cylinderGeometry args={[…]} /> or <primitive object={geo} attach="geometry" />. */
	children?: React.ReactNode;

	position?: Vec3;
	rotation?: Vec3;
	scale?: Vec3;
	name?: string;

	/** Base (muted) color. Default PALETTE.concrete. */
	color?: THREE.ColorRepresentation;

	// --- Timing (frames, absolute to the composition) -----------------------
	/** First frame of the entrance. */
	appearAt?: number;
	/** Stagger index — delay = appearAt + index * stagger. */
	index?: number;
	stagger?: number;
	entrance?: EntranceMode;
	/** Drop height in world units for entrance="drop". */
	drop?: number;
	/** Height of the part for entrance="grow" (auto from `size`). */
	growHeight?: number;
	springConfig?: Partial<SpringConfig>;
	/** Optional fixed spring duration in frames. */
	springDuration?: number;

	// --- Emphasis ------------------------------------------------------------
	/** Accent window(s) while this part is the active step. */
	highlight?: HighlightWindow | HighlightWindow[];

	// --- Cutaway -------------------------------------------------------------
	/** 1 = solid; < 1 = X-ray (use useXRay()). */
	opacity?: number;
	clippingPlanes?: THREE.Plane[];
	doubleSided?: boolean;

	// --- Ink -----------------------------------------------------------------
	outline?: OutlineMode;
	/** Edges crease angle in degrees. Default 15. */
	edgeThreshold?: number;
	/** Edges width in screen pixels. Default 2 (crisp at 1080 px wide). */
	lineWidth?: number;
	/** Outlines hull thickness in world units. Default 0.03. */
	outlineThickness?: number;

	castShadow?: boolean;
	receiveShadow?: boolean;
};

export const ConstructionPart: React.FC<ConstructionPartProps> = ({
	size,
	children,
	position = [0, 0, 0],
	rotation = [0, 0, 0],
	scale = [1, 1, 1],
	name,
	color = PALETTE.concrete,
	appearAt = 0,
	index = 0,
	stagger = 4,
	entrance = 'drop',
	drop = 6,
	growHeight,
	springConfig = DEFAULT_SPRING,
	springDuration,
	highlight,
	opacity = 1,
	clippingPlanes,
	doubleSided,
	outline = 'edges',
	edgeThreshold = 15,
	lineWidth = 2,
	outlineThickness = 0.03,
	castShadow = true,
	receiveShadow = true,
}) => {
	const delay = appearAt + index * stagger;
	const {frame, progress, visible} = useEntrance(delay, springConfig, springDuration);

	const height = growHeight ?? size?.[1] ?? 1;
	const {offsetY, scale: entranceScale} = entranceTransform(entrance, progress, drop, height);

	const {color: resolvedColor, amount: highlightAmount} = resolveHighlight(frame, color, highlight);

	// Ink fades with X-ray, but never fully — the ghost should still read as a drawing.
	const inkOpacity = interpolate(opacity, [0.2, 1], [0.35, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const inkTransparent = inkOpacity < 0.999;

	return (
		<group
			name={name}
			position={[position[0], position[1] + offsetY, position[2]]}
			rotation={rotation}
			scale={scale}
			visible={visible}
		>
			<mesh scale={entranceScale} castShadow={castShadow && opacity >= 0.999} receiveShadow={receiveShadow}>
				{size ? <boxGeometry args={size} /> : children}
				<ToonMaterial
					color={resolvedColor}
					opacity={opacity}
					clippingPlanes={clippingPlanes}
					doubleSided={doubleSided ?? Boolean(clippingPlanes?.length)}
					emissive={resolvedColor}
					emissiveIntensity={highlightAmount * 0.15}
				/>
				{outline === 'edges' ? (
					<Edges
						threshold={edgeThreshold}
						color={INK}
						lineWidth={lineWidth}
						transparent={inkTransparent}
						opacity={inkOpacity}
						depthWrite={!inkTransparent}
						clippingPlanes={clippingPlanes ?? null}
					/>
				) : null}
				{outline === 'outlines' ? (
					<Outlines
						thickness={outlineThickness}
						color={INK}
						transparent={inkTransparent}
						opacity={inkOpacity}
						clippingPlanes={clippingPlanes}
					/>
				) : null}
			</mesh>
		</group>
	);
};

// ---------------------------------------------------------------------------
// <InstancedConstructionParts> — bricks, hebel, rebar, studs, battens
// ---------------------------------------------------------------------------

export type InstanceTransform = {
	position: Vec3;
	rotation?: Vec3;
	scale?: Vec3;
};

export type InstancedConstructionPartsProps = {
	/** Pre-computed layout (build it with useMemo from pure math, never random at render). */
	instances: InstanceTransform[];
	/** Shared geometry. Box shortcut via `size`. */
	size?: Vec3;
	geometry?: THREE.BufferGeometry;
	color?: THREE.ColorRepresentation;
	appearAt?: number;
	/** Frames between consecutive instances (course-by-course laying). */
	stagger?: number;
	entrance?: Exclude<EntranceMode, 'grow'>;
	drop?: number;
	springConfig?: Partial<SpringConfig>;
	highlight?: HighlightWindow | HighlightWindow[];
	opacity?: number;
	clippingPlanes?: THREE.Plane[];
	/** Instanced meshes use inverted-hull Outlines (drei <Edges> can't instance). */
	outline?: 'outlines' | 'none';
	outlineThickness?: number;
	castShadow?: boolean;
	receiveShadow?: boolean;
	name?: string;
};

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();

export const InstancedConstructionParts: React.FC<InstancedConstructionPartsProps> = ({
	instances,
	size = [0.2, 0.1, 0.1],
	geometry,
	color = PALETTE.brick,
	appearAt = 0,
	stagger = 1,
	entrance = 'drop',
	drop = 3,
	springConfig = DEFAULT_SPRING,
	highlight,
	opacity = 1,
	clippingPlanes,
	outline = 'outlines',
	outlineThickness = 0.012,
	castShadow = true,
	receiveShadow = true,
	name,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const ref = useRef<THREE.InstancedMesh>(null);

	const geo = useMemo(
		() => geometry ?? new THREE.BoxGeometry(size[0], size[1], size[2]),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[geometry, size[0], size[1], size[2]],
	);
	const material = useMemo(() => createToonMaterial(color), [color]);

	// Material state is a pure function of the frame.
	const {color: resolvedColor} = resolveHighlight(frame, color, highlight);
	const xray = opacity < 0.999;
	material.color.copy(resolvedColor);
	material.opacity = opacity;
	material.transparent = xray;
	material.depthWrite = !xray;
	material.clippingPlanes = clippingPlanes ?? null;
	material.side = clippingPlanes?.length ? THREE.DoubleSide : THREE.FrontSide;

	// Per-instance matrices — recomputed whenever the frame changes. Instances
	// that haven't entered yet get scale 0 (count stays fixed so Outlines,
	// which shares instanceMatrix, stays in sync).
	useLayoutEffect(() => {
		const mesh = ref.current;
		if (!mesh) return;
		for (let i = 0; i < instances.length; i++) {
			const inst = instances[i];
			const local = frame - (appearAt + i * stagger);
			const progress =
				local < 0 ? 0 : local > SETTLED_SECONDS * fps ? 1 : spring({frame: local, fps, config: springConfig});
			const {offsetY, scale: es} = entranceTransform(entrance, progress, drop, size[1]);
			const base = inst.scale ?? [1, 1, 1];
			const hidden = local < 0;

			_p.set(inst.position[0], inst.position[1] + offsetY, inst.position[2]);
			_q.setFromEuler(_e.set(...(inst.rotation ?? [0, 0, 0])));
			_s.set(
				hidden ? 0 : base[0] * es[0],
				hidden ? 0 : base[1] * es[1],
				hidden ? 0 : base[2] * es[2],
			);
			mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
		}
		mesh.instanceMatrix.needsUpdate = true;
		mesh.computeBoundingSphere();
	}, [frame, fps, instances, appearAt, stagger, entrance, drop, springConfig, size]);

	// Instanced walls stack many outlines when ghosted, so their ink fades further.
	const inkOpacity = interpolate(opacity, [0.2, 1], [0.12, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<instancedMesh
			key={instances.length /* count is fixed per mount */}
			ref={ref}
			name={name}
			args={[geo, material, instances.length]}
			castShadow={castShadow && !xray}
			receiveShadow={receiveShadow}
			frustumCulled={false}
		>
			{outline === 'outlines' ? (
				<Outlines
					thickness={outlineThickness}
					color={INK}
					transparent={inkOpacity < 0.999}
					opacity={inkOpacity}
					clippingPlanes={clippingPlanes}
				/>
			) : null}
		</instancedMesh>
	);
};

// ---------------------------------------------------------------------------
// Layout helpers (pure math → deterministic)
// ---------------------------------------------------------------------------

/**
 * Running-bond brick wall layout. Origin = bottom-left-front corner of wall.
 * Returns transforms in course order (bottom to top) so `stagger` lays the
 * wall course by course like a real tukang.
 */
export const brickWallLayout = ({
	length,
	height,
	brick = [0.2, 0.05, 0.1], // bata merah ±20×10×5 cm (laid flat: 20 long, 5 high, 10 deep) (scale 1 unit = 1 m)
	mortar = 0.01,
	origin = [0, 0, 0],
	alongZ = false,
}: {
	length: number;
	height: number;
	brick?: Vec3;
	mortar?: number;
	origin?: Vec3;
	alongZ?: boolean;
}): InstanceTransform[] => {
	const [bw, bh] = brick;
	const pitchX = bw + mortar;
	const pitchY = bh + mortar;
	const courses = Math.floor(height / pitchY);
	const out: InstanceTransform[] = [];
	for (let c = 0; c < courses; c++) {
		const offset = c % 2 === 0 ? 0 : pitchX / 2;
		for (let x = offset; x + bw <= length + 1e-6; x += pitchX) {
			const along = x + bw / 2;
			const y = c * pitchY + bh / 2;
			out.push({
				position: alongZ
					? [origin[0], origin[1] + y, origin[2] + along]
					: [origin[0] + along, origin[1] + y, origin[2]],
				rotation: alongZ ? [0, Math.PI / 2, 0] : [0, 0, 0],
			});
		}
	}
	return out;
};

/** Evenly spaced points along a line — for sengkang (stirrups), reng, studs. */
export const linearArray = (from: Vec3, to: Vec3, count: number): InstanceTransform[] =>
	Array.from({length: count}, (_, i) => {
		const t = count === 1 ? 0 : i / (count - 1);
		return {
			position: [
				from[0] + (to[0] - from[0]) * t,
				from[1] + (to[1] - from[1]) * t,
				from[2] + (to[2] - from[2]) * t,
			],
		};
	});
