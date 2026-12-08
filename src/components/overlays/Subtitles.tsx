import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {INK} from '../materials/ToonMaterial';

type Block = {from: number; to: number; chunks: string[]};

/** Narration as subtitles: each block's window is split between chunks by text length. */
export const Subtitles: React.FC<{blocks: Block[]}> = ({blocks}) => {
	const frame = useCurrentFrame();
	const block = blocks.find((b) => frame >= b.from && frame < b.to);
	if (!block) return null;

	const total = block.chunks.reduce((n, c) => n + c.length, 0);
	let start = block.from;
	let text = '';
	let cStart = start;
	let cEnd = block.to;
	for (const c of block.chunks) {
		const end = start + ((block.to - block.from) * c.length) / total;
		if (frame >= start && frame < end) {
			text = c;
			cStart = start;
			cEnd = end;
			break;
		}
		start = end;
	}
	if (!text) return null;
	const o = interpolate(frame, [cStart, cStart + 6, cEnd - 6, cEnd], [0, 1, 1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<div style={{position: 'absolute', top: 1330, left: 72, right: 150, display: 'flex', justifyContent: 'center'}}>
			<div
				style={{
					opacity: o,
					transform: `translateY(${(1 - o) * 8}px)`,
					background: '#FFFFFF',
					border: `2.5px solid ${INK}`,
					borderRadius: 18,
					padding: '16px 26px',
					fontFamily: 'Inter, "Noto Sans", system-ui, sans-serif',
					fontSize: 38,
					fontWeight: 600,
					lineHeight: 1.3,
					color: INK,
					textAlign: 'center',
					maxWidth: 858,
				}}
			>
				{text}
			</div>
		</div>
	);
};
