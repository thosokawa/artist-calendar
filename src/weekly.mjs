// "今週はじまる展覧会": the week's openings (Monday to Sunday, Japan dates), used by the /this-week/ page
// and by the weekly social post (scripts/social-post.mjs).
import { addDays } from './ics.mjs';

// Monday of the week containing `day` (YYYY-MM-DD).
export function weekStart(day) {
  const d = new Date(`${day}T00:00:00Z`);
  return addDays(day, -((d.getUTCDay() + 6) % 7));
}

export function weekOpenings(exhibitions, museums, monday) {
  const sunday = addDays(monday, 6);
  return exhibitions
    .filter((e) => museums[e.museumId] && e.startDate >= monday && e.startDate <= sunday)
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title));
}

// Which openings to name in the post: museum shows and contemporary art first, one per venue.
const score = (e, museums) =>
  (museums[e.museumId].kind === 'gallery' ? 0 : 2)
  + (e.genres?.some((g) => g === '現代美術' || g === 'メディアアート') ? 2 : 0)
  + (e.kind === 'special' ? 1 : 0)
  + (e.summary ? 0.5 : 0);

export function pickForPost(openings, museums, n = 4) {
  const seen = new Set();
  const out = [];
  for (const e of [...openings].sort((a, b) => score(b, museums) - score(a, museums) || a.startDate.localeCompare(b.startDate))) {
    if (seen.has(e.museumId)) continue;
    seen.add(e.museumId);
    out.push(e);
    if (out.length === n) break;
  }
  return out.sort((a, b) => a.startDate.localeCompare(b.startDate));
}

const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8)}`;

// X counts most CJK characters as 2 and any URL as 23; Bluesky counts characters.
export function xLength(text) {
  const parts = text.split(/(https?:\/\/\S+)/);
  let n = 0;
  for (const [i, p] of parts.entries()) {
    if (i % 2) { n += 23; continue; }
    for (const ch of p) {
      const c = ch.codePointAt(0);
      n += (c <= 0x10ff || (c >= 0x2000 && c <= 0x200d) || (c >= 0x2010 && c <= 0x201f) || (c >= 0x2032 && c <= 0x2037)) ? 1 : 2;
    }
  }
  return n;
}
export const bskyLength = (text) => [...text].length;

const cut = (s, k) => ([...s].length > k ? `${[...s].slice(0, k - 1).join('')}…` : s);

// The post text. Titles are shortened, then items dropped, until it fits `fits`.
export function composePost({ picks, total, monday, url, fits }) {
  const head = `【今週はじまる おすすめ展覧会】${md(monday)}〜${md(addDays(monday, 6))}`;
  const build = (items, k, tags) => {
    const lines = items.map(({ e, venue }) => `・${venue}「${cut(e.title, k)}」${md(e.startDate)}〜`);
    const rest = total - items.length;
    return [head, '', ...lines, '', `${rest > 0 ? `ほか${rest}件、` : ''}一覧はこちら`, url, ...(tags ? ['', '#展覧会 #アート'] : [])].join('\n');
  };
  for (let n = picks.length; n >= 1; n--) {
    for (const tags of [true, false]) {
      for (const k of [40, 30, 24, 18, 14]) {
        const text = build(picks.slice(0, n), k, tags);
        if (fits(text)) return text;
      }
    }
  }
  return [head, url].join('\n');
}
