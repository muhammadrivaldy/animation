import React from 'react';
import {Composition, Still} from 'remotion';
import {Aerial, KelilingDesa, Peta} from './Views';
import {SECONDS} from './tour';
import {DETIK} from './keliling';
import {Desa, type DesaProps, KelilingDesaAsli} from './Desa';
import {Uji, type UjiProps} from './Uji';

const DESA: DesaProps = {p: [-128, 3, 40], tg: [-90, 0, 36]};
const UJI: UjiProps = {aset: [{nama: 'uji'}], p: [6, 4, 10], tg: [0, 2, 0], fov: 40};

/** The desa: plain-box map (Peta, Aerial, KelilingDesa) and the test stage for its real assets (Uji). */
export const Root: React.FC = () => (
	<>
		<Still id="Peta" component={Peta} width={2400} height={2000} />
		<Still id="Aerial" component={Aerial} width={2400} height={1500} />
		<Composition id="KelilingDesa" component={KelilingDesa} durationInFrames={SECONDS * 30} fps={30} width={1080} height={1920} />
		<Composition id="KelilingDesaAsli" component={KelilingDesaAsli} durationInFrames={Math.round(DETIK * 30)} fps={30} width={1080} height={1920} />
		<Still id="Desa" component={Desa} width={1600} height={1200} defaultProps={DESA} />
		<Still id="Uji" component={Uji} width={1600} height={1200} defaultProps={UJI} />
	</>
);
