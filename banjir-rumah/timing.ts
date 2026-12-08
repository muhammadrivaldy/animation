/**
 * Real-time layer: the VO (ElevenLabs, voice "Jonathan Wiratama", take A of every line) sets the pace.
 *
 * The scene is authored on the *story* clock in story.ts (SEC / EV, 0–105 s). Every section gets as much
 * real time as its VO line needs (lead-in + spoken length + a breath), and a piecewise-linear warp maps
 * real → story time. Its anchors pin story events to the spoken word (burst on "siap", road rises on
 * "ditinggikan", stamper on "dipadatkan", …). Captions, SFX and the brand pulse live on the real clock,
 * timed from the Scribe word starts of the takes in ./vo (see LINES and the word offsets below).
 */
import {type Chunk} from './kit/QuickCaptions';
import {EV, FPS, SEC} from './story';

type VoSec = Exclude<keyof typeof SEC, 'back'>;
const VO_SECS: VoSec[] = ['hook', 'm1', 's1', 'm2', 's2', 'm3', 's3', 'bridge', 'm4', 's4', 'm5', 's5', 'm6', 's6', 'm7', 's7', 'recap', 'cta'];

/** Per line: spoken length (Scribe end of the last word) and the breath kept after it before the cut. */
const LINES: Record<VoSec, {dur: number; tail: number}> = {
	hook: {dur: 3.84, tail: 0.35},
	m1: {dur: 6.64, tail: 0.4},
	s1: {dur: 6.48, tail: 0.5},
	m2: {dur: 5.44, tail: 0.4},
	s2: {dur: 6.96, tail: 0.85}, // lantai kerja + cor play after "stamper"
	m3: {dur: 5.52, tail: 0.4},
	s3: {dur: 6.8, tail: 0.6}, // water runs into the open got
	bridge: {dur: 3.28, tail: 0.35},
	m4: {dur: 5.12, tail: 0.4},
	s4: {dur: 6.96, tail: 0.5},
	m5: {dur: 3.76, tail: 0.4},
	s5: {dur: 5.28, tail: 0.5},
	m6: {dur: 4.4, tail: 0.45},
	s6: {dur: 6.08, tail: 0.5},
	m7: {dur: 4.4, tail: 0.45},
	s7: {dur: 5.6, tail: 0.5},
	recap: {dur: 3.92, tail: 0.9}, // last recap card settles
	cta: {dur: 7.36, tail: 1.0}, // phone holds on the screen recording
};
const LEAD_IN = 0.15; // VO starts this long after its section's cut (hook: 0.2)
const BACK_LEN = 2.0; // camera glides back to the first shot

/** Real start of every section, and where each VO line starts. */
const R = {} as Record<keyof typeof SEC, number>;
const AT = {} as Record<VoSec, number>;
{
	let r = 0;
	for (const s of VO_SECS) {
		R[s] = r;
		AT[s] = r + (s === 'hook' ? 0.2 : LEAD_IN);
		r = AT[s] + LINES[s].dur + LINES[s].tail;
	}
	R.back = r;
}
export const REAL_TOTAL = R.back + BACK_LEN;
/** Real time of a word: section + Scribe start of the word inside that section's take. */
const w = (s: VoSec, word: number) => AT[s] + word;

/** [section, word start in its take, story second] — a story event lands on that spoken word. */
const ANCHORS: [VoSec, number, number][] = [
	['hook', 0.08, EV.freeze[0]], // rain freezes on "Bukan"
	['hook', 3.2, EV.burst], // water bursts in on "siap"
	['m1', 1.52, EV.m1Mark], // "sejajar"
	['m1', 4.12, EV.roadRise[0][0]], // "ditinggikan"
	['m1', 5.28, EV.m1Flow[0]], // "air langsung masuk"
	['s1', 0.85, EV.rewind[1]],
	['s1', 1.2, EV.hose[0]], // "patok"
	['s1', 2.48, EV.hoseLevel[0]], // "jalan"
	['s1', 3.05, EV.peil[0]], // after "jalan"
	['s1', 3.68, EV.lift[0]], // "tiga puluh"
	['s1', 5.28, EV.lift[1]], // "senti"
	['m2', 2.2, EV.dump[1]], // "ditumpuk"
	['m2', 3.4, EV.m2Sink[0]], // "turun"
	['m2', 4.8, EV.m2Sink[1]], // "retak"
	['s2', 0.48, EV.layers[0][0]], // "lapis"
	['s2', 1.24, EV.layers[1][0]], // "lapis"
	['s2', 2.56, EV.s2Tape[0]], // "dua puluh senti"
	['s2', 3.84, EV.spray[0]], // "disiram"
	['s2', 5.28, EV.stamp[0]], // "dipadatkan"
	['s2', 6.96, EV.stamp[1]],
	['m3', 0.48, EV.m3Slope], // "miring"
	['m3', 2.32, EV.cover[0]], // "ditutup cor"
	['m3', 3.68, EV.m3Pool[0]], // "air muter"
	['s3', 0.84, EV.reslope[0]], // "miring ke got"
	['s3', 1.92, EV.reslope[1]],
	['s3', 4.6, EV.bubble[1]],
	['s3', 5.2, EV.grate[0]], // "Got tetap"
	['s3', 5.92, EV.s3Drain[0]], // "terbuka"
	['m4', 1.88, EV.m4Pool[0]], // "air hujan"
	['m4', 5.12, EV.m4Pool[1]],
	['s4', 0.3, EV.dig[0]], // "sumur"
	['s4', 1.76, EV.rings[1]],
	['s4', 2.64, EV.biopori[0]], // "biopori"
	['s4', 4.16, EV.s4Tape[0]], // "satu meter"
	['s4', 5.92, EV.soak[0]], // "masuk ke tanah"
	['m5', 2.08, EV.seep[0]], // "masuk lewat bawah pintu"
	['s5', 0.56, EV.ambang[0]], // "ambang"
	['s5', 1.36, EV.ambang[1]],
	['s5', 2.44, EV.board[0]], // "papan sekat"
	['s5', 3.12, EV.board[1]],
	['s5', 4.12, EV.boardOut[0]], // "dipasang-lepas"
	['s5', 5.5, EV.boardIn[1]],
	['m6', 1.16, EV.back[0]], // "balik"
	['m6', 2.8, EV.spurt[0]], // "floor drain"
	['s6', 0.4, EV.valve[0]], // "katup"
	['s6', 0.84, EV.push[0]], // "anti-balik"
	['s6', 2.56, EV.push[1]],
	['s6', 3.6, EV.lid[0]], // "bertutup"
	['s6', 4.48, EV.floorOk[0]], // "Nggak perlu bongkar lantai"
	['m7', 0.1, EV.m7Rise[0]],
	['m7', 2.8, EV.m7Rise[1]], // water reaches the socket on "rendah"
	['m7', 3.5, EV.spark[0]], // "korslet"
	['s7', 0.1, EV.socketUp[0]], // "Naikkan"
	['s7', 1.76, EV.s7Tape[0]], // "satu meter"
	['s7', 4.0, EV.cable[0]], // "jalur sekring"
	['s7', 4.72, EV.cable[1]],
];

/** [real seconds, story seconds] — strictly increasing in both (checked below). */
const WARP: [number, number][] = [
	...(Object.keys(SEC) as (keyof typeof SEC)[]).map((s): [number, number] => [R[s], SEC[s][0]]),
	...ANCHORS.map(([s, word, story]): [number, number] => [w(s, word), story]),
	[REAL_TOTAL, SEC.back[1]] as [number, number],
].sort((a, b) => a[0] - b[0]);
for (let i = 1; i < WARP.length; i++) {
	if (!(WARP[i][0] > WARP[i - 1][0] && WARP[i][1] > WARP[i - 1][1])) {
		throw new Error(`timing.ts: WARP not increasing at ${JSON.stringify(WARP[i - 1])} → ${JSON.stringify(WARP[i])}`);
	}
}

/**
 * PACE (locked, 1.14×): everything here is timed in VO-take seconds (Scribe word starts of the takes as
 * generated); the video plays the whole edit, VO included, this much faster. ./vo holds the takes already
 * tempo'd by PACE (audio.sh vo), so picture and voice stay in sync. One version only.
 */
export const PACE = 1.14;
export const DURATION = Math.round((REAL_TOTAL / PACE) * FPS);

const lerpTable = (x: number, from: 0 | 1) => {
	const to = 1 - from;
	if (x <= WARP[0][from]) return WARP[0][to];
	for (let i = 1; i < WARP.length; i++) {
		const a = WARP[i - 1];
		const b = WARP[i];
		if (x <= b[from]) return a[to] + ((x - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
	}
	return WARP[WARP.length - 1][to];
};
/** Real seconds → story seconds. */
export const storyT = (real: number) => lerpTable(real, 0);
/** Story seconds → real seconds. */
export const realT = (story: number) => lerpTable(story, 1);

/** VO lines: file in ./vo (bundled via vo.ts), start on the real clock. */
export const VO: {file: string; at: number}[] = VO_SECS.map((s, i) => ({file: `${String(i + 1).padStart(2, '0')}-${s}`, at: AT[s]}));

/**
 * Rain bed gain (public/sfx/rain-bed.mp3: 136 s, no loop, levelled to −20 LUFS). 0.16 puts the rain about
 * 21 dB under the VO, steady wherever it rains; quieter only where the picture is nearly dry (rainK < 0.6).
 */
export const RAIN_VOL = 0.16;

/** One-shot SFX on the real clock (public/sfx, peak-normalised to −1 dBFS), cued from story events. */
const cue = (file: string, story: number, vol: number) => ({file, at: realT(story), vol});
export const SFX: {file: string; at: number; vol: number}[] = [
	// hook: rain stops dead, then the water bursts in with a thud
	cue('rush', EV.burst, 0.32), // was 0.8: the gush buried the VO
	cue('slump', EV.burst, 0.45),
	// M1: road re-cast twice, water runs in
	cue('pour', EV.roadRise[0][0], 0.45),
	cue('pour', EV.roadRise[1][0], 0.4),
	cue('rush', EV.m1Flow[0], 0.2),
	// S1
	{file: 'rewind', at: R.s1 - 0.05, vol: 0.6},
	cue('pop', EV.hose[0], 0.45),
	cue('pop', EV.peil[0], 0.45),
	cue('ting', EV.s1Tape[0], 0.4),
	// M2
	cue('sand', EV.dump[0], 0.3),
	cue('slump', EV.m2Sink[0], 0.65),
	cue('crack', EV.m2Sink[1] - 0.15, 0.7),
	// S2
	cue('sand', EV.layers[0][0], 0.3),
	cue('sand', EV.layers[1][0], 0.28),
	cue('drip', EV.spray[0], 0.45),
	cue('stamper', EV.stamp[0], 0.6),
	cue('pour', EV.cor[0], 0.4),
	// M3
	cue('clank', EV.cover[0], 0.45),
	cue('rush', EV.m3Pool[0], 0.2),
	cue('buzz', EV.m3Pool[0] + 0.8, 0.35),
	// S3
	cue('pop', EV.reslope[0], 0.4),
	cue('ting', EV.bubble[1] - 0.1, 0.4),
	cue('clank', EV.grate[0], 0.45),
	cue('rush', EV.s3Drain[0], 0.18),
	// bridge
	{file: 'swoosh', at: R.bridge, vol: 0.45},
	// M4
	cue('drip', EV.m4Pool[0], 0.45),
	cue('buzz', EV.m4Pool[1] - 0.4, 0.35),
	// S4
	cue('shovel', EV.dig[0], 0.6),
	cue('shovel', EV.dig[0] + 0.45, 0.55),
	cue('clank', EV.rings[0], 0.5),
	cue('shovel', EV.biopori[0], 0.5),
	cue('ting', EV.s4Tape[0], 0.4),
	cue('drip', EV.soak[0], 0.45),
	// M5
	cue('rush', EV.m5Rise[0], 0.18),
	cue('drip', EV.seep[0], 0.5),
	// S5
	cue('pop', EV.ambang[0], 0.45),
	cue('clank', EV.board[1] - 0.1, 0.55),
	cue('swoosh', EV.boardOut[0], 0.3),
	cue('clank', EV.boardIn[1] - 0.1, 0.5),
	// M6
	cue('gurgle', EV.back[0], 0.7),
	cue('rush', EV.spurt[0], 0.22),
	// S6
	cue('pop', EV.valve[0], 0.45),
	cue('valve', EV.push[0] + 0.3, 0.7),
	cue('ting', EV.lid[0] + 0.2, 0.45),
	cue('ding', EV.floorOk[0], 0.35),
	// M7
	cue('spark', EV.spark[0], 0.5),
	cue('buzz', EV.spark[0] + 0.5, 0.35),
	// S7
	cue('pop', EV.socketUp[0], 0.45),
	cue('ting', EV.s7Tape[0], 0.4),
	cue('ding', EV.cable[1], 0.4),
	// recap: one soft ding per card (RecapCards: win[0] + 0.25 + i·0.32)
	...[0, 1, 2, 3, 4, 5, 6].map((i) => cue('ding', SEC.recap[0] + 0.25 + i * 0.32, 0.26)),
	// ajakan + back to the first shot
	{file: 'swoosh', at: R.cta, vol: 0.45},
	{file: 'pop', at: w('cta', 3.32), vol: 0.4},
	{file: 'swoosh', at: R.back, vol: 0.3},
];

/** caritukang.co tag pulses while the VO says "caritukang titik ko". */
export const BRAND_PULSE: [number, number] = [w('cta', 3.32), w('cta', 4.72)];

/** Captions: [section, Scribe start of the chunk's first word, text, key?]. */
type Raw = [VoSec, number, string, Chunk['key']?];
const RAW: Raw[] = [
	['hook', 0.08, 'Bukan hujannya'],
	['hook', 1.12, 'yang salah'],
	['hook', 2.16, 'Rumahnya'],
	['hook', 2.88, 'yang *NGGAK SIAP*', 'red'],
	['m1', 0, 'Mau bangun?'],
	['m1', 1.12, 'Lantai'],
	['m1', 1.52, 'SEJAJAR JALAN', 'red'],
	['m1', 2.24, 'itu bahaya'],
	['m1', 3.76, 'Jalan'],
	['m1', 4.12, 'DITINGGIKAN', 'yellow'],
	['m1', 5.28, 'air langsung masuk', 'red'],
	['s1', 0.08, 'Solusinya'],
	['s1', 1.2, 'patok tinggi lantai'],
	['s1', 2.24, 'DARI JALAN', 'green'],
	['s1', 3.2, 'sekitar'],
	['s1', 3.68, '30–50 senti', 'yellow'],
	['s1', 5.64, 'di atasnya'],
	['m2', 0, 'Tapi kalau urugannya'],
	['m2', 1.44, 'CUMA DITUMPUK', 'red'],
	['m2', 2.76, 'lantainya turun'],
	['m2', 3.92, 'dan keramiknya'],
	['m2', 4.8, 'RETAK', 'red'],
	['s2', 0, 'Urug'],
	['s2', 0.48, 'LAPIS DEMI LAPIS', 'green'],
	['s2', 2.08, 'sekitar'],
	['s2', 2.56, '20 senti', 'yellow'],
	['s2', 3.84, 'disiram'],
	['s2', 4.88, 'lalu *DIPADATKAN*', 'green'],
	['s2', 5.92, 'pakai stamper'],
	['m3', 0, 'Halaman'],
	['m3', 0.48, 'MIRING KE RUMAH', 'red'],
	['m3', 1.92, 'got'],
	['m3', 2.32, 'DITUTUP COR', 'red'],
	['m3', 3.68, 'air muter'],
	['m3', 4.48, 'ke teras'],
	['s3', 0, 'Bikin halaman'],
	['s3', 0.84, 'MIRING KE GOT', 'green'],
	['s3', 2.0, 'sekitar'],
	['s3', 2.56, '1–2 senti per meter', 'yellow'],
	['s3', 5.2, 'Got tetap'],
	['s3', 5.92, 'TERBUKA', 'green'],
	['bridge', 0, 'Rumahmu'],
	['bridge', 0.56, 'UDAH JADI?', 'yellow'],
	['bridge', 1.6, 'Masih ada caranya'],
	['m4', 0, 'Halaman full dicor'],
	['m4', 1.88, 'air hujan'],
	['m4', 2.44, 'NGGAK MERESAP', 'red'],
	['m4', 3.72, 'ngumpul'],
	['m4', 4.16, 'di teras', 'red'],
	['s4', 0, 'Bikin'],
	['s4', 0.48, 'SUMUR RESAPAN', 'green'],
	['s4', 1.76, 'atau lubang'],
	['s4', 2.64, 'BIOPORI', 'green'],
	['s4', 3.28, 'sedalam'],
	['s4', 3.76, '±1 meter', 'yellow'],
	['s4', 5.28, 'biar air'],
	['s4', 5.92, 'masuk ke tanah'],
	['m5', 0, 'Genangan dari jalan'],
	['m5', 1.36, 'tetap bisa masuk'],
	['m5', 2.48, 'lewat *BAWAH PINTU*', 'red'],
	['s5', 0, 'Tinggikan'],
	['s5', 0.56, 'AMBANG PINTU', 'green'],
	['s5', 1.6, 'dan siapin'],
	['s5', 2.44, 'PAPAN SEKAT BANJIR', 'green'],
	['s5', 3.6, 'yang bisa'],
	['s5', 4.12, 'dipasang-lepas'],
	['m6', 0, 'Air got'],
	['m6', 0.6, 'juga bisa'],
	['m6', 1.16, 'BALIK', 'red'],
	['m6', 1.92, 'naik lewat'],
	['m6', 2.8, 'FLOOR DRAIN', 'red'],
	['m6', 3.44, 'kamar mandi'],
	['s6', 0, 'Pasang'],
	['s6', 0.4, 'KATUP ANTI-BALIK', 'green'],
	['s6', 1.4, 'di pipa buangan'],
	['s6', 2.64, 'dan floor drain'],
	['s6', 3.6, 'BERTUTUP', 'green'],
	['s6', 4.48, 'Nggak perlu'],
	['s6', 4.96, 'bongkar lantai'],
	['m7', 0, 'Kalau air'],
	['m7', 0.64, 'sempat masuk'],
	['m7', 1.84, 'stop kontak'],
	['m7', 2.64, 'yang *RENDAH*', 'red'],
	['m7', 3.28, 'bisa *KORSLET*', 'red'],
	['s7', 0, 'Naikkan'],
	['s7', 0.48, 'STOP KONTAK', 'green'],
	['s7', 1.28, 'sekitar'],
	['s7', 1.76, '±1 meter', 'yellow'],
	['s7', 2.4, 'dari lantai'],
	['s7', 3.6, 'pakai jalur'],
	['s7', 4.32, 'SEKRING TERPISAH', 'green'],
	['recap', 0, 'Tujuh hal kecil'],
	['recap', 1.28, 'tapi nentuin'],
	['recap', 2.16, 'rumahmu'],
	['recap', 2.72, 'AMAN', 'green'],
	['recap', 3.12, 'atau nggak'],
	['cta', 0.16, 'Butuh tukang'],
	['cta', 0.8, 'yang ngerti'],
	['cta', 1.16, 'cara yang bener?'],
	['cta', 2.48, 'Cari aja di'],
	['cta', 3.32, 'caritukang.co', 'yellow'],
	['cta', 4.96, 'Cek review-nya dulu'],
	['cta', 6.08, 'sebelum memesan yaa'],
];
const LEAD = 0.05; // captions land a hair before the word
/** Last chunk of a line stays up a beat after the voice, never past the next cut. */
const lineEnd = (s: VoSec) => {
	const next = s === 'cta' ? R.back : R[VO_SECS[VO_SECS.indexOf(s) + 1]];
	return Math.min(AT[s] + LINES[s].dur + 0.3, next - 0.08);
};
export const CAPTIONS: Chunk[] = RAW.map(([s, word, text, key], i) => {
	const last = i === RAW.length - 1 || RAW[i + 1][0] !== s;
	return {t: Math.max(0, w(s, word) - LEAD), text, key, end: last ? lineEnd(s) : undefined};
});
