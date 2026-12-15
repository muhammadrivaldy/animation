import React from 'react';
import {Composition, Still} from 'remotion';
import {TembokRembesVideo} from './TembokRembesVideo';
import {Thumbnail} from './Thumbnail';
import {FPS} from './story';
import {DURATION} from './timing';

/**
 * Render from the repo root: npx remotion render tembok-rembes/index.ts TembokRembes out/tembok-rembes.mp4
 * Cover: npx remotion still tembok-rembes/index.ts TembokRembesThumbnail out/tembok-rembes-thumbnail.png
 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="TembokRembes" component={TembokRembesVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		{/* Reels / IG cover (locked Poster style, kit/Thumbnail.tsx) */}
		<Still id="TembokRembesThumbnail" component={Thumbnail} width={1080} height={1920} />
	</>
);
