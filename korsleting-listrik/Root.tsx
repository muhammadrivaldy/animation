import React from 'react';
import {Composition, Still} from 'remotion';
import {KorsletingListrikVideo} from './KorsletingListrikVideo';
import {Thumbnail} from './Thumbnail';
import {FPS} from './story';
import {DURATION} from './timing';

/**
 * Render from the repo root: npx remotion render korsleting-listrik/index.ts KorsletingListrik out/korsleting-listrik.mp4
 * Cover: npx remotion still korsleting-listrik/index.ts KorsletingListrikThumbnail out/korsleting-listrik-thumbnail.png
 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="KorsletingListrik" component={KorsletingListrikVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		{/* Reels / IG cover (locked Poster style, kit/Thumbnail.tsx) */}
		<Still id="KorsletingListrikThumbnail" component={Thumbnail} width={1080} height={1920} />
	</>
);
