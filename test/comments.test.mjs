import test from 'node:test';
import assert from 'node:assert/strict';
import { inputProblem, parseVerdict, clip } from '../src/comments.mjs';

test('comment input rules', () => {
  assert.equal(inputProblem({ name: '', body: '短い' }), '感想は10文字以上で書いてください。');
  assert.equal(inputProblem({ name: 'a', body: '詳しくは https://example.com を見てください' }), 'URLは書けません。');
  assert.equal(inputProblem({ name: 'a', body: '平日の午前でも混んでいましたが、見応えがありました。' }), null);
  assert.equal(clip('a\r\n\n\n\nb\u0007', 400), 'a\n\nb');
});

test('moderation verdicts', () => {
  assert.deepEqual(parseVerdict('OK'), { ok: true, reason: '' });
  assert.deepEqual(parseVerdict('NG\n宣伝'), { ok: false, reason: '宣伝' });
  assert.equal(parseVerdict('たぶん大丈夫').ok, false);
});

test('photo metadata is stripped', async () => {
  const { stripJpegMeta, pageInfo } = await import('../src/comments.mjs');
  const seg = (m, data) => [0xff, m, ((data.length + 2) >> 8) & 255, (data.length + 2) & 255, ...data];
  const jpeg = Uint8Array.from([0xff, 0xd8, ...seg(0xe0, [1, 2]), ...seg(0xe1, [9, 9, 9]), ...seg(0xfe, [7]), ...seg(0xdb, [3]), 0xff, 0xda, 0, 2, 5, 6, 0xff, 0xd9]);
  const out = stripJpegMeta(jpeg);
  assert.deepEqual([...out], [0xff, 0xd8, ...seg(0xe0, [1, 2]), ...seg(0xdb, [3]), 0xff, 0xda, 0, 2, 5, 6, 0xff, 0xd9]);
  assert.equal(stripJpegMeta(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2])), null);
  assert.deepEqual(pageInfo('<section class="comments" id="comments" data-e="x" data-t="A &amp; B展" data-v="森美術館">'), { title: 'A & B展', venue: '森美術館' });
  assert.equal(pageInfo('<h1>no</h1>'), null);
});
