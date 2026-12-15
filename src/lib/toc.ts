// Rows for the dot table of contents in the sidebar (DESIGN.md, "Dot table of contents").
export type TocItem = { id: string; title: string; length: number };

/** Text length of each "## " section of a Markdown body, in order. */
export function sectionLengths(markdown: string): number[] {
  return markdown.split(/^## .*$/m).slice(1).map((s) => s.replace(/\s+/g, ' ').trim().length);
}

/** A Reads or Paper notes entry's length: its title and its take. */
export const entryLength = (e: { data: { title: string }; body?: string }) => e.data.title.length + (e.body ?? '').trim().length;

/** The hostname of a URL without "www.", for the margin's source link. */
export const sourceDomain = (url: string) => new URL(url).hostname.replace(/^www\./, '');

/** Dot-row widths for a page's sections, proportional to their text length (the longest gets `max`). */
export function dotWidths(lengths: number[], min: number, max = 140): number[] {
  const longest = Math.max(1, ...lengths);
  return lengths.map((n) => Math.round(Math.min(max, Math.max(min, (max * n) / longest))));
}

/** The style that sizes a section heading's dot row (global.css, `.page h2::before`): 24px to 140px. */
export const headingDots = (lengths: number[]) => dotWidths(lengths, 24).map((w) => `--dots: ${w}px`);
