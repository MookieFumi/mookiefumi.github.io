# Flujo de trabajo

Cómo se trabaja en este repo, de la idea de un post a su publicación, ahora que parte del trabajo lo hace Claude Code con skills, subagentes y hooks. El detalle de cada pieza está en [`claude-code.md`](claude-code.md); aquí va **cuándo** se usa cada una.

## Quién hace qué

| Pieza | Cuándo actúa | Quién la lanza |
| --- | --- | --- |
| Hook: proteger ficheros generados | Antes de cada edición | Automático |
| Hook: proteger posts publicados | Antes de cada comando de shell | Automático |
| Hook: validar al terminar el turno | Al final de cada turno que tocó `src/` | Automático |
| `/new-post` | Al empezar un post | Mookie |
| `/diagram` | Cuando un post necesita un diagrama | Mookie o Claude |
| `/publish-post` | Para publicar un borrador | Mookie |
| `/series-new` | Al empezar una serie | Mookie |
| `/update-post` | Para retocar un post ya publicado | Mookie |
| `/search-console-review` | La primera semana de cada mes | Mookie |
| `editorial-reviewer`, `fact-checker`, `code-sample-verifier` | Antes de publicar (los lanza `/publish-post`) o cuando se pida | Mookie o Claude, si se le pide |
| `seo-linker` | Al terminar un borrador, o para auditar el enlazado de una serie o un tema | Mookie o Claude, si se le pide |
| `series-continuity` | Al añadir un post a una serie o al cerrarla | Mookie o Claude, si se le pide |
| MCP Playwright | Para ver el resultado en un navegador | Claude, si se le pide |
| MCP context7 | Para consultar la documentación actual de una librería | Claude, con «usa context7» |
| CI (`check&build`) | En cada pull request a `main` | GitHub Actions |
| Dependabot | Los lunes a las 07:00 (y al momento para las alertas de seguridad) | GitHub |
| Deploy | En cada push a `main` | GitHub Actions |

Los hooks no se pueden «olvidar»: los ejecuta Claude Code, no el modelo. Las skills y los subagentes son instrucciones que hay que invocar.

## Primera vez en una máquina

1. Node.js 22.12 o superior y pnpm 10.28.0. Desde Node 25 ya no viene `corepack`, así que instala pnpm con `npm i -g pnpm@10.28.0`.
2. `pnpm install`.
3. Abre Claude Code en la raíz del repo. Te pedirá aprobar los servidores MCP de `.mcp.json` y los hooks de `.claude/settings.json`. Comprueba con `/mcp`, `/hooks`, `/agents` y `/` (que lista las skills) que aparece todo.
4. Lo personal (permisos, la API key de context7, desactivar hooks) va en `.claude/settings.local.json`, que no se sube.

## Ramas, commits y pull requests

- **Nunca se trabaja en `main`.** Cada cambio va en una rama y llega a `main` por pull request.
- **Nombre de la rama:** `<tipo>/<descripcion-corta>`, por ejemplo `feat/post-hybridcache`, `chore/update-dependencies-2026-11-29` o `ci/content-refs`. Las sesiones de Claude en la nube crean ramas `claude/...` por su cuenta.
- **Commits** con [Conventional Commits](https://www.conventionalcommits.org/es/), en inglés, con el porqué en el cuerpo:

  | Tipo | Para |
  | --- | --- |
  | `feat(posts)` | Posts nuevos o publicar borradores |
  | `fix(posts)` / `docs(posts)` | Corregir o retocar posts ya publicados |
  | `feat` / `fix` | Cambios en el sitio (layouts, componentes, estilos) |
  | `chore(deps)` | Dependencias |
  | `chore(claude)` | Skills, subagentes, hooks y MCP |
  | `ci` | Workflows y scripts de validación |
  | `docs` | README y `docs/` |

- **Pull request en inglés:** título, descripción y comentarios, igual que los commits, aunque los posts y `docs/` estén en español.
- **Pull request:** debe pasar el check `check&build` del CI, que ejecuta `pnpm check` (tipos, esquema y referencias), `pnpm build` y `scripts/check-links.mjs`.
- **Merge siempre con squash.** Cada PR queda como un commit en `main`, con el título del PR.
- Al fusionar, `deploy.yml` publica en GitHub Pages. Cloudflare sirve la caché y las redirecciones 301 (ver [`cloudflare.md`](cloudflare.md)).

## Escribir un post

1. **Elegir el tema** en [`estrategia-editorial.md`](estrategia-editorial.md): qué grupo toca, qué serie y qué fecha.
2. **Rama:** `feat/post-<slug-corto>`.
3. **Esqueleto:** `/new-post <tema> --serie <id>`. Crea el fichero con `published: false` y el front matter validado.
4. **Escribir.** Con `pnpm dev` levantado, el post se ve en `http://localhost:4321/<slug>`. Si hace falta, `/diagram <qué debe mostrar> --post <slug>`.
5. **Revisión visual:** «abre el post con Playwright en tema claro y oscuro y en ancho de móvil».
6. **Revisiones mientras escribes**, cuando quieras: `editorial-reviewer` (estilo y estrategia), `fact-checker` (datos y fuentes) y `code-sample-verifier` (que el C# compila y coincide con entry-hub).
7. **Validación:** el hook ejecuta `pnpm check` al final de cada turno que tocó `src/`. Antes del PR, ejecuta `pnpm build` y `node scripts/check-links.mjs`.
8. **PR** con `feat(posts): add post on <tema>`. Si el post sale más adelante, puede fusionarse con `published: false`.
9. **Publicar:** `/publish-post <slug>`. Pasa los tres revisores, para si hay bloqueantes, pide confirmación, cambia a `published: true`, valida, hace el commit y crea el borrador de LinkedIn en Typefully **sin programar**. Después: push, PR y merge con squash.
10. **Programar:** un post con `published: true` y una fecha futura no sale en el sitio hasta ese día. Lo decide `getPublishedPosts` (`src/lib/posts.ts`) con la fecha de hoy en España, y `deploy.yml` reconstruye el sitio cada día a las 06:00 UTC (07:00 u 08:00 en España). Así que se puede fusionar el `published: true` con antelación. Si hay que adelantar uno, se lanza `Deploy to GitHub Pages` a mano desde la pestaña Actions.

### Vista previa de borradores

Los posts con `published: false` (o con fecha futura, cuando se programan por fecha) se pueden leer en la web con el mismo diseño que uno publicado: `https://mookiefumi.com/preview/` es el índice de borradores y `/preview/<id-del-post>` cada uno. No hay enlaces hacia esas rutas, llevan `noindex`, están en `Disallow` de `robots.txt` y no entran en la portada, los listados, el sitemap ni el RSS. Cada página muestra el aviso «Borrador / vista previa». Los enlaces de un borrador a otros borradores no se comprueban en `check-links.mjs`.

### Lo que no se hace

- Renombrar o borrar un post publicado: su nombre es la URL. El hook lo bloquea; si de verdad hace falta, ver la sección de hooks de [`claude-code.md`](claude-code.md).
- Editar a mano `pnpm-lock.yaml`, `dist/`, `.astro/` o los SVG de `public/img/diagrams/`: se regeneran.
- Escribir `# Título` en el cuerpo de un post: lo pinta el layout.

## Cambios en el sitio

1. Rama `feat/...` o `fix/...`.
2. Para APIs de Astro, three.js o satori, pide a Claude que use context7: Astro cambia entre versiones mayores.
3. Comprueba el resultado con Playwright en los dos temas y en móvil.
4. `pnpm check` (el hook lo hace al final de cada turno), `pnpm build` y PR.

## Dependencias

Las dependencias se revisan **cada semana**, con `.github/dependabot.yml`:

- **Los lunes a las 07:00 (hora de Madrid)**, Dependabot abre como mucho un PR por ecosistema:
  - `chore(deps)`: todas las versiones menores y parches de npm, agrupadas en el grupo `minor-and-patch`.
  - `chore(deps)`: las versiones mayores de Astro (`astro` y `@astrojs/*`) juntas en el grupo `astro-major`, porque se actualizan a la vez.
  - `ci(deps)`: las GitHub Actions, también agrupadas.
  - Las demás versiones mayores llegan como PRs sueltos.
- **Las alertas de seguridad** no esperan al lunes: Dependabot las abre en cuanto se publica el aviso.
- **TypeScript 7 se ignora** (`ignore` en `dependabot.yml`) mientras las herramientas de Astro pidan `typescript@<7`. Cuando `@astrojs/check` lo soporte, quita esa regla.

**Revisar el PR semanal:**
1. Que el CI (`check&build`) esté en verde.
2. Lee la lista de versiones del PR. Si hay una mayor, lee su guía de actualización antes de fusionar (la de [Astro](https://docs.astro.build/en/upgrade-astro/) para el grupo `astro-major`).
3. Revisa el diff del lockfile: que solo cambie lo esperado.
4. Fusiona con squash. Si no se puede fusionar aún, deja un comentario con el motivo.

**A mano**, cuando haga falta algo que Dependabot no cubre (un `pnpm.overrides`, por ejemplo):
1. Rama `chore/update-dependencies-aaaa-mm-dd`.
2. `pnpm outdated`, luego `pnpm update` o `pnpm up --latest <paquete>`.
3. `pnpm check`, `pnpm build` y `node scripts/check-links.mjs`.
4. PR `chore(deps): …` con las versiones (antes → después). Si cubre PRs abiertos de Dependabot, ciérralos mencionándolo.

## Medición mensual

La primera semana de cada mes:
1. Descarga de Search Console las exportaciones del mes anterior: Rendimiento y, si se puede, Indexación. Déjalas en `.search-console/<aaaa-mm>/`, que no se sube.
2. `/search-console-review <aaaa-mm>`. Genera `docs/seo/<aaaa-mm>.md` con las tablas, la lectura y tres acciones, y hace su commit.
3. Las acciones de títulos y descripciones se aplican con `/update-post`. Las series en ⚠️ (tres meses sin clics) se revisan antes de escribir más posts de ellas.

## Mantener las automatizaciones

- **Si cambia una regla** del README o de la estrategia editorial, revisa la skill o el subagente que la aplica (`new-post`, `diagram`, `editorial-reviewer`). La tabla de [`claude-code.md`](claude-code.md) dice qué pieza vive en qué fichero.
- **Pieza nueva:** cada skill, subagente o hook va en su propio commit `chore(claude): …` y con su sección en `claude-code.md`: para qué sirve, cómo se usa, sus límites y con qué se probó.
- **Probar un hook** sin abrir Claude Code: pásale por stdin el JSON que recibiría (hay un ejemplo en `claude-code.md`).
- **Si un hook molesta** en un caso legítimo, no lo desactives a escondidas: ajusta la regla en su script y documenta el caso.
