// Visitor comments on exhibition pages: input rules and the moderation check (shared by the site function and tests).
export const MAX_NAME = 20;
export const MAX_BODY = 400;
export const MAX_PER_DAY = 3;
export const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
export const ID = /^[\w-]{1,80}$/;

/** A problem with the input as typed, or null. */
export function inputProblem({ name, body }) {
  if (!body || body.length < 10) return '感想は10文字以上で書いてください。';
  if (/https?:\/\/|www\.|\.(com|jp|net)\b/i.test(body + name)) return 'URLは書けません。';
  return null;
}

export const MODERATION_PROMPT = `あなたは美術展の情報サイトに投稿された感想コメントを確認します。次のどれかに当てはまれば NG、どれにも当てはまらなければ OK と答えます。
- 宣伝・勧誘・スパム、または展覧会と関係のない内容
- 作家・施設・ほかの人への誹謗中傷、差別、脅し、性的な内容
- 電話番号・メールアドレス・住所など個人を特定できる情報
- 意味のない文字の羅列
写真が付いている場合は、写真も確認します。次のどれかなら NG です。
- 展覧会や会場と関係のない写真、文字だけの画像、宣伝の画像
- ほかの人の顔がはっきり写っている写真（後ろ姿や遠くの人影は OK）
- 性的・暴力的な内容、個人情報（名札・書類・車のナンバーなど）が読める写真
展覧会への辛口の感想（「混んでいた」「期待ほどではなかった」など）は OK です。
1行目に OK か NG だけを書き、NG なら2行目に短い理由を書きます。`;

/** Parse Claude's answer: { ok, reason }. Anything unclear counts as not ok. */
export function parseVerdict(text) {
  const [first = '', reason = ''] = String(text).trim().split('\n');
  return { ok: /^OK\b/i.test(first.trim()), reason: reason.trim().slice(0, 100) || (/^OK\b/i.test(first.trim()) ? '' : 'unclear') };
}

// Photos: the browser shrinks them to a JPEG before sending; the server only accepts JPEG and strips its metadata.
export const MAX_IMAGE = 1_200_000;
export const isJpeg = (b) => b.length > 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

/** Remove APPn (EXIF/GPS, etc.) and comment segments from a JPEG, keeping the image data. Returns null if it isn't a readable JPEG. */
export function stripJpegMeta(b) {
  if (!isJpeg(b)) return null;
  const out = [b.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xff) { i++; continue; }
    if (marker === 0xda) { out.push(b.subarray(i)); break; }  // start of scan: the rest is image data
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2 || i + 2 + len > b.length) return null;
    const keep = !((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe);  // keep APP0 (JFIF), drop APP1-15 and COM
    if (keep) out.push(b.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  if (out.length < 2 || out[out.length - 1][1] !== 0xda) return null;
  const all = new Uint8Array(out.reduce((n, x) => n + x.length, 0));
  let o = 0;
  for (const x of out) { all.set(x, o); o += x.length; }
  return all;
}

const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** Title and venue of an exhibition, read from its built page (so a post can't name a made-up exhibition). */
export function pageInfo(html) {
  const t = /<section class="comments"[^>]*\bdata-t="([^"]*)"/.exec(html);
  if (!t) return null;
  const v = /<section class="comments"[^>]*\bdata-v="([^"]*)"/.exec(html);
  return { title: unesc(t[1]), venue: v ? unesc(v[1]) : '' };
}
