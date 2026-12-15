/**
 * Reels / IG cover (locked Poster style, kit/Thumbnail.tsx): the hook's worst moment, with the hook as the title.
 * Render: npx remotion still septic-tank/index.ts SepticTankThumbnail out/septic-tank-thumbnail.png
 * Frame: wide section from the house down to the well water: the tank, the seep plume and the brown water above the title.
 */
import React from 'react';
import {type CamPose, Scene} from './SepticTankVideo';
import {ThumbnailPoster} from './kit/Thumbnail';

export type ThumbProps = {t: number; pose: CamPose};

export const T = 5.6;
export const POSE: CamPose = {p: [5.2, 1.0, 14.0], tg: [5.0, -2.3, 0], fov: 38};

export const Thumbnail: React.FC<Partial<ThumbProps>> = ({t = T, pose = POSE}) => (
	<ThumbnailPoster scene={<Scene t={t} pose={pose} />} top="Air sumur bening" big="Tercemar" bottom="gara-gara" pill="septic tank asal" />
);
