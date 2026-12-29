/** Models are fetched files; `@bank` is animation-bank, with this repo's waiting assets on top (as in blender-pilot/bank). */
import {existsSync, readdirSync} from 'fs';
import path from 'path';
import {Config} from '@remotion/cli/config';

const BANK = process.env.BANK_DIR ?? path.resolve(process.cwd(), '../animation-bank');
const MINE = path.resolve(process.cwd(), 'blender-pilot/assets');
const waiting = Object.fromEntries(readdirSync(MINE).filter((id) => !existsSync(path.join(BANK, 'assets', id))).map((id) => [`@bank/assets/${id}/v1`, path.join(MINE, id)]));
Config.setChromiumOpenGlRenderer('angle-egl');
Config.overrideWebpackConfig((c) => ({
	...c,
	module: {...c.module, rules: [...(c.module?.rules ?? []), {test: /\.bin$/, type: 'asset/resource'}]},
	resolve: {...c.resolve, alias: {...c.resolve?.alias, ...waiting, '@bank': BANK}, modules: [path.resolve(process.cwd(), 'node_modules'), 'node_modules']},
}));
