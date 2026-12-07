// Tiempo de lectura y extractos a partir del HTML ya renderizado de un post.

// Raw-text elements whose content is dropped together with their tags.
const RAW_TEXT_TAGS = ['script', 'style'];

// Remove every tag, comment and script/style block in a single left-to-right
// pass. Because the output is built as we go, removing one piece can never
// leave a new tag behind, which a chain of regex replacements cannot promise.
function removeMarkup(html: string): string {
  const lower = html.toLowerCase();
  let result = '';
  let i = 0;

  while (i < html.length) {
    if (html[i] !== '<') {
      result += html[i];
      i += 1;
      continue;
    }

    if (lower.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }

    const rawTag = RAW_TEXT_TAGS.find((tag) => {
      const next = lower[i + 1 + tag.length];
      return lower.startsWith(`<${tag}`, i) && (next === undefined || /[\s/>]/.test(next));
    });
    if (rawTag) {
      const close = lower.indexOf(`</${rawTag}`, i);
      const end = close === -1 ? -1 : html.indexOf('>', close);
      i = end === -1 ? html.length : end + 1;
      continue;
    }

    const end = html.indexOf('>', i);
    if (end === -1) {
      result += html.slice(i);
      break;
    }
    i = end + 1;
  }

  return result;
}

function stripHtml(html: string): string {
  // Decode the entities once, with "&amp;" last so that "&amp;lt;" stays "&lt;".
  return removeMarkup(html)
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
