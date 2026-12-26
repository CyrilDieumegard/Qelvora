import { escapeHTML } from './shell.mjs';

export const model = (tag, label) => `<a href="https://ollama.com/library/${tag}">${label}</a>`;
export const modelTestPath = fr => fr ? '/fr/guides/modele-ia-local-correction-francais/#model-test' : '/blog/best-local-llms-for-writing/#model-test';
export const researchLicense = 'https://ollama.com/library/qwen2.5:3b/blobs/b5c0e5cf74cf';
export const modelNotice = fr => fr
  ? `Pour Qwen 2.5 <strong>3B</strong>, la <a href="${researchLicense}">licence de recherche</a> prévoit une demande de licence pour un usage commercial. Vérifie la version choisie. <a href="${modelTestPath(true)}">Notre essai</a> porte sur les versions 1.5B et 4B.`
  : `For Qwen 2.5 <strong>3B</strong>, the <a href="${researchLicense}">research license</a> calls for a license request for commercial use. Check the exact tag. <a href="${modelTestPath(false)}">Our test</a> covers 1.5B and 4B.`;
export function sample(draft, check, label = 'Check for', first = 'Draft') {
  return `<dl class="sample"><dt>${first}</dt><dd>${draft}</dd><dt>${label}</dt><dd>${check}</dd></dl>`;
}
// Native macOS views from the 0.1.28 test fixtures. Keep the version tied to the captures.
const sizes = { 'setup-download': [920, 690], 'setup-ready': [920, 690], review: [680, 466], translate: [568, 385], write: [568, 385] };
export function screen(name, alt, caption, fr = false) {
  const [width, height] = sizes[name];
  const src = `/assets/qelvora-${name}-0.1.28.png`;
  const compressed = src.replace(/\.png$/,'.webp');
  const enlarge = fr ? 'Agrandir la capture' : 'Enlarge screenshot';
  return `<figure class="app-screen">
        <a href="${src}"><picture>
          <source type="image/webp" srcset="${compressed}">
          <img src="${src}" loading="lazy" decoding="async" alt="${alt}" width="${width}" height="${height}">
        </picture><span class="sr-only"> · ${enlarge}</span></a>
        <figcaption>Qelvora 0.1.28 · ${caption}</figcaption>
      </figure>`;
}

// The visible caption and header cells remain available to assistive technology.
export function table(caption, headers, rows, { shortLabels = false } = {}) {
  if (rows.some(row => row.length !== headers.length)) throw new Error('Wrong column count in ' + caption);
  return `<section class="comparison${shortLabels ? ' short-labels' : ''}" tabindex="0" aria-label="${escapeHTML(caption)}">
        <table>
          <caption>${escapeHTML(caption)}</caption>
          <thead><tr>${headers.map(h=>`<th scope="col">${escapeHTML(h)}</th>`).join('')}</tr></thead>
          <tbody>${rows.map(([first,...cells])=>`<tr><th scope="row">${first}</th>${cells.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('\n          ')}</tbody>
        </table>
      </section>`;
}

export const resultsPath = fr => fr ? '/fr/guides/test-correction-qwen3-4b/' : '/blog/qwen3-4b-proofreading-test/';
export const modelPicker = fr => {
  const choices = [
    ['small', fr ? 'Moins de 16 Go' : 'Under 16 GB', 'qwen2.5:3b', 'Qwen 2.5 3B', fr ? '1,9 Go' : '1.9 GB'],
    ['regular', fr ? '16 Go ou plus' : '16 GB or more', 'qwen3:4b-instruct', 'Qwen3 4B Instruct', fr ? '2,5 Go' : '2.5 GB']
  ];
  return `<div class="model-choice">
        <label class="js-only">${fr ? 'Mémoire indiquée dans « À propos de ce Mac »' : 'Memory shown in About This Mac'}
          <select id="memory">
            <option value="">${fr ? 'Comparer les deux options' : 'Compare both starting points'}</option>
            ${choices.map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}
          </select>
        </label>
        <div id="models" aria-live="polite">${choices.map(([key,label,tag,name,size])=>`<section data-memory="${key}">
          <h3>${label} · ${model(tag,name)}</h3>
          <p>${fr ? 'Téléchargement d’environ ' + size + '. Dans Start here, choisis Download model ou utilise cette commande dans le Terminal.' : 'About ' + size + ' to download. Choose Download model in Start here or use this command in Terminal.'}</p>
          ${key==='small'?`<p>${modelNotice(fr)}</p>`:''}
          <div class="pull"><code id="${key}-line">ollama pull ${tag}</code><button type="button" class="text-link js-only" data-copy="${key}"><span>${fr?'Copier':'Copy'}</span></button></div>
        </section>`).join('')}</div>
        <p>${fr ? 'La mémoire sert à choisir le premier essai. Elle ne garantit ni la vitesse ni la qualité du résultat. La sélection reste dans ton navigateur.' : 'Qelvora uses RAM to suggest a first download. It cannot predict speed or quality. This choice stays in your browser.'}</p>
      </div>`;
};
