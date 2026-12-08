/**
 * Real-time layer for the full video: the VO (ElevenLabs, voice "Jonathan Wiratama") sets the pace.
 *
 * The scene is still authored on the *story* clock in story.ts (SEC / EV, 0–60.5 s). Each VO line is
 * a bit longer than the story slot it narrates, so the composition maps real time → story time with a
 * piecewise-linear warp whose anchors pin story events to the spoken word (jolt on "miring", cage
 * drop on "decking", pour on "dicor", …). Captions and SFX live on the real clock, timed from the
 * Scribe word timestamps of the chosen takes (public/cakar-ayam/vo/*.mp3).
 */
import {type Chunk} from './kit/QuickCaptions';
import {FPS} from './story';

/** Per-video audio lives in public/<SLUG>/vo and public/<SLUG>/vo-fast; sfx/ and caritukang-screen.mp4 are shared. */
export const SLUG = 'cakar-ayam';

/** [real seconds, story seconds] — strictly increasing in both. */
const WARP: [number, number][] = [
	// hook + MASALAH #1
	[0, 0],
	[1.25, 1.0], // jolt on "miring"
	[4.6, 3.7],
	[7.8, 5.6], // soil bulges on "tanah lunak"
	[9.05, 6.8], // creep on "rumahnya pelan-pelan turun"
	[11.5, 9.8],
	// SOLUSI #1
	[12.2, 10.5], // rewind
	[12.9, 10.8], // footings rise on "cakar ayam"
	[16.5, 12.6], // load spreads on "beban jadi menyebar"
	[17.7, 13.8],
	[18.6, 15.6],
	// MASALAH #2
	[23.3, 19.6],
	// SOLUSI #2
	[26.4, 23.2], // digging under "gali sampai tanah keras, biasanya"
	[28.9, 23.9], // tape under "satu sampai satu setengah meter"
	[31.5, 25.6],
	// MASALAH #3
	[33.4, 26.8], // rust on "karatan"
	[34.5, 28.0], // swell on "mengembang"
	[36.1, 28.9], // crack on "retak"
	[37.2, 30.4],
	// SOLUSI #3
	[38.3, 31.1], // sand on "pasir"
	[39.0, 32.0], // lantai kerja
	[40.3, 33.0], // decking on "besinya diganjal"
	[41.3, 33.9], // cage drops on "beton decking"
	[42.2, 34.8], // 5 cm marker on "lima senti"
	[43.8, 36.4],
	// MASALAH #4
	[45.4, 36.8], // stek tilts on "miring"
	[46.8, 38.4], // ghost pour on "dicor"
	[49.5, 41.0],
	// SOLUSI #4
	[50.5, 41.2], // strings on "benang as"
	[51.5, 42.6], // plumb bob on "unting-unting"
	[52.5, 43.5], // straighten on "kunci"
	[53.3, 44.2], // skur on "kayu penyangga"
	[55.0, 45.5], // pour on "dicor"
	[56.8, 47.5],
	[57.3, 48.0],
	// rangkuman, ajakan, back to the first shot
	[61.8, 52.0],
	[69.6, 58.5],
	[71.6, 60.5],
];

export const REAL_TOTAL = WARP[WARP.length - 1][0];
export const DURATION = Math.round(REAL_TOTAL * FPS);
/** Fast cut (~63 s): everything, VO included, plays this much faster. */
export const FAST_TARGET = 63;
export const FAST_SPEED = REAL_TOTAL / FAST_TARGET;
export const FAST_DURATION = Math.round(FAST_TARGET * FPS);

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

/** VO lines: file in public/vo, start on the real clock. */
export const VO: {file: string; at: number}[] = [
	{file: '01-hook', at: 0.2},
	{file: '02-m1', at: 4.7},
	{file: '03-s1', at: 11.7},
	{file: '04-m2', at: 18.8},
	{file: '05-s2', at: 23.45},
	{file: '06-m3', at: 31.65},
	{file: '07-s3', at: 37.35},
	{file: '08-m4', at: 43.95},
	{file: '09-s4', at: 49.65},
	{file: '10-recap', at: 57.45},
	{file: '11-cta', at: 61.95},
];

/** SFX cues on the real clock (public/sfx, peak-normalised to −1 dBFS). */
export const SFX: {file: string; at: number; vol: number}[] = [
	{file: 'slump', at: 1.2, vol: 0.85},
	{file: 'creak', at: 9.0, vol: 0.55},
	{file: 'rewind', at: 11.45, vol: 0.6},
	{file: 'pop', at: 12.9, vol: 0.5},
	{file: 'pop', at: 13.5, vol: 0.45},
	{file: 'creak', at: 19.4, vol: 0.45},
	{file: 'shovel', at: 23.64, vol: 0.6},
	{file: 'shovel', at: 24.42, vol: 0.6},
	{file: 'shovel', at: 25.19, vol: 0.6},
	{file: 'shovel', at: 25.97, vol: 0.6},
	{file: 'drip', at: 32.1, vol: 0.5},
	{file: 'crack', at: 35.95, vol: 0.7},
	{file: 'sand', at: 38.3, vol: 0.55},
	{file: 'pop', at: 40.3, vol: 0.45},
	{file: 'clank', at: 41.85, vol: 0.5},
	{file: 'creak', at: 45.35, vol: 0.3},
	{file: 'buzz', at: 47.6, vol: 0.4},
	{file: 'twang', at: 50.5, vol: 0.6},
	{file: 'ting', at: 52.35, vol: 0.5},
	{file: 'hammer', at: 53.3, vol: 0.6},
	{file: 'pour', at: 55.0, vol: 0.55},
	{file: 'pour', at: 56.1, vol: 0.4},
	...[0, 1, 2, 3].map((i) => ({file: 'ding', at: realT(48.25 + i * 0.32), vol: 0.28})),
	{file: 'swoosh', at: 61.75, vol: 0.45},
	{file: 'pop', at: 65.3, vol: 0.4},
	{file: 'swoosh', at: 69.6, vol: 0.3},
];

/** caritukang.co tag pulses while the VO says "caritukang titik ko". */
export const BRAND_PULSE: [number, number] = [65.2, 66.6];

/** Captions on the real clock, one chunk per spoken beat (Scribe word starts). */
const LEAD = 0.05;
const RAW: Chunk[] = [
	// hook
	{t: 0.36, text: 'Rumah bisa'},
	{t: 1.24, text: 'MIRING', key: 'red'},
	{t: 1.68, text: 'kayak gini'},
	{t: 2.68, text: 'kalau pondasinya'},
	{t: 3.72, text: 'ASAL', key: 'red', end: 4.6},
	// MASALAH #1
	{t: 4.7, text: 'Beratnya'},
	{t: 5.34, text: 'PULUHAN TON', key: 'yellow', end: 6.6},
	{t: 6.86, text: 'Kalau cuma ditaruh'},
	{t: 7.78, text: 'di tanah'},
	{t: 8.22, text: 'LUNAK', key: 'yellow', end: 9.0},
	{t: 9.06, text: 'rumahnya'},
	{t: 9.66, text: 'pelan-pelan'},
	{t: 10.22, text: 'TURUN', key: 'red', end: 11.4},
	// SOLUSI #1
	{t: 11.78, text: 'Solusinya'},
	{t: 12.9, text: 'CAKAR AYAM', key: 'yellow'},
	{t: 13.74, text: 'di tiap titik kolom'},
	{t: 15.14, text: 'Telapaknya lebar'},
	{t: 16.5, text: 'beban jadi'},
	{t: 17.22, text: 'MENYEBAR', key: 'green', end: 18.5},
	// MASALAH #2
	{t: 18.8, text: 'Tapi kalau galiannya'},
	{t: 20.12, text: 'DANGKAL', key: 'red'},
	{t: 21.08, text: 'pondasinya'},
	{t: 21.72, text: 'tetap ikut'},
	{t: 22.28, text: 'TURUN', key: 'red', end: 23.2},
	// SOLUSI #2
	{t: 23.45, text: 'Gali sampai'},
	{t: 24.25, text: 'TANAH KERAS', key: 'green'},
	{t: 25.37, text: 'biasanya'},
	{t: 26.01, text: '±1–1,5 meter', key: 'yellow'},
	{t: 29.05, text: 'Di situ pondasinya'},
	{t: 30.57, text: 'AMAN', key: 'green', end: 31.4},
	// MASALAH #3
	{t: 31.65, text: 'Besi yang nempel'},
	{t: 32.53, text: 'ke tanah'},
	{t: 33.17, text: 'bakal'},
	{t: 33.53, text: 'KARATAN', key: 'red'},
	{t: 34.49, text: 'mengembang'},
	{t: 35.45, text: 'betonnya'},
	{t: 36.13, text: 'RETAK', key: 'red', end: 37.1},
	// SOLUSI #3
	{t: 37.35, text: 'Dasarnya dikasih'},
	{t: 38.39, text: 'PASIR', key: 'yellow'},
	{t: 38.87, text: 'dan'},
	{t: 39.07, text: 'LANTAI KERJA', key: 'yellow'},
	{t: 40.31, text: 'besinya diganjal'},
	{t: 41.47, text: 'BETON DECKING', key: 'yellow'},
	{t: 42.23, text: '5 senti', key: 'green', end: 43.7},
	// MASALAH #4
	{t: 43.95, text: 'Tapi kalau besi kolomnya'},
	{t: 45.55, text: 'MIRING', key: 'red'},
	{t: 46.07, text: 'terus langsung dicor'},
	{t: 47.67, text: 'kolomnya ikut *MIRING*', key: 'red', end: 49.4},
	// SOLUSI #4
	{t: 49.65, text: 'Cek dulu pakai'},
	{t: 50.53, text: 'BENANG AS', key: 'yellow'},
	{t: 51.25, text: 'dan'},
	{t: 51.49, text: 'UNTING-UNTING', key: 'yellow'},
	{t: 52.53, text: 'kunci pakai'},
	{t: 53.33, text: 'KAYU PENYANGGA', key: 'yellow'},
	{t: 54.65, text: 'baru'},
	{t: 55.01, text: 'DICOR', key: 'green', end: 57.2},
	// rangkuman
	{t: 57.45, text: 'Empat hal kecil'},
	{t: 58.85, text: 'tapi nentuin'},
	{t: 59.77, text: 'rumahmu'},
	{t: 60.25, text: 'KUAT', key: 'green'},
	{t: 60.65, text: 'atau nggak', end: 61.7},
	// ajakan
	{t: 62.11, text: 'Butuh tukang'},
	{t: 62.75, text: 'yang ngerti'},
	{t: 63.19, text: 'cara yang bener?'},
	{t: 64.43, text: 'Cari aja di'},
	{t: 65.31, text: 'caritukang.co', key: 'yellow'},
	{t: 66.75, text: 'Cek review-nya dulu'},
	{t: 67.87, text: 'sebelum memesan yaa', end: 69.5},
];
export const CAPTIONS: Chunk[] = RAW.map((c) => ({...c, t: Math.max(0, c.t - LEAD)}));
