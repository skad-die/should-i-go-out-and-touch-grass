// FREISM splash: opens on every page load, reopens from the nav button.
const dialog = document.getElementById('freism');
const closeBtn = document.getElementById('freism-close');
const openBtn = document.getElementById('freism-open');

if (dialog && typeof dialog.showModal === 'function') {
  closeBtn.addEventListener('click', () => dialog.close());

  // A click on the dark backdrop lands on the <dialog> itself.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  openBtn?.addEventListener('click', () => {
    if (!dialog.open) dialog.showModal();
  });

  dialog.showModal();
}
