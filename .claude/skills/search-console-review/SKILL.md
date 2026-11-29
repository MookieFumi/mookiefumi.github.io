---
name: search-console-review
description: Informe mensual de Search Console del blog, la sección «Qué se mide» de la estrategia editorial. A partir de las exportaciones CSV de Search Console, calcula indexados frente a publicados, clics e impresiones por serie y su evolución, las consultas y las oportunidades; propone acciones y guarda el informe en docs/seo/. Solo cuando Mookie lo pida.
argument-hint: "[aaaa-mm]"
disable-model-invocation: true
allowed-tools: Read, Glob, Grep, Write, Edit, Bash(ls:*), Bash(mkdir -p docs/seo), Bash(unzip:*), Bash(date:*), Bash(node .claude/scripts/search-console-report.mjs:*), Bash(node .claude/scripts/posts-index.mjs:*), Bash(git add:*), Bash(git commit:*), Bash(git branch:*)
---

# Informe mensual de Search Console

Hace el informe del mes `$ARGUMENTS` (`aaaa-mm`; por defecto, el mes anterior al de hoy). Es la medición que pide «Qué se mide» en `docs/estrategia-editorial.md`: páginas indexadas frente a publicadas, consultas con impresiones y qué serie tiene más clics. Y su regla: **si una serie no mueve nada en tres meses, se revisa su título o su enfoque antes de escribir más posts de ella.**

No hay conexión directa con Search Console: se trabaja con las exportaciones CSV que descarga Mookie. Los CSV no se versionan (`.search-console/` está en `.gitignore`); el informe sí.

## 1. Las exportaciones

Busca los CSV en `.search-console/<aaaa-mm>/`. Si hay un `.zip`, descomprímelo ahí mismo con `unzip`. Si no hay nada, **para** y explica a Mookie qué descargar:

1. **Rendimiento:** Search Console → Rendimiento → Resultados de búsqueda → fecha «Personalizado» con el mes completo → Exportar → «Descargar CSV». Es un `.zip` con varias tablas; el script usa las de páginas y consultas.
2. **Indexación** (opcional, pero sin ella no hay «indexados frente a publicados»): Indexación → Páginas → «Ver datos sobre las páginas indexadas» → Exportar → CSV.
3. Déjalo todo en `.search-console/<aaaa-mm>/`, sin cambiar los nombres de los ficheros.

Si Search Console aún no está verificado para `mookiefumi.com` (la estrategia lo tenía pendiente), no habrá datos: dilo y termina.

## 2. Genera las tablas

```bash
mkdir -p docs/seo
node .claude/scripts/search-console-report.mjs .search-console/<aaaa-mm> --month <aaaa-mm> \
  [--previous docs/seo/<mes-anterior>.json] --out docs/seo/<aaaa-mm>
```

- Pasa `--previous` si existe el JSON del mes anterior: con él salen las variaciones por serie y el contador de **meses sin clics**, que sigue sumando de un mes a otro.
- El script escribe `docs/seo/<aaaa-mm>.md` (las tablas) y `docs/seo/<aaaa-mm>.json` (el resumen que leerá el mes siguiente). Lee los CSV en inglés o en español, cruza las URLs con los posts publicados del repo y deja fuera de los indexables los posts con `noindex` o `canonicalPost`.
- Si el script no encuentra la tabla de páginas, la exportación no es la correcta: vuelve al paso 1.

## 3. Escribe «Lectura y acciones»

Sustituye el comentario de la sección final del `.md` por tu análisis. Sin repetir las tablas: qué significan y qué hacer.

- **Series:**
  - las que tienen `Meses sin clics` ≥ 3 (⚠️): la estrategia manda revisar su título o su enfoque **antes** de escribir más posts de ellas. Propón un título o un enfoque concretos y si conviene pausar los borradores de esa serie (`node .claude/scripts/posts-index.mjs --series <id>`);
  - las que más crecen o caen, y una explicación plausible (posts nuevos, estacionalidad), sin inventar causas.
- **Indexación:** si hay publicados sin indexar, cuántos son recientes (Google tarda) y cuántos llevan meses. Para los antiguos, propón revisarlos en Search Console con «Inspección de URLs».
- **Oportunidades:** para cada consulta de la tabla, el post que debería ganarla y el cambio de título o de `description` que la acercaría. Esos cambios se aplican con `/update-post`.
- **Contenido:** consultas con impresiones que ningún post responde bien son ideas para `docs/estrategia-editorial.md`. Propónlas, pero no edites la estrategia sin confirmación.
- Termina con **tres acciones como máximo** para el mes siguiente, ordenadas por impacto.

## 4. Guarda

Haz un commit con el `.md` y el `.json` del mes, en la rama actual (si es `main`, pide una rama `docs/seo-<aaaa-mm>`):

```
docs(seo): add Search Console report for <aaaa-mm>
```

En el cuerpo, las tres acciones. No hagas push.

## 5. Informa

Termina con un resumen de cinco líneas: clics e impresiones totales (y su variación si hay mes anterior), la serie que más mueve, las series en ⚠️, los indexados frente a los publicados y las tres acciones.
