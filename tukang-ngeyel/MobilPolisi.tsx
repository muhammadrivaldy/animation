/**
 * Mobil polisi (patrol SUV), photoreal-ish to sit next to main-house v4/v5: extruded body with rounded
 * edges and clear-coat paint, tinted glass greenhouse, black cladding and bumpers, alloy wheels on
 * rounded tyres, head/tail lamps, mirrors, door seams, a "POLISI" livery and a roof light bar whose red and
 * blue halves flash (with additive glow sprites). The near-side rear door can swing open.
 *
 * Local space: ground y = 0, nose to +z, centre between the axles at the origin. Everything is driven by
 * props (no internal clock): `flash` is a time in seconds, `wheel` the wheel roll angle, `steer` the front
 * wheel yaw, `door` 0..1.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

const L = 4.72;
const W = 1.84;
const WB = 2.75;
const TRACK = 1.58;
const R = 0.37;
const BEV = 0.06;

// ---------------------------------------------------------------------------
// Materials (env reflections + the same filmic roll-off as the bank houses)
// ---------------------------------------------------------------------------

const ENVS = new WeakMap<object, THREE.Texture>();
const useEnv = () => {
	const gl = useThree((s) => s.gl);
	let e = ENVS.get(gl);
	if (!e) {
		const pm = new THREE.PMREMGenerator(gl);
		e = pm.fromScene(new RoomEnvironment(), 0.04).texture;
		pm.dispose();
		ENVS.set(gl, e);
	}
	return e;
};

const FILMIC = /* glsl */ `
vec3 mpNeutral(vec3 color) {
	const float startC = 0.76;
	const float desat = 0.15;
	float x = min(color.r, min(color.g, color.b));
	float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= off;
	float peak = max(color.r, max(color.g, color.b));
	if (peak < startC) return color;
	const float d = 1.0 - startC;
	float newPeak = 1.0 - d * d / (peak + d - startC);
	color *= newPeak / peak;
	float g = 1.0 - 1.0 / (desat * (peak - newPeak) + 1.0);
	return mix(color, vec3(newPeak), g);
}
`;
const realize = <X extends THREE.Material>(m: X): X => {
	m.onBeforeCompile = (sh) => {
		sh.fragmentShader = sh.fragmentShader
			.replace('void main() {', `${FILMIC}\nvoid main() {`)
			.replace('#include <aomap_fragment>', `#include <aomap_fragment>\n\treflectedLight.indirectDiffuse *= 0.66;\n\treflectedLight.indirectSpecular *= 0.83;`)
			.replace('#include <tonemapping_fragment>', `gl_FragColor.rgb = mpNeutral(gl_FragColor.rgb * 1.28);`);
	};
	m.customProgramCacheKey = () => 'mobil-polisi-filmic';
	return m;
};

const liveryTexture = () => {
	const c = document.createElement('canvas');
	c.width = 2048;
	c.height = 256;
	const g = c.getContext('2d')!;
	g.clearRect(0, 0, c.width, c.height);
	// navy band with a yellow pinstripe above and below
	g.fillStyle = '#F2C230';
	g.fillRect(0, 34, 2048, 14);
	g.fillRect(0, 208, 2048, 14);
	g.fillStyle = '#18264D';
	g.fillRect(0, 52, 2048, 152);
	g.fillStyle = '#FFFFFF';
	g.font = '900 118px "Ubuntu Sans", "DejaVu Sans", sans-serif';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.fillText('POLISI', 1024, 130);
	g.font = '700 46px "Ubuntu Sans", "DejaVu Sans", sans-serif';
	g.fillText('110', 1720, 130);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};

const glowTexture = () => {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	r.addColorStop(0, 'rgba(255,255,255,1)');
	r.addColorStop(0.25, 'rgba(255,255,255,0.55)');
	r.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = r;
	g.fillRect(0, 0, 128, 128);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};

const useMats = () => {
	const env = useEnv();
	return useMemo(() => {
		const std = (p: THREE.MeshPhysicalMaterialParameters) => realize(new THREE.MeshPhysicalMaterial({envMap: env, ...p}));
		const livery = liveryTexture();
		const glow = glowTexture();
		return {
			paint: std({color: '#F4F5F2', roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.9}),
			glass: std({color: '#1A2228', roughness: 0.04, metalness: 0.2, envMapIntensity: 1.6, clearcoat: 1}),
			trim: std({color: '#1D1E20', roughness: 0.62, metalness: 0.0, envMapIntensity: 0.3}),
			chrome: std({color: '#D8DCDF', roughness: 0.12, metalness: 1, envMapIntensity: 1.2}),
			rubber: std({color: '#18181A', roughness: 0.88, metalness: 0, envMapIntensity: 0.15}),
			rim: std({color: '#B9BEC2', roughness: 0.25, metalness: 0.9, envMapIntensity: 1}),
			head: std({color: '#EFF4F7', roughness: 0.05, metalness: 0.1, emissive: '#FFF6DE', emissiveIntensity: 0.25, envMapIntensity: 1.4}),
			tail: std({color: '#8E1016', roughness: 0.15, emissive: '#B0141B', emissiveIntensity: 0.3, envMapIntensity: 1}),
			amber: std({color: '#E08A1C', roughness: 0.2, emissive: '#E08A1C', emissiveIntensity: 0.2}),
			interior: new THREE.MeshBasicMaterial({color: '#141517'}),
			livery: realize(new THREE.MeshPhysicalMaterial({map: livery, transparent: true, roughness: 0.3, clearcoat: 1, envMap: env, envMapIntensity: 0.8, polygonOffset: true, polygonOffsetFactor: -2})),
			red: new THREE.MeshBasicMaterial({color: '#FF2A2A'}),
			blue: new THREE.MeshBasicMaterial({color: '#2F6BFF'}),
			redOff: std({color: '#5A1416', roughness: 0.2, envMapIntensity: 1}),
			blueOff: std({color: '#152A5E', roughness: 0.2, envMapIntensity: 1}),
			glowR: new THREE.SpriteMaterial({map: glow, color: '#FF3030', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true}),
			glowB: new THREE.SpriteMaterial({map: glow, color: '#3A70FF', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true}),
			plate: std({color: '#111111', roughness: 0.5}),
			shadow: new THREE.MeshBasicMaterial({color: '#000000', transparent: true, opacity: 0.38, depthWrite: false}),
		};
	}, [env]);
};
type Mats = ReturnType<typeof useMats>;

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

/** Side profile (z forward, y up) extruded across the width (x), rounded edges. */
const sideExtrude = (pts: [number, number][], width: number, bevel = BEV, holes: [number, number, number][] = []) => {
	const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
	for (const [cz, cy, r] of holes) {
		const h = new THREE.Path();
		h.absarc(cz, cy, r, 0, Math.PI * 2, true);
		s.holes.push(h);
	}
	const g = new THREE.ExtrudeGeometry(s, {depth: width - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24});
	// shape x → world z, extrusion → world x (centred)
	g.rotateY(-Math.PI / 2);
	g.translate((width - 2 * bevel) / 2, 0, 0);
	g.computeVertexNormals();
	return g;
};

/** Lower body with both wheel arches cut out. */
const bodyProfile = (): [number, number][] => {
	const pts: [number, number][] = [];
	const arch = (cz: number) => {
		const r = R + 0.07;
		const yc = R;
		for (let i = 0; i <= 18; i++) {
			const a = Math.PI - (i / 18) * Math.PI;
			pts.push([cz + Math.cos(a) * r, Math.max(0.36, yc + Math.sin(a) * r)]);
		}
	};
	pts.push([-L / 2 + 0.12, 0.38]);
	arch(-WB / 2);
	arch(WB / 2);
	pts.push([L / 2 - 0.14, 0.38]);
	pts.push([L / 2 - 0.04, 0.55]);
	pts.push([L / 2 - 0.06, 0.82]);
	pts.push([L / 2 - 0.2, 0.98]);
	pts.push([L / 2 - 0.55, 1.04]);
	pts.push([1.12, 1.1]);
	pts.push([-L / 2 + 0.16, 1.12]);
	pts.push([-L / 2 + 0.05, 0.98]);
	pts.push([-L / 2 + 0.04, 0.58]);
	return pts;
};

const cabinProfile = (): [number, number][] => [
	[1.16, 1.08],
	[0.28, 1.66],
	[-1.6, 1.71],
	[-2.12, 1.66],
	[-2.2, 1.08],
];

/** Rounded tyre (lathe) + alloy rim with five spokes. */
const tyreGeo = () => {
	const pts: THREE.Vector2[] = [];
	const w = 0.13;
	const rIn = 0.24;
	const n = 10;
	pts.push(new THREE.Vector2(rIn, -w));
	for (let i = 0; i <= n; i++) {
		const a = -Math.PI / 2 + (i / n) * Math.PI;
		pts.push(new THREE.Vector2(R - 0.05 + Math.cos(a) * 0.05, Math.sin(a) * w));
	}
	pts.push(new THREE.Vector2(rIn, w));
	const g = new THREE.LatheGeometry(pts, 40);
	g.rotateZ(Math.PI / 2);
	return g;
};

const Wheel: React.FC<{mats: Mats; at: [number, number, number]; spin: number; steer: number; side: number}> = ({mats, at, spin, steer, side}) => {
	const tyre = useMemo(tyreGeo, []);
	return (
		<group position={at} rotation={[0, steer, 0]}>
			<group rotation={[spin, 0, 0]}>
				<mesh geometry={tyre} material={mats.rubber} castShadow />
				<mesh rotation={[0, 0, Math.PI / 2]} position={[side * 0.1, 0, 0]} material={mats.rim}>
					<cylinderGeometry args={[0.235, 0.235, 0.03, 32]} />
				</mesh>
				{[0, 1, 2, 3, 4].map((i) => (
					<mesh key={i} position={[side * 0.122, 0, 0]} rotation={[(i / 5) * Math.PI * 2, 0, 0]} material={mats.chrome}>
						<boxGeometry args={[0.02, 0.42, 0.05]} />
					</mesh>
				))}
				<mesh rotation={[0, 0, Math.PI / 2]} position={[side * 0.13, 0, 0]} material={mats.trim}>
					<cylinderGeometry args={[0.05, 0.05, 0.02, 16]} />
				</mesh>
			</group>
		</group>
	);
};

const Box: React.FC<{p: [number, number, number]; s: [number, number, number]; mat: THREE.Material; r?: [number, number, number]; shadow?: boolean}> = ({p, s, mat, r = [0, 0, 0], shadow = false}) => (
	<mesh position={p} rotation={r} material={mat} castShadow={shadow}>
		<boxGeometry args={s} />
	</mesh>
);

// ---------------------------------------------------------------------------
// Car
// ---------------------------------------------------------------------------

export type MobilPolisiProps = {
	/** seconds; the light bar flashes while `sirene` is on */
	flash?: number;
	sirene?: boolean;
	wheel?: number;
	steer?: number;
	/** near-side (−x) rear door, 0 closed … 1 open */
	door?: number;
	brake?: boolean;
};

export const MobilPolisi: React.FC<MobilPolisiProps> = ({flash = 0, sirene = false, wheel = 0, steer = 0, door = 0, brake = false}) => {
	const mats = useMats();
	const body = useMemo(() => sideExtrude(bodyProfile(), W), []);
	const cabin = useMemo(() => sideExtrude(cabinProfile(), W - 0.14, 0.05), []);
	const roof = useMemo(
		() =>
			sideExtrude(
				[
					[0.22, 1.66],
					[-1.62, 1.7],
					[-2.1, 1.65],
					[-2.1, 1.69],
					[-1.62, 1.75],
					[0.22, 1.71],
				],
				W - 0.24,
				0.03,
			),
		[],
	);
	const hw = W / 2;
	// flash pattern: red / blue alternate in quick double bursts
	const ph = (flash * 2.2) % 1;
	const burst = (a: number) => (ph > a && ph < a + 0.09) || (ph > a + 0.14 && ph < a + 0.23);
	const redOn = sirene && burst(0);
	const blueOn = sirene && burst(0.5);
	const doorA = door * 1.15;
	const dz = -0.62; // rear door: from the B-pillar (z -0.05) back to z -1.2
	return (
		<group>
			{/* contact shadow */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} material={mats.shadow} renderOrder={1}>
				<planeGeometry args={[W + 0.2, L + 0.1]} />
			</mesh>
			<mesh geometry={body} material={mats.paint} castShadow receiveShadow />
			<mesh geometry={cabin} material={mats.glass} castShadow />
			<mesh geometry={roof} material={mats.paint} castShadow />
			{/* pillars (A, B, C) in body colour over the glass */}
			{[-1, 1].map((s) => (
				<React.Fragment key={s}>
					<Box p={[s * (hw - 0.07), 1.38, 0.72]} s={[0.03, 0.72, 0.09]} r={[-0.86, 0, 0]} mat={mats.paint} />
					<Box p={[s * (hw - 0.075), 1.39, -0.05]} s={[0.03, 0.6, 0.1]} mat={mats.trim} />
					<Box p={[s * (hw - 0.075), 1.39, -1.25]} s={[0.03, 0.6, 0.1]} mat={mats.trim} />
					<Box p={[s * (hw - 0.07), 1.38, -2.05]} s={[0.03, 0.6, 0.22]} mat={mats.paint} />
				</React.Fragment>
			))}
			{/* black cladding, sills, bumpers */}
			{[-1, 1].map((s) => (
				<Box key={`sill${s}`} p={[s * (hw + 0.035), 0.44, 0]} s={[0.04, 0.12, WB - 0.95]} mat={mats.trim} />
			))}
			<Box p={[0, 0.45, L / 2 - 0.02]} s={[W - 0.1, 0.18, 0.1]} mat={mats.trim} />
			<Box p={[0, 0.47, -L / 2 + 0.02]} s={[W - 0.1, 0.2, 0.1]} mat={mats.trim} />
			{/* grille + headlamps + fog lamps */}
			<Box p={[0, 0.78, L / 2 + 0.01]} s={[0.9, 0.2, 0.04]} mat={mats.trim} />
			{[-0.3, -0.15, 0, 0.15, 0.3].map((x) => (
				<Box key={x} p={[x, 0.78, L / 2 + 0.035]} s={[0.012, 0.16, 0.01]} mat={mats.chrome} />
			))}
			{[-1, 1].map((s) => (
				<React.Fragment key={`h${s}`}>
					<Box p={[s * 0.68, 0.84, L / 2 - 0.035]} s={[0.36, 0.13, 0.08]} r={[0.25, 0, 0]} mat={mats.head} />
					<Box p={[s * 0.88, 0.84, L / 2 - 0.09]} s={[0.06, 0.08, 0.06]} mat={mats.amber} />
					<mesh position={[s * 0.66, 0.5, L / 2 + 0.035]} rotation={[Math.PI / 2, 0, 0]} material={mats.head}>
						<cylinderGeometry args={[0.05, 0.05, 0.02, 16]} />
					</mesh>
					{/* tail lamps */}
					<Box p={[s * (hw - 0.09), 0.86, -L / 2 + 0.03]} s={[0.16, 0.3, 0.06]} mat={brake ? mats.red : mats.tail} />
					{/* mirrors */}
					<Box p={[s * (hw + 0.09), 1.18, 0.95]} s={[0.16, 0.12, 0.08]} mat={mats.trim} shadow />
					{/* door seams + handles */}
					<Box p={[s * (hw + 0.004), 0.72, -0.05]} s={[0.006, 0.66, 0.012]} mat={mats.trim} />
					<Box p={[s * (hw + 0.004), 0.72, -1.2]} s={[0.006, 0.6, 0.012]} mat={mats.trim} />
					<Box p={[s * (hw + 0.004), 0.72, 1.05]} s={[0.006, 0.62, 0.012]} mat={mats.trim} />
					<Box p={[s * (hw + 0.012), 0.95, 0.35]} s={[0.02, 0.03, 0.16]} mat={mats.chrome} />
					<Box p={[s * (hw + 0.012), 0.95, -0.8]} s={[0.02, 0.03, 0.16]} mat={mats.chrome} />
					{/* livery band */}
					<mesh position={[s * (hw + 0.006), 0.74, -0.2]} rotation={[0, (s * Math.PI) / 2, 0]} material={mats.livery}>
						<planeGeometry args={[3.6, 0.45]} />
					</mesh>
				</React.Fragment>
			))}
			{/* plates */}
			<Box p={[0, 0.58, L / 2 + 0.06]} s={[0.46, 0.13, 0.01]} mat={mats.plate} />
			<Box p={[0, 0.75, -L / 2 - 0.01]} s={[0.46, 0.13, 0.01]} mat={mats.plate} />
			{/* bonnet livery stripe + "POLISI" on the bonnet */}
			<mesh position={[0, 1.075, 1.6]} rotation={[-Math.PI / 2 + 0.08, 0, Math.PI / 2]} material={mats.livery}>
				<planeGeometry args={[1.0, 0.3]} />
			</mesh>
			{/* light bar */}
			<group position={[0, 1.77, -0.15]}>
				<Box p={[0, 0, 0]} s={[1.25, 0.06, 0.3]} mat={mats.trim} />
				<Box p={[-0.32, 0.075, 0]} s={[0.58, 0.09, 0.26]} mat={redOn ? mats.red : mats.redOff} />
				<Box p={[0.32, 0.075, 0]} s={[0.58, 0.09, 0.26]} mat={blueOn ? mats.blue : mats.blueOff} />
				{redOn ? <sprite position={[-0.32, 0.09, 0]} scale={[1.7, 1.1, 1]} material={mats.glowR} /> : null}
				{blueOn ? <sprite position={[0.32, 0.09, 0]} scale={[1.7, 1.1, 1]} material={mats.glowB} /> : null}
				<Box p={[0, 0.07, 0.14]} s={[0.12, 0.05, 0.03]} mat={mats.chrome} />
			</group>
			{/* near-side rear door: the dark opening shows while it swings out around its front edge */}
			{door > 0.01 ? (
				<>
					<Box p={[-hw - 0.012, 0.85, dz]} s={[0.006, 0.86, 1.1]} mat={mats.interior} />
					<group position={[-hw - 0.02, 0, -0.07]} rotation={[0, -doorA, 0]}>
						<Box p={[-0.03, 0.74, -0.56]} s={[0.06, 0.68, 1.1]} mat={mats.paint} shadow />
						<Box p={[-0.03, 1.36, -0.6]} s={[0.04, 0.5, 1.0]} mat={mats.glass} />
						<Box p={[-0.065, 0.95, -0.9]} s={[0.02, 0.03, 0.16]} mat={mats.chrome} />
					</group>
				</>
			) : null}
			{/* wheels */}
			{[-1, 1].flatMap((sx) =>
				[-1, 1].map((sz) => <Wheel key={`${sx}${sz}`} mats={mats} side={sx} at={[sx * (TRACK / 2 + 0.02), R, (sz * WB) / 2]} spin={wheel} steer={sz > 0 ? steer : 0} />),
			)}
			{/* wheel-well shadows */}
			{[-1, 1].flatMap((sx) =>
				[-1, 1].map((sz) => <Box key={`w${sx}${sz}`} p={[sx * 0.45, R + 0.05, (sz * WB) / 2]} s={[0.3, 0.5, 0.86]} mat={mats.interior} />),
			)}
		</group>
	);
};

export const CAR_DIM = {L, W, R, WB};
