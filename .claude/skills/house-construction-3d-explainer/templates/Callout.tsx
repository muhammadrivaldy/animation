/**
 * Callout.tsx — 2D Indonesian callout (dot + ink leader + label card) tracking a 3D anchor via useScreenPoint(). Render inside <IsometricStage overlay={...}>. Deterministic; preferred over drei <Html>, which renders through an async React root and can miss Remotion's frame capture.
 * Copy to: src/components/overlays/Callout.tsx
 */
import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {useScreenPoint, type Vec3} from '../stage/IsometricStage';
import {ACCENT, INK} from '../materials/ToonMaterial';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Indonesian callout: dot on a 3D anchor + thin ink leader + label card. Render via <IsometricStage overlay>. */
export const Callout: React.FC<{
  at: Vec3;
  title: string;
  sub?: string;
  from: number;
  to: number;
  /** 'auto' points the card toward frame center so it never leaves the canvas. */
  side?: 'left' | 'right' | 'auto';
  dx?: number; // leader horizontal run (px)
  dy?: number; // leader vertical rise (px, negative = up)
  accent?: string;
}> = ({at, title, sub, from, to, side: sideProp = 'auto', dx = 120, dy = -140, accent = ACCENT.highlight}) => {
  const frame = useCurrentFrame();
  const {width} = useVideoConfig();
  const {x, y} = useScreenPoint(at);
  const side = sideProp === 'auto' ? (x < width / 2 ? 'right' : 'left') : sideProp;
  const o = interpolate(frame, [from, from + 12, to - 12, to], [0, 1, 1, 0], clamp);
  if (o <= 0) return null;
  const draw = interpolate(frame, [from, from + 16], [0, 1], clamp);
  const ex = x + (side === 'right' ? dx : -dx) * draw;
  const ey = y + dy * draw;
  const card = interpolate(frame, [from + 8, from + 20], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: o}}>
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <polyline points={`${x},${y} ${ex},${ey}`} fill="none" stroke={INK} strokeWidth={2.5} />
        <circle cx={x} cy={y} r={8} fill={accent} stroke={INK} strokeWidth={2.5} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: ex,
          top: ey,
          transform: `translate(${side === 'right' ? '0' : '-100%'}, -50%) scale(${0.9 + 0.1 * card})`,
          transformOrigin: side === 'right' ? 'left center' : 'right center',
          opacity: card,
          whiteSpace: 'nowrap',
          background: '#FFFFFF',
          border: `2.5px solid ${INK}`,
          borderRadius: 14,
          padding: '12px 20px',
          color: INK,
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        <div style={{fontSize: 34, fontWeight: 700, lineHeight: 1.15}}>{title}</div>
        {sub ? <div style={{fontSize: 24, fontWeight: 500, opacity: 0.7, marginTop: 4}}>{sub}</div> : null}
      </div>
    </div>
  );
};
