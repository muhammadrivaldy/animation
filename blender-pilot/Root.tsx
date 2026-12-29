import React from 'react';
import {Composition, Still} from 'remotion';
import {PlantShot} from './PlantShot';
import {TreeShot} from './TreeShot';

/** Before/after stills: npx remotion still blender-pilot/index.ts TreeKit out/blender-pilot/tree-kit.png */
export const Root: React.FC = () => (
	<>
		<Still id="TreeKit" component={TreeShot} width={1080} height={1920} defaultProps={{tree: 'kit' as const}} />
		<Still id="TreeBank" component={TreeShot} width={1080} height={1920} defaultProps={{tree: 'bank' as const}} />
		<Still id="TreeBlender" component={TreeShot} width={1080} height={1920} defaultProps={{tree: 'blender' as const}} />
		{(['kit', 'bank', 'blender'] as const).map((tree) => (
			<Composition key={tree} id={`TreeMove-${tree}`} component={TreeShot} durationInFrames={240} fps={60} width={1080} height={1920} defaultProps={{tree, move: true}} />
		))}
		<Still id="Plant" component={PlantShot} width={1080} height={1920} defaultProps={{plant: 'beringin' as const}} />
		<Composition id="PlantMove" component={PlantShot} durationInFrames={240} fps={60} width={1080} height={1920} defaultProps={{plant: 'beringin' as const, move: true}} />
	</>
);
