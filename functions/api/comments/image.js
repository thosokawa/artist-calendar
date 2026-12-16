// The photo of a shown comment: GET /api/comments/image?id=<comment id>
export async function onRequestGet({ request, env }) {
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!env.DB || !Number.isInteger(id) || id <= 0) return new Response(null, { status: 404 });
  const row = await env.DB.prepare("SELECT i.image FROM comment_info i JOIN comments c ON c.id = i.comment_id WHERE i.comment_id = ? AND c.status = 'ok' AND i.image IS NOT NULL").bind(id).first();
  if (!row) return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });
  const bytes = row.image instanceof ArrayBuffer ? new Uint8Array(row.image) : Uint8Array.from(row.image);
  return new Response(bytes, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' } });
}
