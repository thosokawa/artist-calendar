// Venues visitors asked for (/request/): look each one up, add it to data/museums when it fits the
// site's rules, and write a short report for the GitHub issue. The next collect step reads the new
// venue's exhibitions the same morning (as a baseline, so nobody is notified of old shows).
// Usage: node scripts/add-requested-venues.mjs rows.json report.md done-ids.txt [--max=5]
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { judgeRequest } from '../src/venue-request.mjs';
import { closeBrowser } from '../src/fetch-html.mjs';
import { usageSummary } from '../src/usage.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [input, reportPath, idsPath] = process.argv.slice(2);
const max = Number(process.argv.find((a) => a.startsWith('--max='))?.slice(6) ?? 5);
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const parsed = JSON.parse(readFileSync(input, 'utf8'));
const rows = (Array.isArray(parsed) ? parsed : [parsed]).flatMap((r) => r.results ?? []).slice(0, max);
writeFileSync(reportPath, '');
writeFileSync(idsPath, '');
if (!rows.length) { console.log('no new venue requests'); process.exit(0); }

const dir = join(root, 'data/museums');
const existing = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
// Visitor text, shown as plain quoted text in the issue.
const plain = (s) => String(s ?? '').replace(/[<>`@]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
const lines = [];
const done = [];
for (const r of rows) {
  console.log(`request ${r.id}: ${plain(r.name)}`);
  let line;
  try {
    const res = await judgeRequest(r, { existing, today, log: console.log });
    if (res.added) {
      writeFileSync(join(dir, `${res.added.id}.json`), JSON.stringify(res.added, null, 2) + '\n');
      existing.push(res.added);
      line = `- ✅ **${plain(r.name)}** → 追加しました：${res.added.name}（${res.added.prefecture}） https://artping.app/museums/${res.added.id}/`;
    } else {
      line = `- ・ **${plain(r.name)}** → 追加しませんでした：${res.skipped}`;
    }
    console.log(`  ${res.added ? `added ${res.added.id}` : `skipped: ${res.skipped}`}`);
  } catch (e) {
    console.log(`  error: ${e.message}`);
    line = `- ⚠️ **${plain(r.name)}** → 確認中にエラーが起きたため、追加していません（${plain(e.message)}）`;
  }
  lines.push(`${line}${r.url ? `\n  リクエストのURL: ${plain(r.url)}` : ''}${r.note ? `\n  > ${plain(r.note)}` : ''}`);
  done.push(Number(r.id));
}
await closeBrowser();
writeFileSync(reportPath, ['サイトの「施設のリクエスト」に届いた施設を自動で確認しました。', '', ...lines, ''].join('\n'));
writeFileSync(idsPath, done.filter(Number.isInteger).join(','));
console.log(usageSummary());
