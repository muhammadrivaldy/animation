/** The three ways to look at the box map: from straight above, from the air, and the keliling desa ride. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {OrthographicCamera, PerspectiveCamera} from '@react-three/drei';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {BoxDesa, TAGS} from './BoxDesa';
import {direction} from './geometry';
import {HOUSES, IRIGASI, KALI, on, type Road, ROADS, type Stream} from './layout';
import {tourAt} from './tour';

type V3 = [number, number, number];
const FONT = '"Noto Sans", sans-serif';
const INK = '#2B2723';
const SKY = 'linear-gradient(180deg, #8FBFD9 0%, #C5DDE3 32%, #DCE6E2 50%)';
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type Tag = {id: string; name: string; at: V3; color: string; small: boolean};
const NameTag: React.FC<{tag: Tag; x: number; y: number; size: number; stem?: number; opacity?: number}> = ({tag, x, y, size, stem = 0, opacity = 1}) => (
	<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, ${stem ? '-100%' : '-50%'})`, opacity, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
		<div style={{display: 'flex', alignItems: 'center', background: '#FFFFFF', border: `2px solid ${INK}`, borderLeft: `${size * 0.4}px solid ${tag.color}`, padding: `${size * 0.14}px ${size * 0.4}px`, fontFamily: FONT, fontWeight: 700, fontSize: size, lineHeight: 1.15, color: INK, whiteSpace: 'nowrap'}}>{tag.name}</div>
		{stem ? <div style={{width: 3, height: stem, background: INK}} /> : null}
	</div>
);

const Stage: React.FC<{children: React.ReactNode; fog?: boolean; clear?: number}> = ({children, fog, clear}) => {
	const {width, height} = useVideoConfig();
	return (
		<ThreeCanvas width={width} height={height} flat shadows="percentage" gl={{antialias: true, alpha: true}}>
			{children}
			<BoxDesa fog={fog} clear={clear} />
		</ThreeCanvas>
	);
};

// ---------------------------------------------------------------------------
// Map from above, north up
// ---------------------------------------------------------------------------

const MAP = {x: 12, z: 14, scale: 6.5}; // centre, and pixels per metre
/** Tags that would cover a neighbour are moved this many metres on the map. */
const NUDGE: Record<string, [number, number]> = {taman: [6, 1], masjid: [0, 2], bengkel: [-3, -6], 'warung-1': [2, -5], 'pos-ronda-1': [-4, -5], 'warung-2': [6, -6], jembatan: [14, 0], gapura: [15, -9], 'pos-ronda-2': [0, -5], 'balai-desa': [0, -13], posyandu: [0, 2]};

/** Where each road's name is written: near this x (axis 0) or z (axis 1). */
const ROAD_NAMES: [Road | Stream, number, 0 | 1, string?][] = [
	[ROADS.desa, 84, 0], [ROADS.utara, -26, 0], [ROADS.selatan, 4, 0], [ROADS.masjid, -20, 1], [ROADS.jembatan, -18, 1], [ROADS.timur, -20, 1], [ROADS.kopdes, 70, 1], [ROADS.smp, 72, 1], [KALI, -30, 0], [IRIGASI, 70, 1],
];
export const Peta: React.FC = () => {
	const {width, height} = useVideoConfig();
	const px = (x: number, z: number) => ({x: width / 2 + (x - MAP.x) * MAP.scale, y: height / 2 + (z - MAP.z) * MAP.scale});
	const roadName = (name: string, x: number, z: number, turn = 0) => {
		const p = px(x, z);
		return <div key={name} style={{position: 'absolute', left: p.x, top: p.y, transform: `translate(-50%,-50%) rotate(${turn}deg)`, fontFamily: FONT, fontWeight: 700, fontSize: 21, color: '#FFFFFF', WebkitTextStroke: `5px ${INK}`, paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>{name}</div>;
	};
	return (
		<AbsoluteFill style={{background: '#9BB568'}}>
			<Stage fog={false}>
				<OrthographicCamera makeDefault position={[MAP.x, 300, MAP.z]} zoom={MAP.scale} near={1} far={700} up={[0, 0, -1]} onUpdate={(c) => c.lookAt(MAP.x, 0, MAP.z)} />
			</Stage>
			{ROAD_NAMES.map(([r, at, axis, name]) => {
				const i = r.line.indexOf(on(r as Road, at, axis));
				const [dx, dz] = direction(r.line, i);
				const turn = (Math.atan2(dz, dx) * 180) / Math.PI;
				return roadName(name ?? r.name, r.line[i][0], r.line[i][1], turn > 90 ? turn - 180 : turn < -90 ? turn + 180 : turn);
			})}
			{TAGS.map((t) => {
				const [dx, dz] = NUDGE[t.id] ?? [0, 0];
				const p = px(t.at[0] + dx, t.at[2] + dz);
				return <NameTag key={t.id} tag={t} x={p.x} y={p.y} size={t.small ? 19 : 27} />;
			})}
			<div style={{position: 'absolute', left: 40, top: 36, background: '#FFFFFF', border: `3px solid ${INK}`, padding: '18px 26px', fontFamily: FONT, color: INK}}>
				<div style={{fontSize: 44, fontWeight: 800}}>Peta desa</div>
				<div style={{fontSize: 24}}>{HOUSES.length} rumah. Atap genteng = rumah warga.</div>
			</div>
			<div style={{position: 'absolute', right: 40, top: 36, background: '#FFFFFF', border: `3px solid ${INK}`, padding: '14px 22px', fontFamily: FONT, color: INK, fontSize: 26, fontWeight: 700, textAlign: 'center'}}>
				▲<br />Utara
			</div>
			<div style={{position: 'absolute', right: 40, bottom: 36, background: '#FFFFFF', border: `3px solid ${INK}`, padding: '12px 20px', fontFamily: FONT, color: INK, fontSize: 24, fontWeight: 700}}>
				<div style={{width: 50 * MAP.scale, height: 12, background: `linear-gradient(90deg, ${INK} 50%, #FFFFFF 50%)`, border: `2px solid ${INK}`}} />
				50 meter
			</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------
// Perspective views
// ---------------------------------------------------------------------------

const useProjector = (p: V3, look: V3, fov: number) => {
	const {width, height} = useVideoConfig();
	return useMemo(() => {
		const c = new THREE.PerspectiveCamera(fov, width / height, 0.3, 4000);
		c.position.set(...p);
		c.lookAt(...look);
		c.updateMatrixWorld();
		return (at: V3) => {
			const v = new THREE.Vector3(...at).project(c);
			return {x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, ahead: v.z < 1, far: c.position.distanceTo(new THREE.Vector3(...at))};
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [p.join(), look.join(), fov, width, height]);
};

type Placed = {tag: Tag; x: number; y: number; stem: number; opacity: number};
/** Lifts a tag on a longer stem when it would cover one below it. The lift fades in with the overlap, so it never jumps. */
const spread = (tags: Placed[], size: number): Placed[] => {
	const out: Placed[] = [];
	const half = (t: Placed) => t.tag.name.length * size * 0.31 + size * 0.6;
	for (const t of [...tags].sort((a, b) => b.y - a.y)) {
		let y = t.y;
		for (const o of out) {
			const side = half(t) + half(o) - Math.abs(t.x - o.x);
			const top = o.y - o.stem;
			const need = size * 1.75 - Math.abs(top - (y - t.stem));
			if (side > 0 && need > 0) y -= (size * 1.75 - (top - (y - t.stem))) * clamp01(side / size) * Math.min(1, o.opacity * 2);
		}
		out.push({...t, stem: t.stem + t.y - y});
	}
	return out;
};

const Eye: React.FC<{p: V3; look: V3; fov: number}> = ({p, look, fov}) => <PerspectiveCamera makeDefault position={p} fov={fov} near={0.3} far={4000} onUpdate={(c) => c.lookAt(...look)} />;

export const Aerial: React.FC = () => {
	const [p, look, fov]: [V3, V3, number] = [[-105, 215, 305], [2, 0, 26], 44];
	const project = useProjector(p, look, fov);
	return (
		<AbsoluteFill style={{background: SKY}}>
			<Stage clear={130}><Eye p={p} look={look} fov={fov} /></Stage>
			{spread(TAGS.filter((t) => !t.small).map((tag) => ({tag, ...project(tag.at), stem: 26, opacity: 1})), 24).map((t) => <NameTag key={t.tag.id} {...t} size={24} />)}
		</AbsoluteFill>
	);
};

export const KelilingDesa: React.FC = () => {
	const {fps, width, height} = useVideoConfig();
	const {p, look} = tourAt(useCurrentFrame() / fps);
	const project = useProjector(p, look, 58);
	const high = clamp01((p[1] - 30) / 30);
	const size = 38 - 12 * high;
	const tags = TAGS.flatMap((tag) => {
		const q = project(tag.at);
		if (!q.ahead) return [];
		// near the road only close places are named; from the air all the main ones are
		const near = clamp01(((tag.small ? 45 : 75) - q.far) / 8) * clamp01((q.far - 7) / 5);
		const opacity = Math.max(near * (1 - high), tag.small ? 0 : high) * clamp01((Math.min(q.x, width - q.x) - tag.name.length * size * 0.31 - size * 0.6) / 60) * clamp01((height - 120 - q.y) / 120);
		return opacity > 0.01 ? [{tag, x: q.x, y: Math.max(260, q.y), stem: 30, opacity}] : [];
	});
	return (
		<AbsoluteFill style={{background: SKY}}>
			<Stage clear={Math.max(0, p[1] - 60) * 1.4}><Eye p={p} look={look} fov={58} /></Stage>
			{spread(tags, size).map((t) => <NameTag key={t.tag.id} {...t} size={size} />)}
		</AbsoluteFill>
	);
};
