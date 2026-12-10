/** Review sheets for the Tokoh character: poses, expressions, outfits, accessories + an animated loop. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {EXPRESSIONS, FACE_SHAPES, HAIRS, POSES, Tokoh, type TokohProps} from './Tokoh';

const PAPER = '#E9E2D3';
const INK = '#1E1E1E';
const FONT = '"Noto Sans", "DejaVu Sans", sans-serif';

type Item = {label: string; props: TokohProps};

const Grid: React.FC<{title: string; items: Item[]; cols: number; cellW: number; cellH: number; charH: number; time?: number}> = ({title, items, cols, cellW, cellH, charH, time = 0.35}) => (
	<AbsoluteFill style={{background: PAPER, fontFamily: FONT, color: INK}}>
		<div style={{position: 'absolute', left: 60, top: 40, fontSize: 56, fontWeight: 800, letterSpacing: -1}}>{title}</div>
		{items.map((it, i) => {
			const cx = 60 + (i % cols) * cellW + cellW / 2;
			const top = 150 + Math.floor(i / cols) * cellH;
			return (
				<React.Fragment key={i}>
					<div style={{position: 'absolute', left: cx - cellW / 2 + 10, top: top + 6, width: cellW - 20, height: cellH - 20, borderRadius: 18, background: 'rgba(255,255,255,0.45)'}} />
					<Tokoh time={time} {...it.props} x={cx} y={top + cellH - 90} height={charH} />
					<div style={{position: 'absolute', left: cx - cellW / 2, width: cellW, top: top + cellH - 74, textAlign: 'center', fontSize: 30, fontWeight: 700}}>{it.label}</div>
				</React.Fragment>
			);
		})}
	</AbsoluteFill>
);

const BASE: TokohProps = {outfit: 'kaos', hair: 'pendek'};

export const PoseSheet: React.FC = () => (
	<Grid title="Tokoh · Pose" cols={5} cellW={400} cellH={620} charH={500} items={POSES.map((p) => ({label: p, props: {...BASE, pose: p, time: p === 'jalan' ? 0.22 : 0.35}}))} />
);

export const ExpressionSheet: React.FC = () => (
	<Grid
		title="Tokoh · Ekspresi"
		cols={6}
		cellW={330}
		cellH={600}
		charH={480}
		items={EXPRESSIONS.map((e) => ({label: e, props: {...BASE, expression: e, pose: e === 'bingung' ? 'bingung' : e === 'kaget' ? 'angkat-bahu' : 'berdiri'}}))}
	/>
);

export const OutfitSheet: React.FC = () => (
	<Grid
		title="Tokoh · Baju"
		cols={5}
		cellW={400}
		cellH={600}
		charH={480}
		items={[
			{label: 'kaos', props: {outfit: 'kaos', hair: 'pendek'}},
			{label: 'kemeja', props: {outfit: 'kemeja', shirtColor: '#8EC3E6', hair: 'jambul', eyewear: 'kacamata', pose: 'pinggang'}},
			{label: 'kemeja-kotak', props: {outfit: 'kemeja-kotak', shirtColor: '#C0463B', hair: 'pendek', headwear: 'topi', hatColor: '#3E7CC0'}},
			{label: 'batik', props: {outfit: 'batik', shirtColor: '#7A3E22', pantsColor: '#2B2C2E', headwear: 'peci', pose: 'melambai'}},
			{label: 'rompi-proyek', props: {outfit: 'rompi-proyek', shirtColor: '#5C6B7A', headwear: 'helm-proyek', holding: 'palu'}},
			{label: 'overall', props: {outfit: 'overall', shirtColor: '#F2EDE3', pantsColor: '#3F5D8A', headwear: 'kupluk', hatColor: '#E05A4F', holding: 'kunci', pose: 'semangat'}},
			{label: 'wearpack', props: {outfit: 'wearpack', shirtColor: '#2F4A7A', headwear: 'helm-proyek', hatColor: '#F7F5F0', eyewear: 'kacamata-safety', mask: 'masker-debu', holding: 'meteran'}},
			{label: 'jaket', props: {outfit: 'jaket', shirtColor: '#5E8C4A', hair: 'panjang', hairColor: '#4A2E22', lashes: true, holding: 'hp', pose: 'menunjuk'}},
			{label: 'seragam-minimarket', props: {outfit: 'seragam-minimarket', shirtColor: '#2F5DA8', pantsColor: '#2B2C2E', hair: 'cepak', pose: 'melambai'}},
			{label: 'tukang-parkir', props: {outfit: 'tukang-parkir', shirtColor: '#3A3F4A', headwear: 'topi', hatColor: '#2B2C2E', faceShape: 'kotak', skin: '#C68E62', pose: 'menunjuk'}},
			{label: 'jas', props: {outfit: 'jas', shirtColor: '#2B3A55', pantsColor: '#232838', hair: 'belah-tengah', faceShape: 'oval', holding: 'clipboard', pose: 'pinggang'}},
			{label: 'celemek', props: {outfit: 'celemek', shirtColor: '#E9E2D3', hair: 'cepak', faceShape: 'kotak', holding: 'palu', skin: '#C68E62'}},
			{label: 'teknisi', props: {outfit: 'teknisi', shirtColor: '#6B8FB5', pantsColor: '#2B3A55', hair: 'pendek', holding: 'kunci', pose: 'semangat'}},
			{label: 'singlet', props: {outfit: 'singlet', pantsColor: '#5A4A3A', hair: 'botak', faceShape: 'tembem', headwear: 'caping', skin: '#B07A52', pose: 'pinggang'}},
			{label: 'daster', props: {outfit: 'daster', shirtColor: '#D96C8C', hair: 'kuncir', hairColor: '#3A2A22', faceShape: 'bulat', lashes: true, holding: 'hp'}},
		]}
	/>
);

export const KerudungSheet: React.FC = () => (
	<Grid
		title="Tokoh · Kerudung & hijab"
		cols={5}
		cellW={400}
		cellH={600}
		charH={480}
		items={[
			{label: 'kerudung', props: {headwear: 'kerudung', hatColor: '#6FA3B8', outfit: 'kemeja', shirtColor: '#F2EDE3', lashes: true, faceShape: 'oval', pose: 'melambai'}},
			{label: 'kerudung + daster', props: {headwear: 'kerudung', hatColor: '#3E3A5C', outfit: 'daster', shirtColor: '#5E8C4A', lashes: true, faceShape: 'tembem', pose: 'berpikir', expression: 'bingung'}},
			{label: 'kerudung + minimarket', props: {headwear: 'kerudung', hatColor: '#2B2C2E', outfit: 'seragam-minimarket', shirtColor: '#2F5DA8', pantsColor: '#2B2C2E', lashes: true, faceShape: 'hati'}},
			{label: 'hijab + jas', props: {headwear: 'hijab', hatColor: '#B88A6A', outfit: 'jas', shirtColor: '#3B3B48', pantsColor: '#2B2C2E', lashes: true, faceShape: 'oval', holding: 'clipboard', pose: 'menunjuk'}},
			{label: 'hijab + masker', props: {headwear: 'hijab', hatColor: '#C98BB0', outfit: 'kemeja', shirtColor: '#F7F5F0', mask: 'masker', lashes: true, holding: 'hp', expression: 'senang'}},
		]}
	/>
);

export const AccessorySheet: React.FC = () => (
	<Grid
		title="Tokoh · Topi, kacamata, masker, alat"
		cols={6}
		cellW={330}
		cellH={560}
		charH={440}
		items={[
			{label: 'helm-proyek', props: {...BASE, headwear: 'helm-proyek'}},
			{label: 'topi', props: {...BASE, headwear: 'topi', hatColor: '#E05A4F'}},
			{label: 'caping', props: {...BASE, headwear: 'caping'}},
			{label: 'peci', props: {...BASE, headwear: 'peci'}},
			{label: 'kupluk', props: {...BASE, headwear: 'kupluk', hatColor: '#3E7CC0'}},
			{label: 'hijab', props: {...BASE, headwear: 'hijab', hatColor: '#C98BB0'}},
			{label: 'kacamata', props: {...BASE, eyewear: 'kacamata'}},
			{label: 'kacamata-hitam', props: {...BASE, eyewear: 'kacamata-hitam'}},
			{label: 'kacamata-safety', props: {...BASE, eyewear: 'kacamata-safety'}},
			{label: 'masker', props: {...BASE, mask: 'masker'}},
			{label: 'masker-debu', props: {...BASE, mask: 'masker-debu'}},
			{label: 'bandana', props: {...BASE, mask: 'bandana'}},
			{label: 'topeng', props: {...BASE, mask: 'topeng'}},
			{label: 'hadap kiri', props: {...BASE, facing: 'kiri', pose: 'menunjuk'}},
			{label: 'tanpa outline', props: {...BASE, outline: false}},
			{label: 'palu', props: {...BASE, holding: 'palu'}},
			{label: 'kunci', props: {...BASE, holding: 'kunci'}},
			{label: 'meteran', props: {...BASE, holding: 'meteran'}},
			{label: 'hp', props: {...BASE, holding: 'hp', pose: 'berdiri'}},
			{label: 'clipboard', props: {...BASE, holding: 'clipboard'}},
			{label: 'kombinasi', props: {outfit: 'rompi-proyek', headwear: 'helm-proyek', eyewear: 'kacamata-safety', mask: 'masker', holding: 'kunci', pose: 'melambai', skin: '#C68E62'}},
		]}
	/>
);

/** 9:16 loop: pop-in, then the animated poses. */
export const TokohLoop: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const pop = (d: number) => Math.min(1, Math.max(0, (t - d) / 0.45));
	const cells: {x: number; y: number; props: TokohProps; label: string}[] = [
		{x: 290, y: 820, label: 'melambai', props: {pose: 'melambai', outfit: 'rompi-proyek', headwear: 'helm-proyek', shirtColor: '#5C6B7A'}},
		{x: 790, y: 820, label: 'jalan', props: {pose: 'jalan', outfit: 'kemeja', shirtColor: '#8EC3E6', eyewear: 'kacamata', hair: 'jambul'}},
		{x: 290, y: 1700, label: 'semangat', props: {pose: 'semangat', outfit: 'overall', shirtColor: '#F2EDE3', headwear: 'kupluk', hatColor: '#E05A4F'}},
		{x: 790, y: 1700, label: 'bingung', props: {pose: 'bingung', expression: 'bingung', outfit: 'batik', shirtColor: '#7A3E22', headwear: 'peci'}},
	];
	return (
		<AbsoluteFill style={{background: PAPER, fontFamily: FONT, color: INK}}>
			{cells.map((c, i) => (
				<React.Fragment key={i}>
					<Tokoh {...c.props} x={c.x} y={c.y - 60} height={640} time={t} pop={pop(0.15 * i)} />
					<div style={{position: 'absolute', left: c.x - 200, width: 400, top: c.y - 30, textAlign: 'center', fontSize: 40, fontWeight: 800}}>{c.label}</div>
				</React.Fragment>
			))}
		</AbsoluteFill>
	);
};

const HAIR_LOOK: Partial<Record<(typeof HAIRS)[number], TokohProps>> = {
	emo: {hairColor: '#17161A', expression: 'sedih', outfit: 'jaket', shirtColor: '#2B2C2E', pantsColor: '#1F1F22'},
	keriting: {hairColor: '#3A2A22'},
	mohawk: {hairColor: '#C0463B', expression: 'marah'},
	kuncir: {hairColor: '#5A3A28', shirtColor: '#E98A3B'},
	bob: {hairColor: '#7A4A2E', shirtColor: '#C98BB0'},
	spiky: {hairColor: '#E8B04B', expression: 'kaget'},
	'belah-tengah': {hairColor: '#4A2E22'},
};

export const HairSheet: React.FC = () => (
	<Grid title="Tokoh · Rambut" cols={6} cellW={330} cellH={560} charH={440} items={HAIRS.map((h) => ({label: h, props: {...BASE, hair: h, ...HAIR_LOOK[h]}}))} />
);

export const FaceSheet: React.FC = () => (
	<Grid
		title="Tokoh · Bentuk wajah"
		cols={5}
		cellW={400}
		cellH={600}
		charH={480}
		items={[
			...FACE_SHAPES.map((f) => ({label: f, props: {...BASE, hair: 'botak' as const, expression: 'netral' as const, faceShape: f}})),
			{label: 'bulat + keriting', props: {...BASE, faceShape: 'bulat', hair: 'keriting', hairColor: '#3A2A22', skin: '#A86F4C'}},
			{label: 'oval + belah-tengah', props: {...BASE, faceShape: 'oval', hair: 'belah-tengah', eyewear: 'kacamata', outfit: 'kemeja', shirtColor: '#8EC3E6'}},
			{label: 'kotak + cepak', props: {...BASE, faceShape: 'kotak', hair: 'cepak', outfit: 'rompi-proyek', shirtColor: '#5C6B7A', expression: 'netral', skin: '#C68E62'}},
			{label: 'hati + bob', props: {...BASE, faceShape: 'hati', hair: 'bob', hairColor: '#7A4A2E', shirtColor: '#C98BB0'}},
			{label: 'tembem + emo', props: {...BASE, faceShape: 'tembem', hair: 'emo', hairColor: '#17161A', outfit: 'jaket', shirtColor: '#2B2C2E', expression: 'sedih'}},
		]}
	/>
);
