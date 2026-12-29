/**
 * "Beban" without arrows: outline frames of the footprint sweep down through the building like a
 * press (x-ray, drawn on top), and where the load meets the ground, ripple arcs push into the
 * sectioned soil. Pure functions of `t`.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Line} from '@react-three/drei';
import {type V3} from './lib/geometry';

const frac = (x: number) => ((x % 1) + 1) % 1;

/** Footprint frames descending from yTop to yBot. `xf` maps local points to world (e.g. the tilting house). */
export const PressFrames: React.FC<{
	t: number;
	k: number; // master opacity 0..1
	x: [number, number];
	z: [number, number];
	yTop: number;
	yBot: number;
	t0: number;
	period?: number;
	count?: number;
	color?: string;
	xf?: (p: V3) => V3;
}> = ({t, k, x, z, yTop, yBot, t0, period = 0.9, count = 3, color = '#E5383B', xf = (p) => p}) => {
	const fill = useMemo(() => new THREE.MeshBasicMaterial({color, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide}), [color]);
	if (k <= 0 || t < t0) return null;
	fill.opacity = 0.14 * k;
	return (
		<>
			{Array.from({length: count}, (_, i) => {
				const local = t - t0 - (i * period) / count;
				if (local < 0) return null;
				const ph = frac(local / period);
				const e = ph * ph; // accelerates down: feels heavy
				const y = yTop + (yBot - yTop) * e;
				const a = k * Math.min(1, ph * 6) * (1 - ph) ** 0.6;
				const grow = 1 + 0.12 * ph;
				const cx = (x[0] + x[1]) / 2;
				const cz = (z[0] + z[1]) / 2;
				const hx = ((x[1] - x[0]) / 2) * grow;
				const hz = ((z[1] - z[0]) / 2) * grow;
				const pts = [
					[cx - hx, y, cz - hz],
					[cx + hx, y, cz - hz],
					[cx + hx, y, cz + hz],
					[cx - hx, y, cz + hz],
				].map((p) => xf(p as V3));
				const geo = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p)));
				geo.setIndex([0, 1, 2, 0, 2, 3]);
				return (
					<group key={i}>
						<mesh geometry={geo} material={fill} renderOrder={9} />
						<Line points={[...pts, pts[0]]} color={color} lineWidth={6} transparent opacity={a} depthTest={false} renderOrder={10} />
						<Line points={[...pts, pts[0]]} color="#FFFFFF" lineWidth={1.6} transparent opacity={a * 0.8} depthTest={false} renderOrder={11} />
					</group>
				);
			})}
		</>
	);
};

/** Ripple arcs on the section face (z ≈ 0) spreading down from a point at ground/footing level. */
export const SoilRipples: React.FC<{t: number; k: number; cx: number; y: number; t0: number; width?: number; period?: number; color?: string; z?: number}> = ({
	t,
	k,
	cx,
	y,
	t0,
	width = 0.5,
	period = 0.9,
	color = '#E5383B',
	z = 0.025,
}) => {
	if (k <= 0 || t < t0) return null;
	return (
		<>
			{[0, 1, 2].map((i) => {
				const local = t - t0 - (i * period) / 3;
				if (local < 0) return null;
				const ph = frac(local / period);
				const r = 0.12 + ph * 0.9;
				const a = k * Math.min(1, ph * 5) * (1 - ph);
				const pts: V3[] = Array.from({length: 25}, (_, j) => {
					const ang = Math.PI + (j / 24) * Math.PI;
					return [cx + Math.cos(ang) * (width * 0.5 + r), y + Math.sin(ang) * r * 0.75, z];
				});
				return <Line key={i} points={pts} color={color} lineWidth={5} transparent opacity={a} depthTest={false} renderOrder={10} dashed={false} />;
			})}
		</>
	);
};
