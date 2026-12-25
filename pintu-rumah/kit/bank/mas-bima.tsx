// from animation-bank: mas-bima v1 — do not edit here; update it in the bank (update_asset)
/**
 * Mas Bima — pemeran caritukang. Pemilik rumah baru · 28 tahun. Karyawan muda yang baru beli dan baru pindah ke
 * rumah pertamanya; ramah, agak ceroboh soal keamanan rumah, belajar dari pengalaman (kemalingan di malam pertama).
 *
 * Built on Tokoh Stickman. The identity (face shape, skin, hair, lashes) is locked so Mas Bima looks the same in
 * every video; the wardrobe below is the signature default and any scene may override it. Pose, expression, tool
 * and animation pass through.
 */
import React from 'react';
import {Tokoh, type TokohProps} from './tokoh-stickman';

type Identity = 'faceShape' | 'skin' | 'hair' | 'hairColor' | 'lashes';
export type MasBimaProps = Omit<TokohProps, Identity>;

const IDENTITY: Pick<TokohProps, Identity> = {faceShape: 'oval', skin: '#D9A57A', hair: 'belah-tengah', hairColor: '#231B17', lashes: false};
const WARDROBE: MasBimaProps = {outfit: 'kemeja-kotak', shirtColor: '#3C6E9E', pantsColor: '#4B4A46', headwear: 'none'};

export const MasBima: React.FC<MasBimaProps> = (props) => <Tokoh {...WARDROBE} {...props} {...IDENTITY} />;
