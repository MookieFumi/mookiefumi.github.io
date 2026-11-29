---
name: diagram
description: Crea o actualiza un diagrama del blog (Mermaid, infografía o SVG animado) en sus versiones clara y oscura, lo genera en public/img/diagrams e inserta el <figure> en el post. Úsala cuando un post necesite un diagrama, cuando haya que cambiar uno o cuando se toquen ficheros de diagrams/.
argument-hint: "<qué debe mostrar> [--post <slug>] [--tipo mermaid|infografia|animado]"
allowed-tools: Read, Glob, Grep, Write, Edit, Bash(ls:*), Bash(./diagrams/render.sh:*), Bash(python3 diagrams/*)
---

# Diagramas del blog

Los diagramas se publican como dos SVG estáticos, `-light` y `-dark`, para no cargar ninguna librería en el navegador. La referencia es la sección «Diagramas» de `README.md`.

## 1. Elige el tipo

| Tipo | Cuándo | Fuente | Cómo se genera |
| --- | --- | --- | --- |
| Mermaid | Flujos, secuencias y arquitectura con cajas y flechas | `diagrams/src/<nombre>.mmd` | `./diagrams/render.sh <nombre>` |
| Infografía | Comparativas o tarjetas con texto y cifras que Mermaid no maqueta bien | `diagrams/infographics/<nombre>.py` | `python3 diagrams/infographics/<nombre>.py` |
| Animado | Un ciclo o un recorrido en el que el movimiento explica algo | `diagrams/animated/<nombre>.py` | `python3 diagrams/animated/<nombre>.py` |

Por defecto, Mermaid. Para infografías y animados, copia la estructura del script más parecido (`08-dbcontext-registration.py`, `09-ef-core-interceptors.py` o `07-openspec-ciclo.py`): constantes `OUT` y `NAME`, el diccionario de paletas `dark` y `light` y una función `build(theme)` que escribe los dos ficheros.

## 2. Nombre

`NN-nombre-corto`, donde `NN` es el siguiente número libre de dos cifras. Mira `ls public/img/diagrams diagrams/src diagrams/infographics diagrams/animated` y suma uno al mayor. El nombre corto va en minúsculas y con guiones.

## 3. Reglas de contenido

- **Colores:** no los pongas a mano en Mermaid; los dan `diagrams/theme-light.json` y `theme-dark.json`. En los scripts, usa las paletas que ya tienen los scripts existentes.
- **Idioma:** los diagramas Mermaid existentes usan etiquetas en inglés y las infografías en español. Si no está claro, pregunta.
- **Tamaño:** que se lea en un móvil, con un máximo de 8 a 10 nodos. Si sale más grande, divídelo en dos diagramas.
- **Animados:** respeta `prefers-reduced-motion` (el SVG tiene que quedarse estático) y anima con SMIL o CSS dentro del propio SVG.
- **Tipografía en scripts:** copia la pila de fuentes del script que tomes como base: termina siempre en fuentes de sistema (`system-ui`, `sans-serif`), porque un SVG dentro de un `<img>` no carga fuentes web.

## 4. Genera y comprueba

1. Ejecuta el comando del tipo. Tienen que aparecer `public/img/diagrams/<nombre>-light.svg` y `-dark.svg`.
2. Lee el `viewBox` (o `width` y `height`) del SVG para poner las dimensiones en el `<img>`.
3. Si está disponible el MCP de Playwright y `pnpm dev` está levantado, abre el post en tema claro y oscuro y comprueba que se ve bien en los dos.

## 5. Inserta en el post

```html
<figure class="diagram">
  <img class="diagram-light" width="W" height="H" src="/img/diagrams/<nombre>-light.svg" alt="...">
  <img class="diagram-dark" width="W" height="H" src="/img/diagrams/<nombre>-dark.svg" alt="...">
</figure>
```

- El `alt` es el mismo en las dos imágenes y cuenta lo que muestra el diagrama, no «diagrama de X»: quién hace qué y en qué orden, y las cifras si las hay. Quien no ve la imagen tiene que llevarse la misma información.
- Pon `width` y `height` reales para evitar saltos de maquetación.

## 6. Informa

Termina con los ficheros creados o cambiados, el comando para regenerarlos y dónde se ha insertado el diagrama.
