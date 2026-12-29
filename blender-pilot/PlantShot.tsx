/** The mango's test stage for the other plants: `was` shows the animation-bank version in the same shot. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {PohonBambu} from './before/PohonBambu';
import {PohonBeringin} from './before/PohonBeringin';
import {PohonPisang} from './before/PohonPisang';
import {PohonBambuBlender} from './PohonBambuBlender';
import {PohonBeringinBlender} from './PohonBeringinBlender';
import {PohonPisangBlender} from './PohonPisangBlender';
import {Shade, Shot, SKY, Stage} from './TreeShot';

const PLANTS = {
	beringin: {
		Now: PohonBeringinBlender as React.FC<any>,
		Was: PohonBeringin as React.FC<any>,
		gap: 13,
		wall: -9,
		views: {
			full: {p: [6, 3.4, 33], tg: [0, 5.2, 0], fov: 40},
			trunk: {p: [2.4, 1.8, 8.2], tg: [0, 1.9, 0], fov: 42},
			under: {p: [3.4, 1.6, 7], tg: [-0.4, 4.6, 0], fov: 55},
			crown: {p: [5, 6.2, 13], tg: [1.6, 6.6, 0], fov: 32},
		} as Record<string, Shot>,
		// what the clip animates, over 0..1 of the time after the pop-in
		clip: (k: number): Record<string, unknown> => ({roots: k}),
	},
	bambu: {
		Now: PohonBambuBlender as React.FC<any>,
		Was: PohonBambu as React.FC<any>,
		gap: 6,
		wall: -5,
		views: {
			full: {p: [4, 2.6, 21], tg: [0, 4.6, 0], fov: 40},
			trunk: {p: [1.2, 1.3, 5], tg: [0, 1.05, 0], fov: 40},
			under: {p: [1.6, 1.4, 5.4], tg: [0, 4.4, 0], fov: 55},
			crown: {p: [2.4, 6, 9], tg: [0.9, 6.6, 0], fov: 32},
		} as Record<string, Shot>,
		clip: (): Record<string, unknown> => ({}),
	},
	pisang: {
		Now: PohonPisangBlender as React.FC<any>,
		Was: PohonPisang as React.FC<any>,
		gap: 3.4,
		wall: -4,
		views: {
			full: {p: [1.9, 1.75, 8.6], tg: [0, 1.65, 0], fov: 40},
			trunk: {p: [0.9, 0.95, 3], tg: [0, 0.62, 0], fov: 40},
			under: {p: [1.3, 0.9, 2.5], tg: [0.3, 1.5, 0.2], fov: 44},
			crown: {p: [1.8, 2.9, 3.6], tg: [0, 2.15, 0], fov: 40},
		} as Record<string, Shot>,
		clip: (k: number): Record<string, unknown> => ({ripe: k}),
	},
};
export type Plant = keyof typeof PLANTS;
export type PlantProps = {plant: Plant; was?: boolean; view?: string; move?: boolean; count?: number; look?: Record<string, unknown>};

export const PlantShot: React.FC<PlantProps> = ({plant, was, view = 'full', move, count = 1, look}) => {
	const {width, height, fps} = useVideoConfig();
	const t = useCurrentFrame() / fps;
	const k = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
	const {Now, Was, views, clip, gap, wall} = PLANTS[plant];
	const Tree = was ? Was : Now;
	const cam = views[view];
	const anim = move ? {grow: k(0, 0.6), wind: 1, ...clip(k(0.8, 3.4))} : {};
	return (
		<AbsoluteFill style={{background: SKY}}>
			<ThreeCanvas width={width} height={height} flat shadows="percentage" gl={{antialias: true, alpha: true}}>
				<PerspectiveCamera key={view} makeDefault position={cam.p} fov={cam.fov} onUpdate={(c) => c.lookAt(...cam.tg)} />
				<Stage wallAt={wall} front={40} />
				{Array.from({length: count}, (_, i) => (
					<group key={i} position={[((i + 1) >> 1) * (i % 2 ? gap : -gap) * 0.7, 0, i ? -gap * (0.6 + (i % 3) * 0.4) : 0]} rotation={[0, i * 1.3, 0]}>
						<Tree t={t} {...anim} {...look} />
					</group>
				))}
			</ThreeCanvas>
			<Shade />
		</AbsoluteFill>
	);
};
