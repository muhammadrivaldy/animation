/**
 * Word timings per VO line: Scribe (eleven_scribe_v1) word timestamps of the takes, in take seconds
 * (before the 1.14× tempo). Same order as TURNS, one entry per file in ./vo. Audio tags are dropped.
 * Takes: assets/audio/rumah-baru-retak/vo-takes/NN-sec-a.mp3 (eleven_v4, Jonathan Wiratama, one take each).
 */

type W = [number, number, string];
const L = (file: string, words: W[]) => ({file, words});

export const LINES: {file: string; words: W[]}[] = [
	L('01-hook', [[0.272, 0.36, 'Baru'], [0.4, 0.96, 'setahun'], [1.04, 2.0, 'ditempatin,'], [2.08, 2.56, 'dindingnya'], [2.64, 2.8, 'udah'], [2.96, 3.28, 'retak'], [3.32, 3.36, 'di'], [3.44, 4.32, 'mana-mana.']]),
	L('02-m1', [[0, 0.72, 'Biasanya'], [0.8, 1.04, 'mulai'], [1.12, 1.28, 'dari'], [1.36, 1.52, 'besi'], [1.6, 2.08, 'kolom.'], [2.48, 3.12, 'Sambungannya'], [3.2, 3.36, 'cuma'], [3.44, 3.84, 'ditumpuk'], [4.0, 4.56, 'pendek,'], [4.64, 4.96, 'diikat'], [5.04, 5.76, 'asal.']]),
	L('03-s1', [[0.08, 1.0, 'Solusinya:'], [1.2, 1.6, 'sambungan'], [1.68, 1.84, 'besi'], [1.92, 2.32, 'numpuk'], [2.4, 2.8, 'sekitar'], [2.92, 3.12, 'empat'], [3.28, 3.44, 'puluh'], [3.52, 3.76, 'kali'], [3.84, 4.68, 'diameternya.'], [4.88, 5.12, 'Cek'], [5.2, 5.44, 'sebelum'], [5.52, 6.16, 'dicor.']]),
	L('04-m2', [[0, 0.24, 'Kalau'], [0.36, 0.64, 'besinya'], [0.72, 1.04, 'nempel'], [1.12, 1.2, 'ke'], [1.32, 2.16, 'bekisting,'], [2.2, 2.32, 'nggak'], [2.4, 2.48, 'ada'], [2.56, 2.8, 'selimut'], [2.88, 3.44, 'beton.'], [3.84, 4.24, 'Besinya'], [4.32, 4.48, 'bakal'], [4.56, 5.52, 'karatan.']]),
	L('05-s2', [[0, 0.48, 'Ganjal'], [0.56, 0.72, 'pakai'], [0.8, 1.04, 'beton'], [1.12, 1.92, 'decking,'], [2.0, 2.56, 'biasanya'], [2.64, 2.96, 'sekitar'], [3.12, 3.24, 'dua'], [3.28, 3.56, 'setengah'], [3.6, 4.4, 'senti,'], [4.48, 4.64, 'biar'], [4.72, 5.12, 'besinya'], [5.2, 5.52, 'ketutup'], [5.64, 6.32, 'beton.']]),
	L('06-m3', [[0, 0.4, 'Kayu'], [0.48, 0.64, 'dan'], [0.72, 1.2, 'sampah'], [1.28, 1.84, 'ketinggalan'], [1.88, 1.92, 'di'], [2.0, 2.16, 'dalam'], [2.28, 3.28, 'bekisting,'], [3.44, 3.6, 'ikut'], [3.72, 4.08, 'kecor'], [4.32, 4.56, 'jadi'], [4.64, 4.8, 'titik'], [4.88, 5.6, 'lemah.']]),
	L('07-s3', [[0, 0.48, 'Bersihin'], [0.56, 0.8, 'dalam'], [0.88, 1.36, 'bekisting'], [1.44, 1.68, 'sebelum'], [1.84, 2.52, 'dicor.'], [2.8, 3.04, 'Foto'], [3.12, 3.76, 'dulu,'], [3.8, 3.92, 'biar'], [4.0, 4.16, 'ada'], [4.2, 4.56, 'bukti'], [4.64, 4.88, 'isinya'], [4.96, 5.76, 'bersih.']]),
	L('08-m4', [[0, 0.32, 'Habis'], [0.48, 1.2, 'dicor,'], [1.28, 1.68, 'beton'], [1.733, 2.16, 'dibiarin'], [2.24, 2.56, 'kering'], [2.64, 2.8, 'kena'], [2.88, 3.56, 'panas.'], [3.76, 4.08, 'Muncul'], [4.16, 4.56, 'retak'], [4.64, 5.28, 'susut.']]),
	L('09-s4', [[0, 0.4, 'Rawat'], [0.52, 1.32, 'betonnya:'], [1.6, 2.08, 'siram'], [2.16, 2.48, 'atau'], [2.56, 2.88, 'tutup'], [2.96, 3.12, 'karung'], [3.2, 3.92, 'basah,'], [4.0, 4.56, 'biasanya'], [4.64, 5.04, 'sekitar'], [5.2, 5.4, 'tujuh'], [5.44, 6.08, 'hari.']]),
	L('10-m5', [[0, 0.4, 'Dinding'], [0.48, 0.56, 'yang'], [0.64, 0.8, 'cuma'], [0.88, 1.2, 'nempel'], [1.28, 1.36, 'ke'], [1.44, 1.92, 'kolom'], [2.16, 2.4, 'bakal'], [2.48, 2.88, 'retak'], [2.96, 3.36, 'lurus'], [3.4, 3.44, 'di'], [3.52, 4.48, 'sambungannya.']]),
	L('11-s5', [[0, 0.32, 'Pasang'], [0.4, 1.12, 'stek,'], [1.24, 1.44, 'besi'], [1.6, 1.92, 'pendek'], [1.973, 2.08, 'dari'], [2.16, 2.48, 'kolom'], [2.56, 2.88, 'masuk'], [2.96, 3.0, 'ke'], [3.04, 3.84, 'dinding,'], [3.92, 4.56, 'biasanya'], [4.64, 4.88, 'tiap'], [4.96, 5.44, 'sekitar'], [5.48, 5.6, 'enam'], [5.68, 5.8, 'puluh'], [5.84, 6.64, 'senti.']]),
	L('12-m6', [[0, 0.32, 'Tanah'], [0.4, 0.72, 'urug'], [0.8, 0.88, 'yang'], [0.92, 1.04, 'nggak'], [1.093, 1.84, 'dipadatkan'], [2.0, 2.24, 'bikin'], [2.28, 2.56, 'lantai'], [2.64, 3.52, 'turun,'], [3.6, 4.24, 'keramiknya'], [4.4, 4.56, 'ikut'], [4.68, 5.28, 'retak.']]),
	L('13-s6', [[0, 0.56, 'Padatkan'], [0.64, 0.96, 'urugan'], [1.04, 1.12, 'per'], [1.2, 2.0, 'lapis,'], [2.08, 2.72, 'biasanya'], [2.8, 3.2, 'sekitar'], [3.28, 3.4, 'dua'], [3.44, 3.6, 'puluh'], [3.68, 4.48, 'senti,'], [4.56, 4.88, 'baru'], [4.96, 5.2, 'bikin'], [5.253, 5.44, 'lantai'], [5.52, 6.24, 'kerja.']]),
	L('14-recap', [[0, 0.24, 'Enam'], [0.32, 0.48, 'hal'], [0.56, 1.36, 'kecil,'], [1.4, 1.76, 'tapi'], [1.84, 2.24, 'nentuin'], [2.32, 2.72, 'rumahmu'], [2.8, 3.12, 'kuat'], [3.2, 3.4, 'atau'], [3.44, 4.0, 'nggak.']]),
	L('15-cta', [[0.16, 0.4, 'Butuh'], [0.44, 0.72, 'tukang'], [0.76, 0.8, 'yang'], [0.84, 1.12, 'ngerti'], [1.16, 1.36, 'cara'], [1.4, 1.44, 'yang'], [1.52, 2.16, 'bener?'], [2.4, 2.64, 'Cari'], [2.72, 3.04, 'aja'], [3.12, 3.2, 'di'], [3.28, 3.68, 'caritukang'], [3.76, 3.84, 'dot'], [3.92, 4.36, 'ko.'], [4.56, 4.72, 'Cek'], [4.8, 5.2, 'review-nya'], [5.24, 5.52, 'dulu'], [5.6, 5.84, 'sebelum'], [5.92, 6.24, 'memesan'], [6.32, 6.8, 'yaa.']]),
];
