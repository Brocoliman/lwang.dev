import { compiledContent, getHeadings } from '../content/tidbits.md';
import { showDrafts } from '../site';

// Split the rendered Markdown so headings inside code blocks stay in the note.
// Astro supplies the anchor for each heading, including repeated titles.
const headings = getHeadings().filter((h) => h.depth === 2);
const bodies = (await compiledContent()).split(/<h2\b[^>]*>.*?<\/h2>/gs).slice(1);

export const tidbits = headings.map(({ slug: id, text: title }, i) => {
  let body = bodies[i].trim();
  const marker = body.match(/^<!--\s*draft\s*-->/i);
  if (marker) body = body.slice(marker[0].length).trimStart();

  // An optional italic line at the start goes in the margin.
  const label = body.match(/^<p><em>([^<]+)<\/em><\/p>/);
  if (label) body = body.slice(label[0].length).trimStart();
  const length = title.length + body.replace(/<[^>]+>/g, '').length;
  const meta = label?.[1].replaceAll('&amp;', '&');
  return { id, title, draft: Boolean(marker), meta, body, length };
}).filter((t) => showDrafts || !t.draft);
