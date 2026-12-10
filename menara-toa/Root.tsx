import React from 'react';
import {Composition, Still} from 'remotion';
import {MenaraToaVideo} from './MenaraToaVideo';
import {Thumbnail} from './Thumbnail';
import {FPS} from './story';
import {DURATION} from './timing';

/**
 * Render from the repo root: npx remotion render menara-toa/index.ts MenaraToa out/menara-toa.mp4
 * Cover: npx remotion still menara-toa/index.ts MenaraToaThumbnail out/menara-toa-thumbnail.png
 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="MenaraToa" component={MenaraToaVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		{/* Reels / IG cover (locked Poster style, kit/Thumbnail.tsx) */}
		<Still id="MenaraToaThumbnail" component={Thumbnail} width={1080} height={1920} />
	</>
);
