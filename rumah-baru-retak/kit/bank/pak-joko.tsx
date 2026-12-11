// from animation-bank: pak-joko v2 — do not edit here; update it in the bank (update_asset)
/**
 * Pak Joko — pemeran caritukang. Tukang senior · 52 tahun. Tukang bangunan 25 tahun, rambut mulai beruban, kerja rapi dan jujur. Dia yang datang bawa solusi di bagian akhir video.
 *
 * Built on Tokoh Stickman. The identity (face shape, skin, hair, lashes) is locked so
 * Pak Joko looks the same in every video; the wardrobe below is the signature default
 * and any scene may override it. Pose, expression, tool and animation pass through.
 *
 * Voice is locked too: every line Pak Joko speaks uses VOICE (ElevenLabs). Drive the mouth
 * with talk={mouthOpen(t, words)} from the VO word timings (mouthOpen is re-exported here).
 */
import React from 'react';
import {Tokoh, type TokohProps} from './tokoh-stickman';

export {mouthOpen, type SpokenWord} from './tokoh-stickman';

/** Locked ElevenLabs voice for Pak Joko. Never swap it per video. */
export const VOICE = {
	voiceId: 'eNhgT85TrqoNsbRMRksy',
	voiceName: 'Rudi - Easygoing and Warm',
	model: 'eleven_v4',
	language: 'id',
	delivery: 'Santai, hangat dan yakin, sedikit serak; menjelaskan dengan sabar seperti tukang senior.',
} as const;

type Identity = 'faceShape' | 'skin' | 'hair' | 'hairColor' | 'lashes';
export type PakJokoProps = Omit<TokohProps, Identity>;

const IDENTITY: Pick<TokohProps, Identity> = {faceShape: 'kotak', skin: '#B97C50', hair: 'cepak', hairColor: '#8E8A86', lashes: false};
const WARDROBE: PakJokoProps = {outfit: 'rompi-proyek', shirtColor: '#5C6B7A', pantsColor: '#3E4656', headwear: 'helm-proyek', hatColor: '#F2C14E'};

export const PakJoko: React.FC<PakJokoProps> = (props) => <Tokoh {...WARDROBE} {...props} {...IDENTITY} />;
