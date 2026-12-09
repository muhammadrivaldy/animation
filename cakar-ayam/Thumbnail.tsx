/**
 * Reels / IG cover (locked Poster style, kit/Thumbnail.tsx): the hook's tilted, cracked house at its worst
 * moment, seen head-on so the sinking right side reads, with the hook as the title.
 * Render: npx remotion still cakar-ayam/index.ts CakarAyamThumbnail out/cakar-ayam-thumbnail.png
 * Try a pose: add --props='{"t":9.6,"pose":{"p":[…],"tg":[…],"fov":40}}'
 */
import React from 'react';
import {type CamPose, Scene} from './CakarAyamVideo';
import {ThumbnailPoster} from './kit/Thumbnail';

export type ThumbProps = {t: number; pose: CamPose};

/** Story time of the frozen frame: end of the hook, tilt and cracks at their peak. */
export const T = 9.6;
/** Head-on with a low target, so the house fills the upper half and the title owns the bottom. */
export const POSE: CamPose = {p: [1.5, 2.4, 17], tg: [0.3, 0.2, -3], fov: 40};

export const Thumbnail: React.FC<Partial<ThumbProps>> = ({t = T, pose = POSE}) => (
	<ThumbnailPoster scene={<Scene t={t} pose={pose} />} top="Rumah bisa" big="Miring" bottom="kalau pondasinya" pill="asal" />
);
