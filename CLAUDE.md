# Guía para colaboradores y agentes de IA

> `CLAUDE.md` y `AGENTS.md` son idénticos: si cambias uno, cambia el otro.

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

## Idioma

- Los posts y `docs/` van en español.
- El código de los ejemplos, los identificadores, los nombres (proyectos, clases, ficheros, ramas) y los comentarios de los ficheros de código y de configuración van en inglés.
- Los commits y todo el contenido de los PRs (título, descripción, comentarios) van en inglés, sin referencias a Claude.
- Los PRs (título, descripción y comentarios) no mencionan a Claude, a otra IA ni nada similar: ni nombres, ni enlaces a sesiones, ni pies como «Generated with…». Solo se mantiene el bloque «Requested by» que añade la plataforma.

## Escribir posts

- Los posts viven en `src/content/posts/` (Astro + MDX). Antes de empezar, define el tono, la audiencia y la longitud, y respétalos.
- Usa ejemplos reales o casos de consulta, y quita el relleno.
- El último paso de todo post, `.md` o `.mdx`, es revisarlo con la skill `unslop` (`/unslop`).
- Fechas de los posts pendientes: al menos 2 días entre una y otra, sin solapes y siempre después de las ya existentes. No cambies nunca la fecha de un post publicado.
- Infografías propias: SVG claro y oscuro generado con un script en `diagrams/infographics/`. No copies infografías de terceros ni añadas pies de texto que no aporten.
- Al hablar de instancias de `DbContext`, di «instancia», no «contexto».

## Código de las demos

- Una clase por fichero y llaves siempre, también en `if` de una línea.
- Carpetas por funcionalidad, no por tipo técnico.
- Los proyectos de tests van siempre dentro de `src/`.

## Dependencias

- Evita los `overrides` y los pins de dependencias transitivas salvo que sean estrictamente necesarios, y explica el motivo en el PR.
