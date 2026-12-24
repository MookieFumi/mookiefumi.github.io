---
name: publish-post
description: Publica un borrador del blog: pasa los revisores (editorial, datos y código), pide confirmación a Mookie, cambia a published true, valida el sitio, hace el commit y deja el borrador de LinkedIn en Typefully sin programar. Solo cuando Mookie lo pida.
argument-hint: "<slug o parte del título del post>"
disable-model-invocation: true
allowed-tools: Read, Glob, Grep, Edit, Agent, Bash(git status:*), Bash(git branch:*), Bash(git add:*), Bash(git commit:*), Bash(pnpm check), Bash(pnpm build), Bash(npx -y pnpm@10.28.0 check), Bash(npx -y pnpm@10.28.0 build), Bash(node scripts/check-links.mjs), Bash(date:*)
---

# Publicar un post

Publica el post que indique `$ARGUMENTS`. Publicar es irreversible en la práctica: la URL queda fija (ver el hook de posts publicados en `docs/claude-code.md`) y el RSS lo reparte en cuanto se despliega. Por eso esta skill **se detiene a pedir confirmación** antes de tocar nada.

## 1. Localiza el post y comprueba el punto de partida

1. Busca el post en `src/content/posts/` a partir de los argumentos. Si hay más de un candidato, pregunta cuál.
2. Tiene que tener `published: false`. Si ya está publicado, dilo y termina.
3. **Rama:** `git branch --show-current` no puede ser `main`. Si lo es, para y pide crear una rama (`feat/post-<slug-corto>`), como dice `docs/flujo-de-trabajo.md`.
4. **Fecha:** un post con `published: true` sale el día de su `date`, hora de España (`src/lib/posts.ts`; `deploy.yml` reconstruye el sitio cada día). Compara `date` con hoy (`date +%F`):
   - si `date` es futura, queda programado: no cambies la fecha salvo que Mookie quiera adelantarlo;
   - si es pasada, saldría por detrás de posts más nuevos en el RSS. Propón la fecha de hoy y recuerda el ritmo de `docs/estrategia-editorial.md` (un post por semana, el mismo día).

   La decisión es de Mookie.

## 2. Revisores

Lanza en paralelo con la herramienta Agent, pasándoles la ruta del post:

| Subagente | Cuándo |
| --- | --- |
| `editorial-reviewer` | Siempre |
| `fact-checker` | Siempre |
| `code-sample-verifier` | Si el post tiene bloques `csharp` |

Resume sus resultados en una sola lista con tres apartados:
- **Bloqueantes:** los bloqueantes de `editorial-reviewer`, los ❌ y ⚠️ de `fact-checker` y los ❌ y ⚠️ de `code-sample-verifier`.
- **Mejoras recomendadas**, en pocas líneas.
- **Todo bien:** lo que ha pasado sin problemas, en una línea.

Si hay bloqueantes, **para aquí**: propón las correcciones y no publiques. Mookie decide si se corrigen ahora o si alguno se acepta conscientemente.

## 3. Confirmación

Antes de pedir confirmación, pregunta si el post ya ha pasado por `/unslop`: es el último paso de todo post (`CLAUDE.md`). Si no, para hasta que pase.

Sin bloqueantes, o con los que Mookie haya aceptado explícitamente, muestra:
- la URL final, `https://mookiefumi.com/<slug>`;
- la fecha con la que sale;
- la serie y el post anterior y siguiente de esa serie.

Después, **pide confirmación explícita para publicar.** No sigas sin un «sí».

## 4. Publica y valida

1. Cambia `published: false` por `published: true`. Si Mookie aceptó otra fecha, cambia también `date`.
2. **Enlaces pendientes:** si `date` es futura, no los apliques todavía (la página aún no existe y fallaría `check-links.mjs`); deja las filas y avisa de que habrá que aplicarlas ese día. Si no, busca en `docs/enlaces-pendientes.md` las filas cuyo destino es este post. Para cada una, sustituye en el post de origen la «frase actual» por la «frase con enlace» y borra la fila del fichero. Si la frase de origen ya no está igual, no la fuerces: dilo y deja la fila. Estos cambios van en el mismo commit que la publicación.
3. Valida: `pnpm check`, `pnpm build` y `node scripts/check-links.mjs`. Si `pnpm` no está en el PATH, usa `npx -y pnpm@10.28.0`. Si algo falla, corrígelo o devuelve el post a `published: false` y explica por qué.
4. Haz el commit en la rama actual, solo con el post (y sus imágenes o diagramas si son nuevos), más los posts de origen y `docs/enlaces-pendientes.md` si se aplicaron enlaces pendientes:

   ```
   feat(posts): publish <slug>

   <una línea sobre de qué va el post y su serie>
   Reviewed with editorial-reviewer, fact-checker[, code-sample-verifier].
   ```

   No añadas líneas de coautoría ni referencias a Claude. **No hagas push ni abras ni fusiones PRs** salvo que Mookie lo pida: el post sale cuando el PR está en `main` y ha llegado su `date`.

## 5. Borrador de LinkedIn en Typefully

Con el MCP de Typefully:

1. Lista los social sets (`list_social_sets`) y usa el de Mookie con LinkedIn. Si hay más de uno, pregunta.
2. Crea un borrador (`create_draft`) **sin fecha ni programación**, como pide la estrategia editorial. El texto:
   - abre con el caso o el problema del post, no con «Nuevo post:»;
   - en 3 a 5 líneas, cuenta qué aprende quien lo lea;
   - lleva el enlace `https://mookiefumi.com/<slug>`;
   - va en español, con el mismo tono que el post y sin hashtags de relleno (dos como mucho).
3. Consulta `get_social_set_details`: si `publishing_quota.remaining` es 0, el borrador se crea igual, pero avisa de que no se podrá publicar hasta `resets_at`.
4. Si el MCP de Typefully no está disponible, deja el texto en la respuesta para copiarlo a mano.

## 6. Informa

Termina con: el commit creado, la URL que tendrá el post, el día en que saldrá, el enlace al borrador de Typefully y lo que falta para que salga (push, PR y merge con squash).
