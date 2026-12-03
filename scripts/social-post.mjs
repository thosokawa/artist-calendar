// Weekly social post (Monday morning): "今週はじまる展覧会" with a link to /this-week/.
// Posts to each service whose secrets are set; without any, or with --dry, it only prints the text.
//   Bluesky: BLUESKY_HANDLE, BLUESKY_APP_PASSWORD
//   X:       X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET
import { readFileSync, readdirSync } from 'node:fs';
import { createHmac, randomBytes } from 'node:crypto';
import { weekStart, weekOpenings, pickForPost, composePost, xLength, bskyLength } from '../src/weekly.mjs';

const dry = process.argv.includes('--dry');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const site = readJson('site.config.json');
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const museums = Object.fromEntries(readdirSync('data/museums').filter((f) => f.endsWith('.json')).map((f) => { const m = readJson(`data/museums/${f}`); return [m.id, m]; }));
const exhibitions = readdirSync('data/exhibitions').filter((f) => f.endsWith('.json')).flatMap((f) => readJson(`data/exhibitions/${f}`));

const monday = weekStart(today);
const openings = weekOpenings(exhibitions, museums, monday);
if (!openings.length) { console.log('No openings this week; nothing to post.'); process.exit(0); }
const picks = pickForPost(openings, museums).map((e) => ({ e, venue: museums[e.museumId].name }));
const url = `${site.baseUrl}/this-week/`;
const post = (fits) => composePost({ picks, total: openings.length, monday, url, fits });

// Trimmed: pasted secrets often carry a stray space or newline.
const env = Object.fromEntries(Object.entries(process.env).map(([k, v]) => [k, v?.trim()]));
let failed = false;

// Bluesky: app password session, link facet + link card.
async function bluesky(text) {
  const api = 'https://bsky.social/xrpc';
  const call = async (method, body, token) => {
    const r = await fetch(`${api}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`${method}: ${r.status} ${await r.text()}`);
    return r.json();
  };
  const s = await call('com.atproto.server.createSession', { identifier: env.BLUESKY_HANDLE, password: env.BLUESKY_APP_PASSWORD });
  const bytes = (str) => Buffer.byteLength(str, 'utf8');
  const at = text.lastIndexOf(url);
  const facets = at < 0 ? [] : [{ index: { byteStart: bytes(text.slice(0, at)), byteEnd: bytes(text.slice(0, at)) + bytes(url) }, features: [{ $type: 'app.bsky.richtext.facet#link', uri: url }] }];
  const record = {
    $type: 'app.bsky.feed.post', text, facets, langs: ['ja'], createdAt: new Date().toISOString(),
    embed: { $type: 'app.bsky.embed.external', external: { uri: url, title: '今週はじまる展覧会 | ArtPing', description: `今週始まる展覧会${openings.length}件を地域ごとにまとめています。` } },
  };
  const r = await call('com.atproto.repo.createRecord', { repo: s.did, collection: 'app.bsky.feed.post', record }, s.accessJwt);
  console.log('Bluesky: posted', r.uri);
}

// X: POST /2/tweets with OAuth 1.0a user context (the JSON body is not part of the signature).
async function x(text) {
  const endpoint = 'https://api.x.com/2/tweets';
  const enc = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  const oauth = {
    oauth_consumer_key: env.X_API_KEY, oauth_nonce: randomBytes(16).toString('hex'), oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: String(Math.floor(Date.now() / 1000)), oauth_token: env.X_ACCESS_TOKEN, oauth_version: '1.0',
  };
  const params = Object.keys(oauth).sort().map((k) => `${enc(k)}=${enc(oauth[k])}`).join('&');
  const base = ['POST', enc(endpoint), enc(params)].join('&');
  oauth.oauth_signature = createHmac('sha1', `${enc(env.X_API_SECRET)}&${enc(env.X_ACCESS_SECRET)}`).update(base).digest('base64');
  const header = `OAuth ${Object.keys(oauth).sort().map((k) => `${enc(k)}="${enc(oauth[k])}"`).join(', ')}`;
  const r = await fetch(endpoint, { method: 'POST', headers: { authorization: header, 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
  if (!r.ok) throw new Error(`X: ${r.status} ${await r.text()}`);
  console.log('X: posted', (await r.json()).data?.id);
}

const targets = [
  ['Bluesky', env.BLUESKY_HANDLE && env.BLUESKY_APP_PASSWORD, (t) => bskyLength(t) <= 300, bluesky],
  ['X', env.X_API_KEY && env.X_API_SECRET && env.X_ACCESS_TOKEN && env.X_ACCESS_SECRET, (t) => xLength(t) <= 280, x],
];
for (const [name, ready, fits, send] of targets) {
  const text = post(fits);
  console.log(`--- ${name} ---\n${text}\n`);
  if (dry || !ready) { console.log(`${name}: ${dry ? 'dry run' : 'secrets not set'}, not posted.\n`); continue; }
  try { await send(text); } catch (err) { failed = true; console.error(`${name} failed:`, err.message); }
}
if (failed) process.exit(1);
