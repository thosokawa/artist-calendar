// Exhibition comments: refresh the list, post a new one, report one.
const box = document.getElementById('comments');
if (box) {
  const list = box.querySelector('.comment-list');
  const empty = box.querySelector('.c-empty');
  const count = () => { const n = list.children.length; empty.hidden = n > 0; const h = box.querySelector('h2'); h.querySelector('.c-count')?.remove(); if (n) h.insertAdjacentHTML('beforeend', `<small class="c-count">${n}件</small>`); };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const item = (c) => `<li data-id="${esc(c.id)}"><p class="c-body">${esc(c.body).replace(/\n/g, '<br>')}</p>${c.img ? `<a class="c-photo" href="/api/comments/image?id=${esc(c.id)}" target="_blank" rel="noopener"><img src="/api/comments/image?id=${esc(c.id)}" alt="投稿された写真" loading="lazy"></a>` : ''}<p class="c-meta"><span class="c-name">${esc(c.name)}</span><span>${esc(String(c.created_at).slice(0, 10).replace(/-/g, '/'))}</span><button type="button" class="c-report">通報</button></p></li>`;

  fetch(`/api/comments?e=${encodeURIComponent(box.dataset.e)}`).then((r) => (r.ok ? r.json() : null)).then((rows) => {
    if (!Array.isArray(rows)) return;
    list.innerHTML = rows.map(item).join('');
    count();
  }).catch(() => {});

  list.addEventListener('click', async (ev) => {
    const b = ev.target.closest('.c-report');
    if (!b) return;
    if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'この感想を通報する（もう一度押す）'; return; }
    const li = b.closest('li');
    const fd = new FormData(); fd.set('id', li.dataset.id);
    await fetch('/api/comments/report', { method: 'POST', body: fd }).catch(() => {});
    li.innerHTML = '<p class="c-body meta">通報を受け付けました。この感想は非表示になりました。</p>';
  });

  const form = box.querySelector('.comment-form');
  const out = form.querySelector('.c-result');
  const photo = form.querySelector('input[name=photo]');
  const okBox = form.querySelector('.c-check');
  photo.addEventListener('change', () => { okBox.hidden = !photo.files.length; okBox.querySelector('input').required = !!photo.files.length; });

  // Shrink the photo to at most 1280px and re-encode as JPEG (this also drops location data).
  const shrink = async (file) => {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    return new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.82));
  };
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; out.hidden = false; out.textContent = '内容を確認しています…';
    try {
      const fd = new FormData(form);
      fd.delete('photo');
      if (photo.files.length) {
        const blob = await shrink(photo.files[0]).catch(() => null);
        if (!blob) throw new Error('photo');
        fd.set('photo', blob, 'photo.jpg');
      }
      const r = await (await fetch(form.action, { method: 'POST', body: fd })).json();
      if (r.ok && r.shown) { list.insertAdjacentHTML('afterbegin', item(r.comment)); count(); form.reset(); okBox.hidden = true; out.textContent = '投稿しました。ありがとうございます。'; }
      else if (r.ok) { form.reset(); okBox.hidden = true; out.textContent = r.message ?? 'ありがとうございます。'; }
      else out.textContent = r.error;
    } catch (err) { out.textContent = err?.message === 'photo' ? '写真を読み込めませんでした。別の写真でお試しください。' : '送信できませんでした。時間をおいてもう一度お試しください。'; }
    btn.disabled = false;
  });
}
