import React from 'react';
import {Composition} from 'remotion';
import {HouseExplainer} from './scenes/HouseExplainer';
import {CakarAyamDetail} from './detail/CakarAyamDetail';
import {DURATION, FPS} from './timeline';
import {HouseDetailVideo} from './detail/video/HouseDetailVideo';
import {SinkingHouse} from './detail/problem/SinkingHouse';
import {DURATION as DETAIL_DURATION, FPS as DETAIL_FPS} from './detail/video/timeline';

export const Root: React.FC = () => (
	<>
		<Composition id="HouseExplainer" component={HouseExplainer} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
		<Composition id="CakarAyamDetail" component={CakarAyamDetail} durationInFrames={FPS * 6} fps={FPS} width={1080} height={1920} />
		<Composition id="HouseDetailVideo" component={HouseDetailVideo} durationInFrames={DETAIL_DURATION} fps={DETAIL_FPS} width={1080} height={1920} />
		<Composition id="Masalah1" component={SinkingHouse} durationInFrames={60} fps={60} width={1080} height={1920} defaultProps={{style: 'site-cutaway' as const, showOverlay: true}} />
	</>
);
