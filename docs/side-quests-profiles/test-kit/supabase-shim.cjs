// A stand-in for Supabase's REST layer, for testing Rosedle and Side Quests
// against a local Postgres instead of the real project.
// POST /rest/v1/rpc/<function> runs public.<function>(named arguments) as the
// anon role, and answers with the same JSON shapes PostgREST does: a single
// value for a plain function, an array of rows for a set-returning one.
// GET /__down makes every call fail with 503 (to test being offline), and
// GET /__up brings it back.
// Needs the pg package: run `npm i pg` in a scratch folder and start this with
// NODE_PATH pointing at that folder's node_modules.
// Settings: PGHOST (default /var/lib/postgresql), PGPORT (default 54329),
// SHIM_PORT (default 54321), SHIM_KEY (default sb_publishable_test).
const http = require('http');
const { Pool } = require('pg');
const pool = new Pool({ host: process.env.PGHOST || '/var/lib/postgresql', port: +(process.env.PGPORT || 54329), user: 'postgres', database: 'postgres' });
const KEY = process.env.SHIM_KEY || 'sb_publishable_test';
const NAME = /^(rosedle|sq|fullstack)_[a-z0-9_]{1,40}$/;
let down = false;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
http.createServer(async (req, res) => {
	if (req.url === '/__down') { down = true; res.end('down'); return; }
	if (req.url === '/__up') { down = false; res.end('up'); return; }
	if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
	const send = (code, obj) => { res.writeHead(code, { ...cors, 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
	if (down) return send(503, { message: 'down' });
	if (req.headers.apikey !== KEY) return send(401, { message: 'Invalid API key' });
	const m = req.url.match(/^\/rest\/v1\/rpc\/(\w+)$/);
	if (!m || !NAME.test(m[1])) return send(404, { message: 'not found' });
	let body = '';
	for await (const c of req) body += c;
	let args;
	try { args = body ? JSON.parse(body) : {}; } catch { return send(400, { message: 'bad JSON' }); }
	const names = Object.keys(args);
	if (!names.every((n) => /^p_[a-z0-9_]{1,30}$/.test(n))) return send(400, { message: 'bad argument name' });
	const vals = names.map((n) => (args[n] !== null && typeof args[n] === 'object' ? JSON.stringify(args[n]) : args[n]));
	const call = `public.${m[1]}(${names.map((n, i) => `${n} => $${i + 1}`).join(', ')})`;
	const client = await pool.connect();
	try {
		const f = await client.query('select bool_or(proretset) as many from pg_proc where proname = $1 and pronamespace = $2::regnamespace', [m[1], 'public']);
		if (f.rows[0].many === null) return send(404, { message: 'not found' });
		await client.query('begin');
		await client.query('set local role anon');
		const q = f.rows[0].many ? `select coalesce(jsonb_agg(t), '[]'::jsonb) as r from ${call} t` : `select to_jsonb(${call}) as r`;
		const r = await client.query(q, vals);
		await client.query('commit');
		send(200, r.rows[0].r);
	} catch (e) {
		await client.query('rollback').catch(() => {});
		send(400, { message: e.message });
	} finally {
		client.release();
	}
}).listen(+(process.env.SHIM_PORT || 54321), () => console.log('Supabase stand-in listening'));
