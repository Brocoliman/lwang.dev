// Small motion helpers for the browser. Under prefers-reduced-motion every tween jumps to its end state.
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Calls onFrame(t) for t from 0 to 1 over `ms`, then done(). Returns a function that cancels it. */
export function tween(ms, onFrame, done) {
  if (reducedMotion()) { onFrame(1); done?.(); return () => {}; }
  let start = null, id;
  const step = (ts) => {
    if (start === null) start = ts;
    const t = Math.min(1, (ts - start) / ms);
    onFrame(t);
    if (t < 1) id = requestAnimationFrame(step);
    else done?.();
  };
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}

export const currentTheme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

/** Runs fn whenever the theme toggle changes data-theme on <html>. */
export function onThemeChange(fn) {
  new MutationObserver(fn).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

/** Hover or keyboard focus on `el`: calls on() when it starts and off() when both have ended. */
export function onEngage(el, on, off) {
  let hover = false, focus = false;
  const update = (h, f) => {
    const was = hover || focus;
    hover = h; focus = f;
    if (!was && (hover || focus)) on();
    else if (was && !(hover || focus)) off();
  };
  el.addEventListener('mouseenter', () => update(true, focus));
  el.addEventListener('mouseleave', () => update(false, focus));
  el.addEventListener('focusin', () => update(hover, true));
  el.addEventListener('focusout', () => update(hover, false));
}
