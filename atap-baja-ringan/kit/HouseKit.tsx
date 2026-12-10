/**
 * Parametric Indonesian house kit (neighbours): plastered walls with a stone plinth,
 * kusen windows + door, genteng gable roof with listplang and bubungan, teras,
 * toren on a stand, pagar, AC unit, parabola. Local front = +z, ground at y = 0.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Outlines} from '@react-three/drei';
import {INK} from './lib/ToonMaterial';
import {type V3, worldUV} from './lib/geometry';
import {Block} from './lib/primitives';
import {type WM, paint, wallPaint} from './mats';

// ---------------------------------------------------------------------------
// Openings on a wall face
// ---------------------------------------------------------------------------

/** Window on the plane z = 0 facing +z (place/rotate with a group). */
export const Window: React.FC<{m: WM; w: number; h: number; y: number; frame?: THREE.Material; teralis?: boolean; sill?: boolean}> = ({
	m,
	w,
	h,
	y,
	frame,
	teralis = false,
	sill = true,
}) => {
	const f = 0.06;
	const fm = frame ?? m.frameWhite;
	const x0 = -w / 2;
	const x1 = w / 2;
	return (
		<group>
			<Block min={[x0 + f, y + f, -0.01]} max={[x1 - f, y + h - f, 0.012]} mat={m.glass} />
			<Block min={[x0, y, -0.01]} max={[x0 + f, y + h, 0.045]} mat={fm} />
			<Block min={[x1 - f, y, -0.01]} max={[x1, y + h, 0.045]} mat={fm} />
			<Block min={[x0 + f, y + h - f, -0.01]} max={[x1 - f, y + h, 0.045]} mat={fm} />
			<Block min={[x0 + f, y, -0.01]} max={[x1 - f, y + f, 0.045]} mat={fm} />
			<Block min={[-f / 2, y + f, -0.01]} max={[f / 2, y + h - f, 0.04]} mat={fm} />
			{/* bovenlicht (vent) */}
			<Block min={[x0, y + h + 0.04, -0.01]} max={[x1, y + h + 0.22, 0.045]} mat={fm} />
			<Block min={[x0 + f, y + h + 0.08, 0.0]} max={[x1 - f, y + h + 0.18, 0.05]} mat={m.glassDark} />
			{sill ? <Block min={[x0 - 0.06, y - 0.06, -0.01]} max={[x1 + 0.06, y, 0.09]} mat={m.white} /> : null}
			{teralis
				? Array.from({length: Math.max(2, Math.round(w / 0.14))}, (_, i) => {
						const x = x0 + f + ((w - 2 * f) * (i + 0.5)) / Math.max(2, Math.round(w / 0.14));
						return <Block key={i} min={[x - 0.008, y + f, 0.05]} max={[x + 0.008, y + h - f, 0.066]} mat={m.black} edges={false} />;
					})
				: null}
		</group>
	);
};

export const Door: React.FC<{m: WM; w?: number; h?: number; panel?: THREE.Material}> = ({m, w = 0.9, h = 2.1, panel}) => {
	const f = 0.07;
	const pm = panel ?? m.timberDark;
	return (
		<group>
			<Block min={[-w / 2 + f, 0, -0.01]} max={[w / 2 - f, h - f, 0.03]} mat={pm} uvScale={2} />
			{/* raised panels */}
			<Block min={[-w / 2 + 0.16, 0.25, 0.03]} max={[w / 2 - 0.16, 0.95, 0.045]} mat={pm} uvScale={2} />
			<Block min={[-w / 2 + 0.16, 1.15, 0.03]} max={[w / 2 - 0.16, h - 0.25, 0.045]} mat={pm} uvScale={2} />
			<Block min={[-w / 2, 0, -0.01]} max={[-w / 2 + f, h, 0.05]} mat={m.frameBrown} />
			<Block min={[w / 2 - f, 0, -0.01]} max={[w / 2, h, 0.05]} mat={m.frameBrown} />
			<Block min={[-w / 2, h - f, -0.01]} max={[w / 2, h, 0.05]} mat={m.frameBrown} />
			<mesh position={[w / 2 - 0.16, 1.0, 0.07]} material={m.steel}>
				<boxGeometry args={[0.12, 0.025, 0.03]} />
				<Edges threshold={15} color={INK} lineWidth={1.4} />
			</mesh>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Gable roof, ridge along local x
// ---------------------------------------------------------------------------

export const GableRoof: React.FC<{m: WM; w: number; d: number; h: number; over?: number; pitch?: number; wall: THREE.Material; tiles?: THREE.Material}> = ({
	m,
	w,
	d,
	h,
	over = 0.5,
	pitch = Math.PI / 6,
	wall,
	tiles,
}) => {
	const t = 0.1;
	const run = d / 2 + over;
	const tan = Math.tan(pitch);
	const yEave = h - over * tan;
	const ridgeY = h + (d / 2) * tan;
	const L = w + 2 * over;
	const planes = useMemo(
		() =>
			[-1, 1].map((side) => {
				const len = run / Math.cos(pitch);
				const g = new THREE.BoxGeometry(L, t, len);
				g.translate(0, t / 2, 0);
				g.rotateX(side * pitch);
				g.translate(0, yEave + (run / 2) * tan, (side * run) / 2);
				return worldUV(g, 1);
			}),
		[L, run, pitch, yEave, tan],
	);
	const gable = useMemo(() => {
		const s = new THREE.Shape();
		s.moveTo(-d / 2, h);
		s.lineTo(d / 2, h);
		s.lineTo(0, ridgeY);
		s.closePath();
		const g = new THREE.ExtrudeGeometry(s, {depth: 0.05, bevelEnabled: false});
		g.rotateY(Math.PI / 2); // shape x → world -z … keep symmetric
		return worldUV(g, 1);
	}, [d, h, ridgeY]);
	const rake = useMemo(() => {
		const len = run / Math.cos(pitch) + 0.06;
		return [-1, 1].flatMap((sideX) =>
			[-1, 1].map((sideZ) => {
				const g = new THREE.BoxGeometry(0.03, 0.2, len);
				g.translate(0, -0.02, 0);
				g.rotateX(sideZ * pitch);
				g.translate(sideX * (L / 2 + 0.015), yEave + (run / 2) * tan + 0.04, (sideZ * run) / 2);
				return worldUV(g, 1);
			}),
		);
	}, [run, pitch, L, yEave, tan]);
	const tm = tiles ?? m.gentengX;
	return (
		<group>
			{[-1, 1].map((sx) => (
				<mesh key={sx} geometry={gable} material={wall} position={[sx * (w / 2) - (sx > 0 ? 0.05 : 0), 0, 0]} castShadow>
					<Edges threshold={15} color={INK} lineWidth={2} />
				</mesh>
			))}
			{planes.map((g, i) => (
				<mesh key={i} geometry={g} material={tm} castShadow receiveShadow>
					<Edges threshold={15} color={INK} lineWidth={2} />
				</mesh>
			))}
			{/* listplang along the eaves + rakes */}
			{[-1, 1].map((sz) => (
				<Block key={sz} min={[-L / 2 - 0.03, yEave - 0.2, sz * (run + 0.0) - 0.015]} max={[L / 2 + 0.03, yEave + 0.02, sz * run + 0.015]} mat={m.listplang} />
			))}
			{rake.map((g, i) => (
				<mesh key={i} geometry={g} material={m.listplang} castShadow>
					<Edges threshold={15} color={INK} lineWidth={1.8} />
				</mesh>
			))}
			{/* bubungan */}
			<mesh position={[0, ridgeY + t + 0.02, 0]} rotation={[Math.PI / 4, 0, 0]} material={m.ridge} castShadow>
				<boxGeometry args={[L + 0.04, 0.17, 0.17]} />
				<Edges threshold={15} color={INK} lineWidth={2} />
			</mesh>
		</group>
	);
};

// ---------------------------------------------------------------------------
// Accessories
// ---------------------------------------------------------------------------

export const Toren: React.FC<{m: WM; color?: THREE.Material; h?: number}> = ({m, color, h = 2.6}) => (
	<group>
		{[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => <Block key={`${sx}${sz}`} min={[sx * 0.45 - 0.03, 0, sz * 0.45 - 0.03]} max={[sx * 0.45 + 0.03, h, sz * 0.45 + 0.03]} mat={m.steelDark} />),
		)}
		{[0.9, 1.8].map((y) => (
			<Block key={y} min={[-0.48, y, -0.48]} max={[0.48, y + 0.04, 0.48]} mat={m.steelDark} edges />
		))}
		<Block min={[-0.55, h, -0.55]} max={[0.55, h + 0.06, 0.55]} mat={m.steelDark} />
		<mesh position={[0, h + 0.06 + 0.55, 0]} material={color ?? m.toren} castShadow>
			<cylinderGeometry args={[0.52, 0.55, 1.1, 28]} />
			<Outlines thickness={0.02} color={INK} />
		</mesh>
		{[0.3, 0.6, 0.9].map((y) => (
			<mesh key={y} position={[0, h + 0.06 + y, 0]} material={color ?? m.toren}>
				<torusGeometry args={[0.545, 0.012, 6, 32]} />
			</mesh>
		))}
		<mesh position={[0, h + 0.06 + 1.18, 0]} material={color ?? m.toren} castShadow>
			<cylinderGeometry args={[0.16, 0.5, 0.18, 28]} />
			<Outlines thickness={0.015} color={INK} />
		</mesh>
		<mesh position={[0.3, h / 2, 0.3]} material={m.white}>
			<cylinderGeometry args={[0.025, 0.025, h, 8]} />
		</mesh>
	</group>
);

export const ACUnit: React.FC<{m: WM}> = ({m}) => (
	<group>
		<Block min={[-0.38, 0, 0]} max={[0.38, 0.55, 0.28]} mat={m.white} />
		<mesh position={[-0.08, 0.275, 0.285]} material={m.steelDark}>
			<circleGeometry args={[0.2, 28]} />
		</mesh>
		<mesh position={[-0.08, 0.275, 0.29]} material={m.white}>
			<ringGeometry args={[0.05, 0.065, 20]} />
		</mesh>
		<Block min={[-0.4, -0.06, -0.02]} max={[-0.34, 0.0, 0.34]} mat={m.steelDark} edges={false} />
		<Block min={[0.34, -0.06, -0.02]} max={[0.4, 0.0, 0.34]} mat={m.steelDark} edges={false} />
	</group>
);

export const Dish: React.FC<{m: WM}> = ({m}) => (
	<group>
		<mesh position={[0, 0.5, 0]} material={m.steelDark}>
			<cylinderGeometry args={[0.025, 0.025, 1.0, 8]} />
		</mesh>
		<mesh position={[0, 1.05, 0.05]} rotation={[-0.9, 0, 0]} material={m.white} castShadow>
			<sphereGeometry args={[0.45, 24, 8, 0, Math.PI * 2, 0, 0.55]} />
			<Outlines thickness={0.012} color={INK} />
		</mesh>
	</group>
);

/** Pagar: low plastered wall + posts + steel bars, with a gate gap at local x ∈ [gap0, gap1]. */
export const Fence: React.FC<{m: WM; len: number; wall: THREE.Material; gap?: [number, number]; h?: number}> = ({m, len, wall, gap, h = 1.4}) => {
	const posts: number[] = [];
	for (let x = -len / 2; x <= len / 2 + 1e-6; x += 2) posts.push(x);
	const spans: [number, number][] = gap ? [[-len / 2, gap[0]], [gap[1], len / 2]] : [[-len / 2, len / 2]];
	const bars = useMemo(() => {
		const out: number[] = [];
		for (const [a, b] of spans) for (let x = a + 0.15; x < b - 0.1; x += 0.13) out.push(x);
		return out;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [len, gap?.join()]);
	const barGeo = useMemo(() => new THREE.BoxGeometry(0.02, h - 0.55, 0.02), [h]);
	return (
		<group>
			{spans.map(([a, b], i) => (
				<Block key={i} min={[a, 0, -0.08]} max={[b, 0.5, 0.08]} mat={wall} />
			))}
			{posts
				.filter((x) => !gap || x <= gap[0] + 0.01 || x >= gap[1] - 0.01)
				.map((x) => (
					<Block key={x} min={[x - 0.12, 0, -0.12]} max={[x + 0.12, h + 0.1, 0.12]} mat={wall} />
				))}
			{spans.map(([a, b], i) => (
				<Block key={`r${i}`} min={[a, h - 0.06, -0.02]} max={[b, h - 0.02, 0.02]} mat={m.black} edges={false} />
			))}
			{bars.map((x) => (
				<mesh key={x} geometry={barGeo} material={m.black} position={[x, 0.5 + (h - 0.55) / 2, 0]} />
			))}
		</group>
	);
};

// ---------------------------------------------------------------------------
// Neighbour house
// ---------------------------------------------------------------------------

export type HouseSpec = {
	at: V3;
	rot?: number;
	w: number;
	d: number;
	h?: number;
	color: string;
	trim?: string;
	terrace?: boolean;
	toren?: 'blue' | 'orange' | null;
	fence?: number; // distance of the fence in front of the facade (m)
	ac?: boolean;
	dish?: boolean;
	tiles?: 'red' | 'dark';
};

export const NeighborHouse: React.FC<{m: WM; s: HouseSpec}> = ({m, s}) => {
	const h = s.h ?? 3.2;
	const wall = wallPaint(s.color);
	const fenceWall = wallPaint(s.trim ?? '#E9E4DA');
	const plint = paint('#8E8A82', undefined);
	const {w, d} = s;
	const zf = d / 2;
	return (
		<group position={s.at} rotation={[0, s.rot ?? 0, 0]}>
			<Block min={[-w / 2 - 0.02, 0, -d / 2 - 0.02]} max={[w / 2 + 0.02, 0.4, d / 2 + 0.02]} mat={plint} />
			<Block min={[-w / 2, 0, -d / 2]} max={[w / 2, h, d / 2]} mat={wall} />
			<GableRoof m={m} w={w} d={d} h={h} wall={wall} tiles={s.tiles === 'dark' ? m.gentengDark : m.gentengX} />
			{/* facade */}
			<group position={[-w / 2 + 1.3, 0, zf]}>
				<Door m={m} />
			</group>
			<group position={[0.6, 0, zf]}>
				<Window m={m} w={1.3} h={1.2} y={0.95} teralis />
			</group>
			{w > 6 ? (
				<group position={[w / 2 - 1.1, 0, zf]}>
					<Window m={m} w={1.0} h={1.2} y={0.95} teralis />
				</group>
			) : null}
			{/* side windows */}
			<group position={[w / 2, 0, -0.6]} rotation={[0, Math.PI / 2, 0]}>
				<Window m={m} w={0.9} h={1.1} y={1.0} />
			</group>
			<group position={[-w / 2, 0, -0.9]} rotation={[0, -Math.PI / 2, 0]}>
				<Window m={m} w={0.9} h={1.1} y={1.0} />
			</group>
			{s.terrace ? (
				<group>
					<Block min={[-w / 2 + 0.2, 0, zf]} max={[w / 2 - 0.2, 0.18, zf + 1.7]} mat={m.keramik} />
					{[-w / 2 + 0.35, w / 2 - 0.35].map((x) => (
						<Block key={x} min={[x - 0.09, 0.18, zf + 1.45]} max={[x + 0.09, h - 0.15, zf + 1.63]} mat={m.white} />
					))}
					<Block min={[-w / 2 + 0.1, h - 0.15, zf]} max={[w / 2 - 0.1, h + 0.02, zf + 1.85]} mat={m.white} />
					<Block min={[-w / 2 + 0.1, h - 0.3, zf + 1.8]} max={[w / 2 - 0.1, h - 0.15, zf + 1.85]} mat={m.white} />
					{/* pot bunga on the terrace */}
					{[-w / 2 + 0.7, w / 2 - 0.8].map((x, i) => (
						<group key={x} position={[x, 0.18, zf + 1.2]}>
							<mesh position={[0, 0.16, 0]} material={m.pot} castShadow>
								<cylinderGeometry args={[0.16, 0.12, 0.32, 16]} />
								<Outlines thickness={0.01} color={INK} />
							</mesh>
							<mesh position={[0, 0.5, 0]} material={i ? m.leaf2 : m.leaf1} castShadow>
								<icosahedronGeometry args={[0.26, 1]} />
								<Outlines thickness={0.012} color={INK} />
							</mesh>
						</group>
					))}
				</group>
			) : null}
			{s.fence ? (
				<group position={[0, 0, zf + s.fence]}>
					<Fence m={m} len={w + 1.2} wall={fenceWall} gap={[-w / 2 + 0.6, -w / 2 + 2.6]} />
				</group>
			) : null}
			{s.toren ? (
				<group position={[w / 2 + 0.9, 0, -d / 2 + 0.9]}>
					<Toren m={m} color={s.toren === 'orange' ? m.torenOrange : m.toren} />
				</group>
			) : null}
			{s.ac ? (
				<group position={[w / 2, 2.2, 0.9]} rotation={[0, Math.PI / 2, 0]}>
					<ACUnit m={m} />
				</group>
			) : null}
			{s.dish ? (
				<group position={[-w / 4, h + (d / 2) * Math.tan(Math.PI / 6) * 0.55, -d / 4]}>
					<Dish m={m} />
				</group>
			) : null}
		</group>
	);
};
