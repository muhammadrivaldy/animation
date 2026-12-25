// from animation-bank: pak-bambang v1 — do not edit here; update it in the bank (update_asset)
/**
 * Pak Bambang — pemeran caritukang. Polisi · 45 tahun. Tegas tapi ramah; muncul waktu bahas keamanan rumah atau tukang nakal yang kabur bawa DP.
 *
 * Built on Tokoh Stickman. The identity (face shape, skin, hair, lashes) is locked so
 * Pak Bambang looks the same in every video; the wardrobe below is the signature default
 * and any scene may override it. Pose, expression, tool and animation pass through.
 */
import React from 'react';
import {Tokoh, type TokohProps} from './tokoh-stickman';

type Identity = 'faceShape' | 'skin' | 'hair' | 'hairColor' | 'lashes';
export type PakBambangProps = Omit<TokohProps, Identity>;

const IDENTITY: Pick<TokohProps, Identity> = {faceShape: 'kotak', skin: '#A86F4C', hair: 'cepak', hairColor: '#1F1A18', lashes: false};
const WARDROBE: PakBambangProps = {outfit: 'polisi', shirtColor: '#8C6A43', pantsColor: '#4E3B28', headwear: 'topi-polisi', hatColor: '#7A5A38'};

export const PakBambang: React.FC<PakBambangProps> = (props) => <Tokoh {...WARDROBE} {...props} {...IDENTITY} />;
