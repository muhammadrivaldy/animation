import React from 'react';
import {Composition, Still} from 'remotion';
import {BanjirRumahVideo} from './BanjirRumahVideo';
import {Thumbnail} from './Thumbnail';
import {FPS} from './story';
import {DURATION} from './timing';

/**
 * Render from the repo root: npx remotion render banjir-rumah/index.ts BanjirRumah out/banjir-rumah.mp4
 * Cover: npx remotion still banjir-rumah/index.ts BanjirRumahThumbnail out/banjir-rumah-thumbnail.png
 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="BanjirRumah" component={BanjirRumahVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		{/* Reels / IG cover (locked Poster style, kit/Thumbnail.tsx) */}
		<Still id="BanjirRumahThumbnail" component={Thumbnail} width={1080} height={1920} />
	</>
);
