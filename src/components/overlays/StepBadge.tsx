/**
 * StepBadge.tsx — numbered phase title (e.g. 2 · Pondasi Cakar Ayam) placed below the Reels/TikTok top safe zone.
 * Copy to: src/components/overlays/StepBadge.tsx
 */
import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACCENT, INK} from '../materials/ToonMaterial';

/** Top-of-frame step badge, e.g. step=2 title="Pondasi Cakar Ayam". Sits below the Reels top safe zone. */
export const StepBadge: React.FC<{step: number; title: string; from: number; to: number; accent?: string}> = ({
  step, title, from, to, accent = ACCENT.active,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < from || frame > to) return null;
  const s = spring({frame: frame - from, fps, config: {damping: 16, stiffness: 140}});
  const out = interpolate(frame, [to - 12, to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 260, left: 72, right: 160, display: 'flex', alignItems: 'center', gap: 20,
      opacity: out, transform: `translateY(${(1 - s) * -40}px)`, fontFamily: 'Inter, system-ui, sans-serif', color: INK}}>
      <div style={{width: 84, height: 84, borderRadius: 42, background: accent, border: `3px solid ${INK}`, display: 'flex',
        alignItems: 'center', justifyContent: 'center', fontSize: 44, fontWeight: 800, color: '#FFFFFF', flexShrink: 0}}>{step}</div>
      <div style={{fontSize: 54, fontWeight: 800, lineHeight: 1.1}}>{title}</div>
    </div>
  );
};
