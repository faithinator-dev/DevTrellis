'use strict';

(() => {
  const openButton = document.querySelector('[data-mobile-menu-open]');
  const layer = document.querySelector('[data-mobile-menu-layer]');
  const dialog = document.querySelector('#mobile-navigation');

  if (!openButton || !layer || !dialog) return;

  const closeButtons = layer.querySelectorAll('[data-mobile-menu-close]');
  const navigationLinks = dialog.querySelectorAll('a');
  const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
  let previousFocus = null;

  function openMenu() {
    previousFocus = document.activeElement;
    layer.hidden = false;
    openButton.setAttribute('aria-expanded', 'true');
    openButton.setAttribute('aria-label', 'Close navigation');
    document.body.classList.add('mobile-nav-open');

    const firstFocusable = dialog.querySelector(focusableSelector);
    (firstFocusable || dialog).focus();
  }

  function closeMenu(restoreFocus = true) {
    if (layer.hidden) return;

    layer.hidden = true;
    openButton.setAttribute('aria-expanded', 'false');
    openButton.setAttribute('aria-label', 'Open navigation');
    document.body.classList.remove('mobile-nav-open');

    if (restoreFocus && previousFocus instanceof HTMLElement) previousFocus.focus();
  }

  function trapFocus(event) {
    if (event.key !== 'Tab' || layer.hidden) return;

    const focusable = Array.from(dialog.querySelectorAll(focusableSelector))
      .filter((element) => element.getClientRects().length > 0);

    if (!focusable.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  openButton.addEventListener('click', openMenu);
  closeButtons.forEach((button) => button.addEventListener('click', () => closeMenu()));
  navigationLinks.forEach((link) => link.addEventListener('click', () => closeMenu(false)));

  document.addEventListener('keydown', (event) => {
    if (layer.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      return;
    }
    trapFocus(event);
  });
})();
