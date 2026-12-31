/* global getStoredItem, setStoredItem -- globals from the page */
import '../scss/app.scss';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import json from 'highlight.js/lib/languages/json';
import bash from 'highlight.js/lib/languages/bash';
import plaintext from 'highlight.js/lib/languages/plaintext';
import RunButtonPlugin from './hljs-run.js';
import { revealMenuLink, trackMenuLayout } from './scroll-to.js';

hljs.registerLanguage('js', javascript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('json', json);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('plaintext', plaintext);

// toggles with what each opens, `[element, toggle]`: `aria-expanded` follows the `active` class of the element, and
// panels overlay the page and close on Escape or when keyboard focus moves outside them
function trackDisclosures(panels, sections) {
  const disclosures = panels.concat(sections);
  let keyboard = false;

  function syncExpanded() {
    disclosures.forEach(([element, toggle]) => {
      toggle && toggle.setAttribute('aria-expanded', String(element.classList.contains('active')));
    });
  }

  function closePanels(target) {
    panels.forEach(([panel, toggle]) => {
      if (!toggle || !panel.classList.contains('active') || (target && panel.contains(target))) return;
      panel.classList.remove('active');
      toggle.setAttribute('aria-expanded', 'false');
      // Only Escape returns focus to the toggle.
      if (!target && panel.contains(document.activeElement)) toggle.focus();
    });
  }

  // A click on a table of contents link also moves focus to the heading.
  document.addEventListener('mousedown', () => { keyboard = false; }, true);
  document.addEventListener('focus', ({ target }) => {
    if (keyboard && target !== document.body && document.body.contains(target)) closePanels(target);
  }, true);
  document.addEventListener('keydown', e => {
    // KeyboardEvent#key is missing in Chrome < 51 and Safari < 10.1
    keyboard = e.keyCode === 9 || e.keyCode === 13;
    if (e.keyCode === 27) closePanels();
  });

  return syncExpanded;
}

// WebKit, IE and older Chrome skip scrollable areas when tabbing.
function trackScrollFocus() {
  const scrollables = document.querySelectorAll('pre > code:not([tabindex]), table:not([tabindex]), .result');
  function syncScrollFocus() {
    scrollables.forEach(element => {
      if (element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight) element.tabIndex = 0;
      else element.removeAttribute('tabindex');
    });
  }

  if (scrollables.length) {
    syncScrollFocus();
    window.addEventListener('resize', syncScrollFocus);
    window.addEventListener('load', syncScrollFocus);
    // Playground output and text-only zoom in WebKit can change overflow without a resize event.
    document.addEventListener('keydown', e => {
      if (e.keyCode === 9) syncScrollFocus();
    }, true);
  }
}

function initThemeSwitcher() {
  const themeSwitcher = document.querySelector('.theme-switcher');
  const html = document.documentElement;
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  function setTheme(isDark) {
    html.className = isDark ? 'theme-dark' : 'theme-light';
    themeSwitcher.setAttribute('aria-pressed', String(isDark));
  }

  setTheme(html.classList.contains('theme-dark'));
  // Follow the system until the switcher is used. Setting `onchange` does not throw where `addEventListener` is missing.
  systemDark.onchange = () => getStoredItem('theme') || setTheme(systemDark.matches);
  themeSwitcher.addEventListener('click', () => {
    systemDark.onchange = null;
    setTheme(!html.classList.contains('theme-dark'));
    setStoredItem('theme', html.className);
  });
}

// Decode only unreserved ASCII characters (RFC 3986, section 2.3). A %2F must not become a path separator.
function decodeUnreserved(url) {
  return url.replaceAll(/%[2-7][\da-f]/gi, code => {
    const char = decodeURIComponent(code);
    return /[\w\-.~]/.test(char) ? char : code;
  });
}

let initialized = false;
function init() {
  if (initialized) return;
  initialized = true;
  const menuSwitcher = document.getElementById('menu-switcher');
  const menuBackdrop = document.querySelector('#menu > .backdrop');
  const menu = document.querySelector('#menu');
  const collapsibleTrigger = document.querySelectorAll('.collapsible > button');
  const dropdownTriggers = document.querySelectorAll('.dropdown .dropdown-wrapper > button');
  const versionsMenu = document.querySelectorAll('.versions-menu');
  const dropdownBackdrops = document.querySelectorAll('.dropdown .backdrop');
  const docsVersionLinks = document.querySelectorAll('.with-docs-version');
  const docsMenuItems = document.querySelectorAll('.docs-menu li > a.with-docs-version');
  const docsCollapsibleMenuItems = document.querySelectorAll('.docs-menu .docs-links ul > li.collapsible');
  const contentMenu = document.querySelector('.table-of-contents');
  const contentMenuTrigger = document.querySelector('.table-of-contents .mobile-trigger');
  const sectionMenu = document.querySelector('.docs-menu');
  const sectionMenuTrigger = document.querySelector('.docs-menu .mobile-trigger');
  const mainMenuItems = document.querySelectorAll('.menu-item.highlightable > a');
  const base = document.querySelector('base')?.getAttribute('href') || '/';
  // Count directories instead of comparing their spelling: a branch name like a+b appears as a%2Bb in <base>.
  // The leading and trailing slashes of <base> account for the scheme and host in absolute URLs.
  const baseDepth = base.split('/').length;
  const path = getRelativePath(location.href);
  // Only docs and the playground have versions. On the alias the path starts with docs/ or is just playground.
  const versionPrefix = versionsMenu.length && !path.startsWith('docs/') ? path.slice(0, path.indexOf('/') + 1) : '';
  const page = path.slice(versionPrefix.length);
  const isDocs = page.startsWith('docs/');
  const syncExpanded = trackDisclosures([
    [menu, menuSwitcher],
    [contentMenu, contentMenuTrigger],
    [sectionMenu, sectionMenuTrigger],
    ...[...dropdownTriggers].map(trigger => [trigger.parentElement.parentElement, trigger]),
  ], [...collapsibleTrigger].map(trigger => [trigger.parentElement, trigger]));

  function toggleMenu() {
    menu.classList.toggle('active');
    syncExpanded();
  }

  menuBackdrop.addEventListener('click', toggleMenu);
  menuSwitcher.addEventListener('click', toggleMenu);

  collapsibleTrigger.forEach(el => {
    el.addEventListener('click', function () {
      this.parentElement.classList.toggle('active');
      syncExpanded();
    });
  });

  dropdownTriggers.forEach(el => {
    el.addEventListener('click', function () {
      this.parentElement.parentElement.classList.toggle('active');
      syncExpanded();
    });
  });

  dropdownBackdrops.forEach(el => {
    el.addEventListener('click', function () {
      this.parentElement.classList.remove('active');
      syncExpanded();
    });
  });

  function getRelativePath(href) {
    const parts = href.split(/[#?]/, 1)[0].split(/\/+/);
    return decodeUnreserved(parts.slice(baseDepth).join('/')).replace(/\.html$/, '').replace(/(^|\/)index$/, '$1');
  }

  function setDefaultVersion() {
    versionsMenu.forEach(menuItem => {
      const currentVersion = menuItem.querySelector('.current');
      currentVersion.innerHTML = `${ currentVersion.innerHTML } (default)`;
      const versionsMenuLinks = menuItem.querySelectorAll('.dropdown-block a');
      versionsMenuLinks.forEach(link => link.classList.remove('active'));
      versionsMenuLinks[0].classList.add('active');
    });
  }

  function processVersions() {
    if (versionPrefix) return;
    setDefaultVersion();
    if (!isDocs) return;

    docsVersionLinks.forEach(link => {
      const defaultVersion = link.getAttribute('data-default-version');
      // the links of a branch build have no version
      if (!defaultVersion) return;
      const prefix = `${ defaultVersion }/`;
      const href = link.getAttribute('href');
      if (href.startsWith(prefix)) link.setAttribute('href', href.slice(prefix.length));
    });
  }

  function setActiveDocsMenuItem(item) {
    item.classList.add('active');
    item.setAttribute('aria-current', 'page');
    let parent = item.parentElement;
    while (parent && !parent.classList.contains('docs-menu')) {
      if (parent.tagName === 'LI' && parent.classList.contains('collapsible')) {
        parent.classList.add('active');
      }
      parent = parent.parentElement;
    }
  }

  function highlightActiveDocsMenuItem() {
    if (!docsMenuItems.length) return;

    const origin = `${ location.href.split('/', 3).join('/') }/`;
    // A directory link can omit the trailing slash. Prefer an exact match if both foo.md and foo/index.md exist.
    const alternate = page === 'docs/' ? null : path.endsWith('/') ? path.slice(0, -1) : `${ path }/`;
    let fallback;
    for (const link of docsMenuItems) {
      if (!link.href.startsWith(origin)) continue;
      const linkPath = getRelativePath(link.href);
      if (linkPath === path) {
        setActiveDocsMenuItem(link);
        return;
      }
      if (!fallback && linkPath === alternate) fallback = link;
    }

    setActiveDocsMenuItem(fallback ?? docsMenuItems[0]);
  }

  function initDocsMenu() {
    if (!isDocs || !sectionMenu) return;
    highlightActiveDocsMenuItem();
    docsCollapsibleMenuItems[0]?.classList.add('active');
    // Expanding groups can push a link that already has focus out of view.
    const { activeElement } = document;
    const focused = sectionMenu.querySelector('.docs-links').contains(activeElement);
    if (focused || !sectionMenu.scrollTop) revealMenuLink(sectionMenu, null, focused ? activeElement : undefined);
    trackMenuLayout(sectionMenu, sectionMenuTrigger);
    // The logo can move the menu down when it loads.
    if (document.readyState !== 'complete') window.addEventListener('load', () => {
      if (sectionMenuTrigger?.offsetWidth) return;
      if (!sectionMenu.scrollTop && !sectionMenu.contains(document.activeElement)) revealMenuLink(sectionMenu);
    });
  }

  function highlightMainMenu() {
    for (const item of mainMenuItems) {
      const href = item.getAttribute('href').replace('./', '');
      if (href.endsWith('/') ? page.startsWith(href) : page === href) {
        item.classList.add('active');
        item.setAttribute('aria-current', 'location');
        return;
      }
    }
  }

  function togglePanel(panel, other) {
    panel.classList.toggle('active');
    if (panel.classList.contains('active')) {
      other?.classList.remove('active');
      revealMenuLink(panel);
    }
    syncExpanded();
  }

  contentMenuTrigger && contentMenuTrigger.addEventListener('click', () => togglePanel(contentMenu, sectionMenu));
  sectionMenuTrigger && sectionMenuTrigger.addEventListener('click', () => togglePanel(sectionMenu, contentMenu));

  // The snippets of blog posts are illustrations, not complete programs.
  if (!page.startsWith('blog/')) hljs.addPlugin(new RunButtonPlugin(isDocs ? versionPrefix : ''));
  hljs.highlightAll();

  processVersions();
  initDocsMenu();
  highlightMainMenu();
  syncExpanded();
  trackScrollFocus();
  initThemeSwitcher();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
