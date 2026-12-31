// smooth scrolling comes with the options form of `scrollTo`, an engine without it reads the object as 0 - the top
export const smoothScroll = 'scrollBehavior' in document.documentElement.style;

// `scrollIntoView` would also scroll the page. Narrow layouts scroll the list inside the panel.
export function revealMenuLink(panel, previousLink, link = panel?.querySelector('[aria-current]')) {
  if (!link?.getClientRects().length) return;
  const list = getComputedStyle(panel).overflowY === 'auto' ? panel : panel.querySelector('.docs-links, .toc-links');
  const box = list.getBoundingClientRect();
  const { top, bottom } = link.getBoundingClientRect();
  // Without sticky positioning the whole list can be off screen.
  const height = Math.max(document.documentElement.clientHeight, window.visualViewport?.height || 0);
  const onScreen = box.bottom > 0 && box.top < height;
  const start = onScreen ? Math.max(box.top, 0) : box.top;
  const end = onScreen ? Math.min(box.bottom, height) : box.bottom;
  // Leave the list alone if the reader scrolled away from the previous section.
  // On Home the header can push the previous link below the viewport without scrolling the list.
  const previous = previousLink?.getBoundingClientRect();
  if (previous && (previous.bottom <= box.top || previous.top >= (top < start ? box.bottom : end))) return;
  if (top < start || bottom > end) list.scrollTop += (top + bottom - start - end) / 2;
}

// Each layout scrolls a different container. Leave manual scrolling alone within the same layout.
export function trackMenuLayout(panel, toggle) {
  let narrow = Boolean(toggle.offsetWidth);
  window.addEventListener('resize', () => {
    const next = Boolean(toggle.offsetWidth);
    if (next === narrow) return;
    narrow = next;
    const { activeElement } = document;
    const links = panel.querySelector('.docs-links, .toc-links');
    // Before the first heading there is no current section. Keep the first link in view.
    const link = links.contains(activeElement) ? activeElement : links.querySelector('[aria-current]') ?? links.querySelector('a');
    revealMenuLink(panel, null, link);
  });
}

export default function scrollToElement(element, offset = 0) {
  if (typeof element !== 'object') {
    element = document.querySelector(element);
  }
  if (element) {
    // `scrollY` is missing in IE
    const y = element.getBoundingClientRect().top + window.pageYOffset - offset;
    if (smoothScroll && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo({ top: y, behavior: 'smooth' });
    } else window.scrollTo(0, y);
  }
}
