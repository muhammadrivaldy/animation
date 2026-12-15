/**
 * Word timings per VO line: Scribe (eleven_scribe_v1) word timestamps of the takes, in take seconds
 * (before the 1.14× tempo). Same order as TURNS, one entry per file in ./vo. Audio tags are dropped.
 * Takes: assets/audio/korsleting-listrik/vo-takes/NN-sec-a.mp3 (eleven_v4, Jonathan Wiratama, one take each).
 * 13-cta is the locked CTA take reused from tembok-rembes (same text).
 */

type W = [number, number, string];
const L = (file: string, words: W[]) => ({file, words});

export const LINES: {file: string; words: W[]}[] = [
	L('01-hook', [[0.08, 0.64, 'Colokannya'], [0.72, 1.68, 'numpuk,'], [1.72, 2.24, 'tiba-tiba'], [2.48, 2.8, 'asap'], [2.88, 3.28, 'keluar'], [3.36, 3.52, 'dari'], [3.6, 4.4, 'plafon.']]),
	L('02-m1', [[0, 0.28, 'Satu'], [0.32, 0.72, 'colokan'], [0.8, 0.96, 'buat'], [1.04, 1.84, 'setrika,'], [1.92, 2.16, 'rice'], [2.24, 2.88, 'cooker,'], [2.92, 3.2, 'sama'], [3.28, 4, 'dispenser.'], [4.4, 4.8, 'Bebannya'], [4.88, 6, 'kebanyakan,'], [6.12, 6.56, 'kontaknya'], [6.64, 7.04, 'panas'], [7.12, 7.28, 'sampai'], [7.36, 8.16, 'meleleh.']]),
	L('03-s1', [[0.08, 1, 'Solusinya:'], [1.2, 1.52, 'alat'], [1.6, 1.68, 'yang'], [1.76, 2, 'dayanya'], [2.08, 2.48, 'besar'], [2.64, 2.96, 'colok'], [3.04, 3.36, 'langsung'], [3.4, 3.44, 'ke'], [3.52, 3.92, 'stopkontak'], [4, 4.72, 'sendiri,'], [4.76, 4.96, 'jangan'], [5.08, 6.08, 'ditumpuk.']]),
	L('04-m2', [[0, 0.32, 'Kabel'], [0.44, 0.8, 'kecil'], [0.84, 1.28, 'dipakai'], [1.36, 1.6, 'buat'], [1.76, 2.56, 'AC'], [2.8, 2.96, 'dan'], [3.04, 3.36, 'pompa'], [3.44, 4, 'air.'], [4.24, 4.72, 'Kabelnya'], [4.88, 5.68, 'panas.']]),
	L('05-s2', [[0, 0.32, 'Ukuran'], [0.4, 0.8, 'kabel'], [0.96, 1.28, 'ikutin'], [1.36, 2.08, 'bebannya:'], [2.32, 2.96, 'biasanya'], [3.04, 3.2, 'dua'], [3.28, 3.52, 'setengah'], [3.6, 3.92, 'mili'], [4, 4.16, 'buat'], [4.24, 5.28, 'stopkontak,'], [5.36, 5.84, 'AC'], [6.08, 6.32, 'pakai'], [6.4, 6.48, 'yang'], [6.56, 6.72, 'lebih'], [6.84, 7.52, 'besar.']]),
	L('06-m3', [[0, 0.32, 'Kabel'], [0.4, 0.48, 'di'], [0.6, 0.72, 'atas'], [0.8, 1.2, 'plafon'], [1.28, 1.44, 'nggak'], [1.493, 2.24, 'dipipain.'], [2.72, 3.12, 'Digigit'], [3.2, 3.92, 'tikus,'], [4, 4.24, 'terus'], [4.28, 5.2, 'korslet.']]),
	L('07-s3', [[0, 0.48, 'Masukin'], [0.56, 0.88, 'kabel'], [0.96, 1.04, 'ke'], [1.16, 1.32, 'pipa'], [1.36, 2.24, 'konduit,'], [2.32, 2.56, 'klem'], [2.64, 3.36, 'rapi,'], [3.44, 3.6, 'biar'], [3.76, 4.08, 'aman'], [4.133, 4.24, 'dari'], [4.32, 5.2, 'tikus.']]),
	L('08-m4', [[0, 0.48, 'Sambungan'], [0.56, 0.96, 'kabel'], [1.04, 1.28, 'cuma'], [1.32, 1.84, 'dililit'], [1.92, 2.08, 'dan'], [2.16, 3.12, 'diisolasi.'], [3.36, 3.84, 'Lama-lama'], [3.92, 4.8, 'longgar,'], [4.92, 5.2, 'terus'], [5.28, 5.6, 'percik'], [5.68, 6.4, 'api.']]),
	L('09-s4', [[0, 0.4, 'Sambung'], [0.48, 0.64, 'pakai'], [0.72, 1.68, 'konektor,'], [1.8, 2.16, 'terus'], [2.24, 2.56, 'taruh'], [2.64, 2.72, 'di'], [2.8, 2.96, 'dalam'], [3.04, 3.28, 'kotak'], [3.36, 3.76, 'sambung'], [3.84, 3.92, 'yang'], [4, 4.8, 'tertutup.']]),
	L('10-m5', [[0, 0.32, 'Satu'], [0.4, 0.96, 'MCB'], [1.04, 1.52, 'besar'], [1.68, 2, 'buat'], [2.08, 2.92, 'serumah.'], [3.2, 3.76, 'Batasnya'], [3.84, 4.24, 'jauh'], [4.32, 4.4, 'di'], [4.52, 4.64, 'atas'], [4.72, 5.12, 'kemampuan'], [5.2, 5.44, 'kabel'], [5.52, 6.32, 'kecil,'], [6.4, 6.8, 'jadi'], [6.88, 7.28, 'kabelnya'], [7.36, 8.48, 'kepanasan,'], [8.52, 8.96, 'tapi'], [9.12, 9.68, 'MCB-nya'], [9.72, 9.84, 'nggak'], [9.92, 10.64, 'turun.']]),
	L('11-s5', [[0, 0.32, 'Pisah'], [0.4, 0.72, 'jalur'], [0.8, 0.88, 'per'], [0.96, 1.6, 'grup,'], [1.68, 2.48, 'MCB-nya'], [2.56, 3.04, 'sesuai'], [3.12, 3.44, 'ukuran'], [3.52, 4.16, 'kabel.'], [4.4, 4.88, 'Korslet'], [4.92, 5.68, 'satu,'], [5.76, 5.84, 'yang'], [5.92, 6.32, 'mati'], [6.48, 6.64, 'cuma'], [6.72, 6.96, 'jalur'], [7.16, 7.68, 'itu.']]),
	L('12-recap', [[0, 0.24, 'Lima'], [0.32, 0.48, 'hal'], [0.56, 1.28, 'kecil,'], [1.36, 1.68, 'tapi'], [1.76, 2.16, 'nentuin'], [2.24, 2.56, 'rumahmu'], [2.72, 3.04, 'aman'], [3.12, 3.28, 'atau'], [3.36, 3.92, 'nggak.']]),
		L('13-cta', [[0.16, 0.4, 'Butuh'], [0.44, 0.72, 'tukang'], [0.76, 0.8, 'yang'], [0.84, 1.12, 'ngerti'], [1.16, 1.36, 'cara'], [1.4, 1.44, 'yang'], [1.52, 2.16, 'bener?'], [2.4, 2.64, 'Cari'], [2.72, 3.04, 'aja'], [3.12, 3.2, 'di'], [3.28, 3.68, 'caritukang'], [3.76, 3.84, 'dot'], [3.92, 4.36, 'ko.'], [4.56, 4.72, 'Cek'], [4.8, 5.2, 'review-nya'], [5.24, 5.52, 'dulu'], [5.6, 5.84, 'sebelum'], [5.92, 6.24, 'memesan'], [6.32, 6.8, 'yaa.']]),
];
