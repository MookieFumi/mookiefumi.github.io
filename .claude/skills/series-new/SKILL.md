---
name: series-new
description: Crea una serie nueva del blog en src/data/series.yml con un id, un nombre y una descripción pensados para búsqueda, propone el plan de posts con sus fechas según el ritmo editorial y, si Mookie lo confirma, crea los borradores. Solo cuando Mookie lo pida.
argument-hint: "<tema de la serie> [--posts N] [--desde aaaa-mm-dd]"
disable-model-invocation: true
allowed-tools: Read, Glob, Grep, Edit, Write, Bash(ls:*), Bash(node .claude/scripts/posts-index.mjs:*), Bash(date:*), Bash(pnpm check), Bash(npx -y pnpm@10.28.0 check)
---

# Serie nueva

Crea la serie que describe `$ARGUMENTS`. Las series son la base de la estrategia: varios posts que se enlazan entre sí y una página `/series/<id>` que los reúne (ver «Idea central» y «Grupos propuestos» en `docs/estrategia-editorial.md`).

## 1. Contexto

1. Lee `docs/estrategia-editorial.md` y `src/data/series.yml`. Comprueba que la serie no existe ya ni se solapa con otra. Si se parece a una existente, propón **ampliar esa** en lugar de crear otra: explica el solape, incluye el plan de los posts que se añadirían (con el formato del paso 3) y, si hace falta, la `description` actualizada. Después para.
2. `node .claude/scripts/posts-index.mjs`: localiza los posts publicados del mismo tema que podrían enlazarse desde la serie, o que encajan en ella. **Los posts ya publicados no se mueven a una serie nueva sin preguntar**: cambiaría su caja de serie y su navegación.
3. `node .claude/scripts/posts-index.mjs | tail -15` (el índice sale ordenado por fecha) y `date +%F`: la última fecha programada del blog, la de hoy y el **ritmo real** de los últimos posts (cuántos días hay entre uno y otro).
4. **Series en curso:** una serie está en curso si tiene borradores, si su último post tiene fecha de hoy o posterior, o si su `description` promete más posts de los que tiene (por ejemplo, «los riesgos del OWASP API Security Top 10 uno a uno» con solo 3 escritos).

## 2. Propón la serie

- **`id`:** en minúsculas, con guiones y corto, porque va en la URL `/series/<id>` y en el front matter de cada post. En inglés o con términos técnicos si así se buscan (`ef-core`, `owasp-api`, `minimal-apis-dotnet`).
- **`name`:** el nombre que alguien buscaría, no un título creativo («OWASP API Security Top 10 en .NET»).
- **`description`:** de dos a tres frases. Es la meta description de `/series/<id>` y el texto de la tarjeta en `/series`. Di qué cubre y en qué orden, siguiendo el estilo de las que ya existen, y empieza por el concepto principal. Di también sobre qué código o ejemplo va (por ejemplo, «sobre el código de entry-hub»), pero **solo si Mookie lo ha dicho o la serie lo deja claro**; si no, pregunta en lugar de suponerlo.
- **Versiones:** si la serie va de una versión concreta (.NET 10, C# 14), comprueba si ya ha salido la siguiente y, en ese caso, propón un enfoque y un `id` que no caduquen.
- **Posición:** las series se muestran en el orden del fichero (`order` sale de la posición). Las nuevas van al final salvo que Mookie diga otra cosa.

## 3. Propón el plan de posts

Una tabla con 3 a 8 posts (o los `--posts N` que pidan):

| # | Fecha | Título provisional | Qué resuelve | Enlaza a |
| --- | --- | --- | --- | --- |

- **Ritmo:** usa el que fija «Orden y ritmo» de `docs/estrategia-editorial.md`. Si el ritmo real del calendario (paso 1.3) no coincide con él, **no elijas tú**: muestra los dos (por ejemplo, «la estrategia dice uno por semana y los últimos 15 posts salen cada 2 días») y pregunta cuál aplicar. Hasta que Mookie conteste, propón las fechas con el de la estrategia y dilo.
- **Fechas:** a partir de `--desde` o de la primera fecha libre tras el último post programado.
- **Intercalar:** por defecto, no intercales con una serie en curso (estrategia: «un grupo cada vez»). La excepción es la que dé la propia estrategia: por ejemplo, «Plataforma .NET encaja como posts cortos entre grupos». Si hay una serie en curso que aún no tiene sus posts escritos, pregunta si se espera a que termine o se intercala.
- **Títulos:** con el problema o el término que se busca, no solo con el nombre de la herramienta.
- **Orden:** de lo básico a lo avanzado. El primer post plantea el problema y el resto lo construyen.
- **Enlaza a:** el post anterior de la serie y, si viene a cuento, uno publicado de otra serie.

**Para aquí y pide confirmación** de la serie y del plan. Mookie puede cambiar títulos, orden o fechas.

## 4. Aplica lo confirmado

1. Añade la entrada a `src/data/series.yml` con el formato del fichero (`- id`, `name`, `description`).
2. Si Mookie lo pide, crea los borradores siguiendo las reglas de `.claude/skills/new-post/SKILL.md`: nombre del fichero, front matter con `series: <id>` y `published: false`, y el esqueleto con comentarios. Sin escribir el contenido.
3. Ejecuta `pnpm check`. La página `/series/<id>` no aparece hasta que haya al menos un post publicado (`src/pages/series/[id].astro`), así que añadir la serie antes de tiempo no rompe nada.
4. Si la serie corresponde a un grupo de la tabla «Grupos propuestos» de `docs/estrategia-editorial.md`, propón la actualización de esa fila, pero no la apliques sin confirmación: es el documento de estrategia de Mookie.

## 5. Informa

Termina con: la entrada añadida, los ficheros creados, el calendario final y lo que falta (escribir cada post, que tendrá sus revisores y `/publish-post`).
