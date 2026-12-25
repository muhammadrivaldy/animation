/**
 * Mas Bima's house set: main-house v4 with its own door clipped away, pintu-rumah in the doorway, the kardus
 * pindahan and the TV that gets stolen. The door state per story time lives in doorAt().
 */
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {MainHouse} from './kit/bank/main-house';
import {PintuRumah, type PintuRumahProps} from './kit/bank/pintu-rumah';
import {houseMatrix} from './kit/layout';
import {type WM} from './kit/mats';
import {BOXES, DOOR_C, DOOR_CLIP, DOOR_ROT, TV_TABLE, FL} from './spots';
import {EV, SEC, clamp01, pulse, ramp, win} from './story';

const RED = '#FF3B30';
const GREEN = '#2BB673';
const YELLOW = '#FFD23F';

/** Robbed state of the hook (door hanging off on its lock edge, pins on the floor, no TV). */
export const robbedAt = (t: number) => t >= EV.robbed && t < SEC.m1[0];

/** pintu-rumah props at story time t. */
export const doorAt = (t: number): PintuRumahProps => {
	const p: PintuRumahProps = {arah: 'luar', buka: 0, kunci: 1, pen: 0, angkat: 0, engsel: 'biasa', xray: 0, sorot: 'none', sorotK: 0, busur: 0, dinding: false};
	if (t < SEC.m1[0]) {
		p.kunci = ramp(t, EV.lock0[0], EV.lock0[1]);
		if (robbedAt(t)) {
			p.pen = 1;
			p.angkat = 1;
		}
		return p;
	}
	if (t < SEC.s1[0]) {
		// night replay
		p.busur = ramp(t, EV.arc1[0], EV.arc1[1]) * (1 - ramp(t, EV.hinge1[0] + 1.2, EV.hinge1[0] + 1.6));
		p.busurWarna = RED;
		p.pen = ramp(t, EV.pins1[0], EV.pins1[1], (x) => x);
		p.angkat = ramp(t, EV.lift1[0], EV.lift1[1]);
		if (t >= EV.hinge1[0] && t < EV.pins1[1]) {
			p.sorot = 'engsel';
			p.sorotWarna = RED;
			p.sorotK = pulse(t, EV.hinge1[0], EV.pins1[1]);
		} else if (t >= EV.bolt1[0]) {
			p.xray = ramp(t, EV.bolt1[0], EV.bolt1[0] + 0.5) * 0.6;
			p.sorot = 'kunci';
			p.sorotWarna = RED;
			p.sorotK = pulse(t, EV.bolt1[0], SEC.m1[1] + 1);
		}
		return p;
	}
	if (t < SEC.m2[0]) {
		// rewind (the lift and the pins run backwards), then the door becomes an inward one
		const back = 1 - ramp(t, EV.rewind1[0], EV.rewind1[1], (x) => x);
		p.pen = back;
		p.angkat = back;
		if (t >= EV.swap1) {
			p.arah = 'dalam';
			p.buka = win(t, EV.swing1[0], EV.swing1[0] + 0.8, EV.swing1[1], EV.swing1[1] + 0.6) * 0.8;
			p.busur = ramp(t, EV.arc1s[0], EV.arc1s[1]) * (1 - ramp(t, EV.nope1, EV.nope1 + 0.4));
			p.busurWarna = GREEN;
			if (t >= EV.hingeIn[0]) {
				p.sorot = 'engsel';
				p.sorotWarna = GREEN;
				p.sorotK = ramp(t, EV.hingeIn[0], EV.hingeIn[0] + 0.4) * (1 - ramp(t, EV.nope1 + 0.2, EV.nope1 + 0.6));
			}
		}
		return p;
	}
	if (t < SEC.s2[0]) {
		// macro on the top hinge: its pin is driven out
		p.pen = ramp(t, EV.pin2[0], EV.pin2[1], (x) => x) * 0.34;
		p.sorot = 'engsel';
		p.sorotWarna = RED;
		p.sorotK = pulse(t, EV.pin2[0] - 0.8, SEC.m2[1]);
		return p;
	}
	if (t < SEC.m3[0]) {
		p.engsel = t >= EV.swap2 ? 'anti-maling' : 'biasa';
		// x-ray through the leaf + jamb: the hinge bolts sit in their strike holes
		p.xray = win(t, EV.open2[0], EV.open2[0] + 0.5, EV.try2[0] + 0.4, EV.try2[0] + 0.9) * 0.75;
		p.pen = ramp(t, EV.pins2[0], EV.pins2[1], (x) => x);
		// a lift attempt: the leaf only rattles against the hinge bolts
		const tr = t >= EV.try2[0] && t < EV.try2[1] ? Math.abs(Math.sin((t - EV.try2[0]) * 18)) * 0.05 : 0;
		p.angkat = tr;
		if (t >= EV.bolts2 && t < EV.ok2) {
			p.sorot = 'pasak';
			p.sorotWarna = YELLOW;
			p.sorotK = ramp(t, EV.bolts2, EV.bolts2 + 0.3);
		} else if (t >= EV.ok2) {
			p.sorot = 'pasak';
			p.sorotWarna = GREEN;
			p.sorotK = 1 - ramp(t, EV.ok2 + 0.8, SEC.s2[1]);
		}
		return p;
	}
	// recap / CTA: the inward door; it turns back into the night door of shot 0 during the loop
	if (t >= SEC.recap[0] && t < SEC.back[0] + 1.0) p.arah = 'dalam';
	return p;
};

// ---------------------------------------------------------------------------
// Door clip: removes main-house's own door + kusen inside DOOR_CLIP (materials cloned, shaders kept)
// ---------------------------------------------------------------------------

const CLIP = [
	// a fragment is removed only when it is inside all six (inside = negative side)
	new THREE.Plane(new THREE.Vector3(-1, 0, 0), DOOR_CLIP.x0),
	new THREE.Plane(new THREE.Vector3(1, 0, 0), -DOOR_CLIP.x1),
	new THREE.Plane(new THREE.Vector3(0, -1, 0), DOOR_CLIP.y0),
	new THREE.Plane(new THREE.Vector3(0, 1, 0), -DOOR_CLIP.y1),
	new THREE.Plane(new THREE.Vector3(0, 0, -1), DOOR_CLIP.z0),
	new THREE.Plane(new THREE.Vector3(0, 0, 1), -DOOR_CLIP.z1),
];
const CLIP_CACHE = new Map<string, THREE.Material>();
const ClipDoor: React.FC<{children: React.ReactNode}> = ({children}) => {
	const ref = useRef<THREE.Group>(null);
	useLayoutEffect(() => {
		const swap = (mt: THREE.Material) => {
			if (mt.userData.doorClip) return mt;
			let c = CLIP_CACHE.get(mt.uuid);
			if (!c) {
				c = mt.clone();
				c.onBeforeCompile = mt.onBeforeCompile;
				c.customProgramCacheKey = () => `${mt.customProgramCacheKey()}-clip`;
				c.clippingPlanes = CLIP;
				c.clipIntersection = true;
				c.userData.doorClip = true;
				CLIP_CACHE.set(mt.uuid, c);
			}
			return c;
		};
		ref.current?.traverse((o) => {
			const mesh = o as THREE.Mesh;
			if (!mesh.material) return;
			mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
		});
	});
	return <group ref={ref}>{children}</group>;
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

const useMats = () =>
	useMemo(
		() => ({
			card: new THREE.MeshStandardMaterial({color: '#B98A55', roughness: 0.92}),
			cardDark: new THREE.MeshStandardMaterial({color: '#8E6A40', roughness: 0.95}),
			tape: new THREE.MeshStandardMaterial({color: '#D9C9A6', roughness: 0.35, transparent: true, opacity: 0.85}),
			cabinet: new THREE.MeshStandardMaterial({color: '#5A3D28', roughness: 0.45, metalness: 0}),
			screen: new THREE.MeshStandardMaterial({color: '#0D0F12', roughness: 0.12, metalness: 0.2}),
			bezel: new THREE.MeshStandardMaterial({color: '#1A1B1E', roughness: 0.4}),
			mark: new THREE.MeshBasicMaterial({color: '#4A3A2C', transparent: true, opacity: 0.35, depthWrite: false}),
			cable: new THREE.MeshStandardMaterial({color: '#151515', roughness: 0.6}),
		}),
		[],
	);
type PM = ReturnType<typeof useMats>;

const Kardus: React.FC<{pm: PM; at: [number, number, number]; s: [number, number, number]; rot: number; open?: boolean}> = ({pm, at, s, rot, open}) => (
	<group position={at} rotation={[0, rot, 0]}>
		<mesh position={[0, s[1] / 2, 0]} material={pm.card} castShadow receiveShadow>
			<boxGeometry args={s} />
		</mesh>
		{/* tape along the top seam */}
		<mesh position={[0, s[1] + 0.001, 0]} material={pm.tape}>
			<boxGeometry args={[0.05, 0.002, s[2] + 0.004]} />
		</mesh>
		{open ? (
			<>
				<mesh position={[-s[0] / 2 - 0.08, s[1] + 0.02, 0]} rotation={[0, 0, 0.5]} material={pm.cardDark} castShadow>
					<boxGeometry args={[0.2, 0.006, s[2]]} />
				</mesh>
				<mesh position={[s[0] / 2 + 0.08, s[1] + 0.02, 0]} rotation={[0, 0, -0.5]} material={pm.cardDark} castShadow>
					<boxGeometry args={[0.2, 0.006, s[2]]} />
				</mesh>
			</>
		) : null}
	</group>
);

const TvCorner: React.FC<{pm: PM; tv: boolean}> = ({pm, tv}) => {
	const {x0, x1, z0, z1, h} = TV_TABLE;
	const cx = (x0 + x1) / 2;
	const cz = (z0 + z1) / 2;
	return (
		<group>
			<mesh position={[cx, FL + h / 2, cz]} material={pm.cabinet} castShadow receiveShadow>
				<boxGeometry args={[x1 - x0, h, z1 - z0]} />
			</mesh>
			{tv ? (
				<group position={[cx - 0.02, FL + h, cz]}>
					<mesh position={[0, 0.02, 0]} material={pm.bezel} castShadow>
						<boxGeometry args={[0.18, 0.04, 0.3]} />
					</mesh>
					<mesh position={[0, 0.13, 0]} material={pm.bezel}>
						<boxGeometry args={[0.04, 0.2, 0.06]} />
					</mesh>
					<mesh position={[0, 0.5, 0]} material={pm.bezel} castShadow>
						<boxGeometry args={[0.05, 0.58, 0.98]} />
					</mesh>
					<mesh position={[0.026, 0.5, 0]} material={pm.screen}>
						<boxGeometry args={[0.002, 0.54, 0.94]} />
					</mesh>
				</group>
			) : (
				<>
					{/* dust outline where the TV stood + the cables left behind */}
					<mesh position={[cx - 0.02, FL + h + 0.001, cz]} rotation={[-Math.PI / 2, 0, 0]} material={pm.mark}>
						<planeGeometry args={[0.2, 0.32]} />
					</mesh>
					<mesh position={[cx - 0.05, FL + h + 0.005, cz + 0.25]} rotation={[0, 0, Math.PI / 2]} material={pm.cable}>
						<torusGeometry args={[0.05, 0.004, 6, 16, Math.PI * 1.4]} />
					</mesh>
				</>
			)}
		</group>
	);
};

export const Rumah: React.FC<{t: number; m: WM; night: number}> = ({t, m, night}) => {
	const mat = useMemo(() => houseMatrix(0, 0), []);
	const pm = useMats();
	const door = doorAt(t);
	const robbed = robbedAt(t);
	return (
		<>
			<ClipDoor>
				<MainHouse m={m} matrix={mat} crack={0} lampu={night > 0.05 ? 'nyala' : 'mati'} />
			</ClipDoor>
			<group position={DOOR_C} rotation={[0, DOOR_ROT, 0]}>
				<PintuRumah {...door} />
			</group>
			{BOXES.map((b, i) => (
				<Kardus key={i} pm={pm} at={robbed && i === 2 ? [b.at[0] + 0.15, b.at[1], b.at[2] - 0.2] : b.at} s={b.s} rot={robbed && i === 2 ? b.rot + 0.9 : b.rot} open={b.open || (robbed && i === 1)} />
			))}
			<TvCorner pm={pm} tv={!robbed} />
			{/* warm lamp by the door at night (outside) + the room light */}
			<pointLight position={[2.85, 2.45, -1.9]} intensity={2.2 * night} distance={5} decay={1.6} color="#FFD9A0" />
			<pointLight position={[0.1, 2.6, -2.8]} intensity={3.2 * night} distance={7} decay={1.5} color="#FFE2B0" />
			<pointLight position={[0.8, 2.4, -1.0]} intensity={1.0 + 0.8 * clamp01(1 - night)} distance={4.5} decay={1.6} color="#FFF4E0" />
		</>
	);
};
