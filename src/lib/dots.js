// Whole dots (DESIGN.md, "Whole dots"). Every dot row and rule is 3px dots on a 5px pitch, so it ends on a
// complete dot only when its width is 5n − 2 for a whole number of dots n. Every width goes through here.

/** The width in px of a row of n whole dots: 5n − 2. */
export const dotRowWidth = (n) => 5 * n - 2;

/** The most whole dots that fit in `width` px. */
export const dotsIn = (width) => Math.floor((width + 2) / 5);

/** The widest whole-dot row that fits in `width` px: 658 for the 660px text column. */
export const fitDots = (width) => dotRowWidth(dotsIn(width));

/** Rows for sizes proportional to `lengths`: the longest gets `max` dots, none fewer than `min`. */
export const proportionalDots = (lengths, min, max) => {
  const longest = Math.max(1, ...lengths);
  return lengths.map((len) => dotRowWidth(Math.min(max, Math.max(min, Math.round((max * len) / longest)))));
};

/** Sizes every rule on the page to the whole dots that fit its column, now and on every resize: each `.rule`,
 *  and a post's `.prose`, whose section headings draw theirs from it (global.css). */
export function fitRules(cleanup) {
  const ro = new ResizeObserver((items) => {
    for (const { target } of items) target.style.setProperty('--rule-w', `${fitDots(target.clientWidth)}px`);
  });
  for (const rule of document.querySelectorAll('.rule, .prose')) ro.observe(rule);
  cleanup(() => ro.disconnect());
}
