// Native dialogs trap focus, dismiss with Escape, and return focus to their opener.
const panels = document.querySelectorAll<HTMLDialogElement>('dialog');
for (const dialog of panels) {
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const { top, bottom, left, right } = dialog.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close();
  });
}

document.addEventListener('click', e => {
  if (!(e.target instanceof Element) || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const trigger = e.target.closest<HTMLElement>('a, button');
  if (!trigger || trigger.hasAttribute('download')) return;

  const { lang, dialog } = trigger.dataset;
  if (lang && trigger instanceof HTMLAnchorElement) {
    if (lang === document.documentElement.lang) {
      e.preventDefault();
      trigger.closest('details')?.removeAttribute('open');
      return;
    }
    try { localStorage.setItem('y3.locale', lang); } catch { /* Storage is optional. */ }
    const current = [...document.querySelectorAll('main section[id]')]
      .filter(section => section.getBoundingClientRect().top <= innerHeight * .35).at(-1);
    trigger.hash = current && current.id !== 'hero' ? current.id : '';
  }
  if (trigger.matches('a, [data-close], [data-dialog]')) trigger.closest('dialog')?.close();
  if (dialog) {
    const panel = document.getElementById(dialog);
    if (panel instanceof HTMLDialogElement) {
      e.preventDefault();
      panel.showModal();
      const video = panel.querySelector('video');
      if (video) {
        // Reset playback and cancel any outstanding media requests.
        panel.addEventListener('close', () => video.load(), { once: true });
        void video.play().catch(() => { /* Native controls remain available. */ });
      }
    }
  }
});
