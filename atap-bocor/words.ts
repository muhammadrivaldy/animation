/**
 * Word timings per VO line: Scribe (eleven_scribe_v1) word timestamps of the takes, in take seconds
 * (before the 1.14× tempo). Same order as TURNS, one entry per file in ./vo. Audio tags are dropped.
 * Takes: assets/audio/atap-bocor/vo-takes/NN-sec-a.mp3 (eleven_v4, Jonathan Wiratama, one take each).
 * 15-cta is the locked CTA take reused from rumah-baru-retak (same text).
 */

type W = [number, number, string];
const L = (file: string, words: W[]) => ({file, words});

export const LINES: {file: string; words: W[]}[] = [
	L('01-hook', [[0.08, 0.4, 'Udah'], [0.44, 0.64, 'tiga'], [0.8, 1.2, 'kali'], [1.32, 2.04, 'ditambal,'], [2.24, 2.72, 'atapnya'], [2.8, 3.04, 'tetep'], [3.08, 3.52, 'bocor'], [3.6, 3.84, 'tiap'], [3.893, 4.56, 'hujan.']]),
	L('02-m1', [[0, 0.16, 'Yang'], [0.28, 0.88, 'ditambal'], [0.96, 1.2, 'cuma'], [1.24, 1.28, 'di'], [1.36, 1.52, 'atas'], [1.6, 2.52, 'tetesan.'], [2.72, 3.36, 'Padahal'], [3.52, 3.84, 'airnya'], [3.92, 4.24, 'masuk'], [4.32, 4.48, 'dari'], [4.56, 4.72, 'tempat'], [4.8, 5.52, 'lain.']]),
	L('03-s1', [[0.08, 1.0, 'Solusinya:'], [1.2, 1.44, 'cari'], [1.52, 1.92, 'sumbernya'], [1.96, 2.16, 'dari'], [2.24, 2.92, 'atas.'], [3.12, 3.44, 'Ikutin'], [3.52, 3.76, 'bekas'], [3.84, 4.0, 'air'], [4.04, 4.08, 'di'], [4.12, 4.64, 'kayu,'], [4.68, 4.96, 'tambal'], [5.04, 5.08, 'di'], [5.12, 5.76, 'situ.']]),
	L('04-m2', [[0, 0.32, 'Genteng'], [0.4, 0.8, 'retak'], [0.88, 1.08, 'atau'], [1.12, 1.44, 'geser'], [1.52, 1.92, 'dikit'], [2.12, 2.64, 'aja,'], [2.72, 2.88, 'air'], [2.96, 3.28, 'hujan'], [3.36, 3.76, 'langsung'], [3.84, 4.16, 'masuk'], [4.2, 4.4, 'lewat'], [4.48, 5.2, 'celahnya.']]),
	L('05-s2', [[0, 0.32, 'Ganti'], [0.4, 0.72, 'genteng'], [0.8, 0.88, 'yang'], [1.0, 1.68, 'retak,'], [1.76, 2.0, 'terus'], [2.08, 2.32, 'susun'], [2.4, 2.8, 'ulang'], [2.88, 3.2, 'sampai'], [3.28, 3.76, 'kaitnya'], [3.96, 4.16, 'pas'], [4.24, 4.32, 'dan'], [4.4, 4.96, 'tumpangannya'], [5.08, 5.68, 'rapat.']]),
	L('06-m3', [[0, 0.4, 'Atap'], [0.48, 0.56, 'yang'], [0.64, 0.96, 'terlalu'], [1.12, 1.52, 'landai'], [1.68, 2.0, 'bikin'], [2.12, 2.24, 'air'], [2.28, 2.64, 'hujan'], [2.8, 3.12, 'balik'], [3.24, 3.52, 'masuk'], [3.6, 3.84, 'lewat'], [3.893, 4.24, 'sambungan'], [4.4, 5.12, 'genteng.']]),
	L('07-s3', [[0, 0.4, 'Ikutin'], [0.48, 1.12, 'kemiringan'], [1.2, 1.6, 'minimal'], [1.68, 2.6, 'gentengnya.'], [2.88, 3.12, 'Genteng'], [3.2, 3.76, 'keramik'], [3.84, 4.32, 'biasanya'], [4.4, 4.8, 'sekitar'], [4.96, 5.12, 'tiga'], [5.2, 5.36, 'puluh'], [5.44, 5.84, 'derajat'], [5.92, 6.0, 'ke'], [6.08, 6.88, 'atas.']]),
	L('08-m4', [[0, 0.4, 'Adukan'], [0.48, 0.72, 'semen'], [0.8, 0.96, 'di'], [1.0, 1.28, 'nok'], [1.36, 1.52, 'bisa'], [1.68, 2.48, 'retak,'], [2.56, 2.88, 'air'], [2.96, 3.36, 'masuk'], [3.44, 3.6, 'dari'], [3.64, 3.92, 'puncak'], [4.0, 4.64, 'atap.']]),
	L('09-s4', [[0, 0.48, 'Lapisi'], [0.56, 0.8, 'nok'], [0.88, 1.04, 'pakai'], [1.12, 1.52, 'pelapis'], [1.6, 1.68, 'yang'], [1.72, 2.56, 'lentur,'], [2.64, 2.8, 'biar'], [2.88, 3.04, 'nggak'], [3.2, 3.44, 'retak'], [3.52, 3.72, 'kena'], [3.76, 4.16, 'panas'], [4.24, 4.32, 'dan'], [4.4, 5.2, 'hujan.']]),
	L('10-m5', [[0, 0.56, 'Pertemuan'], [0.64, 0.96, 'atap'], [1.0, 1.2, 'sama'], [1.28, 1.76, 'tembok'], [1.84, 2.08, 'cuma'], [2.16, 2.48, 'ditutup'], [2.56, 3.52, 'adukan,'], [3.6, 4.24, 'lama-lama'], [4.32, 4.8, 'retak'], [4.88, 4.96, 'dan'], [5.04, 5.92, 'rembes.']]),
	L('11-s5', [[0, 0.32, 'Pasang'], [0.4, 1.36, 'flashing,'], [1.44, 1.68, 'lis'], [1.72, 1.92, 'seng'], [2.0, 2.08, 'yang'], [2.16, 2.32, 'masuk'], [2.4, 2.44, 'ke'], [2.48, 3.28, 'tembok,'], [3.36, 3.68, 'terus'], [3.84, 4.16, 'kunci'], [4.24, 4.4, 'pakai'], [4.48, 5.2, 'sealant.']]),
	L('12-m6', [[0, 0.32, 'Talang'], [0.4, 0.72, 'mampet'], [0.8, 1.2, 'daun'], [1.28, 1.6, 'bikin'], [1.72, 1.84, 'air'], [1.96, 2.72, 'meluap,'], [2.8, 3.28, 'balik'], [3.36, 3.68, 'masuk'], [3.76, 3.84, 'ke'], [3.92, 4.08, 'bawah'], [4.2, 4.88, 'genteng.']]),
	L('13-s6', [[0, 0.48, 'Bersihin'], [0.6, 0.88, 'talang'], [0.96, 1.28, 'sebelum'], [1.36, 1.6, 'musim'], [1.64, 2.4, 'hujan,'], [2.48, 2.72, 'dan'], [2.8, 3.44, 'pastiin'], [3.52, 4.0, 'miringnya'], [4.08, 4.48, 'ngalir'], [4.52, 4.56, 'ke'], [4.64, 4.84, 'pipa'], [4.88, 5.6, 'turun.']]),
	L('14-recap', [[0, 0.24, 'Enam'], [0.32, 0.48, 'hal'], [0.56, 1.36, 'kecil,'], [1.4, 1.84, 'tapi'], [2.0, 2.4, 'nentuin'], [2.48, 2.8, 'rumahmu'], [2.88, 3.2, 'kering'], [3.32, 3.493, 'atau'], [3.547, 4.08, 'nggak.']]),
	L('15-cta', [[0.16, 0.4, 'Butuh'], [0.44, 0.72, 'tukang'], [0.76, 0.8, 'yang'], [0.84, 1.12, 'ngerti'], [1.16, 1.36, 'cara'], [1.4, 1.44, 'yang'], [1.52, 2.16, 'bener?'], [2.4, 2.64, 'Cari'], [2.72, 3.04, 'aja'], [3.12, 3.2, 'di'], [3.28, 3.68, 'caritukang'], [3.76, 3.84, 'dot'], [3.92, 4.36, 'ko.'], [4.56, 4.72, 'Cek'], [4.8, 5.2, 'review-nya'], [5.24, 5.52, 'dulu'], [5.6, 5.84, 'sebelum'], [5.92, 6.24, 'memesan'], [6.32, 6.8, 'yaa.']]),
];
