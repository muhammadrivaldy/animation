/**
 * 2D technical annotation layer for the cakar ayam detail scene:
 * header, leader-line callouts, strata tags, dimension lines, info card.
 * 3D anchors are projected with the exact scene camera (deterministic).
 */
import React from 'react';
import * as THREE from 'three';
import {useVideoConfig} from 'remotion';
import {ACCENT, INK} from '../components/materials/ToonMaterial';
import {CAMERA, L} from './config';
import type {V3} from './geometry';

const FONT = 'Inter, "Noto Sans", "DejaVu Sans", system-ui, sans-serif';

const useProject = () => {
	const {width, height} = useVideoConfig();
	const cam = new THREE.PerspectiveCamera(CAMERA.fov, width / height, 0.1, 80);
	cam.position.set(...CAMERA.position);
	cam.lookAt(...CAMERA.target);
	cam.updateMatrixWorld();
	cam.updateProjectionMatrix();
	const v = new THREE.Vector3();
	return (p: V3) => {
		v.set(...p).project(cam);
		return {x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height};
	};
};

// ---------------------------------------------------------------------------

const CARD_W = 304;
const COL = {left: 36, right: 1080 - 36 - CARD_W};

type Label = {
	at: V3;
	side: 'left' | 'right';
	y: number; // card centre (px)
	title: string;
	sub?: string;
	swatch: string;
};

const LABELS: Label[] = [
	// structure (left column)
	{at: [0.06, 0.7, 0], side: 'left', y: 560, title: 'Stek kolom 4D13', sub: 'besi tunggu, nanti disambung ke kolom', swatch: ACCENT.active},
	{at: [-0.085, 0.42, -0.06], side: 'left', y: 712, title: 'Sengkang Ø8-15', sub: 'pengikat besi kolom', swatch: ACCENT.active},
	{at: [-0.1, -0.45, 0], side: 'left', y: 868, title: 'Pedestal 20×20 cm', sub: 'naik sampai bawah sloof', swatch: '#B9B6AE'},
	{at: [-0.3, -1.0, -0.15], side: 'left', y: 1024, title: 'Telapak 80×80 cm', sub: 'tebal 25 cm, menyebar beban', swatch: '#B9B6AE'},
	{at: [-0.2, -1.19, 0], side: 'left', y: 1180, title: 'Anyaman besi D13', sub: 'jarak 15 cm, dialasi decking 5 cm', swatch: ACCENT.active},
	// top right
	{at: [0.85, 0.706, -0.06], side: 'right', y: 560, title: 'Benang as', sub: 'patokan titik tengah kolom', swatch: '#F2B84B'},
	// bottom right (pasir above lantai kerja so the leaders don't cross)
	{at: [0.74, -1.36, 0], side: 'right', y: 1468, title: 'Urugan pasir', sub: '10 cm, diratakan & dipadatkan', swatch: '#E2C98F'},
	{at: [0.47, -1.275, 0], side: 'right', y: 1590, title: 'Lantai kerja', sub: 'beton tipis 5 cm, alas bersih', swatch: '#B9B6AE'},
];

const Callout: React.FC<{l: Label; project: ReturnType<typeof useProject>}> = ({l, project}) => {
	const a = project(l.at);
	const cardX = l.side === 'left' ? COL.left : COL.right;
	const edgeX = l.side === 'left' ? cardX + CARD_W : cardX;
	const elbowX = edgeX + (l.side === 'left' ? 28 : -28);
	return (
		<>
			<svg width="100%" height="100%" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<polyline points={`${a.x},${a.y} ${elbowX},${l.y} ${edgeX},${l.y}`} fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinejoin="round" />
				<polyline points={`${a.x},${a.y} ${elbowX},${l.y} ${edgeX},${l.y}`} fill="none" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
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
				<div style={{width: 12, background: l.swatch, borderRight: `2px solid ${INK}`}} />
				<div style={{padding: '10px 14px'}}>
					<div style={{fontSize: 27, fontWeight: 800, lineHeight: 1.12}}>{l.title}</div>
					{l.sub ? <div style={{fontSize: 20, fontWeight: 500, opacity: 0.72, marginTop: 3, lineHeight: 1.2}}>{l.sub}</div> : null}
				</div>
			</div>
		</>
	);
};

/** Small tag sitting directly on a soil layer of the section face. */
const StrataTag: React.FC<{at: V3; text: string; project: ReturnType<typeof useProject>}> = ({at, text, project}) => {
	const p = project(at);
	return (
		<div
			style={{
				position: 'absolute',
				left: p.x,
				top: p.y,
				transform: 'translate(-50%, -50%)',
				whiteSpace: 'nowrap',
				background: 'rgba(255,255,255,0.88)',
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

/** Technical dimension line between two projected points, with ticks and a rotated label. */
const Dim: React.FC<{a: V3; b: V3; label: string; offset?: number; project: ReturnType<typeof useProject>}> = ({a, b, label, offset = 0, project}) => {
	const p = project(a);
	const q = project(b);
	const dx = q.x - p.x;
	const dy = q.y - p.y;
	const len = Math.hypot(dx, dy);
	const nx = -dy / len;
	const ny = dx / len;
	const P = {x: p.x + nx * offset, y: p.y + ny * offset};
	const Q = {x: q.x + nx * offset, y: q.y + ny * offset};
	const t = 10;
	let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
	if (angle > 90) angle -= 180;
	if (angle < -90) angle += 180;
	const ux = dx / len;
	const uy = dy / len;
	const arrow = (X: {x: number; y: number}, s: number) =>
		`${X.x + s * ux * 14 + nx * 6},${X.y + s * uy * 14 + ny * 6} ${X.x},${X.y} ${X.x + s * ux * 14 - nx * 6},${X.y + s * uy * 14 - ny * 6}`;
	return (
		<>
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
		</>
	);
};

const Header: React.FC = () => (
	<div style={{position: 'absolute', top: 228, left: 36, right: 36, fontFamily: FONT, color: INK}}>
		<div
			style={{
				background: '#FFFFFF',
				border: `2.6px solid ${INK}`,
				borderRadius: 18,
				padding: '22px 28px 24px',
				boxShadow: '0 6px 0 rgba(30,30,30,0.18)',
			}}
		>
			<div style={{display: 'flex', alignItems: 'center', gap: 12}}>
				<div style={{background: ACCENT.active, color: '#FFFFFF', fontWeight: 800, fontSize: 22, letterSpacing: 1.5, padding: '6px 14px', borderRadius: 999, border: `2px solid ${INK}`}}>
					TAHAP 2 · PONDASI
				</div>
				<div style={{fontSize: 22, fontWeight: 600, opacity: 0.6}}>Potongan melintang</div>
			</div>
			<div style={{fontSize: 60, fontWeight: 800, lineHeight: 1.04, marginTop: 14, letterSpacing: -1}}>Cakar Ayam di Dalam Tanah</div>
			<div style={{fontSize: 27, fontWeight: 500, marginTop: 10, opacity: 0.75}}>Begini isi lubang pondasi sebelum diurug kembali</div>
		</div>
	</div>
);

const InfoCard: React.FC = () => (
	<div style={{position: 'absolute', left: 36, right: 36, top: 1690, fontFamily: FONT, color: INK}}>
		<div
			style={{
				display: 'flex',
				gap: 18,
				alignItems: 'flex-start',
				background: '#FFFFFF',
				border: `2.6px solid ${INK}`,
				borderRadius: 18,
				padding: '20px 24px',
				boxShadow: '0 6px 0 rgba(30,30,30,0.18)',
			}}
		>
			<div style={{flexShrink: 0, width: 54, height: 54, borderRadius: 27, background: ACCENT.highlight, border: `2.4px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 900}}>
				!
			</div>
			<div>
				<div style={{fontSize: 30, fontWeight: 800, lineHeight: 1.15}}>Kenapa harus sampai tanah keras?</div>
				<div style={{fontSize: 24, fontWeight: 500, lineHeight: 1.3, marginTop: 6, opacity: 0.8}}>
					Telapak yang lebar menyebarkan beban kolom ke lapisan tanah yang padat, jadi rumah nggak gampang turun.
				</div>
			</div>
		</div>
	</div>
);

export const DetailOverlay: React.FC = () => {
	const project = useProject();
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<StrataTag at={[1.55, (0 + L.humus) / 2 - 0.02, 0]} text="Tanah humus" project={project} />
			<StrataTag at={[1.78, -1.0, 0]} text="Tanah lempung" project={project} />
			<StrataTag at={[0.05, -2.35, 0]} text="Tanah keras" project={project} />

			<Dim a={[1.3, 0, 0]} b={[1.3, L.pitBottom, 0]} label="±1,4 m" offset={0} project={project} />
			<Dim a={[-0.4, L.lkTop, 0]} b={[0.4, L.lkTop, 0]} label="80 cm" offset={120} project={project} />

			{LABELS.map((l) => (
				<Callout key={l.title} l={l} project={project} />
			))}
			<Header />
			<InfoCard />
		</div>
	);
};
