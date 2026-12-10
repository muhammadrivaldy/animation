/**
 * Pemeran — the named cast of the caritukang videos, built on the Tokoh rig.
 *
 * Each pemeran locks an identity (face shape, skin, hair, lashes) so the same
 * person looks the same in every video. Wardrobe has a signature default that a
 * scene may change (Pak Joko without his helmet at home, say). Pose, expression,
 * the held tool and animation pass straight through to Tokoh.
 */
import React from 'react';
import {Tokoh, type TokohProps} from './Tokoh';

type Identity = 'faceShape' | 'skin' | 'hair' | 'hairColor' | 'lashes';
export type PemeranProps = Omit<TokohProps, Identity>;

export type PemeranInfo = {
	name: string;
	role: string;
	bio: string;
	identity: Pick<TokohProps, Identity>;
	wardrobe: Omit<TokohProps, Identity>;
};

export const PAK_JOKO: PemeranInfo = {
	name: 'Pak Joko',
	role: 'Tukang senior · 52 tahun',
	bio: 'Tukang bangunan 25 tahun, rambut mulai beruban, kerja rapi dan jujur. Dia yang datang bawa solusi di bagian akhir video.',
	identity: {faceShape: 'kotak', skin: '#B97C50', hair: 'cepak', hairColor: '#8E8A86', lashes: false},
	wardrobe: {outfit: 'rompi-proyek', shirtColor: '#5C6B7A', pantsColor: '#3E4656', headwear: 'helm-proyek', hatColor: '#F2C14E'},
};

export const BU_RINA: PemeranInfo = {
	name: 'Bu Rina',
	role: 'Pemilik rumah · 34 tahun',
	bio: 'Ibu muda yang lagi benerin rumahnya sendiri. Dia yang ketemu masalah, bingung, lalu cari tukang lewat caritukang.co di HP-nya.',
	identity: {faceShape: 'oval', skin: '#E8B98F', hair: 'panjang', hairColor: '#2E2522', lashes: true},
	wardrobe: {outfit: 'kemeja', shirtColor: '#7FA88F', pantsColor: '#46506A', headwear: 'kerudung', hatColor: '#C9707A'},
};

export const JEFRI: PemeranInfo = {
	name: 'Jefri',
	role: 'Tukang muda bandel · 22 tahun',
	bio: 'Tukang muda yang suka ngaret, kerja asal jadi, ogah pakai helm dan lebih sering main HP. Contoh tukang yang bikin rumah bermasalah.',
	identity: {faceShape: 'oval', skin: '#C68E62', hair: 'emo', hairColor: '#17161A', lashes: false},
	wardrobe: {outfit: 'kaos', shirtColor: '#2B2C2E', pantsColor: '#3F5D8A', headwear: 'none'},
};

export const PAK_BAMBANG: PemeranInfo = {
	name: 'Pak Bambang',
	role: 'Polisi · 45 tahun',
	bio: 'Polisi yang tegas tapi ramah. Muncul waktu bahas keamanan rumah atau tukang nakal yang kabur bawa DP.',
	identity: {faceShape: 'kotak', skin: '#A86F4C', hair: 'cepak', hairColor: '#1F1A18', lashes: false},
	wardrobe: {outfit: 'polisi', shirtColor: '#8C6A43', pantsColor: '#4E3B28', headwear: 'topi-polisi', hatColor: '#7A5A38'},
};

export const MBAK_DINDA: PemeranInfo = {
	name: 'Mbak Dinda',
	role: 'Arsitek · 28 tahun',
	bio: 'Arsitek muda yang teliti. Dia yang jelasin desain, ukuran dan hitungan biaya pakai bahasa yang gampang dimengerti.',
	identity: {faceShape: 'hati', skin: '#F0C7A0', hair: 'bob', hairColor: '#4A2E22', lashes: true},
	wardrobe: {outfit: 'kemeja', shirtColor: '#F7F5F0', pantsColor: '#2B2C2E', headwear: 'none', eyewear: 'kacamata'},
};

export const MAS_AGUS: PemeranInfo = {
	name: 'Mas Agus',
	role: 'Teknisi listrik & AC · 30 tahun',
	bio: 'Teknisi panggilan yang cekatan buat urusan listrik, pompa air dan AC. Datang tepat waktu dengan sabuk perkakas lengkap.',
	identity: {faceShape: 'bulat', skin: '#D9A577', hair: 'jambul', hairColor: '#2E2522', lashes: false},
	wardrobe: {outfit: 'teknisi', shirtColor: '#6B8FB5', pantsColor: '#2B3A55', headwear: 'topi', hatColor: '#2F6DB5'},
};

export const PAK_DARMO: PemeranInfo = {
	name: 'Pak Darmo',
	role: 'Ketua RT · 60 tahun',
	bio: 'Pak RT yang dituakan warga. Muncul waktu urusan izin renovasi, tetangga yang terganggu suara bor, atau kerja bakti.',
	identity: {faceShape: 'tembem', skin: '#C08A5E', hair: 'botak', hairColor: '#B9B4AE', lashes: false},
	wardrobe: {outfit: 'batik', shirtColor: '#7A3E22', pantsColor: '#2B2C2E', headwear: 'peci', eyewear: 'kacamata'},
};

const make = (info: PemeranInfo): React.FC<PemeranProps> => {
	const C: React.FC<PemeranProps> = (props) => <Tokoh {...info.wardrobe} {...props} {...info.identity} />;
	C.displayName = info.name.replace(/\s/g, '');
	return C;
};

export const PakJoko = make(PAK_JOKO);
export const BuRina = make(BU_RINA);
export const Jefri = make(JEFRI);
export const PakBambang = make(PAK_BAMBANG);
export const MbakDinda = make(MBAK_DINDA);
export const MasAgus = make(MAS_AGUS);
export const PakDarmo = make(PAK_DARMO);
