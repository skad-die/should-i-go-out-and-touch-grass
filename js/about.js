// "About the ratings" at the top of the page: a show/hide panel.
// Collapsed by default so the weather stays on screen; the user's choice is remembered.

const STORAGE_KEY = 'tg.aboutOpen';

function loadOpen() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveOpen(open) {
  try {
    localStorage.setItem(STORAGE_KEY, open ? '1' : '0');
  } catch {
    // Storage blocked: it still works, it just won't remember.
  }
}

export function initAbout() {
  const toggle = document.getElementById('about-toggle');
  const body = document.getElementById('about-body');
  if (!toggle || !body) return;
  const label = toggle.querySelector('.about-state');

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    body.hidden = !open;
    label.textContent = open ? 'Hide' : 'Show';
  };

  setOpen(loadOpen() || location.hash === '#about');

  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    saveOpen(open);
  });

  // Following a link to #about (the nav, or back/forward) opens it without changing the saved choice.
  document.addEventListener('click', (event) => {
    if (event.target.closest('a[href="#about"]')) setOpen(true);
  });
  window.addEventListener('hashchange', () => {
    if (location.hash === '#about') setOpen(true);
  });
}
