import { detectLang, saveLang, translateDom } from './i18n.js';

// Same model as the calculator on the previous (Lovable) site.
// count = base + perRoom × rooms + perBedroom × bedrooms; cost = count × PRICE.
const OPTIONS = ['lighting', 'security', 'cameras', 'blinds', 'co2', 'tempSensors', 'recuperator', 'plugs', 'heating', 'other'];
const RULES = {
  lighting: { perRoom: 2, perBedroom: 0, base: 0 },
  heating: { perRoom: 1, perBedroom: 0, base: 1 },
  security: { perRoom: 1, perBedroom: 0, base: 1 },
  cameras: { perRoom: 0, perBedroom: 0, base: 3 },
  blinds: { perRoom: 1, perBedroom: 0, base: 0 },
  co2: { perRoom: 0, perBedroom: 1, base: 1 },
  tempSensors: { perRoom: 0, perBedroom: 1, base: 1 },
  recuperator: { perRoom: 0, perBedroom: 0, base: 1 },
  plugs: { perRoom: 2, perBedroom: 0, base: 0 },
  other: { perRoom: 1, perBedroom: 0, base: 0 },
};
const PRICE = { server: 150, lighting: 30, security: 10, cameras: 50, blinds: 70, co2: 60, tempSensors: 20, recuperator: 20, plugs: 30, heating: 35, other: 35 };
const INSTALL_BASE = 200; // €
const INSTALL_PER_DEVICE = 5; // €
const STEPS = 3;

const LV = {
  server: 'Home Assistant serveris',
  lighting: 'Gudrie slēdži', heating: 'Apkures kontrole', security: 'Kustības sensori', cameras: 'Kameras',
  blinds: 'Žalūzijas un aizkari', co2: 'CO₂ un temperatūras sensori', tempSensors: 'Temperatūras sensori',
  recuperator: 'Rekuperatora / siltumsūkņa vadība', plugs: 'Gudrās rozetes', other: 'Citas ierīces',
  pcs: 'gab.', msg: 'Aprēķins no kalkulatora', roomsTxt: 'Telpas', bedroomsTxt: 'Guļamistabas',
};

const DICT = {
  ru: {
    skip: 'Перейти к содержимому', 'back.home': '← На главную',
    title: 'Калькулятор стоимости', subtitle: 'Рассчитайте примерную стоимость установки умного дома',
    step: 'Шаг', rooms: 'Количество комнат', bedrooms: 'Количество спален',
    select: 'Выберите возможности автоматизации', result: 'Расчёт вашего умного дома',
    devices: 'Примерное кол-во устройств', install: 'Стоимость установки', total: 'Стоимость проекта',
    disclaimer: '* Цены ориентировочные. Точное предложение вы получите после консультации.',
    quote: 'Запросить точное предложение', back: 'Назад', next: 'Далее',
    'nav.faq': 'Вопросы', 'nav.portal': 'Кабинет клиента', 'nav.contact': 'Контакты',
    server: 'Сервер Home Assistant',
    lighting: 'Умные выключатели', heating: 'Управление отоплением', security: 'Датчики движения', cameras: 'Камеры',
    blinds: 'Жалюзи и шторы', co2: 'Датчики CO₂ и температуры', tempSensors: 'Датчики температуры',
    recuperator: 'Управление рекуператором / тепловым насосом', plugs: 'Умные розетки', other: 'Другие устройства',
    pcs: 'шт.', msg: 'Расчёт из калькулятора', roomsTxt: 'Комнат', bedroomsTxt: 'Спален',
  },
  en: {
    skip: 'Skip to content', 'back.home': '← Home',
    title: 'Cost Calculator', subtitle: 'Calculate the approximate cost of smart home installation',
    step: 'Step', rooms: 'Number of rooms', bedrooms: 'Number of bedrooms',
    select: 'Select automation options', result: 'Your smart home estimate',
    devices: 'Approximate device count', install: 'Installation cost', total: 'Project cost',
    disclaimer: "* Prices are approximate. You'll receive an exact quote after consultation.",
    quote: 'Request an exact quote', back: 'Back', next: 'Next',
    'nav.faq': 'FAQ', 'nav.portal': 'Client portal', 'nav.contact': 'Contact',
    server: 'Home Assistant server',
    lighting: 'Smart switches', heating: 'Heating control', security: 'Motion sensors', cameras: 'Cameras',
    blinds: 'Blinds & curtains', co2: 'CO₂ & temperature sensors', tempSensors: 'Temperature sensors',
    recuperator: 'Recuperator / heat pump control', plugs: 'Smart plugs', other: 'Other devices',
    pcs: 'pcs', msg: 'Estimate from the calculator', roomsTxt: 'Rooms', bedroomsTxt: 'Bedrooms',
  },
};

const $ = (id) => document.getElementById(id);
let lang = detectLang();
let step = 1;
const selected = new Set(['lighting']);

const t = (key) => (lang !== 'lv' && DICT[lang][key]) || LV[key] || key;
const eur = (n) => `€${n.toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ru' ? 'ru-RU' : 'lv-LV')}`;

function compute() {
  const rooms = Number($('rooms').value);
  const bedrooms = Number($('bedrooms').value);
  const items = [...selected].map((key) => {
    const r = RULES[key];
    const count = r.base + r.perRoom * rooms + r.perBedroom * bedrooms;
    return { key, count, cost: count * PRICE[key] };
  });
  const devices = 1 + items.reduce((s, i) => s + i.count, 0);
  const equipment = PRICE.server + items.reduce((s, i) => s + i.cost, 0);
  const install = INSTALL_BASE + devices * INSTALL_PER_DEVICE;
  return { rooms, bedrooms, items, devices, install, total: equipment + install };
}

function renderOptions() {
  // CO₂ sensors already measure temperature, so separate temperature sensors are hidden then.
  const list = OPTIONS.filter((k) => !(k === 'tempSensors' && selected.has('co2')));
  $('options').innerHTML = list
    .map((k) => `<label class="opt"><input type="checkbox" value="${k}"${selected.has(k) ? ' checked' : ''}><span>${t(k)}</span></label>`)
    .join('');
}

function line(name, count, unit) {
  const li = document.createElement('li');
  const a = document.createElement('span');
  const b = document.createElement('span');
  a.textContent = name;
  b.textContent = `${count} ${t('pcs')} × ${eur(unit)} = ${eur(count * unit)}`;
  li.append(a, b);
  return li;
}

function renderResult() {
  const r = compute();
  const ul = $('lines');
  ul.replaceChildren(line(t('server'), 1, PRICE.server), ...r.items.map((i) => line(t(i.key), i.count, PRICE[i.key])));
  $('sum-devices').textContent = `~${r.devices}`;
  $('sum-install').textContent = eur(r.install);
  $('sum-total').textContent = eur(r.total);
}

function show(n) {
  step = n;
  document.querySelectorAll('.calc-step').forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
  $('step-no').textContent = String(n);
  $('bar').style.width = `${(n / STEPS) * 100}%`;
  $('prev').hidden = n === 1;
  $('next').hidden = n === STEPS;
  if (n === 2) renderOptions();
  if (n === 3) renderResult();
}

function setLang(next) {
  lang = next;
  saveLang(next);
  translateDom(document, DICT, next);
  document.querySelectorAll('.lang-switch button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === next)));
  const url = new URL(location.href);
  if (next === 'lv') url.searchParams.delete('lang');
  else url.searchParams.set('lang', next);
  history.replaceState(null, '', url);
  $('quote').href = next === 'lv' ? '/kontakti/' : `/kontakti/?lang=${next}`;
  show(step);
}

for (const id of ['rooms', 'bedrooms']) {
  $(id).addEventListener('input', () => { $(`${id}-out`).textContent = $(id).value; });
}

$('options').addEventListener('change', (e) => {
  const k = e.target.value;
  if (e.target.checked) {
    selected.add(k);
    if (k === 'co2') selected.delete('tempSensors');
  } else {
    selected.delete(k);
  }
  if (k === 'co2') renderOptions();
});

$('prev').addEventListener('click', () => show(Math.max(1, step - 1)));
$('next').addEventListener('click', () => {
  if (step === 2 && selected.size === 0) return;
  show(Math.min(STEPS, step + 1));
});

// Hand the estimate to the contact form on the main page.
$('quote').addEventListener('click', () => {
  const r = compute();
  const parts = r.items.map((i) => `${t(i.key)}: ${i.count}`).join(', ');
  const text = `${t('msg')}: ${t('roomsTxt')} ${r.rooms}, ${t('bedroomsTxt')} ${r.bedrooms}. ${parts}. ${t('total')}: ~${eur(r.total)}.`;
  try { sessionStorage.setItem('shl_calc', text); } catch { /* storage blocked */ }
});

document.querySelectorAll('.lang-switch button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
$('year').textContent = String(new Date().getFullYear());
if (lang !== 'lv') setLang(lang);
else show(1);
