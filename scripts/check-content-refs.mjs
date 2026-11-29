// Checks that every post references ids that exist: `topic` in src/data/topics.yml,
// `series` in src/data/series.yml and `canonicalPost` in src/content/posts/.
//
// Why: Astro only logs "[ERROR] Invalid content reference" for a broken reference, and both
// `astro check` and `astro build` still exit 0, so CI would publish the post with a broken topic.
// Runs as part of `pnpm check`. Exits 1 and lists every broken reference.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';

const root = resolve(process.argv[2] ?? '.');
const postsDir = join(root, 'src', 'content', 'posts');

const idsOf = (file) => new Set(parse(readFileSync(join(root, 'src', 'data', file), 'utf8')).map((entry) => entry.id));
const postFiles = readdirSync(postsDir).filter((name) => /\.mdx?$/.test(name));

const known = {
  topic: { ids: idsOf('topics.yml'), where: 'src/data/topics.yml' },
  series: { ids: idsOf('series.yml'), where: 'src/data/series.yml' },
  canonicalPost: { ids: new Set(postFiles.map((name) => name.replace(/\.mdx?$/, ''))), where: 'src/content/posts/' },
};

const broken = [];
for (const name of postFiles) {
  const text = readFileSync(join(postsDir, name), 'utf8');
  const frontMatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  if (frontMatter === undefined) continue; // Astro's schema check reports a missing front matter.
  let data;
  try {
    data = parse(frontMatter) ?? {};
  } catch {
    continue; // Invalid YAML: also reported by Astro's schema check, with a better message.
  }
  for (const [field, { ids, where }] of Object.entries(known)) {
    const value = data[field];
    if (value !== undefined && !ids.has(String(value))) {
      broken.push(`src/content/posts/${name}: ${field} "${value}" does not exist in ${where}`);
    }
  }
}

if (broken.length > 0) {
  console.error(`Broken content references (${broken.length}):\n${broken.map((line) => `  ${line}`).join('\n')}`);
  process.exit(1);
}
console.log(`Content references OK (${postFiles.length} posts).`);
