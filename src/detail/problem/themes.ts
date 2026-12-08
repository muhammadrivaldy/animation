/**
 * Design styles ("recall names") for the explainer videos. Each theme decides
 * materials, ink, lighting and the 2D overlay look; geometry stays the same.
 * See docs/design-styles.md for the human-readable guide.
 */
import * as THREE from 'three';
import {getToonGradient} from '../../components/materials/ToonMaterial';
import {TEX, mulberry32, tiled} from '../textures';

export type StyleId = 'site-cutaway' | 'blueprint' | 'clay-diorama' | 'bold-poster';

export type SceneMats = {
	grass: THREE.Material;
	topsoil: THREE.Material;
	clay: THREE.Material;
	hard: THREE.Material;
	wall: THREE.Material;
	wallSection: THREE.Material;
	slab: THREE.Material;
	roof: THREE.Material;
	roofSection: THREE.Material;
	glass: THREE.Material;
	frame: THREE.Material;
	danger: THREE.Material;
	bush: THREE.Material;
};

export type UiTheme = {
	font: string;
	headFont: string;
	text: string;
	muted: string;
	card: string;
	border: string;
	borderW: number;
	radius: number;
	shadow: string;
	danger: string;
	ok: string;
	accent: string;
	leader: string;
	leaderHalo: string | null;
	dot: string;
	upper: boolean;
	headSize: number;
	headWeight: number;
	tracking: number;
};

export type Theme = {
	id: StyleId;
	name: string;
	bg: string;
	bg2?: string; // optional CSS gradient end
	fog: [number, number] | null;
	ink: {color: string; width: number} | null;
	shadows: false | 'percentage' | 'soft';
	lights: {ambient: number; hemi: number; key: number; keyPos: [number, number, number]};
	danger: string;
	pressure: string;
	grassTufts: boolean;
	bushes: boolean;
	mats: () => SceneMats;
	ui: UiTheme;
};

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

const toon = (color: string, map?: THREE.Texture, steps = 3) =>
	new THREE.MeshToonMaterial({color: map ? '#FFFFFF' : color, map: map ?? null, gradientMap: getToonGradient(steps), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1});
const basic = (color: string, map?: THREE.Texture) =>
	new THREE.MeshBasicMaterial({color, map: map ?? null, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1});
const lambert = (color: string) => new THREE.MeshLambertMaterial({color, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1});

const canvasTex = (draw: (ctx: CanvasRenderingContext2D, S: number) => void, size = 256) => {
	const c = document.createElement('canvas');
	c.width = c.height = size;
	draw(c.getContext('2d')!, size);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.anisotropy = 8;
	return t;
};

/** Technical-drawing hatch: diagonal lines, cross-hatch, dots or blank, on a flat fill. */
const hatch = (bg: string, fg: string, kind: 'diag' | 'cross' | 'dots' | 'none', density = 8) =>
	canvasTex((ctx, S) => {
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, S, S);
		ctx.strokeStyle = fg;
		ctx.fillStyle = fg;
		ctx.lineWidth = 2;
		const step = S / density;
		if (kind === 'diag' || kind === 'cross') {
			for (let i = -S; i <= S * 2; i += step) {
				ctx.beginPath();
				ctx.moveTo(i, 0);
				ctx.lineTo(i - S, S);
				ctx.stroke();
				if (kind === 'cross') {
					ctx.beginPath();
					ctx.moveTo(i - S, 0);
					ctx.lineTo(i, S);
					ctx.stroke();
				}
			}
		}
		if (kind === 'dots') {
			const rnd = mulberry32(9);
			for (let i = 0; i < density * density * 2; i++) {
				ctx.beginPath();
				ctx.arc(rnd() * S, rnd() * S, 1.6 + rnd() * 1.6, 0, Math.PI * 2);
				ctx.fill();
			}
		}
	});

/** Halftone dots for the poster style. */
const halftone = (bg: string, fg: string, step = 16, r = 3) =>
	canvasTex((ctx, S) => {
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, S, S);
		ctx.fillStyle = fg;
		for (let y = 0; y < S; y += step)
			for (let x = (y / step) % 2 ? step / 2 : 0; x < S; x += step) {
				ctx.beginPath();
				ctx.arc(x, y, r, 0, Math.PI * 2);
				ctx.fill();
			}
	});

/** Radial "pressure bulb" sprite (transparent edges). */
export const pressureTexture = (color: string) =>
	canvasTex((ctx, S) => {
		const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
		g.addColorStop(0, color + 'CC');
		g.addColorStop(0.55, color + '55');
		g.addColorStop(1, color + '00');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, S, S);
	}, 256);

// ---------------------------------------------------------------------------
// themes
// ---------------------------------------------------------------------------

const SANS = '"Noto Sans", "DejaVu Sans", sans-serif';

export const THEMES: Record<StyleId, Theme> = {
	/** A · the approved look: textured soil section, cel shading, ink edges, warm paper. */
	'site-cutaway': {
		id: 'site-cutaway',
		name: 'Site Cutaway',
		bg: '#E9E2D3',
		fog: [20, 46],
		ink: {color: '#1E1E1E', width: 2},
		shadows: 'percentage',
		lights: {ambient: 1.25, hemi: 0.35, key: 1.7, keyPos: [-6, 13, 10]},
		danger: '#E5383B',
		pressure: '#E5383B',
		grassTufts: true,
		bushes: false,
		mats: () => ({
			grass: toon('', tiled(TEX.grass(), 1)),
			topsoil: toon('', tiled(TEX.humus(), 1)),
			clay: toon('', tiled(TEX.clay(), 1)),
			hard: toon('', tiled(TEX.hard(), 1)),
			wall: toon('#F1ECE2'),
			wallSection: toon('', tiled(TEX.concreteSection(), 1.4)),
			slab: toon('', tiled(TEX.concrete(), 2)),
			roof: toon('', tiled(TEX.genteng(), 1)),
			roofSection: toon('#7A3B27'),
			glass: toon('#BFDDE6'),
			frame: toon('', tiled(TEX.timber(), 2)),
			danger: toon('#E5383B'),
			bush: toon('#8C9A62'),
		}),
		ui: {
			font: SANS,
			headFont: SANS,
			text: '#1E1E1E',
			muted: 'rgba(30,30,30,0.72)',
			card: '#FFFFFF',
			border: '#1E1E1E',
			borderW: 2.4,
			radius: 14,
			shadow: '0 5px 0 rgba(30,30,30,0.18)',
			danger: '#E5383B',
			ok: '#2BA84A',
			accent: '#FFD166',
			leader: '#1E1E1E',
			leaderHalo: '#FFFFFF',
			dot: '#FFD166',
			upper: false,
			headSize: 56,
			headWeight: 800,
			tracking: -1,
		},
	},

	/** B · technical blueprint: navy paper, white linework, hatch sections, neon danger. */
	blueprint: {
		id: 'blueprint',
		name: 'Blueprint X-Ray',
		bg: '#0D2742',
		bg2: '#123457',
		fog: null,
		ink: {color: '#D6E8FF', width: 1.7},
		shadows: false,
		lights: {ambient: 1, hemi: 0, key: 0, keyPos: [0, 10, 0]},
		danger: '#FF4D5E',
		pressure: '#FF4D5E',
		grassTufts: false,
		bushes: false,
		mats: () => ({
			grass: basic('#1A4670'),
			topsoil: basic('#FFFFFF', hatch('#163E66', 'rgba(214,232,255,0.55)', 'dots', 7)),
			clay: basic('#FFFFFF', hatch('#133A60', 'rgba(214,232,255,0.40)', 'diag', 7)),
			hard: basic('#FFFFFF', hatch('#10334F', 'rgba(214,232,255,0.30)', 'cross', 6)),
			wall: basic('#1C4B78'),
			wallSection: basic('#FFFFFF', hatch('#2A5E90', 'rgba(214,232,255,0.7)', 'diag', 10)),
			slab: basic('#215585'),
			roof: basic('#1A4670'),
			roofSection: basic('#2A5E90'),
			glass: basic('#2F78B5'),
			frame: basic('#2A5E90'),
			danger: basic('#FF4D5E'),
			bush: basic('#1A4670'),
		}),
		ui: {
			font: '"DejaVu Sans Mono", "Nimbus Mono PS", monospace',
			headFont: '"DejaVu Sans Mono", monospace',
			text: '#E6F0FF',
			muted: 'rgba(214,232,255,0.7)',
			card: 'rgba(13,39,66,0.88)',
			border: '#8FC1FF',
			borderW: 1.6,
			radius: 4,
			shadow: 'none',
			danger: '#FF4D5E',
			ok: '#3DDC97',
			accent: '#8FC1FF',
			leader: '#D6E8FF',
			leaderHalo: null,
			dot: '#FF4D5E',
			upper: true,
			headSize: 46,
			headWeight: 700,
			tracking: 1,
		},
	},

	/** C · soft clay diorama: pastel matte toy world, soft shadows, no outlines. */
	'clay-diorama': {
		id: 'clay-diorama',
		name: 'Clay Diorama',
		bg: '#F4E2D1',
		bg2: '#EBCDB8',
		fog: [24, 52],
		ink: null,
		shadows: 'soft',
		lights: {ambient: 0.55, hemi: 0.75, key: 1.55, keyPos: [-7, 12, 9]},
		danger: '#F2545B',
		pressure: '#F2545B',
		grassTufts: false,
		bushes: true,
		mats: () => ({
			grass: lambert('#A9D18E'),
			topsoil: lambert('#B98B6E'),
			clay: lambert('#E2A47F'),
			hard: lambert('#C9B3A0'),
			wall: lambert('#FFFDF8'),
			wallSection: lambert('#F3D9C2'),
			slab: lambert('#E9E1D6'),
			roof: lambert('#EE7656'),
			roofSection: lambert('#D9705A'),
			glass: lambert('#BFE3EE'),
			frame: lambert('#E8B98A'),
			danger: lambert('#F2545B'),
			bush: lambert('#7FBF7A'),
		}),
		ui: {
			font: SANS,
			headFont: SANS,
			text: '#4A3B33',
			muted: 'rgba(74,59,51,0.7)',
			card: '#FFFFFF',
			border: 'transparent',
			borderW: 0,
			radius: 26,
			shadow: '0 10px 28px rgba(120,80,50,0.18)',
			danger: '#F2545B',
			ok: '#5DBB7A',
			accent: '#FFC56E',
			leader: '#4A3B33',
			leaderHalo: '#FFFFFF',
			dot: '#FFFFFF',
			upper: false,
			headSize: 54,
			headWeight: 800,
			tracking: -0.5,
		},
	},

	/** D · bold poster: flat saturated blocks, heavy black ink, halftone, shouting type. */
	'bold-poster': {
		id: 'bold-poster',
		name: 'Bold Poster',
		bg: '#FFD23F',
		fog: null,
		ink: {color: '#111111', width: 4.2},
		shadows: false,
		lights: {ambient: 1.35, hemi: 0, key: 1.2, keyPos: [-6, 12, 8]},
		danger: '#E63946',
		pressure: '#E63946',
		grassTufts: false,
		bushes: false,
		mats: () => ({
			grass: toon('#4CB963', undefined, 2),
			topsoil: toon('#FFFFFF', halftone('#8A5A3B', '#6E452C', 14, 3), 2),
			clay: toon('#FFFFFF', halftone('#D9733F', '#BE5C2C', 14, 3), 2),
			hard: toon('#FFFFFF', halftone('#5A4636', '#47372A', 14, 3), 2),
			wall: toon('#FFFFFF', undefined, 2),
			wallSection: toon('#FFFFFF', halftone('#DADADA', '#111111', 10, 1.6), 2),
			slab: toon('#E8E8E8', undefined, 2),
			roof: toon('#E63946', undefined, 2),
			roofSection: toon('#9E1F2A', undefined, 2),
			glass: toon('#7FD1F2', undefined, 2),
			frame: toon('#111111', undefined, 2),
			danger: toon('#E63946', undefined, 2),
			bush: toon('#4CB963', undefined, 2),
		}),
		ui: {
			font: '"Nimbus Sans", "Liberation Sans", sans-serif',
			headFont: '"Nimbus Sans Narrow", "Liberation Sans Narrow", sans-serif',
			text: '#111111',
			muted: 'rgba(17,17,17,0.78)',
			card: '#FFFFFF',
			border: '#111111',
			borderW: 4,
			radius: 0,
			shadow: '8px 8px 0 #111111',
			danger: '#E63946',
			ok: '#2BA84A',
			accent: '#FFD23F',
			leader: '#111111',
			leaderHalo: null,
			dot: '#E63946',
			upper: true,
			headSize: 74,
			headWeight: 900,
			tracking: -0.5,
		},
	},
};
