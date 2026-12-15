import React from 'react';
import {Composition, Still} from 'remotion';
import {AtapBocorVideo} from './AtapBocorVideo';
import {Thumbnail} from './Thumbnail';
import {FPS} from './story';
import {DURATION} from './timing';

/**
 * Render from the repo root: npx remotion render atap-bocor/index.ts AtapBocor out/atap-bocor.mp4
 * Cover: npx remotion still atap-bocor/index.ts AtapBocorThumbnail out/atap-bocor-thumbnail.png
 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="AtapBocor" component={AtapBocorVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		{/* Reels / IG cover (locked Poster style, kit/Thumbnail.tsx) */}
		<Still id="AtapBocorThumbnail" component={Thumbnail} width={1080} height={1920} />
	</>
);
