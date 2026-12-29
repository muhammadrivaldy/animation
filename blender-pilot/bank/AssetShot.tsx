/** Any 3D asset, from animation-bank or from ../assets (v: 'new'), in the locked Site Cutaway light. */
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {PerspectiveCamera} from '@react-three/drei';
import {M} from '@bank/core/mats';
import {houseMatrix} from '@bank/core/layout';
import {Shade, Shot, SKY, Stage} from '../TreeShot';

const bank = require.context('@bank/assets', true, /^\.\/[^/]+\/v\d+\/(asset\.tsx|meta\.json)$/);
const mine = require.context('../assets', true, /^\.\/[^/]+\/(asset\.tsx|meta\.json)$/);

export type AssetProps = {
	id: string;
	v: number | 'new';
	cam: Shot;
	/** where the camera ends up over the clip */
	camTo?: Shot;
	props?: Record<string, unknown>;
	/** animated number props: [from, to] over the clip */
	move?: Record<string, [number, number]>;
	ground?: boolean;
	at?: [number, number, number];
	copies?: number;
	/** other assets in the same shot, to check that they fit */
	mates?: {id: string; v: number | 'new'; props?: Record<string, unknown>; at?: [number, number, number]}[];
	/** world-space assets: how far the house leans (rad) and sinks (m) */
	tilt?: number;
	drop?: number;
};

export const AssetShot: React.FC<AssetProps> = ({id, v, cam: from0, camTo, props, move, ground = true, at = [0, 0, 0], copies = 1, mates = [], tilt = 0, drop = 0}) => {
	const {width, height, fps, durationInFrames} = useVideoConfig();
	const f = useCurrentFrame();
	const m = useMemo(() => M(), []);
	const matrix = useMemo(() => houseMatrix(tilt, drop), [tilt, drop]);
	const load = (a: string, n: number | 'new') => {
		const [from, dir] = n === 'new' ? [mine, `./${a}`] : [bank, `./${a}/v${n}`];
		return from(`${dir}/asset.tsx`)[from(`${dir}/meta.json`).export] as React.FC<any>;
	};
	const Asset = load(id, v);
	const k = f / Math.max(1, durationInFrames - 1);
	const go = (a: number, b?: number) => a + ((b ?? a) - a) * k;
	const cam: Shot = camTo ? {p: from0.p.map((a, i) => go(a, camTo.p[i])) as Shot['p'], tg: from0.tg.map((a, i) => go(a, camTo.tg[i])) as Shot['tg'], fov: go(from0.fov, camTo.fov)} : from0;
	const moving = Object.fromEntries(Object.entries(move ?? {}).map(([n, [a, b]]) => [n, a + (b - a) * k]));
	return (
		<AbsoluteFill style={{background: SKY}}>
			<ThreeCanvas width={width} height={height} flat shadows="percentage" gl={{antialias: true, alpha: true}}>
				<PerspectiveCamera makeDefault position={cam.p} fov={cam.fov} near={0.02} onUpdate={(c) => c.lookAt(...cam.tg)} key={camTo ? f : 0} />
				{ground ? <Stage wallAt={-14} front={40} /> : <Stage wallAt={-60} front={-59} />}
				{Array.from({length: copies}, (_, i) => (
					<group key={i} position={[at[0] + i * 0.001, at[1], at[2]]}>
						<Asset m={m} matrix={matrix} t={f / fps} fps={fps} {...props} {...moving} />
					</group>
				))}
				{mates.map((q, i) => {
					const Mate = load(q.id, q.v);
					return (
						<group key={`m${i}`} position={q.at}>
							<Mate m={m} matrix={matrix} t={f / fps} fps={fps} {...q.props} />
						</group>
					);
				})}
			</ThreeCanvas>
			<Shade />
		</AbsoluteFill>
	);
};
