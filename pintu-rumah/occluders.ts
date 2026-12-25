/**
 * Opaque surfaces that hide the pemeran (kit/Occlusion.ts), per story time: the walls of Mas Bima's house and of
 * the aula (mid-plane of each wall, window glass and open doorways as holes), their ceilings, and each doorway while
 * its door is shut. Dimensions mirror main-house v4 and gedung-aula v1.
 */
import {type Occluder, moved, slab, wallX, wallZ} from './kit/Occlusion';
import {HOUSE} from './kit/layout';
import {DOOR, WIN_B, WIN_R} from './kit/bank/main-house';
import {EXIT, FL as AFL, PLAFON_Y} from './kit/bank/gedung-aula';
import {doorAt} from './Rumah';
import {aulaAt} from './Aula';
import {AULA} from './spots';

const {x0, x1, z0, wallT: T, wallTop: WT} = HOUSE;
const BOV = 0.24; // main-house louvred vent above each window (see-through enough)

/** Mas Bima's house: left, right (door + window), back (window) walls and the ceiling line. */
const house = (doorOpen: boolean): Occluder[] => [
	wallX(x0 + T / 2, z0, 0, 0, WT),
	wallX(x1 - T / 2, z0, 0, 0, WT, [{a0: WIN_R.z0, a1: WIN_R.z1, y0: WIN_R.y0, y1: WIN_R.y1 + BOV}, ...(doorOpen ? [{a0: DOOR.z0, a1: DOOR.z1, y0: 0, y1: DOOR.y1}] : [])]),
	wallZ(z0 + T / 2, x0, x1, 0, WT, [{a0: WIN_B.x0, a1: WIN_B.x1, y0: WIN_B.y0, y1: WIN_B.y1 + BOV}]),
	slab(WT, x0, x1, z0, 0),
];

// gedung-aula v1 (local): outer wall faces x = ±6, back z = −14, walls 0.2 thick, 5 m to the wall top
const HW = 6;
const LEN = 14;
const AWT = 0.2;
const TOP = AFL + 5.0;
const WIN = {w: 1.2, y0: AFL + 0.95, y1: AFL + 3.45};
const win = (z: number) => ({a0: z - WIN.w / 2, a1: z + WIN.w / 2, y0: WIN.y0, y1: WIN.y1});

const aula = (exitOpen: boolean): Occluder[] =>
	[
		wallX(HW - AWT / 2, -LEN, 0, 0, TOP, [...[-6.6, -9.4, -12.0].map(win), ...(exitOpen ? [{a0: EXIT.z0, a1: EXIT.z1, y0: 0, y1: AFL + EXIT.h}] : [])]),
		wallX(-HW + AWT / 2, -LEN, 0, 0, TOP, [-2.6, -5.4, -8.2, -11.0].map(win)),
		wallZ(-LEN + AWT / 2, -HW, HW, 0, TOP),
		slab(PLAFON_Y, -HW, HW, -LEN, 0),
	].map((o) => moved(o, AULA));

export const occludersAt = (t: number): Occluder[] => {
	const d = doorAt(t);
	const doorOpen = (d.buka ?? 0) > 0.03 || (d.angkat ?? 0) > 0.03 || (d.xray ?? 0) > 0.2;
	return [...house(doorOpen), ...aula((aulaAt(t).buka ?? 0) > 0.03)];
};
