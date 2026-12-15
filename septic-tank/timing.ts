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
	['hook', [2, 3, 4, 5, 9]], // "bening", "tapi", "bisa", "kecampur", "septic"
	['m1', [3, 7, 9]], // "beberapa", "Rembesannya", "lewat"
	['s1', [1, 3, 6, 8]], // "jauhin", "tank", "biasanya", "sepuluh"
	['m2', [1, 5]], // "cuma", "Kotorannya"
	['s2', [1, 2, 4, 6]], // "tangki", "kedap", "dasarnya", "Air"
	['m3', [5, 7, 9, 11]], // "Gasnya", "WC", "bahkan", "meledak"
	['s3', [1, 9, 10]], // "pipa", "atap", "biar"
	['m4', [0, 5, 6]], // "Bertahun-tahun", "penuh", "WC"
	['s4', [0, 1, 3, 9]], // "Sedot", "berkala", "dua", "lumpurnya"
];
const LINE_OF: Sec[] = ['hook', 'm1', 's1', 'm2', 's2', 'm3', 's3', 'm4', 's4', 'recap', 'cta'];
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
	/* 01 hook */ [[2], [1, 'BENING', 'yellow'], [2], [2, 'KECAMPUR KOTORAN', 'red'], [3, 'kalau septic tank-nya'], [1]],
	/* 02 m1 */ [[2, 'Septic tank-nya'], [3], [2], [2, 'REMBESANNYA MERAMBAT', 'red'], [2]],
	/* 03 s1 */ [[1], [3, 'jauhin septic tank'], [2], [1], [3, '±10 METER', 'yellow']],
	/* 04 m2 */ [[1], [2, 'CUMA TANAH', 'red'], [2], [1], [2, 'LANGSUNG MERESAP', 'red'], [3]],
	/* 05 s2 */ [[1], [2, 'TANGKI KEDAP', 'green'], [3], [2], [2], [2, 'KE RESAPAN', 'green']],
	/* 06 m3 */ [[3], [2, 'PIPA UDARA', 'red'], [2], [2], [1], [2, 'BISA MELEDAK', 'red']],
	/* 07 s3 */ [[1], [2, 'PIPA UDARA', 'green'], [2], [2], [3, 'DI ATAS ATAP', 'green'], [3]],
	/* 08 m4 */ [[1], [3, 'NGGAK PERNAH DISEDOT', 'red'], [2], [3, 'WC JADI MAMPET', 'red']],
	/* 09 s4 */ [[2, 'SEDOT BERKALA', 'green'], [1], [5, '2–3 TAHUN SEKALI', 'yellow'], [3]],
	/* 10 recap */ [[3, '4 hal kecil'], [2], [2], [1, 'AMAN', 'green'], [2]],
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
// SFX (public/sfx), cued on the story clock and converted to the real clock
// ---------------------------------------------------------------------------

const s = (file: string, story: number, vol: number) => ({file, at: realT(story), vol});
export const SFX: {file: string; at: number; vol: number; dur?: number}[] = [
	// hook
	s('drip', EV.fill0[0], 0.35),
	s('swoosh', EV.dive0[0], 0.3),
	s('gurgle', EV.seep0[0] + 0.4, 0.25),
	// m1
	s('pop', EV.dist1, 0.3),
	s('gurgle', EV.seep1[0], 0.3),
	s('buzz', EV.dirty1[0], 0.3),
	// s1
	s('rewind', EV.rewind1[0], 0.4),
	s('swoosh', EV.move1[0], 0.3),
	s('twang', EV.tape1[0], 0.3),
	s('ding', EV.ok1, 0.35),
	// m2
	s('buzz', EV.floor2, 0.3),
	s('drip', EV.seep2[0], 0.35),
	s('gurgle', EV.seep2[0] + 0.6, 0.25),
	// s2
	s('rewind', EV.rewind2[0], 0.4),
	s('clank', EV.kedap2[0], 0.35),
	s('pour', EV.floor2b[0], 0.3),
	s('ding', EV.ok2, 0.35),
	// m3
	s('gurgle', EV.gas3[0], 0.3),
	s('gurgle', EV.smell3[0], 0.3),
	s('slump', EV.boom3, 0.45),
	// s3
	s('swoosh', EV.vent3[0], 0.3),
	s('clank', EV.cap3, 0.3),
	s('ding', EV.ok3, 0.35),
	// m4
	s('creak', EV.years4[0], 0.3),
	s('gurgle', EV.clog4, 0.3),
	s('buzz', EV.clog4 + 0.3, 0.3),
	// s4
	s('swoosh', EV.hose4[0], 0.3),
	s('rush', EV.suck4[0], 0.22),
	s('ding', EV.ok4, 0.35),
	// rangkuman: one ding per card
	...[0, 1, 2, 3].map((i) => s('ding', SEC.recap[0] + 0.25 + i * 0.32, 0.28)),
	// ajakan
	s('swoosh', SEC.cta[0], 0.45),
	{file: 'pop', at: wStart(CTA, 10), vol: 0.4},
	s('swoosh', SEC.back[0], 0.3),
];
