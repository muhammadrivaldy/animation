import React from 'react';
import {Composition} from 'remotion';
import {BanjirRumahVideo} from './BanjirRumahVideo';
import {FPS} from './story';
import {DURATION} from './timing';

/** Render from the repo root: npx remotion render banjir-rumah/index.ts BanjirRumah out/banjir-rumah.mp4 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="BanjirRumah" component={BanjirRumahVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
	</>
);
