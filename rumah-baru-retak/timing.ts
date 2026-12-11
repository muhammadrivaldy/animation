/**
 * Real-time layer: the VO (15 lines, one take each) sets the pace.
 *
 * The scene is authored on the *story* clock (story.ts: SEC / EV / TURNS). Every VO line is placed on the
 * real clock one after another, keeping the story's pause before it (at least GAP_MIN). The warp maps each
 * line's spoken span onto its TURNS window, and PINS nail story events to the spoken word inside a line.
 *
 * All times here are VO-take seconds (words.ts); the composition plays the whole edit, VO included, at
 * PACE (1.14×) and ./vo holds the takes pre-tempo'd. Until the VO exists, words.ts is an even estimate.
 */
import {type Chunk} from './kit/QuickCaptions';
import {EV, FPS, SEC, TURNS} from './story';
import {LINES} from './words';

if (LINES.length !== TURNS.length) throw new Error(`words.ts has ${LINES.length} lines, TURNS has ${TURNS.length}`);

/** Shortest pause between two lines (take seconds). */
const GAP_MIN = 0.25;

/** [line index, word index, story seconds]: the story event lands on that word's start. */
const PINS: [number, number, number][] = [
	[0, 4, EV.crack[0]], // hook "udah retak"
	[1, 7, EV.short], // m1 "ditumpuk"
	[1, 9, EV.tie], // "diikat"
	[2, 4, EV.tape[0]], // s1 "sekitar empat puluh"
	[2, 9, EV.ties[0]], // "Cek"
	[3, 2, EV.shift[0]], // m2 "nempel"
	[3, 9, EV.rust[0]], // "Besinya bakal karatan"
	[4, 2, EV.decking[0]], // s2 "beton decking"
	[4, 5, EV.gap[0]], // "sekitar dua setengah"
	[5, 7, EV.pour3[0]], // m3 "ikut kecor"
	[5, 10, EV.weak], // "titik lemah"
	[6, 5, EV.foto], // s3 "Foto"
	[7, 7, EV.shrink[0]], // m4 "Muncul retak susut"
	[8, 4, EV.wrap[0]], // s4 "tutup karung"
	[8, 7, EV.days[0]], // "biasanya sekitar tujuh hari"
	[9, 6, EV.shake[0]], // m5 "bakal retak"
	[10, 13, EV.shake2[0]], // s5 "puluh"
	[11, 5, EV.sink[0]], // m6 "bikin lantai turun"
	[11, 8, EV.tiles[0]], // "keramiknya"
	[12, 4, EV.tape6[0]], // s6 "sekitar dua puluh"
	[12, 11, EV.lk[0]], // "lantai kerja"
];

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
	/* 01 hook */ [[2], [1], [1], [1], [1, 'RETAK', 'red'], [2, 'di mana-mana']],
	/* 02 m1 */ [[3], [2], [2], [2, 'DITUMPUK PENDEK', 'red'], [1], [1, 'ASAL', 'red']],
	/* 03 s1 */ [[1], [3], [5, '±40× DIAMETER', 'yellow'], [1], [2, 'SEBELUM DICOR', 'green']],
	/* 04 m2 */ [[2], [3], [2], [2, 'SELIMUT BETON', 'red'], [2], [1, 'KARATAN', 'red']],
	/* 05 s2 */ [[2], [2, 'BETON DECKING', 'green'], [1], [4, '±2,5 senti', 'yellow'], [2], [2, 'KETUTUP BETON', 'green']],
	/* 06 m3 */ [[3], [1, 'KETINGGALAN', 'red'], [3], [2], [1], [2, 'TITIK LEMAH', 'red']],
	/* 07 s3 */ [[1, 'BERSIHIN', 'green'], [2], [2], [2, 'FOTO DULU', 'green'], [3], [2]],
	/* 08 m4 */ [[2], [2], [1, 'KERING', 'red'], [2], [1], [2, 'RETAK SUSUT', 'red']],
	/* 09 s4 */ [[1, 'RAWAT', 'green'], [1], [3], [2, 'KARUNG BASAH', 'green'], [1], [3, '±7 HARI', 'yellow']],
	/* 10 m5 */ [[3], [1, 'NEMPEL', 'red'], [2], [3], [1], [1, 'SAMBUNGANNYA', 'red']],
	/* 11 s5 */ [[1], [1, 'STEK', 'green'], [4], [3], [2], [4, '±60 senti', 'yellow']],
	/* 12 m6 */ [[3], [2, 'NGGAK DIPADATKAN', 'red'], [2], [1, 'TURUN', 'red'], [3]],
	/* 13 s6 */ [[1, 'PADATKAN', 'green'], [1], [2], [1], [4, '±20 senti', 'yellow'], [2], [2, 'LANTAI KERJA', 'green']],
	/* 14 recap */ [[3], [2], [1], [1, 'KUAT', 'green'], [2]],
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
// SFX (public/sfx), cued on the story clock and converted to the real clock
// ---------------------------------------------------------------------------

const s = (file: string, story: number, vol: number) => ({file, at: realT(story), vol});
export const SFX: {file: string; at: number; vol: number}[] = [
	// hook
	s('crack', EV.crack[0], 0.7),
	s('crack', EV.crack[0] + 0.9, 0.5),
	s('slump', EV.crack[0] + 0.3, 0.35),
	// m1
	s('rewind', EV.peel[0], 0.5),
	s('swoosh', EV.site - 0.1, 0.35),
	s('ting', EV.splice, 0.4),
	s('buzz', EV.short, 0.5),
	s('clank', EV.slip[0] + 0.2, 0.45),
	// s1
	s('rewind', EV.rewind[0], 0.45),
	s('ting', EV.tape[0], 0.35),
	...EV.ties.map((x) => s('twang', x, 0.3)),
	s('ding', EV.okLap, 0.35),
	// m2
	s('hammer', EV.formClose[0], 0.4),
	s('clank', EV.shift[0], 0.4),
	s('pour', EV.ghostFill[0], 0.25),
	s('crack', EV.spall, 0.6),
	// s2
	...EV.decking.map((x) => s('pop', x, 0.35)),
	s('ting', EV.gap[0], 0.35),
	s('ding', EV.cover[1] - 0.2, 0.35),
	// m3
	s('hammer', EV.junk, 0.3),
	s('pour', EV.pour3[0], 0.35),
	s('buzz', EV.weak, 0.45),
	// s3
	s('sand', EV.clean[0], 0.22),
	s('pop', EV.foto, 0.45),
	s('pour', EV.pour[0], 0.35),
	s('ding', EV.okClean, 0.35),
	// m4
	s('hammer', EV.strip[0], 0.35),
	s('crack', EV.shrink[0], 0.45),
	// s4
	s('gurgle', EV.siram[0], 0.25),
	s('swoosh', EV.wrap[0], 0.3),
	...[0, 1, 2, 3, 4, 5].map((i) => s('pop', EV.days[0] + (i * (EV.days[1] - EV.days[0])) / 6, 0.22)),
	s('ding', EV.okCure, 0.35),
	// m5
	...[0, 1, 2].map((i) => s('hammer', EV.wallUp[0] + 0.2 + i * 0.5, 0.25)),
	s('creak', EV.shake[0], 0.45),
	s('crack', EV.joint[0], 0.7),
	// s5
	...[0, 1, 2, 3].map((i) => s('ting', EV.stekWall[0] + ((i + 0.8) * (EV.stekWall[1] - EV.stekWall[0])) / 4.4, 0.3)),
	s('creak', EV.shake2[0], 0.4),
	s('ding', EV.okStek, 0.35),
	// m6
	s('creak', EV.sink[0], 0.5),
	s('crack', EV.tiles[0], 0.6),
	// s6
	s('shovel', EV.layer1[0], 0.45),
	s('stamper', EV.tamp1[0], 0.4),
	s('shovel', EV.layer2[0], 0.45),
	s('stamper', EV.tamp2[0], 0.4),
	s('pour', EV.lk[0], 0.35),
	s('ding', EV.okFill, 0.35),
	// rangkuman: one ding per card
	s('swoosh', EV.forward[0], 0.4),
	...[0, 1, 2, 3, 4, 5].map((i) => s('ding', SEC.recap[0] + 0.25 + i * 0.32, 0.28)),
	// ajakan
	s('swoosh', SEC.cta[0], 0.45),
	{file: 'pop', at: wStart(CTA, 10), vol: 0.4},
	s('swoosh', SEC.back[0], 0.3),
];
