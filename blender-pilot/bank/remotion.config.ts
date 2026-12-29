/** Lets the stage load animation-bank assets (and new ones in ../assets) with their real `@bank/…` imports. */
import {existsSync, readdirSync} from 'fs';
import path from 'path';
import {Config} from '@remotion/cli/config';

const BANK = process.env.BANK_DIR ?? path.resolve(process.cwd(), '../animation-bank');
// a new asset still waiting for approval is read from ../assets, so assets that build on it can be tried out
const MINE = path.resolve(process.cwd(), 'blender-pilot/assets');
const waiting = Object.fromEntries(readdirSync(MINE).filter((id) => !existsSync(path.join(BANK, 'assets', id))).map((id) => [`@bank/assets/${id}/v1`, path.join(MINE, id)]));
Config.setChromiumOpenGlRenderer('angle-egl');
Config.overrideWebpackConfig((c) => ({
	...c,
	resolve: {
		...c.resolve,
		alias: {...c.resolve?.alias, ...waiting, '@bank': BANK},
		// one copy of react/three for the bank's files too
		modules: [path.resolve(process.cwd(), 'node_modules'), 'node_modules'],
	},
}));
