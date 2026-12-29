/** Which model stands where in the desa. Everything here is worked out from layout.ts, the same on every render. */
import {direction, lineDistance, type P, random, type Rect, rectDistance, toLocal, toWorld} from './geometry';
import {free, GAPURA, gotOf, HOUSES, IRIGASI, on, partRect, PATHS, type Place, PLACES, type Road, ROAD_LIST, ROADS, SAWAH, TREES} from './layout';
import type {Warna} from './bahan';

/** x, z on the map (y up from the ground), rot in degrees like the layout, s: scale */
export type Taruh = {nama: string; x: number; z: number; y?: number; rot: number; s?: number; /** stretch along its own x and y; a negative x mirrors it */ sx?: number; sy?: number; warna?: Warna; hanya?: string[]; /** from this many metres on, the lighter model `nama`-jauh stands in */ ringan?: number; /** beyond this many metres from the camera it is left out */ jauh?: number; tag?: string};

const lot = (id: string) => PLACES.find((p) => p.id === id)!;
/** Puts a model at a spot of a lot. */
const di = (p: Place, nama: string, at: P, rot = 0, more: Partial<Taruh> = {}): Taruh => {
	const [x, z] = toWorld(p, at);
	return {nama, x, z, rot: p.rot + rot, ...more};
};
/** The same, inside a building that itself stands at `at`, turned by `rot`. */
const dalam = (p: Place, at: P, rot: number, nama: string, local: P, turn = 0, more: Partial<Taruh> = {}): Taruh => {
	const [lx, lz] = toWorld({x: at[0], z: at[1], rot}, local);
	return di(p, nama, [lx, lz], rot + turn, more);
};

const peternakan = (): Taruh[] => {
	const out: Taruh[] = [];
	const r = random(81);
	const b = (lo: number, hi: number) => lo + r() * (hi - lo);
	// cattle: heads to the feed alley, some lying down
	const s = lot('peternakan-sapi');
	const sapi: P = [-3, -7];
	out.push(di(s, 'kandang-sapi', sapi), di(s, 'gudang-sapi', [14.5, -8.5], 0, {jauh: 260}), di(s, 'tempat-kompos', [14, 6], 0, {jauh: 260}), di(s, 'rumah-jaga', [-14, 9], 0));
	for (const side of [-1, 1]) {
		for (let i = 0; i < 13; i++) {
			if (r() < 0.12) continue;
			const po = r() < 0.55;
			const pose = r() < 0.27 ? 'baring' : r() < 0.55 ? 'makan' : 'berdiri';
			out.push(dalam(s, sapi, 0, `sapi-${po ? 'po' : 'simmental'}-${pose}`, [-12 + i * 2 + b(-0.15, 0.15), side * (pose === 'makan' ? 2.72 : 2.95)], (side > 0 ? 180 : 0) + b(-5, 5), {y: 0.16, s: b(0.92, 1.04), jauh: 170}));
		}
	}
	// goats: two rows, heads to the manger
	const k = lot('peternakan-kambing');
	const kam: P = [-0.5, -3];
	out.push(di(k, 'kandang-kambing', kam), di(k, 'gudang-kambing', [6.4, 4.6], -90, {jauh: 220}));
	for (let i = 0; i < 24; i++) {
		if (r() < 0.12) continue;
		const front = i % 2 === 0;
		const w = r() < 0.55 ? 'putih' : 'coklat';
		const pose = front ? (r() < 0.6 ? 'makan' : 'berdiri') : r() < 0.4 ? 'baring' : 'berdiri';
		out.push(dalam(k, kam, 0, `kambing-${w}-${pose}`, [-6.4 + (i / 2) * 1.06 + b(-0.15, 0.15), front ? 1.45 : b(-1.4, -0.7)], front ? b(-10, 10) : b(0, 360), {y: 0.95 + 0.05, s: b(0.88, 1.06), jauh: 120}));
	}
	// broilers: thousands in real life, a few hundred here
	const a = lot('peternakan-ayam');
	for (const [n, at] of [[1, [-9, -4]], [2, [6, -4]]] as [number, P][]) {
		out.push(di(a, 'kandang-ayam', at));
		for (let i = 0; i < 520; i++) {
			const pose = r();
			out.push(dalam(a, at, 0, pose < 0.45 ? 'ayam-putih-duduk' : pose < 0.7 ? 'ayam-putih-makan' : 'ayam-putih', [b(-3.7, 3.7), b(-19.6, 19.4)], b(0, 360), {y: 1.57, s: b(0.82, 1.08), jauh: 75, tag: `ayam${n}`}));
		}
	}
	out.push(di(a, 'gudang-ayam', [-10, 22], 0, {jauh: 260}), di(a, 'rumah-jaga', [10, 22], 0));
	return out;
};

// ---------------------------------------------------------------------------
// Fences
// ---------------------------------------------------------------------------

/** Panels of two metres round a lot, with a gap of `gate` metres in the middle of the front and the gate leaves standing open. */
const pagar = (p: Place, panel: (i: number) => string, more: {gerbang?: string; lebar?: number; tinggi?: number; jauh?: number} = {}): Taruh[] => {
	const out: Taruh[] = [];
	const gate = p.gate ?? 3;
	const side = (at: P, rot: number, L: number) => {
		const n = Math.max(1, Math.round(L / 2));
		const [c, s] = [Math.cos((rot * Math.PI) / 180), Math.sin((rot * Math.PI) / 180)];
		for (let i = 0; i < n; i++) {
			const u = -L / 2 + ((i + 0.5) * L) / n;
			out.push(di(p, panel(i), [at[0] + u * c, at[1] - u * s], rot, {sx: L / n / 2, jauh: more.jauh ?? 200, sy: more.tinggi}));
		}
	};
	const [w, d] = [p.w / 2 - 0.12, p.d / 2 - 0.12];
	const f = w - gate / 2;
	side([-gate / 2 - f / 2, d], 0, f);
	side([gate / 2 + f / 2, d], 0, f);
	side([0, -d], 180, w * 2);
	side([w, 0], 90, d * 2);
	side([-w, 0], -90, d * 2);
	if (more.gerbang) {
		const leaf = more.lebar ?? 2.4;
		for (const s of [-1, 1]) {
			out.push(di(p, 'pilar-gerbang', [(s * gate) / 2 + s * 0.1, d], 0, {jauh: 200, sy: more.gerbang === 'gerbang-kecil' ? 0.75 : 1}));
			out.push(di(p, more.gerbang, [(s * gate) / 2 - s * 0.14, d], s > 0 ? 100 : 80, {sx: (gate / 2 - 0.2) / leaf, jauh: 200}));
		}
	}
	return out;
};

// ---------------------------------------------------------------------------
// Houses
// ---------------------------------------------------------------------------

const DINDING = ['#F8F1E1', '#EFE3C4', '#DDEBD6', '#D3E4E8', '#F3DCC4', '#F6E9A9', '#FAF8F2', '#E9D3D0', '#CFE3D2', '#E6DCC8', '#BFD9DC', '#F2D9A8'];
const LIS = ['#5E8F77', '#4C7FA6', '#A8563C', '#7C6A54', '#C08A3E', '#8D8F8C'];
const KUSEN = ['#6B4426', '#3F6E54', '#355F86', '#F1EDE2', '#7E3A2A', '#54402C'];
const MODEL: Record<string, [string, number]> = {'rumah limasan': ['rumah-limasan', 3], 'rumah kampung': ['rumah-kampung', 3], 'rumah joglo': ['rumah-joglo', 2], 'rumah modern': ['rumah-modern', 2], 'rumah 2 lantai': ['rumah-tingkat', 0]};
const CAT_BEAT = [['#C8202B', '#2B2D31'], ['#1F6FC0', '#F2F2EE'], ['#24262A', '#C8202B'], ['#F4F4F0', '#D43A2E'], ['#3E9B4F', '#24262A'], ['#E27CA0', '#F4F4F0']];
const CAT_NMAX = [['#22252B', '#3A3D43'], ['#EDEEEA', '#2A2C30'], ['#1E3358', '#24262A'], ['#6E1F28', '#24262A'], ['#6D7276', '#2A2C30']];

const r = random(417);
const b = (lo: number, hi: number) => lo + r() * (hi - lo);
const salah = <T,>(list: T[]) => list[Math.floor(r() * list.length)];
/** A parked scooter: mostly Beat, some NMAX, in the colours they are sold in. */
const motor = (at: P, rot: number): Taruh => {
	const beat = r() < 0.66;
	const [a, c] = salah(beat ? CAT_BEAT : CAT_NMAX);
	return {nama: beat ? 'motor-beat' : 'motor-nmax', x: at[0], z: at[1], rot, warna: {'cat-motor': a, 'cat-motor2': c}, jauh: 130};
};
const sepeda = (at: P, rot: number): Taruh => ({nama: salah(['sepeda-1', 'sepeda-2']), x: at[0], z: at[1], rot, jauh: 90});

/** Ground already taken by something put down here. */
const terisi: {x: number; z: number; r: number}[] = [];
const kosong = (at: P, room: number) => free(at, room) && terisi.every((t) => Math.hypot(t.x - at[0], t.z - at[1]) > t.r + room) && TREES.every((t) => Math.abs(t.x - at[0]) > 3 || Math.hypot(t.x - at[0], t.z - at[1]) > room + 0.35);
const isi = (at: P, room: number) => void terisi.push({x: at[0], z: at[1], r: room});

const rumah = (): Taruh[] => {
	const out: Taruh[] = [];
	for (const h of HOUSES) {
		const s = h.w / 12;
		const [base, n] = MODEL[h.name!];
		const first = h.parts[h.name === 'rumah modern' || h.name === 'rumah 2 lantai' ? 0 : h.parts.length - 1];
		// the generator mirrors x; read back which way it went
		const normal = {'rumah kampung': 1, 'rumah modern': -1, 'rumah 2 lantai': -1}[h.name!] ?? 0;
		const flip = normal ? Math.sign(first.at[0]) * normal : r() < 0.5 ? -1 : 1;
		const cat = salah(DINDING);
		out.push({nama: n ? `${base}-${1 + Math.floor(r() * n)}` : base, x: h.x, z: h.z, rot: h.rot, s, sx: flip, sy: (0.9 + 0.1 * s) / s, warna: {dinding: cat, dinding2: salah(LIS), kusen: salah(KUSEN)}});
		const modern = normal === -1;
		if (h.fence) {
			const jenis = modern ? 'tembok' : r() < 0.6 ? 'bambu' : r() < 0.6 ? 'hidup' : 'tembok';
			out.push(...pagar(h, (i) => (jenis === 'bambu' ? `pagar-bambu-${1 + (i % 2)}` : `pagar-${jenis}`), {gerbang: jenis === 'tembok' ? 'gerbang-kecil' : undefined, lebar: 1.5, jauh: 140}));
		}
		const front = h.d / 2;
		const rel = (x: number, z: number): P => toWorld(h, [x, z]);
		// a scooter or two before the door
		if (r() < 0.55) {
			const m = r() < 0.3 ? 2 : 1;
			for (let i = 0; i < m; i++) {
				const at = modern ? rel(-flip * -4 * s + (i ? 0.45 : -0.45), 1.6 * s + i * 0.3) : rel((i ? 1 : -1) * 2.6 + b(-0.4, 0.4), front + b(-0.6, 0.4));
				if (modern || kosong(at, 0.7)) out.push(motor(at, h.rot + (modern ? b(-4, 4) : b(-60, 60)))), isi(at, 0.9);
			}
		}
		// what a yard gathers over the years, round the sides and the back
		const barang: [string[], number, number, number][] = [
			[['jemuran-1', 'jemuran-2', 'jemuran-3'], 0.6, 1.7, 70],
			[['sumur'], modern ? 0 : 0.3, 1.4, 120],
			[['kandang-kecil'], modern ? 0 : 0.34, 1.2, 100],
			[['tumpukan-kayu'], modern ? 0.05 : 0.34, 1.1, 90],
			[['lincak'], modern ? 0.05 : 0.35, 1.1, 90],
			[['tumpukan-bata'], 0.14, 1.2, 100],
			[['tumpukan-pasir'], 0.1, 1.5, 100],
		];
		for (const [names, chance, room, jauh] of barang) {
			if (r() > chance) continue;
			for (let k = 0; k < 14; k++) {
				const a = b(0, Math.PI * 2);
				const local: P = [Math.cos(a) * (h.w / 2 + b(-0.6, 3)), Math.sin(a) * (h.d / 2 + b(-0.6, 2.4))];
				if (local[1] > h.d / 2 - 1 && Math.abs(local[0]) < 3 && names[0] !== 'lincak') continue;
				if (h.fence && (Math.abs(Math.abs(local[0]) - h.w / 2) < room || Math.abs(Math.abs(local[1]) - h.d / 2) < room)) continue;
				const at = rel(...local);
				if (!kosong(at, room)) continue;
				if (HOUSES.some((q) => q !== h && q.fence && rectDistance(q, at) < room)) continue;
				out.push({nama: salah(names), x: at[0], z: at[1], rot: h.rot + (Math.abs(local[0]) > h.w / 2 - 1 ? 90 : 0) + b(-14, 14), jauh});
				isi(at, room);
				break;
			}
		}
		// hens, a cock and sometimes ducks
		const flock = r() < 0.6 ? Math.floor(b(3, 9)) : 0;
		const home = rel(b(-6, 6), front + b(0, 3));
		for (let i = 0; i < flock; i++) {
			const at: P = [home[0] + b(-3.4, 3.4), home[1] + b(-3.4, 3.4)];
			if (kosong(at, 0.15)) out.push({nama: i === 0 ? 'ayam-jago' : salah(['ayam-babon', 'ayam-babon-makan', 'ayam-babon-makan', 'ayam-hitam']), x: at[0], z: at[1], rot: b(0, 360), s: b(0.85, 1.1), jauh: 60});
		}
	}
	return out;
};

// ---------------------------------------------------------------------------
// Public places
// ---------------------------------------------------------------------------

const papan = (id: string, nama: string, x: number, back = -0.24): Taruh => di(lot(id), nama, [x, lot(id).d / 2 - back], 0, {jauh: 190});
const umum = (): Taruh[] => {
	const out: Taruh[] = [];
	const at = (id: string, nama: string, [x, z]: P, rot = 0, more: Partial<Taruh> = {}) => void out.push(di(lot(id), nama, [x, z], rot, more));
	const tembok = () => 'pagar-tembok';
	// masjid: turned to the qibla inside its lot
	const masjid = lot('masjid');
	const hall = masjid.parts[0];
	at('masjid', 'masjid', toWorld({x: 0, z: -1, rot: hall.rot!}, [0, 0]), hall.rot);
	at('masjid', 'tempat-wudhu', [16, -14], -90);
	at('masjid', 'menara-toa', [-15, 13]);
	out.push(...pagar(masjid, tembok, {gerbang: 'gerbang-besi', tinggi: 1.15}));
	for (let i = 0; i < 9; i++) out.push(motor(toWorld(masjid, [7 + i * 0.95 + b(-0.1, 0.1), 16.6 + b(-0.2, 0.2)]), masjid.rot + 180 + b(-6, 6)));
	for (let i = 0; i < 3; i++) out.push(sepeda(toWorld(masjid, [-6.6 - i * 0.8, 17]), masjid.rot + 180 + b(-8, 8)));

	// graves lie north to south whatever way the ground is cut
	const makam = lot('makam');
	at('makam', 'cungkup', [0, -9]);
	out.push(...pagar(makam, () => 'pagar-makam'), papan('makam', 'papan-makam', 4.4));
	for (let i = -6; i <= 6; i++)
		for (let j = -4; j <= 4; j++) {
			if (r() < 0.2) continue;
			const p: P = [makam.x + i * 1.55 + b(-0.15, 0.15), makam.z + j * 2.9 + b(-0.25, 0.25) + (i % 2) * 0.4];
			const [lx, lz] = toLocal(makam, p);
			if (Math.abs(lx) > makam.w / 2 - 1.7 || lz > makam.d / 2 - 2.6 || lz < -makam.d / 2 + 1.6 || (Math.abs(lx) < 4 && lz < -5)) continue;
			if (TREES.some((t) => Math.hypot(t.x - p[0], t.z - p[1]) < 1.2)) continue;
			out.push({nama: 'nisan', hanya: [`nisan${1 + Math.floor(r() * 4)}`], x: p[0], z: p[1], rot: b(-5, 5), s: b(0.86, 1.04), jauh: 150});
		}

	for (const s of [-1, 1]) at('lapangan', 'gawang', [s * 27, 0], -s * 90);
	at('voli', 'net-voli', [0, 0]);
	at('taman', 'gazebo', [18, -2], 20);
	at('taman', 'ayunan', [-24, -3], 14);
	at('taman', 'perosotan', [-18, 0], -30);
	at('taman', 'gerobak-bakso', [5, 7], 0, {jauh: 260});
	at('taman', 'gerobak-es', [9.5, 6.6], 12, {jauh: 260});
	for (const [x, z, t] of [[-9.6, 3.4, -55], [-9.4, -4, -125], [1.6, -4.4, 135], [2, 3.2, 60], [13.4, 3.6, 0], [23.6, 2.4, -20], [-13.6, -5, 40]]) at('taman', 'bangku-taman', [x, z], t, {jauh: 150});
	at('taman', 'tong-sampah', [15.6, 5.6], 8, {jauh: 120});
	for (let i = 0; i < 4; i++) out.push(motor(toWorld(lot('taman'), [-1.2 + i * 0.95, 7]), lot('taman').rot + 180 + b(-9, 9)));

	const balai = lot('balai-desa');
	at('balai-desa', 'pendopo', [0, 1]);
	at('balai-desa', 'kantor-desa', [0, -14.5]);
	at('balai-desa', 'tiang-bendera', [9, 14]);
	out.push(...pagar(balai, tembok, {gerbang: 'gerbang-besi'}), papan('balai-desa', 'papan-balai', -7.4));
	for (let i = 0; i < 6; i++) out.push(motor(toWorld(balai, [-15 + b(-0.1, 0.1), 5.6 - i * 1.0]), balai.rot + 90 + b(-6, 6)));
	at('balai-desa', 'tong-sampah', [14.4, 9.5], -90, {jauh: 120});

	const aula = lot('gedung-serbaguna');
	out.push(...pagar(aula, tembok, {gerbang: 'gerbang-besi'}));
	for (let i = 0; i < 5; i++) out.push(motor(toWorld(aula, [-8.6, 13 - i * 0.95]), aula.rot + 90 + b(-6, 6)));

	const sd = lot('sd');
	at('sd', 'sd-kelas-4', [0, -16.5]);
	at('sd', 'sd-kelas-2', [-20.5, 0], 90);
	at('sd', 'sd-kantor', [20.5, 0], -90);
	at('sd', 'sekolah-toilet', [22, -17], -90);
	at('sd', 'sekolah-kantin', [20.5, 14], -90);
	at('sd', 'tiang-bendera', [0, 8]);
	out.push(...pagar(sd, () => 'pagar-sekolah', {gerbang: 'gerbang-besi'}), papan('sd', 'papan-sd', -6.2));
	for (let i = 0; i < 9; i++) out.push(sepeda(toWorld(sd, [-21 + i * 0.75, 19.4]), sd.rot + b(-6, 6)));
	for (let i = 0; i < 4; i++) out.push(motor(toWorld(sd, [9.5 + i * 0.95, 19.2]), sd.rot + 180 + b(-6, 6)));
	for (const x of [-9, 9]) at('sd', 'bangku-taman', [x, -8.4], 0, {jauh: 150});
	at('sd', 'tong-sampah', [13.4, -10.2], 0, {jauh: 120});

	const smp = lot('smp');
	at('smp', 'smp-kelas-7', [0, -21.5]);
	at('smp', 'smp-lab', [-31, 0], 90);
	at('smp', 'smp-pustaka', [29, -1], -90);
	at('smp', 'sekolah-parkir', [26, 21], 180);
	at('smp', 'pos-satpam', [-7, 24.5], 0, {jauh: 260});
	at('smp', 'tiang-bendera', [0, 14]);
	for (const s of [-1, 1]) at('smp', 'ring-basket', [-2 + s * 12.4, -5], -s * 90);
	out.push(...pagar(smp, () => 'pagar-sekolah', {gerbang: 'gerbang-besi', tinggi: 1.1}), papan('smp', 'papan-smp', 7.2));
	for (let i = 0; i < 15; i++) if (r() < 0.85) out.push(motor(toWorld(smp, [18.4 + i * 1.05, 21 + b(-0.2, 0.2)]), smp.rot + b(-5, 5)));
	for (let i = 0; i < 10; i++) out.push(sepeda(toWorld(smp, [-25 + i * 0.8, 24.6]), smp.rot + b(-6, 6)));
	for (const x of [-14, 0, 14]) at('smp', 'bangku-taman', [x, -14.6], 0, {jauh: 150});
	at('smp', 'tong-sampah', [20.4, -12.4], 0, {jauh: 120});

	at('kopdes', 'tiang-bendera', [17, 14]);
	for (let i = 0; i < 7; i++) if (r() < 0.85) out.push(motor(toWorld(lot('kopdes'), [-13 + i * 1.05, 14.6]), lot('kopdes').rot + 180 + b(-6, 6)));
	at('kopdes', 'tong-sampah', [13, 6.4], 0, {jauh: 120});

	at('pemancingan', 'warung-makan', [-22, 13]);
	for (const x of [-24, -15, -6, 3]) at('pemancingan', 'saung', [x, -19.5], b(-4, 4), {jauh: 260});
	for (const z of [-12, -4, 4]) at('pemancingan', 'saung', [28.5, z], -90 + b(-4, 4), {jauh: 260});
	at('pemancingan', 'loket', [10, 17], 0, {jauh: 260});
	out.push(papan('pemancingan', 'papan-pancing', 5, 1.6));
	for (let i = 0; i < 6; i++) out.push(motor(toWorld(lot('pemancingan'), [16 + i * 1.05, 18.2]), lot('pemancingan').rot + 180 + b(-9, 9)));

	at('posyandu', 'posyandu', [0, -2]);
	out.push(...pagar(lot('posyandu'), tembok, {gerbang: 'gerbang-kecil', lebar: 1.5}));
	at('penggilingan-padi', 'gilingan-padi', [-6, -4]);
	at('bengkel', 'bengkel', [0, -0.6]);
	at('warung-1', 'warung-1', [0, -0.6]);
	at('warung-2', 'warung-2', [0, -0.4]);
	for (const [id, n] of [['bengkel', 3], ['warung-1', 2], ['warung-2', 3]] as [string, number][])
		for (let i = 0; i < n; i++) {
			const p = toWorld(lot(id), [-2.8 + i * 1.3 + b(-0.2, 0.2), lot(id).d / 2 - 0.1]);
			out.push(motor(p, lot(id).rot + 180 + b(-25, 25)));
		}
	for (const id of ['pos-ronda-1', 'pos-ronda-2']) at(id, 'pos-ronda', [0, 0]);
	out.push({nama: 'gapura', x: GAPURA.x, z: GAPURA.z, rot: GAPURA.rot + 180});

	// farms: their fences and boards
	out.push(...pagar(lot('peternakan-sapi'), () => 'pagar-kawat', {gerbang: 'gerbang-besi'}), papan('peternakan-sapi', 'papan-sapi', 5));
	out.push(...pagar(lot('peternakan-ayam'), () => 'pagar-kawat', {gerbang: 'gerbang-besi'}), papan('peternakan-ayam', 'papan-ayam', -4.8));
	out.push(...pagar(lot('peternakan-kambing'), (i) => `pagar-bambu-${1 + (i % 2)}`, {tinggi: 1.15}), papan('peternakan-kambing', 'papan-kambing', 3.6));
	return out;
};

// ---------------------------------------------------------------------------
// Along the roads
// ---------------------------------------------------------------------------

const arah = ([x, z]: P) => (Math.atan2(x, z) * 180) / Math.PI;
const lots: Rect[] = PLACES.filter((p) => p.fence || p.kind !== 'rumah');
/** A spot beside a road, clear of lots, drains, side roads and trees; null if there is none. */
const tepi = (q: Road, i: number, side: number, off: number, room: number): P | null => {
	const p = q.line[i];
	if (!p) return null;
	const [tx, tz] = direction(q.line, i);
	const d = q.w / 2 + gotOf(q) + off;
	const at: P = [p[0] - tz * side * d, p[1] + tx * side * d];
	const clear = ROAD_LIST.every((o) => o === q || lineDistance(o.line, at) > o.w / 2 + gotOf(o) + room) && PATHS.every((l) => lineDistance(l, at) > 0.6 + room) && lots.every((l) => rectDistance(l, at) > room * 0.6) && HOUSES.every((h) => h.parts.every((x) => rectDistance(partRect(h, x), at) > room + 0.5)) && terisi.every((t) => Math.hypot(t.x - at[0], t.z - at[1]) > t.r + room);
	return clear ? at : null;
};

export type Tiang = {x: number; z: number; /** direction of the road here */ dir: P};
/** One chain of poles per road; wires hang between neighbours. */
export const TIANG: Tiang[][] = [];
const tiang = (): Taruh[] => {
	const out: Taruh[] = [];
	const step = 34;
	for (const [k, [q, side]] of ([[ROADS.desa, -1], [ROADS.utara, 1], [ROADS.selatan, -1], [ROADS.masjid, 1], [ROADS.kopdes, 1], [ROADS.smp, -1], [ROADS.jembatan, 1], [ROADS.timur, 1]] as [Road, number][]).entries()) {
		const chain: Tiang[] = [];
		for (let i = q === ROADS.desa ? 70 : 9; i < q.line.length - 6; i += step) {
			if (Math.abs(q.line[i][0]) > 330) continue;
			let spot: P | null = null;
			let j = i;
			for (const d of [0, 2, -2, 4, -4, 6, -6, 9, -9, 12]) if (!spot) (spot = tepi(q, (j = i + d), side, 0.55, 0.3));
			if (!spot || TREES.some((t) => Math.hypot(t.x - spot![0], t.z - spot![1]) < 0.9)) continue;
			const dir = direction(q.line, j);
			chain.push({x: spot[0], z: spot[1], dir});
			isi(spot, 0.4);
			// the model's wires leave along x and its lamp hangs over +z
			const turn = arah([-dir[1] * -side, dir[0] * -side]);
			const n = chain.length;
			out.push({nama: n % 6 === 3 ? 'tiang-trafo' : (k === 0 || n % 2) ? 'tiang-listrik' : 'tiang-listrik-2', x: spot[0], z: spot[1], rot: turn, jauh: 260});
		}
		TIANG.push(chain);
	}
	return out;
};

const jalan = (): Taruh[] => {
	const out: Taruh[] = [];
	const rambu = (q: Road, x: number, side: number, nama: string, towards: number) => {
		const i0 = q.line.indexOf(on(q, x));
		for (const d of [0, 3, -3, 6, -6, 9]) {
			const at = tepi(q, i0 + d, side, 0.45, 0.3);
			if (!at) continue;
			const t = direction(q.line, i0 + d);
			out.push({nama, x: at[0], z: at[1], rot: arah([t[0] * towards, t[1] * towards]), jauh: 160});
			return isi(at, 0.3);
		}
	};
	// signs face the traffic on their side: people ride on the left
	rambu(ROADS.desa, -128, -1, 'rambu-sekolah', -1);
	rambu(ROADS.desa, -56, 1, 'rambu-sekolah', 1);
	rambu(ROADS.desa, 74, -1, 'rambu-sekolah', -1);
	rambu(ROADS.desa, 150, 1, 'rambu-sekolah', 1);
	rambu(ROADS.jembatan, 27, -1, 'rambu-hati', 1);
	rambu(ROADS.desa, -178, -1, 'rambu-hati', -1);
	rambu(ROADS.desa, -47, 1, 'rambu-jalan', 1);
	rambu(ROADS.desa, 30, 1, 'rambu-jalan', 1);
	rambu(ROADS.utara, -52, 1, 'rambu-jalan', 1);
	// umbul-umbul towards the gapura and before the balai desa
	for (const x of [-196, -190, -184, -178, 36, 41, 60, 66]) for (const side of [-1, 1]) {
		const q = ROADS.desa;
		const i = q.line.indexOf(on(q, x));
		const at = tepi(q, i, side, 0.3, 0.25);
		if (at) out.push({nama: 'umbul-umbul', x: at[0], z: at[1], rot: arah(direction(q.line, i)) - 90 + b(-14, 14), s: b(0.94, 1.06), jauh: 180}), isi(at, 0.2);
	}
	// fields: huts and scarecrows
	const near = SAWAH.filter((q) => Math.abs(q.top[0][0]) < 260 && Math.abs(q.top[0][1]) < 230);
	near.forEach((q, i) => {
		const k = Math.floor(q.top.length / 2);
		const mid: P = [(q.top[k][0] + q.bottom[k][0]) / 2, (q.top[k][1] + q.bottom[k][1]) / 2];
		if (i % 23 === 7 && q.top.length > 3) out.push({nama: 'gubuk-sawah', x: q.top[1][0], z: q.top[1][1] + 1.6, rot: b(-30, 30), jauh: 260});
		else if (q.tone > 0.5 && q.tone < 0.93 && i % 5 === 2) out.push({nama: 'orang-orangan', x: mid[0], z: mid[1], rot: b(0, 360), jauh: 150});
	});
	// ducks in the irrigation canal's fields
	for (const g of [60, 120, 175, 230]) {
		const p = IRIGASI.line[g];
		if (!p) continue;
		for (let i = 0; i < 14; i++) out.push({nama: 'bebek', x: p[0] - 5 + b(-2.6, 2.6), z: p[1] + b(-4, 4), rot: 200 + b(-40, 40), y: 0.02, s: b(0.9, 1.08), jauh: 90});
	}
	return out;
};

// ---------------------------------------------------------------------------
// Trees made here (the approved ones are in Pohon.tsx)
// ---------------------------------------------------------------------------

const TINGGI: Record<string, number> = {'kelapa-1': 11, 'kelapa-2': 9.4, 'ketapang-1': 7.2, 'ketapang-2': 6.4, flamboyan: 6.6, mahoni: 7.6};
const pohon = (): Taruh[] =>
	TREES.filter((t) => t.kind === 'kelapa' || t.kind === 'peneduh').map((t, i) => {
		const nama = t.kind === 'kelapa' ? `kelapa-${1 + (i % 2)}` : salah(['ketapang-1', 'ketapang-2', 'flamboyan', 'mahoni', 'mahoni']);
		return {nama, x: t.x, z: t.z, rot: b(0, 360), s: ((t.kind === 'kelapa' ? 10.4 : 7.2) * t.size) / TINGGI[nama], ringan: 55, tag: 'pohon'};
	});

export const SUSUNAN: Taruh[] = [...peternakan(), ...umum(), ...rumah(), ...tiang(), ...jalan(), ...pohon()];
