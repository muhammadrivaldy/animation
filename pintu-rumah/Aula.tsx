/**
 * The aula set: gedung-aula at AULA with its exit-door state per story time (aulaAt), the paved yard outside the
 * exit, and the fire + smoke that start at the pelaminan decoration in M3.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {GedungAula, type GedungAulaProps, PLAFON_Y} from './kit/bank/gedung-aula';
import {Block} from './kit/lib/primitives';
import {type WM} from './kit/mats';
import {mulberry32} from './kit/lib/textures';
import {AULA, AULA_FL, FIRE, HALL, YARD} from './spots';
import {EV, SEC, clamp01, pulse, ramp} from './story';

const RED = '#FF3B30';
const GREEN = '#2BB673';
const YELLOW = '#FFD23F';

/** gedung-aula props at story time t. */
export const aulaAt = (t: number): GedungAulaProps => {
	const p: GedungAulaProps = {arah: 'dalam', buka: 0, palangTekan: 0, sorot: 'none', sorotK: 0, busur: 0};
	if (t < SEC.s3[0]) {
		// the first guest pulls the leaves in, then the crush slams them shut
		const open = ramp(t, EV.pull3[0], EV.pull3[1]) * 0.42;
		p.buka = open * (1 - ramp(t, EV.crush[0], EV.shut3, (x) => x * x));
		p.busur = ramp(t, EV.arc3[0], EV.arc3[1]) * (1 - ramp(t, EV.shut3 + 0.3, SEC.m3[1]));
		p.busurWarna = RED;
		if (t >= EV.crush[0]) {
			p.sorot = 'pintu';
			p.sorotWarna = RED;
			p.sorotK = pulse(t, EV.crush[0], SEC.m3[1] + 1, 0.6);
		}
		return p;
	}
	p.arah = t >= (EV.rewind3[0] + EV.rewind3[1]) / 2 ? 'luar' : 'dalam';
	p.busur = ramp(t, EV.arc3s[0], EV.arc3s[1]) * (1 - ramp(t, EV.bar3[0], EV.bar3[0] + 0.4));
	p.busurWarna = GREEN;
	p.palangTekan = ramp(t, EV.push3 - 0.05, EV.push3 + 0.12, (x) => x);
	p.buka = ramp(t, EV.push3 + 0.05, EV.push3 + 0.55);
	if (t >= EV.bar3[0] && t < EV.push3 + 0.3) {
		p.sorot = 'palang';
		p.sorotWarna = YELLOW;
		p.sorotK = ramp(t, EV.bar3[0], EV.bar3[0] + 0.3);
	} else if (t >= EV.push3 + 0.3) {
		p.sorot = 'pintu';
		p.sorotWarna = GREEN;
		p.sorotK = ramp(t, EV.push3 + 0.3, EV.push3 + 0.6) * (1 - ramp(t, SEC.s3[1] - 1.2, SEC.s3[1]));
	}
	return p;
};

/** How far the fire has grown (0..1): M3 from "kebakaran", the same fire through S3. */
export const fireAt = (t: number) => (t >= SEC.m3[0] && t < SEC.s3[1] ? (t < SEC.s3[0] ? ramp(t, EV.fire - 0.2, EV.fire + 2.5, (x) => x) : 1) : 0);

/** Red alarm wash 0..1 (flashing) while the hall is on fire and the exit is still shut. */
export const alarmAt = (t: number) => {
	if (t < EV.fire || t >= SEC.s3[1]) return 0;
	const fade = t < SEC.s3[0] ? 1 : 1 - ramp(t, EV.push3 + 0.5, EV.push3 + 1.5);
	return fade * (0.5 + 0.5 * Math.sin((t - EV.fire) * Math.PI * 2 * 1.6)) * ramp(t, EV.fire, EV.fire + 0.4);
};

// ---------------------------------------------------------------------------
// Fire + smoke
// ---------------------------------------------------------------------------

const Fire: React.FC<{t: number; k: number}> = ({t, k}) => {
	const mats = useMemo(
		() => ({
			outer: new THREE.MeshBasicMaterial({color: '#FF6A1A', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending}),
			inner: new THREE.MeshBasicMaterial({color: '#FFD45A', transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending}),
		}),
		[],
	);
	const tongues = useMemo(() => {
		const r = mulberry32(11);
		return Array.from({length: 9}, (_, i) => ({dx: (r() - 0.5) * 0.9, dz: (r() - 0.5) * 0.35, h: 0.6 + r() * 0.7, ph: r() * 10, i}));
	}, []);
	if (k <= 0.001) return null;
	return (
		<group position={FIRE}>
			{tongues.map((tg) => {
				const fl = 0.75 + 0.25 * Math.sin(t * 13 + tg.ph) + 0.12 * Math.sin(t * 29 + tg.ph * 2);
				const h = tg.h * fl * k * (1 + 0.6 * k);
				return (
					<group key={tg.i} position={[tg.dx * (0.5 + k), 0, tg.dz]}>
						<mesh position={[0, h / 2, 0]} material={mats.outer}>
							<coneGeometry args={[0.16 * (0.6 + k), h, 10, 1, true]} />
						</mesh>
						<mesh position={[0, h * 0.35, 0]} material={mats.inner}>
							<coneGeometry args={[0.08 * (0.6 + k), h * 0.6, 8, 1, true]} />
						</mesh>
					</group>
				);
			})}
			<pointLight position={[0, 0.8, 0.6]} intensity={(9 + 3 * Math.sin(t * 17)) * k} distance={9} decay={1.6} color="#FF8A3A" />
		</group>
	);
};

const SMOKE_N = 46;
const Smoke: React.FC<{t: number; k: number; age: number}> = ({t, k, age}) => {
	const mat = useMemo(() => new THREE.MeshStandardMaterial({color: '#4A4846', roughness: 1, transparent: true, opacity: 0.55, depthWrite: false}), []);
	const puffs = useMemo(() => {
		const r = mulberry32(21);
		return Array.from({length: SMOKE_N}, (_, i) => ({tx: HALL.x0 + 0.6 + r() * (HALL.x1 - HALL.x0 - 1.2), tz: HALL.z0 + 0.4 + r() * (-HALL.z0 - 1.2), s: 0.7 + r() * 0.8, at: (i / SMOKE_N) * 0.9, ph: r() * 6}));
	}, []);
	if (k <= 0.001) return null;
	return (
		<group>
			{puffs.map((p, i) => {
				// each puff rises from the fire to the plafon, then spreads along it
				const q = clamp01((age - p.at * 6) / 3.2);
				if (q <= 0) return null;
				const rise = clamp01(q / 0.35);
				const spread = clamp01((q - 0.3) / 0.7);
				const x = FIRE[0] + (p.tx - FIRE[0]) * spread;
				const z = FIRE[2] + (p.tz - FIRE[2]) * spread;
				const y = FIRE[1] + 0.8 + (PLAFON_Y - 0.55 - FIRE[1] - 0.8) * rise - spread * 0.25 * Math.sin(p.ph);
				const s = p.s * (0.35 + 0.65 * q) * (1 + 0.05 * Math.sin(t * 2 + p.ph));
				return (
					<mesh key={i} position={[x, y, z]} scale={[s * 1.3, s * 0.7, s]} material={mat}>
						<sphereGeometry args={[0.5, 12, 8]} />
					</mesh>
				);
			})}
		</group>
	);
};

export const AulaSet: React.FC<{t: number; m: WM}> = ({t, m}) => {
	const fire = fireAt(t);
	// smoke keeps its age through S3 (same fire after the rewind)
	const age = t < SEC.s3[0] ? Math.max(0, t - EV.fire) : SEC.m3[1] - EV.fire + Math.max(0, t - EV.rewind3[1]) * 0.5;
	return (
		<>
			<group position={AULA}>
				<GedungAula {...aulaAt(t)} lampu janur />
			</group>
			{/* paved yard outside the exit + a kerb */}
			<Block min={[YARD.x0, 0, YARD.z0]} max={[YARD.x1, 0.03, YARD.z1]} mat={m.paving} edges={false} />
			<Block min={[YARD.x0, 0, YARD.z1 - 0.02]} max={[YARD.x1, 0.12, YARD.z1 + 0.12]} mat={m.curbWhite} edges={false} />
			<Fire t={t} k={fire} />
			<Smoke t={t} k={fire} age={age} />
			{/* the floor under the fire glows */}
			{fire > 0 ? <pointLight position={[FIRE[0] + 1.5, AULA_FL + 2.4, FIRE[2] + 2]} intensity={3 * fire} distance={10} decay={1.8} color="#FF7A30" /> : null}
		</>
	);
};
