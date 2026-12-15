/**
 * 2D overlays: dialog subtitles (speaker chip + line, for the story review until the VO lands), Pak Joko's
 * roof explanation drawn over the section (green ∧ = benar, red ∨ = salah), the "3 BULAN KEMUDIAN" and
 * "TAMAT" cards, Bu Rina's shy hearts, Pak Joko's "!?" and his thought bubble (istri + anak), and the
 * red/blue siren wash at the frame edges.
 */
import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useVideoConfig} from 'remotion';
import {type V3} from './kit/lib/geometry';
import {Tokoh} from './kit/bank/tokoh-stickman';
import {FONT, INK} from './kit/BrandKit';
import {type Chunk, QuickCaptions} from './kit/QuickCaptions';
import {camPose, projector} from './camera';
import {HEIGHT_M, ROOF, SPOT} from './spots';
import {B, EV, LINES, type Spk, clamp01, ramp} from './story';
import {carAt} from './carPath';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Key words get the standard coloured pill: red = masalah, yellow = istilah/brand, green = solusi. */
const KEY: Record<string, NonNullable<Chunk['key']>> = {
	kebalik: 'red', luber: 'red', kebanjiran: 'red', ngeyel: 'red', bocor: 'red', tumpah: 'red', merugikan: 'red',
	talang: 'yellow', 'caritukang.co': 'yellow', terpercaya: 'green', miring: 'green', dibuang: 'green', 'dua lantai': 'green',
};
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9.]/g, '').replace(/\.$/, '');
const clean = (s: string) => s.replace(/[.,:…]+$/, '').replace(/\.\.\./g, '').replace(/[.,:](?=\s)/g, '');

/**
 * Standard quick-cut captions (kit QuickCaptions), built from each take's Scribe word times: 1–3 words a card,
 * a new card after punctuation, the script's spelling when the word counts match ("Jefri", not "Jeffrey").
 */
export const CAPTIONS: Chunk[] = LINES.flatMap((l) => {
	const script = l.text.split(/\s+/).filter(Boolean);
	const shown = script.length === l.words.length ? script : l.words.map((w) => w.w);
	// phrases split at punctuation; a lone short word ("Bu", "Pak") joins its neighbour
	const ph: number[][] = [];
	let cur: number[] = [];
	shown.forEach((w, i) => {
		if (norm(w) === 'caritukang.co' && cur.length) (ph.push(cur), (cur = [])); // the domain gets its own card
		cur.push(i);
		if (/[.,!?…]$/.test(w) || i === shown.length - 1) (ph.push(cur), (cur = []));
	});
	for (let i = 0; i < ph.length; i++) {
		const lone = ph[i].length === 1 && shown[ph[i][0]].replace(/[^A-Za-z]/g, '').length <= 4;
		if (!lone || ph.length < 2) continue;
		const prevEnds = i > 0 && /[!?]$/.test(shown[ph[i - 1][ph[i - 1].length - 1]]);
		if (i > 0 && (!prevEnds || i === ph.length - 1)) ph[i - 1].push(...ph[i]);
		else ph[i + 1].unshift(...ph[i]);
		ph.splice(i--, 1);
	}
	const out: Chunk[] = [];
	for (const p of ph) {
		const n = Math.ceil(p.length / 3);
		const len = p.map((i) => shown[i]).join(' ').length;
		const k = p.length === 4 && len <= 18 ? 1 : n;
		for (let c = 0, at = 0; c < k; c++) {
			const take = Math.round((p.length - at) / (k - c));
			const ids = p.slice(at, at + take);
			at += take;
			const ws = ids.map((i) => shown[i]);
			let key: Chunk['key'];
			const text = ws
				.map((w) => {
					const kk = KEY[norm(w)];
					if (!kk) return w;
					key ??= kk;
					return kk === key ? `*${w.replace(/[.,!?]+$/, '')}*` : w;
				})
				.join(' ');
			out.push({t: Math.max(0, l.words[ids[0]].start - 0.05), text: clean(text.replace(/\*([^*]+)\* \*([^*]+)\*/g, '*$1 $2*')), ...(key ? {key} : {})});
		}
	}
	out[out.length - 1].end = l.s1 + 0.15;
	return out;
});

export const Subtitles: React.FC = () => <QuickCaptions chunks={CAPTIONS} />;

// ---------------------------------------------------------------------------
// Roof explanation (projected on the section plane z = 0)
// ---------------------------------------------------------------------------

const Arrow: React.FC<{a: {x: number; y: number}; b: {x: number; y: number}; color: string; k: number}> = ({a, b, color, k}) => {
	const x = a.x + (b.x - a.x) * k;
	const y = a.y + (b.y - a.y) * k;
	const ang = Math.atan2(y - a.y, x - a.x);
	const h = 26;
	return (
		<g>
			<line x1={a.x} y1={a.y} x2={x} y2={y} stroke={INK} strokeWidth={14} strokeLinecap="round" />
			<line x1={a.x} y1={a.y} x2={x} y2={y} stroke={color} strokeWidth={8} strokeLinecap="round" />
			<polygon
				points={`${x + Math.cos(ang) * h},${y + Math.sin(ang) * h} ${x + Math.cos(ang + 2.4) * h},${y + Math.sin(ang + 2.4) * h} ${x + Math.cos(ang - 2.4) * h},${y + Math.sin(ang - 2.4) * h}`}
				fill={color}
				stroke={INK}
				strokeWidth={4}
			/>
		</g>
	);
};

const Pill: React.FC<{x: number; y: number; k: number; bg: string; color?: string; text: string; size?: number}> = ({x, y, k, bg, color = '#fff', text, size = 40}) =>
	k <= 0.01 ? null : (
		<div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * k})`, opacity: Math.min(1, k * 1.5), fontFamily: FONT}}>
			<div style={{background: bg, color, border: `4px solid ${INK}`, borderRadius: 999, padding: '4px 22px 6px', boxShadow: `4px 4px 0 ${INK}`, fontWeight: 900, fontSize: size, letterSpacing: 1, whiteSpace: 'nowrap'}}>{text}</div>
		</div>
	);

export const RoofExplain: React.FC<{t: number}> = ({t}) => {
	const {width, height, fps} = useVideoConfig();
	const [b0, b1] = EV.benar;
	const [s0, s1] = EV.salah;
	const onB = t >= b0 && t < b1 + 0.2;
	const onS = t >= s0 && t < s1 + 0.2;
	if (!onB && !onS) return null;
	const sc = projector(camPose(t), width, height);
	const z = 0.05;
	const P = (x: number, y: number) => sc([x, y, z]);
	const eave = ROOF.eave + 0.15;
	const pop = (a: number) => spring({frame: Math.round((t - a) * fps), fps, config: {damping: 13, stiffness: 200}});
	if (onB) {
		const k = pop(b0);
		const fade = 1 - ramp(t, b1, b1 + 0.2);
		// the right roof: a pelana, ridge in the middle, water off to both sides
		const yr = ROOF.tileTop(eave) + 0.75;
		const ye = ROOF.tileTop(0) + 0.15;
		const L = P(-eave, ye);
		const T = P(0, yr);
		const R = P(eave, ye);
		const kk = clamp01((t - b0 - 0.5) / 0.9);
		return (
			<AbsoluteFill style={{opacity: fade}}>
				<svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
					<polyline points={`${L.x},${L.y} ${T.x},${T.y} ${R.x},${R.y}`} fill="none" stroke={INK} strokeWidth={16 * k} strokeLinejoin="round" strokeLinecap="round" />
					<polyline points={`${L.x},${L.y} ${T.x},${T.y} ${R.x},${R.y}`} fill="none" stroke="#3BE08A" strokeWidth={9 * k} strokeDasharray="26 14" strokeLinejoin="round" strokeLinecap="round" />
					{kk > 0 ? (
						<>
							<Arrow a={{x: T.x - (T.x - L.x) * 0.25, y: T.y - (T.y - L.y) * 0.25 - 26}} b={{x: L.x - 40, y: L.y + 10}} color="#5AB4E6" k={Easing.out(Easing.cubic)(kk)} />
							<Arrow a={{x: T.x + (R.x - T.x) * 0.25, y: T.y + (R.y - T.y) * 0.25 - 26}} b={{x: R.x + 40, y: R.y + 10}} color="#5AB4E6" k={Easing.out(Easing.cubic)(kk)} />
						</>
					) : null}
				</svg>
				<Pill x={T.x} y={T.y - 90} k={pop(b0 + 0.3)} bg="#3BE08A" color={INK} text="✓ BENAR" />
				<Pill x={Math.max(150, L.x + 60)} y={L.y + 90} k={pop(b0 + 1.4)} bg="#FFFDF7" color={INK} text="buang ke kiri" size={28} />
				<Pill x={Math.min(930, R.x - 60)} y={R.y + 90} k={pop(b0 + 1.6)} bg="#FFFDF7" color={INK} text="buang ke kanan" size={28} />
			</AbsoluteFill>
		);
	}
	// the wrong roof: the V the house has, water into the middle
	const k = pop(s0);
	const fade = 1 - ramp(t, s1, s1 + 0.2);
	const L = P(-eave, ROOF.tileTop(eave) + 0.12);
	const M = P(0, ROOF.talang.rim + 0.08);
	const R = P(eave, ROOF.tileTop(eave) + 0.12);
	const kk = clamp01((t - s0 - 0.3) / 0.8);
	return (
		<AbsoluteFill style={{opacity: fade}}>
			<svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
				<polyline points={`${L.x},${L.y} ${M.x},${M.y} ${R.x},${R.y}`} fill="none" stroke={INK} strokeWidth={16 * k} strokeLinejoin="round" strokeLinecap="round" />
				<polyline points={`${L.x},${L.y} ${M.x},${M.y} ${R.x},${R.y}`} fill="none" stroke="#FF3B30" strokeWidth={9 * k} strokeDasharray="26 14" strokeLinejoin="round" strokeLinecap="round" />
				{kk > 0 ? (
					<>
						<Arrow a={{x: L.x + 30, y: L.y - 34}} b={{x: M.x - 40, y: M.y - 50}} color="#5AB4E6" k={kk} />
						<Arrow a={{x: R.x - 30, y: R.y - 34}} b={{x: M.x + 40, y: M.y - 50}} color="#5AB4E6" k={kk} />
						<Arrow a={{x: M.x, y: M.y + 30}} b={{x: M.x, y: M.y + 260}} color="#5AB4E6" k={clamp01(kk * 1.4 - 0.4)} />
					</>
				) : null}
			</svg>
			<Pill x={M.x} y={L.y - 110} k={pop(s0 + 0.2)} bg="#FF3B30" text="✗ KEBALIK" />
			<Pill x={M.x + 170} y={M.y + 170} k={pop(s0 + 1.3)} bg="#FFD23F" color={INK} text="TALANG LUBER" size={30} />
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

export const Card: React.FC<{t: number; win: readonly [number, number]; big: string; small?: string; color?: string; solid?: boolean}> = ({t, win, big, small, color = '#FFD23F', solid = false}) => {
	const {fps} = useVideoConfig();
	const [a, b] = win;
	if (t < a || t > b) return null;
	const k = spring({frame: Math.round((t - a) * fps), fps, config: {damping: 12, stiffness: 180}});
	const out = interpolate(t, [b - 0.3, b], [1, 0], clamp);
	return (
		<AbsoluteFill style={{background: solid ? `rgba(18,20,24,${0.86 * out})` : `rgba(18,20,24,${0.5 * out})`, alignItems: 'center', justifyContent: 'center', fontFamily: '"Anton", "Ubuntu Sans", "DejaVu Sans", sans-serif'}}>
			<div style={{transform: `scale(${0.7 + 0.3 * k}) rotate(${(1 - k) * -4}deg)`, opacity: Math.min(1, k * 1.4) * out, textAlign: 'center'}}>
				{small ? <div style={{color: '#fff', fontSize: 54, fontWeight: 800, letterSpacing: 4, marginBottom: 6, fontFamily: FONT}}>{small}</div> : null}
				<div style={{color, fontSize: 150, fontWeight: 900, letterSpacing: 6, WebkitTextStroke: `6px ${INK}`, paintOrder: 'stroke', textShadow: `8px 8px 0 ${INK}`, lineHeight: 1}}>{big}</div>
			</div>
		</AbsoluteFill>
	);
};

// ---------------------------------------------------------------------------
// Feelings: hearts, "!?", thought bubble
// ---------------------------------------------------------------------------

const headAt = (t: number, s: V3, h: number) => {
	const {width, height} = {width: 1080, height: 1920};
	const sc = projector(camPose(t), width, height);
	const a = sc([s[0], s[1] + h, s[2]]);
	const b = sc(s);
	return {x: a.x, y: a.y, px: b.y - a.y};
};

const Heart: React.FC<{x: number; y: number; s: number; o: number}> = ({x, y, s, o}) => (
	<svg width={60 * s} height={56 * s} viewBox="0 0 60 56" style={{position: 'absolute', left: x - 30 * s, top: y - 28 * s, opacity: o}}>
		<path d="M30 52 C 6 36, 0 22, 8 12 C 16 2, 27 6, 30 14 C 33 6, 44 2, 52 12 C 60 22, 54 36, 30 52 Z" fill="#FF5C8A" stroke={INK} strokeWidth={4} />
	</svg>
);

export const Hearts: React.FC<{t: number}> = ({t}) => {
	const a = B('rinaP').t0 + 1.2;
	const b = B('kaget').t1;
	const n = t < B('rina8').t0 ? 2 : 4;
	if (t < a || t > b) return null;
	const h = headAt(t, SPOT.rinaR2, HEIGHT_M.rina);
	return (
		<AbsoluteFill>
			{[0, 1, 2, 3].slice(0, n).map((i) => {
				const ph = ((t - a) * 0.55 + i * 0.25) % 1;
				return <Heart key={i} x={h.x + (i % 2 ? 1 : -1) * (40 + i * 22) + Math.sin(ph * 6 + i) * 12} y={h.y - ph * 220} s={(0.7 + (i % 3) * 0.25) * (h.px / 900)} o={Math.sin(ph * Math.PI) * (1 - ramp(t, b - 0.3, b))} />;
			})}
		</AbsoluteFill>
	);
};

export const Exclaim: React.FC<{t: number}> = ({t}) => {
	const {fps} = useVideoConfig();
	const a = B('kaget').t0 + 0.15;
	const b = B('bayang').t0 + 0.2;
	if (t < a || t > b) return null;
	const h = headAt(t, SPOT.jokoR2, HEIGHT_M.joko);
	const k = spring({frame: Math.round((t - a) * fps), fps, config: {damping: 8, stiffness: 300}});
	return (
		<div style={{position: 'absolute', left: h.x + h.px * 0.16, top: h.y - h.px * 0.12, transform: `translate(-50%, -50%) scale(${k}) rotate(12deg)`, fontFamily: FONT, fontWeight: 900, fontSize: h.px * 0.22, color: '#FF3B30', WebkitTextStroke: `6px ${INK}`, paintOrder: 'stroke', opacity: 1 - ramp(t, b - 0.2, b)}}>
			!?
		</div>
	);
};

/** Pak Joko remembers his wife and child: a cloud rises out of his head with the two of them in it. */
export const ThoughtBubble: React.FC<{t: number}> = ({t}) => {
	const {fps} = useVideoConfig();
	const [a, b] = EV.bubble;
	if (t < a || t > b + 0.3) return null;
	const h = headAt(t, SPOT.jokoR2, HEIGHT_M.joko);
	const k = spring({frame: Math.round((t - a - 0.45) * fps), fps, config: {damping: 13, stiffness: 160}});
	const out = 1 - ramp(t, b, b + 0.3);
	const cx = 540;
	const cy = Math.max(380, h.y - 430);
	const W = 760;
	const H = 520;
	const dots = [0, 1, 2].map((i) => ({x: h.x + (cx - h.x) * (0.18 + i * 0.22), y: h.y - 40 + (cy + H / 2 - 20 - (h.y - 40)) * (0.18 + i * 0.22), r: 16 + i * 10, at: a + i * 0.15}));
	const bob = Math.sin(t * 2.2) * 6;
	return (
		<AbsoluteFill style={{opacity: out}}>
			<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				{dots.map((d, i) => {
					const kk = spring({frame: Math.round((t - d.at) * fps), fps, config: {damping: 10, stiffness: 260}});
					return <circle key={i} cx={d.x} cy={d.y} r={d.r * kk} fill="#FFFDF7" stroke={INK} strokeWidth={5} />;
				})}
				<g transform={`translate(${cx} ${cy + bob}) scale(${k})`}>
					{[
						[-250, -60, 150],
						[-90, -150, 170],
						[110, -150, 165],
						[260, -50, 150],
						[220, 120, 150],
						[0, 150, 170],
						[-220, 120, 150],
					].map(([x, y, r], i) => (
						<circle key={i} cx={x} cy={y} r={r} fill="#FFFDF7" stroke={INK} strokeWidth={8} />
					))}
					{[
						[-250, -60, 150],
						[-90, -150, 170],
						[110, -150, 165],
						[260, -50, 150],
						[220, 120, 150],
						[0, 150, 170],
						[-220, 120, 150],
					].map(([x, y, r], i) => (
						<circle key={`f${i}`} cx={x} cy={y} r={r - 4} fill="#FFFDF7" />
					))}
					<ellipse cx={0} cy={0} rx={300} ry={190} fill="#FFFDF7" />
					<ellipse cx={0} cy={10} rx={290} ry={175} fill="#FFF1D6" />
				</g>
			</svg>
			{k > 0.4 ? (
				<AbsoluteFill style={{opacity: clamp01((k - 0.4) / 0.4), transform: `translateY(${bob}px)`}}>
					{/* istri (left), anak (middle), a heart over them */}
					<Tokoh x={cx - 120} y={cy + 150} height={360} facing="kanan" time={t} pop={1} pose="melambai" expression="senang" faceShape="oval" skin="#D9A47A" hair="panjang" headwear="hijab" hatColor="#3D7A6A" lashes outfit="daster" shirtColor="#E59866" pantsColor="#B9623E" outline={false} />
					<Tokoh x={cx + 70} y={cy + 150} height={250} facing="kiri" time={t + 0.4} pop={1} pose="semangat" expression="senang" faceShape="bulat" skin="#C68E62" hair="pendek" outfit="kaos" shirtColor="#2E86C1" pantsColor="#2C3E50" outline={false} />
					<Tokoh x={cx + 190} y={cy + 150} height={190} facing="kiri" time={t + 0.9} pop={1} pose="melambai" expression="senang" faceShape="bulat" skin="#C68E62" hair="kuncir" lashes outfit="daster" shirtColor="#F4D03F" pantsColor="#E74C3C" outline={false} />
					<Heart x={cx - 20} y={cy - 170 + Math.sin(t * 3) * 8} s={1.4} o={1} />
				</AbsoluteFill>
			) : null}
		</AbsoluteFill>
	);
};

/** Red/blue light washing the frame edges while the siren is on screen. */
export const SirenWash: React.FC<{t: number}> = ({t}) => {
	const c = carAt(t);
	const on = c.visible && t >= B('sirene').t0 + 0.3 && t < B('pergi').t1 - 1.0;
	if (!on) return null;
	const ph = (t * 2.2) % 1;
	const red = (ph > 0 && ph < 0.09) || (ph > 0.14 && ph < 0.23);
	const blue = (ph > 0.5 && ph < 0.59) || (ph > 0.64 && ph < 0.73);
	if (!red && !blue) return null;
	return <AbsoluteFill style={{boxShadow: `inset 0 0 220px 40px ${red ? 'rgba(255,40,40,0.22)' : 'rgba(50,100,255,0.22)'}`}} />;
};
