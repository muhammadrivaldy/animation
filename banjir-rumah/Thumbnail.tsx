/**
 * Reels / IG cover (locked Poster style, kit/Thumbnail.tsx): the hook's downpour with water bursting into
 * the house, with the hook as the title.
 * Render: npx remotion still banjir-rumah/index.ts BanjirRumahThumbnail out/banjir-rumah-thumbnail.png
 * Try a pose: add --props='{"t":3.9,"pose":{"p":[…],"tg":[…],"fov":40}}'
 */
import React from 'react';
import {type CamPose, Scene} from './BanjirRumahVideo';
import {ThumbnailPoster} from './kit/Thumbnail';

export type ThumbProps = {t: number; pose: CamPose};

/** Story time of the frozen frame: water is bursting in at all three points. */
export const T = 3.9;
/** Wide, from the yard side: the whole house, the flooded floor and the yard water, with the roof in frame. */
export const POSE: CamPose = {p: [6.5, 3.4, 17.0], tg: [0.8, -0.9, -2.0], fov: 40};

export const Thumbnail: React.FC<Partial<ThumbProps>> = ({t = T, pose = POSE}) => (
	<ThumbnailPoster scene={<Scene t={t} pose={pose} />} top="Bukan hujannya yang salah" big="Rumahnya" bottom="yang" pill="nggak siap" />
);
