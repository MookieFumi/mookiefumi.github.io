#!/usr/bin/env node
// Compact index of the blog posts for the seo-linker and series-continuity subagents.
//
// Usage: node .claude/scripts/posts-index.mjs [--series <id>] [--topic <id>] [--json]
// For each post: id, date, published, visible, lang, topic, series, title, subtitle/description,
// headings (##), outbound internal links and inbound count. Default output is one
// tab-separated line per post; --json prints the full objects.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};
const root = resolve('.');
const postsDir = join(root, 'src', 'content', 'posts');

const posts = readdirSync(postsDir)
  .filter((name) => /\.mdx?$/.test(name))
  .map((name) => {
    const text = readFileSync(join(postsDir, name), 'utf8');
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    const data = match ? parse(match[1]) ?? {} : {};
    const body = match ? match[2] : text;
    const prose = body.replace(/^\s*(`{3,}|~{3,})[\s\S]*?^\s*\1\s*$/gm, ''); // Drop code blocks.
    const outbound = [...new Set([...prose.matchAll(/\]\(\/(\d{4}-\d{2}-\d{2}-[\w-]+)(?:#[\w-]*)?\)/g)].map((m) => m[1]))];
    return {
      id: name.replace(/\.mdx?$/, ''),
      date: data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date ?? ''),
      published: data.published !== false,
      lang: data.lang ?? 'es',
      topic: data.topic ?? '',
      series: data.series ?? '',
      canonicalPost: data.canonicalPost ?? '',
      title: data.title ?? '',
      summary: data.description ?? data.subtitle ?? '',
      headings: [...prose.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim()),
      words: prose.split(/\s+/).filter(Boolean).length,
      outbound,
    };
  });

// Visible means on the site today (same rule as src/lib/posts.ts).
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
for (const post of posts) post.visible = post.published && post.date <= today;

const inbound = new Map();
for (const post of posts) for (const target of post.outbound) inbound.set(target, (inbound.get(target) ?? 0) + 1);
for (const post of posts) post.inbound = inbound.get(post.id) ?? 0;

let selected = posts.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
if (flag('--series')) selected = selected.filter((p) => p.series === flag('--series'));
if (flag('--topic')) selected = selected.filter((p) => p.topic === flag('--topic'));

if (args.includes('--json')) {
  console.log(JSON.stringify(selected, null, 2));
} else {
  console.log(['id', 'pub', 'vis', 'lang', 'topic', 'series', 'in', 'out', 'words', 'title', 'summary'].join('\t'));
  for (const p of selected) {
    console.log(
      [p.id, p.published ? 'y' : 'n', p.visible ? 'y' : 'n', p.lang, p.topic, p.series || '-', p.inbound, p.outbound.length, p.words, p.title, p.summary]
        .join('\t')
        .replace(/\n/g, ' '),
    );
  }
}
