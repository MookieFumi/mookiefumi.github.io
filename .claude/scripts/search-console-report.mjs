#!/usr/bin/env node
// Monthly Search Console report for the blog, from Search Console CSV exports plus the posts
// in the repo. Used by the /search-console-review skill (docs/claude-code.md).
//
// Usage:
//   node .claude/scripts/search-console-report.mjs <export-dir> --month aaaa-mm
//        [--previous docs/seo/<aaaa-mm>.json] [--out docs/seo/<aaaa-mm>]
//
// <export-dir> holds the CSVs, in English or Spanish, in any file name:
//   - Performance export (Rendimiento > Exportar > CSV): the pages table ("Top pages" /
//     "Páginas principales") and the queries table ("Top queries" / "Consultas principales").
//   - Optional page indexing export (Indexación > Páginas > Ver datos de páginas indexadas):
//     a table whose first column is "URL".
// Without --out it prints Markdown; with --out it writes <out>.md and <out>.json (the JSON is
// what --previous reads next month, to compare and to count months without clicks).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};
const exportDir = args[0];
const month = opt('--month');
if (!exportDir || !month) {
  console.error('Usage: search-console-report.mjs <export-dir> --month aaaa-mm [--previous file.json] [--out path]');
  process.exit(1);
}

// ---------- CSV ----------
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (field += '"'), i++;
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') row.push(field), (field = '');
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field), rows.push(row), (row = []), (field = '');
    } else field += c;
  }
  if (field || row.length) row.push(field), rows.push(row);
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}
// "1.234", "1,234", "1.234,5", "1,5 %", "12.3" -> number. Search Console exports use the UI
// locale. Clicks and impressions are integers, and CTR and position have at most 2 decimals,
// so a lone separator followed by exactly 3 digits is always a thousands separator.
const num = (v) => {
  let s = String(v ?? '').replace(/[%\s ]/g, '');
  if (s === '') return 0;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot !== -1 && lastComma !== -1) {
    // Both present: the last one is the decimal separator.
    const decimal = lastDot > lastComma ? '.' : ',';
    s = s.split(decimal === '.' ? ',' : '.').join('').replace(',', '.');
  } else if (lastDot !== -1 || lastComma !== -1) {
    const sep = lastDot !== -1 ? '.' : ',';
    const parts = s.split(sep);
    s = parts.length > 2 || /^\d{3}$/.test(parts.at(-1)) ? parts.join('') : parts.join('.');
  }
  return Number(s) || 0;
};

const tables = { pages: null, queries: null, indexed: null };
for (const name of readdirSync(exportDir).filter((f) => f.toLowerCase().endsWith('.csv'))) {
  const rows = parseCsv(readFileSync(join(exportDir, name), 'utf8').replace(/^﻿/, ''));
  if (rows.length === 0) continue;
  const head = rows[0][0].trim().toLowerCase();
  if (/page|página/.test(head)) tables.pages = rows.slice(1);
  else if (/quer|consulta/.test(head)) tables.queries = rows.slice(1);
  else if (head === 'url') tables.indexed = rows.slice(1);
}
if (!tables.pages) {
  console.error(`No pages table found in ${exportDir} (first column "Top pages" / "Páginas principales").`);
  process.exit(1);
}

// ---------- Repo ----------
const postsDir = join('src', 'content', 'posts');
const front = (text, key) => text.match(new RegExp(`^${key}:\\s*["']?([^"'\\n]+?)["']?\\s*$`, 'm'))?.[1];
const posts = new Map();
// Same rule as src/lib/posts.ts: a future-dated post is not on the site yet.
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
for (const file of readdirSync(postsDir).filter((f) => /\.mdx?$/.test(f))) {
  const text = readFileSync(join(postsDir, file), 'utf8');
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  if (front(fm, 'published') === 'false') continue;
  if ((front(fm, 'date') ?? '') > today) continue;
  const id = file.replace(/\.mdx?$/, '');
  posts.set(id, {
    id,
    title: front(fm, 'title') ?? id,
    series: front(fm, 'series') ?? '(sin serie)',
    // Not expected in Google's index: `noindex`, or a translation whose canonical is another post.
    indexable: front(fm, 'noindex') !== 'true' && !front(fm, 'canonicalPost'),
  });
}

// https://mookiefumi.com/slug.html?x#y -> /slug ; home -> /
const pathOf = (url) => {
  try {
    const p = new URL(url, 'https://mookiefumi.com').pathname.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\/$/, '');
    return decodeURIComponent(p) || '/';
  } catch {
    return url;
  }
};

// ---------- Metrics ----------
const pages = tables.pages.map((r) => ({ path: pathOf(r[0]), clicks: num(r[1]), impressions: num(r[2]), position: num(r[4]) }));
const byPath = new Map();
for (const p of pages) {
  const acc = byPath.get(p.path) ?? { path: p.path, clicks: 0, impressions: 0, weighted: 0 };
  acc.clicks += p.clicks;
  acc.impressions += p.impressions;
  acc.weighted += p.position * p.impressions;
  byPath.set(p.path, acc);
}
for (const p of byPath.values()) p.position = p.impressions ? p.weighted / p.impressions : 0;

const series = new Map();
const postRows = [];
const otherRows = [];
for (const p of byPath.values()) {
  const post = posts.get(p.path.slice(1));
  if (!post) {
    otherRows.push(p);
    continue;
  }
  postRows.push({ ...p, title: post.title, series: post.series });
  const s = series.get(post.series) ?? { series: post.series, clicks: 0, impressions: 0, weighted: 0, pagesWithImpressions: 0 };
  s.clicks += p.clicks;
  s.impressions += p.impressions;
  s.weighted += p.position * p.impressions;
  s.pagesWithImpressions += p.impressions > 0 ? 1 : 0;
  series.set(post.series, s);
}
// Every series with published posts appears, even with no impressions at all.
for (const post of posts.values()) if (!series.has(post.series)) series.set(post.series, { series: post.series, clicks: 0, impressions: 0, weighted: 0, pagesWithImpressions: 0 });

const previous = opt('--previous') ? JSON.parse(readFileSync(opt('--previous'), 'utf8')) : null;
const prevSeries = new Map((previous?.series ?? []).map((s) => [s.series, s]));
const seriesRows = [...series.values()]
  .map((s) => {
    const prev = prevSeries.get(s.series);
    return {
      series: s.series,
      posts: [...posts.values()].filter((p) => p.series === s.series).length,
      pagesWithImpressions: s.pagesWithImpressions,
      clicks: s.clicks,
      impressions: s.impressions,
      position: s.impressions ? s.weighted / s.impressions : 0,
      deltaClicks: prev ? s.clicks - prev.clicks : null,
      deltaImpressions: prev ? s.impressions - prev.impressions : null,
      // Review rule: a series without clicks for three months gets its title or angle reviewed.
      monthsWithoutClicks: s.clicks > 0 ? 0 : (prev?.monthsWithoutClicks ?? 0) + 1,
    };
  })
  .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);

const indexable = [...posts.values()].filter((p) => p.indexable);
const indexedPaths = tables.indexed ? new Set(tables.indexed.map((r) => pathOf(r[0]))) : null;
const notIndexed = indexedPaths ? indexable.filter((p) => !indexedPaths.has(`/${p.id}`)) : null;
const withoutImpressions = indexable.filter((p) => !(byPath.get(`/${p.id}`)?.impressions > 0));

const queries = (tables.queries ?? []).map((r) => ({ query: r[0], clicks: num(r[1]), impressions: num(r[2]), ctr: num(r[3]), position: num(r[4]) }));
// Opportunities: seen often, on page one or two, but rarely clicked.
const opportunities = queries
  .filter((q) => q.impressions >= 20 && q.position >= 4 && q.position <= 20 && q.ctr < 3)
  .sort((a, b) => b.impressions - a.impressions)
  .slice(0, 15);

const totals = pages.reduce((t, p) => ({ clicks: t.clicks + p.clicks, impressions: t.impressions + p.impressions }), { clicks: 0, impressions: 0 });
const summary = {
  month,
  totals,
  publishedPosts: posts.size,
  indexablePosts: indexable.length,
  indexedPosts: indexedPaths ? indexable.length - notIndexed.length : null,
  series: seriesRows,
};

// ---------- Markdown ----------
const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('es-ES');
const delta = (n) => (n === null ? '—' : n > 0 ? `+${n}` : String(n));
const md = [];
md.push(`# Search Console · ${month}`, '');
md.push(`Generado con \`.claude/scripts/search-console-report.mjs\`${previous ? ` y comparado con ${previous.month}` : ''}. La lectura y las acciones están al final.`, '');
md.push('## Resumen', '');
md.push('| Métrica | Valor |', '| --- | --- |');
md.push(`| Clics | ${totals.clicks} |`, `| Impresiones | ${totals.impressions} |`);
md.push(`| Posts publicados | ${posts.size} (${indexable.length} indexables: sin \`noindex\` ni \`canonicalPost\`) |`);
md.push(`| Posts indexados | ${indexedPaths ? `${summary.indexedPosts} de ${indexable.length}` : 'sin exportación de indexación'} |`);
md.push(`| Posts indexables sin impresiones | ${withoutImpressions.length} |`, '');
md.push('## Por serie', '');
md.push('| Serie | Posts | Con impresiones | Clics | Δ clics | Impresiones | Δ impr. | Posición media | Meses sin clics |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const s of seriesRows) {
  md.push(`| ${s.series} | ${s.posts} | ${s.pagesWithImpressions} | ${s.clicks} | ${delta(s.deltaClicks)} | ${s.impressions} | ${delta(s.deltaImpressions)} | ${s.impressions ? f1(s.position) : '—'} | ${s.monthsWithoutClicks >= 3 ? `**${s.monthsWithoutClicks}** ⚠️` : s.monthsWithoutClicks} |`);
}
md.push('', '## Posts con más clics', '', '| Post | Serie | Clics | Impresiones | Posición |', '| --- | --- | --- | --- | --- |');
for (const p of postRows.sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, 10)) {
  md.push(`| [${p.title}](${p.path}) | ${p.series} | ${p.clicks} | ${p.impressions} | ${f1(p.position)} |`);
}
if (queries.length) {
  md.push('', '## Consultas principales', '', '| Consulta | Clics | Impresiones | CTR | Posición |', '| --- | --- | --- | --- | --- |');
  for (const q of [...queries].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, 15)) {
    md.push(`| ${q.query} | ${q.clicks} | ${q.impressions} | ${f1(q.ctr)} % | ${f1(q.position)} |`);
  }
  md.push('', '## Oportunidades', '', 'Consultas con 20 impresiones o más, en posiciones 4 a 20 y con un CTR por debajo del 3 %: Google ya enseña el blog para ellas, pero casi nadie entra. Suelen mejorar con el título o la `description` (`/update-post`).', '');
  md.push(opportunities.length ? '| Consulta | Impresiones | CTR | Posición |\n| --- | --- | --- | --- |' : 'Ninguna este mes.');
  for (const q of opportunities) md.push(`| ${q.query} | ${q.impressions} | ${f1(q.ctr)} % | ${f1(q.position)} |`);
}
if (notIndexed?.length) {
  md.push('', '## Publicados sin indexar', '');
  for (const p of notIndexed) md.push(`- [${p.title}](/${p.id})`);
}
md.push('', '## Otras páginas', '', '| Página | Clics | Impresiones |', '| --- | --- | --- |');
for (const p of otherRows.sort((a, b) => b.impressions - a.impressions).slice(0, 10)) md.push(`| ${p.path} | ${p.clicks} | ${p.impressions} |`);
md.push('', '## Lectura y acciones', '', '<!-- La escribe /search-console-review a partir de las tablas de arriba. -->', '');

const out = opt('--out');
if (out) {
  writeFileSync(`${out}.md`, md.join('\n'));
  writeFileSync(`${out}.json`, `${JSON.stringify(summary, null, 2)}\n`);
  console.log(`Written ${out}.md and ${out}.json`);
} else {
  console.log(md.join('\n'));
}
