// Exhibition comments. GET ?e=<exhibition id> lists the shown ones (GET ?latest=1: newest across the site);
// POST (multipart form) adds one, with an optional photo, after a Claude check.
import { MAX_NAME, MAX_BODY, MAX_PER_DAY, MAX_IMAGE, clip, ID, inputProblem, MODERATION_PROMPT, parseVerdict, stripJpegMeta, pageInfo } from '../../src/comments.mjs';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const COLS = "c.id, c.exhibition_id, c.name, c.body, c.created_at, COALESCE(i.title, '') AS title, COALESCE(i.venue, '') AS venue, (i.image IS NOT NULL) AS img";

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  if (!env.DB) return json([]);
  if (q.get('latest')) {
    const { results } = await env.DB.prepare(`SELECT ${COLS} FROM comments c LEFT JOIN comment_info i ON i.comment_id = c.id WHERE c.status = 'ok' ORDER BY c.id DESC LIMIT 6`).all();
    return json(results);
  }
  const e = q.get('e') ?? '';
  if (!ID.test(e)) return json([]);
  const { results } = await env.DB.prepare(`SELECT ${COLS} FROM comments c LEFT JOIN comment_info i ON i.comment_id = c.id WHERE c.exhibition_id = ? AND c.status = 'ok' ORDER BY c.id DESC LIMIT 100`).bind(e).all();
  return json(results);
}

function base64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function check(env, { title, name, body, image }) {
  if (!env.ANTHROPIC_API_KEY) return { ok: false, reason: 'no key', pending: true };
  const text = `展覧会: ${title}\nニックネーム: ${name}\n<comment>\n${body}\n</comment>${image ? '\n（写真が1枚付いています）' : ''}`;
  const content = image ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64(image) } }, { type: 'text', text }] : text;
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 100, system: MODERATION_PROMPT, messages: [{ role: 'user', content }] }),
  });
  if (!res.ok) return { ok: false, reason: `api ${res.status}`, pending: true };
  const data = await res.json();
  return parseVerdict(data.content?.find((c) => c.type === 'text')?.text ?? '');
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'いまは受け付けていません。' }, 503);
  const form = await request.formData().catch(() => null);
  if (!form) return json({ ok: false, error: '送信内容を読み取れませんでした。' }, 400);
  if (clip(form.get('website'), 10)) return json({ ok: true, shown: false });  // honeypot
  const e = clip(form.get('e'), 80);
  const name = clip(form.get('name'), MAX_NAME).replace(/\n/g, ' ') || '匿名';
  const body = clip(form.get('body'), MAX_BODY);
  if (!ID.test(e)) return json({ ok: false, error: '展覧会がわかりませんでした。' }, 400);
  const problem = inputProblem({ name, body });
  if (problem) return json({ ok: false, error: problem }, 400);

  // The exhibition's real title and venue come from its page on this site.
  const pageRes = env.ASSETS ? await env.ASSETS.fetch(new URL(`/exhibitions/${e}/`, request.url)).catch(() => null) : null;
  const info = pageRes?.ok ? pageInfo(await pageRes.text()) : null;
  if (env.ASSETS && !info) return json({ ok: false, error: '展覧会がわかりませんでした。' }, 400);
  const title = info?.title ?? clip(form.get('t'), 200);

  let image = null;
  const file = form.get('photo');
  if (file && typeof file === 'object' && file.size > 0) {
    if (file.size > MAX_IMAGE) return json({ ok: false, error: '写真が大きすぎます。' }, 400);
    if (form.get('photo_ok') !== '1') return json({ ok: false, error: '写真の確認欄にチェックを入れてください。' }, 400);
    image = stripJpegMeta(new Uint8Array(await file.arrayBuffer()));
    if (!image) return json({ ok: false, error: '写真を読み取れませんでした。JPEGかPNGの写真を選んでください。' }, 400);
  }

  const ip = request.headers.get('cf-connecting-ip') ?? '';
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${ip}:${day}:comments`));
  const sender = [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
  const { n } = await env.DB.prepare("SELECT COUNT(*) AS n FROM comments WHERE sender = ? AND created_at >= date('now')").bind(sender).first();
  if (n >= MAX_PER_DAY) return json({ ok: false, error: '今日はこれ以上投稿できません。また明日お願いします。' }, 429);

  const v = await check(env, { title, name, body, image }).catch(() => ({ ok: false, reason: 'check failed', pending: true }));
  const status = v.ok ? 'ok' : v.pending ? 'pending' : 'rejected';
  const row = await env.DB.prepare('INSERT INTO comments (exhibition_id, name, body, status, reason, sender) VALUES (?, ?, ?, ?, ?, ?) RETURNING id, created_at').bind(e, name, body, status, v.reason ?? '', sender).first();
  // A rejected photo isn't kept.
  await env.DB.prepare('INSERT INTO comment_info (comment_id, title, venue, image) VALUES (?, ?, ?, ?)').bind(row.id, title, info?.venue ?? '', status === 'rejected' ? null : image).run();
  if (status === 'ok') return json({ ok: true, shown: true, comment: { id: row.id, exhibition_id: e, name, body, created_at: row.created_at, title, venue: info?.venue ?? '', img: image ? 1 : 0 } });
  if (status === 'pending') return json({ ok: true, shown: false, message: 'ありがとうございます。確認のうえ掲載します。' });
  return json({ ok: false, error: `この内容は掲載できませんでした。宣伝や個人情報、ほかの人を傷つける表現${image ? '、人の顔がはっきり写った写真' : ''}が含まれていないか確認してください。` }, 422);
}
