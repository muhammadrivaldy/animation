/**
 * Sends assets from blender-pilot/assets to animation-bank as drafts, through the bank's own MCP tools.
 * node blender-pilot/bank/submit.mjs <id> …     (a pending draft of the next version is revised instead,
 * an id the bank does not have yet becomes a new asset)
 */
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BANK = process.env.BANK_DIR ?? join(HERE, '../../../animation-bank');
const from = createRequire(join(BANK, 'package.json'));
const load = (m) => import(pathToFileURL(from.resolve(m)).href);
const {Client} = await load('@modelcontextprotocol/sdk/client/index.js');
const {StdioClientTransport} = await load('@modelcontextprotocol/sdk/client/stdio.js');

const client = new Client({name: 'blender-pilot', version: '1'});
await client.connect(new StdioClientTransport({command: 'npx', args: ['tsx', 'mcp/index.ts'], cwd: BANK, stderr: 'ignore'}));
const say = (r) => r.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n');
for (const id of process.argv.slice(2)) {
	const dir = join(HERE, '../assets', id);
	const args = {
		meta: JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8')),
		code: readFileSync(join(dir, 'asset.tsx'), 'utf8'),
		files: readdirSync(join(dir, 'files')).map((f) => join(dir, 'files', f)),
	};
	const drafts = say(await client.callTool({name: 'list_drafts', arguments: {}}));
	const key = drafts.match(new RegExp(`${id}@\\d+`))?.[0];
	const known = existsSync(join(BANK, 'assets', id));
	const r = await client.callTool({name: key ? 'revise_draft' : known ? 'update_asset' : 'create_asset', arguments: key ? {key, ...args} : known ? {id, ...args} : args}, undefined, {timeout: 300000});
	console.log(`== ${key ? 'revised ' : ''}${id}${r.isError ? ' FAILED' : ''}\n${say(r).slice(0, 1500)}`);
}
await client.close();
