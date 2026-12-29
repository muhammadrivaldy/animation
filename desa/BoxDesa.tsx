/** The desa as plain boxes: walls pale, roofs coloured by use, ink on the edges. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Edges} from '@react-three/drei';
import {direction, type P, rad, toWorld} from './geometry';
import {GAPURA, gotOf, HOUSES, IRIGASI, JEMBATAN, KALI, on, type Part, type Patch, type PatchKind, PATHS, type Place, PLACES, type Road, ROAD_LIST, ROADS, SAWAH, type Tree, TREE_SIZE, TREES, type TreeKind} from './layout';
import {blobGeometry, FAR, landGeometry, ribbon, roofGeometry, sawahGeometry} from './shapes';

const INK = '#2B2723';
const mats = new Map<string, THREE.MeshLambertMaterial>();
const paint = (color: string) => {
	let m = mats.get(color);
	if (!m) mats.set(color, (m = new THREE.MeshLambertMaterial({color, side: THREE.DoubleSide})));
	return m;
};

export const ROOF: Record<string, string> = {
	rumah: '#CFA58C', masjid: '#4F9A72', 'balai-desa': '#8A5A3C', 'gedung-serbaguna': '#8F78B5', sd: '#D2493A', smp: '#3F74B5', kopdes: '#A8262C',
	pemancingan: '#D99A3D', posyandu: '#E58AA6', 'penggilingan-padi': '#7E8A90', kandang: '#7E8A90', bengkel: '#5F8E9C', 'warung-1': '#E0A93B', 'warung-2': '#E0A93B',
};
/** Old and new clay tiles: no two roofs have quite the same colour. */
const TILES = ['#CFA58C', '#C2917A', '#D3AD92', '#B78872', '#C99F88', '#BFA08F'];
const roofOf = (p: Place, seed = 0) => (p.kind === 'rumah' ? TILES[(seed * 5) % TILES.length] : (ROOF[p.id] ?? '#B98F6C'));
const PATCH: Record<PatchKind, string> = {paving: '#CFC8BA', rumput: '#9DB86A', kolam: '#6FA9B8', pasir: '#E2CE9C', lapangan: '#86AE56', tanah: '#BFA27C', aspal: '#77767A'};
const ROAD_COLOR: Record<Road['surface'], string> = {aspal: '#6D6C70', beton: '#B9B5AB', paving: '#B08E7B', tanah: '#B89A70'};

const Box: React.FC<{at: [number, number, number]; size: [number, number, number]; color: string; ink?: boolean}> = ({at, size, color, ink = true}) => (
	<mesh position={[at[0], at[1] + size[1] / 2, at[2]]} material={paint(color)} castShadow receiveShadow>
		<boxGeometry args={size} />
		{ink ? <Edges color={INK} lineWidth={1.4} /> : null}
	</mesh>
);

const Building: React.FC<{part: Part; roof: string}> = ({part, roof}) => {
	const [w, h, d] = part.size;
	const top = useMemo(() => (part.roof ? roofGeometry(part.roof, w, d, part.roofH ?? 1, part.over ?? (part.roof === 'datar' ? 0 : 0.5)) : null), [part, w, d]);
	const [px, pz] = [Math.max(0, w / 2 - 0.12), Math.max(0, d / 2 - 0.12)];
	return (
		<group position={[part.at[0], part.y ?? 0, part.at[1]]} rotation={[0, rad(part.rot ?? 0), 0]}>
			{part.open && w > 0.5 && d > 0.5 ? (
				<>
					{part.roof ? <Box at={[0, 0, 0]} size={[w, 0.3, d]} color="#D8D0C0" /> : null}
					{[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => <Box key={`${a}${b}`} at={[a * px, 0, b * pz]} size={[0.2, h, 0.2]} color="#F3EEE2" ink={false} />)}
					{part.roof ? null : <Box at={[0, h - 0.12, 0]} size={[w, 0.12, d]} color="#F3EEE2" ink={false} />}
				</>
			) : (
				<Box at={[0, 0, 0]} size={[w, h, d]} color="#EFE9DC" />
			)}
			{top ? (
				<mesh geometry={top} position={[0, h, 0]} material={paint(roof)} castShadow receiveShadow>
					<Edges color={INK} lineWidth={1.4} threshold={12} />
				</mesh>
			) : null}
		</group>
	);
};

const Fence: React.FC<{place: Place}> = ({place: {w, d, fence, gate = 4}}) => {
	if (!fence) return null;
	const side = (w - gate) / 2;
	const [x, z] = [w / 2 - 0.1, d / 2 - 0.1];
	const wall = (at: [number, number], size: [number, number]) => <Box key={at.join()} at={[at[0], 0, at[1]]} size={[size[0], fence, size[1]]} color="#DDD5C5" ink={false} />;
	return <>{[wall([0, -z], [w, 0.15]), wall([-x, 0], [0.15, d]), wall([x, 0], [0.15, d]), wall([-(gate + side) / 2, z], [side, 0.15]), wall([(gate + side) / 2, z], [side, 0.15])]}</>;
};

const Blob: React.FC<{size: P; seed: number; y: number; color: string}> = ({size: [w, d], seed, y, color}) => {
	const g = useMemo(() => blobGeometry(w, d, seed), [w, d, seed]);
	return <mesh geometry={g} position={[0, y, 0]} material={paint(color)} receiveShadow />;
};

const Ground: React.FC<{patch: Patch; order: number; seed: number}> = ({patch: q, order, seed}) => (
	<group position={[q.at[0], 0, q.at[1]]}>
		{q.soft ? (
			<>
				{q.kind === 'kolam' ? <Blob size={[q.size[0] + 1.6, q.size[1] + 1.6]} seed={seed} y={0.09 + order * 0.012} color="#A8936B" /> : null}
				<Blob size={q.size} seed={seed} y={0.1 + order * 0.012} color={PATCH[q.kind]} />
			</>
		) : (
			<mesh position={[0, 0.07 + order * 0.012, 0]} material={paint(PATCH[q.kind])} receiveShadow>
				<boxGeometry args={[q.size[0], 0.06, q.size[1]]} />
				<Edges color={q.kind === 'lapangan' ? '#FFFFFF' : INK} lineWidth={q.kind === 'lapangan' ? 2.5 : 1} />
			</mesh>
		)}
	</group>
);

const Lot: React.FC<{place: Place; seed: number}> = ({place, seed}) => (
	<group position={[place.x, 0, place.z]} rotation={[0, rad(place.rot), 0]}>
		{place.kind === 'terbuka' ? null : place.fence && place.kind !== 'rumah' ? (
			<mesh position={[0, 0.03, 0]} material={paint('#C9BE9B')} receiveShadow><boxGeometry args={[place.w, 0.06, place.d]} /></mesh>
		) : (
			<Blob size={[place.w * 1.04, place.d * 1.04]} seed={seed} y={0.07} color={['#C2B086', '#B9A67C', '#C6B78F'][seed % 3]} />
		)}
		{(place.patches ?? []).map((q, i) => <Ground key={i} patch={q} order={i} seed={seed * 7 + i} />)}
		<Fence place={place} />
		{place.parts.map((p, i) => <Building key={i} part={p} roof={roofOf(place, seed)} />)}
	</group>
);

const ROUGH: Record<Road['surface'], number> = {aspal: 0.1, beton: 0.06, paving: 0.12, tanah: 0.35};
const RoadStrip: React.FC<{road: Road; order: number}> = ({road, order}) => {
	const y = 0.1 + order * 0.006;
	const [top, sides, line] = useMemo(() => {
		const [half, got] = [road.w / 2, gotOf(road)];
		const shoulder = half + got + 0.5;
		return [
			ribbon(road.line, half, -half, y, y, ROUGH[road.surface]),
			[
				{color: '#B7A47C', g: ribbon(road.line, shoulder, -shoulder, 0.075, 0.075, 0.4)},
				...(got ? [{color: '#7F8B86', g: ribbon(road.line, half + got, half, 0.088)}, {color: '#7F8B86', g: ribbon(road.line, -half, -half - got, 0.088)}] : []),
			],
			road.id === 'desa' ? Array.from({length: Math.floor(road.line.length / 7)}, (_, i) => ribbon(road.line.slice(i * 7, i * 7 + 4), 0.07, -0.07, y + 0.05)) : [],
		] as const;
	}, [road, y]);
	return (
		<>
			{sides.map(({g, color}, i) => <mesh key={i} geometry={g} material={paint(color)} receiveShadow />)}
			<mesh geometry={top} material={paint(ROAD_COLOR[road.surface])} receiveShadow />
			{line.map((g, i) => <mesh key={i} geometry={g} material={paint('#F2EFE6')} />)}
		</>
	);
};
const Paths: React.FC = () => {
	const strips = useMemo(() => PATHS.map((l) => ribbon(l, 0.6, -0.6, 0.08, 0.08, 0.2)), []);
	return <>{strips.map((g, i) => <mesh key={i} geometry={g} material={paint('#B7A47C')} receiveShadow />)}</>;
};

const Land: React.FC = () => {
	const land = useMemo(landGeometry, []);
	const water = useMemo(
		() =>
			[KALI, IRIGASI].map((s) => {
				const [half, edge, low] = [s.w / 2, s.w / 2 + s.bank, -s.depth];
				const line = s.line.filter(([, z]) => s === KALI || z > -96);
				return {water: ribbon(line, half + s.bank * 0.4, -half - s.bank * 0.4, low * 0.6), banks: [ribbon(line, edge, half, 0, low), ribbon(line, -half, -edge, low, 0)]};
			}),
		[],
	);
	const petak = useMemo(() => {
		const tones = ['#A9C25A', '#8FB44C', '#C3C765', '#9DB7A6', '#9CBB55'];
		return tones.map((color, k) => ({color, g: sawahGeometry(SAWAH.filter((p) => Math.floor(p.tone * tones.length) === k))}));
	}, []);
	return (
		<>
			{land.map((g, i) => <mesh key={i} geometry={g} material={paint('#9BB568')} receiveShadow />)}
			{water.map((s, i) => (
				<React.Fragment key={i}>
					<mesh geometry={s.water} material={paint(i ? '#7FB0B8' : '#6E9C97')} receiveShadow />
					{s.banks.map((b, k) => <mesh key={k} geometry={b} material={paint(i ? '#B5AE9F' : '#8B9A5B')} receiveShadow />)}
				</React.Fragment>
			))}
			{petak.map(({color, g}) => <mesh key={color} geometry={g} material={paint(color)} receiveShadow />)}
		</>
	);
};

const CROWN: Record<TreeKind, string> = {beringin: '#3F6B3A', mangga: '#4F7F3F', pisang: '#8DB24A', bambu: '#7FA04A', kelapa: '#5F9450', peneduh: '#66914B'};
const Trees: React.FC<{kind: TreeKind}> = ({kind}) => {
	const meshes = useMemo(() => {
		const list = TREES.filter((t) => t.kind === kind);
		const [h, r] = TREE_SIZE[kind];
		const [flat, clear] = kind === 'kelapa' ? [0.35, h - r * 0.4] : kind === 'bambu' ? [1.7, h - r * 1.7] : [0.8, h - r * 0.8];
		const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(r, 2), paint(CROWN[kind]), list.length);
		const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(r * 0.05 + 0.06, r * 0.07 + 0.08, 1, 7), paint('#7A5E45'), list.length);
		const at = (t: Tree, y: number, s: [number, number, number]) => new THREE.Matrix4().makeScale(...s).setPosition(t.x, y * t.size, t.z);
		list.forEach((t, i) => {
			crown.setMatrixAt(i, at(t, clear, [t.size, t.size * flat, t.size]));
			trunk.setMatrixAt(i, at(t, clear / 2, [1, clear * t.size, 1]));
		});
		for (const m of [crown, trunk]) Object.assign(m, {castShadow: true, receiveShadow: true, frustumCulled: false});
		return [crown, trunk];
	}, [kind]);
	return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}</>;
};

/** People (1.65 m) and motors (1.9 m long) to judge the sizes by, placed in a lot's own frame or along a road. */
const inPlace = (id: string, ...spots: P[]): P[] => spots.map((q) => toWorld(PLACES.find((p) => p.id === id)!, q));
const PEOPLE: P[] = [
	...inPlace('sd', [2, 10], [4, 8], [-6, 12], [-8, 11]), ...inPlace('masjid', [6, 16], [4, 17]), ...inPlace('lapangan', [-8, 3], [4, -6], [12, 5], [-15, -8]),
	...inPlace('taman', [6, 5.4], [10.6, 4.8], [-20, 2]), ...inPlace('balai-desa', [2, 13], [4, 14]), ...inPlace('kopdes', [0, 12], [-4, 13], [6, 11]), ...inPlace('smp', [4, 17], [6, 19], [-9, 16]),
	...inPlace('pemancingan', [-10, 8], [8, 9]), ...HOUSES.filter((_, i) => i % 5 === 0).flatMap((h) => inPlace(h.id, [1.5, h.d / 2 - 0.6])),
];
const onRoad = (r: Road, x: number, side: number, axis: 0 | 1 = 0): [number, number, number] => {
	const i = r.line.indexOf(on(r, x, axis));
	const [tx, tz] = direction(r.line, i);
	return [r.line[i][0] - tz * side, r.line[i][1] + tx * side, (Math.atan2(tx * -side, tz * -side) * 180) / Math.PI];
};
const parked = (id: string, spots: P[], turn = 0): [number, number, number][] => inPlace(id, ...spots).map(([x, z]) => [x, z, PLACES.find((p) => p.id === id)!.rot + turn]);
const MOTORS: [number, number, number][] = [
	onRoad(ROADS.desa, -112, 1.2), onRoad(ROADS.desa, -60, -1.2), onRoad(ROADS.desa, 14, 1.2), onRoad(ROADS.desa, 92, -1.2), onRoad(ROADS.masjid, -10, 0.8, 1), onRoad(ROADS.jembatan, -30, 0.9, 1), onRoad(ROADS.utara, -30, 0.7), onRoad(ROADS.selatan, 20, 0.6), onRoad(ROADS.smp, 70, 0.6, 1),
	...parked('kopdes', [[12, 13], [10, 13.2], [8, 13], [6, 13.1]]), ...parked('warung-1', [[2, 3.4]], 80), ...parked('bengkel', [[-2, 3.2], [1.5, 3.3]], 70), ...parked('masjid', [[-6, 16], [-8, 16.2]]),
];
const Life: React.FC = () => (
	<>
		{PEOPLE.map(([x, z], i) => (
			<mesh key={i} position={[x, 0.93, z]} material={paint(['#E4572E', '#2E86AB', '#F2B134', '#6A4C93'][i % 4])} castShadow>
				<capsuleGeometry args={[0.2, 1.25, 4, 10]} />
			</mesh>
		))}
		{MOTORS.map(([x, z, r], i) => (
			<group key={i} position={[x, 0.1, z]} rotation={[0, rad(r), 0]}>
				<Box at={[0, 0.25, 0]} size={[0.4, 0.55, 1.9]} color={i % 2 ? '#30343B' : '#C62F2F'} />
				<Box at={[0, 0.8, 0.6]} size={[0.68, 0.3, 0.12]} color="#30343B" />
			</group>
		))}
	</>
);

const Gapura: React.FC = () => (
	<group position={[GAPURA.x, 0, GAPURA.z]} rotation={[0, rad(GAPURA.rot), 0]}>
		{[-1, 1].map((s) => <Box key={s} at={[(s * GAPURA.span) / 2, 0, 0]} size={[1.2, GAPURA.h, 1.2]} color="#C77B4F" />)}
		<Box at={[0, GAPURA.h - 0.9, 0]} size={[GAPURA.span, 0.9, 0.7]} color="#EFE9DC" />
	</group>
);
const Jembatan: React.FC = () => (
	<group position={[JEMBATAN.x, 0, JEMBATAN.z]} rotation={[0, rad(JEMBATAN.rot), 0]}>
		<Box at={[0, -0.5, 0]} size={[JEMBATAN.w, 0.55, JEMBATAN.length]} color="#C9C4B8" />
		{[-1, 1].map((s) => <Box key={s} at={[(s * JEMBATAN.w) / 2, 0, 0]} size={[0.2, 1, JEMBATAN.length]} color="#EFE9DC" />)}
	</group>
);
/** The horizon: haze at eye level turning to blue higher up, so the far fields melt into it. */
const HAZE = '#DCE6E2';
const Sky: React.FC = () => {
	const dome = useMemo(() => {
		const g = new THREE.SphereGeometry(2400, 48, 48);
		const [haze, blue, c] = [new THREE.Color(HAZE), new THREE.Color('#8FBFD9'), new THREE.Color()];
		const y = g.getAttribute('position');
		const colors: number[] = [];
		for (let i = 0; i < y.count; i++) colors.push(...c.lerpColors(haze, blue, Math.min(1, Math.max(0, y.getY(i) / 2400 - 0.02) * 2)).toArray());
		return g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
	}, []);
	return (
		<>
			<mesh geometry={dome}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} /></mesh>
			{/* Gunung Merapi stands north-west of Klaten: only a far silhouette */}
			<mesh position={[-560, 100, -1500]}>
				<coneGeometry args={[900, 400, 64, 1, true]} />
				<meshBasicMaterial color="#B7CCD2" fog={false} />
			</mesh>
		</>
	);
};

/** `clear` pushes the haze further away, in metres, for views from high up. */
export const BoxDesa: React.FC<{fog?: boolean; clear?: number}> = ({fog = true, clear = 0}) => (
	<>
		{fog ? <fog attach="fog" args={[HAZE, 170 + clear, 620 + clear]} /> : null}
		<ambientLight intensity={1.25} />
		<hemisphereLight intensity={0.7} color="#E4EEF2" groundColor="#CDB894" />
		<directionalLight
			position={[110, 210, 150]} intensity={2} castShadow shadow-mapSize={[8192, 8192]} shadow-bias={-0.0004} shadow-normalBias={0.08}
			shadow-camera-left={-215} shadow-camera-right={215} shadow-camera-top={215} shadow-camera-bottom={-215} shadow-camera-near={1} shadow-camera-far={600}
		/>
		{fog ? <Sky /> : null}
		<mesh position={[0, -2.6, 0]} rotation={[-Math.PI / 2, 0, 0]} material={paint('#8B9A5B')}><planeGeometry args={[6000, 6000]} /></mesh>
		<Land />
		{[...ROAD_LIST].reverse().map((r, i) => <RoadStrip key={r.id} road={r} order={i} />)}
		<Paths />
		{PLACES.map((p, i) => <Lot key={p.id} place={p} seed={i} />)}
		<Gapura />
		<Jembatan />
		{(Object.keys(TREE_SIZE) as TreeKind[]).map((k) => <Trees key={k} kind={k} />)}
		<Life />
	</>
);

/** Where a place's name tag points: the middle of its lot, above the roof. */
export const TAGS = [
	...PLACES.filter((p) => p.kind !== 'rumah').map((p) => ({id: p.id, name: p.name!, at: [toWorld(p, [0, 0])[0], p.labelY ?? 6, toWorld(p, [0, 0])[1]] as [number, number, number], color: roofOf(p), small: /^(warung|makam|pos-|bengkel|kandang|voli)/.test(p.id)})),
	{id: 'gapura', name: GAPURA.name, at: [GAPURA.x, GAPURA.h + 1, GAPURA.z] as [number, number, number], color: '#C77B4F', small: false},
	{id: 'jembatan', name: JEMBATAN.name, at: [JEMBATAN.x, 3, JEMBATAN.z] as [number, number, number], color: '#8F8A7E', small: true},
];
