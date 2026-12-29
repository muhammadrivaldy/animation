import React from 'react';
import {Composition, Still} from 'remotion';
import {AssetShot} from './AssetShot';

export const Root: React.FC = () => (
	<>
		<Still id="Asset" component={AssetShot} width={1080} height={1080} defaultProps={{id: 'toren-detail', v: 2, cam: {p: [3, 2, 5], tg: [0, 1, 0], fov: 40}}} />
		<Composition id="AssetMove" component={AssetShot} durationInFrames={180} fps={60} width={1080} height={1080} defaultProps={{id: 'toren-detail', v: 2, cam: {p: [3, 2, 5], tg: [0, 1, 0], fov: 40}}} />
	</>
);
