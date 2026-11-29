#!/usr/bin/env node
// Extracts the fenced code blocks of a post into numbered files, for the code-sample-verifier subagent.
//
// Usage: node .claude/scripts/extract-code-blocks.mjs <post.md> <out-dir> [language=csharp]
// Writes <out-dir>/NN-L<line>.<ext> (NN = block number, line = first code line in the post)
// and prints a JSON index: [{ n, line, lang, file, lines }].
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [post, outDir, wanted = 'csharp'] = process.argv.slice(2);
if (!post || !outDir) {
  console.error('Usage: extract-code-blocks.mjs <post.md> <out-dir> [language|all]');
  process.exit(1);
}

const EXT = { csharp: 'cs', cs: 'cs', json: 'json', xml: 'xml', bash: 'sh', powershell: 'ps1', yaml: 'yml', http: 'http' };
const lines = readFileSync(post, 'utf8').split(/\r?\n/);
mkdirSync(outDir, { recursive: true });

const blocks = [];
let open = null;
lines.forEach((text, i) => {
  // Fences may be indented (inside lists) and use ``` or ~~~ with 3 or more characters.
  const fence = text.match(/^\s*(`{3,}|~{3,})\s*([\w#+-]*)/);
  if (!open && fence) {
    open = { marker: fence[1], lang: fence[2].toLowerCase(), start: i + 2, body: [] };
  } else if (open && text.trim().startsWith(open.marker) && text.trim().replace(/[`~]/g, '') === '') {
    if (wanted === 'all' || open.lang === wanted) blocks.push(open);
    open = null;
  } else if (open) {
    open.body.push(text);
  }
});

const index = blocks.map((block, k) => {
  const n = String(k + 1).padStart(2, '0');
  const file = join(outDir, `${n}-L${block.start}.${EXT[block.lang] ?? 'txt'}`);
  writeFileSync(file, `${block.body.join('\n')}\n`);
  return { n: k + 1, line: block.start, lang: block.lang, file, lines: block.body.length };
});
console.log(JSON.stringify(index, null, 2));
