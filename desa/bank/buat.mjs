/**
 * Writes desa/bank/asset.tsx: the desa's modules in one file, as animation-bank wants an asset, and its pictures.
 *   node desa/bank/pak.mjs && python3 desa/bank/gambar.py && node desa/bank/buat.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const D = path.join(HERE, '..');
const read = (f) => fs.readFileSync(path.join(D, f), 'utf8');
const imports = new Map();
const take = (code) =>
	code.replace(/^import\s+(type\s+)?([^;]*?)\s+from\s+'([^']+)';\n/gm, (_, type, what, from) => {
		if (from.startsWith('.')) {
			const bank = {ToonMaterial: '@bank/core/lib/ToonMaterial', plantKit: '@bank/core/lib/plants'}[from.split('/').pop()];
			if (!bank) return '';
			from = bank;
		}
		const e = imports.get(from) ?? {def: null, star: null, names: new Set()};
		imports.set(from, e);
		const star = /\*\s+as\s+(\w+)/.exec(what);
		if (star) return (e.star = star[1]), '';
		const names = /\{([\s\S]*)\}/.exec(what);
		const def = /^(\w+)/.exec(what);
		if (def) e.def = def[1];
		if (names) for (const n of names[1].split(',').map((x) => x.trim()).filter(Boolean)) e.names.add((type ? 'type ' : '') + n);
		return '';
	});
const pics = fs.readdirSync(path.join(HERE, 'files')).filter((f) => f.endsWith('.jpg'));
const url = (f) => `new URL('./files/${f}', import.meta.url).href`;

const seen = new Map();
const TOP = /^(?:const|type|let|function) (\w+)\b.*$/gm;
const plain = (file, code) => {
	code = take(code);
	const open = new Set([...code.matchAll(/^export (?:const|type|let|function) (\w+)/gm)].map((m) => m[1]));
	code = code.replace(/^export /gm, '');
	for (const [line, name] of [...code.matchAll(TOP)]) {
		const was = seen.get(name);
		if (!was) seen.set(name, line);
		// the same small helper in two modules is kept once; another thing of the same name gets the module's name too
		else if (was === line && line.endsWith(';')) code = code.replace(line, '');
		else if (open.has(name)) throw new Error(`${name} of ${file} is taken`);
		else code = code.replace(new RegExp(`(?<![.\\w'"])${name}(?![\\w'"]|\\??:(?! new|:))`, 'g'), `${name}Of${file[0].toUpperCase()}${file.slice(1)}`);
	}
	return code;
};
const json = (name, f) => `const ${name} = ${JSON.stringify(JSON.parse(read(f)))};\n`;

const parts = [
	json('table', 'bahan.json').replace(/^const table/, 'const table'),
	json('box', 'lahan.json'),
	plain('geometry', read('geometry.ts')),
	plain('model', read('bank/model.ts')).replace('/*GAMBAR*/', '\n' + pics.map((f) => `\t'${f.slice(0, -4)}': ${url(f)},\n`).join('')),
	plain('bahan', read('bahan.tsx')),
	plain('layout', read('layout.ts')),
	plain('halaman', read('halaman.ts')).replace(/\bhalaman\b/g, 'halaman'),
	plain('susunan', read('susunan.ts')),
	plain('keliling', read('keliling.ts')),
	plain('Aset', read('Aset.tsx')),
	plain('Lahan', read('Lahan.tsx')),
	plain('Langit', read('Langit.tsx')),
	plain('Kabel', read('Kabel.tsx')),
	plain('Isi', read('Isi.tsx')),
	plain('Pohon', read('Pohon.tsx').replace(/Pohon(Bambu|Beringin|Mangga|Pisang)Blender/g, 'Pohon$1')).replace(/^/, ''),
	plain('Bank', read('bank/Bank.tsx')),
];
for (const e of imports.values()) for (const n of [...e.names]) if (seen.has(n.replace('type ', ''))) e.names.delete(n);
for (const p of ['bambu', 'beringin', 'mangga', 'pisang']) imports.set(`@bank/assets/pohon-${p}/v2/asset`, {names: new Set([`Pohon${p[0].toUpperCase()}${p.slice(1)}`])});
const head = [...imports].filter(([, e]) => e.def || e.star || e.names.size).sort(([a], [b]) => a.localeCompare(b)).flatMap(([from, {def, star, names}]) => [
	...(star ? [`import * as ${star} from '${from}';`] : []),
	...(def || names.size ? [`import ${[def, names.size ? `{${[...names].filter((n) => !n.startsWith('type ') || !names.has(n.slice(5))).sort().join(', ')}}` : null].filter(Boolean).join(', ')} from '${from}';`] : []),
]);
const code = `/**
 * Desa Sumber Asri: a whole Javanese lowland village, about 300 x 220 m with sawah to the horizon. World axes, metres:
 * x east, z south, ground at y = 0. Gapura, winding roads with drains and power lines, 74 houses with rooms inside, masjid,
 * SD, SMP, balai desa, kopdes, gedung serbaguna, taman, pemancingan, three animal farms, Beat and NMAX.
 * Written by animation/desa/bank/buat.mjs from the modules in animation/desa: change those, not this file.
 */
${head.join('\n')}

${parts.join('\n').replace(/^\/\*\*[^\n]*\*\/\n(?=\n)/gm, '')}`.replace(/^(const|type) (DesaSumberAsri|DesaSumberAsriProps)\b/gm, 'export $1 $2').replace(/\n{3,}/g, '\n\n');
fs.writeFileSync(path.join(HERE, 'asset.tsx'), code);
console.log('asset.tsx', (code.length / 1e3).toFixed(0), 'KB,', code.split('\n').length, 'lines,', pics.length, 'pictures;', (fs.readdirSync(path.join(HERE, 'files')).reduce((s, f) => s + fs.statSync(path.join(HERE, 'files', f)).size, 0) / 1e6).toFixed(1), 'MB of files');
