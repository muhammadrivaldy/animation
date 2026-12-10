import React from 'react';
import {Composition, Still} from 'remotion';
import {AtapBajaRinganVideo} from './AtapBajaRinganVideo';
import {Thumbnail} from './Thumbnail';
import {FPS} from './story';
import {DURATION} from './timing';

/**
 * Render from the repo root: npx remotion render atap-baja-ringan/index.ts AtapBajaRingan out/atap-baja-ringan.mp4
 * Cover: npx remotion still atap-baja-ringan/index.ts AtapBajaRinganThumbnail out/atap-baja-ringan-thumbnail.png
 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="AtapBajaRingan" component={AtapBajaRinganVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		{/* Reels / IG cover (locked Poster style, kit/Thumbnail.tsx) */}
		<Still id="AtapBajaRinganThumbnail" component={Thumbnail} width={1080} height={1920} />
	</>
);
