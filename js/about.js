// "About the ratings": a bar at the top of the page whose details open as a card
// over the content below, so opening it never moves the rest of the page.
// Closes with the Hide button, Esc, or a click anywhere outside it.

export function initAbout() {
  const about = document.getElementById('about');
  const toggle = document.getElementById('about-toggle');
  const body = document.getElementById('about-body');
  if (!about || !toggle || !body) return;
  const label = toggle.querySelector('.about-state');

  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    body.hidden = !open;
    label.textContent = open ? 'Hide' : 'Show';
  };

  setOpen(location.hash === '#about');

  toggle.addEventListener('click', () => setOpen(!isOpen()));

  document.addEventListener('click', (event) => {
    if (event.target.closest('a[href="#about"]')) setOpen(true);
    else if (isOpen() && !about.contains(event.target)) setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen()) return;
    const focusInside = body.contains(document.activeElement);
    setOpen(false);
    if (focusInside) toggle.focus();
  });

  window.addEventListener('hashchange', () => {
    if (location.hash === '#about') setOpen(true);
  });
}
