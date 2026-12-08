import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACCENT, INK} from '../materials/ToonMaterial';

/** Big intro/outro title, placed in the upper third below the safe zone. */
export const TitleCard: React.FC<{title: string; sub?: string; from: number; to: number}> = ({title, sub, from, to}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	if (frame < from || frame > to) return null;
	const inS = spring({frame: frame - from, fps, config: {damping: 16, stiffness: 120}});
	const out = interpolate(frame, [to - 14, to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<div
			style={{
				position: 'absolute',
				top: 300,
				left: 72,
				right: 150,
				opacity: out * inS,
				transform: `translateY(${(1 - inS) * 40}px)`,
				fontFamily: 'Inter, "Noto Sans", system-ui, sans-serif',
				color: INK,
			}}
		>
			<div style={{width: 96, height: 12, borderRadius: 6, background: ACCENT.active, marginBottom: 28}} />
			<div style={{fontSize: 92, fontWeight: 800, lineHeight: 1.02, letterSpacing: -1.5}}>{title}</div>
			{sub ? <div style={{fontSize: 40, fontWeight: 500, marginTop: 22, opacity: 0.7}}>{sub}</div> : null}
		</div>
	);
};
