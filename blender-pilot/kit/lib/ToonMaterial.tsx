/**
 * ToonMaterial.tsx
 * ---------------------------------------------------------------------------
 * Reusable cel-shaded material for the "clean isometric technical cutaway"
 * look. Wraps THREE.MeshToonMaterial with a hard-stepped DataTexture gradient
 * map (NearestFilter) so lighting falls into crisp bands instead of smooth
 * PBR falloff.
 *
 * Also ships:
 *  - PALETTE / ACCENT / INK color tokens (80% muted base, 20% accents)
 *  - X-ray support (opacity < 1 → transparent + depthWrite off)
 *  - Clipping-plane support (pass `clippingPlanes`; requires
 *    gl.localClippingEnabled = true, which <IsometricStage> sets)
 *  - useXRay()       → deterministic opacity driven by useCurrentFrame()
 *  - useSectionCut() → deterministic THREE.Plane sweeping across the model
 *  - createToonMaterial() → imperative version for InstancedMesh / pooling
 *
 * Part of the caritukang kit: <slug>/kit/lib/ToonMaterial.tsx
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Easing, interpolate, useCurrentFrame} from 'remotion';

// ---------------------------------------------------------------------------
// Color tokens
// ---------------------------------------------------------------------------

/** 80% muted base colors — the "resting" state of every construction part. */
export const PALETTE = {
	background: '#F7F6F2', // warm off-white / cream stage
	concrete: '#D6D5D0', // beton, lantai kerja, sloof, kolom, ring balok
	brick: '#C86D51', // bata merah / terracotta
	hebel: '#EAE6DF', // bata ringan / hebel
	timber: '#D4A373', // kayu, bekisting
	plaster: '#EFECE6', // plester & acian
	soil: '#CFC3AE', // tanah galian (muted, not an accent)
	steel: '#9AA0A6', // besi beton / baja ringan when not active
} as const;

/** 20% high-contrast accents — ONLY for the step currently being explained. */
export const ACCENT = {
	active: '#FF6B00', // active part / stress / beban
	highlight: '#FFD166', // secondary highlight, callout dots
	water: '#00B4D8', // air bersih, airflow
	waste: '#EF476F', // air kotor, listrik / kabel
} as const;

/** Outline / pointer ink color. */
export const INK = '#1E1E1E';

export type PaletteKey = keyof typeof PALETTE;
export type AccentKey = keyof typeof ACCENT;

// ---------------------------------------------------------------------------
// Gradient map (shared, cached per step-count)
// ---------------------------------------------------------------------------

const gradientCache = new Map<number, THREE.DataTexture>();

/**
 * Builds (once) an N-step luminance ramp. 3 steps = shadow / mid / lit.
 * NearestFilter is what produces the hard band edges.
 */
export const getToonGradient = (steps = 3): THREE.DataTexture => {
	const cached = gradientCache.get(steps);
	if (cached) return cached;

	// Keep the darkest band fairly light so the look stays airy, not moody.
	const data = new Uint8Array(steps);
	const min = 150;
	for (let i = 0; i < steps; i++) {
		data[i] = Math.round(min + ((255 - min) * i) / Math.max(1, steps - 1));
	}

	const tex = new THREE.DataTexture(data, steps, 1, THREE.RedFormat);
	tex.minFilter = THREE.NearestFilter;
	tex.magFilter = THREE.NearestFilter;
	tex.generateMipmaps = false;
	tex.needsUpdate = true;
	gradientCache.set(steps, tex);
	return tex;
};

// ---------------------------------------------------------------------------
// Declarative material
// ---------------------------------------------------------------------------

export type ToonMaterialProps = {
	/** Any THREE color: hex string, PALETTE.x, ACCENT.x, THREE.Color… */
	color?: THREE.ColorRepresentation;
	/** 1 = solid. < 1 switches to X-ray mode (transparent, no depth write). */
	opacity?: number;
	/** Number of hard shading bands. Default 3. */
	steps?: number;
	/** Section-cut planes (see useSectionCut). */
	clippingPlanes?: THREE.Plane[];
	/** Render back faces too — useful so a sliced solid doesn't look hollow. */
	doubleSided?: boolean;
	/** Subtle self-illumination for "active" glow without leaving toon style. */
	emissive?: THREE.ColorRepresentation;
	emissiveIntensity?: number;
};

/**
 * Drop inside any <mesh>:
 *   <mesh><boxGeometry /><ToonMaterial color={PALETTE.concrete} /></mesh>
 */
export const ToonMaterial: React.FC<ToonMaterialProps> = ({
	color = PALETTE.concrete,
	opacity = 1,
	steps = 3,
	clippingPlanes,
	doubleSided = false,
	emissive = '#000000',
	emissiveIntensity = 0,
}) => {
	const gradientMap = useMemo(() => getToonGradient(steps), [steps]);
	const xray = opacity < 0.999;

	return (
		<meshToonMaterial
			color={color}
			gradientMap={gradientMap}
			transparent={xray}
			opacity={opacity}
			depthWrite={!xray}
			clippingPlanes={clippingPlanes ?? null}
			clipShadows={Boolean(clippingPlanes?.length)}
			side={doubleSided ? THREE.DoubleSide : THREE.FrontSide}
			emissive={emissive}
			emissiveIntensity={emissiveIntensity}
			// Pushes faces back slightly so <Edges> lines never z-fight.
			polygonOffset
			polygonOffsetFactor={1}
			polygonOffsetUnits={1}
		/>
	);
};

// ---------------------------------------------------------------------------
// Imperative factory (for InstancedMesh, pooled materials, etc.)
// ---------------------------------------------------------------------------

export const createToonMaterial = (
	color: THREE.ColorRepresentation = PALETTE.concrete,
	opts: Omit<ToonMaterialProps, 'color'> = {},
): THREE.MeshToonMaterial => {
	const opacity = opts.opacity ?? 1;
	const xray = opacity < 0.999;
	return new THREE.MeshToonMaterial({
		color,
		gradientMap: getToonGradient(opts.steps ?? 3),
		transparent: xray,
		opacity,
		depthWrite: !xray,
		clippingPlanes: opts.clippingPlanes ?? null,
		side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
		polygonOffset: true,
		polygonOffsetFactor: 1,
		polygonOffsetUnits: 1,
	});
};

// ---------------------------------------------------------------------------
// Deterministic X-ray + section-cut hooks (driven by useCurrentFrame only)
// ---------------------------------------------------------------------------

/**
 * Opacity that fades a shell down to `min` between [from, from+fade] and back
 * to 1 between [to-fade, to]. Pass the result to <ToonMaterial opacity>.
 *
 *   const shell = useXRay(600, 900);          // cakar ayam shell goes ghost
 *   <ToonMaterial color={PALETTE.concrete} opacity={shell} />
 */
export const useXRay = (
	from: number,
	to: number,
	{min = 0.2, fade = 30}: {min?: number; fade?: number} = {},
): number => {
	const frame = useCurrentFrame();
	return interpolate(
		frame,
		[from, from + fade, to - fade, to],
		[1, min, min, 1],
		{
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
			easing: Easing.inOut(Easing.cubic),
		},
	);
};

/**
 * A clipping plane that sweeps across the model between [from, to].
 * `normal` points toward the part that is KEPT. The plane constant animates
 * from `start` to `end` (world units along the normal).
 *
 *   const cut = useSectionCut({from: 300, to: 360, normal: [-1, 0, 0], start: 6, end: 0});
 *   <ToonMaterial clippingPlanes={[cut]} doubleSided />
 *   <Edges clippingPlanes={[cut]} />
 */
export const useSectionCut = ({
	from,
	to,
	normal = [-1, 0, 0],
	start = 10,
	end = 0,
}: {
	from: number;
	to: number;
	normal?: [number, number, number];
	start?: number;
	end?: number;
}): THREE.Plane => {
	const frame = useCurrentFrame();
	const [nx, ny, nz] = normal;
	// One stable Plane instance; only its constant is mutated per frame.
	const plane = useMemo(
		() => new THREE.Plane(new THREE.Vector3(nx, ny, nz).normalize(), start),
		[nx, ny, nz, start],
	);
	plane.constant = interpolate(frame, [from, to], [start, end], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.inOut(Easing.cubic),
	});
	return plane;
};
