/** Checks the desa layout: nothing overlaps, everything stays in its lot, every lot opens onto a road, the camera hits nothing. */
import {corners, lineDistance, overlap, type P, rectDistance, toLocal} from './geometry';
import {GAPURA, gotOf, HOUSES, partRect, PATHS, PLACES, ROAD_LIST, SAWAH, STREAMS, TREE_SIZE, TREES} from './layout';
import {SECONDS, tourAt} from './tour';

const bad: string[] = [];
const names = new Set<string>();
PLACES.forEach((a, i) => {
	if (names.has(a.id)) bad.push(`${a.id}: used twice`);
	names.add(a.id);
	for (const b of PLACES.slice(i + 1)) if (overlap(a, b)) bad.push(`${a.id} overlaps ${b.id}`);
	for (const r of ROAD_LIST) {
		const gap = Math.min(...r.line.map((p) => rectDistance(a, p))) - r.w / 2 - gotOf(r);
		if (gap < -0.05) bad.push(`${a.id} is ${(-gap).toFixed(1)} m into ${r.name}`);
	}
	for (const s of STREAMS) if (Math.min(...s.line.map((p) => rectDistance(a, p))) < s.w / 2 + s.bank) bad.push(`${a.id} is in the ${s.name}`);
	a.parts.forEach((p, k) => {
		for (const c of corners(partRect(a, p))) {
			const [x, z] = toLocal(a, c);
			if (Math.abs(x) > a.w / 2 + 0.01 || Math.abs(z) > a.d / 2 + 0.01) return void bad.push(`${a.id}: ${p.name ?? 'rumah'} sticks out of its lot`);
		}
		for (const q of a.parts.slice(k + 1)) if (overlap(partRect(a, p), partRect(a, q), 0.12)) bad.push(`${a.id}: ${p.name} overlaps ${q.name}`);
	});
	// old houses may turn their back or side to the road, so any edge of the yard counts
	const reach = Math.min(...ROAD_LIST.map((r) => Math.min(...r.line.map((q) => rectDistance(a, q))) - r.w / 2));
	if (reach > 10 && !a.path) bad.push(`${a.id}: ${reach.toFixed(1)} m from any road and no footpath`);
	for (const l of PATHS) if (l !== a.path && l.some((q) => rectDistance(a, q) < 0.5)) bad.push(`a footpath runs into ${a.id}`);
});
for (const t of TREES) {
	for (const p of PLACES) for (const q of p.parts) if (rectDistance(partRect(p, q), [t.x, t.z]) < 0.2) bad.push(`${t.kind} stands in ${p.id}`);
	for (const r of ROAD_LIST) if (lineDistance(r.line, [t.x, t.z]) < r.w / 2) bad.push(`${t.kind} stands on ${r.name}`);
}
for (let t = 0; t <= SECONDS; t += 0.05) {
	const {p, look} = tourAt(t);
	const at: P = [p[0], p[2]];
	const hit = PLACES.flatMap((a) => a.parts.filter((q) => p[1] < (q.y ?? 0) + q.size[1] + (q.roofH ?? 0) + 1 && rectDistance(partRect(a, q, q.over ?? 0), at) < 1).map(() => a.id))[0];
	const tree = TREES.find((q) => p[1] < TREE_SIZE[q.kind][0] * q.size + 0.5 && Math.hypot(q.x - at[0], q.z - at[1]) < TREE_SIZE[q.kind][1] * q.size + 0.6);
	if (hit || tree) bad.push(`camera at ${t.toFixed(1)} s goes through ${hit ?? `a ${tree!.kind} at ${tree!.x.toFixed(0)}, ${tree!.z.toFixed(0)}`}`);
	// a crown or a building right in front of the lens, in the middle of the picture
	const far = Math.hypot(look[0] - p[0], look[1] - p[1], look[2] - p[2]);
	for (let m = 1; m <= 11; m++) {
		const [x, y, z] = [0, 1, 2].map((a) => p[a] + ((look[a] - p[a]) * m) / far);
		const crown = TREES.find((q) => {
			const [h, r] = TREE_SIZE[q.kind];
			return q.kind !== 'kelapa' && y < h * q.size && Math.hypot(q.x - x, q.z - z) < r * q.size;
		});
		const wall = PLACES.find((a) => a.parts.some((q) => y < q.size[1] + (q.roofH ?? 0) && rectDistance(partRect(a, q), [x, z]) === 0));
		if (crown || wall) {
			bad.push(`view blocked at ${t.toFixed(1)} s by ${wall?.id ?? crown!.kind}, ${m} m away`);
			break;
		}
	}
	if (Math.abs(p[0] - GAPURA.x) < 0.8 && p[1] > GAPURA.h - 1.8) bad.push(`camera hits the gapura at ${t.toFixed(1)} s`);
}
const kinds = HOUSES.reduce<Record<string, number>>((n, h) => ({...n, [h.name!]: (n[h.name!] ?? 0) + 1}), {});
console.log(`${PLACES.length} places, ${HOUSES.length} houses`, kinds, `${PATHS.length} footpaths, ${TREES.length} trees, ${SAWAH.length} petak sawah`);
console.log(bad.length ? `PROBLEMS (${bad.length}):\n${bad.join('\n')}` : 'OK: no overlaps, every lot reaches a road, camera path is clear');
if (bad.length) (globalThis as unknown as {process: {exitCode: number}}).process.exitCode = 1;
