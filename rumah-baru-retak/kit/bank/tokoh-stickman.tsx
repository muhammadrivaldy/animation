// from animation-bank: tokoh-stickman v5 — do not edit here; update it in the bank (update_asset)
/**
 * Tokoh — 2D stick-limb character for the caritukang overlays (Site Cutaway ink look).
 *
 * Only the head and a bean-shaped body are drawn as shapes; arms and legs are single ink
 * lines (stick man) solved with two-bone IK, so every pose is just a pair of hand targets.
 * Wardrobe slots: hair, headwear, eyewear, mask, outfit and a tool in the hand.
 *
 * Remotion overlay (1080×1920 by default, works on any canvas): place it with x / y (feet
 * baseline) / height. Animate with `time` (seconds: breathing, blink, wave, walk),
 * `pop` (0..1 entrance) and `talk` (0..1 mouth opening while speaking; drive it with
 * mouthOpen(t, words) from the VO word timings). No internal clock.
 */
import React, {useId} from 'react';
import {AbsoluteFill} from 'remotion';

export const POSES = ['berdiri', 'melambai', 'menunjuk', 'berpikir', 'bingung', 'semangat', 'pinggang', 'angkat-bahu', 'jalan'] as const;
export const EXPRESSIONS = ['senang', 'netral', 'kaget', 'sedih', 'marah', 'bingung'] as const;
export const HAIRS = ['botak', 'cepak', 'pendek', 'jambul', 'belah-tengah', 'spiky', 'mohawk', 'keriting', 'emo', 'bob', 'kuncir', 'panjang'] as const;
export const FACE_SHAPES = ['bulat', 'oval', 'kotak', 'hati', 'tembem'] as const;
export const HEADWEARS = ['none', 'helm-proyek', 'topi', 'caping', 'peci', 'kupluk', 'hijab', 'kerudung', 'topi-polisi'] as const;
export const EYEWEARS = ['none', 'kacamata', 'kacamata-hitam', 'kacamata-safety'] as const;
export const MASKS = ['none', 'masker', 'masker-debu', 'bandana', 'topeng'] as const;
export const OUTFITS = [
	'kaos',
	'kemeja',
	'kemeja-kotak',
	'batik',
	'rompi-proyek',
	'overall',
	'wearpack',
	'jaket',
	'seragam-minimarket',
	'tukang-parkir',
	'jas',
	'celemek',
	'teknisi',
	'singlet',
	'daster',
	'polisi',
] as const;
export const HOLDINGS = ['none', 'palu', 'kunci', 'meteran', 'hp', 'clipboard'] as const;

export type Pose = (typeof POSES)[number];
export type Expression = (typeof EXPRESSIONS)[number];
export type Hair = (typeof HAIRS)[number];
export type FaceShape = (typeof FACE_SHAPES)[number];
export type Headwear = (typeof HEADWEARS)[number];
export type Eyewear = (typeof EYEWEARS)[number];
export type Mask = (typeof MASKS)[number];
export type Outfit = (typeof OUTFITS)[number];
export type Holding = (typeof HOLDINGS)[number];

/** A spoken word (seconds), e.g. from a Scribe transcript. */
export type SpokenWord = {start: number; end: number};

/**
 * Lip flap for `talk`: 0 between words, inside a word it opens and closes about six times a
 * second (one flap per syllable-ish), never fully shut mid-word. Pure function of time.
 */
export const mouthOpen = (t: number, words: readonly SpokenWord[]): number => {
	for (const w of words) {
		if (t < w.start || t > w.end) continue;
		const d = Math.max(0.05, w.end - w.start);
		const flaps = Math.max(1, Math.round(d * 6));
		const k = Math.abs(Math.sin(((t - w.start) / d) * flaps * Math.PI));
		return 0.25 + 0.75 * k;
	}
	return 0;
};

export type TokohProps = {
	x?: number;
	y?: number;
	height?: number;
	facing?: 'kanan' | 'kiri';
	time?: number;
	pop?: number;
	/** Mouth opening while speaking, 0 = closed (expression mouth), 1 = wide open. */
	talk?: number;
	pose?: Pose;
	expression?: Expression;
	faceShape?: FaceShape;
	lashes?: boolean;
	hair?: Hair;
	headwear?: Headwear;
	eyewear?: Eyewear;
	mask?: Mask;
	outfit?: Outfit;
	holding?: Holding;
	skin?: string;
	hairColor?: string;
	shirtColor?: string;
	pantsColor?: string;
	hatColor?: string;
	shadow?: boolean;
	outline?: boolean;
};

// ---------------------------------------------------------------------------
// constants & helpers
// ---------------------------------------------------------------------------

type P = [number, number];

const INK = '#1E1E1E';
const VB_W = 480;
const VB_H = 640;
const FOOT_Y = 600;
const SW = 6; // outline width
const LIMB = 9; // stick limb width

const ARM: [number, number] = [72, 68];
const LEG: [number, number] = [96, 96];

const rgb = (c: string) => {
	let h = c.replace('#', '');
	if (h.length === 3) h = h.split('').map((x) => x + x).join('');
	const n = parseInt(h.slice(0, 6), 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: string, b: string, k: number) => {
	const A = rgb(a);
	const B = rgb(b);
	return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
};
const dark = (c: string, k = 0.22) => mix(c, '#000000', k);
const light = (c: string, k = 0.4) => mix(c, '#FFFFFF', k);

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const easeOutBack = (x: number) => {
	const c1 = 1.9;
	const c3 = c1 + 1;
	return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Two-bone IK: elbow/knee + end point, bending toward `hint`. */
const ik = (s: P, t: P, l1: number, l2: number, hint: P): [P, P] => {
	const dx = t[0] - s[0];
	const dy = t[1] - s[1];
	const d = Math.hypot(dx, dy) || 1;
	const dc = clamp(d, Math.abs(l1 - l2) + 1, l1 + l2 - 0.5);
	const ux = dx / d;
	const uy = dy / d;
	const end: P = [s[0] + ux * dc, s[1] + uy * dc];
	const a = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc);
	const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
	const m: P = [s[0] + ux * a, s[1] + uy * a];
	const e1: P = [m[0] - uy * h, m[1] + ux * h];
	const e2: P = [m[0] + uy * h, m[1] - ux * h];
	const d1 = Math.hypot(e1[0] - hint[0], e1[1] - hint[1]);
	const d2 = Math.hypot(e2[0] - hint[0], e2[1] - hint[1]);
	return [d1 <= d2 ? e1 : e2, end];
};

const pts = (...p: P[]) => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');

// ---------------------------------------------------------------------------
// poses: hand / foot targets per pose, driven by time
// ---------------------------------------------------------------------------

type Rig = {lh: P; rh: P; lHint: P; rHint: P; lf: P; rf: P; bob: number; tilt: number; shrug: number};

const rig = (pose: Pose, t: number): Rig => {
	const s = Math.sin;
	const sway = 2 * s(t * 1.6);
	const r: Rig = {
		lh: [146 + sway, 392],
		rh: [334 - sway, 392],
		lHint: [116, 330],
		rHint: [364, 330],
		lf: [206, FOOT_Y],
		rf: [274, FOOT_Y],
		bob: 1.6 * s(t * 2.2),
		tilt: 1.5 * s(t * 1.1),
		shrug: 0,
	};
	switch (pose) {
		case 'melambai':
			r.rh = [350 + 20 * s(t * 10), 148];
			r.rHint = [380, 250];
			r.tilt = 4 + 1.5 * s(t * 1.1);
			break;
		case 'menunjuk':
			r.rh = [452, 232 + 3 * s(t * 3)];
			r.rHint = [380, 300];
			r.tilt = 3;
			break;
		case 'berpikir':
			r.rh = [258, 240];
			r.rHint = [334, 344];
			r.lh = [284, 334];
			r.lHint = [196, 372];
			r.tilt = -6 + 1.5 * s(t * 1.1);
			break;
		case 'bingung':
			r.rh = [334 + 4 * s(t * 14), 112];
			r.rHint = [372, 230];
			r.lh = [204, 374];
			r.lHint = [120, 330];
			r.tilt = -7;
			break;
		case 'semangat': {
			const j = Math.abs(s(t * 6));
			r.lh = [116, 150 - 10 * j];
			r.rh = [364, 150 - 10 * j];
			r.lHint = [110, 250];
			r.rHint = [370, 250];
			r.bob = -10 * j;
			r.lf = [204, FOOT_Y - 14 * j];
			r.rf = [276, FOOT_Y - 14 * j];
			r.tilt = 0;
			break;
		}
		case 'pinggang':
			r.lh = [204, 374];
			r.rh = [276, 374];
			r.lHint = [120, 330];
			r.rHint = [360, 330];
			break;
		case 'angkat-bahu':
			r.lh = [112, 300];
			r.rh = [368, 300];
			r.lHint = [158, 348];
			r.rHint = [322, 348];
			r.shrug = 8;
			r.tilt = 6;
			break;
		case 'jalan': {
			const w = s(t * 7);
			r.lf = [206, FOOT_Y - 26 * Math.max(0, w)];
			r.rf = [274, FOOT_Y - 26 * Math.max(0, -w)];
			r.lh = [148 - 6 * w, 388 + 14 * w];
			r.rh = [332 + 6 * w, 388 - 14 * w];
			r.bob = -4 * Math.abs(w);
			r.tilt = 2 * w;
			break;
		}
		default:
			break;
	}
	return r;
};

// ---------------------------------------------------------------------------
// face
// ---------------------------------------------------------------------------

const EYE_L: P = [212, 152];
const EYE_R: P = [268, 152];

const Face: React.FC<{expression: Expression; blink: boolean; lashes: boolean; talk?: number}> = ({expression, blink, lashes, talk = 0}) => {
	const brows: Record<Expression, [P, P, P, P]> = {
		senang: [[198, 128], [224, 124], [256, 124], [282, 128]],
		netral: [[198, 128], [224, 128], [256, 128], [282, 128]],
		kaget: [[198, 120], [224, 115], [256, 115], [282, 120]],
		sedih: [[198, 130], [224, 122], [256, 122], [282, 130]],
		marah: [[198, 122], [226, 132], [254, 132], [282, 122]],
		bingung: [[198, 120], [224, 115], [256, 130], [282, 130]],
	};
	const b = brows[expression];
	const big = expression === 'kaget';
	const eye = (c: P) =>
		blink ? (
			<path d={`M ${c[0] - 9} ${c[1]} Q ${c[0]} ${c[1] + 5} ${c[0] + 9} ${c[1]}`} stroke={INK} strokeWidth={4.5} strokeLinecap="round" fill="none" />
		) : (
			<g>
				<ellipse cx={c[0]} cy={c[1]} rx={big ? 9.5 : 8} ry={big ? 12.5 : 10} fill={INK} />
				<circle cx={c[0] + 2.6} cy={c[1] - 3.6} r={2.8} fill="#FFFFFF" />
			</g>
		);
	const open = Math.min(1, Math.max(0, talk));
	const talking = (() => {
		if (open < 0.03) return null;
		const h = 4 + 18 * open; // lower-lip depth
		const down = expression === 'sedih' || expression === 'marah';
		const lip = expression === 'senang' ? 190 : down ? 194 : 191; // mouth corners
		const top = expression === 'senang' ? lip + 4 : down ? lip - 5 : lip; // upper-lip centre
		const w = expression === 'kaget' ? 12 : 17;
		return (
			<g>
				<path
					d={`M ${240 - w} ${lip} Q 240 ${top} ${240 + w} ${lip} Q 240 ${lip + h * 1.6} ${240 - w} ${lip} Z`}
					fill="#8E3B3B"
					stroke={INK}
					strokeWidth={4}
					strokeLinejoin="round"
				/>
				{open > 0.45 ? <ellipse cx={240} cy={lip + h * 0.62} rx={w * 0.45} ry={h * 0.18} fill="#D86A6A" /> : null}
			</g>
		);
	})();
	const mouth = talking ?? (() => {
		switch (expression) {
			case 'senang':
				return <path d="M 220 184 Q 240 212 260 184 Q 240 192 220 184 Z" fill="#8E3B3B" stroke={INK} strokeWidth={4} strokeLinejoin="round" />;
			case 'netral':
				return <path d="M 227 192 L 253 192" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />;
			case 'kaget':
				return <ellipse cx={240} cy={196} rx={9} ry={12} fill="#8E3B3B" stroke={INK} strokeWidth={4} />;
			case 'sedih':
				return <path d="M 225 200 Q 240 186 255 200" stroke={INK} strokeWidth={4.5} strokeLinecap="round" fill="none" />;
			case 'marah':
				return <path d="M 224 199 Q 240 188 256 199 Z" fill="#8E3B3B" stroke={INK} strokeWidth={4} strokeLinejoin="round" />;
			case 'bingung':
				return <path d="M 224 194 Q 232 187 240 194 Q 248 201 256 194" stroke={INK} strokeWidth={4.5} strokeLinecap="round" fill="none" />;
		}
	})();
	return (
		<g>
			<ellipse cx={193} cy={176} rx={13} ry={8} fill="#F28C8C" opacity={0.45} />
			<ellipse cx={287} cy={176} rx={13} ry={8} fill="#F28C8C" opacity={0.45} />
			{eye(EYE_L)}
			{eye(EYE_R)}
			{lashes
				? ([
						[EYE_L, -1],
						[EYE_R, 1],
					] as [P, number][]).map(([c, k], i) => (
						<path
							key={i}
							d={blink ? `M ${c[0] + k * 9} ${c[1]} l ${k * 7} -4` : `M ${c[0] + k * 6} ${c[1] - 6} l ${k * 8} -5 M ${c[0] + k * 2} ${c[1] - 9} l ${k * 4} -7`}
							stroke={INK}
							strokeWidth={3.5}
							strokeLinecap="round"
						/>
					))
				: null}
			<path d={`M ${pts(b[0], b[1])}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
			<path d={`M ${pts(b[2], b[3])}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
			{mouth}
		</g>
	);
};

// ---------------------------------------------------------------------------
// head shapes: same crown (hats & hair sit at y≈64..116), different cheeks and jaw
// ---------------------------------------------------------------------------

const HEADS: Record<FaceShape, {d: string; ear: [number, number, number]}> = {
	bulat: {d: 'M 156 150 A 84 80 0 1 0 324 150 A 84 80 0 1 0 156 150 Z', ear: [157, 323, 160]},
	oval: {d: 'M 168 146 C 168 84, 204 66, 240 66 C 276 66, 312 84, 312 146 C 312 214, 280 254, 240 256 C 200 254, 168 214, 168 146 Z', ear: [170, 310, 156]},
	kotak: {d: 'M 156 112 C 156 80, 180 68, 214 68 L 266 68 C 300 68, 324 80, 324 112 L 324 208 C 324 230, 308 238, 284 238 L 196 238 C 172 238, 156 230, 156 208 Z', ear: [157, 323, 160]},
	hati: {d: 'M 152 136 C 152 84, 196 66, 240 66 C 284 66, 328 84, 328 136 C 328 186, 286 230, 240 256 C 194 230, 152 186, 152 136 Z', ear: [155, 325, 146]},
	tembem: {d: 'M 172 136 C 172 86, 204 68, 240 68 C 276 68, 308 86, 308 136 C 344 168, 346 230, 240 236 C 134 230, 136 168, 172 136 Z', ear: [173, 307, 132]},
};

// ---------------------------------------------------------------------------
// hair, headwear, eyewear, masks
// ---------------------------------------------------------------------------

/** Blob made of circles with one clean outer ink line (strokes first, fills on top). */
const Cloud: React.FC<{c: [number, number, number][]; fill: string}> = ({c, fill}) => (
	<g>
		{c.map(([x, y, r], i) => (
			<circle key={`s${i}`} cx={x} cy={y} r={r} fill={INK} stroke={INK} strokeWidth={SW * 2} />
		))}
		{c.map(([x, y, r], i) => (
			<circle key={`f${i}`} cx={x} cy={y} r={r} fill={fill} />
		))}
	</g>
);

const CROWN = 'M 157 160 C 146 96, 190 64, 240 64 C 292 64, 334 96, 323 160';

const HairBack: React.FC<{hair: Hair; color: string}> = ({hair, color}) => {
	const p = {fill: dark(color, 0.12), stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const};
	switch (hair) {
		case 'panjang':
			return <path {...p} d="M 166 128 C 136 200, 130 280, 146 310 L 334 310 C 350 280, 344 200, 314 128 Z" />;
		case 'emo':
			return <path {...p} d="M 168 110 L 140 168 L 158 160 L 142 222 L 168 196 L 164 250 L 190 214 L 290 214 L 316 250 L 312 196 L 338 222 L 322 160 L 340 168 L 312 110 Z" />;
		case 'kuncir':
			return (
				<g>
					<path {...p} d="M 300 96 C 362 86, 384 150, 356 220 C 348 240, 326 246, 334 220 C 348 172, 340 130, 300 120 Z" />
					<circle cx={312} cy={104} r={10} fill="#E05A4F" stroke={INK} strokeWidth={4} />
				</g>
			);
		case 'keriting':
			return (
				<Cloud
					fill={dark(color, 0.12)}
					c={[
						[150, 176, 26],
						[330, 176, 26],
						[146, 132, 30],
						[334, 132, 30],
					]}
				/>
			);
		default:
			return null;
	}
};

const HairFront: React.FC<{hair: Hair; color: string}> = ({hair, color}) => {
	const p = {fill: color, stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const};
	const shine = <path d="M 186 92 C 200 78, 220 72, 240 72" stroke={light(color, 0.45)} strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.8} />;
	switch (hair) {
		case 'cepak':
			return (
				<g>
					<path {...p} d="M 160 146 C 154 94, 194 68, 240 68 C 286 68, 326 94, 320 146 C 312 122, 300 110, 290 106 Q 240 98 190 106 C 180 110, 168 122, 160 146 Z" />
					<path d="M 196 88 l 4 -6 M 214 82 l 4 -6 M 232 80 l 4 -6 M 250 80 l 4 -6 M 268 82 l 4 -6 M 286 88 l 4 -6" stroke={light(color, 0.35)} strokeWidth={3} strokeLinecap="round" />
				</g>
			);
		case 'pendek':
			return <path {...p} d={`${CROWN} C 320 130, 308 108, 292 100 C 272 112, 238 114, 214 102 C 192 108, 166 126, 157 160 Z`} />;
		case 'jambul':
			return (
				<g>
					<path {...p} d={`${CROWN} C 320 130, 308 108, 292 100 C 272 112, 238 114, 214 102 C 192 108, 166 126, 157 160 Z`} />
					<path {...p} d="M 190 96 C 182 44, 262 22, 306 60 C 282 54, 252 58, 236 84 C 222 74, 204 80, 190 96 Z" />
				</g>
			);
		case 'belah-tengah':
			return (
				<g>
					<path {...p} d="M 156 168 C 144 96, 190 62, 240 62 C 290 62, 336 96, 324 168 C 318 130, 300 108, 274 100 C 260 102, 248 108, 240 116 C 232 108, 220 102, 206 100 C 180 108, 162 130, 156 168 Z" />
					<path d="M 240 66 L 240 112" stroke={dark(color, 0.4)} strokeWidth={3} />
					{shine}
				</g>
			);
		case 'spiky':
			return (
				<path
					{...p}
					d="M 156 160 L 138 134 L 160 124 L 144 92 L 174 96 L 170 58 L 200 78 L 208 38 L 232 70 L 250 32 L 264 68 L 290 42 L 292 80 L 324 64 L 314 98 L 342 102 L 322 128 L 340 152 L 324 160 C 318 128, 300 110, 284 106 L 270 120 L 260 104 L 244 122 L 232 104 L 218 120 L 206 106 L 192 118 C 176 124, 162 140, 156 160 Z"
				/>
			);
		case 'mohawk':
			return (
				<g>
					<path d={`${CROWN} C 320 130, 306 106, 290 100 Q 240 92 190 100 C 174 106, 160 130, 157 160 Z`} fill={color} opacity={0.28} />
					<path {...p} d="M 214 100 L 200 44 L 222 66 L 226 16 L 244 60 L 260 20 L 264 66 L 286 42 L 270 102 Q 240 110 214 100 Z" />
				</g>
			);
		case 'keriting':
			return (
				<Cloud
					fill={color}
					c={[
						[240, 58, 40],
						[196, 68, 34],
						[284, 68, 34],
						[166, 98, 30],
						[314, 98, 30],
						[156, 136, 24],
						[324, 136, 24],
						[212, 88, 24],
						[240, 90, 24],
						[268, 88, 24],
					]}
				/>
			);
		case 'emo':
			return (
				<g>
					<path
						{...p}
						d="M 156 166 C 144 100, 188 58, 242 58 C 300 58, 340 100, 328 178 L 318 210 L 308 190 L 298 208 L 288 188 L 272 200 L 258 168 C 242 132, 214 112, 186 110 C 172 116, 160 140, 156 166 Z"
					/>
					<path d="M 200 80 C 240 74, 286 96, 306 150 M 236 74 C 270 82, 292 112, 296 160" stroke={light(color, 0.35)} strokeWidth={4} strokeLinecap="round" fill="none" />
				</g>
			);
		case 'bob':
			return (
				<g>
					<path {...p} d="M 156 200 C 140 110, 186 62, 240 62 C 294 62, 340 110, 324 200 L 326 230 L 298 230 C 304 190, 304 150, 296 116 L 184 116 C 176 150, 176 190, 182 230 L 154 230 Z" />
					{shine}
				</g>
			);
		case 'kuncir':
			return (
				<g>
					<path {...p} d={`${CROWN} C 316 122, 284 98, 240 100 C 196 98, 164 122, 157 160 Z`} />
					<path d="M 196 86 C 214 74, 236 70, 262 72" stroke={light(color, 0.45)} strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.8} />
				</g>
			);
		case 'panjang':
			return <path {...p} d="M 156 172 C 144 98, 190 62, 240 62 C 292 62, 338 98, 324 172 C 320 130, 304 106, 280 98 C 254 116, 216 120, 188 110 C 172 126, 160 146, 156 172 Z" />;
		default:
			return null;
	}
};

const Headwear: React.FC<{kind: Headwear; color: string}> = ({kind, color}) => {
	const o = {stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const};
	switch (kind) {
		case 'helm-proyek':
			return (
				<g>
					<path {...o} fill={color} d="M 158 112 C 156 26, 324 26, 322 112 Z" />
					<rect {...o} fill={dark(color, 0.12)} x={228} y={48} width={24} height={62} rx={9} />
					<path d="M 180 92 C 182 66, 200 54, 216 50" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.6} />
					<rect {...o} fill={color} x={136} y={104} width={208} height={18} rx={9} />
				</g>
			);
		case 'topi':
			return (
				<g>
					<path {...o} fill={color} d="M 162 116 C 160 38, 320 38, 318 116 Z" />
					<path d="M 240 58 L 240 112 M 204 70 C 196 84, 194 100, 196 114 M 276 70 C 284 84, 286 100, 284 114" stroke={dark(color, 0.3)} strokeWidth={3} fill="none" />
					<circle {...o} strokeWidth={4} fill={dark(color, 0.15)} cx={240} cy={56} r={7} />
					<ellipse {...o} fill={dark(color, 0.18)} cx={240} cy={116} rx={90} ry={13} />
				</g>
			);
		case 'caping':
			return (
				<g>
					<path {...o} fill="#DDB86C" d="M 240 14 L 92 114 Q 240 138 388 114 Z" />
					<path d="M 240 14 L 140 120 M 240 14 L 190 126 M 240 14 L 240 128 M 240 14 L 290 126 M 240 14 L 340 120" stroke="#B48C45" strokeWidth={2.5} fill="none" />
					<path d="M 160 70 L 320 70 M 124 94 L 356 94" stroke="#B48C45" strokeWidth={2.5} fill="none" opacity={0.7} />
					<path d="M 92 114 Q 240 138 388 114" stroke={INK} strokeWidth={SW} fill="none" strokeLinecap="round" />
				</g>
			);
		case 'peci':
			return (
				<g>
					<path {...o} fill="#232327" d="M 168 116 L 178 60 Q 240 48 302 60 L 312 116 Q 240 124 168 116 Z" />
					<path d="M 186 70 Q 240 60 294 70" stroke="#FFFFFF" strokeWidth={4} opacity={0.18} fill="none" strokeLinecap="round" />
				</g>
			);
		case 'kupluk':
			return (
				<g>
					<path {...o} fill={color} d="M 160 116 C 158 32, 322 32, 320 116 Z" />
					<circle {...o} fill={light(color, 0.3)} cx={240} cy={38} r={17} />
					<rect {...o} fill={dark(color, 0.14)} x={154} y={96} width={172} height={28} rx={13} />
					<path d={Array.from({length: 13}, (_, i) => `M ${170 + i * 11.7} 102 L ${170 + i * 11.7} 118`).join(' ')} stroke={dark(color, 0.35)} strokeWidth={2.5} />
				</g>
			);
		case 'topi-polisi': {
			const gold = '#E8B53A';
			return (
				<g transform="translate(0 -9)">
					<path {...o} fill={color} d="M 144 80 C 150 40, 330 40, 336 80 Q 334 94 312 100 L 168 100 Q 146 94 144 80 Z" />
					<path d="M 170 62 Q 240 44 310 62" stroke="#FFFFFF" strokeWidth={5} opacity={0.22} fill="none" strokeLinecap="round" />
					<rect {...o} fill={dark(color, 0.35)} x={166} y={90} width={148} height={20} rx={4} />
					<path {...o} fill="#1B1B1E" d="M 164 108 L 316 108 Q 304 126 240 128 Q 176 126 164 108 Z" />
					<path d="M 172 106 Q 240 114 308 106" stroke={gold} strokeWidth={4} fill="none" strokeLinecap="round" />
					<path {...o} strokeWidth={3.5} fill={gold} d="M 240 62 L 247 77 L 263 78 L 251 89 L 255 104 L 240 96 L 225 104 L 229 89 L 217 78 L 233 77 Z" />
				</g>
			);
		}
		default:
			return null;
	}
};

const HijabBack: React.FC<{color: string; long?: boolean}> = ({color, long}) => (
	<path
		d={long ? 'M 146 170 C 134 54, 346 54, 334 170 L 352 330 Q 240 360 128 330 Z' : 'M 148 170 C 136 56, 344 56, 332 170 L 356 304 Q 240 336 124 304 Z'}
		fill={dark(color, 0.12)}
		stroke={INK}
		strokeWidth={SW}
		strokeLinejoin="round"
	/>
);
const KerudungFront: React.FC<{color: string}> = ({color}) => (
	<g strokeLinecap="round">
		<path
			fillRule="evenodd"
			fill={color}
			stroke={INK}
			strokeWidth={SW}
			strokeLinejoin="round"
			d="M 144 166 C 132 42, 348 42, 336 166 C 344 238, 322 318, 240 348 C 158 318, 136 238, 144 166 Z M 180 168 A 60 70 0 1 0 300 168 A 60 70 0 1 0 180 168 Z"
		/>
		<path d="M 184 122 Q 240 74 296 122" stroke={INK} strokeWidth={16} fill="none" />
		<path d="M 184 122 Q 240 74 296 122" stroke={dark(color, 0.18)} strokeWidth={8} fill="none" />
		<path d="M 196 276 Q 240 304 284 276 M 214 306 Q 240 322 266 306" stroke={dark(color, 0.2)} strokeWidth={3} fill="none" />
		<path d="M 166 120 C 180 86, 210 68, 240 64" stroke="#FFFFFF" strokeWidth={5} opacity={0.35} fill="none" />
	</g>
);
const HijabFront: React.FC<{color: string}> = ({color}) => (
	<g>
		<path
			fillRule="evenodd"
			fill={color}
			stroke={INK}
			strokeWidth={SW}
			strokeLinejoin="round"
			d="M 148 168 C 136 48, 344 48, 332 168 C 338 232, 302 268, 240 276 C 178 268, 142 232, 148 168 Z M 178 162 A 62 72 0 1 0 302 162 A 62 72 0 1 0 178 162 Z"
		/>
		<path d="M 176 104 C 196 76, 226 68, 252 68" stroke="#FFFFFF" strokeWidth={5} opacity={0.35} fill="none" strokeLinecap="round" />
	</g>
);

const EyewearEl: React.FC<{kind: Eyewear}> = ({kind}) => {
	if (kind === 'kacamata')
		return (
			<g fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round">
				<circle cx={EYE_L[0]} cy={EYE_L[1]} r={21} fill="#FFFFFF" fillOpacity={0.18} />
				<circle cx={EYE_R[0]} cy={EYE_R[1]} r={21} fill="#FFFFFF" fillOpacity={0.18} />
				<path d="M 233 150 Q 240 144 247 150 M 191 148 L 160 144 M 289 148 L 320 144" />
			</g>
		);
	if (kind === 'kacamata-hitam')
		return (
			<g stroke={INK} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round">
				<path d="M 186 140 L 236 140 Q 236 172 212 172 Q 188 172 186 140 Z" fill="#24272C" />
				<path d="M 244 140 L 294 140 Q 292 172 268 172 Q 244 172 244 140 Z" fill="#24272C" />
				<path d="M 236 142 L 244 142 M 186 142 L 160 140 M 294 142 L 320 140" fill="none" />
				<path d="M 196 148 L 206 158 M 254 148 L 264 158" stroke="#FFFFFF" strokeWidth={3.5} opacity={0.55} />
			</g>
		);
	if (kind === 'kacamata-safety')
		return (
			<g strokeLinejoin="round">
				<path d="M 160 150 L 186 150 M 294 150 L 320 150" stroke="#2B2C2E" strokeWidth={9} strokeLinecap="round" />
				<rect x={184} y={130} width={112} height={44} rx={18} fill="#BFE3F2" fillOpacity={0.55} stroke={INK} strokeWidth={4.5} />
				<path d="M 192 134 L 288 134" stroke={INK} strokeWidth={7} strokeLinecap="round" />
				<path d="M 198 160 L 212 144" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
			</g>
		);
	return null;
};

const MaskEl: React.FC<{kind: Mask}> = ({kind}) => {
	if (kind === 'masker')
		return (
			<g strokeLinecap="round" strokeLinejoin="round">
				<path d="M 198 172 Q 176 166 160 160 M 198 206 Q 176 196 160 168 M 282 172 Q 304 166 320 160 M 282 206 Q 304 196 320 168" stroke={INK} strokeWidth={3} fill="none" />
				<rect x={196} y={166} width={88} height={46} rx={14} fill="#A8D8EA" stroke={INK} strokeWidth={4.5} />
				<path d="M 206 180 L 274 180 M 204 190 L 276 190 M 206 200 L 274 200" stroke="#6FAFC6" strokeWidth={3} />
			</g>
		);
	if (kind === 'masker-debu')
		return (
			<g strokeLinecap="round" strokeLinejoin="round">
				<path d="M 202 178 L 160 150 M 204 206 L 160 172 M 278 178 L 320 150 M 276 206 L 320 172" stroke="#E2A43B" strokeWidth={3.5} fill="none" />
				<ellipse cx={240} cy={192} rx={44} ry={28} fill="#F4F1EA" stroke={INK} strokeWidth={4.5} />
				<path d="M 240 166 L 240 218" stroke="#C9C3B6" strokeWidth={3} />
				<circle cx={262} cy={196} r={10} fill="#F28C28" stroke={INK} strokeWidth={3.5} />
			</g>
		);
	if (kind === 'bandana')
		return (
			<g strokeLinejoin="round">
				<path d="M 166 166 Q 240 176 314 166 Q 300 214 240 240 Q 180 214 166 166 Z" fill="#D64545" stroke={INK} strokeWidth={4.5} />
				{[
					[206, 184],
					[240, 188],
					[274, 184],
					[222, 206],
					[258, 206],
					[240, 224],
				].map(([x, y], i) => (
					<circle key={i} cx={x} cy={y} r={3.5} fill="#FFFFFF" opacity={0.85} />
				))}
			</g>
		);
	if (kind === 'topeng')
		return (
			<g strokeLinejoin="round" strokeLinecap="round">
				<path d="M 186 146 L 158 140 M 294 146 L 322 140" stroke={INK} strokeWidth={4} />
				<path
					fillRule="evenodd"
					fill="#232327"
					stroke={INK}
					strokeWidth={4}
					d="M 184 146 C 186 128, 220 126, 240 138 C 260 126, 294 128, 296 146 C 296 168, 268 176, 240 162 C 212 176, 184 168, 184 146 Z M 198 152 A 14 12 0 1 0 226 152 A 14 12 0 1 0 198 152 Z M 254 152 A 14 12 0 1 0 282 152 A 14 12 0 1 0 254 152 Z"
				/>
			</g>
		);
	return null;
};

// ---------------------------------------------------------------------------
// body & outfits (body box x 168..312, y 222..418, pants from y 362)
// ---------------------------------------------------------------------------

const BODY = {x: 168, y: 222, w: 144, h: 196, rx: 48};
const WAIST = 362;

const Collar: React.FC<{color: string}> = ({color}) => (
	<g stroke={INK} strokeWidth={4} strokeLinejoin="round">
		<path d="M 240 240 L 204 222 L 212 256 Z" fill={color} />
		<path d="M 240 240 L 276 222 L 268 256 Z" fill={color} />
	</g>
);
const Buttons: React.FC = () => (
	<g>
		<path d="M 240 244 L 240 362" stroke={INK} strokeWidth={3.5} />
		{[272, 302, 332].map((y) => (
			<circle key={y} cx={246} cy={y} r={3.5} fill={INK} />
		))}
	</g>
);

const OutfitEl: React.FC<{outfit: Outfit; shirt: string; pants: string; skin: string; uid: string}> = ({outfit, shirt, pants, skin, uid}) => {
	const ink = {stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' as const};
	const pantsFill = outfit === 'wearpack' ? dark(shirt, 0.08) : pants;
	const base = (
		<>
			<rect x={BODY.x - 10} y={BODY.y - 10} width={BODY.w + 20} height={WAIST - BODY.y + 10} fill={shirt} />
			<rect x={BODY.x - 10} y={WAIST} width={BODY.w + 20} height={80} fill={pantsFill} />
			<path d={`M 240 ${WAIST + 24} L 240 430`} stroke={INK} strokeWidth={4} />
		</>
	);
	switch (outfit) {
		case 'kaos':
			return (
				<>
					{base}
					<path d="M 214 224 Q 240 252 266 224" {...ink} fill="none" />
				</>
			);
		case 'kemeja':
			return (
				<>
					{base}
					<rect {...ink} fill={dark(shirt, 0.06)} x={262} y={274} width={30} height={28} rx={4} />
					<Buttons />
					<Collar color={light(shirt, 0.55)} />
				</>
			);
		case 'kemeja-kotak':
			return (
				<>
					<defs>
						<pattern id={`plaid${uid}`} width={40} height={40} patternUnits="userSpaceOnUse">
							<rect width={40} height={40} fill={shirt} />
							<rect x={0} width={14} height={40} fill={dark(shirt, 0.35)} opacity={0.55} />
							<rect y={0} width={40} height={14} fill={dark(shirt, 0.35)} opacity={0.55} />
							<path d="M 27 0 L 27 40 M 0 27 L 40 27" stroke={light(shirt, 0.6)} strokeWidth={2.5} opacity={0.8} />
						</pattern>
					</defs>
					{base}
					<rect x={BODY.x - 10} y={BODY.y - 10} width={BODY.w + 20} height={WAIST - BODY.y + 10} fill={`url(#plaid${uid})`} />
					<Buttons />
					<Collar color={dark(shirt, 0.15)} />
				</>
			);
		case 'batik': {
			const motif = '#E8B04B';
			return (
				<>
					<defs>
						<pattern id={`batik${uid}`} width={36} height={36} patternUnits="userSpaceOnUse">
							<rect width={36} height={36} fill={shirt} />
							{[0, 90, 180, 270].map((a) => (
								<ellipse key={a} cx={18} cy={8} rx={5} ry={8} fill="none" stroke={motif} strokeWidth={2.2} transform={`rotate(${a} 18 18)`} />
							))}
							<circle cx={18} cy={18} r={2.4} fill={motif} />
							<circle cx={0} cy={0} r={3} fill={motif} />
							<circle cx={36} cy={0} r={3} fill={motif} />
							<circle cx={0} cy={36} r={3} fill={motif} />
							<circle cx={36} cy={36} r={3} fill={motif} />
						</pattern>
					</defs>
					{base}
					<rect x={BODY.x - 10} y={BODY.y - 10} width={BODY.w + 20} height={WAIST - BODY.y + 10} fill={`url(#batik${uid})`} />
					<Buttons />
					<Collar color={dark(shirt, 0.25)} />
				</>
			);
		}
		case 'rompi-proyek': {
			const vest = '#F28C28';
			const refl = '#E9E9E9';
			return (
				<>
					{base}
					<path d="M 214 224 Q 240 252 266 224" {...ink} fill="none" />
					<path {...ink} fill={vest} d="M 160 214 L 214 214 L 228 260 L 228 362 L 160 362 Z" />
					<path {...ink} fill={vest} d="M 320 214 L 266 214 L 252 260 L 252 362 L 320 362 Z" />
					<rect {...ink} fill={refl} x={160} y={298} width={68} height={14} />
					<rect {...ink} fill={refl} x={252} y={298} width={68} height={14} />
					<rect {...ink} fill={refl} x={160} y={330} width={68} height={14} />
					<rect {...ink} fill={refl} x={252} y={330} width={68} height={14} />
				</>
			);
		}
		case 'overall': {
			const denim = pants;
			return (
				<>
					{base}
					<path d="M 214 224 Q 240 252 266 224" {...ink} fill="none" />
					<path d="M 206 282 L 186 214 M 274 282 L 294 214" stroke={INK} strokeWidth={14} strokeLinecap="round" />
					<path d="M 206 282 L 186 214 M 274 282 L 294 214" stroke={denim} strokeWidth={8} strokeLinecap="round" />
					<rect {...ink} fill={denim} x={200} y={276} width={80} height={96} rx={6} />
					<rect {...ink} fill={dark(denim, 0.12)} x={220} y={300} width={40} height={28} rx={4} />
					<circle cx={208} cy={286} r={5} fill="#E8B04B" stroke={INK} strokeWidth={2.5} />
					<circle cx={272} cy={286} r={5} fill="#E8B04B" stroke={INK} strokeWidth={2.5} />
				</>
			);
		}
		case 'wearpack':
			return (
				<>
					{base}
					<path d="M 240 236 L 240 418" stroke={dark(shirt, 0.45)} strokeWidth={4} />
					<rect {...ink} fill={dark(shirt, 0.12)} x={192} y={270} width={32} height={30} rx={4} />
					<rect {...ink} fill={dark(shirt, 0.12)} x={256} y={270} width={32} height={30} rx={4} />
					<path d="M 192 280 L 224 280 M 256 280 L 288 280" stroke={INK} strokeWidth={3} />
					<rect x={158} y={326} width={164} height={14} fill="#E9E9E9" stroke={INK} strokeWidth={4} />
					<rect x={158} y={WAIST - 2} width={164} height={10} fill={dark(shirt, 0.3)} />
					<Collar color={dark(shirt, 0.15)} />
				</>
			);
		case 'seragam-minimarket':
			return (
				<>
					{base}
					<rect x={158} y={292} width={164} height={12} fill="#E63946" />
					<rect x={158} y={304} width={164} height={8} fill="#FFD23F" />
					<path d="M 158 292 L 322 292 M 158 312 L 322 312" stroke={INK} strokeWidth={3} />
					<path d="M 240 238 L 240 278" stroke={INK} strokeWidth={3.5} />
					<circle cx={246} cy={252} r={3.5} fill={INK} />
					<circle cx={246} cy={268} r={3.5} fill={INK} />
					<rect x={256} y={260} width={36} height={16} rx={3} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
					<path d="M 262 268 L 286 268" stroke="#9AA0A6" strokeWidth={3} strokeLinecap="round" />
					<Collar color={dark(shirt, 0.12)} />
				</>
			);
		case 'tukang-parkir': {
			const vest = '#F57C1F';
			return (
				<>
					{base}
					<path {...ink} fill={vest} d="M 160 214 L 206 214 L 240 262 L 274 214 L 320 214 L 320 362 L 160 362 Z" />
					<text x={240} y={306} textAnchor="middle" fontFamily='"Noto Sans", "DejaVu Sans", sans-serif' fontWeight={900} fontSize={24} letterSpacing={1} fill="#FFFFFF" stroke={INK} strokeWidth={1.2}>
						PARKIR
					</text>
					<rect {...ink} fill="#E9E9E9" x={160} y={326} width={160} height={14} />
					<path d="M 212 222 L 240 262 M 268 222 L 240 262" stroke="#2F6DB5" strokeWidth={4} />
					<rect x={228} y={260} width={26} height={14} rx={7} fill="#C9CCD1" stroke={INK} strokeWidth={3} />
					<circle cx={232} cy={267} r={2.5} fill={INK} />
				</>
			);
		}
		case 'jas':
			return (
				<>
					{base}
					<path d="M 204 218 L 240 304 L 276 218 Z" fill="#F7F5F0" />
					<path {...ink} fill="#C0392B" d="M 234 238 L 246 238 L 251 286 L 240 300 L 229 286 Z" />
					<path {...ink} fill="#A93226" d="M 231 226 L 249 226 L 246 240 L 234 240 Z" />
					<path {...ink} fill={dark(shirt, 0.2)} d="M 202 218 L 240 306 L 218 270 L 194 260 L 206 246 Z" />
					<path {...ink} fill={dark(shirt, 0.2)} d="M 278 218 L 240 306 L 262 270 L 286 260 L 274 246 Z" />
					<path d="M 240 306 L 240 362" stroke={INK} strokeWidth={3} />
					<circle cx={246} cy={322} r={4} fill={INK} />
					<circle cx={246} cy={344} r={4} fill={INK} />
					<path d="M 266 290 L 294 286 M 184 342 L 214 342 M 266 342 L 296 342" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
					<path d="M 270 288 L 276 278 L 282 288" fill="#FFFFFF" stroke={INK} strokeWidth={2} />
				</>
			);
		case 'celemek': {
			const canvas = '#C08A55';
			return (
				<>
					{base}
					<path d="M 214 224 Q 240 252 266 224" {...ink} fill="none" />
					<path d="M 208 252 L 194 216 M 272 252 L 286 216" stroke={INK} strokeWidth={10} strokeLinecap="round" />
					<path d="M 208 252 L 194 216 M 272 252 L 286 216" stroke={dark(canvas, 0.15)} strokeWidth={5} strokeLinecap="round" />
					<path {...ink} fill={canvas} d="M 204 248 L 276 248 L 278 300 L 306 304 L 314 432 L 166 432 L 174 304 L 202 300 Z" />
					<rect x={218} y={326} width={10} height={34} rx={2} fill="#F2C14E" stroke={INK} strokeWidth={2.5} transform="rotate(-10 223 343)" />
					<rect x={258} y={322} width={10} height={22} rx={3} fill="#D64545" stroke={INK} strokeWidth={2.5} />
					<path d="M 263 344 L 263 356" stroke="#9AA0A6" strokeWidth={4} />
					<rect {...ink} fill={dark(canvas, 0.15)} x={194} y={350} width={92} height={40} rx={4} />
					<path d="M 240 350 L 240 390" stroke={INK} strokeWidth={3} />
				</>
			);
		}
		case 'teknisi':
			return (
				<>
					{base}
					<rect {...ink} fill={dark(shirt, 0.08)} x={186} y={270} width={34} height={32} rx={4} />
					<rect {...ink} fill={dark(shirt, 0.08)} x={260} y={270} width={34} height={32} rx={4} />
					<path d="M 186 280 L 220 280 M 260 280 L 294 280" stroke={INK} strokeWidth={3} />
					<path d="M 196 262 L 196 276" stroke="#2F6DB5" strokeWidth={4} strokeLinecap="round" />
					<Buttons />
					<Collar color={dark(shirt, 0.15)} />
					<rect x={158} y={WAIST - 8} width={164} height={14} fill="#6E4A33" stroke={INK} strokeWidth={4} />
					<rect x={230} y={WAIST - 10} width={20} height={18} rx={3} fill="#C9CCD1" stroke={INK} strokeWidth={3} />
					<path d="M 186 344 L 186 360" stroke="#F2C14E" strokeWidth={7} strokeLinecap="round" />
					<rect {...ink} fill="#8A5A3B" x={172} y={358} width={32} height={42} rx={5} />
					<rect {...ink} fill="#8A5A3B" x={276} y={358} width={32} height={42} rx={5} />
				</>
			);
		case 'singlet':
			return (
				<>
					<rect x={BODY.x - 10} y={BODY.y - 10} width={BODY.w + 20} height={WAIST - BODY.y + 10} fill={skin} />
					<rect x={BODY.x - 10} y={WAIST} width={BODY.w + 20} height={80} fill={pants} />
					<path d={`M 240 ${WAIST + 24} L 240 430`} stroke={INK} strokeWidth={4} />
					<path {...ink} fill="#F4F1EA" d="M 190 212 L 212 212 Q 214 252 240 256 Q 266 252 268 212 L 290 212 Q 294 264 322 284 L 322 362 L 158 362 L 158 284 Q 186 264 190 212 Z" />
					<path d="M 186 300 L 186 356 M 206 296 L 206 356 M 226 292 L 226 356 M 254 292 L 254 356 M 274 296 L 274 356 M 294 300 L 294 356" stroke="#D9D3C6" strokeWidth={2.5} />
				</>
			);
		case 'daster':
			return (
				<>
					<defs>
						<pattern id={`daster${uid}`} width={44} height={44} patternUnits="userSpaceOnUse">
							<rect width={44} height={44} fill={shirt} />
							{[0, 72, 144, 216, 288].map((a) => (
								<circle key={a} cx={14} cy={8} r={4.5} fill="#FFFFFF" opacity={0.9} transform={`rotate(${a} 14 14)`} />
							))}
							<circle cx={14} cy={14} r={3.2} fill="#FFD23F" />
							<ellipse cx={34} cy={34} rx={6} ry={3} fill="#5E8C4A" transform="rotate(-30 34 34)" />
						</pattern>
					</defs>
					<rect x={BODY.x - 10} y={BODY.y - 10} width={BODY.w + 20} height={BODY.h + 30} fill={`url(#daster${uid})`} />
					<path d="M 210 224 Q 240 258 270 224" {...ink} fill="none" />
					<path d="M 176 400 Q 240 410 304 400" stroke={dark(shirt, 0.25)} strokeWidth={3} fill="none" />
				</>
			);
		case 'polisi': {
			const gold = '#E8B53A';
			return (
				<>
					{base}
					<rect {...ink} fill={dark(shirt, 0.08)} x={184} y={272} width={36} height={34} rx={4} />
					<rect {...ink} fill={dark(shirt, 0.08)} x={260} y={272} width={36} height={34} rx={4} />
					<path {...ink} fill={dark(shirt, 0.14)} d="M 182 270 L 222 270 L 222 284 L 202 290 L 182 284 Z" />
					<path {...ink} fill={dark(shirt, 0.14)} d="M 258 270 L 298 270 L 298 284 L 278 290 L 258 284 Z" />
					<path {...ink} strokeWidth={3} fill={gold} d="M 278 244 L 283 254 L 294 255 L 286 262 L 288 273 L 278 267 L 268 273 L 270 262 L 262 255 L 273 254 Z" />
					<rect x={188} y={256} width={30} height={10} rx={2} fill="#1B1B1E" stroke={INK} strokeWidth={2} />
					<path d="M 192 261 L 214 261" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" />
					<path d="M 174 236 Q 168 290 196 300" stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />
					<path d="M 174 236 Q 168 290 196 300" stroke={gold} strokeWidth={3.5} fill="none" strokeLinecap="round" />
					<Buttons />
					<Collar color={dark(shirt, 0.2)} />
					<rect {...ink} fill={dark(shirt, 0.3)} x={160} y={226} width={26} height={14} rx={3} />
					<rect {...ink} fill={dark(shirt, 0.3)} x={294} y={226} width={26} height={14} rx={3} />
					<rect x={158} y={WAIST - 8} width={164} height={14} fill="#1B1B1E" stroke={INK} strokeWidth={4} />
					<rect x={228} y={WAIST - 11} width={24} height={20} rx={3} fill={gold} stroke={INK} strokeWidth={3} />
				</>
			);
		}
		case 'jaket':
			return (
				<>
					{base}
					<path {...ink} fill={dark(shirt, 0.2)} d="M 196 222 Q 240 262 284 222 L 296 232 Q 240 282 184 232 Z" />
					<path d="M 240 252 L 240 362" stroke={INK} strokeWidth={4} />
					<path d="M 240 260 L 240 362" stroke="#C9CCD1" strokeWidth={2} strokeDasharray="3 4" />
					<rect x={235} y={270} width={10} height={16} rx={3} fill="#C9CCD1" stroke={INK} strokeWidth={2.5} />
					<path d="M 226 258 L 222 300 M 254 258 L 258 300" stroke={light(shirt, 0.6)} strokeWidth={3} strokeLinecap="round" />
					<path d="M 186 318 L 200 346 M 294 318 L 280 346" stroke={INK} strokeWidth={4} strokeLinecap="round" />
					<rect x={158} y={WAIST - 14} width={164} height={14} fill={dark(shirt, 0.2)} stroke={INK} strokeWidth={4} />
				</>
			);
	}
};

// ---------------------------------------------------------------------------
// tools held in the right hand
// ---------------------------------------------------------------------------

const Tool: React.FC<{kind: Holding; hand: P; elbow: P}> = ({kind, hand, elbow}) => {
	const ang = (Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]) * 180) / Math.PI - 90;
	const o = {stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' as const};
	const along = (children: React.ReactNode) => <g transform={`translate(${hand[0]} ${hand[1]}) rotate(${ang})`}>{children}</g>;
	const upright = (children: React.ReactNode) => <g transform={`translate(${hand[0]} ${hand[1]})`}>{children}</g>;
	switch (kind) {
		case 'palu':
			return along(
				<>
					<rect {...o} fill="#A7744A" x={-6} y={-16} width={12} height={70} rx={5} />
					<path {...o} fill="#8E959C" d="M -30 50 L 22 50 L 30 58 L 22 66 L -30 66 Q -36 58 -30 50 Z" />
				</>,
			);
		case 'kunci':
			return along(
				<>
					<rect {...o} fill="#A9B0B7" x={-6} y={-14} width={12} height={66} rx={5} />
					<path {...o} fill="#A9B0B7" d="M -7 50 L -19 60 L -19 80 L -7 88 L -7 76 L 7 76 L 7 88 L 19 80 L 19 60 L 7 50 Z" />
				</>,
			);
		case 'meteran':
			return upright(
				<>
					<rect {...o} fill="#F7E7A0" x={14} y={-6} width={30} height={10} rx={2} />
					<rect {...o} fill="#F2C14E" x={-20} y={-28} width={40} height={36} rx={9} />
					<circle cx={0} cy={-10} r={8} fill="#2B2C2E" />
				</>,
			);
		case 'hp':
			return upright(
				<>
					<rect {...o} fill="#26292E" x={-17} y={-54} width={34} height={60} rx={8} />
					<rect fill="#8FD3EE" x={-12} y={-47} width={24} height={44} rx={3} />
					<rect fill="#FFFFFF" opacity={0.7} x={-8} y={-41} width={16} height={4} rx={2} />
					<rect fill="#FFFFFF" opacity={0.5} x={-8} y={-33} width={12} height={4} rx={2} />
				</>,
			);
		case 'clipboard':
			return upright(
				<>
					<rect {...o} fill="#B98352" x={-8} y={-76} width={56} height={74} rx={6} />
					<rect fill="#FFFFFF" x={-1} y={-64} width={42} height={56} stroke={INK} strokeWidth={2.5} />
					<path d="M 6 -50 L 34 -50 M 6 -40 L 34 -40 M 6 -30 L 26 -30 M 6 -20 L 30 -20" stroke="#9AA0A6" strokeWidth={3} strokeLinecap="round" />
					<rect {...o} fill="#9AA0A6" x={10} y={-82} width={20} height={12} rx={3} />
				</>,
			);
		default:
			return null;
	}
};

// ---------------------------------------------------------------------------
// the character
// ---------------------------------------------------------------------------

export const Tokoh: React.FC<TokohProps> = ({
	x = 540,
	y = 1500,
	height = 1000,
	facing = 'kanan',
	time = 0,
	pop = 1,
	talk = 0,
	pose = 'berdiri',
	expression = 'senang',
	faceShape = 'bulat',
	lashes = false,
	hair = 'pendek',
	headwear = 'none',
	eyewear = 'none',
	mask = 'none',
	outfit = 'kaos',
	holding = 'none',
	skin = '#F2C9A0',
	hairColor = '#2E2522',
	shirtColor = '#4F8A8B',
	pantsColor = '#46506A',
	hatColor = '#F2C14E',
	shadow = true,
	outline = true,
}) => {
	const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
	const r = rig(pose, time);
	const bob = r.bob;
	const blink = time % 3.4 > 3.26;

	// joints
	const shL: P = [170, 272 + bob - r.shrug];
	const shR: P = [310, 272 + bob - r.shrug];
	const hipL: P = [216, 414 + bob];
	const hipR: P = [264, 414 + bob];
	const add = (p: P): P => [p[0], p[1] + bob];
	const [elL, hdL] = ik(shL, add(r.lh), ARM[0], ARM[1], r.lHint);
	const [elR, hdR] = ik(shR, add(r.rh), ARM[0], ARM[1], r.rHint);
	const [knL, ftL] = ik(hipL, r.lf, LEG[0], LEG[1], [186, 510]);
	const [knR, ftR] = ik(hipR, r.rf, LEG[0], LEG[1], [294, 510]);

	const sleeve = (s: P, e: P) => {
		const d = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1;
		const end: P = [s[0] + ((e[0] - s[0]) / d) * 26, s[1] + ((e[1] - s[1]) / d) * 26];
		return end;
	};
	const sleeveless = outfit === 'singlet';
	const slL = sleeveless ? shL : sleeve(shL, elL);
	const slR = sleeveless ? shR : sleeve(shR, elR);
	const sleeveColor = outfit === 'rompi-proyek' || outfit === 'overall' ? shirtColor : outfit === 'batik' || outfit === 'kemeja-kotak' ? dark(shirtColor, 0.08) : shirtColor;

	const hijab = headwear === 'hijab' || headwear === 'kerudung';
	const head = HEADS[faceShape] ?? HEADS.bulat;
	const headT = `translate(0 ${(bob * 1.1).toFixed(2)}) rotate(${r.tilt.toFixed(2)} 240 236)`;

	// entrance
	const pk = clamp(pop, 0, 1);
	const sc = pk >= 1 ? 1 : Math.max(0, easeOutBack(pk));
	const op = clamp(pk * 4, 0, 1);

	// placement: viewBox foot line → (x, y)
	const scale = height / VB_H;
	const w = VB_W * scale;
	const left = x - w / 2;
	const top = y - FOOT_Y * scale;
	const flip = facing === 'kiri' ? `translate(${VB_W} 0) scale(-1 1)` : '';
	const limb = {stroke: INK, strokeWidth: LIMB, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none'};

	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<svg
				viewBox={`0 0 ${VB_W} ${VB_H}`}
				width={w}
				height={height}
				style={{position: 'absolute', left, top, overflow: 'visible', opacity: op}}
			>
				<defs>
					<filter id={`sticker${uid}`} x="-15%" y="-15%" width="130%" height="130%">
						<feMorphology in="SourceAlpha" operator="dilate" radius={7} result="d" />
						<feFlood floodColor="#FFFFFF" />
						<feComposite in2="d" operator="in" result="o" />
						<feMerge>
							<feMergeNode in="o" />
							<feMergeNode in="SourceGraphic" />
						</feMerge>
					</filter>
					<clipPath id={`body${uid}`}>
						<rect x={BODY.x} y={BODY.y} width={BODY.w} height={BODY.h} rx={BODY.rx} />
					</clipPath>
				</defs>
				<g transform={`translate(240 ${FOOT_Y}) scale(${sc}) translate(-240 ${-FOOT_Y})`}>
					{shadow ? <ellipse cx={240} cy={FOOT_Y + 6} rx={86} ry={13} fill="#1E1E1E" opacity={0.16} /> : null}
					<g transform={flip}>
						<g filter={outline ? `url(#sticker${uid})` : undefined}>
							{/* legs + shoes */}
							<polyline points={pts(hipL, knL, ftL)} {...limb} />
							<polyline points={pts(hipR, knR, ftR)} {...limb} />
							<ellipse cx={ftL[0] - 9} cy={ftL[1]} rx={17} ry={8.5} fill={INK} />
							<ellipse cx={ftR[0] + 9} cy={ftR[1]} rx={17} ry={8.5} fill={INK} />

							{/* behind the body */}
							<g transform={headT}>
								{hijab ? <HijabBack color={hatColor} long={headwear === 'kerudung'} /> : <HairBack hair={hair} color={hairColor} />}
							</g>

							{/* sleeves */}
							{(sleeveless
								? []
								: [
										[shL, slL],
										[shR, slR],
									]
							).map(([a, b], i) => (
								<g key={i}>
									<line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={34} strokeLinecap="round" />
									<line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={sleeveColor} strokeWidth={24} strokeLinecap="round" />
								</g>
							))}

							{/* body */}
							<g transform={`translate(0 ${bob.toFixed(2)})`}>
								<g clipPath={`url(#body${uid})`}>
									<OutfitEl outfit={outfit} shirt={shirtColor} pants={pantsColor} skin={skin} uid={uid} />
								</g>
								<rect x={BODY.x} y={BODY.y} width={BODY.w} height={BODY.h} rx={BODY.rx} fill="none" stroke={INK} strokeWidth={SW} />
								{outfit !== 'daster' && outfit !== 'celemek' ? <path d={`M ${BODY.x} ${WAIST} L ${BODY.x + BODY.w} ${WAIST}`} stroke={INK} strokeWidth={4} /> : null}
							</g>

							{/* head */}
							<g transform={headT}>
								{!hijab ? (
									<>
										<ellipse cx={head.ear[0]} cy={head.ear[2]} rx={11} ry={15} fill={skin} stroke={INK} strokeWidth={SW} />
										<ellipse cx={head.ear[1]} cy={head.ear[2]} rx={11} ry={15} fill={skin} stroke={INK} strokeWidth={SW} />
									</>
								) : null}
								<path d={head.d} fill={skin} stroke={INK} strokeWidth={SW} />
								<Face expression={expression} blink={blink} lashes={lashes} talk={talk} />
								{!hijab ? <HairFront hair={hair} color={hairColor} /> : null}
								<MaskEl kind={mask} />
								{headwear === 'hijab' ? <HijabFront color={hatColor} /> : null}
								{headwear === 'kerudung' ? <KerudungFront color={hatColor} /> : null}
								<EyewearEl kind={eyewear} />
								<Headwear kind={headwear} color={hatColor} />
							</g>

							{/* arms (+ tool in the right hand) */}
							<polyline points={pts(slL, elL, hdL)} {...limb} />
							<Tool kind={holding} hand={hdR} elbow={elR} />
							<polyline points={pts(slR, elR, hdR)} {...limb} />
						</g>
					</g>
				</g>
			</svg>
		</AbsoluteFill>
	);
};
