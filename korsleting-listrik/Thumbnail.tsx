/**
 * Reels / IG cover (locked Poster style, kit/Thumbnail.tsx): the hook's worst moment, with the hook as the title.
 * Render: npx remotion still korsleting-listrik/index.ts KorsletingListrikThumbnail out/korsleting-listrik-thumbnail.png
 * Frame: the stacked adapters on the socket, sparking, their cords glowing red.
 */
import React from 'react';
import {type CamPose, Scene} from './KorsletingListrikVideo';
import {ThumbnailPoster} from './kit/Thumbnail';

export type ThumbProps = {t: number; pose: CamPose};

export const T = 2.6;
export const POSE: CamPose = {p: [-1.3, 1.15, -0.75], tg: [-2.35, 1.0, -1.25], fov: 46};

export const Thumbnail: React.FC<Partial<ThumbProps>> = ({t = T, pose = POSE}) => (
	<ThumbnailPoster scene={<Scene t={t} pose={pose} />} top="Colokan numpuk" big="Korslet" bottom="gara-gara" pill="asal pasang" />
);
