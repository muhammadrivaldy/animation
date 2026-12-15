/**
 * Reels / IG cover (locked Poster style, kit/Thumbnail.tsx): the hook's worst moment, with the hook as the title.
 * Render: npx remotion still atap-bocor/index.ts AtapBocorThumbnail out/atap-bocor-thumbnail.png
 * Frame: end of M1, the x-ray path runs from the drip back up to the real source (red pulse).
 */
import React from 'react';
import {type CamPose, Scene} from './AtapBocorVideo';
import {ThumbnailPoster} from './kit/Thumbnail';

export type ThumbProps = {t: number; pose: CamPose};

export const T = 9.7;
export const POSE: CamPose = {p: [3.6, 3.0, 5.6], tg: [1.4, 2.1, -0.7], fov: 46};

export const Thumbnail: React.FC<Partial<ThumbProps>> = ({t = T, pose = POSE}) => (
	<ThumbnailPoster scene={<Scene t={t} pose={pose} />} top="Udah 3× ditambal" big="Bocor" bottom="gara-gara nambalnya" pill="salah" />
);
