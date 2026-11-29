# Plan de automatizaciones

Hoja de ruta de lo que falta por automatizar con Claude Code. Cada punto se hace como el resto del repo: su rama, un commit `chore(claude): …` por pieza, su sección en [`claude-code.md`](claude-code.md) y su PR con squash. Cuando un punto se termine, márcalo con el número del PR.

Orden: primero lo que evita errores publicados (datos y código), después series y SEO, luego mantenimiento y, al final, la voz y el tono para que los posts no suenen a IA. La última fase va al final a propósito: se apoya en el corpus de posts revisados que dejan las anteriores.

## Estado (2026-11-29)

**Fases 1, 2 y 3 terminadas.** Llegaron a `main` en un único PR desde la rama `chore/claude-code-automations`, que también trajo la actualización de dependencias del PR #97 (cerrado). El detalle de cada pieza, con su prueba, está en [`claude-code.md`](claude-code.md), y el porqué de cada cambio, en los commits de esa rama, que siguen visibles en el PR aunque se fusionara con squash.

**Para retomar:** crea una rama nueva desde `main` (por ejemplo, `chore/claude-code-fase-4`) y empieza por lo pendiente de abajo, en este orden. Marca cada casilla en el mismo commit que la resuelve.

### Decisiones pendientes de Mookie

| | Decisión | Contexto |
| --- | --- | --- |
| ☐ | **Ritmo de publicación** | `estrategia-editorial.md` dice «un post por semana, siempre el mismo día», pero desde septiembre de 2026 el calendario publica cada 2 días (51 de 64 intervalos) y el día de la semana va rotando. Hay dos opciones: mantener la estrategia y reorganizar las fechas de la cola (por ejemplo, OWASP los martes 5, 12 y 19 de enero), o actualizar «Orden y ritmo» a cada 2 días. Mientras tanto, `/new-post`, `/series-new` y `series-continuity` no eligen: muestran los dos ritmos y preguntan. |
| ☐ | **Mejoras menores de la serie OWASP** | `series-continuity` propuso tres que no se aplicaron: llamar «handler de autorización» al `AuthorizationHandler` en el post 1, fijar «Broken Authentication (API2)» como nombre principal y decir una vez qué versión de .NET usa entry-hub. |
| ☐ | **Borrar la rama remota de #97** | `chore/update-dependencies-2026-11-29` sigue en GitHub. Su commit ya está en esta rama y el PR #97 está cerrado. |

### Tareas sueltas

| | Tarea | Contexto |
| --- | --- | --- |
| ☐ | Verificar Search Console para `mookiefumi.com` | Ya estaba pendiente en la estrategia. Sin ella no hay datos para `/search-console-review`. |
| ☐ | Aplicar los enlaces de entrada al post de Broken Authentication | Están en [`enlaces-pendientes.md`](enlaces-pendientes.md). Los aplica `/publish-post` el día que se publique. |
| ☐ | Primera publicación real con `/publish-post` | No se ha podido probar de punta a punta sin publicar. Revisa cada paso la primera vez. |
| ☐ | Instalar pnpm en esta máquina | `npm i -g pnpm@10.28.0` (Node 26 ya no trae corepack). Mientras tanto, `npx -y pnpm@10.28.0`. |

## Fase 0. Cerrar lo empezado

| | Tarea | Hecho cuando |
| --- | --- | --- |
| ☑ | PR de `chore/claude-code-automations`, que lo reúne todo (incluidas las dependencias que iban en #97, ya cerrado) | CI en verde y squash en `main` |
| ☐ | Probar los hooks en una sesión real: editar `pnpm-lock.yaml`, `git mv` de un post publicado y un `topic` inexistente | Los tres se bloquean con su mensaje |

## Fase 1. Que no se publique nada falso

| | Pieza | Tipo | Qué hace | Hecho cuando |
| --- | --- | --- | --- | --- |
| ☑ | `fact-checker` | Subagente (Read, Grep, WebSearch, WebFetch) | Verifica cada cifra, fecha, cita y versión del post contra su fuente enlazada, y marca lo que no tiene fuente o no cuadra | Detecta un dato alterado a propósito en un post de prueba |
| ☑ | `code-sample-verifier` | Subagente (Read, Bash) | Extrae los bloques `csharp` y los compila en un proyecto temporal o contra `entry-hub`, y avisa de APIs obsoletas | Un post con un error de compilación provocado lo detecta |
| ☑ | `/publish-post` | Skill, solo la invocas tú | Lista de comprobación (editorial-reviewer y fact-checker pasados), `published: true`, check, build y links, y el borrador de LinkedIn en Typefully sin programar | Publicar un post es un solo comando y no programa nada |
| ☑ | Dependencias al día y revisión semanal | `chore(deps)` + `.github/dependabot.yml` | Trae a esta rama la actualización de #97 (`sharp` y `@types/react`) y configura Dependabot semanal (los lunes), agrupado por ecosistema, con TypeScript 7 ignorado | Los lunes llega como mucho un PR por ecosistema |

## Fase 2. Series y SEO

| | Pieza | Tipo | Qué hace |
| --- | --- | --- | --- |
| ☑ | `seo-linker` | Subagente | Propone enlaces internos del post nuevo a los publicados y de los antiguos al nuevo |
| ☑ | `/series-new` | Skill | Crea la serie en `series.yml` con su descripción orientada a búsqueda y el plan de posts y fechas |
| ☑ | `series-continuity` | Subagente | Revisa una serie entera: orden, solapes y que cada post anuncie y cumpla el siguiente |
| ☑ | `/update-post` | Skill | Al retocar un post antiguo, añade `updated:` y revisa las versiones y los enlaces caducados |

## Fase 3. Mantenimiento

| | Pieza | Tipo | Qué hace |
| --- | --- | --- | --- |
| ☑ | `/search-console-review` | Skill | El informe mensual de la sección «Qué se mide» de la estrategia: indexadas frente a publicadas, consultas y series |

## Fase 4. Voz y tono: que no suene a IA

| | Pieza | Tipo | Qué hace |
| --- | --- | --- | --- |
| ☐ | Corpus de correcciones | `docs/voz/` | Pares «texto propuesto → texto de Mookie» sacados de las revisiones de las fases anteriores. Es la base de todo lo demás de esta fase |
| ☐ | `voz-mookie` | Skill, solo la carga Claude | Guía de estilo derivada de los posts publicados y del corpus: arranque con un caso real, segunda persona, longitud de las frases, cierres y palabras vetadas. Se carga al escribir, en lugar de corregir después |
| ☐ | `scripts/lint-prosa.mjs` | Script, sin LLM | Detecta muletillas («crucial», «robusto», «en resumen», «no es solo… es…»), tríadas, exceso de negritas y párrafos largos |
| ☐ | Hook de prosa | Hook `PostToolUse` sobre los posts | Ejecuta `lint-prosa` y avisa sin bloquear |
| ☐ | Hook de publicación | Hook `PreToolUse` | Pide confirmación al cambiar a `published: true` si el post no ha pasado por `editorial-reviewer` |
