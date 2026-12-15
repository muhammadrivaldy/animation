/**
 * Word timings per VO line: Scribe (eleven_scribe_v1) word timestamps of the takes, in take seconds
 * (before the 1.14× tempo). Same order as TURNS, one entry per file in ./vo. Audio tags are dropped.
 * Takes: assets/audio/tembok-rembes/vo-takes/NN-sec-a.mp3 (eleven_v4, Jonathan Wiratama, one take each).
 * 13-cta is the locked CTA take reused from rumah-baru-retak (same text).
 */

type W = [number, number, string];
const L = (file: string, words: W[]) => ({file, words});

export const LINES: {file: string; words: W[]}[] = [
	L('01-hook', [[0.16, 0.44, 'Baru'], [0.48, 0.8, 'dicat'], [0.88, 1.6, 'ulang,'], [1.68, 2.08, 'temboknya'], [2.16, 2.32, 'udah'], [2.373, 3.04, 'menggelembung'], [3.12, 3.2, 'dan'], [3.32, 3.84, 'berjamur'], [3.96, 4.56, 'lagi.']]),
	L('02-m1', [[0, 0.24, 'Air'], [0.32, 0.72, 'tanah'], [0.8, 1.04, 'naik'], [1.12, 1.2, 'ke'], [1.32, 2, 'tembok,'], [2.08, 2.4, 'karena'], [2.48, 2.8, 'bagian'], [2.88, 3.36, 'bawahnya'], [3.4, 3.52, 'nggak'], [3.56, 3.92, 'dikasih'], [4.08, 4.8, 'trasram.']]),
	L('03-s1', [[0.08, 1, 'Solusinya:'], [1.2, 1.52, 'pasang'], [1.6, 2.36, 'trasram,'], [2.56, 2.96, 'adukan'], [3.04, 3.2, 'kedap'], [3.28, 3.52, 'air'], [3.6, 3.68, 'di'], [3.733, 3.84, 'bawah'], [3.92, 4.56, 'tembok,'], [4.64, 4.96, 'sekitar'], [5.12, 5.28, 'tiga'], [5.36, 5.52, 'puluh'], [5.6, 5.92, 'senti'], [6, 6.16, 'dari'], [6.2, 6.88, 'lantai.']]),
	L('04-m2', [[0, 0.24, 'Nggak'], [0.32, 0.88, 'hujan'], [1.12, 1.36, 'tapi'], [1.44, 1.6, 'tetep'], [1.68, 2.44, 'basah?'], [2.72, 2.96, 'Bisa'], [3.2, 3.44, 'jadi'], [3.6, 3.92, 'pipa'], [3.96, 4, 'di'], [4.08, 4.24, 'dalam'], [4.32, 4.64, 'tembok'], [4.72, 5.6, 'bocor.']]),
	L('05-s2', [[0, 0.32, 'Tutup'], [0.4, 0.64, 'semua'], [0.72, 1.36, 'keran,'], [1.44, 1.68, 'cek'], [1.84, 2.08, 'meteran'], [2.16, 2.68, 'air.'], [2.88, 3.12, 'Kalau'], [3.2, 3.36, 'masih'], [3.44, 4.24, 'muter,'], [4.28, 4.8, 'bongkar'], [4.88, 5.04, 'dan'], [5.2, 5.44, 'ganti'], [5.52, 6.4, 'sambungannya.']]),
	L('06-m3', [[0, 0.4, 'Tembok'], [0.56, 0.88, 'dicat'], [0.96, 1.2, 'waktu'], [1.28, 1.6, 'acian'], [1.68, 1.84, 'masih'], [1.92, 2.64, 'basah.'], [2.88, 3.2, 'Airnya'], [3.28, 4.16, 'kejebak,'], [4.32, 4.64, 'catnya'], [4.68, 5.68, 'menggelembung.']]),
	L('07-s3', [[0, 0.32, 'Tunggu'], [0.4, 0.72, 'acian'], [0.8, 0.96, 'kering'], [1.04, 1.76, 'dulu,'], [1.84, 2.48, 'biasanya'], [2.56, 2.96, 'sekitar'], [3.12, 3.36, 'dua'], [3.52, 3.84, 'sampai'], [3.88, 4, 'empat'], [4.16, 4.88, 'minggu,'], [4.96, 5.28, 'baru'], [5.36, 5.52, 'pakai'], [5.6, 5.76, 'cat'], [5.88, 6.56, 'dasar.']]),
	L('08-m4', [[0, 0.4, 'Retak'], [0.48, 0.56, 'di'], [0.64, 0.88, 'tembok'], [0.96, 1.2, 'luar'], [1.28, 1.68, 'dibiarin'], [1.76, 2.56, 'aja,'], [2.64, 2.88, 'jadi'], [2.92, 3.12, 'jalan'], [3.2, 3.44, 'masuk'], [3.52, 3.6, 'air'], [3.68, 4.48, 'hujan.']]),
	L('09-s4', [[0, 0.4, 'Lebarin'], [0.48, 0.8, 'dikit'], [0.88, 1.92, 'retaknya,'], [2.12, 2.32, 'isi'], [2.4, 2.64, 'pakai'], [2.72, 2.96, 'filler'], [3.04, 3.12, 'yang'], [3.16, 4, 'lentur,'], [4.2, 4.4, 'baru'], [4.48, 4.72, 'dicat'], [4.84, 5.44, 'lagi.']]),
	L('10-m5', [[0, 0.32, 'Tembok'], [0.4, 0.64, 'luar'], [0.72, 0.96, 'cuma'], [1.04, 1.28, 'dicat'], [1.48, 2.12, 'biasa.'], [2.32, 2.56, 'Kena'], [2.613, 2.88, 'hujan'], [2.96, 3.76, 'terus,'], [3.88, 4.16, 'airnya'], [4.24, 4.64, 'meresap'], [4.68, 4.72, 'ke'], [4.8, 5.44, 'dalam.']]),
	L('11-s5', [[0, 0.48, 'Lapisi'], [0.56, 0.8, 'tembok'], [0.88, 1.12, 'luar'], [1.2, 1.44, 'pakai'], [1.52, 1.68, 'cat'], [1.76, 2.32, 'waterproof'], [2.36, 2.48, 'dua'], [2.56, 3.36, 'lapis,'], [3.44, 3.6, 'biar'], [3.68, 3.84, 'air'], [3.88, 4.24, 'hujan'], [4.28, 4.4, 'nggak'], [4.48, 5.2, 'meresap.']]),
	L('12-recap', [[0, 0.24, 'Lima'], [0.32, 0.48, 'hal'], [0.56, 1.2, 'kecil,'], [1.36, 1.76, 'tapi'], [1.84, 2.24, 'nentuin'], [2.32, 2.72, 'tembokmu'], [2.8, 3.12, 'kering'], [3.2, 3.32, 'atau'], [3.36, 3.92, 'nggak.']]),
		L('13-cta', [[0.16, 0.4, 'Butuh'], [0.44, 0.72, 'tukang'], [0.76, 0.8, 'yang'], [0.84, 1.12, 'ngerti'], [1.16, 1.36, 'cara'], [1.4, 1.44, 'yang'], [1.52, 2.16, 'bener?'], [2.4, 2.64, 'Cari'], [2.72, 3.04, 'aja'], [3.12, 3.2, 'di'], [3.28, 3.68, 'caritukang'], [3.76, 3.84, 'dot'], [3.92, 4.36, 'ko.'], [4.56, 4.72, 'Cek'], [4.8, 5.2, 'review-nya'], [5.24, 5.52, 'dulu'], [5.6, 5.84, 'sebelum'], [5.92, 6.24, 'memesan'], [6.32, 6.8, 'yaa.']]),
];
