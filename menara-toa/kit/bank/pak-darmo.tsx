// from animation-bank: pak-darmo v1 — do not edit here; update it in the bank (update_asset)
/**
 * Pak Darmo — pemeran caritukang. Ketua RT · 60 tahun. Dituakan warga; muncul waktu urusan izin renovasi, tetangga terganggu, atau kerja bakti.
 *
 * Built on Tokoh Stickman. The identity (face shape, skin, hair, lashes) is locked so
 * Pak Darmo looks the same in every video; the wardrobe below is the signature default
 * and any scene may override it. Pose, expression, tool and animation pass through.
 */
import React from 'react';
import {Tokoh, type TokohProps} from './tokoh-stickman';

type Identity = 'faceShape' | 'skin' | 'hair' | 'hairColor' | 'lashes';
export type PakDarmoProps = Omit<TokohProps, Identity>;

const IDENTITY: Pick<TokohProps, Identity> = {faceShape: 'tembem', skin: '#C08A5E', hair: 'botak', hairColor: '#B9B4AE', lashes: false};
const WARDROBE: PakDarmoProps = {outfit: 'batik', shirtColor: '#7A3E22', pantsColor: '#2B2C2E', headwear: 'peci', eyewear: 'kacamata'};

export const PakDarmo: React.FC<PakDarmoProps> = (props) => <Tokoh {...WARDROBE} {...props} {...IDENTITY} />;
