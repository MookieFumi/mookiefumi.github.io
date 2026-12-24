# Automatizaciones de Claude Code

Qué hay configurado para trabajar en este repo con Claude Code, por qué existe cada pieza y cómo se usa. Para saber en qué momento del trabajo se usa cada pieza, ver [`flujo-de-trabajo.md`](flujo-de-trabajo.md). Lo que falta por hacer está en [`plan-claude-code.md`](plan-claude-code.md). Cada sección corresponde a un commit de la rama `chore/claude-code-automations`, así que `git log -- <fichero>` lleva al motivo original.

| Pieza | Tipo | Fichero |
| --- | --- | --- |
| Instrucciones del repo | Memoria del proyecto | `CLAUDE.md` |
| Playwright | Servidor MCP | `.mcp.json` |
| context7 | Servidor MCP | `.mcp.json` |
| `/new-post` | Skill | `.claude/skills/new-post/SKILL.md` |
| `/diagram` | Skill | `.claude/skills/diagram/SKILL.md` |
| `/publish-post` | Skill | `.claude/skills/publish-post/SKILL.md` |
| `/series-new` | Skill | `.claude/skills/series-new/SKILL.md` |
| `/search-console-review` | Skill + script | `.claude/skills/search-console-review/SKILL.md`, `.claude/scripts/search-console-report.mjs` |
| `/update-post` | Skill + script | `.claude/skills/update-post/SKILL.md`, `.claude/scripts/check-external-links.mjs` |
| Proteger ficheros generados | Hook `PreToolUse` | `.claude/hooks/protect-generated.mjs` |
| Proteger posts publicados | Hook `PreToolUse` | `.claude/hooks/protect-published-posts.mjs` |
| Validar al terminar el turno | Hooks `PostToolUse` + `Stop` | `.claude/hooks/astro-check.mjs` |
| `editorial-reviewer` | Subagente | `.claude/agents/editorial-reviewer.md` |
| `fact-checker` | Subagente | `.claude/agents/fact-checker.md` |
| `seo-linker` | Subagente + script | `.claude/agents/seo-linker.md`, `.claude/scripts/posts-index.mjs` |
| `series-continuity` | Subagente | `.claude/agents/series-continuity.md` |
| `code-sample-verifier` | Subagente + script | `.claude/agents/code-sample-verifier.md`, `.claude/scripts/extract-code-blocks.mjs` |

Los ficheros de `.claude/` y `.mcp.json` se versionan para que cualquier sesión en el repo tenga lo mismo. Lo personal va en `.claude/settings.local.json`, que no se sube.

## Servidores MCP

Se declaran en `.mcp.json`, en la raíz. La primera vez que Claude Code abre el repo pide aprobar cada servidor; `/mcp` muestra su estado.

### Playwright

- **Para qué:** abrir el blog en un navegador real y comprobar lo que el build no comprueba: cómo se ve un post en tema claro y oscuro, que las dos versiones de un diagrama cambian con el tema, la imagen OG, el banner de cookies de GA4 y la navegación en ancho de móvil.
- **Cómo:** con `pnpm dev` (o `pnpm preview` tras `pnpm build`) levantado, pedir por ejemplo «abre http://localhost:4321/2026-12-28-registrar-dbcontext-adddbcontext-pool-factory en modo oscuro y haz una captura».
- **Requisitos:** Node.js. La primera ejecución descarga `@playwright/mcp` con `npx`; si falta el navegador, `npx playwright install chromium`.

### context7

- **Para qué:** consultar la documentación actual de las librerías del repo en lugar de la que recuerda el modelo. Astro 7 cambia a menudo (colecciones de contenido, loaders, `astro.config.mjs`), y lo mismo pasa con three.js, satori o las librerías de .NET de las que tratan los posts.
- **Cómo:** añadir «usa context7» al pedir algo, por ejemplo «usa context7 y dime cómo declarar un loader `file()` con parser propio en Astro 7».
- **Requisitos:** Node.js. Sin API key funciona con límites de uso; con una clave gratuita de context7.com se puede añadir `"env": { "CONTEXT7_API_KEY": "..." }` al servidor, pero **en `.claude/settings.local.json` o en el entorno**, nunca en `.mcp.json`, que se versiona.

## Skills

Viven en `.claude/skills/<nombre>/SKILL.md`. Se invocan con `/<nombre> <argumentos>`. Las que llevan `disable-model-invocation: true` solo se ejecutan cuando las pides tú; Claude no las lanza por su cuenta.

### `/new-post`

- **Para qué:** crear el borrador de un post con las reglas del repo ya aplicadas. Son las que más fallan a mano: el nombre `aaaa-mm-dd-slug` (que será la URL para siempre), un `topic` y una `series` que existan en `src/data/`, la `description` escrita para SEO, nada de `# Título` en el cuerpo y `published: false`.
- **Cómo:** `/new-post HybridCache en .NET 10 --serie ef-core`, o con fecha: `/new-post Vertical slice --fecha 2027-01-12`. Deja un esqueleto con comentarios por sección, ejecuta `pnpm check` y dice qué falta.
- **Solo la invocas tú** (`disable-model-invocation: true`): crear un post es una decisión editorial.
- **Fuentes:** remite a `README.md` («Escribir un post») y a `docs/estrategia-editorial.md`. Si cambian esas reglas, actualiza también la skill.

### `/diagram`

- **Para qué:** juntar en un solo sitio el flujo de los diagramas, que hoy está repartido entre el README, `diagrams/render.sh` y tres familias de scripts: elegir el tipo (Mermaid, infografía o animado), numerarlo (`NN-nombre`), generar las versiones `-light` y `-dark`, y pegar el `<figure>` con `width`, `height` y un `alt` que describa de verdad el contenido.
- **Cómo:** `/diagram flujo de refresh token --post 2027-01-05-broken-authentication-token-caducado`. Si el MCP de Playwright está activo y `pnpm dev` levantado, revisa el resultado en los dos temas.
- **La podemos invocar los dos:** Claude puede usarla por su cuenta cuando un post necesita un diagrama. Solo puede ejecutar `render.sh` y los scripts de `diagrams/`.

### `/publish-post`

- **Para qué:** convertir la publicación en un solo paso que no se salte nada: revisores, confirmación, `published: true`, validación, commit y borrador de LinkedIn.
- **Cómo:** `/publish-post broken authentication`. Los pasos:
  1. Comprueba que el post es un borrador y que la rama no es `main`. Revisa también la fecha: el sitio publica un post con `published: true` el día de su `date` (`src/lib/posts.ts`), así que una fecha futura se respeta (queda programado) y una atrasada se propone cambiar a la de hoy.
  2. Lanza en paralelo `editorial-reviewer`, `fact-checker` y, si hay C#, `code-sample-verifier`, y junta sus resultados. **Si hay bloqueantes, para.**
  3. Comprueba que el post ha pasado por `/unslop`, muestra la URL, la fecha y la serie, y **pide confirmación explícita**.
  4. Cambia a `published: true`, ejecuta check, build y links, y hace el commit `feat(posts): publish <slug>` en la rama actual. **No hace push ni abre PRs.**
  5. Crea el borrador de LinkedIn en Typefully **sin programar**, y avisa si la cuota de publicación está agotada.
- **Enlaces pendientes:** al publicar, aplica las filas de [`enlaces-pendientes.md`](enlaces-pendientes.md) cuyo destino es el post. Son enlaces hacia él desde posts publicados que no se podían poner mientras era borrador. Después las borra de ese fichero, todo en el mismo commit. Si el post queda programado, no las aplica todavía: hay que hacerlo el día que salga.
- **Solo la invocas tú** (`disable-model-invocation: true`).
- **Probado:** no de punta a punta, porque eso exige publicar un post real. Sí se ha comprobado que existen los tres subagentes y los ficheros que cita, cómo filtra `src/lib/posts.ts` y que el MCP de Typefully tiene un social set con LinkedIn conectado. Ese día (2026-11-29) la cuota de publicación estaba en 0 hasta el 1 de diciembre, y de ahí salió el aviso del paso 5. **La primera publicación real con esta skill sirve como prueba:** revisa cada paso.

### `/series-new`

- **Para qué:** crear una serie como pide la estrategia: comprobar antes que no se solapa con otra, dar un `id`, un nombre y una descripción pensados para búsqueda, y proponer un plan de posts con fechas.
- **Cómo:** `/series-new Plataforma .NET: HybridCache, Native AOT --posts 4`.
  1. Lee la estrategia, `series.yml` y el índice de posts.
  2. Si el tema se solapa con una serie existente, propone **ampliarla**, con su plan, y para.
  3. Si no, propone la serie y el plan de posts y **para a pedir confirmación**.
  4. Con el sí, añade la entrada a `series.yml` y, si se le pide, crea los borradores con las reglas de `/new-post`.
- **Ritmo:** no impone ninguno. Mide el del calendario real y, si no coincide con «Orden y ritmo» de la estrategia, muestra los dos y pregunta. Detecta también las series en curso (con borradores, con fechas futuras o con una descripción que promete más posts) y pregunta si intercalar.
- **Seguro de añadir antes de tiempo:** `/series/<id>` no se genera hasta que la serie tiene un post publicado.
- **Solo la invocas tú.**
- **Probado en seco** (pasos 1 a 3, sin escribir nada) con dos casos:
  - «OpenTelemetry y observabilidad en .NET»: detectó el solape con `aspire` (la estrategia la mete en ese grupo y «Aspire sin humo» ya presenta OpenTelemetry) y propuso ampliar esa serie.
  - «Plataforma .NET»: propuso la serie `dotnet-10`, un plan de 4 posts, enlaces a 3 posts publicados y el aviso de que .NET 11 ya habrá salido.

  La prueba encontró cinco ambigüedades, corregidas en este mismo commit. La principal: el calendario real publica **cada 2 días** (51 de 64 intervalos desde septiembre de 2026) y la estrategia dice uno por semana. Por eso ni esta skill ni `/new-post` eligen el ritmo por su cuenta.

### `/update-post`

- **Para qué:** retocar un post publicado sin romper su URL y sin abusar de `updated`.
- **Cómo:** `/update-post sqlite emulador ios` (solo auditoría) o `/update-post https en webapi -- arreglar enlaces` (con alcance; lo que va después de ` -- `).
  1. Comprueba que el post está publicado y la rama. Si el post tiene `noindex`, lo dice.
  2. **Auditoría:**
     - enlaces con `.claude/scripts/check-external-links.mjs`;
     - versiones y APIs, contrastadas con context7, Microsoft Learn o la documentación oficial;
     - código con `code-sample-verifier` y datos con `fact-checker`, solo si el cambio les afecta.
  3. Sin alcance, **para y pide qué se aplica**.
- **Reglas:**
  - cambios mínimos y sin cambiar la voz del post;
  - los posts de tecnología retirada no se reescriben: se les añade un aviso `> **Nota (fecha):** …` al principio, con el visto bueno de Mookie;
  - **`updated` solo si cambia el contenido** (explicación, código, datos o aviso), nunca por enlaces o erratas, porque va al `lastmod` del sitemap y al `dateModified`;
  - commits `fix(posts)` para errores y `docs(posts)` para mejoras.
- **`check-external-links.mjs`:** `node .claude/scripts/check-external-links.mjs <post>` devuelve una línea por enlace (`ok`, `redirect` con su URL final, `broken`, `error` o `absolute-internal`, con su versión relativa). Ignora los bloques de código. Se puede usar a mano.
- **Solo la invocas tú.**
- **Probado en seco** (pasos 1 y 2) con «Extraer BBDD SQLite de emulador iOS» (2018). Encontró:
  - el enlace interno absoluto `http://mookiefumi.com/…`;
  - que Xamarin.Forms está retirado desde el 1 de mayo de 2024 (Microsoft Learn), con el aviso propuesto;
  - el cambio de `SpecialFolder.Personal` en .NET 8;
  - erratas («XCode → Windows», «debebería», «alchivo»).

  Decidió bien no compilar el código de Xamarin, y señaló como «de memoria» lo que no pudo contrastar. Corregidas en este commit sus cuatro ambigüedades: el separador ` -- ` para el alcance, qué hacer en la rama de otro trabajo, evaluar el código y los datos contra las propuestas de la auditoría, y Microsoft Learn como alternativa a context7. El post no se ha tocado.

### `/search-console-review`

- **Para qué:** el informe mensual de la sección «Qué se mide» de la estrategia: indexados frente a publicados, consultas con impresiones y qué serie tiene más clics. Aplica también su regla: **una serie que no mueve nada en tres meses se revisa antes de escribir más posts de ella.**
- **Cómo:** `/search-console-review 2026-12`.
  1. Busca las exportaciones CSV de Search Console en `.search-console/<aaaa-mm>/` (no se versionan). Si no están, explica qué descargar y para.
  2. Ejecuta `.claude/scripts/search-console-report.mjs`, que genera las tablas en `docs/seo/<aaaa-mm>.md` y un resumen en `docs/seo/<aaaa-mm>.json`.
  3. Escribe la sección «Lectura y acciones»: series en ⚠️ con un título o enfoque propuesto, indexación, oportunidades con el post y el cambio de título o `description` que las acercaría, ideas de contenido y tres acciones como máximo.
  4. Hace el commit `docs(seo): …`.
- **`search-console-report.mjs`:**
  - lee las exportaciones en inglés o en español (separadores de miles y decimales de las dos configuraciones, CTR con `%`, BOM, comillas);
  - normaliza las URLs (`.html`, barra final, consulta) y las cruza con los posts publicados y sus series;
  - excluye de los indexables los posts con `noindex` o `canonicalPost`;
  - con `--previous`, calcula las variaciones y arrastra el contador de **meses sin clics** de cada serie;
  - saca las oportunidades: consultas con 20 impresiones o más, en posiciones 4 a 20 y con un CTR por debajo del 3 %.
- **Histórico:** los informes de `docs/seo/` se versionan. El JSON de cada mes es la entrada del siguiente, así que conviene no saltarse meses: si falta uno, el contador de meses sin clics se reinicia.
- **Solo la invocas tú.**
- **Probado:**
  - el script, con exportaciones sintéticas en español (BOM, «1.250», «3,5 %», una consulta con coma entre comillas y un CSV de países que se ignora), un JSON del mes anterior y URLs de posts reales. Las series, las variaciones, la alerta ⚠️ al tercer mes sin clics de `oauth-microservicios`, las oportunidades y los publicados sin indexar salen correctos;
  - de la prueba salieron dos arreglos: el punto de miles se leía como decimal («1.250» → 1,25) y las traducciones aparecían como «sin indexar». El análisis numérico tiene 12 casos comprobados.

  La parte de la skill que interpreta los datos se probará con el primer informe real: depende de que Search Console esté verificado.

## Hooks

Se declaran en `.claude/settings.json` y son scripts de Node en `.claude/hooks/` (Node ya hace falta para el blog, y así no dependen de `jq`). Los ejecuta Claude Code, no el modelo: se aplican aunque Claude «se olvide». Un hook que sale con código 2 bloquea la acción, y su mensaje de error le llega a Claude para que corrija el rumbo.

Para probar uno sin abrir Claude Code, pásale por stdin el JSON que recibiría:

```bash
echo '{"tool_input":{"file_path":"pnpm-lock.yaml"}}' | CLAUDE_PROJECT_DIR=$PWD node .claude/hooks/protect-generated.mjs; echo $?
```

`/hooks` muestra los hooks activos. Para desactivarlos un momento en tu máquina, usa `"disableAllHooks": true` en `.claude/settings.local.json`.

### Proteger ficheros generados

- **Cuándo salta:** antes de `Edit`, `Write`, `MultiEdit` o `NotebookEdit`.
- **Qué bloquea:**

  | Ruta | Por qué | Qué hacer en su lugar |
  | --- | --- | --- |
  | `pnpm-lock.yaml` | Lo genera pnpm | Cambiar `package.json` y ejecutar `pnpm install` |
  | `dist/` | Salida de `pnpm build` | Cambiar `src/` o `public/` |
  | `.astro/` | Tipos generados por Astro | `pnpm check` o `pnpm dev` |
  | `node_modules/` | Dependencias instaladas | Actualizar la dependencia |
  | `public/img/diagrams/*-{light,dark}.svg` | Salida de los scripts de diagramas | Cambiar la fuente en `diagrams/` y regenerar (`/diagram`) |

- **Límites:** solo mira las herramientas de edición. Un comando de shell (`pnpm install`, `render.sh`) puede regenerar estos ficheros, que es justo lo que se quiere. Si un JSON llega mal formado, el hook deja pasar la acción en vez de bloquear por un fallo propio.

### Proteger posts publicados

- **Por qué:** el nombre de un post (`aaaa-mm-dd-slug`) es su URL pública. Si se renombra o se borra, se rompen los enlaces externos, el RSS y lo que Google tenga indexado. El README ya lo avisa, y este hook hace que se cumpla.
- **Cuándo salta:** antes de cualquier comando `Bash`. Trocea el comando por `&&`, `||`, `;`, `|` y saltos de línea, y mira las órdenes `mv`, `rm`, `unlink` y `shred` (eso incluye `git mv` y `git rm`).
- **Qué bloquea:**
  - un fichero de `src/content/posts/` que existe y **no** tiene `published: false` (el esquema publica por defecto);
  - comodines sobre los posts (`rm src/content/posts/*.md`) y el directorio entero, porque no se puede saber qué tocarían.
- **Qué deja pasar:** borradores con `published: false`, que aún no tienen URL pública, y cualquier comando que solo lee (`ls`, `cat`, `git log`…).
- **Si hay que cambiar una URL de verdad:** es decisión de Mookie y se hace a mano. Hay que añadir la entrada en `redirects` de `astro.config.mjs` y la regla 301 de Cloudflare (`docs/cloudflare.md`). Para retirar un post sin romper su URL, basta con `published: false`.
- **Límites:** es un análisis de texto, no un intérprete de shell. Un script que renombre posts por dentro, o un `find -delete`, no lo detecta. Cubre el caso habitual, no un intento deliberado de saltárselo.
- **Probado con:** `git mv` y `rm -f` de un post publicado, `git rm` con comillas, `mv` relativo desde `src/content/posts/`, comodines y el directorio entero (todos bloqueados), y `git mv` de un borrador, `ls`/`cat`, `rm -rf dist` y un `git commit -m 'mv post'` (todos permitidos).

### Validar al terminar el turno

- **Por qué:** para que un error de front matter o de tipos aparezca mientras Claude aún trabaja, y no en el CI del pull request.
- **Cómo funciona:** un único script con dos modos.
  1. `mark` (`PostToolUse` tras `Edit`, `Write` o `MultiEdit`): si el fichero está en `src/` o es `astro.config.mjs` o `tsconfig.json`, deja una marca para la sesión en `$TMPDIR/claude-astro-check/<session_id>.pending`.
  2. `stop` (`Stop`): si hay marca, la borra y valida. Si falla, sale con código 2 y Claude recibe las últimas 40 líneas del error para corregirlo antes de terminar el turno.
- **Qué valida:**
  - `astro check` (lo mismo que `pnpm check`): tipos y esquema del front matter. Llama directamente a `node_modules/.bin/astro`, así que no hace falta que `pnpm` esté en el `PATH`.
  - **Referencias de `topic`, `series` y `canonicalPost`:** ejecuta `scripts/check-content-refs.mjs`, el mismo script que forma parte de `pnpm check` y, por tanto, del CI. Existe porque `astro check` **y también `astro build`** solo registran un `[ERROR] Invalid content reference` y terminan con código 0 (comprobado el 2026-11-29 con Astro 7).
- **Coste:** unos 7 segundos, y solo en los turnos que tocaron `src/` o la configuración. Los turnos de solo lectura no pagan nada.
- **Sin bucles:** si el `Stop` ya viene de un bloqueo anterior (`stop_hook_active`), informa pero no vuelve a bloquear. Claude tiene un intento para corregir; si sigue fallando, te toca revisarlo con `pnpm check`.
- **Límites:** las ediciones hechas con comandos de shell (`sed -i`, scripts) no dejan marca. Si falta `node_modules`, avisa y no valida.
- **Probado con:** el repo limpio (0), un `topic` inexistente (2, con el mensaje del script), una fecha inválida (2, `InvalidContentEntryDataError`), el mismo error con `stop_hook_active` (0) y una edición de `README.md`, que no deja marca.

## Subagentes

Viven en `.claude/agents/<nombre>.md`. Trabajan en su propio contexto, así que no llenan la conversación principal con lo que leen, y devuelven solo el resultado. `/agents` los lista.

### `editorial-reviewer`

- **Para qué:** pasar un borrador por los criterios de `docs/estrategia-editorial.md` y del README antes de publicarlo: título con intención de búsqueda, `description` a mano, tamaño de píldora, enlaces dentro de la serie, fuentes de las cifras, reglas del repo (sin `# Título`, lenguaje en los bloques de código, `alt` de los diagramas), precisión técnica y texto con aire de IA.
- **Cómo:** «revisa el borrador de broken authentication con editorial-reviewer», o sin decir el post: toma el borrador más reciente.
- **Solo lectura** (`Read`, `Glob`, `Grep`): devuelve un veredicto, los bloqueantes, las mejoras con la cita exacta y una propuesta, una tabla de frases con aire de IA y los cambios de SEO. Los cambios los aplicas tú o se los pides a Claude después.
- **Complementos:** para una pasada más a fondo sobre el estilo, combínalo con la skill `unslop` (plugin instalado a nivel de usuario, no en el repo).

### `fact-checker`

- **Para qué:** que no se publique nada falso. Los posts abren con incidentes reales y citan estándares (OWASP, CWE), valores por defecto y versiones, y un dato mal ahí resta credibilidad a todo el post.
- **Cómo:** «comprueba los datos del borrador de broken authentication con fact-checker». Extrae las afirmaciones que se pueden comprobar (hechos con fecha o cifra, atribuciones, citas literales y valores técnicos con versión), abre primero la fuente enlazada y, si no basta, busca una fuente primaria.
- **Resultado:** un resumen, los bloqueantes con la cita del post, la cita literal de la fuente y la corrección propuesta, y una tabla con un estado por afirmación: ✅ verificado, ❌ no cuadra, ⚠️ sin fuente, ❓ no verificable o 🔬 medición propia. Avisa también de los enlaces que redirigen o están rotos.
- **Solo lectura** (`Read`, `Glob`, `Grep`, `WebFetch`, `WebSearch`). Ante la duda, marca ❓, nunca ✅.
- **Probado con:** los primeros párrafos del post de BOLA (2027-01-01) con dos datos alterados a propósito («mayo de 2019» → «marzo de 2018» y «885 millones» → «120 millones»). Detectó los dos con la cita literal de KrebsOnSecurity. Revisó 16 afirmaciones (11 ✅, 4 ❌, 1 ⚠️). Además encontró en el texto original dos matices que conviene revisar (CWE-639 y la historia de IDOR en el OWASP Top 10) y un enlace de OWASP que redirige con un 308.

### `code-sample-verifier`

- **Para qué:** que los ejemplos de C# de un post compilen con el SDK actual, no usen APIs obsoletas y, cuando el post dice que vienen de [entry-hub](https://github.com/mookie-studio/entry-hub), coincidan con el repo.
- **Cómo:** «verifica el código del post de broken authentication con code-sample-verifier».
  1. `.claude/scripts/extract-code-blocks.mjs` extrae los bloques `csharp` a ficheros numerados, con la línea del post en la que empieza cada uno. Es determinista y se puede usar a mano: `node .claude/scripts/extract-code-blocks.mjs <post> <dir> [lenguaje|all]`.
  2. El subagente clasifica cada bloque (compilable, fragmento envolvible o ilustrativo), envuelve los fragmentos **sin tocar su contenido** y los compila en un proyecto temporal (con el framework que declare el post o, si no, `net10.0`) con `-warnaserror:CS0618,CS0612` para detectar APIs obsoletas.
  3. Si el post cita entry-hub, lo clona (`--depth 1`) y compara cada bloque con el código real.
- **Resultado:** un resumen con la versión del SDK, los bloqueantes con el error literal del compilador y la corrección propuesta, una tabla por bloque (✅ compila, ❌ no compila, ⚠️ obsoleta, 📝 ilustrativo) con su estado frente a entry-hub, y los envoltorios y stubs usados para poder reproducirlo.
- **No edita el repo:** trabaja en un directorio de `mktemp` y da su ruta al final.
- **Requisitos:** el SDK de .NET (`dotnet --list-sdks`) y acceso a GitHub para clonar entry-hub.
- **Probado con:** el post de Broken Authentication (2027-01-05), con `MapInboundClaims` cambiado a propósito por `MapInboundClaim`. Detectó el `CS1061` en el bloque 1 (línea 37), propuso la corrección y comprobó que compilaba. Los otros 3 bloques compilan, y los bloques 2 y 4 coinciden literalmente con `SecurityExtensions.cs` y `TokenValidationTests.cs` de entry-hub (commit `c41524c`). De esa prueba salió la regla de fijar la versión mayor de los paquetes: JwtBearer 11.0.0 ya exige net11.0.

### `seo-linker`

- **Para qué:** el enlazado interno dentro del texto, que es lo que le dice a Google que el blog cubre un tema a fondo (estrategia editorial, «Idea central»). El 2026-11-29, 58 de los 98 posts no enlazaban a ningún otro. La caja de la serie y los posts relacionados ya los pone el layout; este subagente se ocupa de los enlaces en contexto.
- **Cómo:**
  - **Modo post:** «propón enlaces para el borrador de broken authentication con seo-linker». Devuelve enlaces de salida hacia posts publicados y de entrada desde posts publicados.
  - **Modo auditoría:** «audita la serie ef-core con seo-linker». Revisa los posts sin enlaces de entrada o de salida.
- **`.claude/scripts/posts-index.mjs`:** un índice de todos los posts (id, estado, idioma, tema, serie, enlaces recibidos y enlaces que salen, palabras, título y resumen; con `--json`, también los encabezados). Admite `--series <id>` y `--topic <id>`, y también lo usa `series-continuity`. Se puede usar a mano.
- **Resultado:** tablas con la **frase literal actual** y la misma frase con el enlace, listas para buscar y sustituir, el destino y el porqué, más los candidatos descartados con su motivo.
- **Reglas que aplica:** solo destinos ya visibles (publicados y con fecha de hoy o anterior) y del mismo idioma, un enlace por destino, en la primera mención natural, con un texto descriptivo, rutas `/slug` sin barra final, anclas comprobadas en `dist/` y los enlaces de entrada hacia un borrador o un post programado marcados para aplicar el día que salga.
- **Solo lectura**, salvo que ejecuta el script del índice y `grep`.
- **Probado con:** el borrador de Broken Authentication (2027-01-05, con 1 enlace de entrada y 1 de salida). Propuso 4 enlaces de salida (Scalar y `user-jwts`, la audiencia en el post de OAuth, los tokens de test de Aspire y el endpoint de SSE) y 3 de entrada desde posts publicados, todos con su sección exacta. Descartó con motivo los posts de BOLA (borradores y ya en la caja de la serie) y un segundo enlace al mismo destino. Las 4 anclas con tilde que propuso existen en el HTML. De la prueba salieron las reglas de comprobar anclas (`check-links.mjs` no lo hace) y de aplicar los enlaces de entrada el día de la publicación.

### `series-continuity`

- **Para qué:** revisar una serie como un todo. Los demás revisores miran un post cada vez; este mira cómo encajan entre sí.
- **Qué revisa:** el arco y el orden (que ningún post use algo que se explica después), las **promesas** («en el próximo post…») y si algún post posterior las cumple, los solapes y huecos frente a la `description` de la serie, la coherencia del ejemplo, la terminología y las versiones, el calendario y el enlazado en el texto entre posts de la serie.
- **Cómo:** «revisa la serie owasp-api con series-continuity». Usa `posts-index.mjs --json --series <id>` y lee los posts en orden. En series de más de 10 posts lee entera la introducción, el cierre y los encabezados de todos, y entra en el cuerpo para confirmar lo que encuentre.
- **Resultado:** un resumen, los bloqueantes (promesas sin cumplir, errores de orden, contradicciones) con citas literales, las mejoras, una tabla de calendario y la `description` de la serie (si se mantiene o el texto propuesto).
- **Solo lectura.** Para propuestas de enlaces concretas remite a `seo-linker`.
- **Cuándo:** al añadir un post a una serie, antes de publicar el último o al cerrarla.
- **Probado con:** `owasp-api` (3 borradores, leídos enteros). No encontró bloqueantes: la única promesa explícita (del post 1 al 2) se cumple y el ejemplo de entry-hub es coherente (nombres, rutas, helpers de test). Mejoras: el post 3 no anuncia el siguiente riesgo aunque la `description` promete los diez, faltan enlaces en el texto entre los posts, y `sub` y `MapInboundClaims` se usan en el post 1 antes de explicarse en el 3. Por la discrepancia de ritmo que encontró, ahora la regla de calendario la presenta una sola vez, como decisión pendiente y no como fallo de la serie.
