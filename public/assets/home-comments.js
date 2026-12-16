// Top page: show the newest visitor comments straight from the database (the built page may be a few hours old).
const box = document.querySelector('.latest-comments');
if (box) {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const card = (c) => {
    const body = String(c.body).replace(/\s+/g, ' ');
    return `<li><a href="/exhibitions/${esc(c.exhibition_id)}/#comments">${c.img ? `<img src="/api/comments/image?id=${esc(c.id)}" alt="" loading="lazy">` : ''}<span class="lc-text"><span class="lc-body">${esc(body.length > 70 ? body.slice(0, 70) + '…' : body)}</span><span class="lc-ex">${esc(c.title)}<small>${esc(c.venue)}</small></span><span class="lc-meta">${esc(c.name)}・${esc(String(c.created_at).slice(0, 10).replace(/-/g, '/'))}</span></span></a></li>`;
  };
  fetch('/api/comments?latest=1').then((r) => (r.ok ? r.json() : null)).then((rows) => {
    // Older comments have no stored title; keep the built list then.
    if (!Array.isArray(rows) || !rows.length || rows.some((c) => !c.title)) return;
    box.querySelector('.lc-list').innerHTML = rows.map(card).join('');
    box.hidden = false;
  }).catch(() => {});
}
