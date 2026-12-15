/**
 * Real-time layer: the VO (13 lines, one take each, Scribe word timings in words.ts) sets the pace.
 *
 * The scene is authored on the *story* clock (story.ts: SEC / EV / TURNS). Every VO line is placed on the
 * real clock one after another, keeping the story's pause before it (at least GAP_MIN). The warp maps each
 * line's spoken span onto its TURNS window, and PINS nail story events to the spoken word inside a line.
 *
 * All times here are VO-take seconds (words.ts); the composition plays the whole edit, VO included, at
 * PACE (1.14×) and ./vo holds the takes pre-tempo'd.
 */
import {type Chunk} from './kit/QuickCaptions';
import {EV, FPS, RAIN, SEC, TURNS, secAt, wAt, type Sec} from './story';
import {LINES} from './words';

if (LINES.length !== TURNS.length) throw new Error(`words.ts has ${LINES.length} lines, TURNS has ${TURNS.length}`);

/** Shortest pause between two lines (take seconds). */
const GAP_MIN = 0.25;

/** Per section, the words whose estimated story time is an event (story.ts EV): they land on the spoken word. */
const PIN_WORDS: [Sec, number[]][] = [
	['hook', [4, 6]], // "menggelembung", "berjamur"
	['m1', [4, 7]], // "tembok", "bawahnya"
	['s1', [1, 3, 6, 9, 12, 14]], // "pasang", "adukan", "di", "sekitar", "senti", "lantai"
	['m2', [2, 5, 7, 11]], // "tapi", "Bisa", "pipa", "bocor"
	['s2', [0, 3, 9, 11]], // "Tutup", "cek", "bongkar", "ganti"
	['m3', [2, 4, 6, 8]], // "waktu", "masih", "Airnya", "catnya"
	['s3', [9, 10, 13]], // "minggu", "baru", "dasar"
	['m4', [3, 6]], // "luar", "jadi"
	['s4', [3, 8]], // "isi", "baru"
	['m5', [5, 8]], // "Kena", "airnya"
	['s5', [6, 8, 12]], // "dua", "biar", "meresap"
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
	/* 01 hook */ [[3, 'Baru dicat ulang'], [2], [1, 'MENGGELEMBUNG', 'red'], [1], [2, 'BERJAMUR LAGI', 'red']],
	/* 02 m1 */ [[2, 'AIR TANAH', 'red'], [3], [1], [2], [2], [1, 'TRASRAM', 'yellow']],
	/* 03 s1 */ [[1], [2, 'PASANG TRASRAM', 'green'], [3, 'ADUKAN KEDAP AIR', 'green'], [3], [4, '±30 cm', 'yellow'], [2]],
	/* 04 m2 */ [[2], [1], [2, 'TETEP BASAH?', 'red'], [2], [1, 'PIPA', 'yellow'], [3], [1, 'BOCOR', 'red']],
	/* 05 s2 */ [[3, 'TUTUP SEMUA KERAN', 'green'], [3, 'CEK METERAN AIR', 'green'], [1], [2, 'MASIH MUTER', 'red'], [2], [2, 'GANTI SAMBUNGAN', 'green']],
	/* 06 m3 */ [[2], [1], [3, 'ACIAN MASIH BASAH', 'red'], [2, 'AIRNYA KEJEBAK', 'red'], [1], [1, 'MENGGELEMBUNG', 'red']],
	/* 07 s3 */ [[3, 'TUNGGU ACIAN KERING', 'green'], [1], [1], [5, '±2–4 MINGGU', 'yellow'], [2], [2, 'CAT DASAR', 'green']],
	/* 08 m4 */ [[1, 'RETAK', 'red'], [3], [2, 'DIBIARIN AJA', 'red'], [1], [2], [2, 'AIR HUJAN', 'red']],
	/* 09 s4 */ [[2], [1], [2], [3, 'FILLER YANG LENTUR', 'green'], [3]],
	/* 10 m5 */ [[2], [3, 'CUMA DICAT BIASA', 'red'], [3], [1], [3, 'MERESAP KE DALAM', 'red']],
	/* 11 s5 */ [[3], [1], [2, 'CAT WATERPROOF', 'green'], [2, '2 LAPIS', 'yellow'], [3], [2]],
	/* 12 recap */ [[3, '5 hal kecil'], [2], [1], [1, 'KERING', 'green'], [2]],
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
// Audio bed + SFX (public/sfx), cued on the story clock and converted to the real clock
// ---------------------------------------------------------------------------

/** Rain bed gain (public/sfx/rain-bed.mp3, levelled to −20 LUFS): about 21 dB under the VO at full rain. */
export const RAIN_VOL = 0.16;
const rainK = (sec: Sec) => (sec === 'cta' ? 0.35 : 0.25 + 0.75 * RAIN[sec]);
export const rainBedVol = (real: number) => {
	const fadeIn = Math.min(1, real / 0.3);
	const fadeOut = Math.min(1, Math.max(0, (REAL_TOTAL - real) / 1.0));
	return RAIN_VOL * rainK(secAt(storyT(real))) * fadeIn * fadeOut;
};

const s = (file: string, story: number, vol: number) => ({file, at: realT(story), vol});
export const SFX: {file: string; at: number; vol: number}[] = [
	// hook: the paint bubbles, the mould spreads
	s('pop', EV.blister[0], 0.3),
	s('pop', EV.blister[0] + 0.22, 0.25),
	s('buzz', EV.kaget, 0.4),
	// m1: water climbs the wall, the missing trasram turns red
	s('gurgle', EV.rise[0], 0.3),
	s('buzz', EV.noTras, 0.4),
	// s1
	s('rewind', EV.rewind[0], 0.4),
	s('shovel', EV.kupas[0], 0.3),
	s('sand', EV.tras[0], 0.25),
	s('twang', EV.tape1[0], 0.3),
	s('ding', EV.ok1, 0.35),
	// m2
	s('drip', EV.stain[0], 0.45),
	s('swoosh', EV.xray2[0], 0.3),
	s('drip', EV.joint, 0.5),
	s('buzz', EV.joint + 0.15, 0.35),
	// s2
	s('valve', EV.keran[0], 0.4),
	s('ting', EV.meter[0] + 0.3, 0.3),
	s('buzz', (EV.meter[0] + EV.meter[1]) / 2 + 0.3, 0.3),
	s('hammer', EV.bongkar[0], 0.35),
	s('clank', EV.ganti[0] + 0.2, 0.35),
	s('ding', EV.ok2, 0.35),
	// m3
	s('swoosh', EV.roll3[0], 0.25),
	s('pop', EV.bubble3[0], 0.35),
	s('pop', EV.bubble3[0] + 0.3, 0.3),
	s('pop', EV.bubble3[0] + 0.55, 0.3),
	// s3
	s('swoosh', EV.weeks[0], 0.25),
	s('ting', EV.weeks[1], 0.3),
	s('swoosh', EV.primer[0], 0.3),
	s('ding', EV.ok3, 0.35),
	// m4
	s('crack', EV.crack4[0], 0.55),
	s('drip', EV.leak4[0] + 0.2, 0.4),
	// s4
	s('sand', EV.widen[0], 0.3),
	s('pop', EV.fill[0] + 0.3, 0.3),
	s('swoosh', EV.repaint[0], 0.25),
	s('ding', EV.ok4, 0.35),
	// m5
	s('gurgle', EV.through[0], 0.3),
	s('buzz', EV.through[0] + 0.4, 0.35),
	// s5
	s('swoosh', EV.coat1[0], 0.3),
	s('swoosh', EV.coat2[0], 0.3),
	s('rush', EV.runoff[0], 0.2),
	s('ding', EV.ok5, 0.35),
	// rangkuman: one ding per card
	...[0, 1, 2, 3, 4].map((i) => s('ding', SEC.recap[0] + 0.25 + i * 0.32, 0.28)),
	// ajakan
	s('swoosh', SEC.cta[0], 0.45),
	{file: 'pop', at: wStart(CTA, 10), vol: 0.4},
	s('swoosh', SEC.back[0], 0.3),
];
