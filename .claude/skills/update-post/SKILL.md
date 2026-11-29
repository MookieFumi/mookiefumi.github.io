---
name: update-post
description: Actualiza un post ya publicado sin romper su URL. Audita los enlaces rotos o que redirigen, los enlaces internos absolutos, las versiones y APIs caducadas y el código; aplica los cambios que pida Mookie; decide si toca poner updated; valida y hace el commit. Solo cuando Mookie lo pida.
argument-hint: "<slug o parte del título> [-- qué cambiar]"
disable-model-invocation: true
allowed-tools: Read, Glob, Grep, Edit, Agent, Bash(node .claude/scripts/check-external-links.mjs:*), Bash(node .claude/scripts/posts-index.mjs:*), Bash(git branch:*), Bash(git status:*), Bash(git diff:*), Bash(git add:*), Bash(git commit:*), Bash(date:*), Bash(pnpm check), Bash(pnpm build), Bash(npx -y pnpm@10.28.0 check), Bash(npx -y pnpm@10.28.0 build), Bash(node scripts/check-links.mjs)
---

# Actualizar un post publicado

Actualiza el post de `$ARGUMENTS`. Un post publicado tiene URL, RSS y posición en Google, así que se puede cambiar su contenido, pero **nunca su nombre de fichero** (el hook de posts publicados lo bloquea).

## 1. Punto de partida

1. **Argumentos:** lo que va antes de ` -- ` identifica el post y lo que va después es el alcance (qué cambiar). Sin ` -- `, todo identifica el post. Si aun así no está claro, pregunta.
2. Localiza el post. Si es un borrador (`published: false`), no hace falta esta skill: edítalo directamente. Si tiene `noindex: true`, dilo: el arreglo vale para quien llega por enlaces, pero no mejora nada en Google.
3. `git branch --show-current` no puede ser `main`. Si lo es, para y pide una rama (`fix/post-<slug-corto>` o `docs/post-<slug-corto>`). Si es la rama de otro trabajo, dilo y pregunta si el cambio va ahí o en una rama propia.
4. Si hay alcance, eso es lo que se cambia. Si no, el alcance es la auditoría del paso 2 y Mookie elige qué se aplica.

## 2. Auditoría

1. **Enlaces:** `node .claude/scripts/check-external-links.mjs <post>`. Devuelve una línea por enlace con su tipo:
   - `broken` o `error`: busca el sustituto (la página nueva en el mismo sitio, o el Wayback Machine si ha desaparecido) y propónlo.
   - `redirect`: propón la URL final si es la misma página (no la de un login ni la portada genérica del sitio).
   - `absolute-internal`: un enlace a `https://mookiefumi.com/...` que debe ser relativo (`/slug`).
2. **Versiones y APIs:** lista las versiones, paquetes y APIs que menciona el post (por ejemplo, «.NET Core 1.1», `Xamarin.Forms`, `Startup.cs`) y comprueba su estado actual: vigente, obsoleta o sustituida (y por qué). Usa context7 y, para .NET, el MCP de Microsoft Learn si está disponible; si no, la documentación oficial en la web. Marca como «sin comprobar» lo que no hayas podido contrastar con una fuente.
3. **Código:** si el post tiene bloques `csharp` y el alcance o alguna propuesta de la auditoría toca el código, lanza `code-sample-verifier`. Si el post es de una tecnología retirada (Xamarin, .NET Core 1.x), no tiene sentido compilarlo: dilo.
4. **Datos:** si el alcance o alguna propuesta toca cifras, fechas o citas, lanza `fact-checker` solo sobre eso.

Presenta la auditoría como una lista: el hallazgo, la línea, la propuesta y si entra en el alcance. **Para y pide qué se aplica**, salvo que el alcance lo dijeran ya los argumentos.

## 3. Aplica

- **Cambios mínimos:** corrige lo que entra en el alcance, sin reescribir el resto del post ni cambiar su voz.
- **Posts de tecnología retirada:** no se reescriben. Se añade un aviso al principio del cuerpo con este formato, y solo con el visto bueno de Mookie:

  ```markdown
  > **Nota (aaaa-mm-dd):** este post es de <año> y trata <tecnología>, que <estado: está retirada desde X / se sustituyó por Y>. Para <lo equivalente hoy>, consulta [<título>](<enlace>).
  ```

- **El título:** se puede mejorar (no cambia la URL), pero dilo explícitamente porque cambia cómo sale en Google y en el RSS.
- **`updated`:** ponlo con la fecha de hoy (`date +%F`) **solo si cambia el contenido**: una explicación, código, datos o el aviso de obsolescencia. **No** lo pongas por enlaces arreglados, erratas o formato. `updated` va al sitemap (`lastmod`) y a los datos estructurados (`dateModified`), y usarlo para cambios cosméticos le quita valor.

## 4. Valida y haz el commit

1. `pnpm check`, `pnpm build` y `node scripts/check-links.mjs`. Si `pnpm` no está en el PATH, usa `npx -y pnpm@10.28.0`.
2. Un commit con el tipo de `docs/flujo-de-trabajo.md`:
   - `fix(posts): …` para errores (datos, código o enlaces rotos);
   - `docs(posts): …` para ampliaciones, avisos y mejoras.

   En el cuerpo, qué se ha cambiado, por qué, y si se ha puesto `updated`. No hagas push.

## 5. Informa

Termina con: los cambios aplicados, los que se han quedado fuera y por qué, si se ha puesto `updated`, y el commit.
