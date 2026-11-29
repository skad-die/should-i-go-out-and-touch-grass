// "About the ratings": a bar at the top of the page whose details open as a card
// over the content below, so opening it never moves the rest of the page.
// Closes with the Hide button, Esc, or a click anywhere outside it.
import { enter, exit } from './motion.js';

export function initAbout() {
  const about = document.getElementById('about');
  const toggle = document.getElementById('about-toggle');
  const body = document.getElementById('about-body');
  if (!about || !toggle || !body) return;
  const label = toggle.querySelector('.about-state');

  let running = null; // the open/close animation in progress, if any

  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  // The card unfolds down from the bar and folds back up into it.
  const setOpen = (open, animate = true) => {
    running?.cancel();
    running = null;
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Hide' : 'Show';
    if (open) {
      body.hidden = false;
      if (animate) running = enter(body, { y: -8, duration: 180 });
      return;
    }
    const closing = animate && !body.hidden ? exit(body, { y: -8 }) : null;
    if (!closing) {
      body.hidden = true;
      return;
    }
    running = closing;
    closing.onfinish = () => {
      body.hidden = true;
      closing.cancel(); // drop the faded-out end state so the next open starts clean
      running = null;
    };
  };

  setOpen(location.hash === '#about', false);

  toggle.addEventListener('click', () => setOpen(!isOpen()));

  document.addEventListener('click', (event) => {
    if (event.target.closest('a[href="#about"]')) {
      if (!isOpen()) setOpen(true);
    } else if (isOpen() && !about.contains(event.target)) setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen()) return;
    const focusInside = body.contains(document.activeElement);
    setOpen(false);
    if (focusInside) toggle.focus();
  });

  window.addEventListener('hashchange', () => {
    if (location.hash === '#about' && !isOpen()) setOpen(true);
  });
}
