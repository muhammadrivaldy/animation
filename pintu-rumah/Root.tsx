import React from 'react';
import {Composition, Still} from 'remotion';
import {PintuRumahVideo} from './PintuRumahVideo';
import {Thumbnail} from './Thumbnail';
import {FPS} from './story';
import {DURATION} from './timing';

/**
 * Render from the repo root: npx remotion render pintu-rumah/index.ts PintuRumah out/pintu-rumah.mp4
 * Cover: npx remotion still pintu-rumah/index.ts PintuRumahThumbnail out/pintu-rumah-thumbnail.png
 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="PintuRumah" component={PintuRumahVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		{/* Reels / IG cover (locked Poster style, kit/Thumbnail.tsx) */}
		<Still id="PintuRumahThumbnail" component={Thumbnail} width={1080} height={1920} />
	</>
);
