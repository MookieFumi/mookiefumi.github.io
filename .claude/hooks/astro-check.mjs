#!/usr/bin/env node
// Valida tipos y front matter con `astro check` al terminar un turno en el que se tocó código o contenido.
// Documentado en docs/claude-code.md, «Hooks».
//
//   node astro-check.mjs mark   PostToolUse (Edit|Write|MultiEdit): marca la sesión si el fichero cuenta.
//   node astro-check.mjs stop   Stop: si hay marca, ejecuta `astro check`; si falla, salida 2 para que Claude lo corrija.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

// Lo que puede romper `astro check`: código, contenido, datos y configuración.
const WATCHED = [/^src\//, /^astro\.config\.mjs$/, /^tsconfig\.json$/];
const MAX_OUTPUT_LINES = 40;

const mode = process.argv[2];
let input = '';
for await (const chunk of process.stdin) input += chunk;

let data;
try {
  data = JSON.parse(input);
} catch {
  process.exit(0); // Entrada inesperada: no bloquees por un fallo del propio hook.
}

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const markerDir = join(tmpdir(), 'claude-astro-check');
const marker = join(markerDir, `${(data.session_id ?? 'unknown').replace(/[^\w-]/g, '')}.pending`);

if (mode === 'mark') {
  const filePath = data.tool_input?.file_path;
  if (!filePath) process.exit(0);
  const rel = relative(root, resolve(root, filePath)).split('\\').join('/');
  if (WATCHED.some((re) => re.test(rel))) {
    mkdirSync(markerDir, { recursive: true });
    writeFileSync(marker, rel);
  }
  process.exit(0);
}

// Devuelve una línea por cada post cuyo `topic` o `series` no está en src/data/*.yml.
function brokenReferences() {
  const ids = (file) =>
    new Set(
      [...readFileSync(join(root, 'src', 'data', file), 'utf8').matchAll(/^- id:\s*["']?([\w-]+)["']?\s*$/gm)].map(
        (m) => m[1],
      ),
    );
  const known = { topic: ids('topics.yml'), series: ids('series.yml') };
  const postsDir = join(root, 'src', 'content', 'posts');
  const broken = [];
  for (const name of readdirSync(postsDir).filter((f) => /\.mdx?$/.test(f))) {
    const text = readFileSync(join(postsDir, name), 'utf8');
    const frontMatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    for (const field of ['topic', 'series']) {
      const value = frontMatter.match(new RegExp(`^${field}:\\s*["']?([^"'\\s#]+)`, 'm'))?.[1];
      if (value && !known[field].has(value)) {
        broken.push(`src/content/posts/${name}: ${field} «${value}» no existe en src/data/${field === 'topic' ? 'topics' : 'series'}.yml`);
      }
    }
  }
  return broken;
}

if (mode === 'stop') {
  if (!existsSync(marker)) process.exit(0);
  rmSync(marker, { force: true });

  // Se llama a Astro directamente: es lo que hace `pnpm check` y no depende de que pnpm esté en el PATH.
  const astro = join(root, 'node_modules', '.bin', 'astro');
  if (!existsSync(astro)) {
    console.error('astro-check: falta node_modules/.bin/astro (¿`pnpm install`?). No se ha validado.');
    process.exit(0);
  }

  const result = spawnSync(astro, ['check'], { cwd: root, encoding: 'utf8', timeout: 170_000 });
  const problems = [];
  if (result.status !== 0) {
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim().split('\n');
    problems.push(output.slice(-MAX_OUTPUT_LINES).join('\n'));
  }
  // `astro check` y `astro build` solo registran como [ERROR] las referencias rotas (un `topic` o una
  // `series` que no existe), pero terminan con código 0. Esta comprobación cubre ese hueco.
  problems.push(...brokenReferences());
  if (problems.length === 0) process.exit(0);

  const tail = problems.join('\n');

  // Si este Stop ya viene de un bloqueo anterior, no vuelvas a bloquear: evita bucles infinitos.
  if (data.stop_hook_active) {
    console.error(`astro check sigue fallando; revísalo a mano con \`pnpm check\`.\n${tail}`);
    process.exit(0);
  }

  console.error(`La validación (astro check y referencias de topic/series) falla tras los cambios de este turno. Corrígelo antes de terminar:\n${tail}`);
  process.exit(2);
}
