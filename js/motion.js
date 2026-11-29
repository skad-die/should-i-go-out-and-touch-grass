// Small Web Animations helpers: quick (150–250ms), short distances, ease-out.
// Every helper does nothing when the device asks for reduced motion, so content just appears.

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const EASE_OUT = 'cubic-bezier(0.2, 0, 0, 1)';
const EASE_IN = 'cubic-bezier(0.3, 0, 1, 1)';

export const canAnimate = () => !reduced.matches && typeof Element.prototype.animate === 'function';

const offset = (x, y, scale) => `translate(${x}px, ${y}px) scale(${scale})`;

// Fade in from a small offset (and/or scale) to the element's resting place.
export function enter(el, { x = 0, y = 0, scale = 1, duration = 200, delay = 0 } = {}) {
  if (!el || !canAnimate()) return null;
  return el.animate(
    [{ opacity: 0, transform: offset(x, y, scale) }, { opacity: 1, transform: 'none' }],
    { duration, delay, easing: EASE_OUT, fill: 'backwards' },
  );
}

// The reverse of enter(); the caller hides the element when it finishes.
export function exit(el, { x = 0, y = 0, duration = 150 } = {}) {
  if (!el || !canAnimate()) return null;
  return el.animate(
    [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: offset(x, y, 1) }],
    { duration, easing: EASE_IN, fill: 'forwards' },
  );
}

// Fade a list in one after another. Opacity only, so it is safe on table rows.
export function stagger(els, { step = 20, duration = 180 } = {}) {
  if (!canAnimate()) return;
  [...els].forEach((el, i) => {
    el.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration, delay: i * step, easing: EASE_OUT, fill: 'backwards',
    });
  });
}

// Count a number from `from` to `to`, writing format(value) each frame. Ends on exactly format(to).
export function countTo(el, from, to, format, duration = 400) {
  if (!el || !canAnimate() || from == null || to == null || from === to) return;
  const start = performance.now();
  const tick = (now) => {
    if (!el.isConnected) return; // re-rendered meanwhile; the new content is already correct
    const t = Math.min(1, (now - start) / duration);
    el.textContent = format(from + (to - from) * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(tick);
  };
  el.textContent = format(from);
  requestAnimationFrame(tick);
}
