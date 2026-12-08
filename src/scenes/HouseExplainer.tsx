import React from 'react';
import {IsometricStage} from '../components/stage/IsometricStage';
import {Callout} from '../components/overlays/Callout';
import {StepBadge} from '../components/overlays/StepBadge';
import {Subtitles} from '../components/overlays/Subtitles';
import {TitleCard} from '../components/overlays/TitleCard';
import {ACCENT} from '../components/materials/ToonMaterial';
import {LEVEL} from '../house';
import {NARRATION, STEPS, TITLE} from '../script';
import {DURATION, CAMERA, PHASES as P, s} from '../timeline';
import {ExcavationAndFoundation} from './phases/01_ExcavationAndFoundation';
import {RebarAndSloof} from './phases/02_RebarAndSloof';
import {ColumnsAndWalls} from './phases/03_ColumnsAndWalls';
import {MEPPlumbingElectrical} from './phases/04_MEP_PlumbingElectrical';
import {RingBeamAndRoof} from './phases/05_RingBeamAndRoof';

const Overlay: React.FC = () => (
	<>
		<TitleCard {...TITLE.intro} from={0} to={P.intro.to} />
		<TitleCard {...TITLE.outro} from={P.outro.from + s(0.3)} to={DURATION + 1} />
		{STEPS.map((st) => (
			<StepBadge key={st.step} step={st.step} title={st.title} from={st.from} to={st.to} />
		))}

		{/* 1 · Galian & lantai kerja */}
		<Callout at={[4.5, LEVEL.pitBottom, 4.5]} title="Galian Tanah" sub="Kedalaman ±1 m" from={P.galian.from + s(1.4)} to={P.galian.from + s(4.4)} />
		<Callout at={[3, LEVEL.lantaiKerjaTop, 3]} title="Lantai Kerja" sub="Beton tipis ±5 cm" from={P.galian.from + s(3.6)} to={P.galian.to - s(0.3)} />

		{/* 2 · Cakar ayam (close-up) */}
		<Callout at={[3.3, LEVEL.lantaiKerjaTop + 0.08, 3.0]} side="left" dy={170} dx={80} title="Anyaman Besi" sub="Besi D13, jarak ±15 cm"
			from={P.cakarAyam.from + s(3.0)} to={P.cakarAyam.to - s(0.4)} accent={ACCENT.active} />
		<Callout at={[3.0, 0.02, 3.0]} side="right" title="Stek Kolom" sub="Besi tunggu buat kolom"
			from={P.cakarAyam.from + s(4.0)} to={P.cakarAyam.to - s(0.4)} accent={ACCENT.active} />

		{/* 3 · Sloof */}
		<Callout at={[1.5, 0.2, 3]} title="Balok Sloof" sub="15×20 cm, mengikat semua pondasi" from={P.sloof.from + s(1.8)} to={P.sloof.to - s(0.3)} />
		<Callout at={[3, -0.7, 3]} title="Beban Disebar Rata" sub="Turun ke tiap pondasi" from={P.sloof.from + s(3.2)} to={P.sloof.to - s(0.3)} accent={ACCENT.active} />

		{/* 4 · Kolom & dinding */}
		<Callout at={[3, 2.4, 3]} title="Kolom Praktis" sub="Di sudut & tiap ±3 m" from={P.dinding.from + s(1.2)} to={P.dinding.from + s(5.2)} />
		<Callout at={[-1.5, 1.6, 3.05]} title="Dinding Hebel" sub="Blok 60×20×10 cm" from={P.dinding.from + s(5.4)} to={P.dinding.to - s(0.3)} />

		{/* 5 · MEP: max 2 callouts at once */}
		<Callout at={[3.0, 2.3, -2.0]} title="Pipa Air Bersih" sub="PVC ¾ inci dari tandon" from={P.mep.from + s(1.6)} to={P.mep.from + s(4.6)} accent={ACCENT.water} />
		<Callout at={[4.06, -0.15, -1.5]} title="Air Kotor → Septic Tank" sub="PVC 4 inci, miring ±2%" from={P.mep.from + s(3.0)} to={P.mep.to - s(0.3)} accent={ACCENT.waste} />
		<Callout at={[3.05, 2.75, -1.6]} title="Jalur Kabel" sub="Dari MCB ke saklar" from={P.mep.from + s(4.9)} to={P.mep.to - s(0.3)} accent={ACCENT.waste} />

		{/* 6 · Ring balok & atap */}
		<Callout at={[-1.5, LEVEL.ringTop, 3.05]} title="Ring Balok" sub="Mengunci kepala dinding" from={P.atap.from + s(1.2)} to={P.atap.from + s(4.4)} />
		<Callout at={[-1.7, 4.3, 3]} title="Kuda-kuda Baja Ringan" sub="Profil C75 + reng" from={P.atap.from + s(4.4)} to={P.atap.to - s(0.3)} />

		<Subtitles blocks={NARRATION} />
	</>
);

export const HouseExplainer: React.FC = () => (
	<IsometricStage camera={CAMERA} shadowExtent={10} groundY={-1.45} overlay={<Overlay />}>
		<ExcavationAndFoundation p={P} />
		<RebarAndSloof p={P} />
		<ColumnsAndWalls p={P} />
		<MEPPlumbingElectrical p={P} />
		<RingBeamAndRoof p={P} />
	</IsometricStage>
);
