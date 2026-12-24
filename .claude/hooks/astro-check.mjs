#!/usr/bin/env node
// Valida tipos, front matter y referencias (lo mismo que `pnpm check`) al terminar un turno en el que se tocó código o contenido.
// Documentado en docs/claude-code.md, «Hooks».
//
//   node astro-check.mjs mark   PostToolUse (Edit|Write|MultiEdit): marca la sesión si el fichero cuenta.
//   node astro-check.mjs stop   Stop: si hay marca, ejecuta `astro check`; si falla, salida 2 para que Claude lo corrija.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

// Lo que puede romper `astro check`: código, contenido, datos y configuración.
const WATCHED = [/^src\//, /^astro\.config\.mjs$/, /^tsconfig\.json$/];
const MAX_OUTPUT_LINES = 40;
// Stderr is invisible on exit 0; systemMessage reaches the user.
const warn = (systemMessage) => console.log(JSON.stringify({ systemMessage }));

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

if (mode === 'stop') {
  if (!existsSync(marker)) process.exit(0);
  rmSync(marker, { force: true });

  // Se llama a Astro directamente: es lo que hace `pnpm check` y no depende de que pnpm esté en el PATH.
  const astro = join(root, 'node_modules', '.bin', 'astro');
  if (!existsSync(astro)) {
    warn('astro-check: falta node_modules/.bin/astro (¿`pnpm install`?). No se ha validado.');
    process.exit(0);
  }

  const result = spawnSync(astro, ['check'], { cwd: root, encoding: 'utf8', timeout: 170_000 });
  const problems = [];
  if (result.status !== 0) {
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim().split('\n');
    const omitted = output.length - MAX_OUTPUT_LINES;
    if (omitted > 0) output.splice(0, omitted, `(${omitted} líneas anteriores omitidas)`);
    if (result.error?.code === 'ETIMEDOUT') output.unshift('astro check no terminó en 170 s: validación incompleta.');
    problems.push(output.join('\n'));
  }
  // `astro check` y `astro build` solo registran como [ERROR] las referencias rotas (un `topic` o una
  // `series` que no existe) y terminan con código 0. Es el mismo script que ejecutan `pnpm check` y el CI.
  const refs = spawnSync(process.execPath, [join(root, 'scripts', 'check-content-refs.mjs')], { cwd: root, encoding: 'utf8' });
  if (refs.status !== 0) problems.push(`${refs.stdout ?? ''}${refs.stderr ?? ''}`.trim());
  if (problems.length === 0) process.exit(0);

  const tail = problems.join('\n');

  // Si este Stop ya viene de un bloqueo anterior, no vuelvas a bloquear: evita bucles infinitos.
  if (data.stop_hook_active) {
    warn(`astro check sigue fallando; revísalo a mano con \`pnpm check\`.\n${tail}`);
    process.exit(0);
  }

  console.error(`La validación (astro check y referencias de topic/series) falla tras los cambios de este turno. Corrígelo antes de terminar:\n${tail}`);
  process.exit(2);
}
