import React from 'react';
import {Composition, Still} from 'remotion';
import {CakarAyamVideo} from './CakarAyamVideo';
import {Thumbnail} from './Thumbnail';
import {HOOK_DURATION, HOOK_FPS, HookScene} from './kit/HookScene';
import {FPS} from './story';
import {DURATION} from './timing';

/** Render from the repo root: npx remotion render cakar-ayam/index.ts CakarAyam out/cakar-ayam.mp4 */
export const Root: React.FC = () => (
	<>
		{/* the one and only cut: whole edit at PACE (1.14×), VO pre-tempo'd in ./vo */}
		<Composition id="CakarAyam" component={CakarAyamVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		{/* Reels / IG cover: npx remotion still cakar-ayam/index.ts CakarAyamThumbnail out/cakar-ayam-thumbnail.png */}
		<Still id="CakarAyamThumbnail" component={Thumbnail} width={1080} height={1920} />
		{/* early hook drafts / style comparisons (out/hook-scene.mp4, docs/design-styles.md) */}
		<Composition id="HookScene" component={HookScene} durationInFrames={HOOK_DURATION} fps={HOOK_FPS} width={1080} height={1920} defaultProps={{captions: true}} />
		<Composition id="HookTiltShift" component={HookScene} durationInFrames={HOOK_DURATION} fps={HOOK_FPS} width={1080} height={1920} defaultProps={{captions: true, look: 'tiltshift' as const}} />
		<Composition id="HookExplainer" component={HookScene} durationInFrames={HOOK_DURATION} fps={HOOK_FPS} width={1080} height={1920} defaultProps={{captions: true, look: 'explainer' as const}} />
	</>
);
