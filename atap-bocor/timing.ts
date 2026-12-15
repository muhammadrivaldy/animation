/**
 * Real-time layer: the VO (15 lines, one take each) sets the pace; until it exists words.ts is an even estimate.
 *
 * The scene is authored on the *story* clock (story.ts: SEC / EV / TURNS). Every VO line is placed on the
 * real clock one after another, keeping the story's pause before it (at least GAP_MIN). The warp maps each
 * line's spoken span onto its TURNS window, and PINS nail story events to the spoken word inside a line.
 *
 * All times here are VO-take seconds (words.ts); the composition plays the whole edit, VO included, at
 * PACE (1.14×) and ./vo holds the takes pre-tempo'd.
 */
import {type Chunk} from './kit/QuickCaptions';
import {EV, FPS, SEC, TURNS, secAt, wAt, type Sec} from './story';
import {LINES} from './words';

if (LINES.length !== TURNS.length) throw new Error(`words.ts has ${LINES.length} lines, TURNS has ${TURNS.length}`);

/** Shortest pause between two lines (take seconds). */
const GAP_MIN = 0.25;

/** [line index, word index, story seconds]: the story event lands on that word's start. */
const PIN_WORDS: [Sec, number[]][] = [
	['hook', [1, 6]], // "tiga" (third patch), "bocor"
	['m1', [6, 9, 10]], // "Padahal", "dari", "tempat"
	['s1', [1, 9, 10, 12]], // "cari", "kayu", "tambal", "situ"
	['m2', [1, 3, 6]], // "retak", "geser", "air"
	['s2', [2, 3, 5, 8, 10, 12]], // "yang retak", "susun", "kaitnya", "tumpangannya", "rapat"
	['m3', [3, 7]], // "landai", "balik"
	['s3', [1, 4, 7, 12]], // "kemiringan", "Genteng", "sekitar", "atas"
	['m4', [4, 5, 6]], // "bisa retak", "air"
	['s4', [5, 6, 12]], // "lentur", "biar", "hujan"
	['m5', [6, 8, 9]], // "adukan", "retak", "dan rembes"
	['s5', [1, 7, 8, 11]], // "flashing", "tembok", "terus", "sealant"
	['m6', [2, 3, 5]], // "daun", "bikin", "meluap"
	['s6', [4, 6, 8, 11]], // "hujan", "pastiin", "ngalir", "turun"
];
const LINE_OF: Sec[] = ['hook', 'm1', 's1', 'm2', 's2', 'm3', 's3', 'm4', 's4', 'm5', 's5', 'm6', 's6', 'recap', 'cta'];
/** [line index, word index, story seconds]: the story event (keyed on the estimated word) lands on the spoken word. */
const PINS: [number, number, number][] = PIN_WORDS.flatMap(([sec, ks]) => ks.map((k): [number, number, number] => [LINE_OF.indexOf(sec), k, wAt(sec, k)]));

type Placed = {file: string; at: number; r0: number; r1: number; words: [number, number, string][]};

/** Each line on the real clock: `at` = file start, r0/r1 = first word start / last word end. */
const PLACED: Placed[] = [];
{
	let prevReal = 0;
	let prevStory = 0;
	LINES.forEach((l, i) => {
		const tn = TURNS[i];
		const first = l.words[0][0];
		const last = l.words[l.words.length - 1][1];
		const r0 = i === 0 ? tn.t0 : prevReal + Math.max(GAP_MIN, tn.t0 - prevStory);
		PLACED.push({file: l.file, at: r0 - first, r0, r1: r0 + (last - first), words: l.words});
		prevReal = r0 + (last - first);
		prevStory = tn.t1;
	});
}

/** Real seconds of a word's start / end (line i, word k). */
const wStart = (i: number, k: number) => PLACED[i].at + PLACED[i].words[k][0];
const wEnd = (i: number, k: number) => PLACED[i].at + PLACED[i].words[k][1];

/** [real seconds, story seconds] — strictly increasing in both. */
const WARP: [number, number][] = (() => {
	const pts: [number, number][] = [[0, 0]];
	PLACED.forEach((p, i) => {
		pts.push([p.r0, TURNS[i].t0]);
		for (const [li, k, s] of PINS) if (li === i) pts.push([wStart(i, k), s]);
		pts.push([p.r1, TURNS[i].t1]);
	});
	const lastReal = PLACED[PLACED.length - 1].r1;
	const lastStory = TURNS[TURNS.length - 1].t1;
	pts.push([lastReal + (SEC.back[1] - lastStory), SEC.back[1]]);
	const out = pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
	for (let i = 1; i < out.length; i++) {
		if (!(out[i][0] > out[i - 1][0] && out[i][1] > out[i - 1][1])) throw new Error(`WARP not increasing at ${i}: ${out[i - 1]} → ${out[i]}`);
	}
	return out;
})();

export const REAL_TOTAL = WARP[WARP.length - 1][0];
/** PACE (locked, 1.14×): the one composition plays the whole edit, VO included, this much faster. */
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
export const VO: {file: string; at: number}[] = PLACED.map((p) => ({file: p.file, at: Math.max(0, p.at)}));

// ---------------------------------------------------------------------------
// Captions: per line, chunks of [word count, text?, key?]; time = first word's start
// ---------------------------------------------------------------------------

type Spec = [number, string?, Chunk['key']?];
const CC: Spec[][] = [
	/* 01 hook */ [[1], [2, '3 KALI', 'red'], [1], [2], [1, 'BOCOR', 'red'], [2]],
	/* 02 m1 */ [[2], [3], [1, 'TETESAN', 'red'], [3], [3, 'DARI TEMPAT LAIN', 'red']],
	/* 03 s1 */ [[1], [2], [2, 'DARI ATAS', 'green'], [3], [2], [3, 'TAMBAL DI SITU', 'green']],
	/* 04 m2 */ [[1], [1, 'RETAK', 'red'], [1], [1, 'GESER', 'red'], [2], [2], [2], [2]],
	/* 05 s2 */ [[1, 'GANTI', 'green'], [3], [3], [1], [2, 'KAITNYA PAS', 'green'], [1], [2, 'TUMPANGAN RAPAT', 'green']],
	/* 06 m3 */ [[3], [1, 'LANDAI', 'red'], [3], [2, 'BALIK MASUK', 'red'], [3]],
	/* 07 s3 */ [[1], [2, 'KEMIRINGAN MINIMAL', 'green'], [1], [2], [1], [4, '±30 DERAJAT', 'yellow'], [2]],
	/* 08 m4 */ [[2], [2, 'DI NOK', 'yellow'], [1], [1, 'RETAK', 'red'], [2], [3]],
	/* 09 s4 */ [[2], [2], [2, 'YANG LENTUR', 'green'], [3], [2], [2]],
	/* 10 m5 */ [[2], [2, 'SAMA TEMBOK', 'yellow'], [3], [1], [3, 'RETAK DAN REMBES', 'red']],
	/* 11 s5 */ [[1], [1, 'FLASHING', 'green'], [2], [2], [2], [3], [1, 'SEALANT', 'green']],
	/* 12 m6 */ [[1], [2, 'MAMPET DAUN', 'red'], [2], [1, 'MELUAP', 'red'], [2], [3]],
	/* 13 s6 */ [[2, 'BERSIHIN TALANG', 'green'], [3], [2], [2], [3, 'ke PIPA TURUN', 'green']],
	/* 14 recap */ [[3], [2], [1], [1, 'KERING', 'green'], [2]],
	/* 15 cta (locked) */ [[2], [2], [3, 'cara yang bener?'], [3, 'Cari aja di'], [3, 'caritukang.co', 'yellow'], [3, 'Cek review-nya dulu'], [3, 'sebelum memesan yaa']],
];

const clean = (s: string) => s.replace(/[.,:]+$/, '').replace(/[.,:](?=\s)/g, '');
const LEAD = 0.05;

export const CAPTIONS: Chunk[] = CC.flatMap((specs, i) => {
	const p = PLACED[i];
	const n = specs.reduce((a, s) => a + s[0], 0);
	if (n !== p.words.length) throw new Error(`captions of ${p.file}: ${n} words, take has ${p.words.length}`);
	let k = 0;
	return specs.map(([cnt, text, key], j) => {
		const ws = p.words.slice(k, k + cnt);
		k += cnt;
		const last = j === specs.length - 1;
		const c: Chunk = {t: Math.max(0, p.at + ws[0][0] - LEAD), text: text ?? clean(ws.map((w) => w[2]).join(' '))};
		if (key) c.key = key;
		if (last) c.end = p.at + ws[ws.length - 1][1] + 0.15;
		return c;
	});
});

/** caritukang.co tag pulses while the VO says "caritukang dot ko". */
const CTA = PLACED.length - 1;
export const BRAND_PULSE: [number, number] = [wStart(CTA, 10), wEnd(CTA, 12)];

// ---------------------------------------------------------------------------
// Audio bed + SFX (public/sfx), cued on the story clock and converted to the real clock
// ---------------------------------------------------------------------------

/** Rain bed gain (public/sfx/rain-bed.mp3, 136 s, levelled to −20 LUFS): about 21 dB under the VO at full rain. */
export const RAIN_VOL = 0.16;
const rainK = (s: Sec) => (s === 'hook' || s === 'recap' || s === 'back' ? 1 : s === 'cta' ? 0.6 : s.startsWith('m') ? 0.9 : 0.65);
export const rainBedVol = (real: number) => {
	const fadeIn = Math.min(1, real / 0.3);
	const fadeOut = Math.min(1, Math.max(0, (REAL_TOTAL - real) / 1.0));
	return RAIN_VOL * rainK(secAt(storyT(real))) * fadeIn * fadeOut;
};

const s = (file: string, story: number, vol: number) => ({file, at: realT(story), vol});
export const SFX: {file: string; at: number; vol: number}[] = [
	// hook: the third patch, then it drips into the bucket again
	s('hammer', EV.patch3, 0.3),
	s('drip', EV.bocor, 0.5),
	s('drip', EV.bocor + 0.55, 0.4),
	// m1: x-ray, the path runs back to the real source
	s('swoosh', EV.xray[0], 0.3),
	s('drip', EV.patchRed + 0.2, 0.35),
	s('buzz', EV.srcRed, 0.45),
	// s1
	s('swoosh', EV.trace[0], 0.3),
	s('sand', EV.fix1[0], 0.2),
	s('ding', EV.ok1, 0.35),
	// m2
	s('crack', EV.crack2, 0.55),
	s('clank', EV.slip[0], 0.4),
	s('drip', EV.leak2[0] + 0.2, 0.4),
	// s2
	s('clank', EV.out2[0], 0.35),
	s('clank', EV.in2[1] - 0.15, 0.4),
	s('ting', EV.reset[1] - 0.15, 0.35),
	s('ding', EV.ok2, 0.35),
	// m3
	s('buzz', EV.angle3, 0.4),
	s('gurgle', EV.back3[0], 0.25),
	// s3
	s('creak', EV.raise[0], 0.4),
	s('ting', EV.deg, 0.35),
	s('ding', EV.ok3, 0.35),
	// m4
	s('crack', EV.nokCrack[0], 0.5),
	s('drip', EV.nokLeak[0] + 0.3, 0.4),
	// s4
	s('swoosh', EV.coat[0], 0.3),
	s('ding', EV.ok4, 0.35),
	// m5
	s('crack', EV.jointCrack, 0.55),
	s('gurgle', EV.rembes[0], 0.25),
	// s5
	s('ting', EV.flash[0] + 0.2, 0.35),
	s('clank', EV.flash[1] - 0.2, 0.3),
	s('pop', EV.seal[0], 0.3),
	s('ding', EV.ok5, 0.35),
	// m6
	s('rush', EV.rise6[0], 0.22),
	s('gurgle', EV.spill[0], 0.3),
	// s6
	s('shovel', EV.scoop[0] + 0.2, 0.35),
	s('shovel', (EV.scoop[0] + EV.scoop[1]) / 2 + 0.2, 0.35),
	s('rush', EV.flow6[0], 0.22),
	s('ding', EV.ok6, 0.35),
	// rangkuman: one ding per card
	...[0, 1, 2, 3, 4, 5].map((i) => s('ding', SEC.recap[0] + 0.25 + i * 0.32, 0.28)),
	// ajakan
	s('swoosh', SEC.cta[0], 0.45),
	{file: 'pop', at: wStart(CTA, 10), vol: 0.4},
	s('swoosh', SEC.back[0], 0.3),
];
