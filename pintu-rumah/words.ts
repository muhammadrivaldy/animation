/**
 * Word timings per VO line: Scribe (eleven_scribe_v1) word timestamps of the takes, in take seconds
 * (before the 1.14× tempo). Same order as TURNS, one entry per file in ./vo. Audio tags are dropped.
 * Takes: assets/audio/pintu-rumah/vo-takes/NN-sec.mp3 (eleven_v4, Jonathan Wiratama, one take each, 2026-12-21).
 */

type W = [number, number, string];
const L = (file: string, words: W[]) => ({file, words});

export const LINES: {file: string; words: W[]}[] = [
	L('01-hook', [[0.272, 0.36, 'Baru'], [0.4, 0.8, 'semalam'], [0.933, 2.08, 'ditempatin,'], [2.12, 2.56, 'pintunya'], [2.6, 2.72, 'udah'], [2.76, 3.84, 'dikunci,'], [3.88, 4.32, 'tapi'], [4.48, 4.88, 'paginya'], [4.933, 5.92, 'kemalingan.']]),
	L('02-m1', [[0, 0.64, 'Ternyata'], [0.72, 1.12, 'pintunya'], [1.2, 1.36, 'buka'], [1.4, 1.44, 'ke'], [1.52, 2.32, 'luar,'], [2.4, 2.8, 'jadi'], [2.88, 3.44, 'engselnya'], [3.52, 3.6, 'ada'], [3.68, 3.76, 'di'], [3.84, 4.4, 'luar.'], [4.64, 4.8, 'Pen'], [4.88, 5.28, 'engselnya'], [5.4, 6.16, 'dicabut,'], [6.2, 6.64, 'pintunya'], [6.72, 7.4, 'diangkat.'], [7.6, 8.08, 'Kuncinya'], [8.12, 8.24, 'nggak'], [8.32, 8.4, 'ada'], [8.48, 9.36, 'gunanya.']]),
	L('03-s1', [[0.08, 1.0, 'Solusinya:'], [1.2, 1.44, 'pintu'], [1.6, 1.84, 'rumah'], [1.92, 2.4, 'sebaiknya'], [2.48, 2.72, 'buka'], [2.8, 2.88, 'ke'], [2.92, 3.52, 'dalam.'], [3.68, 4.32, 'Engselnya'], [4.4, 4.48, 'ada'], [4.56, 4.64, 'di'], [4.68, 5.24, 'dalam,'], [5.36, 5.68, 'maling'], [5.72, 5.84, 'nggak'], [5.88, 6.08, 'bisa'], [6.12, 6.88, 'nyentuh.']]),
	L('04-m2', [[0, 0.24, 'Kalau'], [0.28, 0.64, 'pintunya'], [0.72, 1.12, 'terlanjur'], [1.2, 1.36, 'buka'], [1.44, 1.52, 'ke'], [1.6, 2.32, 'luar,'], [2.44, 2.72, 'engsel'], [2.8, 3.12, 'biasa'], [3.16, 3.6, 'pennya'], [3.76, 4.08, 'gampang'], [4.2, 4.64, 'dicabut'], [4.693, 4.8, 'dari'], [4.88, 5.6, 'luar.']]),
	L('05-s2', [[0, 0.32, 'Ganti'], [0.4, 0.68, 'pakai'], [0.72, 1.2, 'engsel'], [1.28, 1.52, 'anti'], [1.56, 2.08, 'maling.'], [2.56, 2.72, 'Ada'], [2.8, 3.04, 'pasak'], [3.12, 4.0, 'pengaman,'], [4.2, 4.4, 'jadi'], [4.56, 4.96, 'pintunya'], [5.04, 5.2, 'tetap'], [5.28, 5.413, 'nggak'], [5.44, 5.6, 'bisa'], [5.68, 6.32, 'diangkat'], [6.4, 6.8, 'walau'], [6.88, 7.12, 'pennya'], [7.24, 8.0, 'dicabut.']]),
	L('06-m3', [[0, 0.293, 'Tapi'], [0.4, 0.88, 'aula'], [0.96, 1.12, 'beda'], [1.2, 1.76, 'cerita.'], [2.32, 2.56, 'Waktu'], [2.64, 3.52, 'kebakaran,'], [3.6, 4.0, 'ratusan'], [4.08, 4.32, 'orang'], [4.48, 4.88, 'panik'], [4.92, 5.12, 'lari'], [5.16, 5.2, 'ke'], [5.28, 5.68, 'pintu.'], [6.16, 6.4, 'Kalau'], [6.44, 6.8, 'pintunya'], [6.88, 7.04, 'buka'], [7.12, 7.2, 'ke'], [7.28, 7.92, 'dalam,'], [8.0, 8.4, 'desakan'], [8.48, 8.8, 'orang'], [8.88, 9.12, 'malah'], [9.16, 9.36, 'bikin'], [9.44, 9.76, 'pintunya'], [9.88, 10.64, 'ketutup.']]),
	L('07-s3', [[0, 0.64, 'Makanya'], [0.88, 1.16, 'pintu'], [1.2, 1.44, 'ruang'], [1.56, 1.92, 'ramai'], [2.0, 2.48, 'wajib'], [2.52, 2.72, 'buka'], [2.8, 2.84, 'ke'], [2.88, 3.52, 'luar,'], [3.6, 3.92, 'searah'], [4.0, 4.16, 'orang'], [4.24, 4.72, 'menyelamatkan'], [4.8, 5.2, 'diri.'], [5.68, 6.0, 'Pasang'], [6.08, 6.32, 'palang'], [6.4, 7.04, 'dorong,'], [7.12, 7.44, 'sekali'], [7.48, 7.84, 'dorong'], [8.08, 8.4, 'langsung'], [8.48, 9.2, 'kebuka.']]),
	L('08-recap', [[0, 0.28, 'Pintu'], [0.32, 0.72, 'rumah'], [0.8, 1.44, 'ngelindungin'], [1.52, 1.68, 'dari'], [1.76, 1.84, 'yang'], [1.92, 2.04, 'mau'], [2.08, 2.64, 'masuk.'], [3.12, 3.36, 'Pintu'], [3.44, 3.92, 'aula'], [4.08, 4.72, 'nyelametin'], [4.8, 4.88, 'yang'], [4.92, 5.04, 'mau'], [5.12, 5.92, 'keluar.']]),
	L('09-cta', [[0.16, 0.4, 'Butuh'], [0.44, 0.64, 'tukang'], [0.72, 0.8, 'yang'], [0.84, 1.12, 'ngerti'], [1.16, 1.36, 'cara'], [1.4, 1.44, 'yang'], [1.52, 2.16, 'bener?'], [2.4, 2.64, 'Cari'], [2.72, 3.04, 'aja'], [3.12, 3.2, 'di'], [3.28, 3.76, 'caritukang'], [3.84, 3.92, 'dot'], [4.0, 4.44, 'ko.'], [4.64, 4.8, 'Cek'], [4.88, 5.28, 'review-nya'], [5.32, 5.68, 'dulu'], [5.76, 5.92, 'sebelum'], [6.0, 6.4, 'memesan'], [6.48, 6.96, 'yaa.']]),
];

/** True while the words above are estimates (no VO in ./vo yet). */
export const ESTIMATED = false;
