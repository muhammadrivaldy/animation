/**
 * Real-time layer: the VO (9 lines, one take each, words.ts = Scribe timestamps) sets the pace.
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
	['hook', [4, 6, 8]], // "udah", "tapi", "kemalingan"
	['m1', [1, 5, 10, 13, 15]], // "pintunya", "jadi", "Pen", "pintunya", "Kuncinya"
	['s1', [1, 4, 7, 11, 14]], // "pintu", "buka", "Engselnya", "maling", "nyentuh"
	['m2', [8]], // "pennya"
	['s2', [0, 4, 6, 8, 11]], // "Ganti", "maling", "pengaman", "jadi", "nggak"
	['m3', [5, 6, 8, 12, 17, 21]], // "kebakaran", "ratusan", "panik", "Kalau", "desakan", "pintunya"
	['s3', [5, 12, 16]], // "buka", "Pasang", "dorong"
];
const LINE_OF: Sec[] = ['hook', 'm1', 's1', 'm2', 's2', 'm3', 's3', 'recap', 'cta'];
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
	/* 01 hook */ [[2], [1], [1], [2, 'udah DIKUNCI', 'yellow'], [2], [1, 'KEMALINGAN', 'red']],
	/* 02 m1 */ [[1], [1], [3, 'BUKA KE LUAR', 'red'], [1], [1], [3, 'ADA DI LUAR', 'red'], [2], [1, 'DICABUT', 'red'], [1], [1, 'DIANGKAT', 'red'], [1], [3, 'NGGAK ADA GUNANYA', 'red']],
	/* 03 s1 */ [[1], [2], [1], [3, 'BUKA KE DALAM', 'green'], [1], [3, 'ADA DI DALAM', 'green'], [1], [3]],
	/* 04 m2 */ [[2], [1], [3], [2, 'ENGSEL BIASA', 'red'], [1], [2, 'GAMPANG DICABUT', 'red'], [2]],
	/* 05 s2 */ [[2], [3, 'ENGSEL ANTI MALING', 'green'], [1], [2, 'PASAK PENGAMAN', 'yellow'], [2], [1], [3, 'NGGAK BISA DIANGKAT', 'green'], [1], [2]],
	/* 06 m3 */ [[1], [1, 'AULA', 'yellow'], [2], [1], [1, 'KEBAKARAN', 'red'], [2], [1], [3], [2], [3, 'BUKA KE DALAM', 'red'], [2], [2], [2, 'pintunya *KETUTUP*', 'red']],
	/* 07 s3 */ [[1], [3], [1, 'WAJIB', 'yellow'], [3, 'BUKA KE LUAR', 'green'], [2], [2], [1], [2, 'PALANG DORONG', 'yellow'], [2], [2, 'LANGSUNG KEBUKA', 'green']],
	/* 08 recap */ [[2], [1], [2], [2, 'MAU MASUK', 'green'], [2], [1], [3, 'yang mau *KELUAR*', 'green']],
	/* 09 cta (locked) */ [[2], [2], [3, 'cara yang bener?'], [3, 'Cari aja di'], [3, 'caritukang.co', 'yellow'], [3, 'Cek review-nya dulu'], [3, 'sebelum memesan yaa']],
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
// SFX (public/sfx), cued on the story clock and converted to the real clock (library sounds only)
// ---------------------------------------------------------------------------

const s = (file: string, story: number, vol: number) => ({file, at: realT(story), vol});
export const SFX: {file: string; at: number; vol: number}[] = [
	// hook: the key turns, dawn, the robbed door
	s('ting', EV.lock0[0] + 0.05, 0.35),
	s('clank', EV.lock0[1] - 0.1, 0.3),
	s('swoosh', EV.dawn[0], 0.3),
	s('slump', EV.robbed, 0.4),
	s('buzz', EV.robbed + 0.15, 0.17),
	// m1: night replay
	s('swoosh', EV.arc1[0], 0.22),
	s('buzz', EV.hinge1[0] + 0.2, 0.3),
	...[0, 1, 2].map((i) => s('hammer', EV.pins1[0] + i * ((EV.pins1[1] - EV.pins1[0]) / 3), 0.32)),
	...[0, 1, 2].map((i) => s('ting', EV.pins1[0] + (i + 0.8) * ((EV.pins1[1] - EV.pins1[0]) / 3), 0.28)),
	s('creak', EV.lift1[0], 0.45),
	s('buzz', EV.bolt1[0] + 0.3, 0.25),
	// s1
	s('rewind', EV.rewind1[0], 0.4),
	s('swoosh', EV.swap1, 0.3),
	s('creak', EV.swing1[0], 0.3),
	s('ding', EV.ok1, 0.35),
	// m2
	s('hammer', EV.pin2[0], 0.32),
	s('ting', EV.pin2[1] - 0.2, 0.3),
	s('buzz', EV.pin2[1], 0.3),
	// s2
	s('clank', EV.swap2 + 0.1, 0.3),
	s('creak', EV.open2[0], 0.2),
	s('pop', EV.bolts2, 0.3),
	s('clank', EV.shut2[1] - 0.1, 0.35),
	...[0, 1, 2].map((i) => s('ting', EV.pins2[0] + i * ((EV.pins2[1] - EV.pins2[0]) / 3), 0.26)),
	s('creak', EV.try2[0], 0.35),
	s('clank', EV.try2[0] + 0.5, 0.3),
	s('ding', EV.ok2, 0.35),
	// m3: the fire, the alarm, the crush, the door slams
	s('spark', EV.fire, 0.35),
	...[0, 1, 2, 3, 4, 5, 6].map((i) => s('buzz', EV.fire + 0.25 + i * 0.62, 0.1)),
	s('slump', EV.shut3, 0.42),
	s('creak', EV.crush[0], 0.35),
	// s3
	s('rewind', EV.rewind3[0], 0.4),
	s('swoosh', EV.arc3s[0], 0.15),
	s('pop', EV.bar3[0], 0.3),
	s('clank', EV.push3, 0.45),
	s('swoosh', EV.push3 + 0.08, 0.24),
	s('ding', EV.ok3, 0.35),
	// rangkuman: one ding per card
	...[0, 1, 2].map((i) => s('ding', SEC.recap[0] + 0.25 + i * 0.32, 0.2)),
	// ajakan
	s('swoosh', SEC.cta[0], 0.45),
	{file: 'pop', at: wStart(CTA, 10), vol: 0.4},
	s('swoosh', SEC.back[0], 0.3),
];
