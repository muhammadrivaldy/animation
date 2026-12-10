// from animation-bank: pak-darmo v2 — do not edit here; update it in the bank (update_asset)
/**
 * Pak Darmo — pemeran caritukang. Ketua RT · 60 tahun. Dituakan warga; muncul waktu urusan izin renovasi, tetangga terganggu, atau kerja bakti.
 *
 * Built on Tokoh Stickman. The identity (face shape, skin, hair, lashes) is locked so
 * Pak Darmo looks the same in every video; the wardrobe below is the signature default
 * and any scene may override it. Pose, expression, tool and animation pass through.
 *
 * Voice is locked too: every line Pak Darmo speaks uses VOICE (ElevenLabs). Drive the mouth
 * with talk={mouthOpen(t, words)} from the VO word timings (mouthOpen is re-exported here).
 */
import React from 'react';
import {Tokoh, type TokohProps} from './tokoh-stickman';

export {mouthOpen, type SpokenWord} from './tokoh-stickman';

/** Locked ElevenLabs voice for Pak Darmo. Never swap it per video. */
export const VOICE = {
	voiceId: 'tX4zpyB6s34no1FgD0Mm',
	voiceName: 'Arthur - Wise Indonesian Narrator',
	model: 'eleven_v4',
	language: 'id',
	delivery: 'Pelan, kalem dan berwibawa, hangat seperti bapak yang dituakan; sesekali bercanda.',
} as const;

type Identity = 'faceShape' | 'skin' | 'hair' | 'hairColor' | 'lashes';
export type PakDarmoProps = Omit<TokohProps, Identity>;

const IDENTITY: Pick<TokohProps, Identity> = {faceShape: 'tembem', skin: '#C08A5E', hair: 'botak', hairColor: '#B9B4AE', lashes: false};
const WARDROBE: PakDarmoProps = {outfit: 'batik', shirtColor: '#7A3E22', pantsColor: '#2B2C2E', headwear: 'peci', eyewear: 'kacamata'};

export const PakDarmo: React.FC<PakDarmoProps> = (props) => <Tokoh {...WARDROBE} {...props} {...IDENTITY} />;
