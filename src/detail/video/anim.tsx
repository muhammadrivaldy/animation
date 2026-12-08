/** Frame-driven animation wrappers (no useFrame, no timers). */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {toon} from '../primitives';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

const SETTLE_S = 4;
const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const useSpringFrom = (start: number, config = {damping: 14, stiffness: 120, mass: 0.8}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const local = frame - start;
	const p = local < 0 ? 0 : local > SETTLE_S * fps ? 1 : spring({frame: local, fps, config});
	return {p, visible: local >= 0, frame};
};

export const ramp = (frame: number, a: number, b: number, easing = Easing.inOut(Easing.cubic)) =>
	interpolate(frame, [a, b], [0, 1], {...CLAMP, easing});

/** Visible only inside [from, to) (to = Infinity keeps it). */
const alive = (frame: number, from: number, to?: number) => frame >= from && (to === undefined || frame < to);

/** Placed item: falls in from `h` metres with a spring settle. */
export const Drop: React.FC<{at: number; h?: number; until?: number; children: React.ReactNode}> = ({at, h = 1.5, until, children}) => {
	const {p, frame} = useSpringFrom(at);
	return (
		<group position={[0, (1 - p) * h, 0]} visible={alive(frame, at, until)}>
			{children}
		</group>
	);
};

/** Poured / erected item: grows upward from base height y0 over `dur` frames. */
export const Grow: React.FC<{at: number; y0: number; dur?: number; until?: number; children: React.ReactNode}> = ({at, y0, dur = 45, until, children}) => {
	const frame = useCurrentFrame();
	const t = Math.max(0.0005, ramp(frame, at, at + dur, Easing.out(Easing.cubic)));
	return (
		<group position={[0, y0, 0]} scale={[1, t, 1]} visible={alive(frame, at, until)}>
			<group position={[0, -y0, 0]}>{children}</group>
		</group>
	);
};

/** Pops in (scale about a pivot), optionally pops out at `outAt`. */
export const Pop: React.FC<{at: number; pivot: [number, number, number]; outAt?: number; children: React.ReactNode}> = ({at, pivot, outAt, children}) => {
	const {p, frame} = useSpringFrom(at, {damping: 13, stiffness: 160, mass: 0.6});
	const out = outAt === undefined ? 1 : 1 - ramp(frame, outAt, outAt + 18);
	const sc = Math.max(0.0005, p * out);
	return (
		<group position={pivot} scale={sc} visible={frame >= at && sc > 0.001}>
			<group position={[-pivot[0], -pivot[1], -pivot[2]]}>{children}</group>
		</group>
	);
};

/** Lifts away and disappears (bouwplank dibongkar, tools removed). */
export const Leave: React.FC<{at: number; dur?: number; children: React.ReactNode}> = ({at, dur = 30, children}) => {
	const frame = useCurrentFrame();
	const t = ramp(frame, at, at + dur, Easing.in(Easing.cubic));
	return (
		<group position={[0, t * 2.5, 0]} visible={t < 0.999}>
			{children}
		</group>
	);
};

/** 0 → 1 → 0 envelope for accent windows. */
export const envelope = (frame: number, from: number, to: number, fade = 24) =>
	interpolate(frame, [from, from + fade, to - fade, to], [0, 1, 1, 0], CLAMP);

const tmpColor = new THREE.Color();

/** A toon material whose colour blends rest → accent → rest over [from, to] (deterministic). */
export const useAccentMat = (rest: string, accent: string, from: number, to: number) => {
	const frame = useCurrentFrame();
	const mat = useMemo(() => toon({color: rest}), [rest]);
	mat.color.set(rest).lerp(tmpColor.set(accent), envelope(frame, from, to));
	return mat;
};
