import React from 'react';
import {Composition} from 'remotion';
import {CakarAyamVideo} from './CakarAyamVideo';
import {HOOK_DURATION, HOOK_FPS, HookScene} from './kit/HookScene';
import {FPS} from './story';
import {DURATION, FAST_DURATION, FAST_SPEED} from './timing';

/** Render from the repo root: npx remotion render cakar-ayam/index.ts CakarAyamFast out/cakar-ayam-fast-63s.mp4 */
export const Root: React.FC = () => (
	<>
		{/* FINAL cut (~63 s): VO pre-tempo'd into public/cakar-ayam/vo-fast */}
		<Composition id="CakarAyamFast" component={CakarAyamVideo} durationInFrames={FAST_DURATION} fps={FPS} width={1080} height={1920} defaultProps={{speed: FAST_SPEED}} />
		{/* natural VO pace (~71.6 s), kept for comparison */}
		<Composition id="CakarAyamFull" component={CakarAyamVideo} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} defaultProps={{speed: 1}} />
		{/* early hook drafts / style comparisons (out/hook-scene.mp4, docs/design-styles.md) */}
		<Composition id="HookScene" component={HookScene} durationInFrames={HOOK_DURATION} fps={HOOK_FPS} width={1080} height={1920} defaultProps={{captions: true}} />
		<Composition id="HookTiltShift" component={HookScene} durationInFrames={HOOK_DURATION} fps={HOOK_FPS} width={1080} height={1920} defaultProps={{captions: true, look: 'tiltshift' as const}} />
		<Composition id="HookExplainer" component={HookScene} durationInFrames={HOOK_DURATION} fps={HOOK_FPS} width={1080} height={1920} defaultProps={{captions: true, look: 'explainer' as const}} />
	</>
);
