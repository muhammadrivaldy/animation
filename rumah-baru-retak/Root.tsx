import React from 'react';
import {Composition, Still} from 'remotion';
import {RumahBaruRetakVideo} from './RumahBaruRetakVideo';
import {Thumbnail} from './Thumbnail';
import {FPS} from './story';
import {DURATION} from './timing';

/**
 * Render from the repo root: npx remotion render rumah-baru-retak/index.ts RumahBaruRetak out/rumah-baru-retak.mp4
 * Cover: npx remotion still rumah-baru-retak/index.ts RumahBaruRetakThumbnail out/rumah-baru-retak-thumbnail.png
 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="RumahBaruRetak" component={RumahBaruRetakVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		{/* Reels / IG cover (locked Poster style, kit/Thumbnail.tsx) */}
		<Still id="RumahBaruRetakThumbnail" component={Thumbnail} width={1080} height={1920} />
	</>
);
