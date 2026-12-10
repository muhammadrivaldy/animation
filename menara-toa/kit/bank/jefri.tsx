// from animation-bank: jefri v1 — do not edit here; update it in the bank (update_asset)
/**
 * Jefri — pemeran caritukang. Tukang muda bandel · 22 tahun. Suka ngaret, kerja asal jadi, ogah pakai helm dan lebih sering main HP.
 *
 * Built on Tokoh Stickman. The identity (face shape, skin, hair, lashes) is locked so
 * Jefri looks the same in every video; the wardrobe below is the signature default
 * and any scene may override it. Pose, expression, tool and animation pass through.
 */
import React from 'react';
import {Tokoh, type TokohProps} from './tokoh-stickman';

type Identity = 'faceShape' | 'skin' | 'hair' | 'hairColor' | 'lashes';
export type JefriProps = Omit<TokohProps, Identity>;

const IDENTITY: Pick<TokohProps, Identity> = {faceShape: 'oval', skin: '#C68E62', hair: 'emo', hairColor: '#17161A', lashes: false};
const WARDROBE: JefriProps = {outfit: 'kaos', shirtColor: '#2B2C2E', pantsColor: '#3F5D8A', headwear: 'none'};

export const Jefri: React.FC<JefriProps> = (props) => <Tokoh {...WARDROBE} {...props} {...IDENTITY} />;
