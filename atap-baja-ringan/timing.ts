/**
 * Real-time layer: the VO (24 lines, one take each) sets the pace.
 *
 * The scene is authored on the *story* clock (story.ts: SEC / EV / TURNS). Every VO line is placed on the
 * real clock one after another, keeping the story's pause before it (at least GAP_MIN). The warp then maps
 * each line's spoken span onto its TURNS window, and PINS nail story events to the spoken word inside a
 * line ("Helm!" → helm pops, "Reng, usuk, plafon …" → each layer lifts, …).
 *
 * All times here are VO-take seconds (Scribe word starts of the takes as generated, words.ts); the
 * composition plays the whole edit, VO included, at PACE (1.14×) and ./vo holds the takes pre-tempo'd.
 */
import {type Chunk} from './kit/QuickCaptions';
import {EV, FPS, SEC, type Speaker, TURNS} from './story';
import {LINES} from './words';

if (LINES.length !== TURNS.length) throw new Error(`words.ts has ${LINES.length} lines, TURNS has ${TURNS.length}`);

/** Shortest pause between two lines (take seconds). */
const GAP_MIN = 0.3;

/** [line index, word index, story seconds]: the story event lands on that word's start. */
const PINS: [number, number, number][] = [
	// hook: x-ray on "rangka atap kayu", baja wipe on "baja ringan"
	[0, 2, EV.xray[0]],
	[0, 6, EV.bajaWipe[0]],
	// masjid: Joko's "Kedua"
	[2, 9, EV.kedua],
	// tahap 1: "Barang", "terpal", "em ce be", "dimatiin", "dilepas"
	[6, 4, EV.perabotA[0]],
	[6, 8, EV.terpal[0]],
	[6, 9, EV.mcb[0]],
	[6, 12, EV.lampOff],
	[6, 14, EV.lampOut],
	// tahap 2: the tile flies on "turunin"; "Helm!"; rows come off on "Genteng"
	[9, 2, EV.throwTile[0]],
	[10, 1, EV.helm],
	[10, 2, EV.gentengOff[0]],
	// tahap 3: "dari atas", then each layer on its name; "kopong"
	[12, 4, EV.atasBawah],
	[12, 7, EV.layers.reng],
	[12, 8, EV.layers.usuk],
	[12, 9, EV.layers.plafon],
	[12, 10, EV.layers.gording],
	[12, 12, EV.layers.kudaKuda],
	[13, 4, EV.kopong],
	// tahap 4: "ring balok" glows, crack on "harus", patch on "utuh", drill on "angkur"
	[14, 3, EV.ringGlow[0]],
	[14, 8, EV.crack[0]],
	[14, 14, EV.patch[0]],
	[14, 16, EV.angkur[0]],
	// tahap 5: "dirakit", "dinaikin", "Jaraknya", "bracing"; Joko's "sekrupnya"
	[15, 3, EV.rakit[0]],
	[15, 7, EV.naik[0]],
	[15, 9, EV.jarak[0]],
	[15, 15, EV.bracing[0]],
	[17, 4, EV.sekrup],
	// tahap 6: "pasang reng", "jaraknya", "Genteng naik lagi", "bubungan"
	[18, 2, EV.reng[0]],
	[18, 4, EV.rengJarak[0]],
	[18, 8, EV.gentengOn[0]],
	[18, 11, EV.listplang[0]],
	// tahap 7: panels slide in on "plafon"
	[19, 2, EV.panel[0]],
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

/** Word windows per pemeran on the story clock (drives the mouths). */
export const SPOKEN: Record<Exclude<Speaker, 'narr'>, {start: number; end: number}[]> = {darmo: [], joko: [], jefri: []};
PLACED.forEach((p, i) => {
	const who = TURNS[i].who;
	if (who === 'narr') return;
	for (const w of p.words) SPOKEN[who].push({start: storyT(p.at + w[0]), end: storyT(p.at + w[1])});
});

// ---------------------------------------------------------------------------
// Captions: per line, chunks of [word count, text?, key?]; time = first word's start
// ---------------------------------------------------------------------------

type Spec = [number, string?, Chunk['key']?];
const CC: Spec[][] = [
	/* 01 hook */ [[2], [3, 'RANGKA ATAP KAYU', 'red'], [1], [2, 'BAJA RINGAN?', 'green'], [2], [1], [2], [2]],
	/* 02 darmo */ [[2], [3], [1], [1, 'RAYAP', 'red'], [2], [2], [3], [3, 'siapin apa aja?']],
	/* 03 joko */ [[1], [1], [1, 'BIAYA', 'yellow'], [1], [1], [1], [3], [1], [2], [2, 'MUSIM KEMARAU', 'yellow']],
	/* 04 darmo */ [[1], [2, 'perlu dikabarin?']],
	/* 05 joko */ [[2], [2], [3], [3]],
	/* 06 darmo */ [[1], [2], [2, 'ketua RT-nya'], [2], [2]],
	/* 07 narr */ [[2], [2, 'KOSONGIN RUMAH', 'yellow'], [2], [2], [1, 'TERPAL', 'yellow'], [3, 'MCB', 'yellow'], [1], [2]],
	/* 08 jefri */ [[2], [2], [2, 'sendiri Pak!']],
	/* 09 joko */ [[1, 'BERDUA', 'green'], [1, 'Jef!']],
	/* 10 narr */ [[2], [2, 'TURUNIN GENTENG', 'yellow']],
	/* 11 joko */ [[1, 'Jef!'], [1, 'HELM!', 'red'], [2], [1, 'DILEMPAR', 'red'], [2], [1], [2, 'PAKAI LAGI', 'green']],
	/* 12 narr */ [[1], [2, 'DISUSUN BERDIRI', 'green'], [2], [1]],
	/* 13 narr */ [[2], [1], [2, 'DARI ATAS', 'yellow'], [2], [1, 'RENG', 'yellow'], [1, 'USUK', 'yellow'], [1, 'PLAFON', 'yellow'], [1, 'GORDING', 'yellow'], [1], [1, 'KUDA-KUDA', 'yellow']],
	/* 14 joko */ [[2], [2], [1, 'KOPONG', 'red']],
	/* 15 narr */ [[2], [1], [2, 'RING BALOK', 'yellow'], [3], [3], [3], [1, 'UTUH', 'green'], [1], [1, 'ANGKUR', 'green']],
	/* 16 narr */ [[2], [1], [3, 'DIRAKIT DI BAWAH', 'green'], [2], [1], [2], [3, '±1 meter', 'yellow'], [1], [1, 'BRACING', 'green']],
	/* 17 jefri */ [[1], [2, 'banget Pak!']],
	/* 18 joko */ [[1], [1], [1, 'KUAT', 'green'], [1], [2, 'SEKRUPNYA LENGKAP', 'green']],
	/* 19 narr */ [[2], [1], [1, 'RENG', 'yellow'], [2], [2, 'UKURAN GENTENG', 'yellow'], [3], [2]],
	/* 20 narr */ [[2], [1, 'PLAFON', 'yellow'], [1], [2, 'PALING AKHIR', 'green'], [2], [1]],
	/* 21 darmo */ [[1], [3]],
	/* 22 joko */ [[2], [3, 'NGGAK DIMAKAN RAYAP', 'green'], [1]],
	/* 23 recap */ [[2], [2], [3], [3], [2], [2], [2]],
	/* 24 cta (locked) */ [[2], [2], [3, 'cara yang bener?'], [3, 'Cari aja di'], [3, 'caritukang.co', 'yellow'], [3, 'Cek review-nya dulu'], [3, 'sebelum memesan yaa']],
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
	s('swoosh', EV.xray[0], 0.35),
	s('ting', EV.bajaWipe[0] + 0.3, 0.45),
	// tahap 1
	s('swoosh', EV.glide[0] + 0.2, 0.45),
	s('swoosh', EV.terpal[0], 0.3),
	s('clank', EV.mcb[0] + 0.15, 0.5),
	s('pop', EV.lampOff, 0.4),
	s('creak', EV.sofaGag[0] + 0.3, 0.45),
	// tahap 2
	s('crack', EV.throwTile[1], 0.7),
	s('pop', EV.helm, 0.5),
	...[0, 1, 2, 3, 4].map((i) => s('clank', EV.stack[0] + 0.4 + i * 1.3, 0.22)),
	// tahap 3
	s('creak', EV.layers.reng, 0.35),
	s('creak', EV.layers.usuk, 0.35),
	s('slump', EV.layers.plafon + 0.2, 0.5),
	s('creak', EV.layers.gording, 0.4),
	s('creak', EV.layers.kudaKuda, 0.5),
	s('pop', EV.kopong - 1.5, 0.45),
	// tahap 4
	s('ting', EV.ringGlow[0], 0.4),
	s('crack', EV.crack[0], 0.55),
	s('sand', EV.patch[0], 0.45),
	s('buzz', EV.angkur[0] + 0.2, 0.55),
	// tahap 5
	...[0, 1, 2].map((i) => s('clank', EV.rakit[0] + i * 0.9, 0.4)),
	s('swoosh', EV.naik[0], 0.3),
	s('clank', EV.bracing[0], 0.5),
	s('clank', EV.nok[0], 0.4),
	s('pop', EV.sekrup, 0.45),
	// tahap 6
	...[0, 1, 2].map((i) => s('hammer', EV.reng[0] + i * 0.7, 0.4)),
	...[0, 1, 2].map((i) => s('clank', EV.gentengOn[0] + i * 0.8, 0.22)),
	s('hammer', EV.listplang[0], 0.4),
	// tahap 7
	s('clank', EV.hollow[0], 0.35),
	s('swoosh', EV.panel[0], 0.3),
	s('clank', EV.lampOn - 0.2, 0.35),
	s('ting', EV.lampOn, 0.5),
	// beres
	s('swoosh', EV.perabotBack[0], 0.3),
	// rangkuman: one ding per card (RecapCards: win[0] + 0.25 + i × 0.32)
	...[0, 1, 2, 3, 4, 5].map((i) => s('ding', SEC.recap[0] + 0.25 + i * 0.32, 0.28)),
	// ajakan
	s('swoosh', SEC.cta[0], 0.45),
	{file: 'pop', at: wStart(CTA, 10), vol: 0.4},
	s('swoosh', SEC.back[0], 0.3),
];
