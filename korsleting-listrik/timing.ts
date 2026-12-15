/**
 * Real-time layer: the VO (13 lines, one take each) sets the pace; until it exists words.ts is an even estimate.
 *
 * The scene is authored on the *story* clock (story.ts: SEC / EV / TURNS). Every VO line is placed on the
 * real clock one after another, keeping the story's pause before it (at least GAP_MIN). The warp maps each
 * line's spoken span onto its TURNS window, and PINS nail story events to the spoken word inside a line.
 *
 * All times here are VO-take seconds (words.ts); the composition plays the whole edit, VO included, at
 * PACE (1.14×) and ./vo holds the takes pre-tempo'd.
 */
import {type Chunk} from './kit/QuickCaptions';
import {EV, FPS, SEC, TURNS, wAt, type Sec} from './story';
import {LINES} from './words';

if (LINES.length !== TURNS.length) throw new Error(`words.ts has ${LINES.length} lines, TURNS has ${TURNS.length}`);

/** Shortest pause between two lines (take seconds). */
const GAP_MIN = 0.25;

/** Per section, the words whose estimated story time is an event (story.ts EV): they land on the spoken word. */
const PIN_WORDS: [Sec, number[]][] = [
	['hook', [1, 3, 5]], // "numpuk", "asap", "dari"
	['m1', [3, 4, 7, 8, 12]], // "setrika", "rice", "dispenser", "Bebannya", "sampai"
	['s1', [1, 5, 9]], // "alat", "colok", "sendiri"
	['m2', [4, 6, 8]], // "AC", "pompa", "Kabelnya"
	['s2', [0, 5, 10]], // "Ukuran", "dua", "AC"
	['m3', [3, 6, 8]], // "plafon", "Digigit", "terus"
	['s3', [0, 5, 7]], // "Masukin", "klem", "biar"
	['m4', [0, 4, 6, 9]], // "Sambungan", "dan", "Lama-lama", "percik"
	['s4', [1, 4, 9]], // "pakai", "taruh", "yang"
	['m5', [1, 5, 9, 13, 16]], // "MCB", "Batasnya", "kemampuan", "kabelnya", "MCB-nya"
	['s5', [0, 4, 8, 10, 12]], // "Pisah", "MCB-nya", "Korslet", "yang", "cuma"
];
const LINE_OF: Sec[] = ['hook', 'm1', 's1', 'm2', 's2', 'm3', 's3', 'm4', 's4', 'm5', 's5', 'recap', 'cta'];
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
	/* 01 hook */ [[1], [1, 'NUMPUK', 'red'], [1], [1, 'ASAP', 'red'], [3]],
	/* 02 m1 */ [[2], [2], [2], [2], [2, 'BEBANNYA KEBANYAKAN', 'red'], [2], [2, 'SAMPAI MELELEH', 'red']],
	/* 03 s1 */ [[1], [4, 'ALAT DAYA BESAR', 'green'], [3], [2, 'STOPKONTAK SENDIRI', 'green'], [2]],
	/* 04 m2 */ [[2, 'KABEL KECIL', 'red'], [3], [3], [1], [1, 'PANAS', 'red']],
	/* 05 s2 */ [[2, 'UKURAN KABEL'], [2], [1], [3, '±2,5 mm²', 'yellow'], [2], [2], [3]],
	/* 06 m3 */ [[4], [2, 'NGGAK DIPIPAIN', 'red'], [2, 'DIGIGIT TIKUS', 'red'], [2]],
	/* 07 s3 */ [[3], [2, 'PIPA KONDUIT', 'green'], [2, 'KLEM RAPI', 'green'], [2], [2]],
	/* 08 m4 */ [[2], [2, 'CUMA DILILIT', 'red'], [2], [2], [1], [2, 'PERCIK API', 'red']],
	/* 09 s4 */ [[2], [1, 'KONEKTOR', 'green'], [2], [2], [2, 'KOTAK SAMBUNG', 'green'], [2]],
	/* 10 m5 */ [[3, 'SATU MCB BESAR', 'red'], [2], [4], [3], [2], [1, 'KEPANASAN', 'red'], [2], [2, 'NGGAK TURUN', 'red']],
	/* 11 s5 */ [[2, 'PISAH JALUR', 'green'], [2], [4, 'MCB SESUAI KABEL', 'green'], [2], [2], [3, 'CUMA JALUR ITU', 'green']],
	/* 12 recap */ [[3, '5 hal kecil'], [2], [1], [1, 'AMAN', 'green'], [2]],
	/* 13 cta (locked) */ [[2], [2], [3, 'cara yang bener?'], [3, 'Cari aja di'], [3, 'caritukang.co', 'yellow'], [3, 'Cek review-nya dulu'], [3, 'sebelum memesan yaa']],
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
// SFX (public/sfx), cued on the story clock and converted to the real clock (no rain in this video)
// ---------------------------------------------------------------------------

const s = (file: string, story: number, vol: number) => ({file, at: realT(story), vol});
export const SFX: {file: string; at: number; vol: number}[] = [
	// hook
	s('spark', EV.spark0[0], 0.45),
	s('swoosh', EV.smoke0[0], 0.25),
	s('buzz', EV.kaget, 0.3),
	// m1
	...EV.plugs.map((x) => s('pop', x, 0.3)),
	s('buzz', EV.heat1[0], 0.4),
	s('spark', EV.melt1[0], 0.4),
	// s1
	s('rewind', EV.rewind[0], 0.4),
	...[0, 1, 2].map((i) => s('ting', EV.replug[0] + i * ((EV.replug[1] - EV.replug[0]) / 3), 0.28)),
	s('ding', EV.ok1, 0.35),
	// m2
	s('swoosh', EV.xray2[0], 0.3),
	s('buzz', EV.hot2[0], 0.4),
	// s2
	s('swoosh', EV.swap2[0], 0.3),
	s('twang', EV.size2, 0.3),
	s('ding', EV.ok2, 0.35),
	// m3
	s('spark', EV.spark3[0], 0.45),
	// s3
	s('swoosh', EV.conduit[0], 0.3),
	s('ting', EV.klem[0], 0.28),
	s('ting', EV.klem[0] + 0.3, 0.28),
	s('ding', EV.ok3, 0.35),
	// m4
	s('creak', EV.loose[0], 0.3),
	s('spark', EV.spark4[0], 0.45),
	// s4
	s('clank', EV.conn[0], 0.3),
	s('pop', EV.box4[0] + 0.3, 0.3),
	s('clank', EV.lid4[0], 0.3),
	s('ding', EV.ok4, 0.35),
	// m5
	s('buzz', EV.hot5[0], 0.4),
	s('buzz', EV.stay5, 0.3),
	// s5
	...[0, 1, 2, 3].map((i) => s('ting', EV.panel5[0] + i * 0.25, 0.25)),
	s('spark', EV.fault5, 0.45),
	s('clank', EV.trip5, 0.35),
	s('ding', EV.ok5, 0.35),
	// rangkuman: one ding per card
	...[0, 1, 2, 3, 4].map((i) => s('ding', SEC.recap[0] + 0.25 + i * 0.32, 0.28)),
	// ajakan
	s('swoosh', SEC.cta[0], 0.45),
	{file: 'pop', at: wStart(CTA, 10), vol: 0.4},
	s('swoosh', SEC.back[0], 0.3),
];
