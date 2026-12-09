/**
 * Locked Reels / IG cover ("Poster" style, approved 2026-12-09). 1080×1920 still.
 *
 * The video's own 3D world sits behind (pass it as `scene`, a frozen frame with a camera pose that puts
 * the house in the upper ~55%). The hook is the title, bottom-left in Anton on a dark gradient:
 *   top     small white line        "RUMAH BISA"
 *   big     huge yellow key word    "MIRING"
 *   bottom  white line + red label  "KALAU PONDASINYA" [ASAL]
 * Each line is measured once Anton has loaded and shrinks to fit the 940 px column (never wraps).
 * The title stays inside the 3:4 grid crop (y 240–1680); the caritukang.co tag sits under it.
 */
import React, {useEffect, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, cancelRender, useDelayRender, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Anton';
import {measureText} from '@remotion/layout-utils';
import {BrandTag} from './QuickCaptions';

const ANTON = loadFont('normal', {weights: ['400'], subsets: ['latin']});
const RED = '#FF3B30';
const YELLOW = '#FFD23F';
const COL = 940; // text column width (px)
const MAX = {top: 120, big: 300, sub: 92};
const LS = {top: 2, big: 4, bottom: 1, pill: 2}; // letter spacing (px)
const PILL_PAD = 22; // label padding left/right (px)
const GAP = 22; // between the bottom line and the label (px)

/** Width of `text` in Anton (uppercase) at 100 px. */
const w100 = (text: string, ls: number) => measureText({text, fontFamily: ANTON.fontFamily, fontSize: 100, letterSpacing: `${ls}px`, textTransform: 'uppercase', validateFontIsLoaded: true}).width;
const fitLine = (text: string, ls: number, max: number) => Math.min(max, Math.floor((100 * COL) / w100(text, ls)));

export type ThumbnailPosterProps = {
	/** The video's 3D scene, frozen at the hook's worst moment, e.g. <Scene t={9.6} pose={…} /> */
	scene: React.ReactNode;
	top: string;
	big: string;
	bottom: string;
	pill: string;
};

type Sizes = {top: number; big: number; sub: number};

export const ThumbnailPoster: React.FC<ThumbnailPosterProps> = ({scene, top, big, bottom, pill}) => {
	const {width, height} = useVideoConfig();
	const {delayRender, continueRender} = useDelayRender();
	const [handle] = useState(() => delayRender('Measuring the thumbnail title'));
	const [size, setSize] = useState<Sizes | null>(null);
	useEffect(() => {
		ANTON.waitUntilDone()
			.then(() => {
				const subW = w100(bottom, LS.bottom) + w100(pill, LS.pill);
				setSize({
					top: fitLine(top, LS.top, MAX.top),
					big: fitLine(big, LS.big, MAX.big),
					sub: Math.min(MAX.sub, Math.floor((100 * (COL - GAP - 2 * PILL_PAD)) / subW)),
				});
				continueRender(handle);
			})
			.catch((err) => cancelRender(err));
	}, [top, big, bottom, pill, handle, continueRender]);

	const line: React.CSSProperties = {lineHeight: 1, whiteSpace: 'nowrap'};
	return (
		<AbsoluteFill style={{background: 'linear-gradient(180deg, #8FBFD9 0%, #BCD8E2 30%, #E2E5DA 55%, #E6E4D6 100%)'}}>
			<ThreeCanvas
				width={width}
				height={height}
				flat
				shadows="percentage"
				gl={{antialias: true, alpha: true}}
				onCreated={({gl}) => {
					gl.localClippingEnabled = true;
				}}
			>
				{scene}
			</ThreeCanvas>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(20,16,10,0.32) 100%)'}} />
			<AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(12,10,8,0) 48%, rgba(12,10,8,0.82) 66%, rgba(12,10,8,0.94) 100%)'}} />
			{size ? (
				<div style={{position: 'absolute', left: 70, width: COL, top: 1130, fontFamily: ANTON.fontFamily, color: '#FFFFFF', textTransform: 'uppercase'}}>
					<div style={{...line, fontSize: size.top, letterSpacing: LS.top}}>{top}</div>
					<div style={{...line, fontSize: size.big, lineHeight: 0.92, color: YELLOW, letterSpacing: LS.big}}>{big}</div>
					<div style={{display: 'flex', alignItems: 'center', gap: GAP, marginTop: 14}}>
						<div style={{...line, fontSize: size.sub, letterSpacing: LS.bottom}}>{bottom}</div>
						<div style={{...line, fontSize: size.sub, background: RED, padding: `6px ${PILL_PAD}px 4px`, transform: 'rotate(-3deg)', letterSpacing: LS.pill}}>{pill}</div>
					</div>
				</div>
			) : null}
			<BrandTag y={1700} />
		</AbsoluteFill>
	);
};
