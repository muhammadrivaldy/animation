/**
 * Real-time layer: the VO (ElevenLabs, voice "Jonathan Wiratama", take A of every line) sets the pace.
 *
 * The scene is authored on the *story* clock in story.ts (SEC / EV, 0–86.5 s). Every section gets as much
 * real time as its VO line needs (lead-in + spoken length + a breath), and a piecewise-linear warp maps
 * real → story time. Its anchors pin story events to the spoken word (crack on "roboh", lean on "miring",
 * snap on "patahnya", strike on "petir", …). Captions, SFX and the brand pulse live on the real clock,
 * timed from the Scribe word starts of the takes in ./vo.
 */
import {type Chunk} from './kit/QuickCaptions';
import {EV, FPS, SEC} from './story';

type VoSec = Exclude<keyof typeof SEC, 'back'>;
const VO_SECS: VoSec[] = ['hook', 'm1', 's1', 'm2', 's2', 'm3', 's3', 'm4', 's4', 'm5', 's5', 'recap', 'cta'];

/** Per line: spoken length (Scribe end of the last word) and the breath kept after it before the cut. */
const LINES: Record<VoSec, {dur: number; tail: number}> = {
	hook: {dur: 4.4, tail: 0.4},
	m1: {dur: 6.48, tail: 0.5},
	s1: {dur: 7.84, tail: 1.2}, // mat, stek, pour and the tower rising back play after "meter"
	m2: {dur: 5.6, tail: 0.45},
	s2: {dur: 7.12, tail: 0.5},
	m3: {dur: 6.32, tail: 0.45},
	s3: {dur: 7.12, tail: 0.9}, // lifts 2 and 3 go up after "vibrator"
	m4: {dur: 5.44, tail: 0.45},
	s4: {dur: 6.8, tail: 0.6},
	m5: {dur: 6.8, tail: 0.5},
	s5: {dur: 5.92, tail: 1.2}, // second strike runs down to the ground rod
	recap: {dur: 4.24, tail: 0.9}, // last recap card settles
	cta: {dur: 6.64, tail: 1.0}, // phone holds on the screen recording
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
	['hook', 1.28, EV.jolt], // "roboh"
	['m1', 1.72, EV.m1Press[0]], // "kena angin terus"
	['m1', 4.2, EV.m1Pad[0]], // "dangkal"
	['m1', 5.3, EV.m1Lean[0]], // "lama-lama miring"
	['s1', 0.85, EV.rewind[1]],
	['s1', 1.12, EV.digSteps[0]], // "pondasi sendiri"
	['s1', 3.92, EV.digSteps[3]], // "sampai tanah keras"
	['s1', 4.56, EV.tape[0]], // "keras"
	['s1', 6.16, EV.tape[1]], // "satu setengah sampai dua meter"
	['m2', 0.6, EV.laps[0]], // "disambung pendek"
	['m2', 2.16, EV.laps[1]], // "titik"
	['m2', 3.2, EV.gust[0]], // "angin kencang"
	['m2', 3.6, EV.bend[0]],
	['m2', 4.32, EV.snap[0]], // "patahnya"
	['s2', 0.68, EV.lapGrow[0]], // "dibikin panjang"
	['s2', 1.9, EV.lapGrow[1]],
	['s2', 2.8, EV.lapTape[0]], // "empat puluh kali diameter"
	['s2', 4.24, EV.lapTape[1]],
	['s2', 5.36, EV.stagger[0]], // "posisinya selang-seling"
	['s2', 6.4, EV.stagger[1]],
	['m3', 0.48, EV.bucket[0]], // "dicor"
	['m3', 2.6, EV.bucket[1]], // after "dipadatkan"
	['m3', 3.36, EV.strip[0]], // "betonnya"
	['m3', 3.84, EV.strip[1]], // "keropos"
	['m3', 4.88, EV.rust[0]], // "besinya karatan"
	['m3', 6.3, EV.rust[1]],
	['s3', 0.32, EV.lifts[0].fill[0]], // "bertahap"
	['s3', 1.36, EV.liftTape[0]], // "biasanya"
	['s3', 4.0, EV.liftTape[1]],
	['s3', 4.6, EV.lifts[0].vib[0]], // "tiap lapis dipadatkan"
	['s3', 6.4, EV.lifts[0].vib[1]], // "vibrator"
	['m4', 0.3, EV.wobble[0]],
	['m4', 1.6, EV.wireSnap], // wire snaps on "bisa", horn falls on "jatuh"
	['m4', 2.6, EV.hornFall[1]],
	['m4', 4.64, EV.short[0]], // "korslet"
	['m4', 5.6, EV.short[1]],
	['s4', 0.36, EV.bracket[0]], // "braket galvanis"
	['s4', 1.68, EV.bolts[0]], // "baut tembus"
	['s4', 2.96, EV.conduit[0]], // "kabelnya masuk pipa"
	['s4', 4.2, EV.conduit[1]],
	['s4', 5.5, EV.box[0]], // "kotak"
	['s4', 6.0, EV.lid[0]], // "tertutup"
	['m5', 3.04, EV.bolt1], // "petir"
	['m5', 3.7, EV.current1[1]],
	['m5', 6.0, EV.domeCrack[0]], // "retak"
	['s5', 0.48, EV.rod[0]], // "penangkal petir"
	['s5', 1.9, EV.down[0]], // "kabelnya turun"
	['s5', 2.8, EV.down[1]], // "grounding"
	['s5', 3.6, EV.ground[1]],
	['s5', 4.16, EV.apart[0]], // "pisah"
	['s5', 5.2, EV.apart[1]],
	['s5', 5.6, EV.bolt2],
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

/** Rain bed gain (public/sfx/rain-bed.mp3, levelled to −20 LUFS): about 21 dB under the VO where it rains. */
export const RAIN_VOL = 0.16;

/** One-shot SFX on the real clock (public/sfx, peak-normalised to −1 dBFS), cued from story events. */
const cue = (file: string, story: number, vol: number) => ({file, at: realT(story), vol});
export const SFX: {file: string; at: number; vol: number}[] = [
	// hook: the tower creaks, cracks at the base, the railing drops
	cue('creak', EV.jolt - 0.5, 0.4),
	cue('crack', EV.jolt, 0.5),
	cue('clank', EV.railFall[1] - 0.1, 0.35),
	// M1: wind keeps pushing, the soft side gives, it leans
	cue('creak', EV.m1Press[0], 0.3),
	cue('slump', EV.m1Ripple[0], 0.35),
	cue('creak', EV.m1Lean[0], 0.45),
	// S1
	{file: 'rewind', at: R.s1 - 0.05, vol: 0.6},
	...EV.digSteps.map((s) => cue('shovel', s, 0.5)),
	cue('ting', EV.tape[0], 0.4),
	cue('clank', EV.mat[0], 0.4),
	cue('clank', EV.stek[0], 0.35),
	cue('pour', EV.pour[0], 0.35),
	cue('sand', EV.backfill[0], 0.28),
	cue('ding', EV.rise[1] - 0.2, 0.35),
	// M2
	cue('clank', EV.laps[0], 0.35),
	cue('creak', EV.bend[0], 0.45),
	cue('twang', EV.snap[0], 0.55),
	cue('crack', EV.snap[0], 0.4),
	// S2
	cue('pop', EV.lapGrow[0], 0.45),
	cue('ting', EV.lapTape[0], 0.4),
	cue('clank', EV.stagger[0], 0.35),
	cue('ding', EV.green2[0], 0.35),
	// M3
	cue('pour', EV.bucket[0], 0.35),
	cue('pour', EV.bucket[0] + 1.1, 0.3),
	cue('clank', EV.strip[0], 0.45),
	cue('crack', EV.strip[1] - 0.2, 0.3),
	cue('drip', EV.rust[0], 0.35),
	// S3: form, pour, vibrate ×3
	...EV.lifts.map((l, i) => cue('clank', l.form[0], i ? 0.32 : 0.4)),
	...EV.lifts.map((l, i) => cue('pour', l.fill[0], i ? 0.26 : 0.32)),
	cue('ting', EV.liftTape[0], 0.4),
	cue('buzz', EV.lifts[0].vib[0], 0.35),
	cue('buzz', EV.lifts[0].vib[0] + 0.55, 0.3),
	cue('buzz', EV.lifts[1].vib[0], 0.28),
	cue('buzz', EV.lifts[2].vib[0], 0.28),
	cue('ding', EV.smooth[1] - 0.2, 0.35),
	// M4: horn wobbles on its wire, the wire snaps, the horn falls; the bare joint sparks in the rain
	cue('creak', EV.wobble[0], 0.35),
	cue('twang', EV.wireSnap, 0.55),
	cue('clank', EV.hornFall[1] - 0.05, 0.55),
	cue('slump', EV.hornFall[1] - 0.05, 0.3),
	cue('spark', EV.short[0], 0.5),
	cue('buzz', EV.short[0] + 0.4, 0.3),
	// S4
	cue('clank', EV.bracket[0], 0.45),
	cue('ting', EV.bolts[0], 0.4),
	cue('ting', EV.bolts[0] + 0.4, 0.38),
	cue('pop', EV.conduit[0], 0.4),
	cue('clank', EV.box[0], 0.35),
	cue('pop', EV.lid[0], 0.45),
	cue('ding', EV.green4[0], 0.35),
	// M5: strike on the crescent, current down the speaker cable, amp burns, concrete cracks
	cue('crack', EV.bolt1, 0.45),
	cue('slump', EV.bolt1, 0.35),
	cue('spark', EV.current1[0] + 0.2, 0.45),
	cue('buzz', EV.smoke[0] + 0.3, 0.3),
	cue('crack', EV.domeCrack[0], 0.35),
	// S5: rod up, ground rod hammered in, second strike runs safely to ground
	cue('pop', EV.rod[0], 0.45),
	cue('hammer', EV.ground[0], 0.45),
	cue('ting', EV.apart[0], 0.4),
	cue('crack', EV.bolt2, 0.45),
	cue('slump', EV.bolt2, 0.3),
	cue('ding', EV.current2[1], 0.4),
	// recap: one soft ding per card (RecapCards: win[0] + 0.25 + i·0.32)
	...[0, 1, 2, 3, 4].map((i) => cue('ding', SEC.recap[0] + 0.25 + i * 0.32, 0.26)),
	// ajakan + back to the first shot
	{file: 'swoosh', at: R.cta, vol: 0.45},
	{file: 'pop', at: w('cta', 3.12), vol: 0.4},
	{file: 'swoosh', at: R.back, vol: 0.3},
];

/** caritukang.co tag pulses while the VO says "caritukang dot ko". */
export const BRAND_PULSE: [number, number] = [w('cta', 3.12), w('cta', 4.28)];

/** Captions: [section, Scribe start of the chunk's first word, text, key?]. */
type Raw = [VoSec, number, string, Chunk['key']?];
const RAW: Raw[] = [
	['hook', 0.08, 'Menara TOA'],
	['hook', 0.96, 'bisa'],
	['hook', 1.28, 'ROBOH', 'red'],
	['hook', 1.76, 'kayak gini'],
	['hook', 2.8, 'kalau bangunnya'],
	['hook', 3.6, 'ASAL', 'red'],
	['m1', 0, 'Menara itu tinggi'],
	['m1', 1.72, 'kena angin terus'],
	['m1', 3.28, 'Kalau pondasinya'],
	['m1', 4.2, 'DANGKAL', 'red'],
	['m1', 5.16, 'lama-lama'],
	['m1', 5.64, 'MIRING', 'red'],
	['s1', 0.08, 'Solusinya'],
	['s1', 1.12, 'PONDASI SENDIRI', 'green'],
	['s1', 2.48, 'telapaknya lebar'],
	['s1', 3.92, 'sampai'],
	['s1', 4.32, 'TANAH KERAS', 'green'],
	['s1', 5.32, 'biasanya'],
	['s1', 5.92, '±1,5–2 meter', 'yellow'],
	['m2', 0, 'Besinya disambung'],
	['m2', 1.12, 'PENDEK', 'red'],
	['m2', 1.76, 'di satu titik'],
	['m2', 2.96, 'Pas angin kencang'],
	['m2', 4.32, 'PATAHNYA', 'red'],
	['m2', 4.76, 'di situ'],
	['s2', 0, 'Sambungannya dibikin'],
	['s2', 1.12, 'PANJANG', 'green'],
	['s2', 2.08, 'biasanya'],
	['s2', 2.8, '40× diameter besi', 'yellow'],
	['s2', 5.04, 'dan posisinya'],
	['s2', 6.08, 'SELANG-SELING', 'green'],
	['m3', 0, 'Kalau dicor'],
	['m3', 0.88, 'sekaligus tinggi'],
	['m3', 1.84, 'tanpa dipadatkan'],
	['m3', 3.36, 'betonnya'],
	['m3', 3.84, 'KEROPOS', 'red'],
	['m3', 4.88, 'besinya'],
	['m3', 5.4, 'KARATAN', 'red'],
	['s3', 0, 'COR BERTAHAP', 'green'],
	['s3', 1.36, 'biasanya'],
	['s3', 2.0, '±1,5–2 meter', 'yellow'],
	['s3', 4.4, 'tiap lapis'],
	['s3', 5.2, 'DIPADATKAN', 'green'],
	['s3', 5.92, 'pakai vibrator'],
	['m4', 0, 'TOA yang'],
	['m4', 0.56, 'diikat'],
	['m4', 1.0, 'KAWAT', 'red'],
	['m4', 1.48, 'bisa'],
	['m4', 1.76, 'JATUH', 'red'],
	['m4', 2.8, 'Kabelnya'],
	['m4', 3.44, 'kena hujan'],
	['m4', 4.64, 'KORSLET', 'red'],
	['s4', 0, 'Pakai'],
	['s4', 0.36, 'BRAKET GALVANIS', 'green'],
	['s4', 1.68, 'baut tembus'],
	['s4', 2.96, 'Kabelnya masuk'],
	['s4', 3.92, 'PIPA', 'green'],
	['s4', 4.72, 'sambungannya di'],
	['s4', 5.68, 'KOTAK TERTUTUP', 'green'],
	['m5', 0, 'Menara itu'],
	['m5', 0.88, 'paling tinggi'],
	['m5', 1.72, 'di kampung'],
	['m5', 2.72, 'Kena'],
	['m5', 3.04, 'PETIR', 'red'],
	['m5', 3.92, 'amplifier'],
	['m5', 4.48, 'GOSONG', 'red'],
	['m5', 5.56, 'betonnya'],
	['m5', 6.08, 'RETAK', 'red'],
	['s5', 0, 'Pasang'],
	['s5', 0.48, 'PENANGKAL PETIR', 'green'],
	['s5', 1.72, 'kabelnya turun ke'],
	['s5', 2.8, 'GROUNDING SENDIRI', 'green'],
	['s5', 4.16, 'pisah dari'],
	['s5', 4.84, 'kabel speaker'],
	['recap', 0, '5 hal kecil'],
	['recap', 1.36, 'tapi nentuin'],
	['recap', 2.32, 'menaramu'],
	['recap', 3.08, 'AMAN', 'green'],
	['recap', 3.36, 'atau nggak'],
	['cta', 0.08, 'Butuh tukang'],
	['cta', 0.72, 'yang ngerti'],
	['cta', 1.08, 'cara yang bener?'],
	['cta', 2.32, 'Cari aja di'],
	['cta', 3.12, 'caritukang.co', 'yellow'],
	['cta', 4.48, 'Cek review-nya dulu'],
	['cta', 5.44, 'sebelum memesan yaa'],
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
