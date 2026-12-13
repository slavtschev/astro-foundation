// Disclosure toggles for menus and similar panels (framework-owned). Adds behaviour, no styles.
//
// <button type="button" data-disclosure aria-controls="menu" aria-expanded="false">Menu</button>
// <div id="menu">…</div>
//
// The server renders the panel open, so it works without JS. On init the script closes it,
// unless the button is not displayed (the desktop case, where the panel is always shown).
// Options on the button: data-close-outside, data-lock-scroll, data-close-at="(width >= 1024px)".
// Styling hooks: [data-state="open|closed"] on both elements, html[data-scroll-locked].
// No focus trap: menus are disclosures, not modals. Use <dialog> for modals.

function setup(button: HTMLButtonElement) {
  const panel = document.getElementById(button.getAttribute('aria-controls') ?? '');
  if (!panel || button.hasAttribute('data-disclosure-ready')) return;
  button.setAttribute('data-disclosure-ready', '');

  const lockScroll = button.hasAttribute('data-lock-scroll');
  const isShown = () => button.getClientRects().length > 0;
  const isOpen = () => button.getAttribute('aria-expanded') === 'true';

  function set(open: boolean) {
    button.setAttribute('aria-expanded', String(open));
    panel!.hidden = !open;
    button.dataset.state = panel!.dataset.state = open ? 'open' : 'closed';
    if (lockScroll) document.documentElement.toggleAttribute('data-scroll-locked', open);
  }

  // Back to the server-rendered state: panel visible, nothing open or locked.
  function reset() {
    button.setAttribute('aria-expanded', 'false');
    panel!.hidden = false;
    delete button.dataset.state;
    delete panel!.dataset.state;
    if (lockScroll) document.documentElement.removeAttribute('data-scroll-locked');
  }

  function close({ returnFocus = false } = {}) {
    if (!isOpen()) return;
    set(false);
    if (returnFocus) button.focus();
  }

  button.addEventListener('click', () => set(!isOpen()));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) close({ returnFocus: true });
  });

  panel.addEventListener('click', (event) => {
    if (isShown() && (event.target as Element).closest('a')) close();
  });

  if (button.hasAttribute('data-close-outside')) {
    document.addEventListener('click', (event) => {
      const target = event.target as Node;
      if (isOpen() && !panel.contains(target) && !button.contains(target)) close();
    });
  }

  const closeAt = button.dataset.closeAt;
  if (closeAt) {
    const query = window.matchMedia(closeAt);
    query.addEventListener('change', () => (query.matches ? reset() : set(false)));
    if (query.matches) return reset();
  }

  if (isShown()) set(false);
}

document.querySelectorAll<HTMLButtonElement>('button[data-disclosure]').forEach(setup);
