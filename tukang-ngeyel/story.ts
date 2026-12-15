/**
 * Story clock of "Tukang Ngeyel" (seconds). A new format: a short drama instead of masalah → solusi.
 *
 *   Hujan  → the terbalik roof drains into the middle talang, it overflows into Bu Rina's living room.
 *   Ribut  → Bu Rina vs Jefri in the yard, the kampung gathers.
 *   Polisi → Pak Bambang (siren) and Pak Joko arrive; Pak Joko explains the roof; Jefri is taken away.
 *   Bangun → Pak Joko rebuilds: the house becomes two storeys with a kanopi.
 *   Lamar  → Bu Rina proposes, Pak Joko thinks of his wife and child and declines.
 *   Tamat  → caritukang.co invitation.
 *
 * The timeline is a list of BEATS, one after another. A beat with a line (`say`) lasts as long as the line;
 * until the VO exists that length is an estimate from its word count (EST_WPS). When the takes land, put
 * each take's length in VO_LEN and everything after it shifts by itself.
 */
import {Easing} from 'remotion';
import {VO_TAKE_LEN} from './voEnv';
import {VO_WORDS} from './words';

/** The VO plays at 1.14× (vo/ holds the tempo'd takes); Scribe word times are in raw take seconds. */
export const PACE = 1.14;

export const FPS = 30;

export type Spk = 'rina' | 'jefri' | 'joko' | 'bambang' | 'narator';
/** `say` is what the caption shows; `vo` (when given) is what the voice reads, e.g. "caritukang dot ko" for caritukang.co. */
type Def = {id: string; dur?: number; say?: [Spk, string]; vo?: string; lead?: number; tail?: number};

/** Estimated speaking rate (words per second) for lines without a take yet. */
const EST_WPS = 2.6;

const DEFS: Def[] = [
	// ---- HUJAN ----
	{id: 'est', say: ['narator', 'Ini rumah Bu Rina. Atapnya baru aja selesai dibangun sama Jefri, tukang yang dia sewa.'], lead: 0.5, tail: 0.2},
	{id: 'flow', say: ['narator', 'Tapi atapnya dibikin kebalik. Semua air hujan malah dialirin ke talang di tengah rumah.'], tail: 0.2},
	{id: 'luber', say: ['narator', 'Pas hujan deras, talangnya nggak kuat nampung, dan airnya tumpah ke dalam rumah.'], tail: 0.4},
	{id: 'rina1', say: ['rina', 'Ya Allah! Kok air hujannya malah masuk ke tengah rumah?!'], tail: 0.4},
	// ---- RIBUT ----
	{id: 'keluar', dur: 2.2},
	{id: 'rina2', say: ['rina', 'Jefri! Sini kamu! Atap rumah saya kok dibikin kebalik begini?']},
	{id: 'jefri1', say: ['jefri', 'Lho, itu model kekinian, Bu. Airnya ngumpul di talang tengah, jadi rapi.']},
	{id: 'rina3', say: ['rina', 'Rapi apanya?! Talangnya luber, ruang tamu saya kebanjiran!']},
	{id: 'jefri2', say: ['jefri', 'Ya salah hujannya dong, Bu. Kegedean!']},
	{id: 'rina4', say: ['rina', 'Kamu tuh ngeyel banget ya! Bongkar sekarang juga!']},
	{id: 'jefri3', say: ['jefri', 'Nggak bisa! Saya udah sepuluh tahun jadi tukang, Ibu jangan ngajarin saya!']},
	{id: 'ribut', dur: 4.2},
	// ---- POLISI ----
	{id: 'sirene', dur: 4.4},
	{id: 'bambang1', say: ['bambang', 'Sudah, sudah! Ada apa ini ribut-ribut? Warga sampai terganggu semua!']},
	{id: 'rina5', say: ['rina', 'Pak, tukang saya bikin atap kebalik! Rumah saya jadi bocor!']},
	{id: 'joko1', say: ['joko', 'Coba saya lihat dulu, Bu.'], tail: 0.6},
	{id: 'joko2', say: ['joko', 'Bener, Pak. Atap itu harusnya miring ke kanan dan ke kiri, biar air hujan langsung dibuang keluar.'], tail: 0.5},
	{id: 'joko3', say: ['joko', 'Kalau ditampung di tengah begini, talangnya pasti luber. Airnya masuk ke plafon, jatuh ke dalam rumah.'], tail: 0.5},
	{id: 'jefri4', say: ['jefri', 'Bapak siapa sih? Jangan ikut campur!']},
	{id: 'joko4', say: ['joko', 'Saya tukang juga, Mas. Udah tiga puluh tahun.'], tail: 0.5},
	{id: 'bambang2', say: ['bambang', 'Jefri, kerjaanmu merugikan orang. Kamu ikut saya ke kantor sekarang.']},
	{id: 'jefri5', say: ['jefri', 'Lho, Pak! Saya kan cuma kerja, Pak!']},
	{id: 'tangkap', dur: 4.2},
	{id: 'pergi', dur: 5.6},
	// ---- BANGUN ----
	{id: 'rina6', say: ['rina', 'Pak Joko, tolong benerin rumah saya ya, Pak.']},
	{id: 'joko5', say: ['joko', 'Siap, Bu. Sekalian kita bikin lebih bagus.'], tail: 0.4},
	{id: 'bongkar', dur: 3.4},
	{id: 'kartu', dur: 1.8},
	{id: 'bangun', dur: 4.6},
	{id: 'reveal', dur: 2.6},
	// ---- LAMAR ----
	{id: 'rina7', say: ['rina', 'Masya Allah! Rumah saya jadi dua lantai, ada kanopinya lagi!']},
	{id: 'rinaT', say: ['rina', 'Makasih banyak ya, Pak Joko! Ihh, gemes deh, kerjaan Bapak rapi banget!']},
	{id: 'jokoT', say: ['joko', 'Hehe, sama-sama, Bu. Udah tugas saya.']},
	{id: 'rinaP', say: ['rina', 'Udah jago, jujur, sabar... ganteng lagi. Jarang lho ada tukang kayak Bapak.'], tail: 0.3},
	{id: 'jokoP', say: ['joko', 'Aduh, Ibu bisa aja...'], tail: 0.5},
	{id: 'rina8', say: ['rina', 'Pak Joko... Bapak mau nggak nikah sama saya?'], tail: 0.4},
	{id: 'kaget', dur: 1.5},
	{id: 'bayang', dur: 3.2},
	{id: 'joko6', say: ['joko', 'Aduh, maaf, Bu... Saya sudah punya istri dan anak di rumah.'], tail: 0.4},
	{id: 'rina9', say: ['rina', 'Yaah... Ya sudah deh, Pak. Makasih, ya!']},
	{id: 'tamat', dur: 2.6},
	// ---- AJAKAN ----
	{
		id: 'cta',
		say: ['narator', 'Biar nggak ketemu tukang ngeyel kayak Jefri, cari tukang yang terpercaya di caritukang.co. Cek review-nya dulu sebelum memesan yaa.'],
		vo: 'Biar nggak ketemu tukang ngeyel kayak Jefri, cari tukang yang terpercaya di caritukang dot ko. Cek review-nya dulu sebelum memesan yaa.',
		tail: 0.8,
	},
];

/** Real take lengths (seconds) per line id, once the VO exists. Empty = estimates. */
export const VO_LEN: Partial<Record<string, number>> = VO_TAKE_LEN;

export type Beat = {id: string; t0: number; t1: number; say?: {spk: Spk; text: string; s0: number; s1: number}};

const words = (s: string) => s.split(/\s+/).filter(Boolean);

export const BEATS: Beat[] = (() => {
	let t = 0;
	return DEFS.map((d) => {
		if (!d.say) {
			const b: Beat = {id: d.id, t0: t, t1: t + d.dur!};
			t = b.t1;
			return b;
		}
		const lead = d.lead ?? 0.15;
		const len = VO_LEN[d.id] ?? 0.3 + words(d.vo ?? d.say[1]).length / EST_WPS;
		const b: Beat = {id: d.id, t0: t, t1: t + lead + len + (d.tail ?? 0.3), say: {spk: d.say[0], text: d.say[1], s0: t + lead, s1: t + lead + len}};
		t = b.t1;
		return b;
	});
})();

/** The VO script per line id (what the voice reads; captions show `say`). */
export const VO_SCRIPT: Record<string, {spk: Spk; text: string}> = Object.fromEntries(DEFS.filter((d) => d.say).map((d) => [d.id, {spk: d.say![0], text: d.vo ?? d.say![1]}]));

const BY = Object.fromEntries(BEATS.map((b) => [b.id, b])) as Record<string, Beat>;
/** Beat by id. */
export const B = (id: string) => {
	const b = BY[id];
	if (!b) throw new Error(`no beat ${id}`);
	return b;
};
export const TOTAL = BEATS[BEATS.length - 1].t1;
export const DURATION = Math.round(TOTAL * FPS);

/** Acts (for scene switches). */
export const ACT = {
	hujan: [B('est').t0, B('keluar').t0],
	ribut: [B('keluar').t0, B('sirene').t0],
	polisi: [B('sirene').t0, B('rina6').t0],
	bangun: [B('rina6').t0, B('rina7').t0],
	lamar: [B('rina7').t0, B('cta').t0],
	cta: [B('cta').t0, TOTAL],
} as const;

/** The two-storey house is on the lot from the start of the 'bangun' beat on. */
export const R2_FROM = B('kartu').t0 + 0.9;

// ---------------------------------------------------------------------------
// Spoken words (estimated, evenly spread over the line until the VO is transcribed)
// ---------------------------------------------------------------------------

export type Line = {id: string; spk: Spk; text: string; s0: number; s1: number; words: {start: number; end: number; w: string}[]};
export const LINES: Line[] = BEATS.filter((b) => b.say).map((b) => {
	const s0 = b.say!.s0;
	const real = VO_WORDS[b.id];
	if (real) return {id: b.id, ...b.say!, words: real.map(([a, e, w]) => ({start: s0 + a / PACE, end: s0 + e / PACE, w}))};
	const ws = words(b.say!.text);
	const per = (b.say!.s1 - s0) / ws.length;
	return {id: b.id, ...b.say!, words: ws.map((w, i) => ({start: s0 + i * per, end: s0 + (i + 0.82) * per, w}))};
});
/** Video time a spoken word starts (first word of `id` matching `w`, case and punctuation ignored). */
export const wordAt = (id: string, w: string) => {
	const l = LINES.find((x) => x.id === id)!;
	const hit = l.words.find((x) => x.w.toLowerCase().replace(/[^a-z0-9]/g, '') === w);
	if (!hit) throw new Error(`no word ${w} in ${id}`);
	return hit.start;
};
/** The line being spoken at t (if any). */
export const lineAt = (t: number) => LINES.find((l) => t >= l.s0 && t < l.s1 + 0.05);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export const IOC = Easing.inOut(Easing.cubic);
export const LIN = (x: number) => x;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 → 1 between a and b (eased). */
export const ramp = (t: number, a: number, b: number, ease: (x: number) => number = IOC) => ease(clamp01((t - a) / (b - a)));
/** Up a→b, hold, down c→d. */
export const win = (t: number, a: number, b: number, c: number, d: number) => Math.min(ramp(t, a, b), 1 - ramp(t, c, d));
export const inB = (t: number, id: string) => t >= B(id).t0 && t < B(id).t1;
/** Progress 0..1 through a beat. */
export const prog = (t: number, id: string) => clamp01((t - B(id).t0) / (B(id).t1 - B(id).t0));

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

export const EV = {
	/** rain: heavy through the hook, stops while Bu Rina walks out */
	rainOff: [B('keluar').t0 + 0.2, B('keluar').t0 + 1.6],
	/** talang fills during 'flow', brim-full from 'luber' */
	talang: [B('flow').t0 + 0.4, B('luber').t0 + 0.4],
	/** water through the plafon into the living room */
	bocor: wordAt('luber', 'tumpah') - 0.3,
	/** crowd: people arrive one by one from the first shouting on */
	crowd: [B('rina3').t0, B('ribut').t1 - 0.6],
	/** police car: arrives during 'sirene' */
	carIn: [B('sirene').t0 + 0.2, B('sirene').t0 + 3.4],
	/** Pak Joko walks in from up the road */
	jokoIn: [B('sirene').t0 + 1.2, B('bambang1').t1],
	/** Pak Bambang gets out of the car */
	bambangOut: B('sirene').t0 + 3.6,
	/** the roof explanation overlays */
	benar: [B('joko2').t0 + 0.6, B('joko2').t1],
	salah: [B('joko3').t0 + 0.2, B('joko3').t1],
	/** arrest: walk to the car, in, door shut */
	walk: [B('tangkap').t0 + 0.3, B('tangkap').t0 + 2.9],
	masuk: B('tangkap').t0 + 3.0,
	/** the car leaves: K-turn then off down the road */
	carOut: [B('pergi').t0 + 0.1, B('pergi').t0 + 5.0],
	/** the old roof comes down */
	bongkar: [B('bongkar').t0 + 0.2, B('bongkar').t1],
	/** two-storey house assembles (plan cut 1 → 0) */
	bangun: [B('bangun').t0, B('bangun').t1 - 0.3],
	/** Pak Joko's thought bubble */
	bubble: [B('bayang').t0 + 0.1, B('joko6').t1 - 0.2],
} as const;
