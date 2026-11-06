// Tiny i18n helper. Latvian text lives in the HTML (good for search engines);
// RU/EN replace it from dictionaries, and switching back restores the original.

export const LANGS = ['lv', 'ru', 'en'];

export function detectLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(q)) return q;
  try {
    const saved = localStorage.getItem('shl_lang');
    if (LANGS.includes(saved)) return saved;
  } catch {
    /* storage blocked */
  }
  return 'lv';
}

export function saveLang(lang) {
  try {
    localStorage.setItem('shl_lang', lang);
  } catch {
    /* storage blocked */
  }
}

const originals = new WeakMap();

function remember(el, key, value) {
  let m = originals.get(el);
  if (!m) originals.set(el, (m = {}));
  if (!(key in m)) m[key] = value;
  return m[key];
}

// Applies a dictionary to [data-i18n], [data-i18n-html] and [data-i18n-attr="attr:key;…"].
export function translateDom(root, dict, lang) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const lv = remember(el, 'text', el.textContent);
    const v = lang === 'lv' ? lv : dict[lang] && dict[lang][el.dataset.i18n];
    el.textContent = v != null ? v : lv;
  });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const lv = remember(el, 'html', el.innerHTML);
    const v = lang === 'lv' ? lv : dict[lang] && dict[lang][el.dataset.i18nHtml];
    el.innerHTML = v != null ? v : lv; // dictionary content is static and trusted
  });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':');
      const lv = remember(el, `attr:${attr}`, el.getAttribute(attr));
      const v = lang === 'lv' ? lv : dict[lang] && dict[lang][key];
      el.setAttribute(attr, v != null ? v : lv);
    }
  });
  document.documentElement.lang = lang;
}
