#!/usr/bin/env node
// Checks the links of one post: external links (status and final URL after redirects) and
// internal links written as absolute URLs to this site, which should be relative (/slug).
//
// Usage: node .claude/scripts/check-external-links.mjs <post.md>
// Prints one tab-separated line per link: line, kind, status, url, final url (if redirected).
// kinds: ok | redirect | broken | error | absolute-internal. Exits 0 always: it reports, it does not judge.
import { readFileSync } from 'node:fs';

const post = process.argv[2];
if (!post) {
  console.error('Usage: check-external-links.mjs <post.md>');
  process.exit(1);
}

const SITE = /^https?:\/\/(www\.)?mookiefumi\.com(\/|$)/i;
const lines = readFileSync(post, 'utf8').split(/\r?\n/);
const links = [];
let inCode = false;
lines.forEach((text, i) => {
  if (/^\s*(`{3,}|~{3,})/.test(text)) inCode = !inCode;
  if (inCode) return;
  for (const m of text.matchAll(/\]\((https?:\/\/[^)\s]+)\)|(?:href|src)="(https?:\/\/[^"]+)"/g)) {
    links.push({ line: i + 1, url: m[1] ?? m[2] });
  }
});

async function check(url) {
  const opts = { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (link check)' } };
  let res = await fetch(url, { ...opts, method: 'HEAD' }).catch(() => null);
  // Some servers reject HEAD: retry with GET.
  if (!res || res.status === 405 || res.status === 403 || res.status >= 500) res = await fetch(url, { ...opts, method: 'GET' });
  return res;
}

// Redirects that keep the same page are not worth reporting: a locale segment added by the
// site (learn.microsoft.com/x -> /en-us/x, which the blog avoids on purpose), a dropped
// #fragment (servers never see it) or a trailing slash.
const samePage = (u) =>
  u
    .replace(/#.*$/, '')
    .replace(/^(https?:\/\/[^/]+)\/[a-z]{2}-[a-z]{2}(?=\/)/i, '$1')
    .replace(/\/$/, '')
    .toLowerCase();

const seen = new Map();
for (const { line, url } of links) {
  if (SITE.test(url)) {
    console.log([line, 'absolute-internal', '-', url, url.replace(SITE, '/')].join('\t'));
    continue;
  }
  if (!seen.has(url)) {
    seen.set(
      url,
      check(url).then(
        (res) => ({ status: res.status, final: res.url }),
        (err) => ({ status: 'error', final: err.cause?.code ?? err.name }),
      ),
    );
  }
  const { status, final } = await seen.get(url);
  const kind =
    status === 'error' ? 'error' : status >= 400 ? 'broken' : final && samePage(final) !== samePage(url) ? 'redirect' : 'ok';
  console.log([line, kind, status, url, kind === 'redirect' || kind === 'error' ? final : ''].join('\t'));
}
