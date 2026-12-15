/**
 * Quick-cut captions (CapCut "auto captions", 1–3 words per card): each chunk pops in on its
 * beat, holds until the next one. White bold text with a black stroke, horizontally centred on
 * the frame. Important words sit in a coloured "marker" pill (ink border + hard shadow):
 *  - `key` without asterisks → the whole chunk is highlighted;
 *  - `key` with `*word*` markup → only the starred part is highlighted ('pakai *BENANG AS*,').
 */
import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export type Chunk = {t: number; text: string; key?: 'red' | 'yellow' | 'green'; end?: number};

const FONT = '"Ubuntu Sans", "Noto Sans", "DejaVu Sans", sans-serif';
const INK = '#141414';
const PILL: Record<NonNullable<Chunk['key']>, {bg: string; fg: string}> = {
	red: {bg: '#FF3B30', fg: '#FFFFFF'},
	yellow: {bg: '#FFD23F', fg: INK},
	green: {bg: '#3BE08A', fg: INK},
};

const parts = (c: Chunk): {s: string; hi: boolean}[] => {
	if (!c.key) return [{s: c.text, hi: false}];
	if (!c.text.includes('*')) return [{s: c.text, hi: true}];
	return c.text
		.split(/(\*[^*]+\*)/)
		.filter(Boolean)
		.map((s) => (s.startsWith('*') ? {s: s.slice(1, -1), hi: true} : {s, hi: false}));
};

/** Caption block centre sits at `y`; the caritukang.co tag (BrandTag) hangs right under it. */
export const CAPTION_Y = 1380;

export const QuickCaptions: React.FC<{chunks: Chunk[]; y?: number}> = ({chunks, y = CAPTION_Y}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	let idx = -1;
	for (let i = 0; i < chunks.length; i++) if (t >= chunks[i].t) idx = i;
	if (idx < 0) return null;
	const c = chunks[idx];
	const end = c.end ?? chunks[idx + 1]?.t ?? Infinity;
	if (t >= end) return null;
	const local = frame - Math.round(c.t * fps);
	const pop = spring({frame: local, fps, config: {damping: 11, stiffness: 320, mass: 0.6}});
	const scale = interpolate(pop, [0, 1], [c.key ? 0.6 : 0.8, 1]);
	const lift = interpolate(pop, [0, 1], [20, 0]);
	const ps = parts(c);
	const len = c.text.replace(/\*/g, '').length;
	const size = len > 18 ? 54 : len > 13 ? 60 : 66;
	const pill = c.key ? PILL[c.key] : null;
	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				width: 1080,
				top: y,
				height: 0,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				transform: `translateY(${lift}px) scale(${scale})`,
				transformOrigin: '50% 50%',
				opacity: interpolate(pop, [0, 0.25], [0, 1], {extrapolateRight: 'clamp'}),
			}}
		>
			<div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, maxWidth: 940, flexWrap: 'wrap'}}>
				{ps.map((p, i) =>
					p.hi && pill ? (
						<span
							key={i}
							style={{
								fontFamily: FONT,
								fontWeight: 900,
								fontSize: size + 4,
								lineHeight: 1.05,
								letterSpacing: 0.5,
								color: pill.fg,
								background: pill.bg,
								border: `5px solid ${INK}`,
								borderRadius: 16,
								padding: '6px 20px 8px',
								boxShadow: `6px 6px 0 ${INK}`,
								transform: `rotate(${-1.5 + (idx % 2) * 3}deg)`,
								whiteSpace: 'nowrap',
							}}
						>
							{p.s.trim()}
						</span>
					) : (
						<span
							key={i}
							style={{
								fontFamily: FONT,
								fontWeight: 800,
								fontSize: size,
								lineHeight: 1.05,
								color: '#FFFFFF',
								textAlign: 'center',
								WebkitTextStroke: `10px ${INK}`,
								paintOrder: 'stroke fill',
								textShadow: '0 6px 0 rgba(0,0,0,0.3)',
								whiteSpace: 'pre-line',
							}}
						>
							{p.s.trim()}
						</span>
					),
				)}
			</div>
		</div>
	);
};

/** Small, always-on brand tag right under the captions. `pulse` (0..1) punches it during the CTA. */
export const BrandTag: React.FC<{y?: number; pulse?: number}> = ({y = CAPTION_Y + 78, pulse = 0}) => (
	<div style={{position: 'absolute', left: 0, width: 1080, top: y, display: 'flex', justifyContent: 'center'}}>
		<div
			style={{
				display: 'flex',
				alignItems: 'center',
				gap: 12,
				fontFamily: FONT,
				fontWeight: 800,
				fontSize: 32,
				letterSpacing: 0.5,
				color: '#FFD23F',
				background: INK,
				border: '3px solid #FFD23F',
				borderRadius: 40,
				padding: '7px 24px 8px 16px',
				boxShadow: '0 6px 16px rgba(0,0,0,0.35)',
				transform: `scale(${1 + 0.18 * pulse})`,
			}}
		>
			<svg width="30" height="30" viewBox="0 0 24 24">
				<path d="M3 11.2 12 4l9 7.2V20a1 1 0 0 1-1 1h-5.2v-6h-5.6v6H4a1 1 0 0 1-1-1z" fill="#FFD23F" />
			</svg>
			caritukang.co
		</div>
	</div>
);
