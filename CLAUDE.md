# CLAUDE.md

Blog técnico de Mookie en español (Astro 7, pnpm, GitHub Pages detrás de Cloudflare). Lee antes de trabajar:

- `docs/flujo-de-trabajo.md`: ramas, commits, PRs, el proceso de un post y las dependencias.
- `docs/claude-code.md`: las skills, los subagentes, los hooks, los scripts y los MCP de este repo.
- `README.md`: reglas de los posts, diagramas y estructura.
- `docs/estrategia-editorial.md`: antes de proponer o escribir contenido.
- `docs/plan-claude-code.md`: el estado del trabajo de automatización y lo pendiente (decisiones de Mookie incluidas). Empieza por ahí si se retoma ese trabajo.

## Reglas

- No trabajes en `main`: crea una rama `<tipo>/<descripcion>`. Los commits siguen Conventional Commits, en inglés y con el porqué en el cuerpo. Los PRs se integran con squash.
- No fusiones PRs ni publiques (`published: true`) sin que Mookie lo pida.
- Los textos de los posts y de `docs/` van en español. En inglés van los mensajes de commit, los comentarios de los scripts y **todo el contenido de los PRs**: título, descripción y comentarios.
- Para validar: `pnpm check` (tipos, esquema y referencias de `topic`/`series`), `pnpm build` y `node scripts/check-links.mjs`. Si `pnpm` no está en el PATH, usa `npx -y pnpm@10.28.0`.
- Si un hook bloquea algo, no lo rodees: lee su mensaje y sigue la alternativa que propone.
- Para APIs de Astro y otras librerías del sitio, usa context7 antes de fiarte de lo que recuerdas.
