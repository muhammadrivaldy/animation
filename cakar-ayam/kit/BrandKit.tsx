/**
 * caritukang video kit: the LOCKED 2D overlays shared by every caritukang explainer video.
 * Change only when the user asks (see .claude/skills/caritukang-video/references/locked-specs.md).
 *
 * All components take the STORY clock `t` (seconds) plus explicit windows, so any video can reuse
 * them with its own SEC table. Captions + the caritukang.co brand tag live in QuickCaptions.tsx.
 */
import React from 'react';
import {AbsoluteFill, Easing, OffthreadVideo, Sequence, interpolate, spring, staticFile} from 'remotion';

export const FONT = '"Ubuntu Sans", "Noto Sans", "DejaVu Sans", sans-serif';
export const INK = '#1E1E1E';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/**
 * Topic header (top centre, y 205): yellow tag + title card, white stroked subtitle.
 * Visible the whole video except during the CTA window `hide` (story seconds).
 */
export const TopicHeader: React.FC<{t: number; fps: number; tag: string; title: string; subtitle: string; hide: readonly [number, number]}> = ({t, fps, tag, title, subtitle, hide}) => {
	const k = spring({frame: Math.round((t - 0.1) * fps), fps, config: {damping: 14, stiffness: 200}});
	const h = interpolate(t, [hide[0] - 0.1, hide[0] + 0.2, hide[1] - 0.1, hide[1] + 0.3], [0, 1, 1, 0], clamp);
	return (
		<div style={{position: 'absolute', left: 0, width: 1080, top: 205, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, fontFamily: FONT, opacity: k * (1 - h), transform: `translateY(${(1 - k) * -30}px)`}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 14, background: '#FFFDF7', border: `4px solid ${INK}`, borderRadius: 16, padding: '8px 22px 9px 12px', boxShadow: `5px 5px 0 ${INK}`}}>
				<div style={{background: '#FFD23F', border: `3px solid ${INK}`, borderRadius: 10, padding: '2px 12px', fontWeight: 900, fontSize: 26, color: INK, letterSpacing: 1}}>{tag}</div>
				<div style={{fontWeight: 900, fontSize: 40, color: INK, letterSpacing: 1}}>{title}</div>
			</div>
			<div style={{fontWeight: 800, fontSize: 30, color: '#FFFFFF', WebkitTextStroke: `7px ${INK}`, paintOrder: 'stroke fill', letterSpacing: 0.3}}>{subtitle}</div>
		</div>
	);
};

/** VHS-style ◀◀ overlay for the "rewind the problem" transition from MASALAH #1 to SOLUSI #1. */
export const RewindOverlay: React.FC<{t: number; at: readonly [number, number]}> = ({t, at}) => {
	if (t < at[0] || t >= at[1] + 0.1) return null;
	const k = interpolate(t, [at[0], at[0] + 0.08, at[1] - 0.1, at[1] + 0.1], [0, 1, 1, 0], clamp);
	return (
		<AbsoluteFill style={{opacity: k}}>
			<AbsoluteFill style={{background: 'repeating-linear-gradient(180deg, rgba(255,255,255,0.10) 0px, rgba(255,255,255,0.10) 3px, rgba(0,0,0,0.06) 3px, rgba(0,0,0,0.06) 7px)', mixBlendMode: 'overlay'}} />
			<AbsoluteFill style={{background: 'rgba(40,70,110,0.18)'}} />
			<div style={{position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 150, color: '#fff', WebkitTextStroke: `10px ${INK}`, paintOrder: 'stroke fill'}}>◀◀</div>
		</AbsoluteFill>
	);
};

/** Rangkuman: checklist cards (green ✓) that slide in one by one during `win` (story seconds). */
export const RecapCards: React.FC<{t: number; fps: number; items: string[]; win: readonly [number, number]}> = ({t, fps, items, win}) => {
	if (t < win[0] + 0.15 || t >= win[1] + 0.2) return null;
	const out = interpolate(t, [win[1] - 0.1, win[1] + 0.2], [1, 0], clamp);
	return (
		<div style={{position: 'absolute', left: 110, right: 110, top: 360, fontFamily: FONT, opacity: out}}>
			{items.map((txt, i) => {
				const at = win[0] + 0.25 + i * 0.32;
				const k = t >= at ? spring({frame: Math.round((t - at) * fps), fps, config: {damping: 12, stiffness: 240}}) : 0;
				return (
					<div
						key={i}
						style={{display: 'flex', alignItems: 'center', gap: 18, marginBottom: 16, background: '#FFFDF7', border: `4px solid ${INK}`, borderRadius: 14, padding: '14px 20px', boxShadow: `5px 5px 0 ${INK}`, opacity: k, transform: `translateX(${(1 - k) * -60}px)`}}
					>
						<div style={{width: 44, height: 44, flex: 'none', borderRadius: 10, background: '#2BB673', border: `3px solid ${INK}`, color: '#fff', fontWeight: 900, fontSize: 30, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>✓</div>
						<div style={{fontWeight: 800, fontSize: 38, color: INK}}>{txt}</div>
					</div>
				);
			})}
		</div>
	);
};

/** Length of public/caritukang-screen.mp4 (0–12.6 s of the raw take at 2×, status bar cropped). */
export const SCREEN_CLIP = 6.3;

/**
 * CTA phone: slides up during the CTA window `win` (story seconds) and plays the caritukang.co
 * screen recording, stretched to fill [screenAt, screenAt + screenLen] on the REAL clock.
 * NEVER swap in more of assets/recordings/video-caritukang.mp4: after ~14 s it shows Google account data.
 */
export const CtaPhone: React.FC<{t: number; fps: number; speed: number; win: readonly [number, number]; screenAt: number; screenLen: number}> = ({t, fps, speed, win, screenAt, screenLen}) => {
	const [a, b] = win;
	if (t < a || t > b + 0.5) return null;
	const inK = spring({frame: Math.round((t - a) * fps), fps, config: {damping: 14, stiffness: 140}});
	const outK = interpolate(t, [b - 0.2, b + 0.35], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
	const y = (1 - inK) * 1400 + outK * 1500;
	return (
		<>
			<AbsoluteFill style={{background: 'rgba(15,18,22,0.38)', opacity: Math.min(inK, 1 - outK)}} />
			<div style={{position: 'absolute', left: 540 - 270, top: 250, width: 540, height: 1060, transform: `translateY(${y}px) rotate(${(1 - inK) * 6}deg)`}}>
				<div style={{position: 'absolute', inset: 0, background: '#151618', borderRadius: 64, border: `5px solid ${INK}`, boxShadow: '0 30px 60px rgba(0,0,0,0.35)'}} />
				<div style={{position: 'absolute', left: 20, top: 20, right: 20, bottom: 20, borderRadius: 48, overflow: 'hidden', background: '#F4F4F4'}}>
					<Sequence from={Math.round((screenAt / speed) * fps)} durationInFrames={Math.round((screenLen / speed) * fps)} layout="none">
						<OffthreadVideo src={staticFile('caritukang-screen.mp4')} muted playbackRate={(SCREEN_CLIP / screenLen) * speed} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 0%'}} />
					</Sequence>
				</div>
				<div style={{position: 'absolute', left: 540 / 2 - 70, top: 34, width: 140, height: 34, borderRadius: 20, background: '#151618'}} />
			</div>
		</>
	);
};

/** Small safety note above the captions while technical sizes are on screen. */
export const Disclaimer: React.FC<{t: number; win: readonly [number, number]; text: string}> = ({t, win, text}) => {
	const k = interpolate(t, [win[0], win[0] + 0.4, win[1] - 0.3, win[1]], [0, 1, 1, 0], clamp);
	if (k <= 0) return null;
	return (
		<div style={{position: 'absolute', left: 0, width: 1080, top: 1540, textAlign: 'center', fontFamily: FONT, fontSize: 25, fontWeight: 600, color: 'rgba(255,255,255,0.92)', textShadow: '0 2px 6px rgba(0,0,0,0.7)', opacity: k}}>
			{text}
		</div>
	);
};
