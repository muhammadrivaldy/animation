/**
 * Reels / IG cover (locked Poster style, kit/Thumbnail.tsx): the hook's cracked one-year-old house at its
 * worst moment, with the hook as the title.
 * Render: npx remotion still rumah-baru-retak/index.ts RumahBaruRetakThumbnail out/rumah-baru-retak-thumbnail.png
 * Try a pose: add --props='{"t":4.0,"pose":{"p":[…],"tg":[…],"fov":40}}'
 */
import React from 'react';
import {type CamPose, Scene} from './RumahBaruRetakVideo';
import {ThumbnailPoster} from './kit/Thumbnail';

export type ThumbProps = {t: number; pose: CamPose};

/** Story time of the frozen frame: end of the hook, cracks fully grown. */
export const T = 4.1;
/** 3/4 front-right so the cracked right wall reads, house in the upper half. */
export const POSE: CamPose = {p: [8.6, 2.6, 12.5], tg: [0.6, 0.6, -3.0], fov: 40};

export const Thumbnail: React.FC<Partial<ThumbProps>> = ({t = T, pose = POSE}) => (
	<ThumbnailPoster scene={<Scene t={t} pose={pose} />} top="Baru setahun" big="Retak" bottom="gara-gara kerjanya" pill="asal" />
);
