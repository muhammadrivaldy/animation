/**
 * Reels / IG cover (locked Poster style, kit/Thumbnail.tsx): the hook's problem frame (x-ray, red
 * rotten wooden frame under the tiles) with the hook as the title.
 * Render: npx remotion still atap-baja-ringan/index.ts AtapBajaRinganThumbnail out/atap-baja-ringan-thumbnail.png
 * Try a pose: add --props='{"t":9.6,"pose":{"p":[…],"tg":[…],"fov":40}}'
 */
import React from 'react';
import {type CamPose, Scene} from './AtapBajaRinganVideo';
import {ThumbnailPoster} from './kit/Thumbnail';

export type ThumbProps = {t: number; pose: CamPose};

/** Story time of the frozen frame: the hook's x-ray, the termite-eaten wooden frame glowing red. */
export const T = 2.2;
/** 3/4 front-right, the house in the upper half so the title owns the bottom. */
export const POSE: CamPose = {p: [8.0, 4.2, 12.5], tg: [0.2, 1.4, -3], fov: 40};

export const Thumbnail: React.FC<Partial<ThumbProps>> = ({t = T, pose = POSE}) => (
	<ThumbnailPoster scene={<Scene t={t} pose={pose} />} top="Atap kayu dimakan" big="Rayap?" bottom="Ganti baja ringan," pill="ini urutannya" />
);
