// Starts the one-time X sign-in for the weekly post (see src/xauth.mjs). Only the account named in
// site.config.json (xAccount) is accepted at the callback, so anyone else signing in changes nothing.
import { SCOPES, randomString, challengeOf, kvSet, callbackUrl } from '../../../src/xauth.mjs';

export async function onRequestGet({ request, env }) {
  if (!env.DB || !env.X_CLIENT_ID || !env.X_CLIENT_SECRET) return new Response('X連携の準備ができていません。', { status: 503 });
  const state = randomString();
  const verifier = randomString();
  await kvSet(env.DB, `x_login:${state}`, verifier);
  const u = new URL('https://x.com/i/oauth2/authorize');
  u.search = new URLSearchParams({
    response_type: 'code', client_id: env.X_CLIENT_ID, redirect_uri: callbackUrl(new URL(request.url).origin),
    scope: SCOPES, state, code_challenge: await challengeOf(verifier), code_challenge_method: 'S256',
  });
  return Response.redirect(u.toString(), 302);
}
