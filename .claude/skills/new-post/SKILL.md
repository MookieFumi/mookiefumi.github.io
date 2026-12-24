---
name: new-post
description: Crea el esqueleto de un post nuevo del blog en src/content/posts con el nombre, el front matter y la estructura que exige el repo, y lo deja como borrador (published false). Úsala cuando Mookie pida empezar, crear o preparar un post.
argument-hint: "<tema o título provisional> [--serie <id>] [--fecha aaaa-mm-dd] [--mdx]"
disable-model-invocation: true
allowed-tools: Read, Glob, Grep, Write, Bash(ls:*), Bash(pnpm check)
---

# Nuevo post

Crea el borrador de un post a partir de `$ARGUMENTS`. Las reglas de fondo están en `README.md` (sección «Escribir un post») y en `docs/estrategia-editorial.md`. Si algo de aquí choca con ellos, mandan ellos.

## 1. Reúne el contexto

1. Lee `src/data/topics.yml` y `src/data/series.yml`. `topic` tiene que ser un `id` de topics y `series`, si la hay, un `id` de series. No inventes ids: si ninguno encaja, propón uno y para hasta que Mookie lo confirme, porque un tema nuevo también necesita CSS (ver README, «Temas»).
2. Si el post va en una serie, lista sus posts (`grep -l "^series: <id>$" src/content/posts/*`) y lee el front matter del último. Así sabes la fecha que toca y qué post enlazar.
3. Fecha: si no viene en los argumentos, usa la del último post programado de todo el blog más el ritmo de «Orden y ritmo» en `docs/estrategia-editorial.md`. Si el ritmo real de los últimos posts (`node .claude/scripts/posts-index.mjs | tail -15`) no coincide con el de la estrategia, dilo y pregunta cuál aplicar en lugar de elegir tú. Di qué fecha has elegido y por qué.

## 2. Nombre del fichero

`src/content/posts/aaaa-mm-dd-slug.md`, o `.mdx` solo si se pide `--mdx` o el post necesita un componente interactivo.

- El slug va en minúsculas, sin tildes ni eñes (`n` por `ñ`), con palabras separadas por guiones y sin palabras vacías («de», «la», «el») salvo que hagan falta para entenderlo.
- Comprueba con `ls` que no existe ya. El nombre será la URL pública y **no se podrá cambiar** una vez publicado.

## 3. Front matter

```yaml
---
title: "<problema o término que alguien buscaría, no solo el nombre de la herramienta>"
subtitle: <una línea que resume el post>
description: "<meta description escrita a mano, 140-160 caracteres, con la palabra clave al principio>"
date: aaaa-mm-dd
topic: <id de topics.yml>
series: <id de series.yml>   # quítalo si no va en serie
published: false
---
```

- Pon el `title` entre comillas si lleva `:`.
- `published: false` siempre: publicar es decisión de Mookie.
- No añadas `updated`, `canonicalPost`, `noindex` ni `lang` salvo que se pidan.

## 4. Cuerpo

- **No repitas el título como `# Título`**: el layout ya lo pinta. Las secciones van con `##`.
- Tamaño por defecto: una píldora de unas 800 palabras. Deja el esqueleto con comentarios HTML `<!-- ... -->` que digan qué va en cada sección, sin escribir el post salvo que se pida.
- Estructura mínima: una entrada que plantea el problema con un caso concreto, las secciones del contenido, una sección de cuándo no aplicarlo o de límites, y un cierre con el enlace al siguiente paso.
- Si es de una serie, enlaza en el texto al post anterior (`/aaaa-mm-dd-slug`, sin barra final). La caja de la serie y la navegación anterior/siguiente las genera `src/layouts/Post.astro`; no las escribas.
- Los bloques de código llevan siempre el lenguaje (`csharp`, `bash`, `json`…).
- Imágenes en `public/images/`, enlazadas con ruta absoluta. Para diagramas, usa la skill `diagram`.

## 5. Valida

Ejecuta `pnpm check`. Si falla por el front matter, corrígelo antes de terminar.

## 6. Informa

Termina con: la ruta del fichero, la URL local (`http://localhost:4321/<slug>`), la fecha y la serie elegidas y por qué, y lo que queda pendiente (escribir el texto, los diagramas, el borrador de LinkedIn en Typefully sin programar).
