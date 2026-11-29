# Automatizaciones de Claude Code

Qué hay configurado para trabajar en este repo con Claude Code, por qué existe cada pieza y cómo se usa. Cada sección corresponde a un commit de la rama `chore/claude-code-automations`, así que `git log -- <fichero>` lleva al motivo original.

| Pieza | Tipo | Fichero |
| --- | --- | --- |
| Playwright | Servidor MCP | `.mcp.json` |
| context7 | Servidor MCP | `.mcp.json` |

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
