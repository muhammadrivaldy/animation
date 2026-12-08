/**
 * Cakar ayam pieces in the Site Cutaway world (sectioned at z = 0):
 *  - FootingSolid: finished telapak + pedestal (backfilled), used under the good house and for MASALAH #2.
 *  - FootingSite: the open excavation and every build step for SOLUSI #2 … #4 / MASALAH #3, #4.
 * Section faces sit 3 mm in front of the soil cut so they always win the depth test.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges, Line, Outlines} from '@react-three/drei';
import {Easing, interpolate} from 'remotion';
import {INK, getToonGradient} from './kit/lib/ToonMaterial';
import {type V3, mound} from './kit/lib/geometry';
import {mulberry32} from './kit/lib/textures';
import {Block} from './kit/lib/primitives';
import {barGeo, hoopGeo, merge} from './kit/lib/rebar';
import {pressureTexture} from './kit/lib/themes';
import {FOOT, SITE} from './kit/layout';
import {PressFrames, SoilRipples} from './kit/Pressure';
import {EV, SEC, pop, ramp} from './story';

const SEC_M4 = SEC.m4;
import {type WM, paint} from './kit/mats';

const ZF = 0.003; // section faces in front of the soil cut
const R = 0.008; // D13 (drawn a touch thicker for legibility)
const RS = 0.0045; // sengkang Ø8
const clampZ = (z: number) => Math.min(z, ZF);

const toon = (color: string) => new THREE.MeshToonMaterial({color, gradientMap: getToonGradient(3)});

// ---------------------------------------------------------------------------
// Rebar geometry (local to the column axis: x = cx, z = cz)
// ---------------------------------------------------------------------------

const MAT_XS = [-0.375, -0.225, -0.075, 0.075, 0.225, 0.375];
const MAT_ZS = MAT_XS; // full square mat (the site footing sits wholly behind the cut)

/** Full footing cage (anyaman double): bottom mat bent UP at every end, top mat bent DOWN, so the
 *  two layers lock into a square box of rebar ("cakar"). D13 @15 both ways, both layers.
 *  Origin y = 0 is the lowest bar centre; the top layer sits CAGE_H higher (plate 25 cm, cover 5 cm). */
export const CAGE_H = 0.13;
const matGeo = (cx: number, cz: number) => {
	const g: THREE.BufferGeometry[] = [];
	const e = 0.4;
	const H = CAGE_H;
	// bottom layer
	for (const dz of MAT_ZS) {
		const z = cz + dz;
		g.push(barGeo([[cx - e, H - 2 * R, z], [cx - e, 0, z], [cx + e, 0, z], [cx + e, H - 2 * R, z]], R, 0.03));
	}
	for (const dx of MAT_XS) {
		const x = cx + dx;
		g.push(barGeo([[x, H, cz - e + 0.02], [x, 2 * R, cz - e + 0.02], [x, 2 * R, cz + e - 0.02], [x, H, cz + e - 0.02]], R, 0.03));
	}
	// top layer
	for (const dz of MAT_ZS) {
		const z = cz + dz + 0.012;
		g.push(barGeo([[cx - e + 0.03, 2 * R, z], [cx - e + 0.03, H, z], [cx + e - 0.03, H, z], [cx + e - 0.03, 2 * R, z]], R, 0.03));
	}
	for (const dx of MAT_XS) {
		const x = cx + dx + 0.012;
		g.push(barGeo([[x, 4 * R, cz - e + 0.05], [x, H + 2 * R, cz - e + 0.05], [x, H + 2 * R, cz + e - 0.05], [x, 4 * R, cz + e - 0.05]], R, 0.03));
	}
	return merge(g);
};

/** Column stek: 4 bars with L-feet into the footing, up to y = 1.0. */
const stekGeo = (cx: number, cz: number, base: number) => {
	const g: THREE.BufferGeometry[] = [];
	for (const sx of [-1, 1])
		for (const sz of [-1, 1]) {
			const x = cx + sx * 0.055;
			const z = cz + sz * 0.055;
			g.push(barGeo([[x + sx * 0.18, base, z], [x, base, z], [x, 1.0, z]], R, 0.04));
		}
	return merge(g);
};

const hoopsGeo = (cx: number, cz: number, ys: number[]) => merge(ys.map((y) => hoopGeo([cx, y, cz], 0.13, 0.13, RS, 'xz', 0.015)));

// ---------------------------------------------------------------------------
// Finished footing (backfilled)
// ---------------------------------------------------------------------------

export const FootingSolid: React.FC<{
	m: WM;
	cx: number;
	bottom: number; // underside of the telapak
	pedTop: number;
	grow?: number; // 0..1 build-up (plate then pedestal)
	layers?: boolean; // sand + lantai kerja under the plate
	stub?: number; // column stub above ground (MASALAH #2)
	dy?: number; // settlement (MASALAH #2)
}> = ({m, cx, bottom, pedTop, grow = 1, layers = false, stub = 0, dy = 0}) => {
	const {cz, half, ped} = FOOT;
	const kPlate = Math.min(1, grow * 2);
	const kPed = Math.max(0, grow * 2 - 1);
	const plateTop = bottom + 0.25 * kPlate;
	const pedY = bottom + 0.25 + (pedTop - bottom - 0.25) * kPed;
	if (grow <= 0) return null;
	return (
		<group position={[0, dy, 0]}>
			{layers ? (
				<>
					<Block min={[cx - half - 0.1, bottom - 0.15, cz - half - 0.1]} max={[cx + half + 0.1, bottom - 0.05, ZF]} mat={m.sand} sectionMat={m.sand} />
					<Block min={[cx - half - 0.05, bottom - 0.05, cz - half - 0.05]} max={[cx + half + 0.05, bottom, ZF]} mat={m.concrete} sectionMat={m.section} />
				</>
			) : null}
			<Block min={[cx - half, bottom, cz - half]} max={[cx + half, plateTop, ZF]} mat={m.concrete} sectionMat={m.section} />
			{kPed > 0 ? <Block min={[cx - ped, bottom + 0.25, cz - ped]} max={[cx + ped, pedY, ZF]} mat={m.concrete} sectionMat={m.section} /> : null}
			{stub > 0 && kPed >= 1 ? <Block min={[cx - ped, pedTop, cz - ped]} max={[cx + ped, pedTop + stub, ZF]} mat={m.concrete} sectionMat={m.section} /> : null}
			{kPlate >= 1 ? <SectionDots cx={cx} y={bottom + 0.05 + 2 * R + R} /> : null}
		</group>
	);
};

/** Cut ends of the z-direction mat bars on the section face. */
const SectionDots: React.FC<{cx: number; y: number; k?: number}> = ({cx, y, k = 1}) => {
	const mat = useMemo(() => new THREE.MeshBasicMaterial({color: '#3B2F2A'}), []);
	if (k <= 0) return null;
	return (
		<>
			{MAT_XS.map((dx) => (
				<mesh key={dx} position={[cx + dx, y, ZF + 0.002]} material={mat} scale={k}>
					<circleGeometry args={[R * 1.35, 14]} />
				</mesh>
			))}
		</>
	);
};

// ---------------------------------------------------------------------------
// Arrows (load path)
// ---------------------------------------------------------------------------

export const arrowGeo = (len: number, r: number) => {
	const head = r * 4.2;
	const shaft = new THREE.CylinderGeometry(r, r, Math.max(0.001, len - head), 16);
	shaft.translate(0, head + (len - head) / 2, 0);
	const cone = new THREE.ConeGeometry(r * 2.5, head, 20);
	cone.rotateX(Math.PI);
	cone.translate(0, head / 2, 0);
	const g = new THREE.BufferGeometry();
	return merge([shaft.toNonIndexed(), cone.toNonIndexed()]) ?? g;
};

/** Load from a column spreading through the telapak into the ground (green = good, red = bad). */
export const SpreadLoad: React.FC<{cx: number; top: number; base: number; k: number; t: number; color: string; wide?: boolean}> = ({cx, top, base, k, t, color, wide = true}) => {
	const bulb = useMemo(() => new THREE.MeshBasicMaterial({map: pressureTexture(color), transparent: true, depthWrite: false}), [color]);
	if (k <= 0) return null;
	bulb.opacity = 0.55 * k;
	const fan: V3[][] = wide
		? [-1, -0.5, 0, 0.5, 1].map((s) => [
				[cx + s * 0.38, base, 0.02],
				[cx + s * (0.38 + 0.5), base - 0.55 - (1 - Math.abs(s)) * 0.2, 0.02],
			])
		: [[[cx, base, 0.02], [cx, base - 0.6, 0.02]]];
	const n = (pts: V3[]) => {
		const a = pts[0];
		const b = pts[pts.length - 1];
		const kk = Math.min(1, k * 1.3);
		return [a, [a[0] + (b[0] - a[0]) * kk, a[1] + (b[1] - a[1]) * kk, a[2]] as V3];
	};
	return (
		<group>
			<mesh position={[cx, base - 0.55, 0.008]} scale={[wide ? 2.6 : 1.3, wide ? 1.3 : 1.6, 1]} material={bulb} renderOrder={2}>
				<planeGeometry args={[1, 1]} />
			</mesh>
			<Line points={[[cx, top, 0.02], [cx, base, 0.02]]} color={color} lineWidth={6} dashed dashSize={0.12} gapSize={0.08} dashOffset={-t * 1.2} depthTest={false} renderOrder={10} />
			{fan.map((p, i) => (
				<Line key={i} points={n(p)} color={color} lineWidth={5} dashed dashSize={0.1} gapSize={0.07} dashOffset={-t * 1.2} depthTest={false} renderOrder={10} transparent opacity={k} />
			))}
		</group>
	);
};

/** Timber brace (4×4 cm) from a (ground) towards b, grown by k. */
const Brace: React.FC<{a: V3; b: V3; k: number; mat: THREE.Material}> = ({a, b, k, mat}) => {
	const A = new THREE.Vector3(...a);
	const B = new THREE.Vector3(...b);
	const dir = B.clone().sub(A);
	const len = dir.length() * k;
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
	const mid = A.clone().add(dir.normalize().multiplyScalar(len / 2));
	return (
		<mesh position={mid} quaternion={q} material={mat} castShadow>
			<boxGeometry args={[0.045, Math.max(0.001, len), 0.045]} />
			<Edges threshold={15} color={INK} lineWidth={1.2} />
		</mesh>
	);
};

// ---------------------------------------------------------------------------
// Construction site (open pit + build steps)
// ---------------------------------------------------------------------------

/** Pit bottom level for SOLUSI #2 onwards (dug in steps). */
export const digBottom = (t: number) => {
	let y = 0;
	EV.digSteps.forEach((s, i) => {
		const k = ramp(t, s, s + 0.6, Easing.out(Easing.cubic));
		const prev = i ? EV.digLevels[i - 1] : 0;
		if (t >= s) y = prev + (EV.digLevels[i] - prev) * k;
	});
	return y;
};

const TAPE_LEN = 1.6;
const tapeTexture = () => {
	const c = document.createElement('canvas');
	c.width = 64;
	c.height = 2048;
	const g = c.getContext('2d')!;
	g.fillStyle = '#F4C430';
	g.fillRect(0, 0, 64, 2048);
	const pxPerCm = 2048 / (TAPE_LEN * 100);
	g.fillStyle = '#1E1E1E';
	for (let cm = 0; cm <= TAPE_LEN * 100; cm++) {
		const y = cm * pxPerCm;
		const w = cm % 10 === 0 ? 34 : cm % 5 === 0 ? 22 : 12;
		g.fillRect(0, y - 1, w, 2);
		if (cm % 10 === 0 && cm > 0) {
			g.save();
			g.translate(58, y - 3);
			g.rotate(-Math.PI / 2);
			g.font = 'bold 20px "DejaVu Sans", sans-serif';
			g.fillStyle = cm % 50 === 0 ? '#C0262D' : '#1E1E1E';
			g.fillText(String(cm), 0, 0);
			g.restore();
		}
	}
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};

export const FootingSite: React.FC<{m: WM; t: number}> = ({m, t}) => {
	const {cx, half, ped, bottom, sandTop, lkTop, plateTop, pedTop, pitHalf} = FOOT;
	const {cz, pitBack} = SITE;
	const front = cz + half; // front face of the telapak (not cut: the whole footing is behind z = 0)
	const geo = useMemo(
		() => ({
			mat: matGeo(cx, cz),
			stek: stekGeo(cx, cz, lkTop + 0.05 + 3 * R),
			hoops3: hoopsGeo(cx, cz, [-0.95, -0.75, -0.55, -0.35]),
			hoopsAll: hoopsGeo(cx, cz, [-0.15, 0.05, 0.25, 0.45, 0.65, 0.85]),
			heap: mound(0.7, 0.5, 12),
			flakes: (() => {
				const rnd = mulberry32(4);
				return Array.from({length: 46}, () => {
					const along = rnd() < 0.5;
					const p: V3 = along
						? [cx - 0.38 + rnd() * 0.76, 0.012, cz + MAT_ZS[Math.floor(rnd() * MAT_ZS.length)]]
						: [cx + MAT_XS[Math.floor(rnd() * MAT_XS.length)], 0.028, cz - 0.42 + rnd() * 0.84];
					return {p, s: 0.006 + rnd() * 0.01, d: rnd()};
				});
			})(),
			drops: (() => {
				const rnd = mulberry32(9);
				return Array.from({length: 18}, () => ({x: cx - 0.55 + rnd() * 1.1, z: pitBack + 0.1 + rnd() * (-pitBack - 0.15), d: rnd()}));
			})(),
		}),
		[cx, cz, plateTop, pitBack],
	);
	const mats = useMemo(
		() => ({
			rebar: toon('#5E5F61'),
			flake: toon('#B5562A'),
			wet: new THREE.MeshBasicMaterial({color: '#3E2C20', transparent: true, depthWrite: false}),
			drop: new THREE.MeshBasicMaterial({color: '#7FB6CF', transparent: true, depthWrite: false}),
			ghost: new THREE.MeshBasicMaterial({color: '#BDBAB3', transparent: true, depthWrite: false}),
			ghostRed: new THREE.MeshBasicMaterial({color: '#E5383B', transparent: true, opacity: 0.4, depthWrite: false}),
			tape: new THREE.MeshBasicMaterial({map: tapeTexture()}),
			bob: toon('#C9A227'),
			string: '#F2B84B',
		}),
		[],
	);

	// ---- SOLUSI #2: excavation ----
	const pitBottom = digBottom(t);
	const digK = pitBottom / bottom;
	const tapeK = ramp(t, EV.tape[0], EV.tape[1], Easing.out(Easing.cubic)) * (t < 25.5 ? 1 : 0);

	// ---- MASALAH #3 ----
	const m3 = t >= 25.6 && t < 30.4;
	const matInK = pop(t, EV.matIn[0], 0.4);
	const wetK = m3 ? ramp(t, EV.wet[0], EV.wet[1]) : 0;
	const rustK = m3 ? ramp(t, EV.rust[0], EV.rust[1], (x) => x) : 0;
	const swellK = m3 ? ramp(t, EV.swell[0], EV.swell[1]) : 0;
	const crackK = m3 ? ramp(t, EV.crack[0], EV.crack[1], (x) => x) : 0;
	mats.rebar.color.set('#5E5F61').lerp(new THREE.Color('#9C4A22'), rustK);

	// ---- SOLUSI #3 ----
	const s3 = t >= 30.4;
	const sandK = s3 ? ramp(t, EV.sand[0], EV.sand[1]) : 0;
	const lkK = s3 ? ramp(t, EV.lk[0], EV.lk[1]) : 0;
	const deckK = s3 ? pop(t, EV.decking[0], 0.4) : 0;
	const dropK = s3 ? ramp(t, EV.matDrop[0], EV.matDrop[1], Easing.in(Easing.quad)) : 0;
	const gapK = s3 && t < 36.3 ? ramp(t, EV.gap[0], EV.gap[0] + 0.3) : 0;
	const plateK = s3 ? ramp(t, EV.plate[0], EV.plate[1], Easing.inOut(Easing.quad)) : 0;
	const outK = t >= 30.4 && t < 31.2 ? ramp(t, EV.matOut[0], EV.matOut[1], Easing.in(Easing.quad)) : 0;

	// mat position
	let matY: number | null = null;
	if (t >= 25.6 && t < 30.4) matY = bottom + R + 0.6 * (1 - matInK);
	else if (t >= 30.4 && t < 31.0) matY = bottom + R + outK * 2.2;
	else if (t >= EV.matDrop[0]) matY = lkTop + 0.05 + R + (1 - dropK) * 1.6;
	const swell = 1 + 0.5 * swellK;

	// ---- MASALAH #4 / SOLUSI #4: stek ----
	const stekOn = t >= 36.4; // from MASALAH #4 the stek moves on its own (tilts / snaps); before that it rides with the cage
	const snapK = t >= EV.snap[0] ? interpolate(t, [EV.snap[0], EV.snap[1]], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.8))}) : 0;
	const tiltK = ramp(t, EV.tilt[0], EV.tilt[1], Easing.inOut(Easing.back(1.4)));
	const ang = (9 * Math.PI) / 180 * tiltK * (1 - snapK);
	const shift = 0.07 * tiltK * (1 - snapK);
	const ghostK = ramp(t, EV.ghost[0], EV.ghost[1]);
	const boardK = pop(t, EV.board[0], 0.5);
	const strK = ramp(t, EV.strings[0], EV.strings[1]);
	const plumbK = ramp(t, EV.plumb[0], EV.plumb[1], Easing.out(Easing.cubic));
	const hoopK = pop(t, EV.hoops[0], 0.4);
	const pedK = ramp(t, EV.ped[0], EV.ped[1], Easing.inOut(Easing.quad));
	const skurK = ramp(t, EV.skur[0], EV.skur[1], Easing.out(Easing.cubic));
	const postK = pop(t, EV.plumb[0] - 0.5, 0.4);
	const strHi = t >= EV.stringsHi[0] && t < EV.stringsHi[1] ? Math.sin(((t - EV.stringsHi[0]) / (EV.stringsHi[1] - EV.stringsHi[0])) * Math.PI) : 0;
	// "kalau langsung dicor": ghost pour while the stek is still crooked (MASALAH #4 only)
	const ghostPourK = t >= SEC_M4[0] && t < SEC_M4[1] ? ghostK * (1 - ramp(t, SEC_M4[1] - 0.3, SEC_M4[1])) : 0;
	mats.ghostRed.opacity = 0.42 * ghostPourK;

	const pivot: V3 = [cx, lkTop + 0.1, cz]; // stek pivots where it is tied to the mat (nothing is poured yet)
	const rot = (p: [number, number]): V3 => {
		const dx = p[0] - pivot[0];
		const dy = p[1] - pivot[1];
		return [pivot[0] + dx * Math.cos(-ang) - dy * Math.sin(-ang) + shift, pivot[1] + dx * Math.sin(-ang) + dy * Math.cos(-ang), cz + 0.11];
	};
	const ghostPts = (w: number, h: number): V3[] => [rot([cx - w, 0]), rot([cx + w, 0]), rot([cx + w, h]), rot([cx - w, h]), rot([cx - w, 0])];
	const ghostColor = snapK > 0.5 ? '#2BB673' : '#E5383B';

	// bouwplank geometry
	const bx0 = cx - 1.2;
	const bx1 = cx + 1.2;
	const bz = pitBack - 0.3;
	const by = 0.5;
	const strY = by + 0.015;
	const battenY = 1.45;
	const bobTop: V3 = [cx + 0.115, battenY - 0.02, cz + 0.01];
	const bobY = battenY - 0.02 - (battenY - 0.02 - (plateTop + 0.12)) * plumbK;

	return (
		<group>
			{/* spoil heap grows as we dig */}
			{digK > 0.03 ? (
				<mesh geometry={geo.heap} material={m.clay} position={[cx - 1.85, 0, pitBack - 0.45]} scale={[0.4 + 0.6 * digK, 0.25 + 0.75 * digK, 0.4 + 0.6 * digK]} castShadow receiveShadow>
					<Outlines thickness={0.012} color={INK} />
				</mesh>
			) : null}
			{/* meteran along the back wall of the pit */}
			{tapeK > 0 ? (
				<mesh position={[cx - 0.48, 0.05 - (TAPE_LEN * tapeK) / 2, pitBack + 0.004]} scale={[1, tapeK, 1]} material={mats.tape}>
					<planeGeometry args={[0.055, TAPE_LEN]} />
					<Edges threshold={15} color={INK} lineWidth={1.2} />
				</mesh>
			) : null}
			{tapeK > 0 ? <Block min={[cx - 0.53, 0.0, pitBack + 0.002]} max={[cx - 0.43, 0.09, pitBack + 0.08]} mat={m.black} /> : null}

			{/* wet soil + moisture (time-lapse) */}
			{wetK > 0 ? (
				<group>
					{[
						[cx - 0.2, -0.3, 0.42, 0.25],
						[cx + 0.3, -0.55, 0.3, 0.2],
						[cx - 0.4, -0.65, 0.22, 0.14],
						[cx + 0.1, -0.15, 0.25, 0.12],
					].map(([x, z, sx, sz], i) => {
						mats.wet.opacity = 0.42 * wetK;
						return (
							<mesh key={i} position={[x, bottom + 0.002, z]} rotation={[-Math.PI / 2, 0, i]} scale={[sx, sz, 1]} material={mats.wet}>
								<circleGeometry args={[1, 24]} />
							</mesh>
						);
					})}
					{geo.drops.map((d, i) => {
						const ph = ((t * 0.9 + d.d) % 1 + 1) % 1;
						mats.drop.opacity = 0.8 * wetK * (1 - crackK);
						return (
							<mesh key={i} position={[d.x, bottom + 0.01 + ph * 0.12, d.z]} material={mats.drop} scale={1 - ph * 0.6}>
								<sphereGeometry args={[0.012, 8, 6]} />
							</mesh>
						);
					})}
				</group>
			) : null}

			{/* SOLUSI #3: pasir urug, lantai kerja, decking */}
			{sandK > 0 ? (
				<Block min={[cx - pitHalf, bottom, pitBack]} max={[cx + pitHalf, bottom + (sandTop - bottom) * sandK, ZF]} mat={m.sand} sectionMat={m.sand} />
			) : null}
			{lkK > 0 ? <Block min={[cx - pitHalf, sandTop, pitBack]} max={[cx + pitHalf, sandTop + (lkTop - sandTop) * lkK, ZF]} mat={m.concrete} sectionMat={m.section} /> : null}
			{deckK > 0
				? [
						[-0.27, -0.3],
						[0.27, -0.3],
						[-0.27, 0.0],
						[0.27, 0.0],
						[0, -0.15],
					].map(([dx, dz], i) => (
						<group key={i} position={[cx + dx, lkTop + 0.025, cz + dz]} scale={deckK}>
							<mesh material={m.concrete} castShadow>
								<boxGeometry args={[0.05, 0.05, 0.05]} />
								<Edges threshold={15} color={INK} lineWidth={1.4} />
							</mesh>
						</group>
					))
				: null}

			{/* anyaman besi */}
			{matY !== null && t < EV.plate[1] + 0.05 ? (
				<group position={[0, matY, 0]}>
					<mesh geometry={geo.mat} material={mats.rebar} scale={[1, swell, 1]} castShadow>
						<Outlines thickness={0.003} color={INK} />
					</mesh>
					{rustK > 0
						? geo.flakes.map((f, i) => {
								const k = Math.min(1, Math.max(0, (rustK - f.d * 0.7) * 3));
								return k > 0 ? (
									<mesh key={i} position={f.p} material={mats.flake} scale={f.s * k * swell}>
										<icosahedronGeometry args={[1, 0]} />
									</mesh>
								) : null;
							})
						: null}
				</group>
			) : null}
			{/* stek kolom on the mat = one cage (shows the column bars before the pour) */}
			{matY !== null && !stekOn ? (
				<group position={[0, matY - (lkTop + 0.05 + R), 0]}>
					<mesh geometry={geo.stek} material={mats.rebar} castShadow>
						<Outlines thickness={0.003} color={INK} />
					</mesh>
					<mesh geometry={geo.hoops3} material={mats.rebar} castShadow>
						<Outlines thickness={0.002} color={INK} />
					</mesh>
				</group>
			) : null}
			{/* beton di atas besi karatan: ghost + retak */}
			{crackK > 0 ? (
				<group>
					<mesh position={[cx, bottom + 0.125, cz]} material={mats.ghost} renderOrder={3}>
						<boxGeometry args={[0.9, 0.25, 0.9]} />
						<Edges threshold={15} color={INK} lineWidth={1.6} />
					</mesh>
					{((): React.ReactNode => {
						mats.ghost.opacity = 0.55 * Math.min(1, crackK * 3);
						const rnd = mulberry32(77);
						const cracks: V3[][] = [0, 1, 2, 3, 4].map((i) => {
							const x0 = cx - 0.36 + i * 0.18;
							const pts: V3[] = [[x0, bottom + 0.03, front + 0.006]];
							for (let s = 1; s <= 5; s++) pts.push([x0 + (rnd() - 0.5) * 0.08, bottom + 0.03 + s * 0.045, front + 0.006]);
							return pts;
						});
						return cracks.map((p, i) => {
							const k = Math.min(1, Math.max(0, crackK * 1.6 - i * 0.12));
							const n = Math.max(2, Math.ceil(k * p.length));
							return k > 0 ? <Line key={i} points={p.slice(0, n)} color="#C81E25" lineWidth={3} depthTest={false} renderOrder={11} /> : null;
						});
					})()}
				</group>
			) : null}
			{/* 5 cm gap marker */}
			{gapK > 0 ? (
				<group>
					<Line points={[[cx - 0.47, lkTop, front + 0.01], [cx - 0.47, lkTop + 0.05, front + 0.01]]} color="#2BB673" lineWidth={5} depthTest={false} renderOrder={11} transparent opacity={gapK} />
					{[lkTop, lkTop + 0.05].map((y) => (
						<Line key={y} points={[[cx - 0.5, y, front + 0.01], [cx - 0.38, y, front + 0.01]]} color="#2BB673" lineWidth={4} depthTest={false} renderOrder={11} transparent opacity={gapK} />
					))}
				</group>
			) : null}
			{/* telapak cor */}
			{plateK > 0 ? (
				<>
					<Block min={[cx - half, lkTop, cz - half]} max={[cx + half, lkTop + (plateTop - lkTop) * plateK, front]} mat={m.concrete} />
				</>
			) : null}

			{/* stek kolom (tilts in MASALAH #4, snaps straight in SOLUSI #4) */}
			{stekOn ? (
				<group position={[shift, 0, 0]}>
					<group position={pivot} rotation={[0, 0, -ang]}>
						<group position={[-pivot[0], -pivot[1], -pivot[2]]}>
							<mesh geometry={geo.stek} material={mats.rebar} castShadow>
								<Outlines thickness={0.003} color={INK} />
							</mesh>
							<mesh geometry={geo.hoops3} material={mats.rebar} castShadow>
								<Outlines thickness={0.002} color={INK} />
							</mesh>
							{hoopK > 0 ? (
								<group position={[cx, 0, cz]} scale={[hoopK, 1, hoopK]}>
									<mesh geometry={geo.hoopsAll} material={mats.rebar} position={[-cx, 0, -cz]}>
										<Outlines thickness={0.002} color={INK} />
									</mesh>
								</group>
							) : null}
						</group>
					</group>
				</group>
			) : null}
			{stekOn && ghostK > 0 && t < 47.0 ? (
				<Line points={ghostPts(0.075, 3.0)} color={ghostColor} lineWidth={3.2} dashed dashSize={0.1} gapSize={0.07} transparent opacity={ghostK} depthTest={false} renderOrder={9} />
			) : null}
			{stekOn && t >= EV.tilt[0] && t < EV.snap[1] ? (
				<Line points={[[cx, plateTop, cz + 0.12], [cx, 3.0, cz + 0.12]]} color="#1E1E1E" lineWidth={1.6} dashed dashSize={0.06} gapSize={0.06} transparent opacity={0.6 * tiltK} depthTest={false} renderOrder={9} />
			) : null}
			{/* "kalau langsung dicor": ghost telapak + leaning ghost pedestal while the stek is crooked */}
			{ghostPourK > 0 ? (
				<group>
					<mesh position={[cx, (lkTop + plateTop) / 2, cz]} material={mats.ghostRed} renderOrder={3}>
						<boxGeometry args={[2 * half, (plateTop - lkTop) * ghostPourK, 2 * half]} />
						<Edges threshold={15} color="#B0262B" lineWidth={1.6} />
					</mesh>
					<group position={[pivot[0] + shift, pivot[1], cz]} rotation={[0, 0, -ang]}>
						<mesh position={[0, plateTop - pivot[1] + ((pedTop - plateTop) * ghostPourK) / 2, 0]} material={mats.ghostRed} renderOrder={3}>
							<boxGeometry args={[2 * ped, (pedTop - plateTop) * ghostPourK, 2 * ped]} />
							<Edges threshold={15} color="#B0262B" lineWidth={1.6} />
						</mesh>
					</group>
				</group>
			) : null}
			{/* pedestal cor */}
			{pedK > 0 ? <Block min={[cx - ped, plateTop, cz - ped]} max={[cx + ped, plateTop + (pedTop - plateTop) * pedK, cz + ped]} mat={m.concrete} /> : null}

			{/* bouwplank + benang as + unting-unting */}
			{boardK > 0 ? (
				<group position={[cx, 0, 0]} scale={[1, boardK, 1]}>
					<group position={[-cx, 0, 0]}>
						<Block min={[bx0, by - 0.18, bz - 0.025]} max={[bx1, by, bz]} mat={m.timber} uvScale={2} />
						<Block min={[bx0 - 0.025, by - 0.18, bz]} max={[bx0, by, -0.002]} mat={m.timber} uvScale={2} />
						<Block min={[bx1, by - 0.18, bz]} max={[bx1 + 0.025, by, -0.002]} mat={m.timber} uvScale={2} />
						{[
							[bx0 - 0.08, bz - 0.06],
							[bx1 + 0.03, bz - 0.06],
							[bx0 - 0.08, -0.15],
							[bx1 + 0.03, -0.15],
						].map(([x, z], i) => (
							<Block key={i} min={[x, -0.25, z]} max={[x + 0.05, by + 0.08, z + 0.05]} mat={m.timberDark} />
						))}
					</group>
				</group>
			) : null}
			{/* tall posts + batten for the plumb line (brought in for the check in SOLUSI #4) */}
			{postK > 0 ? (
				<group position={[0, -1.6 * (1 - postK), 0]}>
					{[bx0 - 0.08, bx1 + 0.03].map((x) => (
						<Block key={x} min={[x, -0.25, cz - 0.03]} max={[x + 0.05, battenY + 0.05, cz + 0.02]} mat={m.timberDark} />
					))}
					<Block min={[bx0 - 0.08, battenY, cz - 0.03]} max={[bx1 + 0.08, battenY + 0.05, cz + 0.02]} mat={m.timber} />
				</group>
			) : null}
			{/* kayu penyangga (skur): three braces from the ground lock the straightened stek */}
			{skurK > 0 ? (
				<group>
					{([
						[[cx - 0.95, 0.0, cz], [cx - 0.085, 0.6, cz]],
						[[cx + 0.95, 0.0, cz], [cx + 0.085, 0.6, cz]],
						[[cx, 0.0, pitBack - 0.2], [cx, 0.6, cz - 0.085]],
					] as [V3, V3][]).map(([a, b], i) => (
						<Brace key={i} a={a} b={b} k={skurK} mat={m.timber} />
					))}
					<mesh position={[cx, 0.6, cz]} material={m.timberDark} scale={[skurK, 1, skurK]}>
						<boxGeometry args={[0.17, 0.05, 0.17]} />
						<Edges threshold={15} color={INK} lineWidth={1.2} />
					</mesh>
				</group>
			) : null}
			{strK > 0 ? (
				<>
					<Line points={[[bx0, strY, cz], [bx0 + (bx1 - bx0) * strK, strY, cz]]} color={strHi > 0.05 ? '#FFD23F' : mats.string} lineWidth={4 + 5 * strHi} />
					<Line points={[[cx, strY, bz], [cx, strY, bz + (-0.001 - bz) * strK]]} color={strHi > 0.05 ? '#FFD23F' : mats.string} lineWidth={4 + 5 * strHi} />
					{strK >= 1 ? (
						<mesh position={[cx, strY, cz]} material={m.danger}>
							<sphereGeometry args={[0.016, 12, 8]} />
						</mesh>
					) : null}
				</>
			) : null}
			{plumbK > 0 ? (
				<>
					<Line points={[bobTop, [bobTop[0], bobY + 0.06, bobTop[2]]]} color={mats.string} lineWidth={2.2} />
					<mesh position={[bobTop[0], bobY + 0.03, bobTop[2]]} rotation={[Math.PI, 0, 0]} material={mats.bob} castShadow>
						<coneGeometry args={[0.022, 0.07, 14]} />
						<Outlines thickness={0.003} color={INK} />
					</mesh>
				</>
			) : null}
		</group>
	);
};

/** Shallow footing for MASALAH #2: sits in soft soil and settles. */
export const ShallowFooting: React.FC<{m: WM; t: number}> = ({m, t}) => {
	const {cx} = FOOT;
	const k = ramp(t, EV.shallowSink[0], EV.shallowSink[1], Easing.inOut(Easing.sin));
	const dy = -0.2 * k;
	const bulb = useMemo(() => new THREE.MeshBasicMaterial({map: pressureTexture('#E5383B'), transparent: true, depthWrite: false}), []);
	bulb.opacity = 0.35 + 0.3 * k + 0.1 * Math.sin(t * 8);
	return (
		<group>
			<FootingSolid m={m} cx={cx} bottom={FOOT.shallow} pedTop={-0.05} stub={0.75} dy={dy} />
			<mesh position={[cx, FOOT.shallow - 0.35 + dy, 0.008]} scale={[1.8, 1.0, 1]} material={bulb} renderOrder={2}>
				<planeGeometry args={[1, 1]} />
			</mesh>
			<PressFrames t={t} k={1} t0={15.7} x={[cx - 0.2, cx + 0.2]} z={[FOOT.cz - 0.2, FOOT.cz + 0.2]} yTop={1.5 + dy} yBot={0.2 + dy} period={0.8} />
			<Line points={[[cx - 0.75, FOOT.shallow, 0.02], [cx + 0.75, FOOT.shallow, 0.02]]} color="#1E1E1E" lineWidth={2.2} dashed dashSize={0.06} gapSize={0.05} depthTest={false} renderOrder={9} transparent opacity={k > 0.05 ? 0.8 : 0} />
			<SoilRipples t={t} k={1} t0={15.9} cx={cx} y={FOOT.shallow - 0.02 + dy} width={0.9} period={0.8} />
		</group>
	);
};

export const greenMat = () => paint('#2BB673');
