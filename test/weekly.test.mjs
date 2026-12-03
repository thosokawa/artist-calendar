import test from 'node:test';
import assert from 'node:assert/strict';
import { weekStart, weekOpenings, pickForPost, composePost, xLength, bskyLength } from '../src/weekly.mjs';

const museums = { a: { kind: 'museum' }, b: { kind: 'gallery' }, c: { kind: 'museum' } };
const ex = (id, museumId, startDate, extra = {}) => ({ id, museumId, title: `展覧会${id}`, startDate, endDate: '2027-01-31', kind: 'special', genres: [], ...extra });

test('weekStart returns the Monday', () => {
  assert.equal(weekStart('2026-12-03'), '2026-11-30');
  assert.equal(weekStart('2026-11-30'), '2026-11-30');
  assert.equal(weekStart('2026-12-06'), '2026-11-30');
});

test('weekOpenings keeps Monday to Sunday starts', () => {
  const xs = [ex(1, 'a', '2026-11-29'), ex(2, 'a', '2026-11-30'), ex(3, 'b', '2026-12-06'), ex(4, 'c', '2026-12-07')];
  assert.deepEqual(weekOpenings(xs, museums, '2026-11-30').map((e) => e.id), [2, 3]);
});

test('pickForPost prefers museums and contemporary art, one per venue', () => {
  const xs = [ex(1, 'b', '2026-12-01', { genres: ['現代美術'] }), ex(2, 'a', '2026-12-02'), ex(3, 'a', '2026-12-03', { genres: ['現代美術'] }), ex(4, 'c', '2026-12-04')];
  assert.deepEqual(pickForPost(xs, museums, 2).map((e) => e.id), [1, 3]); // contemporary gallery show beats a plain museum one
});

test('composePost fits the X limit with long titles', () => {
  const picks = [1, 2, 3, 4].map((i) => ({ e: ex(i, 'a', '2026-12-01', { title: 'とても長い展覧会のタイトル'.repeat(5) }), venue: '東京国立近代美術館' }));
  const url = 'https://artping.app/this-week/';
  const text = composePost({ picks, total: 30, monday: '2026-11-30', url, fits: (t) => xLength(t) <= 280 });
  assert.ok(xLength(text) <= 280);
  assert.ok(text.includes(url));
  assert.ok(text.includes('…'));
  assert.ok(bskyLength(text) <= 300);
});

test('xLength counts URLs as 23 and CJK as 2', () => {
  assert.equal(xLength('あa https://example.com/very/long/path'), 2 + 1 + 1 + 23);
});
