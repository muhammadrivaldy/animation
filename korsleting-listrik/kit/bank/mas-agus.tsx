// from animation-bank: mas-agus v1 — do not edit here; update it in the bank (update_asset)
/**
 * Mas Agus — pemeran caritukang. Teknisi listrik & AC · 30 tahun. Cekatan; datang tepat waktu dengan sabuk perkakas lengkap.
 *
 * Built on Tokoh Stickman. The identity (face shape, skin, hair, lashes) is locked so
 * Mas Agus looks the same in every video; the wardrobe below is the signature default
 * and any scene may override it. Pose, expression, tool and animation pass through.
 */
import React from 'react';
import {Tokoh, type TokohProps} from './tokoh-stickman';

type Identity = 'faceShape' | 'skin' | 'hair' | 'hairColor' | 'lashes';
export type MasAgusProps = Omit<TokohProps, Identity>;

const IDENTITY: Pick<TokohProps, Identity> = {faceShape: 'bulat', skin: '#D9A577', hair: 'jambul', hairColor: '#2E2522', lashes: false};
const WARDROBE: MasAgusProps = {outfit: 'teknisi', shirtColor: '#6B8FB5', pantsColor: '#2B3A55', headwear: 'topi', hatColor: '#2F6DB5'};

export const MasAgus: React.FC<MasAgusProps> = (props) => <Tokoh {...WARDROBE} {...props} {...IDENTITY} />;
