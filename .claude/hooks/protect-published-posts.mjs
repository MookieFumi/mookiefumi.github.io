#!/usr/bin/env node
// PreToolUse (Bash): impide renombrar, mover o borrar posts publicados.
// El nombre del fichero es la URL pública: cambiarlo rompe enlaces, RSS y posicionamiento.
// Documentado en docs/claude-code.md, «Hooks».
//
// Salida 2 = bloquea el comando y el mensaje de stderr le llega a Claude.
import { existsSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

const POSTS_DIR = 'src/content/posts/';
const POST_FILE = /^src\/content\/posts\/[^/]+\.mdx?$/;
// Órdenes que mueven o borran ficheros. `git mv` y `git rm` entran por `mv` y `rm`.
const DESTRUCTIVE = new Set(['mv', 'rm', 'unlink', 'shred']);

let input = '';
for await (const chunk of process.stdin) input += chunk;

let command, cwd;
try {
  const data = JSON.parse(input);
  command = data.tool_input?.command;
  cwd = data.cwd;
} catch {
  process.exit(0); // Entrada inesperada: no bloquees por un fallo del propio hook.
}
if (!command) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const base = cwd ?? root;
const toRepoPath = (token) => relative(root, resolve(base, token)).split('\\').join('/');

// Un post está publicado salvo que su front matter diga `published: false`
// (el esquema de src/content.config.ts usa `true` por defecto).
function isPublished(repoPath) {
  const text = readFileSync(resolve(root, repoPath), 'utf8');
  const frontMatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  return !/^published:\s*false\s*$/m.test(frontMatter);
}

const blocked = [];
// Trocea por separadores de órdenes y revisa cada una por separado.
for (const part of command.split(/&&|\|\||[;|\n]/)) {
  const tokens = part.trim().split(/\s+/).map((t) => t.replace(/^['"]|['"]$/g, ''));
  const verbIndex = tokens.findIndex((t) => DESTRUCTIVE.has(t));
  if (verbIndex === -1) continue;

  for (const token of tokens.slice(verbIndex + 1)) {
    if (token.startsWith('-')) continue;
    const repoPath = toRepoPath(token);
    // Comodines o el directorio entero: no se puede saber qué tocaría, así que se bloquea.
    if (/[*?[]/.test(token) && repoPath.startsWith(POSTS_DIR.slice(0, -1))) {
      blocked.push(`${token} (comodín sobre los posts)`);
    } else if (repoPath === POSTS_DIR.slice(0, -1)) {
      blocked.push(`${token} (el directorio de posts entero)`);
    } else if (POST_FILE.test(repoPath) && existsSync(resolve(root, repoPath)) && isPublished(repoPath)) {
      blocked.push(repoPath);
    }
  }
}

if (blocked.length > 0) {
  console.error(
    [
      `Bloqueado: el comando mueve o borra posts publicados: ${blocked.join(', ')}.`,
      'El nombre del fichero es la URL pública del post; cambiarlo rompe enlaces externos, el RSS y el posicionamiento.',
      'Si de verdad hay que cambiarlo, es decisión de Mookie y se hace a mano: añadir la redirección en `redirects` de astro.config.mjs',
      'y la regla 301 de Cloudflare (docs/cloudflare.md, sección «Redirecciones 301»).',
      'Para retirar un post sin romper su URL, pon `published: false` en su front matter.',
    ].join('\n'),
  );
  process.exit(2);
}
