import scrollToElement, { revealMenuLink, smoothScroll, trackMenuLayout } from './scroll-to.js';

function getVisibleTarget(trigger) {
  const target = document.querySelector(trigger.dataset.hash);
  // A heading in closed details can have a layout box even when it is not rendered.
  if (target && (target.checkVisibility?.() ?? target.getClientRects().length)) return target;
}

function init() {
  const triggers = document.querySelectorAll('.scroll-to');
  if (!triggers.length) return;
  const menu = document.querySelector('.table-of-contents');
  let sections, activeLink;

  function observeMenu() {
    // A fragment jump can round up by half a pixel, more in CSS pixels when zoomed out.
    // Match the precision of the coordinates returned by Chromium.
    const threshold = Math.fround(-0.5 / Math.min(1, window.devicePixelRatio || 1));
    // Find the first heading we haven't passed.
    let low = 0;
    let high = sections.length;
    let top = Infinity;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      const position = sections[mid].target.getBoundingClientRect().top;
      if (position < threshold) low = mid + 1;
      else {
        high = mid;
        top = position;
      }
    }

    let section = sections[top <= window.innerHeight / 2 ? low : low - 1];
    const { clientHeight, scrollHeight } = document.documentElement;
    // Hiding the address bar on Android can enlarge the visual viewport without changing clientHeight.
    const height = Math.max(clientHeight, window.visualViewport?.height || 0);
    if (scrollHeight - height - window.pageYOffset < 1) {
      // Several headings can share the same final scroll position. Prefer the requested one.
      // Firefox < 41 already decodes location.hash.
      let id = location.href.replace(/^[^#]*#?/, '');
      try {
        id = decodeURIComponent(id);
      } catch { /* malformed fragment */ }
      if (window.pageYOffset > 0) section = sections.at(-1);
      if (id) section = sections.slice(low).find(item => item.target.id === id) ?? section;
    }

    const nextLink = section?.trigger;
    if (nextLink !== activeLink) {
      if (!menu.contains(document.activeElement)) revealMenuLink(menu, activeLink ?? triggers[0], nextLink ?? triggers[0]);
      activeLink?.parentElement.classList.remove('active');
      activeLink?.removeAttribute('aria-current');
      nextLink?.parentElement.classList.add('active');
      nextLink?.setAttribute('aria-current', 'location');
      activeLink = nextLink;
    }
  }

  function updateSections() {
    sections = [];
    triggers.forEach(trigger => {
      const target = getVisibleTarget(trigger);
      if (target) sections.push({ trigger, target });
    });
    observeMenu();
  }

  function onClick(e) {
    // Use native navigation where smooth scrolling is not supported, for modified clicks and for closed details.
    if (!smoothScroll || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const target = getVisibleTarget(this);
    if (!target) return;
    e.preventDefault();
    // before any scrolling: Back restores the position that the page has at this moment
    if (this.href !== location.href) history.pushState(null, null, this.href);
    // a scripted scroll leaves the keyboard where it was, so the section takes the focus
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    scrollToElement(target, 10);
    // pushState doesn't fire hashchange, and the page may already be at the bottom.
    observeMenu();
  }

  triggers.forEach(trigger => trigger.addEventListener('click', onClick));
  document.addEventListener('scroll', observeMenu);
  document.addEventListener('toggle', updateSections, true);
  window.addEventListener('resize', updateSections);
  // Reveal the link after the new layout has determined the current section.
  trackMenuLayout(menu, menu.querySelector('.mobile-trigger'));
  // Images can move the headings after DOMContentLoaded.
  window.addEventListener('load', observeMenu);
  window.addEventListener('hashchange', observeMenu);
  // Back can also restore a different path or query, without a hashchange event.
  window.addEventListener('popstate', observeMenu);
  updateSections();
}

// the legacy chunks run after DOMContentLoaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
