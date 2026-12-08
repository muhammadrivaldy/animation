/**
 * 2D annotation layer for the detail video: step header, time-windowed leader callouts,
 * strata tags, dimension lines, subtitles, intro & outro cards.
 * Anchors are projected with the exact camera of the current frame.
 */
import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACCENT, INK} from '../../components/materials/ToonMaterial';
import type {V3} from '../geometry';
import {LV, PITS} from './layout';
import {NARRATION, PH, STEPS, type Projector, makeProjector, s} from './timeline';
import {T} from './Foundations';
import {MEP_AT} from './MEP';
import {WINDOW, courseAt, roofAt} from './Superstructure';

const FONT = 'Inter, "Noto Sans", "DejaVu Sans", system-ui, sans-serif';
const CLAMP = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const CARD_W = 316;
const COL = {left: 36, right: 1080 - 36 - CARD_W};
const GREY = '#B9B6AE';

const fadeWin = (frame: number, from: number, to: number, f = 12) => interpolate(frame, [from, from + f, to - f, to], [0, 1, 1, 0], CLAMP);

// ---------------------------------------------------------------------------
// Callouts
// ---------------------------------------------------------------------------

type Label = {from: number; to: number; at: V3; side: 'left' | 'right'; y: number; title: string; sub?: string; swatch: string};

const G = PH.galian.from;
const C = PH.cakar.from;
const S = PH.sloof.from;
const D = PH.dinding.from;
const M = PH.mep.from;
const A = PH.atap.from;

const LABELS: Label[] = [
	// 1 · galian
	{from: G + s(0.8), to: G + s(5.2), at: [1.5, 0.9, -3.0], side: 'left', y: 620, title: 'Bouwplank & benang', sub: 'patokan as kolom & level', swatch: '#F2B84B'},
	{from: G + s(6.4), to: G + s(9.4), at: [0.62, -1.35, 0], side: 'right', y: 1300, title: 'Urugan pasir 10 cm', sub: 'alas rata & padat', swatch: '#E2C98F'},
	{from: G + s(7.5), to: G + s(9.4), at: [0.35, -1.275, 0], side: 'left', y: 1300, title: 'Lantai kerja 5 cm', sub: 'beton tipis, alas bersih', swatch: GREY},
	// 2 · cakar ayam (close-up)
	{from: C + s(1.2), to: C + s(3.6), at: [0.25, LV.lkTop + 0.03, -0.05], side: 'right', y: 1420, title: 'Beton decking 5 cm', sub: 'tahu beton, ganjal besi', swatch: GREY},
	{from: C + s(1.8), to: C + s(6.6), at: [-0.2, LV.lkTop + 0.07, 0], side: 'left', y: 1180, title: 'Anyaman besi D13', sub: 'jarak 15 cm, dua arah', swatch: ACCENT.active},
	{from: C + s(3.6), to: C + s(10.8), at: [0.05, 0.55, 0], side: 'left', y: 560, title: 'Stek kolom 4D13', sub: 'besi tunggu untuk kolom', swatch: ACCENT.active},
	{from: C + s(4.2), to: C + s(10.8), at: [-0.07, 0.25, -0.05], side: 'left', y: 712, title: 'Sengkang Ø8-15', sub: 'pengikat besi kolom', swatch: ACCENT.active},
	{from: C + s(4.6), to: C + s(8.4), at: [0, 0.8, -0.05], side: 'right', y: 560, title: 'Unting-unting', sub: 'cek besi tegak lurus', swatch: '#F2B84B'},
	{from: C + s(7.6), to: C + s(10.8), at: [-0.3, -1.1, -0.15], side: 'left', y: 1024, title: 'Telapak 80×80 cm', sub: 'tebal 25 cm, sebar beban', swatch: GREY},
	{from: C + s(8.5), to: C + s(10.8), at: [-0.1, -0.5, 0], side: 'left', y: 868, title: 'Pedestal 20×20 cm', sub: 'naik sampai bawah sloof', swatch: GREY},
	// 3 · sloof
	{from: S + s(0.7), to: S + s(3.3), at: [0.7, -0.45, 0], side: 'left', y: 1250, title: 'Urugan tanah', sub: 'diisi bertahap & dipadatkan', swatch: '#B9774F'},
	{from: S + s(3.4), to: S + s(9.2), at: [1.5, 0.11, 0], side: 'left', y: 760, title: 'Besi sloof 4D10', sub: 'sengkang Ø8 jarak 15 cm', swatch: ACCENT.active},
	{from: S + s(6.0), to: S + s(9.2), at: [1.5, 0.15, -3], side: 'right', y: 620, title: 'Balok sloof 15×20', sub: 'mengikat semua pondasi', swatch: GREY},
	// 4 · kolom & dinding
	{from: D + s(1.0), to: D + s(4.6), at: [3, 1.4, 0], side: 'right', y: 640, title: 'Kolom 15×15 cm', sub: 'di tiap titik pondasi', swatch: ACCENT.active},
	{from: courseAt(3), to: D + s(9.3), at: [1.5, 1.2, -5.95], side: 'left', y: 760, title: 'Dinding hebel', sub: '60×20×10 cm, perekat mortar', swatch: '#E4DFD5'},
	{from: courseAt(11), to: D + s(9.3), at: [(WINDOW.x0 + WINDOW.x1) / 2, WINDOW.y1 + 0.1, -5.95], side: 'right', y: 560, title: 'Balok latei', sub: 'penahan di atas jendela', swatch: GREY},
	// 5 · MEP
	{from: MEP_AT.water + s(0.4), to: PH.mep.to - s(0.3), at: [2.4, 0.5, -5.93], side: 'right', y: 560, title: 'Pipa air bersih ½"', sub: 'ditanam di alur dinding', swatch: ACCENT.water},
	{from: MEP_AT.cable + s(0.4), to: PH.mep.to - s(0.3), at: [0.09, 1.75, -3.6], side: 'left', y: 560, title: 'MCB & jalur kabel', sub: 'kabel di dalam pipa conduit', swatch: ACCENT.highlight},
	{from: MEP_AT.waste + s(0.6), to: PH.mep.to - s(0.3), at: [1.5, 0.02, -4.4], side: 'left', y: 760, title: 'Pipa air kotor 4"', sub: 'miring ±2% ke septic tank', swatch: ACCENT.waste},
	{from: MEP_AT.tank + s(0.8), to: PH.mep.to - s(0.3), at: [5.0, -0.95, 0], side: 'left', y: 1400, title: 'Septic tank 2 ruang', sub: 'endapan → air lebih jernih', swatch: '#7E7652'},
	// 6 · ring & atap
	{from: A + s(0.6), to: A + s(3.6), at: [-1.5, LV.ringTop - 0.05, 0], side: 'left', y: 760, title: 'Ring balok 15×20', sub: 'mengunci kepala kolom', swatch: ACCENT.active},
	{from: roofAt.truss(0), to: A + s(6.6), at: [-1.6, LV.ringTop + 0.9, -5.95], side: 'left', y: 560, title: 'Kuda-kuda baja ringan', sub: 'profil C75, jarak ±1 m', swatch: ACCENT.active},
	{from: roofAt.reng(2), to: PH.atap.to - s(0.3), at: [1.9, LV.ringTop + 0.9, -1.2], side: 'right', y: 560, title: 'Reng jarak 30 cm', sub: 'dudukan genteng', swatch: '#B4BAC0'},
	{from: A + s(6.8), to: PH.atap.to - s(0.3), at: [3, 1.0, 0.03], side: 'right', y: 1300, title: 'Jalur beban', sub: 'atap → kolom → pondasi → tanah keras', swatch: ACCENT.active},
];

const Callout: React.FC<{l: Label; project: Projector; frame: number}> = ({l, project, frame}) => {
	const o = fadeWin(frame, l.from, l.to);
	if (o <= 0) return null;
	const a = project(l.at);
	const slide = (1 - o) * (l.side === 'left' ? -24 : 24);
	const cardX = (l.side === 'left' ? COL.left : COL.right) + slide;
	const edgeX = l.side === 'left' ? cardX + CARD_W : cardX;
	const elbowX = edgeX + (l.side === 'left' ? 28 : -28);
	const pts = `${a.x},${a.y} ${elbowX},${l.y} ${edgeX},${l.y}`;
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			<svg width="100%" height="100%" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<polyline points={pts} fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinejoin="round" />
				<polyline points={pts} fill="none" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
				<circle cx={a.x} cy={a.y} r={7.5} fill={ACCENT.highlight} stroke={INK} strokeWidth={2.4} />
			</svg>
			<div
				style={{
					position: 'absolute',
					left: cardX,
					top: l.y,
					width: CARD_W,
					transform: 'translateY(-50%)',
					display: 'flex',
					background: '#FFFFFF',
					border: `2.4px solid ${INK}`,
					borderRadius: 12,
					overflow: 'hidden',
					fontFamily: FONT,
					color: INK,
					boxShadow: '0 4px 0 rgba(30,30,30,0.18)',
				}}
			>
				<div style={{width: 12, flexShrink: 0, background: l.swatch, borderRight: `2px solid ${INK}`}} />
				<div style={{padding: '10px 14px'}}>
					<div style={{fontSize: 27, fontWeight: 800, lineHeight: 1.12}}>{l.title}</div>
					{l.sub ? <div style={{fontSize: 20, fontWeight: 500, opacity: 0.72, marginTop: 3, lineHeight: 1.2}}>{l.sub}</div> : null}
				</div>
			</div>
		</div>
	);
};

// ---------------------------------------------------------------------------
// Strata tags & dimensions
// ---------------------------------------------------------------------------

const StrataTag: React.FC<{at: V3; text: string; project: Projector; o: number}> = ({at, text, project, o}) => {
	if (o <= 0) return null;
	const p = project(at);
	return (
		<div
			style={{
				position: 'absolute',
				left: p.x,
				top: p.y,
				opacity: o,
				transform: 'translate(-50%, -50%)',
				whiteSpace: 'nowrap',
				background: 'rgba(255,255,255,0.9)',
				border: `2px solid ${INK}`,
				borderRadius: 999,
				padding: '4px 14px',
				fontFamily: FONT,
				fontSize: 22,
				fontWeight: 700,
				color: INK,
			}}
		>
			{text}
		</div>
	);
};

const Dim: React.FC<{a: V3; b: V3; label: string; offset?: number; project: Projector; o: number}> = ({a, b, label, offset = 0, project, o}) => {
	if (o <= 0) return null;
	const p = project(a);
	const q = project(b);
	const dx = q.x - p.x;
	const dy = q.y - p.y;
	const len = Math.hypot(dx, dy) || 1;
	const nx = -dy / len;
	const ny = dx / len;
	const P = {x: p.x + nx * offset, y: p.y + ny * offset};
	const Q = {x: q.x + nx * offset, y: q.y + ny * offset};
	let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
	if (angle > 90) angle -= 180;
	if (angle < -90) angle += 180;
	const ux = dx / len;
	const uy = dy / len;
	const t = 10;
	const arrow = (X: {x: number; y: number}, k: number) =>
		`${X.x + k * ux * 14 + nx * 6},${X.y + k * uy * 14 + ny * 6} ${X.x},${X.y} ${X.x + k * ux * 14 - nx * 6},${X.y + k * uy * 14 - ny * 6}`;
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			<svg width="100%" height="100%" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				{offset !== 0 ? (
					<>
						<line x1={p.x} y1={p.y} x2={P.x + nx * 6} y2={P.y + ny * 6} stroke={INK} strokeWidth={1.6} strokeDasharray="4 4" />
						<line x1={q.x} y1={q.y} x2={Q.x + nx * 6} y2={Q.y + ny * 6} stroke={INK} strokeWidth={1.6} strokeDasharray="4 4" />
					</>
				) : null}
				<line x1={P.x} y1={P.y} x2={Q.x} y2={Q.y} stroke="#FFFFFF" strokeWidth={6} />
				<line x1={P.x} y1={P.y} x2={Q.x} y2={Q.y} stroke={INK} strokeWidth={2.4} />
				<polyline points={arrow(P, 1)} fill="none" stroke={INK} strokeWidth={2.4} />
				<polyline points={arrow(Q, -1)} fill="none" stroke={INK} strokeWidth={2.4} />
				<line x1={P.x - nx * t} y1={P.y - ny * t} x2={P.x + nx * t} y2={P.y + ny * t} stroke={INK} strokeWidth={2.4} />
				<line x1={Q.x - nx * t} y1={Q.y - ny * t} x2={Q.x + nx * t} y2={Q.y + ny * t} stroke={INK} strokeWidth={2.4} />
			</svg>
			<div
				style={{
					position: 'absolute',
					left: (P.x + Q.x) / 2,
					top: (P.y + Q.y) / 2,
					transform: `translate(-50%, -50%) rotate(${angle}deg)`,
					background: ACCENT.highlight,
					border: `2px solid ${INK}`,
					borderRadius: 8,
					padding: '3px 12px',
					fontFamily: FONT,
					fontSize: 24,
					fontWeight: 800,
					color: INK,
					whiteSpace: 'nowrap',
				}}
			>
				{label}
			</div>
		</div>
	);
};

// ---------------------------------------------------------------------------
// Header, subtitles, title cards
// ---------------------------------------------------------------------------

const card = {
	background: '#FFFFFF',
	border: `2.6px solid ${INK}`,
	borderRadius: 18,
	boxShadow: '0 6px 0 rgba(30,30,30,0.18)',
} as const;

const StepHeader: React.FC<{frame: number; fps: number}> = ({frame, fps}) => {
	const st = STEPS.find((x) => frame >= x.ph.from && frame < x.ph.to);
	if (!st) return null;
	const local = frame - st.ph.from;
	const inP = local > 4 * fps ? 1 : spring({frame: local, fps, config: {damping: 16, stiffness: 140}});
	const out = interpolate(frame, [st.ph.to - 12, st.ph.to], [1, 0], CLAMP);
	const x = (1 - inP) * -80;
	return (
		<div style={{position: 'absolute', top: 210, left: 36, right: 36, opacity: Math.min(inP * 1.4, out), transform: `translateX(${x}px)`, fontFamily: FONT, color: INK}}>
			<div style={{...card, padding: '18px 26px 20px'}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 12}}>
					<div style={{background: ACCENT.active, color: '#FFFFFF', fontWeight: 800, fontSize: 22, letterSpacing: 1.5, padding: '6px 14px', borderRadius: 999, border: `2px solid ${INK}`}}>
						TAHAP {st.n} / 6
					</div>
					<div style={{display: 'flex', gap: 6}}>
						{STEPS.map((x) => (
							<div key={x.n} style={{width: 26, height: 8, borderRadius: 4, border: `1.6px solid ${INK}`, background: x.n <= st.n ? ACCENT.active : '#FFFFFF'}} />
						))}
					</div>
				</div>
				<div style={{fontSize: 54, fontWeight: 800, lineHeight: 1.05, marginTop: 12, letterSpacing: -1}}>{st.title}</div>
			</div>
		</div>
	);
};

const Subtitles: React.FC<{frame: number}> = ({frame}) => {
	for (const n of NARRATION) {
		if (frame < n.from || frame >= n.to) continue;
		const len = (n.to - n.from) / n.chunks.length;
		const i = Math.min(n.chunks.length - 1, Math.floor((frame - n.from) / len));
		const a = n.from + i * len;
		const o = fadeWin(frame, a, a + len, 8);
		return (
			<div style={{position: 'absolute', left: 60, right: 60, top: 1530, display: 'flex', justifyContent: 'center', fontFamily: FONT}}>
				<div style={{...card, borderRadius: 16, padding: '16px 26px', opacity: o, fontSize: 36, fontWeight: 700, lineHeight: 1.25, color: INK, textAlign: 'center'}}>
					{n.chunks[i]}
				</div>
			</div>
		);
	}
	return null;
};

const TitleCard: React.FC<{frame: number; fps: number; from: number; to: number; kicker: string; title: string; sub: string}> = ({frame, fps, from, to, kicker, title, sub}) => {
	if (frame < from || frame >= to) return null;
	const p = spring({frame: frame - from, fps, config: {damping: 15, stiffness: 120}});
	const o = Math.min(p, interpolate(frame, [to - 14, to], [1, 0], CLAMP));
	return (
		<div style={{position: 'absolute', top: 260, left: 60, right: 60, opacity: o, transform: `translateY(${(1 - p) * 40}px)`, fontFamily: FONT, color: INK}}>
			<div style={{...card, padding: '30px 34px 34px'}}>
				<div style={{display: 'inline-block', background: ACCENT.active, color: '#FFFFFF', fontWeight: 800, fontSize: 24, letterSpacing: 1.5, padding: '7px 16px', borderRadius: 999, border: `2px solid ${INK}`}}>
					{kicker}
				</div>
				<div style={{fontSize: 76, fontWeight: 900, lineHeight: 1.02, marginTop: 16, letterSpacing: -1.5}}>{title}</div>
				<div style={{fontSize: 30, fontWeight: 500, marginTop: 14, opacity: 0.75}}>{sub}</div>
			</div>
		</div>
	);
};

// ---------------------------------------------------------------------------

export const Overlay: React.FC = () => {
	const frame = useCurrentFrame();
	const {width, height, fps} = useVideoConfig();
	const project = makeProjector(frame, width, height);
	const strata = Math.max(fadeWin(frame, G + s(5.2), PH.galian.to - s(0.4)), fadeWin(frame, C + s(1.0), C + s(4.4)));
	const depth = fadeWin(frame, G + s(4.0), G + s(6.6));
	const footW = fadeWin(frame, T.footing(PITS[PITS.length - 1]) + s(0.8), PH.cakar.to - s(0.4));
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<StrataTag at={[1.75, (0 + LV.humus) / 2 - 0.02, 0]} text="Tanah humus" project={project} o={strata} />
			<StrataTag at={[1.85, -0.85, 0]} text="Tanah lempung" project={project} o={strata} />
			<StrataTag at={[0.0, -2.0, 0]} text="Tanah keras" project={project} o={strata} />
			<Dim a={[1.35, 0, 0]} b={[1.35, LV.pitBottom, 0]} label="±1,4 m" project={project} o={depth} />
			<Dim a={[-0.4, LV.lkTop, 0]} b={[0.4, LV.lkTop, 0]} label="80 cm" offset={110} project={project} o={footW} />
			{LABELS.map((l) => (
				<Callout key={l.title} l={l} project={project} frame={frame} />
			))}
			<StepHeader frame={frame} fps={fps} />
			<TitleCard frame={frame} fps={fps} from={s(0.2)} to={PH.intro.to} kicker="DETAIL KONSTRUKSI" title="Bangun Rumah dari Bawah Tanah" sub="Pondasi sampai rangka atap, dibedah lapis demi lapis" />
			<TitleCard frame={frame} fps={fps} from={PH.outro.from + s(0.2)} to={PH.outro.to + 1} kicker="INTINYA" title="Kuat dari yang Nggak Kelihatan" sub="Simpan video ini buat referensi bangun rumahmu!" />
			<Subtitles frame={frame} />
		</div>
	);
};

