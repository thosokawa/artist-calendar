// X (Twitter) OAuth 2.0 for the weekly post: the operator signs in once at /api/x/login,
// and the refresh token kept in D1 (table kv) lets /api/x/post act as the ArtPing account.
// X hands out a new refresh token with each use, so every post saves the new one.
const TOKEN_URL = 'https://api.x.com/2/oauth2/token';
export const SCOPES = 'tweet.read tweet.write users.read offline.access';

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const randomString = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
export const challengeOf = async (verifier) => b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
export async function hexKey(secret, purpose) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${secret}:${purpose}`));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const kvGet = async (db, key) => (await db.prepare('SELECT value FROM kv WHERE key = ?').bind(key).first())?.value ?? null;
export const kvSet = (db, key, value) => db.prepare("INSERT INTO kv (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").bind(key, value).run();

export async function tokenRequest(env, params) {
  const r = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: `Basic ${btoa(`${env.X_CLIENT_ID}:${env.X_CLIENT_SECRET}`)}` },
    body: new URLSearchParams({ client_id: env.X_CLIENT_ID, ...params }),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok || !body.access_token) throw new Error(`token ${r.status}: ${JSON.stringify(body)}`);
  return body;
}

export const callbackUrl = (origin) => `${origin}/api/x/callback`;
