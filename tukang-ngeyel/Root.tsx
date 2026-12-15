import React from 'react';
import {Composition, Still} from 'remotion';
import {TukangNgeyelVideo} from './TukangNgeyelVideo';
import {Frame, Sheet} from './Frame';
import {DURATION, FPS} from './story';

/**
 * Render from the repo root: npx remotion render tukang-ngeyel/index.ts TukangNgeyel out/tukang-ngeyel.mp4
 * One frame for checks: npx remotion still tukang-ngeyel/index.ts TukangNgeyelFrame out/x.png --props='{"t":12}'
 */
export const Root: React.FC = () => (
	<>
		<Composition id="TukangNgeyel" component={TukangNgeyelVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		<Composition id="TukangNgeyelSheet" component={Sheet} durationInFrames={40} fps={FPS} width={1080} height={1920} defaultProps={{ts: [5]}} calculateMetadata={({props}) => ({durationInFrames: props.ts.length})} />
		<Still id="TukangNgeyelFrame" component={Frame} width={1080} height={1920} defaultProps={{t: 5}} />
	</>
);
