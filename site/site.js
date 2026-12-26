(() => {
  'use strict';
  const root = document.documentElement;
  const french = root.lang === 'fr';
  const byId = id => document.getElementById(id);

  // Chromium reports macOS via client hints. WebKit and desktop-mode iPads can report MacIntel.
  const device = navigator.userAgentData?.platform || navigator.platform || '';
  const ua = navigator.userAgent || '';
  const appleDesktop = /^mac/i.test(device);
  let platform = 'other';
  if (/^(iOS|iPhone|iPad|iPod)/i.test(device) || /iPhone|iPad|iPod/.test(ua) || (appleDesktop && navigator.maxTouchPoints > 1)) platform = 'ios';
  else if (/Android/i.test(device) || /Android/.test(ua)) platform = 'android';
  else if (appleDesktop) platform = 'mac';
  else if (/^win/i.test(device)) platform = 'windows';
  else if (/Chrome OS|CrOS/i.test(device) || /\bCrOS\b/.test(ua)) platform = 'chromeos';
  else if (/Linux/i.test(device)) platform = 'linux';
  root.dataset.platform = platform;

  const announce = message => { byId('announcement').textContent = message; };
  function signal(name, detail) {
    document.dispatchEvent(new CustomEvent('qelvora:' + name, { detail }));
  }

  const language = byId('example-language');
  if (language) {
    const buttons = document.querySelectorAll('[data-mode]');
    let mode = 'correct';
    function display() {
      const translating = mode === 'translate';
      const source = language.value;
      const [draft, corrected, translated] = byId('example-' + source).content.children;
      const start = translating ? corrected : draft;
      const end = translating ? translated : corrected;
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
      const correction = french ? 'Correction' : 'Corrected';
      const targetName = source === 'fr' ? (french ? 'Anglais' : 'English') : (french ? 'Français' : 'French');
      byId('source-title').textContent = translating ? correction : 'Original';
      byId('result-title').textContent = translating ? targetName : correction;
      for (const [name, content] of [['source', start], ['result', end]]) {
        const target = byId(name + '-line');
        target.lang = content.lang || source;
        target.replaceChildren(...content.cloneNode(true).childNodes);
      }
      document.querySelector('[data-copy="result"] span').textContent = french ? 'Copier' : 'Copy';
      signal('example', { mode, source });
    }
    buttons.forEach(button => button.addEventListener('click', () => {
      if (mode === button.dataset.mode) return;
      mode = button.dataset.mode;
      display();
    }));
    language.addEventListener('change', display);
  }

  for (const button of document.querySelectorAll('[data-copy]')) {
    const label = button.querySelector('span');
    const initial = label.textContent;
    let timer;
    button.addEventListener('click', async () => {
      const type = button.dataset.copy;
      const value = type === 'mac' ? (french ? 'https://qelvora.app/fr/#download' : 'https://qelvora.app/#download') : byId(type + '-line').textContent;
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        const dialog = byId('copy-dialog');
        const field = dialog.querySelector('textarea');
        field.value = value;
        dialog.showModal();
        field.focus();
        field.select();
        return;
      }
      // The clipboard value and the contents of the page are never event properties.
      const placement = button.closest('[data-placement]')?.dataset.placement;
      signal('copied', { type, placement });
      clearTimeout(timer);
      label.textContent = type === 'mac' ? (french ? 'Lien copié' : 'Mac link copied') : (french ? 'Copié' : 'Copied');
      announce(label.textContent);
      timer = setTimeout(() => { label.textContent = initial; }, 2300);
    });
  }

  const memory = byId('memory');
  if (memory) {
    const choices = document.querySelectorAll('[data-memory]');
    function pickModel() {
      for (const choice of choices) choice.hidden = !!memory.value && choice.dataset.memory !== memory.value;
    }
    memory.addEventListener('change', pickModel);
    window.addEventListener('pageshow', pickModel);
    pickModel();
  }

  const search = byId('guide-search');
  if (search) {
    // Filter in memory. Never include the text in a URL or an analytics goal.
    const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const rows = Array.from(byId('guide-list').children, row => ({
      row, topics: normalize(row.textContent + ' ' + row.dataset.topics)
    }));
    const empty = byId('no-results');
    const groups = Array.from(document.querySelectorAll('[data-group-filter]'));
    let group = '';
    for (const button of groups) {
      button.addEventListener('click', () => {
        group = button.dataset.groupFilter;
        for (const other of groups) other.setAttribute('aria-pressed', String(other === button));
        filterGuides();
      });
    }
    function filterGuides() {
      const terms = normalize(search.value).trim().split(/\s+/);
      let count = 0;
      for (const { row, topics } of rows) {
        const hide = (group !== '' && row.dataset.group !== group) || !terms.every(term => topics.includes(term));
        if (row.hidden !== hide) row.hidden = hide;
        if (!hide) count++;
      }
      empty.hidden = count !== 0;
      announce(count + (count === 1 ? ' guide' : ' guides'));
    }
    search.addEventListener('input', filterGuides);
    window.addEventListener('pageshow', () => { if (search.value || group) filterGuides(); });
    empty.querySelector('button').addEventListener('click', () => {
      search.value = '';
      group = '';
      for (const button of groups) button.setAttribute('aria-pressed', String(button.dataset.groupFilter === ''));
      filterGuides();
      search.focus();
    });
  }

  root.classList.add('enhanced');
})();
