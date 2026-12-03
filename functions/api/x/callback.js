// X sends the operator back here after sign-in: trade the code for tokens and keep the refresh token.
import { kvGet, kvSet, tokenRequest, callbackUrl } from '../../../src/xauth.mjs';
import site from '../../../site.config.json';

const page = (msg, status = 200) => new Response(`<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width"><body style="font-family:sans-serif;padding:2em;line-height:1.8"><p>${msg}</p><p><a href="/">ArtPingへ戻る</a></p>`, { status, headers: { 'content-type': 'text/html; charset=utf-8' } });

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  if (q.get('error')) return page('連携がキャンセルされました。', 400);
  const state = q.get('state') ?? '';
  const verifier = state && await kvGet(env.DB, `x_login:${state}`);
  if (!verifier) return page('連携の有効期限が切れました。もう一度はじめからお試しください。', 400);
  await env.DB.prepare('DELETE FROM kv WHERE key LIKE ?').bind('x_login:%').run();
  try {
    const t = await tokenRequest(env, { grant_type: 'authorization_code', code: q.get('code') ?? '', redirect_uri: callbackUrl(new URL(request.url).origin), code_verifier: verifier });
    const me = await (await fetch('https://api.x.com/2/users/me', { headers: { authorization: `Bearer ${t.access_token}` } })).json();
    const username = me.data?.username ?? '';
    const want = String(site.xAccount ?? '').replace(/^@/, '');
    if (!want || username.toLowerCase() !== want.toLowerCase()) return page(`@${username || '?'} は投稿用のアカウントとして登録されていないため、連携しませんでした。`, 403);
    if (!t.refresh_token) return page('長期の許可（offline.access）が得られませんでした。', 500);
    await kvSet(env.DB, 'x_refresh_token', t.refresh_token);
    return page(`@${username} と連携できました。毎週月曜の自動投稿に使います。このページは閉じて大丈夫です。`);
  } catch (err) {
    return page(`連携に失敗しました（${String(err.message).slice(0, 300).replace(/[<>&]/g, '')}）`, 500);
  }
}
