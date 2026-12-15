// from animation-bank: bu-rina v1 — do not edit here; update it in the bank (update_asset)
/**
 * Bu Rina — pemeran caritukang. Pemilik rumah · 34 tahun. Ibu muda yang lagi benerin rumahnya sendiri. Dia yang ketemu masalah, bingung, lalu cari tukang lewat caritukang.co di HP-nya.
 *
 * Built on Tokoh Stickman. The identity (face shape, skin, hair, lashes) is locked so
 * Bu Rina looks the same in every video; the wardrobe below is the signature default
 * and any scene may override it. Pose, expression, tool and animation pass through.
 */
import React from 'react';
import {Tokoh, type TokohProps} from './tokoh-stickman';

type Identity = 'faceShape' | 'skin' | 'hair' | 'hairColor' | 'lashes';
export type BuRinaProps = Omit<TokohProps, Identity>;

const IDENTITY: Pick<TokohProps, Identity> = {faceShape: 'oval', skin: '#E8B98F', hair: 'panjang', hairColor: '#2E2522', lashes: true};
const WARDROBE: BuRinaProps = {outfit: 'kemeja', shirtColor: '#7FA88F', pantsColor: '#46506A', headwear: 'kerudung', hatColor: '#C9707A'};

export const BuRina: React.FC<BuRinaProps> = (props) => <Tokoh {...WARDROBE} {...props} {...IDENTITY} />;
