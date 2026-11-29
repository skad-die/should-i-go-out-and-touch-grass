// FREISM splash: opens on every page load, reopens from the nav button.
import { canAnimate, enter, exit } from './motion.js';

const dialog = document.getElementById('freism');
const inner = dialog?.querySelector('.freism__inner');
const openBtn = document.getElementById('freism-open');
const closeBtns = [document.getElementById('freism-close'), document.getElementById('freism-x')];

let closing = false;

function fadeBackdrop(from, to, duration) {
  try {
    dialog.animate([{ opacity: from }, { opacity: to }], {
      duration, easing: 'ease-out', fill: 'forwards', pseudoElement: '::backdrop',
    });
  } catch {
    // Older engines can't animate ::backdrop; the card still animates.
  }
}

function open() {
  if (dialog.open) return;
  dialog.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  dialog.showModal();
  if (!canAnimate()) return;
  fadeBackdrop(0, 1, 200);
  enter(dialog, { y: 8, scale: 0.98, duration: 220 });
  // Card contents arrive one after another.
  [...inner.children].forEach((el, i) => enter(el, { y: 6, duration: 200, delay: 40 + i * 30 }));
}

function close() {
  if (!dialog.open || closing) return;
  const anim = exit(dialog, { y: 8, duration: 160 });
  if (!anim) {
    dialog.close();
    return;
  }
  closing = true;
  fadeBackdrop(1, 0, 160);
  anim.finished.catch(() => {}).finally(() => {
    closing = false;
    dialog.close();
    dialog.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  });
}

if (dialog && typeof dialog.showModal === 'function') {
  closeBtns.forEach((btn) => btn?.addEventListener('click', close));

  // A click on the dark backdrop lands on the <dialog> itself.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });

  // Esc: play the exit instead of closing instantly.
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  openBtn?.addEventListener('click', open);

  open();
}
