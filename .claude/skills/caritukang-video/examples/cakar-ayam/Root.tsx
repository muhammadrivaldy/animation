import React from 'react';
import {Composition, Still} from 'remotion';
import {CakarAyamVideo} from './CakarAyamVideo';
import {Thumbnail} from './Thumbnail';
import {FPS} from './story';
import {DURATION} from './timing';

/**
 * Render from the repo root: npx remotion render cakar-ayam/index.ts CakarAyam out/cakar-ayam.mp4
 * Cover: npx remotion still cakar-ayam/index.ts CakarAyamThumbnail out/cakar-ayam-thumbnail.png
 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="CakarAyam" component={CakarAyamVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		{/* Reels / IG cover (locked Poster style, kit/Thumbnail.tsx) */}
		<Still id="CakarAyamThumbnail" component={Thumbnail} width={1080} height={1920} />
	</>
);
