/** The "keliling desa" camera: where it is and what it looks at, second by second. Low like a slow drone over the road. */
type V3 = [number, number, number];
const STOPS: [at: number, p: V3, look: V3][] = [
	[0, [-222, 9, 46], [-166, 5, 28]],
	[4, [-184, 3.6, 32], [-140, 3.5, 32]],
	[6.5, [-162, 3.4, 28.4], [-118, 3.5, 38]],
	[10.5, [-128, 11, 32], [-98, 2, 60]],
	[15, [-94, 14, 20], [-91, 1, 68]],
	[19.5, [-53, 13, 24], [-86, 5, 2]],
	[24, [-42, 11, 3], [-82, 6, -4]],
	[28.5, [-49, 13, -25], [-86, 2, -52]],
	[32.5, [-54, 14, -38], [-92, 0, -72]],
	[36, [-47, 14, -46], [-42, 1, -84]],
	[40, [-34, 14, -45], [-8, 0, -18]],
	[45, [2, 14, -48], [24, 1, -84]],
	[49, [23, 14, -46], [36, 0, -102]],
	[53, [32, 14, -36], [66, 3, -56]],
	[57.5, [28, 14, -14], [54, 4, 2]],
	[62, [41, 15, 30], [88, 4, 12]],
	[66.5, [64, 18, 26], [106, 2, 74]],
	[71, [50, 22, 8], [33, 4, 55]],
	[74.5, [41, 23, 2], [33, 4, 55]],
	[80, [82, 66, -72], [20, 0, 18]],
	[87, [165, 275, -355], [16, 0, 16]],
];
export const SECONDS = 90;

/** Smooth in time through the stops, with the speed carried over from one to the next. */
export const tourAt = (t: number): {p: V3; look: V3} => {
	const last = STOPS.length - 1;
	const next = STOPS.findIndex((stop) => t < stop[0]);
	const i = next < 0 ? last - 1 : Math.max(0, next - 1);
	const [t0, t1] = [STOPS[i][0], STOPS[i + 1][0]];
	const h = t1 - t0;
	const u = Math.min(1, Math.max(0, (t - t0) / h));
	const blend = (k: 1 | 2): V3 =>
		[0, 1, 2].map((a) => {
			const v = (j: number) => STOPS[j][k][a];
			const slope = (j: number) => (j === 0 || j === last ? 0 : (v(j + 1) - v(j - 1)) / (STOPS[j + 1][0] - STOPS[j - 1][0]));
			return v(i) * (2 * u ** 3 - 3 * u ** 2 + 1) + slope(i) * h * (u ** 3 - 2 * u ** 2 + u) + v(i + 1) * (3 * u ** 2 - 2 * u ** 3) + slope(i + 1) * h * (u ** 3 - u ** 2);
		}) as V3;
	return {p: blend(1), look: blend(2)};
};
