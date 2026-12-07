// Tiempo de lectura y extractos a partir del HTML ya renderizado de un post.

function stripHtml(html: string): string {
  // Remove markup until the text stops changing, so that removing one piece
  // cannot leave behind a new one (for example "<scr<!-- -->ipt>").
  let text = html;
  let previous: string;

  do {
    previous = text;
    text = text
      .replace(/<script\b[\s\S]*?<\/script\b[^>]*>|<style\b[\s\S]*?<\/style\b[^>]*>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<[^>]*>/g, '');
  } while (text !== previous);

  // Decode the entities once, with "&amp;" last so that "&amp;lt;" stays "&lt;".
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, '&');
}

function words(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

// 200 palabras por minuto, redondeando hacia arriba y como mínimo 1.
export function readingTime(html: string): string {
  const minutes = Math.max(1, Math.ceil(words(stripHtml(html)).length / 200));
  return `${minutes} min`;
}

function truncateWords(text: string, count: number): string {
  const list = words(text);
  return list.length > count ? `${list.slice(0, count).join(' ')}...` : list.join(' ');
}

// Usa el subtítulo si existe; si no, el texto de los primeros párrafos (sin
// títulos, listas ni código) para no repetir el título del post.
export function excerpt(html: string, subtitle: string | undefined, count: number): string {
  if (subtitle) return subtitle;
  const paragraphs = html.split('<p>').slice(1, 5).map((chunk) => chunk.split('</p>')[0]);
  return truncateWords(stripHtml(paragraphs.join(' ')).replace(/\n/g, ''), count);
}

// Las primeras palabras de todo el texto de un post (para el RSS).
export function summary(html: string, count: number): string {
  return truncateWords(stripHtml(html), count);
}

// Descripción para buscadores: el texto de los primeros párrafos, cortado en una
// palabra completa antes de `max` caracteres.
export function metaDescription(html: string, max = 155): string {
  const paragraphs = html.split('<p>').slice(1, 4).map((chunk) => chunk.split('</p>')[0]);
  const text = words(stripHtml(paragraphs.join(' '))).join(' ');
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}
