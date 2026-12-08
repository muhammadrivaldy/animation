/** 2D layer for the MASALAH #1 scene, styled entirely by the Theme's ui tokens. */
import React from 'react';
import * as THREE from 'three';
import {useVideoConfig} from 'remotion';
import type {V3} from '../geometry';
import type {Theme, UiTheme} from './themes';
import {CAMERA, RIDGE_Y, tilted} from './SinkingHouse';

const useProject = () => {
	const {width, height} = useVideoConfig();
	const cam = new THREE.PerspectiveCamera(CAMERA.fov, width / height, 0.1, 120);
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
type Project = ReturnType<typeof useProject>;

const CARD_W = 330;
const COL = {left: 36, right: 1080 - 36 - CARD_W};

const tx = (u: UiTheme, s: string) => (u.upper ? s.toUpperCase() : s);

const cardStyle = (u: UiTheme): React.CSSProperties => ({
	background: u.card,
	border: u.borderW ? `${u.borderW}px solid ${u.border}` : 'none',
	borderRadius: u.radius,
	boxShadow: u.shadow,
	color: u.text,
	fontFamily: u.font,
});

const Corners: React.FC<{color: string}> = ({color}) => (
	<>
		{[
			{top: -5, left: -5, borderTop: 1, borderLeft: 1},
			{top: -5, right: -5, borderTop: 1, borderRight: 1},
			{bottom: -5, left: -5, borderBottom: 1, borderLeft: 1},
			{bottom: -5, right: -5, borderBottom: 1, borderRight: 1},
		].map((c, i) => {
			const {borderTop, borderLeft, borderRight, borderBottom, ...pos} = c as unknown as Record<string, number>;
			return (
				<div
					key={i}
					style={{
						position: 'absolute',
						width: 14,
						height: 14,
						...pos,
						borderTop: borderTop ? `3px solid ${color}` : undefined,
						borderLeft: borderLeft ? `3px solid ${color}` : undefined,
						borderRight: borderRight ? `3px solid ${color}` : undefined,
						borderBottom: borderBottom ? `3px solid ${color}` : undefined,
					}}
				/>
			);
		})}
	</>
);

type Label = {at: V3; side: 'left' | 'right'; y: number; title: string; sub?: string; danger?: boolean};

const Callout: React.FC<{l: Label; project: Project; theme: Theme}> = ({l, project, theme}) => {
	const u = theme.ui;
	const a = project(l.at);
	const cardX = l.side === 'left' ? COL.left : COL.right;
	const edgeX = l.side === 'left' ? cardX + CARD_W : cardX;
	const elbowX = edgeX + (l.side === 'left' ? 30 : -30);
	const pts = `${a.x},${a.y} ${elbowX},${l.y} ${edgeX},${l.y}`;
	const sw = theme.id === 'bold-poster' ? 4 : theme.id === 'blueprint' ? 1.8 : 2.6;
	const swatch = l.danger ? u.danger : u.accent;
	return (
		<>
			<svg width="100%" height="100%" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				{u.leaderHalo ? <polyline points={pts} fill="none" stroke={u.leaderHalo} strokeWidth={sw + 4} strokeLinejoin="round" /> : null}
				<polyline points={pts} fill="none" stroke={u.leader} strokeWidth={sw} strokeLinejoin="round" strokeDasharray={theme.id === 'blueprint' ? '8 6' : undefined} />
				{theme.id === 'blueprint' ? (
					<>
						<circle cx={a.x} cy={a.y} r={11} fill="none" stroke={u.dot} strokeWidth={2} />
						<line x1={a.x - 18} y1={a.y} x2={a.x + 18} y2={a.y} stroke={u.dot} strokeWidth={1.6} />
						<line x1={a.x} y1={a.y - 18} x2={a.x} y2={a.y + 18} stroke={u.dot} strokeWidth={1.6} />
					</>
				) : (
					<circle
						cx={a.x}
						cy={a.y}
						r={theme.id === 'bold-poster' ? 10 : 8}
						fill={l.danger ? u.danger : u.dot}
						stroke={theme.id === 'clay-diorama' ? '#FFFFFF' : u.leader}
						strokeWidth={theme.id === 'clay-diorama' ? 4 : sw}
					/>
				)}
			</svg>
			<div style={{position: 'absolute', left: cardX, top: l.y, width: CARD_W, transform: 'translateY(-50%)', display: 'flex', overflow: theme.id === 'blueprint' ? 'visible' : 'hidden', ...cardStyle(u)}}>
				{theme.id === 'blueprint' ? <Corners color={l.danger ? u.danger : u.accent} /> : null}
				{theme.id === 'site-cutaway' || theme.id === 'bold-poster' ? (
					<div style={{width: theme.id === 'bold-poster' ? 16 : 12, flexShrink: 0, background: swatch, borderRight: `${u.borderW}px solid ${u.border}`}} />
				) : null}
				<div style={{padding: theme.id === 'clay-diorama' ? '16px 22px' : '11px 15px', display: 'flex', gap: 12, alignItems: 'center'}}>
					{theme.id === 'clay-diorama' ? <div style={{flexShrink: 0, width: 16, height: 16, borderRadius: 8, background: swatch}} /> : null}
					<div>
						<div style={{fontFamily: theme.id === 'bold-poster' ? u.headFont : u.font, fontSize: theme.id === 'bold-poster' ? 32 : 27, fontWeight: 800, lineHeight: 1.1, letterSpacing: theme.id === 'blueprint' ? 1 : 0, color: l.danger && theme.id === 'blueprint' ? u.danger : u.text}}>
							{tx(u, l.title)}
						</div>
						{l.sub ? <div style={{fontSize: theme.id === 'blueprint' ? 18 : 20, fontWeight: 500, color: u.muted, marginTop: 4, lineHeight: 1.25}}>{l.sub}</div> : null}
					</div>
				</div>
			</div>
		</>
	);
};

const StrataTag: React.FC<{at: V3; text: string; project: Project; theme: Theme}> = ({at, text, project, theme}) => {
	const u = theme.ui;
	const p = project(at);
	const pill: React.CSSProperties =
		theme.id === 'blueprint'
			? {background: 'transparent', border: `1.4px solid ${u.border}`, borderRadius: 2, color: u.text}
			: theme.id === 'bold-poster'
				? {background: '#111111', color: '#FFFFFF', border: 'none', borderRadius: 0}
				: theme.id === 'clay-diorama'
					? {background: 'rgba(255,255,255,0.85)', color: u.text, borderRadius: 999, boxShadow: '0 4px 12px rgba(120,80,50,0.15)'}
					: {background: 'rgba(255,255,255,0.9)', border: `2px solid ${u.border}`, borderRadius: 999, color: u.text};
	return (
		<div style={{position: 'absolute', left: p.x, top: p.y, transform: 'translate(-50%, -50%)', whiteSpace: 'nowrap', padding: '5px 14px', fontFamily: u.font, fontSize: 22, fontWeight: 700, ...pill}}>
			{tx(u, text)}
		</div>
	);
};

const Header: React.FC<{theme: Theme}> = ({theme}) => {
	const u = theme.ui;
	const isPoster = theme.id === 'bold-poster';
	const tag: React.CSSProperties =
		theme.id === 'blueprint'
			? {color: u.danger, border: `2px solid ${u.danger}`, background: 'rgba(255,77,94,0.12)', borderRadius: 2}
			: isPoster
				? {color: '#FFFFFF', background: u.danger, border: `3px solid #111111`, borderRadius: 0, transform: 'rotate(-2deg)'}
				: theme.id === 'clay-diorama'
					? {color: '#FFFFFF', background: u.danger, borderRadius: 999}
					: {color: '#FFFFFF', background: u.danger, border: `2px solid ${u.border}`, borderRadius: 999};
	return (
		<div style={{position: 'absolute', top: 205, left: 36, right: 36, ...cardStyle(u), padding: isPoster ? '22px 26px 24px' : '20px 26px 22px'}}>
			{theme.id === 'blueprint' ? <Corners color={u.accent} /> : null}
			<div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
				<div style={{fontWeight: 800, fontSize: isPoster ? 26 : 22, letterSpacing: 1.5, padding: '6px 14px', ...tag}}>{theme.id === 'blueprint' ? '⚠ MASALAH #1' : 'MASALAH #1'}</div>
				<div style={{display: 'flex', alignItems: 'center', gap: 8, fontSize: 20, fontWeight: 700, color: u.muted}}>
					<span>{tx(u, 'Checklist')}</span>
					{[0, 1, 2, 3].map((i) => (
						<div
							key={i}
							style={{
								width: 22,
								height: 22,
								borderRadius: theme.id === 'clay-diorama' ? 11 : theme.id === 'site-cutaway' ? 5 : 0,
								border: `2px solid ${theme.id === 'clay-diorama' ? 'rgba(74,59,51,0.35)' : u.border}`,
								background: 'transparent',
							}}
						/>
					))}
					<span>0/4</span>
				</div>
			</div>
			<div style={{fontFamily: u.headFont, fontSize: u.headSize, fontWeight: u.headWeight, lineHeight: 1.02, marginTop: 14, letterSpacing: u.tracking}}>
				{tx(u, 'Rumah ditaruh langsung di tanah lunak')}
			</div>
		</div>
	);
};

const Subtitle: React.FC<{theme: Theme; text: string}> = ({theme, text}) => {
	const u = theme.ui;
	return (
		<div style={{position: 'absolute', left: 60, right: 60, top: 1535, display: 'flex', justifyContent: 'center'}}>
			<div
				style={{
					...cardStyle(u),
					padding: '16px 26px',
					fontSize: theme.id === 'bold-poster' ? 40 : 36,
					fontFamily: theme.id === 'bold-poster' ? u.headFont : u.font,
					fontWeight: theme.id === 'blueprint' ? 600 : 700,
					lineHeight: 1.25,
					textAlign: 'center',
					position: 'relative',
					...(theme.id === 'blueprint' ? {fontSize: 30} : {}),
				}}
			>
				{theme.id === 'blueprint' ? <Corners color={u.accent} /> : null}
				{theme.id === 'bold-poster' ? text.toUpperCase() : text}
			</div>
		</div>
	);
};

export const ProblemOverlay: React.FC<{theme: Theme}> = ({theme}) => {
	const project = useProject();
	const u = theme.ui;
	const labels: Label[] = [
		{at: [0.4, RIDGE_Y + 1.2, -3], side: 'right', y: 560, title: 'Beban puluhan ton', sub: 'atap + dinding + isi rumah', danger: true},
		{at: tilted([2.5, 1.75, -2.25]), side: 'right', y: 790, title: 'Dinding retak miring', sub: 'rumah turun nggak rata', danger: true},
		{at: tilted([-1.7, 0.02, 0]), side: 'left', y: 1085, title: 'Tanpa pondasi', sub: 'lantai & dinding langsung di tanah'},
		{at: [1.6, -1.05, 0], side: 'right', y: 1330, title: 'Tanah lunak tertekan', sub: 'makin berat, makin amblas', danger: true},
	];
	return (
		<div style={{position: 'absolute', inset: 0}}>
			<StrataTag at={[-1.25, -0.5, 0]} text="Tanah lunak" project={project} theme={theme} />
			<StrataTag at={[-1.0, -1.6, 0]} text="Tanah lempung" project={project} theme={theme} />
			<StrataTag at={[-0.3, -2.6, 0]} text="Tanah keras" project={project} theme={theme} />
			{labels.map((l) => (
				<Callout key={l.title} l={l} project={project} theme={theme} />
			))}
			<Header theme={theme} />
			<Subtitle theme={theme} text="Beratnya puluhan ton. Kalau cuma ditaruh di tanah lunak, rumahnya pelan-pelan turun." />
			<div style={{position: 'absolute', left: 0, right: 0, top: 1868, textAlign: 'center', fontFamily: u.font, fontSize: 18, color: u.muted}}>
				{tx(u, 'Ilustrasi · ukuran tipikal rumah 1 lantai')}
			</div>
		</div>
	);
};
