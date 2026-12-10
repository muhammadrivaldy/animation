import React from 'react';
import {Composition, Still} from 'remotion';
import {BuRinaSheet, JefriSheet, MasAgusSheet, MbakDindaSheet, PakBambangSheet, PakDarmoSheet, PakJokoSheet, PemeranDuo, PemeranLineup} from './PemeranSheet';
import {AccessorySheet, ExpressionSheet, FaceSheet, HairSheet, KerudungSheet, OutfitSheet, PoseSheet, TokohLoop} from './Sheet';

/** Review renders: npx remotion still character/index.ts TokohPoses out/tokoh/poses.png */
export const Root: React.FC = () => (
	<>
		<Still id="TokohPoses" component={PoseSheet} width={2120} height={1420} />
		<Still id="TokohExpressions" component={ExpressionSheet} width={2100} height={800} />
		<Still id="TokohOutfits" component={OutfitSheet} width={2120} height={2000} />
		<Still id="TokohKerudung" component={KerudungSheet} width={2120} height={800} />
		<Still id="TokohAccessories" component={AccessorySheet} width={2100} height={1860} />
		<Still id="TokohHair" component={HairSheet} width={2100} height={1300} />
		<Still id="TokohFaces" component={FaceSheet} width={2120} height={1400} />
		<Still id="PemeranPakJoko" component={PakJokoSheet} width={2120} height={1320} />
		<Still id="PemeranBuRina" component={BuRinaSheet} width={2120} height={1320} />
		<Still id="PemeranDuo" component={PemeranDuo} width={1080} height={1920} />
		<Still id="PemeranJefri" component={JefriSheet} width={2120} height={1320} />
		<Still id="PemeranPakBambang" component={PakBambangSheet} width={2120} height={1320} />
		<Still id="PemeranMbakDinda" component={MbakDindaSheet} width={2120} height={1320} />
		<Still id="PemeranMasAgus" component={MasAgusSheet} width={2120} height={1320} />
		<Still id="PemeranPakDarmo" component={PakDarmoSheet} width={2120} height={1320} />
		<Still id="PemeranLineup" component={PemeranLineup} width={2160} height={900} />
		<Composition id="TokohLoop" component={TokohLoop} durationInFrames={180} fps={30} width={1080} height={1920} />
	</>
);
