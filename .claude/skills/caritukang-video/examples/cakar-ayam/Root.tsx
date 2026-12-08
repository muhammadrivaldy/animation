import React from 'react';
import {Composition} from 'remotion';
import {CakarAyamVideo} from './CakarAyamVideo';
import {FPS} from './story';
import {DURATION} from './timing';

/** Render from the repo root: npx remotion render cakar-ayam/index.ts CakarAyam out/cakar-ayam.mp4 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="CakarAyam" component={CakarAyamVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
	</>
);
