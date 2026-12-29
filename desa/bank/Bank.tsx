/** The whole desa as one scene: it brings its own sun, sky and haze, and keeps detail where the camera is. */
import React, {startTransition, useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {useFrame, useThree} from '@react-three/fiber';
import {ANGIN} from '../bahan';
import {Isi} from '../Isi';
import {Lahan} from '../Lahan';
import {Kabel} from '../Kabel';
import {HAZE, Langit} from '../Langit';
import {Pohon} from '../Pohon';
import {toWorld} from '../geometry';
import {PLACES} from '../layout';
import {kelilingAt, SHOTS} from '../keliling';
import {useSemua} from './model';
import {KopdesMerahPutih} from '@bank/assets/kopdes-merah-putih/v1/asset';
import {GedungAula} from '@bank/assets/gedung-aula/v2/asset';

type V3 = [number, number, number];
type Pandang = {p: V3; tg: V3};

/** Places to stand: `udara` over the whole desa, the others at eye height. */
export const TEMPAT = ['udara', 'gapura', 'sd', 'kelas', 'masjid', 'masjid-dalam', 'kampung-utara', 'pemancingan', 'jembatan', 'kambing', 'taman', 'balai-desa', 'gedung-serbaguna', 'kopdes', 'smp', 'kampung-selatan', 'sapi', 'ayam'] as const;
export type Tempat = (typeof TEMPAT)[number];
export const UDARA: Pandang = {p: [-24, 62, 158], tg: [2, 0, 14]};
const lot = (id: string, at: [number, number], y: number): V3 => {
	const [x, z] = toWorld(PLACES.find((q) => q.id === id)!, at);
	return [x, y, z];
};
const pandang = (tempat: Tempat): Pandang => {
	if (tempat === 'udara') return UDARA;
	if (tempat === 'gedung-serbaguna') return {p: lot('gedung-serbaguna', [6, 19], 2.4), tg: lot('gedung-serbaguna', [0, 0], 3)};
	let from = 0;
	for (const s of SHOTS) {
		if (s.id === tempat) {
			const {p, look} = kelilingAt(from + s.seconds * 0.42);
			// turn round something near, not round the horizon
			const d = new THREE.Vector3(look[0] - p[0], look[1] - p[1], look[2] - p[2]);
			const k = Math.min(1, 9 / d.length());
			return {p, tg: [p[0] + d.x * k, p[1] + d.y * k, p[2] + d.z * k]};
		}
		from += s.seconds;
	}
	return UDARA;
};

/** The videos' sun; its shadow box follows what the camera looks at. */
const REACH = [26, 48, 90, 160, 230];
const DIR: V3 = [11, 21, 15];
const Matahari: React.FC<Pandang & {hemat: boolean}> = ({p, tg, hemat}) => {
	const gl = useThree((s) => s.gl);
	const light = useRef<THREE.DirectionalLight>(null);
	const d = new THREE.Vector3(tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]).normalize();
	// how far away the ground is that the camera looks at; from eye height, a street's length
	const far = Math.min(260, Math.max(30, d.y < -0.05 ? p[1] / -d.y : 0));
	const r = REACH.find((x) => x >= Math.min(230, far * 0.85 + p[1] * 0.5)) ?? 230;
	const size = hemat ? 2048 : r > 90 ? 8192 : 4096;
	const step = (r * 2) / size;
	const k = Math.min(far, r * 0.75);
	const mid = [0, 2].map((a) => Math.round((p[a] + d.getComponent(a) * k) / step) * step);
	const m = (r * 2 + 30) / Math.hypot(...DIR);
	useLayoutEffect(() => {
		const l = light.current!;
		l.position.set(mid[0] + DIR[0] * m, DIR[1] * m, mid[1] + DIR[2] * m);
		l.target.position.set(mid[0], 0, mid[1]);
		l.updateMatrixWorld();
		l.target.updateMatrixWorld();
		l.shadow.normalBias = 0.02 + r * 0.0006;
		const c = l.shadow.camera;
		[c.left, c.right, c.top, c.bottom, c.near, c.far] = [-r, r, r, -r, 1, r * 4 + 90];
		c.updateProjectionMatrix();
		gl.shadowMap.needsUpdate = true;
	});
	return (
		<>
			<ambientLight intensity={1.15} />
			<hemisphereLight intensity={0.45} color="#E4EEF2" groundColor="#CDB894" />
			<directionalLight key={size} ref={light} intensity={1.75} castShadow shadow-mapSize={[size, size]} shadow-bias={-0.0004} />
		</>
	);
};

/** Takes over from the lights, haze and grid of the stage it is shown on, and gives them back when it goes. */
const usePanggung = (mine: React.RefObject<THREE.Group | null>, on: boolean, eye: V3) => {
	const {gl, scene, camera} = useThree();
	useLayoutEffect(() => {
		if (!on) return;
		const hidden: THREE.Object3D[] = [];
		const look = (o: THREE.Object3D) => {
			if (o === mine.current) return;
			if (((o as THREE.Light).isLight || o.type === 'GridHelper') && o.visible) (o.visible = false), hidden.push(o);
			o.children.forEach(look);
		};
		look(scene);
		const kept = {background: scene.background, fog: scene.fog, auto: gl.shadowMap.autoUpdate};
		scene.background = new THREE.Color(HAZE);
		scene.fog = new THREE.Fog(HAZE, 130, 700);
		// the shadows are drawn again only when the camera has moved on
		gl.shadowMap.autoUpdate = false;
		gl.shadowMap.needsUpdate = true;
		return () => {
			hidden.forEach((o) => (o.visible = true));
			scene.background = kept.background;
			scene.fog = kept.fog;
			gl.shadowMap.autoUpdate = kept.auto;
			gl.shadowMap.needsUpdate = true;
		};
	}, [gl, scene, on, mine]);
	useFrame(() => {
		if (!on) return;
		const f = scene.fog as THREE.Fog | null;
		if (f) (f.near = 130 + camera.position.y * 4), (f.far = 700 + camera.position.y * 9);
		const c = camera as THREE.PerspectiveCamera;
		if (c.far < 5200) (c.far = 5200), (c.near = 0.08), c.updateProjectionMatrix();
	});
	void eye;
};

const Di: React.FC<{id: string; at: [number, number]; children: React.ReactNode}> = ({id, at, children}) => {
	const q = PLACES.find((p) => p.id === id)!;
	const [x, z] = toWorld(q, at);
	return <group position={[x, 0.02, z]} rotation={[0, (q.rot * Math.PI) / 180, 0]}>{children}</group>;
};

/** Drawn by the processor instead of a graphics card, as in the bank's own checks: leave out what is slow. */
const lambat = (gl: THREE.WebGLRenderer) => {
	const c = gl.getContext();
	const x = c.getExtension('WEBGL_debug_renderer_info');
	return !!x && /swiftshader|llvmpipe|software/i.test(String(c.getParameter(x.UNMASKED_RENDERER_WEBGL)));
};

/**
 * For a still picture made by the processor (the bank's thumbnails): the whole scene is drawn once and stays on the canvas,
 * as one drawing takes it ten seconds.
 */
const SekaliGambar: React.FC<Pandang> = ({p, tg}) => {
	const drawn = useRef(false);
	useFrame(({gl, scene, camera}) => {
		if (drawn.current) return;
		drawn.current = true;
		camera.position.set(...p);
		camera.lookAt(...tg);
		camera.updateMatrixWorld();
		gl.render(scene, camera);
	}, 1);
	return null;
};

export type DesaSumberAsriProps = {
	t?: number;
	/** moves the camera there; after that it is free to walk on */
	tempat?: Tempat;
	/** false takes the roofs and ceilings off, to look into the rooms */
	atap?: boolean;
	tumbuhan?: boolean;
	angin?: number;
	/** its own sun, shadows, haze; false when the video has its own */
	cahaya?: boolean;
	/** where the camera is and looks, for a video: detail is ready for that very frame */
	mata?: V3;
	lihat?: V3;
};
export const DesaSumberAsri: React.FC<DesaSumberAsriProps> = ({t = 0, tempat = 'udara', atap = true, tumbuhan = true, angin = 0.6, cahaya = true, mata, lihat}) => {
	useSemua();
	const {camera, controls, gl} = useThree();
	const hemat = useMemo(() => lambat(gl), [gl]);
	const diam = hemat && !!gl.getContext().getContextAttributes()?.preserveDrawingBuffer;
	const [free, setFree] = useState<Pandang>(() => pandang(tempat));
	const at: Pandang = mata ? {p: mata, tg: lihat ?? [mata[0], mata[1], mata[2] - 10]} : free;
	const mine = useRef<THREE.Group>(null);
	usePanggung(mine, cahaya, at.p);
	ANGIN.uT.value = t;
	ANGIN.uAngin.value = angin;

	// the stage puts its own camera down in its first frames; a place chosen from the start comes after that
	const last = useRef<Tempat>('udara');
	const frames = useRef(0);
	useFrame(() => {
		if (frames.current++ < 8 || last.current === tempat || mata || diam) return;
		last.current = tempat;
		const v = pandang(tempat);
		camera.position.set(...v.p);
		const c = controls as unknown as {target: THREE.Vector3; update: () => void} | null;
		c?.target.set(...v.tg);
		camera.lookAt(...v.tg);
		c?.update();
	});

	const asked = useRef<{p: THREE.Vector3; d: THREE.Vector3} | null>(null);
	const d = useMemo(() => new THREE.Vector3(), []);
	useFrame(() => {
		if (mata || diam) return;
		camera.getWorldDirection(d);
		const was = asked.current;
		const p = camera.position;
		if (was && was.p.distanceTo(p) < 1.5 + p.y * 0.12 && was.d.dot(d) > 0.94) return;
		asked.current = {p: p.clone(), d: d.clone()};
		const next: Pandang = {p: [p.x, p.y, p.z], tg: [p.x + d.x, p.y + d.y, p.z + d.z]};
		startTransition(() => setFree(next));
	});

	// what is measured is the village, not the sky round it; and no counting of every leaf for that
	useLayoutEffect(() => {
		mine.current!.traverse((o) => {
			const m = o as THREE.InstancedMesh;
			if (m.isInstancedMesh && !m.boundingBox) m.boundingBox = new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 0.5, 0.5));
			else if (m.isMesh && !m.isInstancedMesh && !m.geometry.userData.kecil) {
				if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
				const b = m.geometry.boundingBox!;
				if (b.max.x - b.min.x > 300 || b.max.y - b.min.y > 300) m.geometry.boundingBox = new THREE.Box3(new THREE.Vector3(-110, 0, -80), new THREE.Vector3(110, 8, 80));
				m.geometry.userData.kecil = true;
			}
		});
	});

	const plants = tumbuhan && !hemat;
	return (
		<group ref={mine}>
			{diam ? <SekaliGambar {...at} /> : null}
			{cahaya ? <Matahari {...at} hemat={hemat} /> : null}
			{/* first what loads files of its own: React starts over at each, and the rest is heavy */}
			<Di id="kopdes" at={[0, -6]}><KopdesMerahPutih t={t} doors={4} gate={0} roof={atap ? 1 : 0} village="DESA SUMBER ASRI" yard={false} acSpeed={2.4} /></Di>
			<Di id="gedung-serbaguna" at={[0, 1]}><GedungAula lampu={false} potong={atap ? 0 : 1} /></Di>
			{tumbuhan ? <Pohon eye={at.p} t={t} hemat={hemat} /> : null}
			<Langit />
			<Lahan eye={at.p} tumbuhan={plants} />
			<Isi eye={at.p} atap={atap} hemat={hemat} />
			<Kabel eye={at.p} />
		</group>
	);
};
