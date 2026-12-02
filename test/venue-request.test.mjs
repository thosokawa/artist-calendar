import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ruleOut, venueId, PREF_AREA } from '../src/venue-request.mjs';

const ok = { found: true, name: 'テスト画廊', nameEn: 'Test Gallery', prefecture: '東京都', city: '港区', officialUrl: 'https://test-gallery.jp/', exhibitionsUrl: 'https://test-gallery.jp/exhibitions/', isArtVenue: true, rental: false, regularExhibitions: true, focus: 'contemporary', famous: false };
const existing = [{ id: 'nakka', name: '大阪中之島美術館', officialUrl: 'https://nakka-art.jp/' }];

test('venue requests: the site rules', () => {
  assert.equal(ruleOut(ok, existing), null);
  assert.match(ruleOut({ ...ok, rental: true }, existing), /貸し/);
  assert.match(ruleOut({ ...ok, prefecture: 'Seoul' }, existing), /日本国内/);
  assert.match(ruleOut({ ...ok, focus: 'premodern' }, existing), /近代より前/);
  assert.equal(ruleOut({ ...ok, focus: 'premodern', famous: true }, existing), null);
  assert.match(ruleOut({ ...ok, officialUrl: 'https://nakka-art.jp/' }, existing), /すでに掲載/);
  assert.match(ruleOut({ ...ok, name: '大阪 中之島美術館' }, existing), /すでに掲載/);
  assert.match(ruleOut({ found: false }, existing), /見つかりません/);
  assert.equal(PREF_AREA['北海道'], 'hokkaido-tohoku');
  assert.equal(Object.keys(PREF_AREA).length, 47);
});

test('venue ids are unique slugs', () => {
  assert.equal(venueId('Gallery Café & Bar', new Set()), 'gallery-cafe-and-bar');
  assert.equal(venueId('Test Gallery', new Set(['test-gallery'])), 'test-gallery-2');
});
