/** Sends the scene to animation-bank as a draft, through its own MCP server: node desa/bank/kirim.mjs create|revise */
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const BANK = path.resolve(HERE, '../../../animation-bank');
const need = createRequire(path.join(BANK, 'package.json'));
const from = async (id) => import(pathToFileURL(need.resolve(id)).href);
const {Client} = await from('@modelcontextprotocol/sdk/client/index.js');
const {StdioClientTransport} = await from('@modelcontextprotocol/sdk/client/stdio.js');
const client = new Client({name: 'desa', version: '1.0.0'});
await client.connect(new StdioClientTransport({command: process.execPath, args: [path.join(BANK, 'node_modules/tsx/dist/cli.mjs'), path.join(BANK, 'mcp/index.ts')], cwd: BANK}));
const [how = 'create', only] = process.argv.slice(2);
const files = only === 'code' ? undefined : fs.readdirSync(path.join(HERE, 'files')).map((f) => path.join(HERE, 'files', f));
const body = {meta: JSON.parse(fs.readFileSync(path.join(HERE, 'meta.json'), 'utf8')), code: fs.readFileSync(path.join(HERE, 'asset.tsx'), 'utf8'), ...(files ? {files} : {})};
const r = await client.callTool(how === 'create' ? {name: 'create_asset', arguments: body} : {name: 'revise_draft', arguments: {key: 'desa-sumber-asri@1', ...body}}, undefined, {timeout: 400000});
for (const c of r.content) c.type === 'text' ? console.log(c.text.slice(0, 5000)) : (fs.writeFileSync(path.join(HERE, 'thumb.png'), Buffer.from(c.data, 'base64')), console.log('picture: desa/bank/thumb.png'));
await client.close();
