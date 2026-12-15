// Rows for the dot table of contents in the sidebar (DESIGN.md, "Dot table of contents").
// Their widths come from `proportionalDots` in src/lib/dots.js.
export type TocItem = { id: string; title: string; length: number };

/** Text length of each "## " section of a Markdown body, in order. */
export function sectionLengths(markdown: string): number[] {
  return markdown.split(/^## .*$/m).slice(1).map((s) => s.replace(/\s+/g, ' ').trim().length);
}

/** A Reads or Paper notes entry's length: its title and its take. */
export const entryLength = (e: { data: { title: string }; body?: string }) => e.data.title.length + (e.body ?? '').trim().length;

/** The hostname of a URL without "www.", for the margin's source link. */
export const sourceDomain = (url: string) => new URL(url).hostname.replace(/^www\./, '');
