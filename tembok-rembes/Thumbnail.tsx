/**
 * Reels / IG cover (locked Poster style, kit/Thumbnail.tsx): the hook's worst moment, with the hook as the title.
 * Render: npx remotion still tembok-rembes/index.ts TembokRembesThumbnail out/tembok-rembes-thumbnail.png
 * Frame: end of the hook, the fresh paint bubbled and the mould spread by the lemari. 
 */
import React from 'react';
import {type CamPose, Scene} from './TembokRembesVideo';
import {ThumbnailPoster} from './kit/Thumbnail';

export type ThumbProps = {t: number; pose: CamPose};

export const T = 4.4;
export const POSE: CamPose = {p: [0.3, 1.25, 1.2], tg: [-2.3, 0.45, -2.3], fov: 44};

export const Thumbnail: React.FC<Partial<ThumbProps>> = ({t = T, pose = POSE}) => (
	<ThumbnailPoster scene={<Scene t={t} pose={pose} />} top="Baru dicat ulang" big="Rembes" bottom="lagi gara-gara" pill="salah urus" />
);
