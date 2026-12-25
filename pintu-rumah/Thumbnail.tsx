/**
 * Reels / IG cover (locked Poster style, kit/Thumbnail.tsx): the morning after, Mas Bima's front door hanging off
 * its lock edge with the pins on the step, seen from the yard, with the hook as the title.
 * Render: npx remotion still pintu-rumah/index.ts PintuRumahThumbnail out/pintu-rumah-thumbnail.png
 * Try a pose: add --props='{"t":5.0,"pose":{"p":[…],"tg":[…],"fov":40}}'
 */
import React from 'react';
import {type CamPose, Scene} from './PintuRumahVideo';
import {ThumbnailPoster} from './kit/Thumbnail';

export type ThumbProps = {t: number; pose: CamPose};

/** Story time of the frozen frame: the hook's last beat, the door already forced (daylight). */
export const T = 5.6;
/** From the yard, a little off the door's front, so the hung-off leaf and the open doorway read in the upper half. */
export const POSE: CamPose = {p: [6.6, 1.9, 2.0], tg: [2.6, 0.75, -1.9], fov: 40};

export const Thumbnail: React.FC<Partial<ThumbProps>> = ({t = T, pose = POSE}) => (
	<ThumbnailPoster scene={<Scene t={t} pose={pose} />} top="Baru semalam" big="Kemalingan" bottom="padahal pintunya" pill="dikunci" />
);
