#!/usr/bin/env node
// PreToolUse (Edit|Write|MultiEdit|NotebookEdit): impide editar a mano ficheros generados.
// Documentado en docs/claude-code.md, «Hooks».
//
// Salida 2 = bloquea la herramienta y el mensaje de stderr le llega a Claude.
import { relative, resolve } from 'node:path';

const PROTECTED = [
  { test: (p) => p === 'pnpm-lock.yaml', why: 'lo genera pnpm: cambia package.json y ejecuta `pnpm install` (o `pnpm update`).' },
  { test: (p) => p.startsWith('dist/'), why: 'es la salida de `pnpm build`: cambia la fuente en src/ o public/.' },
  { test: (p) => p.startsWith('.astro/'), why: 'son los tipos que genera Astro: se regeneran con `pnpm check` o `pnpm dev`.' },
  { test: (p) => p.startsWith('node_modules/'), why: 'son dependencias instaladas: no se parchean a mano.' },
  {
    test: (p) => /^public\/img\/diagrams\/.+-(light|dark)\.svg$/.test(p),
    why: 'los SVG de diagramas se generan: cambia la fuente en diagrams/ y regenera con `./diagrams/render.sh <nombre>` o el script de Python correspondiente (skill /diagram).',
  },
];

let input = '';
for await (const chunk of process.stdin) input += chunk;

let filePath;
try {
  const data = JSON.parse(input);
  filePath = data.tool_input?.file_path ?? data.tool_input?.notebook_path;
} catch {
  process.exit(0); // Entrada inesperada: no bloquees por un fallo del propio hook.
}
if (!filePath) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const rel = relative(root, resolve(root, filePath)).split('\\').join('/');
if (rel.startsWith('..')) process.exit(0); // Fuera del repo: no es asunto de este hook.

const rule = PROTECTED.find((r) => r.test(rel));
if (rule) {
  console.error(`Bloqueado: ${rel} no se edita a mano; ${rule.why}`);
  process.exit(2);
}
