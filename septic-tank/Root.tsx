import React from 'react';
import {Composition, Still} from 'remotion';
import {SepticTankVideo} from './SepticTankVideo';
import {Thumbnail} from './Thumbnail';
import {FPS} from './story';
import {DURATION} from './timing';

/**
 * Render from the repo root: npx remotion render septic-tank/index.ts SepticTank out/septic-tank.mp4
 * Cover: npx remotion still septic-tank/index.ts SepticTankThumbnail out/septic-tank-thumbnail.png
 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="SepticTank" component={SepticTankVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		{/* Reels / IG cover (locked Poster style, kit/Thumbnail.tsx) */}
		<Still id="SepticTankThumbnail" component={Thumbnail} width={1080} height={1920} />
	</>
);
