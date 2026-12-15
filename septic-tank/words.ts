/**
 * Word timings per VO line: Scribe (eleven_scribe_v1) word timestamps of the takes, in take seconds
 * (before the 1.14× tempo). Same order as TURNS, one entry per file in ./vo. Audio tags are dropped.
 * Takes: assets/audio/septic-tank/vo-takes/NN-sec.mp3 (eleven_v4, Jonathan Wiratama, one take each).
 * 11-cta is the locked CTA take reused from korsleting-listrik (same text).
 */

type W = [number, number, string];
const L = (file: string, words: W[]) => ({file, words});

export const LINES: {file: string; words: W[]}[] = [
	L('01-hook', [[0.08, 0.32, 'Air'], [0.4, 0.88, 'sumurmu'], [0.96, 1.92, 'bening,'], [1.96, 2.32, 'tapi'], [2.4, 2.56, 'bisa'], [2.64, 2.96, 'kecampur'], [3, 3.6, 'kotoran'], [3.68, 3.84, 'kalau'], [3.92, 4.16, 'septic'], [4.24, 4.48, 'tank-nya'], [4.6, 5.28, 'asal.']]),
	L('02-m1', [[0, 0.4, 'Septic'], [0.48, 0.96, 'tank-nya'], [1.04, 1.28, 'cuma'], [1.36, 1.76, 'beberapa'], [1.96, 2.16, 'meter'], [2.24, 2.4, 'dari'], [2.48, 2.96, 'sumur.'], [3.36, 4.08, 'Rembesannya'], [4.16, 4.8, 'merambat'], [4.84, 5.04, 'lewat'], [5.16, 5.76, 'tanah.']]),
	L('03-s1', [[0.16, 1.08, 'Solusinya:'], [1.28, 1.68, 'jauhin'], [1.76, 2.08, 'septic'], [2.16, 2.32, 'tank'], [2.373, 2.48, 'dari'], [2.56, 3.28, 'sumur,'], [3.4, 3.84, 'biasanya'], [3.92, 4.32, 'sekitar'], [4.4, 4.68, 'sepuluh'], [4.72, 5.28, 'meter.']]),
	L('04-m2', [[0, 0.48, 'Dasarnya'], [0.56, 0.8, 'cuma'], [0.88, 1.6, 'tanah,'], [1.68, 1.92, 'tanpa'], [2, 2.56, 'lantai.'], [2.96, 3.68, 'Kotorannya'], [3.76, 4.16, 'langsung'], [4.24, 4.64, 'meresap'], [4.68, 4.72, 'ke'], [4.8, 4.96, 'air'], [5.04, 5.76, 'tanah.']]),
	L('05-s2', [[0, 0.32, 'Pakai'], [0.36, 0.64, 'tangki'], [0.76, 1.12, 'kedap'], [1.2, 1.28, 'yang'], [1.4, 1.76, 'dasarnya'], [1.88, 2.8, 'tertutup.'], [2.92, 3.04, 'Air'], [3.16, 3.76, 'olahannya'], [3.92, 4.24, 'baru'], [4.28, 4.8, 'dialirin'], [4.84, 4.88, 'ke'], [5, 5.84, 'resapan.']]),
	L('06-m3', [[0, 0.48, 'Tangkinya'], [0.52, 0.64, 'nggak'], [0.68, 1.04, 'dikasih'], [1.12, 1.28, 'pipa'], [1.4, 1.92, 'udara.'], [2.32, 2.72, 'Gasnya'], [2.8, 3.68, 'numpuk,'], [3.8, 4.08, 'WC'], [4.16, 4.88, 'bau,'], [5, 5.36, 'bahkan'], [5.44, 5.6, 'bisa'], [5.64, 6.48, 'meledak.']]),
	L('07-s3', [[0, 0.32, 'Pasang'], [0.4, 0.64, 'pipa'], [0.76, 1.12, 'udara'], [1.173, 1.28, 'dari'], [1.36, 2.24, 'tangki,'], [2.32, 2.72, 'naik'], [2.84, 3.04, 'sampai'], [3.08, 3.12, 'di'], [3.2, 3.44, 'atas'], [3.52, 4.16, 'atap,'], [4.24, 4.4, 'biar'], [4.48, 4.72, 'gasnya'], [4.8, 5.6, 'keluar.']]),
	L('08-m4', [[0, 0.96, 'Bertahun-tahun'], [1, 1.2, 'nggak'], [1.28, 1.6, 'pernah'], [1.68, 2.32, 'disedot.'], [2.64, 3.12, 'Lumpurnya'], [3.2, 4, 'penuh,'], [4.08, 4.64, 'WC'], [4.76, 4.88, 'jadi'], [4.96, 5.76, 'mampet.']]),
	L('09-s4', [[0, 0.4, 'Sedot'], [0.52, 1.36, 'berkala,'], [1.44, 2.08, 'biasanya'], [2.24, 2.48, 'dua'], [2.64, 2.96, 'sampai'], [3.04, 3.2, 'tiga'], [3.28, 3.52, 'tahun'], [3.64, 4.32, 'sekali,'], [4.4, 4.8, 'sebelum'], [4.88, 5.28, 'lumpurnya'], [5.32, 6, 'penuh.']]),
	L('10-recap', [[0, 0.32, 'Empat'], [0.4, 0.48, 'hal'], [0.56, 1.36, 'kecil,'], [1.4, 1.68, 'tapi'], [1.72, 2.16, 'nentuin'], [2.24, 2.32, 'air'], [2.4, 2.96, 'sumurmu'], [3.04, 3.44, 'aman'], [3.52, 3.68, 'atau'], [3.76, 4.4, 'nggak.']]),
	L('11-cta', [[0.16, 0.4, 'Butuh'], [0.44, 0.72, 'tukang'], [0.76, 0.8, 'yang'], [0.84, 1.12, 'ngerti'], [1.16, 1.36, 'cara'], [1.4, 1.44, 'yang'], [1.52, 2.16, 'bener?'], [2.4, 2.64, 'Cari'], [2.72, 3.04, 'aja'], [3.12, 3.2, 'di'], [3.28, 3.68, 'caritukang'], [3.76, 3.84, 'dot'], [3.92, 4.36, 'ko.'], [4.56, 4.72, 'Cek'], [4.8, 5.2, 'review-nya'], [5.24, 5.52, 'dulu'], [5.6, 5.84, 'sebelum'], [5.92, 6.24, 'memesan'], [6.32, 6.8, 'yaa.']]),
];
