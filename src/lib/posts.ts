import { getCollection, type CollectionEntry } from 'astro:content';

import { isoDate } from './dates';

export type Post = CollectionEntry<'posts'>;

// Fecha de hoy en España (aaaa-mm-dd). Un post sale el día de su `date` según esta zona.
function todayInSpain(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
}

// Posts publicados, del más reciente al más antiguo. Se quedan fuera los que tienen
// `published: false` y los que tienen una fecha futura: así se puede dejar un post
// con `published: true` desde antes y aparece solo el día de su fecha, cuando el
// despliegue diario (deploy.yml) reconstruye el sitio. Con la misma fecha, ordena
// por nombre de fichero.
export async function getPublishedPosts(): Promise<Post[]> {
  const today = todayInSpain();
  const posts = await getCollection('posts', ({ data }) => data.published && isoDate(data.date) <= today);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || b.id.localeCompare(a.id));
}

// Posts que aún no se ven en el sitio: los que no entran en `getPublishedPosts()`
// (`published: false` o, cuando se programan por fecha, con fecha futura). Solo
// alimentan la vista previa `/preview/`. Del más antiguo al más reciente.
export async function getDraftPosts(): Promise<Post[]> {
  const visible = new Set((await getPublishedPosts()).map((post) => post.id));
  const posts = await getCollection('posts', ({ id }) => !visible.has(id));
  return posts.sort((a, b) => a.data.date.valueOf() - b.data.date.valueOf() || a.id.localeCompare(b.id));
}

// Slug sin la fecha: `2026-09-01-openspec-1` → `openspec-1`.
export function postSlug(post: Post): string {
  return post.id.slice(11);
}

export function postHtml(post: Post): string {
  return post.rendered?.html ?? mdxParagraphs(post.body ?? '');
}

// Los posts en MDX no guardan el HTML renderizado en la colección. Para el
// extracto, el tiempo de lectura y el RSS basta con sus párrafos de texto: se
// quitan los imports, los componentes, los títulos y los bloques de código.
function mdxParagraphs(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, '')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block && !/^(import|export)\s|^[<#{]/.test(block))
    .map((block) => `<p>${block.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '')}</p>`)
    .join('\n');
}

// Posts publicados de una serie, en orden de lectura (del más antiguo al más
// reciente; con la misma fecha, por nombre de fichero).
export async function getSeriesPosts(seriesId: string): Promise<Post[]> {
  const posts = await getPublishedPosts();
  return posts.filter((post) => post.data.series?.id === seriesId).reverse();
}
