/**
 * Procedural, seeded canvas textures — no image files, identical on every render.
 * Each texture tiles 1 m (with worldUV) so detail stays at a constant real-world scale.
 */
import * as THREE from 'three';

export const mulberry32 = (seed: number) => {
	let a = seed | 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

type Draw = (ctx: CanvasRenderingContext2D, rnd: () => number, size: number) => void;

const cache = new Map<string, THREE.CanvasTexture>();

const make = (key: string, seed: number, draw: Draw, size = 512): THREE.CanvasTexture => {
	const hit = cache.get(key);
	if (hit) return hit;
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = size;
	const ctx = canvas.getContext('2d')!;
	draw(ctx, mulberry32(seed), size);
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
	tex.anisotropy = 8;
	tex.needsUpdate = true;
	cache.set(key, tex);
	return tex;
};

/** Draw a shape at (x,y) plus its wrapped copies so the tile is seamless. */
const wrapped = (size: number, x: number, y: number, r: number, fn: (x: number, y: number) => void) => {
	for (const dx of [-size, 0, size])
		for (const dy of [-size, 0, size]) {
			const px = x + dx;
			const py = y + dy;
			if (px + r < 0 || py + r < 0 || px - r > size || py - r > size) continue;
			fn(px, py);
		}
};

const blotches = (ctx: CanvasRenderingContext2D, rnd: () => number, size: number, colors: string[], n: number, rMin: number, rMax: number, alpha: number) => {
	ctx.globalAlpha = alpha;
	for (let i = 0; i < n; i++) {
		const r = rMin + rnd() * (rMax - rMin);
		const x = rnd() * size;
		const y = rnd() * size;
		ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
		wrapped(size, x, y, r, (px, py) => {
			ctx.beginPath();
			ctx.ellipse(px, py, r, r * (0.6 + rnd() * 0.4), rnd() * Math.PI, 0, Math.PI * 2);
			ctx.fill();
		});
	}
	ctx.globalAlpha = 1;
};

const specks = (ctx: CanvasRenderingContext2D, rnd: () => number, size: number, colors: string[], n: number, rMin: number, rMax: number) => {
	for (let i = 0; i < n; i++) {
		const r = rMin + rnd() * (rMax - rMin);
		ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
		const x = rnd() * size;
		const y = rnd() * size;
		wrapped(size, x, y, r, (px, py) => {
			ctx.beginPath();
			ctx.arc(px, py, r, 0, Math.PI * 2);
			ctx.fill();
		});
	}
};

/** Inked pebbles: rounded polygons with a thin dark rim (illustration look). */
const pebbles = (ctx: CanvasRenderingContext2D, rnd: () => number, size: number, fills: string[], n: number, rMin: number, rMax: number) => {
	for (let i = 0; i < n; i++) {
		const r = rMin + rnd() * (rMax - rMin);
		const x = rnd() * size;
		const y = rnd() * size;
		const pts = 7;
		const radii = Array.from({length: pts}, () => r * (0.7 + rnd() * 0.4));
		const rot = rnd() * Math.PI;
		const squash = 0.55 + rnd() * 0.35;
		const fill = fills[Math.floor(rnd() * fills.length)];
		wrapped(size, x, y, r * 1.2, (px, py) => {
			ctx.beginPath();
			for (let k = 0; k <= pts; k++) {
				const a = rot + (k / pts) * Math.PI * 2;
				const rr = radii[k % pts];
				const vx = px + Math.cos(a) * rr;
				const vy = py + Math.sin(a) * rr * squash;
				if (k === 0) ctx.moveTo(vx, vy);
				else ctx.lineTo(vx, vy);
			}
			ctx.closePath();
			ctx.fillStyle = fill;
			ctx.fill();
			ctx.lineWidth = Math.max(1, r * 0.18);
			ctx.strokeStyle = 'rgba(40,30,22,0.55)';
			ctx.stroke();
			// tiny highlight
			ctx.fillStyle = 'rgba(255,255,255,0.25)';
			ctx.beginPath();
			ctx.ellipse(px - r * 0.25, py - r * 0.2 * squash, r * 0.3, r * 0.15, rot, 0, Math.PI * 2);
			ctx.fill();
		});
	}
};

export const TEX = {
	grass: () =>
		make('grass', 11, (ctx, rnd, S) => {
			ctx.fillStyle = '#A7AE7E';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#8E9A66', '#B7B98C', '#9C8F67'], 60, 20, 70, 0.35);
			specks(ctx, rnd, S, ['#6F7E4C', '#C2C49A', '#8A7A5A'], 2600, 0.8, 2.2);
		}),
	humus: () =>
		make('humus', 21, (ctx, rnd, S) => {
			ctx.fillStyle = '#7A5B45';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#66493A', '#8C6A50', '#5A4234'], 80, 15, 60, 0.35);
			specks(ctx, rnd, S, ['#4A372B', '#9B7A5E', '#3E2E25'], 3000, 0.8, 2.4);
			pebbles(ctx, rnd, S, ['#A89A86', '#8F8273'], 18, 4, 9);
			// roots
			ctx.strokeStyle = 'rgba(60,42,30,0.55)';
			ctx.lineWidth = 1.4;
			for (let i = 0; i < 14; i++) {
				let x = rnd() * S;
				let y = rnd() * S;
				ctx.beginPath();
				ctx.moveTo(x, y);
				for (let k = 0; k < 6; k++) {
					x += (rnd() - 0.5) * 30;
					y += rnd() * 22;
					ctx.lineTo(x, y);
				}
				ctx.stroke();
			}
		}),
	clay: () =>
		make('clay', 31, (ctx, rnd, S) => {
			ctx.fillStyle = '#B9774F';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#A9663F', '#C88A60', '#B06E48'], 90, 20, 80, 0.4);
			specks(ctx, rnd, S, ['#8E5233', '#D49A70', '#9C5C3A'], 2600, 0.8, 2.2);
			pebbles(ctx, rnd, S, ['#C9B8A0', '#A89580', '#D8C9B2'], 26, 4, 12);
		}),
	hard: () =>
		make('hard', 41, (ctx, rnd, S) => {
			ctx.fillStyle = '#9B8467';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#8A7358', '#AD9676', '#7E684F'], 90, 20, 70, 0.4);
			specks(ctx, rnd, S, ['#6E5A44', '#B9A385', '#5E4C3A'], 2600, 0.8, 2.4);
			pebbles(ctx, rnd, S, ['#C8C2B6', '#A9A296', '#8E877C', '#D6CFC2'], 70, 5, 16);
		}),
	sand: () =>
		make('sand', 51, (ctx, rnd, S) => {
			ctx.fillStyle = '#E2C98F';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#D6BA7C', '#EDD8A6'], 50, 15, 50, 0.35);
			specks(ctx, rnd, S, ['#B89A5E', '#F4E4BE', '#A8874E', '#8C7A5C'], 6000, 0.6, 1.6);
		}),
	concrete: () =>
		make('concrete', 61, (ctx, rnd, S) => {
			ctx.fillStyle = '#CFCCC4';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#C2BFB6', '#DAD7CF'], 60, 20, 70, 0.4);
			specks(ctx, rnd, S, ['#A8A59C', '#E4E2DC', '#96938B'], 3500, 0.6, 1.8);
			specks(ctx, rnd, S, ['rgba(70,68,64,0.55)'], 120, 1.2, 3.0); // air voids
		}),
	/** Concrete in section: speckle + classic dot/triangle hatch in ink. */
	concreteSection: () =>
		make('concreteSection', 71, (ctx, rnd, S) => {
			ctx.fillStyle = '#BCB6AA';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#B0AA9E', '#C8C3B8'], 50, 20, 60, 0.4);
			specks(ctx, rnd, S, ['#9F9B92', '#E0DED7'], 2500, 0.6, 1.6);
			ctx.strokeStyle = 'rgba(30,30,30,0.6)';
			ctx.fillStyle = 'rgba(30,30,30,0.55)';
			ctx.lineWidth = 2.2;
			for (let i = 0; i < 70; i++) {
				const x = rnd() * S;
				const y = rnd() * S;
				const r = 7 + rnd() * 8;
				const a = rnd() * Math.PI * 2;
				wrapped(S, x, y, r, (px, py) => {
					ctx.beginPath();
					for (let k = 0; k < 3; k++) {
						const ang = a + (k * Math.PI * 2) / 3;
						const vx = px + Math.cos(ang) * r;
						const vy = py + Math.sin(ang) * r;
						if (k === 0) ctx.moveTo(vx, vy);
						else ctx.lineTo(vx, vy);
					}
					ctx.closePath();
					ctx.stroke();
				});
			}
			specks(ctx, rnd, S, ['rgba(30,30,30,0.6)'], 220, 1.6, 3.0);
		}),
	timber: () =>
		make('timber', 81, (ctx, rnd, S) => {
			ctx.fillStyle = '#D2A06C';
			ctx.fillRect(0, 0, S, S);
			for (let i = 0; i < 70; i++) {
				const y0 = rnd() * S;
				const amp = 2 + rnd() * 6;
				const f = 1 + Math.floor(rnd() * 3);
				ctx.strokeStyle = rnd() > 0.5 ? 'rgba(140,92,52,0.45)' : 'rgba(232,190,140,0.5)';
				ctx.lineWidth = 0.8 + rnd() * 2;
				ctx.beginPath();
				for (let x = 0; x <= S; x += 8) {
					const y = y0 + Math.sin((x / S) * Math.PI * 2 * f + i) * amp;
					if (x === 0) ctx.moveTo(x, y);
					else ctx.lineTo(x, y);
				}
				ctx.stroke();
			}
			// knots
			for (let i = 0; i < 3; i++) {
				const x = rnd() * S;
				const y = rnd() * S;
				ctx.strokeStyle = 'rgba(120,76,40,0.6)';
				for (let k = 1; k < 4; k++) {
					ctx.lineWidth = 1.5;
					ctx.beginPath();
					ctx.ellipse(x, y, 4 * k, 2.2 * k, 0, 0, Math.PI * 2);
					ctx.stroke();
				}
			}
		}),
	/** Hebel (AAC) wall: 1.2 m tile = 6 courses of 20 cm, blocks 60 cm, half-bond. */
	hebel: () =>
		make('hebel', 101, (ctx, rnd, S) => {
			ctx.fillStyle = '#E4DFD5';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#DAD4C8', '#ECE8E0'], 40, 20, 60, 0.35);
			specks(ctx, rnd, S, ['#C9C2B5', '#D3CCC0', '#F4F1EA'], 3500, 0.5, 1.4);
			const row = S / 6;
			ctx.fillStyle = '#A9A093';
			for (let r = 0; r < 6; r++) {
				const y = r * row;
				ctx.fillRect(0, y - 1.2, S, 2.4);
				const off = r % 2 ? S / 4 : 0;
				for (let k = 0; k < 3; k++) {
					const x = (off + (k * S) / 2) % S;
					ctx.fillRect(x - 1.2, y, 2.4, row);
				}
			}
		}),
	/** Genteng (clay roof tiles): rows run along v, 25 cm apart (u), staggered tabs. */
	genteng: () =>
		make('genteng', 111, (ctx, rnd, S) => {
			ctx.fillStyle = '#B8563A';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#A84B31', '#C4644A', '#9E4530'], 50, 15, 50, 0.35);
			const col = S / 4; // 4 rows per metre
			for (let c = 0; c < 4; c++) {
				const x = c * col;
				ctx.fillStyle = 'rgba(70,25,15,0.55)';
				ctx.fillRect(x, 0, 5, S);
				ctx.fillStyle = 'rgba(255,210,180,0.25)';
				ctx.fillRect(x + 5, 0, 3, S);
				const off = c % 2 ? S / 6 : 0;
				for (let k = 0; k < 3; k++) {
					const y = (off + (k * S) / 3) % S;
					ctx.fillStyle = 'rgba(70,25,15,0.35)';
					ctx.fillRect(x, y, col, 2.5);
				}
			}
		}),
	/** Neutral painted plaster (multiplied by the material colour). */
	plaster: () =>
		make('plaster', 121, (ctx, rnd, S) => {
			ctx.fillStyle = '#F6F4EF';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#ECE8E0', '#FFFFFF', '#E6E1D7'], 70, 20, 80, 0.35);
			specks(ctx, rnd, S, ['#DDD8CE', '#FFFFFF'], 2500, 0.5, 1.2);
			// faint rain streaks
			ctx.strokeStyle = 'rgba(150,140,125,0.10)';
			for (let i = 0; i < 26; i++) {
				const x = rnd() * S;
				ctx.lineWidth = 1 + rnd() * 3;
				ctx.beginPath();
				ctx.moveTo(x, rnd() * S);
				ctx.lineTo(x + (rnd() - 0.5) * 6, rnd() * S);
				ctx.stroke();
			}
		}),
	asphalt: () =>
		make('asphalt', 131, (ctx, rnd, S) => {
			ctx.fillStyle = '#5E6064';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#56585C', '#686A6E', '#4F5154'], 90, 20, 70, 0.4);
			specks(ctx, rnd, S, ['#7C7E82', '#46484B', '#8E9094', '#3C3E41'], 9000, 0.5, 1.5);
			ctx.strokeStyle = 'rgba(35,36,38,0.6)';
			ctx.lineWidth = 1.5;
			for (let i = 0; i < 5; i++) {
				let x = rnd() * S;
				let y = rnd() * S;
				ctx.beginPath();
				ctx.moveTo(x, y);
				for (let k = 0; k < 7; k++) {
					x += (rnd() - 0.5) * 40;
					y += (rnd() - 0.5) * 40;
					ctx.lineTo(x, y);
				}
				ctx.stroke();
			}
		}),
	/** Keramik lantai 50×50 cm (texture = 1 m). */
	keramik: () =>
		make('keramik', 141, (ctx, rnd, S) => {
			const n = 2;
			const t = S / n;
			for (let i = 0; i < n; i++)
				for (let j = 0; j < n; j++) {
					const v = 232 + Math.floor(rnd() * 10);
					ctx.fillStyle = `rgb(${v},${v - 6},${v - 16})`;
					ctx.fillRect(i * t, j * t, t, t);
				}
			blotches(ctx, rnd, S, ['#E2D9C9', '#F5EFE4'], 30, 20, 60, 0.25);
			ctx.fillStyle = '#BDB3A3';
			for (let k = 0; k <= n; k++) {
				ctx.fillRect(k * t - 2, 0, 4, S);
				ctx.fillRect(0, k * t - 2, S, 4);
			}
		}),
	/** Paving block (conblock) — 20×10 cm herringbone-ish rows. */
	paving: () =>
		make('paving', 151, (ctx, rnd, S) => {
			ctx.fillStyle = '#9E9A92';
			ctx.fillRect(0, 0, S, S);
			const bw = S / 5;
			const bh = S / 10;
			for (let r = 0; r < 10; r++)
				for (let c = -1; c < 6; c++) {
					const x = c * bw + (r % 2 ? bw / 2 : 0);
					const v = 150 + Math.floor(rnd() * 30);
					ctx.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
					ctx.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
				}
			specks(ctx, rnd, S, ['rgba(60,55,50,0.35)', 'rgba(255,255,255,0.25)'], 2000, 0.5, 1.2);
		}),
	bark: () =>
		make('bark', 161, (ctx, rnd, S) => {
			ctx.fillStyle = '#7A5A43';
			ctx.fillRect(0, 0, S, S);
			for (let i = 0; i < 140; i++) {
				const x = rnd() * S;
				ctx.strokeStyle = rnd() > 0.5 ? 'rgba(60,40,28,0.55)' : 'rgba(160,125,95,0.35)';
				ctx.lineWidth = 1 + rnd() * 3;
				ctx.beginPath();
				let y = 0;
				let xx = x;
				ctx.moveTo(xx, y);
				while (y < S) {
					y += 20 + rnd() * 30;
					xx += (rnd() - 0.5) * 8;
					ctx.lineTo(xx, y);
				}
				ctx.stroke();
			}
		}),
	/** Coconut palm trunk: horizontal growth rings. */
	palmBark: () =>
		make('palmBark', 171, (ctx, rnd, S) => {
			ctx.fillStyle = '#9C8466';
			ctx.fillRect(0, 0, S, S);
			for (let y = 0; y < S; y += 22 + rnd() * 10) {
				ctx.fillStyle = 'rgba(70,55,40,0.45)';
				ctx.fillRect(0, y, S, 3 + rnd() * 3);
				ctx.fillStyle = 'rgba(200,180,150,0.25)';
				ctx.fillRect(0, y + 5, S, 3);
			}
			specks(ctx, rnd, S, ['rgba(60,45,30,0.3)'], 1500, 0.5, 1.5);
		}),
	/** Bata merah wall in section: terracotta + ink hatch. */
	brickSection: () =>
		make('brickSection', 181, (ctx, rnd, S) => {
			ctx.fillStyle = '#C46A4E';
			ctx.fillRect(0, 0, S, S);
			blotches(ctx, rnd, S, ['#B85E43', '#D07A5D'], 40, 15, 50, 0.35);
			ctx.strokeStyle = 'rgba(40,20,15,0.6)';
			ctx.lineWidth = 2.4;
			for (let i = -S; i < 2 * S; i += 26) {
				ctx.beginPath();
				ctx.moveTo(i, 0);
				ctx.lineTo(i + S, S);
				ctx.stroke();
			}
		}),
	/** Lapangan grass with mowing stripes (texture = 1 m, stripes 2 m via repeat). */
	fieldGrass: () =>
		make('fieldGrass', 191, (ctx, rnd, S) => {
			ctx.fillStyle = '#9FB46C';
			ctx.fillRect(0, 0, S / 2, S);
			ctx.fillStyle = '#93A962';
			ctx.fillRect(S / 2, 0, S / 2, S);
			blotches(ctx, rnd, S, ['#8EA25C', '#ABBE7A', '#A79A6A'], 50, 20, 60, 0.3);
			specks(ctx, rnd, S, ['#7D9150', '#B7C78A'], 3000, 0.7, 1.8);
		}),
	cementBag: () =>
		make('cementBag', 91, (ctx, rnd, S) => {
			ctx.fillStyle = '#E9E3D6';
			ctx.fillRect(0, 0, S, S);
			specks(ctx, rnd, S, ['#D6CFBF', '#F3EEE4'], 1500, 0.6, 1.6);
			ctx.fillStyle = '#7C8C99';
			ctx.fillRect(0, S * 0.42, S, S * 0.16);
			ctx.fillStyle = '#F3EEE4';
			ctx.font = `bold ${Math.round(S * 0.1)}px sans-serif`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText('SEMEN 40 kg', S / 2, S / 2);
		}),
};

/** Same image, own repeat/offset (textures are shared via .image). */
export const tiled = (tex: THREE.Texture, repeat = 1): THREE.Texture => {
	const t = tex.clone();
	t.repeat.set(repeat, repeat);
	t.needsUpdate = true;
	return t;
};
