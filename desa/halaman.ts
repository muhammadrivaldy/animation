/** Hard yards of the public places: their paved patches, and a driveway from each to its gate. */
import {type Rect, toWorld} from './geometry';
import {PLACES} from './layout';

export type Slab = Rect & {kind: 'paving' | 'beton' | 'lapangan'; y: number; along: boolean; seed: number};
const BETON = ['kopdes', 'penggilingan-padi'];
export const HALAMAN: Slab[] = PLACES.filter((p) => p.kind !== 'rumah').flatMap((p, n) => {
	const out: Slab[] = [];
	const slab = (at: [number, number], w: number, d: number, kind: Slab['kind'], y: number) => {
		const [x, z] = toWorld(p, at);
		out.push({x, z, w, d, rot: p.rot, kind, y, along: d > w, seed: (n * 0.137) % 1});
	};
	for (const q of p.patches ?? []) {
		if (q.kind === 'paving') {
			slab(q.at, ...q.size, BETON.includes(p.id) ? 'beton' : 'paving', 0.035);
			const front = q.at[1] + q.size[1] / 2;
			if (p.gate && p.d / 2 - front > 0.3) slab([0, (front + p.d / 2) / 2 + 0.05], p.gate - 0.5, p.d / 2 - front + 0.1, BETON.includes(p.id) ? 'beton' : 'paving', 0.034);
		}
		if (q.kind === 'lapangan' && p.id === 'smp') slab(q.at, ...q.size, 'lapangan', 0.055);
	}
	if (p.id === 'posyandu') slab([0, p.d / 2 - 3.2], 3, 6.4, 'paving', 0.035);
	return out;
});
