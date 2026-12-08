import React from 'react';
import {Composition} from 'remotion';
import {CakarAyamVideo} from './CakarAyamVideo';
import {FPS} from './story';
import {DURATION, FAST_DURATION, FAST_SPEED} from './timing';

/** Render from the repo root: npx remotion render cakar-ayam/index.ts CakarAyamFast out/cakar-ayam-fast-63s.mp4 */
export const Root: React.FC = () => (
	<>
		{/* FINAL cut (~63 s): VO pre-tempo'd into public/cakar-ayam/vo-fast */}
		<Composition id="CakarAyamFast" component={CakarAyamVideo} durationInFrames={FAST_DURATION} fps={FPS} width={1080} height={1920} defaultProps={{speed: FAST_SPEED}} />
		{/* natural VO pace (~71.6 s), kept for comparison */}
		<Composition id="CakarAyamFull" component={CakarAyamVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} defaultProps={{speed: 1}} />
	</>
);
