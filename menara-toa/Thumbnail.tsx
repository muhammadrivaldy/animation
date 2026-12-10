/**
 * Reels / IG cover (locked Poster style, kit/Thumbnail.tsx): the hook's leaning, cracked menara at its worst
 * moment, with the hook as the title.
 * Render: npx remotion still menara-toa/index.ts MenaraToaThumbnail out/menara-toa-thumbnail.png
 * Try a pose: add --props='{"t":9.6,"pose":{"p":[…],"tg":[…],"fov":40}}'
 */
import React from 'react';
import {type CamPose, Scene} from './MenaraToaVideo';
import {ThumbnailPoster} from './kit/Thumbnail';

export type ThumbProps = {t: number; pose: CamPose};

/** Story time of the frozen frame: end of the hook, lean and cracks at their peak. */
export const T = 4.8;
/** The whole menara in the upper half, musholla beside it; the title owns the bottom. */
export const POSE: CamPose = {p: [6.0, 1.2, 21], tg: [0.6, 3.4, -2], fov: 44};

export const Thumbnail: React.FC<Partial<ThumbProps>> = ({t = T, pose = POSE}) => (
	<ThumbnailPoster scene={<Scene t={t} pose={pose} />} top="Menara TOA bisa" big="Roboh" bottom="kalau bangunnya" pill="asal" />
);
