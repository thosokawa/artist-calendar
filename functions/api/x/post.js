// Called by the weekly social workflow with the post text: refresh the X token and post as the ArtPing account.
import { hexKey, kvGet, kvSet, tokenRequest } from '../../../src/xauth.mjs';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.X_CLIENT_ID || !env.X_CLIENT_SECRET) return json({ error: 'not ready' }, 503);
  if ((request.headers.get('authorization') ?? '') !== `Bearer ${await hexKey(env.X_CLIENT_SECRET, 'post')}`) return json({ error: 'forbidden' }, 403);
  const { text } = await request.json().catch(() => ({}));
  if (!text) return json({ error: 'no text' }, 400);
  const refresh = await kvGet(env.DB, 'x_refresh_token');
  if (!refresh) return json({ error: 'not signed in: open /api/x/login' }, 409);
  let t;
  try { t = await tokenRequest(env, { grant_type: 'refresh_token', refresh_token: refresh }); } catch (err) { return json({ error: err.message }, 502); }
  if (t.refresh_token) await kvSet(env.DB, 'x_refresh_token', t.refresh_token);
  const r = await fetch('https://api.x.com/2/tweets', { method: 'POST', headers: { authorization: `Bearer ${t.access_token}`, 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
  const body = await r.json().catch(() => ({}));
  return json(body, r.ok ? 200 : 502);
}
