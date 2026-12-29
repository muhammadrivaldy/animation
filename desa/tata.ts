/** Prints the layout as JSON for the Blender scripts: node reads what esbuild bundles (see tata.sh). */
import {GAPURA, gotOf, HOUSES, IRIGASI, JEMBATAN, KALI, PATHS, PLACES, ROAD_LIST, SAWAH, TREE_SIZE, TREES} from './layout';

const r = (x: unknown): unknown => (typeof x === 'number' ? Math.round(x * 1000) / 1000 : Array.isArray(x) ? x.map(r) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, r(v)])) : x);
console.log(JSON.stringify(r({roads: ROAD_LIST.map((q) => ({...q, got: gotOf(q)})), kali: KALI, irigasi: IRIGASI, places: PLACES, houses: HOUSES.map((h) => h.id), paths: PATHS, trees: TREES, treeSize: TREE_SIZE, sawah: SAWAH, gapura: GAPURA, jembatan: JEMBATAN})));
