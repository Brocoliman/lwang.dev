// Page scripts under Astro's ClientRouter. Bundled scripts run once per visit, not once per page, so each
// one registers an init with onPage: it runs on every `astro:page-load` (the first load and each navigation),
// and whatever it hands to `cleanup` runs on the next `astro:before-swap`, before the page is replaced.

/** Runs init(cleanup) for every page shown. cleanup(fn) queues fn for when that page is swapped out. */
export function onPage(init) {
  document.addEventListener('astro:page-load', () => {
    const fns = [];
    document.addEventListener('astro:before-swap', () => { for (const fn of fns.splice(0)) fn(); }, { once: true });
    init((fn) => fns.push(fn));
  });
}

/** A plain left click with no modifier keys: the kind a script may take over from a link. */
export const plainClick = (e) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
