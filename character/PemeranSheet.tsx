/** Model sheets for the named cast: one hero + variants per pemeran, and both together in a 9:16 frame. */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {BU_RINA, BuRina, JEFRI, Jefri, MAS_AGUS, MBAK_DINDA, MasAgus, MbakDinda, PAK_BAMBANG, PAK_DARMO, PAK_JOKO, PakBambang, PakDarmo, PakJoko, type PemeranInfo, type PemeranProps} from './Pemeran';

const PAPER = '#E9E2D3';
const INK = '#1E1E1E';
const FONT = '"Noto Sans", "DejaVu Sans", sans-serif';

type Variant = {label: string; props: PemeranProps};

const ModelSheet: React.FC<{info: PemeranInfo; C: React.FC<PemeranProps>; hero: PemeranProps; variants: Variant[]}> = ({info, C, hero, variants}) => {
	const cols = 4;
	const cellW = 330;
	const cellH = 600;
	const gx = 760;
	return (
		<AbsoluteFill style={{background: PAPER, fontFamily: FONT, color: INK}}>
			<div style={{position: 'absolute', left: 60, top: 40, fontSize: 88, fontWeight: 800, letterSpacing: -2}}>{info.name}</div>
			<div style={{position: 'absolute', left: 64, top: 150, fontSize: 36, fontWeight: 700, opacity: 0.7}}>{info.role}</div>
			<div style={{position: 'absolute', left: 64, top: 210, width: 620, fontSize: 28, lineHeight: 1.4}}>{info.bio}</div>
			<div style={{position: 'absolute', left: 40, top: 360, width: 680, height: 920, borderRadius: 24, background: 'rgba(255,255,255,0.45)'}} />
			<C {...hero} time={0.35} x={380} y={1200} height={820} />
			{variants.map((v, i) => {
				const cx = gx + (i % cols) * cellW + cellW / 2;
				const top = 60 + Math.floor(i / cols) * (cellH + 20);
				return (
					<React.Fragment key={i}>
						<div style={{position: 'absolute', left: cx - cellW / 2 + 10, top, width: cellW - 20, height: cellH, borderRadius: 18, background: 'rgba(255,255,255,0.45)'}} />
						<C time={0.35} {...v.props} x={cx} y={top + cellH - 80} height={460} />
						<div style={{position: 'absolute', left: cx - cellW / 2, width: cellW, top: top + cellH - 64, textAlign: 'center', fontSize: 28, fontWeight: 700}}>{v.label}</div>
					</React.Fragment>
				);
			})}
		</AbsoluteFill>
	);
};

export const PakJokoSheet: React.FC = () => (
	<ModelSheet
		info={PAK_JOKO}
		C={PakJoko}
		hero={{pose: 'pinggang', expression: 'senang'}}
		variants={[
			{label: 'melambai', props: {pose: 'melambai'}},
			{label: 'bawa palu', props: {holding: 'palu', pose: 'semangat'}},
			{label: 'menjelaskan', props: {pose: 'menunjuk', holding: 'meteran', facing: 'kiri'}},
			{label: 'mikir', props: {pose: 'berpikir', expression: 'netral'}},
			{label: 'kaget', props: {pose: 'angkat-bahu', expression: 'kaget'}},
			{label: 'kerja debu', props: {eyewear: 'kacamata-safety', mask: 'masker-debu', holding: 'kunci'}},
			{label: 'santai (tanpa helm)', props: {headwear: 'none', outfit: 'kaos', shirtColor: '#5C6B7A', pose: 'melambai'}},
			{label: 'kondangan', props: {headwear: 'peci', hatColor: '#2B2C2E', outfit: 'batik', shirtColor: '#7A3E22', pantsColor: '#2B2C2E'}},
		]}
	/>
);

export const BuRinaSheet: React.FC = () => (
	<ModelSheet
		info={BU_RINA}
		C={BuRina}
		hero={{pose: 'berdiri', holding: 'hp', expression: 'senang'}}
		variants={[
			{label: 'melambai', props: {pose: 'melambai'}},
			{label: 'bingung', props: {pose: 'bingung', expression: 'bingung'}},
			{label: 'sedih', props: {pose: 'berdiri', expression: 'sedih'}},
			{label: 'kesal', props: {pose: 'pinggang', expression: 'marah'}},
			{label: 'nunjuk masalah', props: {pose: 'menunjuk', expression: 'kaget', facing: 'kiri'}},
			{label: 'senang', props: {pose: 'semangat'}},
			{label: 'di rumah (daster)', props: {outfit: 'daster', shirtColor: '#5E8C4A', hatColor: '#3E3A5C', pose: 'berpikir', expression: 'netral'}},
			{label: 'keluar (masker)', props: {mask: 'masker', outfit: 'jaket', shirtColor: '#46506A', holding: 'hp'}},
		]}
	/>
);

/** Both pemeran in a 9:16 frame at the size a video would use them. */
export const PemeranDuo: React.FC = () => (
	<AbsoluteFill style={{background: PAPER, fontFamily: FONT, color: INK}}>
		<div style={{position: 'absolute', left: 0, right: 0, top: 220, textAlign: 'center', fontSize: 72, fontWeight: 800}}>Pemeran caritukang</div>
		<BuRina x={330} y={1380} height={760} pose="menunjuk" expression="bingung" time={0.35} />
		<PakJoko x={760} y={1380} height={760} pose="melambai" facing="kiri" time={0.35} />
		<div style={{position: 'absolute', left: 130, width: 400, top: 1420, textAlign: 'center', fontSize: 44, fontWeight: 800}}>Bu Rina</div>
		<div style={{position: 'absolute', left: 560, width: 400, top: 1420, textAlign: 'center', fontSize: 44, fontWeight: 800}}>Pak Joko</div>
	</AbsoluteFill>
);

export const JefriSheet: React.FC = () => (
	<ModelSheet
		info={JEFRI}
		C={Jefri}
		hero={{pose: 'berdiri', holding: 'hp', expression: 'netral'}}
		variants={[
			{label: 'cuek', props: {pose: 'angkat-bahu', expression: 'netral'}},
			{label: 'ngeles', props: {pose: 'bingung', expression: 'bingung'}},
			{label: 'ketahuan', props: {pose: 'berdiri', expression: 'kaget', holding: 'hp'}},
			{label: 'ngambek', props: {pose: 'pinggang', expression: 'marah'}},
			{label: 'galau', props: {pose: 'berpikir', expression: 'sedih'}},
			{label: 'sok sibuk', props: {pose: 'jalan', holding: 'palu', time: 0.22}},
			{label: 'singlet', props: {outfit: 'singlet', pantsColor: '#3F5D8A', pose: 'pinggang', expression: 'senang'}},
			{label: 'jaket', props: {outfit: 'jaket', shirtColor: '#1F1F22', pose: 'melambai'}},
		]}
	/>
);

export const PakBambangSheet: React.FC = () => (
	<ModelSheet
		info={PAK_BAMBANG}
		C={PakBambang}
		hero={{pose: 'pinggang', expression: 'senang'}}
		variants={[
			{label: 'hormat', props: {pose: 'melambai', expression: 'netral'}},
			{label: 'menunjuk', props: {pose: 'menunjuk', expression: 'marah', facing: 'kiri'}},
			{label: 'mencatat', props: {holding: 'clipboard', expression: 'netral'}},
			{label: 'mikir', props: {pose: 'berpikir', expression: 'netral'}},
			{label: 'kaget', props: {pose: 'angkat-bahu', expression: 'kaget'}},
			{label: 'patroli', props: {pose: 'jalan', eyewear: 'kacamata-hitam', time: 0.22}},
			{label: 'senang', props: {pose: 'semangat'}},
			{label: 'tanpa topi', props: {headwear: 'none', pose: 'berdiri'}},
		]}
	/>
);

export const MbakDindaSheet: React.FC = () => (
	<ModelSheet
		info={MBAK_DINDA}
		C={MbakDinda}
		hero={{pose: 'menunjuk', holding: 'clipboard', expression: 'senang'}}
		variants={[
			{label: 'melambai', props: {pose: 'melambai'}},
			{label: 'mengukur', props: {pose: 'menunjuk', holding: 'meteran', facing: 'kiri', expression: 'netral'}},
			{label: 'mikir', props: {pose: 'berpikir', expression: 'netral'}},
			{label: 'kaget', props: {pose: 'angkat-bahu', expression: 'kaget'}},
			{label: 'senang', props: {pose: 'semangat'}},
			{label: 'cek lapangan', props: {headwear: 'helm-proyek', hatColor: '#F7F5F0', outfit: 'rompi-proyek', shirtColor: '#F7F5F0', holding: 'clipboard'}},
			{label: 'presentasi', props: {outfit: 'jas', shirtColor: '#3B3B48', pose: 'pinggang'}},
			{label: 'jalan', props: {pose: 'jalan', holding: 'hp', time: 0.22}},
		]}
	/>
);

export const MasAgusSheet: React.FC = () => (
	<ModelSheet
		info={MAS_AGUS}
		C={MasAgus}
		hero={{pose: 'semangat', holding: 'kunci', expression: 'senang'}}
		variants={[
			{label: 'melambai', props: {pose: 'melambai'}},
			{label: 'jelasin', props: {pose: 'menunjuk', facing: 'kiri', expression: 'netral'}},
			{label: 'mikir', props: {pose: 'berpikir', expression: 'netral'}},
			{label: 'kaget (korslet)', props: {pose: 'angkat-bahu', expression: 'kaget'}},
			{label: 'datang', props: {pose: 'jalan', holding: 'kunci', time: 0.22}},
			{label: 'safety', props: {eyewear: 'kacamata-safety', mask: 'masker', holding: 'kunci'}},
			{label: 'pinggang', props: {pose: 'pinggang'}},
			{label: 'tanpa topi', props: {headwear: 'none', outfit: 'kaos', shirtColor: '#6B8FB5'}},
		]}
	/>
);

export const PakDarmoSheet: React.FC = () => (
	<ModelSheet
		info={PAK_DARMO}
		C={PakDarmo}
		hero={{pose: 'melambai', expression: 'senang'}}
		variants={[
			{label: 'menyapa', props: {pose: 'melambai', expression: 'netral'}},
			{label: 'menegur', props: {pose: 'menunjuk', expression: 'marah', facing: 'kiri'}},
			{label: 'mikir', props: {pose: 'berpikir', expression: 'netral'}},
			{label: 'bingung', props: {pose: 'bingung', expression: 'bingung'}},
			{label: 'izin', props: {holding: 'clipboard'}},
			{label: 'kaget', props: {pose: 'angkat-bahu', expression: 'kaget'}},
			{label: 'kerja bakti', props: {outfit: 'kaos', shirtColor: '#F2EDE3', headwear: 'caping', eyewear: 'none', holding: 'palu'}},
			{label: 'santai', props: {outfit: 'kaos', shirtColor: '#5E8C4A', pantsColor: '#3E3A5C', pose: 'pinggang'}},
		]}
	/>
);

/** All seven pemeran side by side. */
export const PemeranLineup: React.FC = () => {
	const cast: [string, React.FC<PemeranProps>, PemeranProps][] = [
		['Bu Rina', BuRina, {pose: 'berdiri', holding: 'hp'}],
		['Pak Joko', PakJoko, {pose: 'pinggang'}],
		['Jefri', Jefri, {pose: 'angkat-bahu', expression: 'netral'}],
		['Pak Bambang', PakBambang, {pose: 'pinggang'}],
		['Mbak Dinda', MbakDinda, {holding: 'clipboard'}],
		['Mas Agus', MasAgus, {holding: 'kunci'}],
		['Pak Darmo', PakDarmo, {pose: 'melambai'}],
	];
	return (
		<AbsoluteFill style={{background: PAPER, fontFamily: FONT, color: INK}}>
			<div style={{position: 'absolute', left: 60, top: 40, fontSize: 64, fontWeight: 800}}>Pemeran caritukang</div>
			{cast.map(([name, C, p], i) => (
				<React.Fragment key={name}>
					<C {...p} time={0.35} x={170 + i * 300} y={760} height={560} />
					<div style={{position: 'absolute', left: 170 + i * 300 - 150, width: 300, top: 790, textAlign: 'center', fontSize: 36, fontWeight: 800}}>{name}</div>
				</React.Fragment>
			))}
		</AbsoluteFill>
	);
};
