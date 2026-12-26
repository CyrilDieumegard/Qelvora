(() => {
  'use strict';
  // Keep localhost, branch previews and QA out of the production property.
  if (location.hostname !== 'qelvora.app' || navigator.webdriver) return;
  window.datafast = window.datafast || function () {
    window.datafast.q = window.datafast.q || [];
    window.datafast.q.push(arguments);
  };
  const script = document.createElement('script');
  script.src = 'https://datafa.st/js/script.js';
  script.async = true;
  script.dataset.websiteId = 'dfid_W7eRzb8fvbMBhDLkI1X2d';
  script.dataset.domain = 'qelvora.app';
  document.head.append(script);

  const platform = document.documentElement.dataset.platform || 'other';
  const page = new URL(document.querySelector('link[rel="canonical"]').href).pathname;
  const guidePath = /^\/(?:blog|fr\/guides)\/[a-z0-9-]{1,100}\/$/;
  const isHome = path => path === '/' || path === '/fr/';
  const releasePath = /^\/CyrilDieumegard\/Qelvora\/releases\/(?:download\/v([\d.]+)|latest\/download)\/Qelvora-([\d.]+)\.dmg$/;
  const placement = node => node.closest('[data-placement]')?.dataset.placement || 'other';
  const context = { page_path: page, platform };
  // Retain the referring guide for the common guide → setup → DMG route.
  // No persistent identifier, input value, full referrer or URL query is added.
  if (document.referrer && isHome(page)) {
    try {
      const referrer = new URL(document.referrer);
      if (referrer.origin === location.origin && guidePath.test(referrer.pathname)) {
        context.previous_guide = referrer.pathname;
      }
    } catch { /* A missing referrer is fine. */ }
  }

  function goal(name, fields = {}) {
    try {
      window.datafast(name, { ...context, ...fields });
    } catch { /* Analytics must never interfere with the action. */ }
  }

  function trackLink(event) {
    if (event.defaultPrevented || (event.type === 'auxclick' && event.button !== 1)) return;
    const link = event.target.closest('a[href]');
    if (!link) return;
    const target = new URL(link.href);
    const fields = { placement: placement(link), link_text: link.textContent.trim().replace(/\s+/g, ' ').slice(0, 120) };
    if (target.origin === 'https://github.com') {
      const match = releasePath.exec(target.pathname);
      if (match && (!match[1] || match[1] === match[2])) {
        goal('download_clicked', { ...fields, version: match[2] });
      } else if (target.pathname.startsWith('/CyrilDieumegard/Qelvora')) {
        goal('github_clicked', { ...fields, href: target.origin + target.pathname });
      }
    } else if (target.origin === 'https://ollama.com') {
      goal('ollama_clicked', { ...fields, href: target.origin + target.pathname });
    } else if (target.origin === location.origin) {
      // The French guide has its own installation section in the same article.
      const localSetup = target.pathname === page && target.hash === '#installation';
      if ((isHome(target.pathname) && target.hash === '#download') || localSetup) {
        goal('setup_opened', fields);
      } else if (target.pathname !== page && guidePath.test(target.pathname)) {
        goal('blog_article_clicked', { ...fields, href: target.pathname });
      }
    }
  }
  // Let the browser handle navigation, shortcuts and download prompts normally.
  document.addEventListener('click', trackLink);
  document.addEventListener('auxclick', trackLink);
  document.addEventListener('qelvora:copied', event => {
    const { type, placement } = event.detail;
    if (type === 'mac') goal('mac_link_copied', { placement });
    if (type === 'result') goal('example_copied', { placement });
  });
  document.addEventListener('qelvora:example', event => {
    const { mode, source } = event.detail;
    goal('example_changed', { mode, source });
  });

  const screen = document.getElementById('screen-text');
  if (screen && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.35)) return;
      goal('discord_ocr_section_viewed');
      observer.disconnect();
    }, { threshold: 0.35 });
    observer.observe(screen);
  }
})();
