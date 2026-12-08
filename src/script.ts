import {PHASES, s} from './timeline';

/** All on-screen Indonesian text, in one place. */

export const TITLE = {
	intro: {title: 'Bangun Rumah dari Nol', sub: '6 tahap penting yang jarang kelihatan'},
	outro: {title: 'Kuat dari yang Nggak Kelihatan', sub: 'Simpan buat referensi bangun rumahmu!'},
};

export const STEPS = [
	{step: 1, title: 'Galian & Lantai Kerja', ...PHASES.galian},
	{step: 2, title: 'Pondasi Cakar Ayam', ...PHASES.cakarAyam},
	{step: 3, title: 'Balok Sloof', ...PHASES.sloof},
	{step: 4, title: 'Kolom Praktis & Dinding Hebel', ...PHASES.dinding},
	{step: 5, title: 'Instalasi Pipa Air & Listrik', ...PHASES.mep},
	{step: 6, title: 'Ring Balok & Rangka Atap Baja Ringan', ...PHASES.atap},
];

/** Narration shown as subtitles (no voice-over). Chunks share the window by length. */
export const NARRATION: {from: number; to: number; chunks: string[]}[] = [
	{
		from: PHASES.intro.from + s(0.3),
		to: PHASES.intro.to,
		chunks: ['Pernah penasaran gimana rumah dibangun dari nol?', 'Yuk, kita bedah lapis demi lapis!'],
	},
	{
		from: PHASES.galian.from + s(0.2),
		to: PHASES.galian.to,
		chunks: [
			'Semua dimulai dari galian tanah, biasanya sekitar 1 meter.',
			'Dasarnya diratakan, lalu dicor tipis ±5 cm — namanya lantai kerja.',
			'Biar pondasi nggak langsung kena tanah.',
		],
	},
	{
		from: PHASES.cakarAyam.from + s(0.2),
		to: PHASES.cakarAyam.to,
		chunks: [
			'Di setiap titik kolom ada pondasi cakar ayam.',
			'Di dalam betonnya ada anyaman besi…',
			'…inilah yang bikin pondasi kuat menahan beban.',
		],
	},
	{
		from: PHASES.sloof.from + s(0.2),
		to: PHASES.sloof.to,
		chunks: ['Lalu semua pondasi diikat balok sloof…', '…supaya beban rumah rata dan nggak turun sebelah.'],
	},
	{
		from: PHASES.dinding.from + s(0.2),
		to: PHASES.dinding.to,
		chunks: [
			'Kolom praktis berdiri di sudut dan tiap sekitar 3 meter.',
			'Dinding hebel dipasang di antaranya.',
			'Ringan, rapi, dan cepat.',
		],
	},
	{
		from: PHASES.mep.from + s(0.2),
		to: PHASES.mep.to,
		chunks: [
			'Sebelum diplester, pipa air bersih dan air kotor ditanam dulu.',
			'Jalur kabel listrik juga, dari MCB ke saklar.',
		],
	},
	{
		from: PHASES.atap.from + s(0.2),
		to: PHASES.atap.to,
		chunks: [
			'Ring balok mengunci bagian atas dinding.',
			'Lalu rangka atap baja ringan dipasang di atasnya.',
			'Beban atap turun lewat kolom, sampai ke pondasi.',
		],
	},
	{
		from: PHASES.outro.from + s(0.2),
		to: PHASES.outro.to + 1,
		chunks: ['Rumah yang kuat dimulai dari bagian yang nggak kelihatan.'],
	},
];
