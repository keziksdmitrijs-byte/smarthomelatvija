// Interactive parts of the main page: demo panel, "what matters to you" picker,
// topic chips in the contact form and the mobile action bar.
// Language follows <html lang>, which site.js sets; site.js fires 'shl:lang' on change.

const L = () => (['lv', 'ru', 'en'].includes(document.documentElement.lang) ? document.documentElement.lang : 'lv');
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TXT = {
  lv: {
    closed: 'Aizvērti', open: 'Atvērti', opening: 'Atveras…', closing: 'Aizveras…', btnOpen: 'Atvērt', btnClose: 'Aizvērt',
    logGate: 'Vārti atvērti no telefona. Tos var atvērt arī automātiski, kad piebraucat.',
    logTemp: (t) => `Viesistabā uzstādīti ${t} °C. Apkure to noturēs lētākajās stundās.`,
    boost: 'Ieslēgt jaudīgāk', auto: 'Atpakaļ uz auto',
    logBoost: 'Rekuperators strādā jaudīgāk — CO₂ krītas. Ikdienā tas notiek pats.',
    logAuto: 'Ventilācija atkal automātiskā režīmā.',
    ok: 'Viss kārtībā', leak: 'Noplūde! Ūdens aizvērts', simulate: 'Simulēt noplūdi', reset: 'Atjaunot',
    logLeak: 'Sensors pamanīja ūdeni → vārsts aizvēra ūdeni → jums telefonā atnāca ziņa.',
    logOk: 'Viss atkal kārtībā.',
    pick: 'Izvēlieties vismaz vienu no augšējām kartītēm.',
    resTitle: 'Lūk, ko jūs iegūsiet',
    what: 'Kā tas strādās', need: 'Kas tiks uzstādīts',
    cta: 'Pieteikt konsultāciju ar šo izvēli', calc: 'Aprēķināt izmaksas',
    note: 'Precīzu sastāvu un cenu saskaņosim konsultācijā.',
    msg: (list) => `Mani interesē: ${list}.`,
    topicsPrefix: 'Interesē',
  },
  ru: {
    closed: 'Закрыты', open: 'Открыты', opening: 'Открываются…', closing: 'Закрываются…', btnOpen: 'Открыть', btnClose: 'Закрыть',
    logGate: 'Ворота открыты с телефона. Можно и автоматически — когда вы подъезжаете.',
    logTemp: (t) => `В гостиной установлено ${t} °C. Отопление удержит её в самые дешёвые часы.`,
    boost: 'Включить сильнее', auto: 'Вернуть авто',
    logBoost: 'Рекуператор работает сильнее — CO₂ падает. В обычной жизни это происходит само.',
    logAuto: 'Вентиляция снова в автоматическом режиме.',
    ok: 'Всё в порядке', leak: 'Протечка! Вода перекрыта', simulate: 'Смоделировать протечку', reset: 'Сбросить',
    logLeak: 'Датчик заметил воду → кран перекрыл воду → вам на телефон пришло сообщение.',
    logOk: 'Снова всё в порядке.',
    pick: 'Выберите хотя бы одну карточку выше.',
    resTitle: 'Вот что вы получите',
    what: 'Как это будет работать', need: 'Что установим',
    cta: 'Записаться на консультацию с этим выбором', calc: 'Рассчитать стоимость',
    note: 'Точный состав и цену согласуем на консультации.',
    msg: (list) => `Меня интересует: ${list}.`,
    topicsPrefix: 'Интересует',
  },
  en: {
    closed: 'Closed', open: 'Open', opening: 'Opening…', closing: 'Closing…', btnOpen: 'Open', btnClose: 'Close',
    logGate: 'Gate opened from the phone. It can also open by itself as you drive up.',
    logTemp: (t) => `Living room set to ${t} °C. Heating will hold it during the cheapest hours.`,
    boost: 'Boost', auto: 'Back to auto',
    logBoost: 'The recuperator runs harder — CO₂ is dropping. Normally this happens by itself.',
    logAuto: 'Ventilation is back in automatic mode.',
    ok: 'All good', leak: 'Leak! Water shut off', simulate: 'Simulate a leak', reset: 'Reset',
    logLeak: 'The sensor detected water → the valve shut off the water → you got a message on your phone.',
    logOk: 'All good again.',
    pick: 'Pick at least one card above.',
    resTitle: "Here's what you get",
    what: 'How it will work', need: "What we'll install",
    cta: 'Book a consultation with this choice', calc: 'Estimate the cost',
    note: "We'll agree the exact set-up and price at the consultation.",
    msg: (list) => `I'm interested in: ${list}.`,
    topicsPrefix: 'Interested in',
  },
};

const ICONS = {
  security: '<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8.2 7.5 9.5 4.3-1.3 7.5-5 7.5-9.5V6L12 3Z"/><path d="m9 12 2 2 4-4"/>',
  heating: '<path d="M12 3v10.5a3.5 3.5 0 1 0 0 0"/><circle cx="12" cy="17" r="3.5"/><path d="M12 3a2 2 0 0 1 2 2v8"/><path d="M10 5a2 2 0 0 1 2-2"/>',
  air: '<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h7"/>',
  water: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
  light: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3Z"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
};

// Plain-language goals. Each: title, subtitle, what you get, what gets installed.
const GOALS = [
  {
    id: 'security',
    lv: ['Drošība mājās', 'Vārti, durvis, kameras', ['Vārtus un durvis atverat no telefona — arī viesiem no attāluma', 'Ziņa telefonā, ja kāds ienāk, kamēr neesat mājās', 'Kameru ieraksti glabājas mājās, nevis svešā mākonī'], ['Vārtu vadības relejs', 'Durvju un kustības sensori', 'Kameras ar lokālu ierakstu']],
    ru: ['Безопасность дома', 'Ворота, двери, камеры', ['Ворота и двери открываете с телефона — и гостям на расстоянии', 'Сообщение на телефон, если кто-то вошёл, пока вас нет', 'Записи камер хранятся дома, а не в чужом облаке'], ['Реле управления воротами', 'Датчики дверей и движения', 'Камеры с локальной записью']],
    en: ['Home security', 'Gate, doors, cameras', ['Open the gate and doors from your phone — even for guests, remotely', 'A message on your phone if someone comes in while you are away', 'Camera recordings stay at home, not in someone else’s cloud'], ['Gate control relay', 'Door and motion sensors', 'Cameras with local recording']],
  },
  {
    id: 'heating',
    lv: ['Lētāka apkure', 'Silti, bet par mazāku cenu', ['Apkure strādā elektrības lētākajās stundās', 'Katrai telpai sava temperatūra', 'Aizbraucot māja pati pazemina temperatūru un pirms atgriešanās sasilst'], ['Temperatūras sensori telpās', 'Siltumsūkņa vai katla vadība', 'Termostati vai vārsti radiatoriem / grīdai']],
    ru: ['Дешевле отопление', 'Тепло, но дешевле', ['Отопление работает в самые дешёвые часы электричества', 'Своя температура в каждой комнате', 'Когда уезжаете — дом сам снижает температуру и прогревается к возвращению'], ['Датчики температуры в комнатах', 'Управление тепловым насосом или котлом', 'Термостаты или клапаны радиаторов / пола']],
    en: ['Cheaper heating', 'Warm, but for less', ['Heating runs in the cheapest electricity hours', 'Each room has its own temperature', 'When you leave, the house lowers the temperature and warms up before you return'], ['Room temperature sensors', 'Heat pump or boiler control', 'Thermostats or valves for radiators / floor']],
  },
  {
    id: 'air',
    lv: ['Svaigs gaiss', 'Labs gaiss katrā istabā', ['Ventilācija pati pastiprinās, kad gaiss kļūst smags', 'Naktī klusāk, dienā jaudīgāk', 'Atgādinājums, kad jāmaina filtri'], ['CO₂ un mitruma sensori', 'Rekuperatora vadība']],
    ru: ['Свежий воздух', 'Хороший воздух в каждой комнате', ['Вентиляция сама усиливается, когда воздух становится тяжёлым', 'Ночью тише, днём сильнее', 'Напоминание, когда пора менять фильтры'], ['Датчики CO₂ и влажности', 'Управление рекуператором']],
    en: ['Fresh air', 'Good air in every room', ['Ventilation boosts itself when the air gets stuffy', 'Quieter at night, stronger by day', 'A reminder when filters need changing'], ['CO₂ and humidity sensors', 'Recuperator control']],
  },
  {
    id: 'water',
    lv: ['Aizsardzība pret noplūdēm', 'Nav applūdušas grīdas', ['Sensors pamana ūdeni zem izlietnes vai pie katla', 'Vārsts pats aizver ūdeni', 'Ziņa telefonā uzreiz — arī, ja esat prom'], ['Noplūdes sensori', 'Motorizēts ūdens vārsts']],
    ru: ['Защита от протечек', 'Никаких затопленных полов', ['Датчик замечает воду под раковиной или у котла', 'Кран сам перекрывает воду', 'Сообщение на телефон сразу — даже если вас нет дома'], ['Датчики протечки', 'Кран с электроприводом']],
    en: ['Leak protection', 'No flooded floors', ['A sensor notices water under the sink or by the boiler', 'A valve shuts off the water by itself', 'A message on your phone right away — even when away'], ['Leak sensors', 'Motorised water valve']],
  },
  {
    id: 'light',
    lv: ['Gudrs apgaismojums', 'Gaisma, kad vajag', ['Gaisma ieslēdzas, kad ienākat, un izslēdzas pati', 'Naktī — maiga gaisma ceļā uz virtuvi', 'Visu māju var izslēgt ar vienu pogu pie durvīm'], ['Gudrie slēdži vai releji', 'Kustības sensori']],
    ru: ['Умное освещение', 'Свет, когда нужен', ['Свет включается, когда вы входите, и выключается сам', 'Ночью — мягкий свет по пути на кухню', 'Весь дом выключается одной кнопкой у двери'], ['Умные выключатели или реле', 'Датчики движения']],
    en: ['Smart lighting', 'Light when you need it', ['Lights turn on as you walk in and off by themselves', 'At night — soft light on the way to the kitchen', 'Turn off the whole house with one button by the door'], ['Smart switches or relays', 'Motion sensors']],
  },
  {
    id: 'phone',
    lv: ['Viss vienā telefonā', 'No jebkuras vietas', ['Viena lietotne visām ierīcēm — neatkarīgi no ražotāja', 'Droša piekļuve no jebkuras vietas, bez abonēšanas maksas', 'Vadība arī ar balsi vai sienas paneli'], ['Home Assistant serveris', 'Attālinātā piekļuve caur mūsu portālu']],
    ru: ['Всё в одном телефоне', 'Из любого места', ['Одно приложение для всех устройств — любых производителей', 'Безопасный доступ откуда угодно, без абонплаты', 'Управление также голосом или настенной панелью'], ['Сервер Home Assistant', 'Удалённый доступ через наш портал']],
    en: ['Everything in one phone', 'From anywhere', ['One app for all devices — whatever the brand', 'Secure access from anywhere, with no subscription', 'Control by voice or a wall panel too'], ['Home Assistant server', 'Remote access through our portal']],
  },
];

const selected = new Set();
const topics = new Set();
const g = (goal) => goal[L()];
const T = () => TXT[L()];
const icon = (id) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id]}</svg>`;
const check = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 10 17l9-10"/></svg>';

/* ---------- Demo panel ---------- */
const panel = { gate: false, busy: false, temp: 21.5, boost: false, co2: 640, leak: false };
let co2Timer = null;

function fmt(n) {
  return L() === 'en' ? n.toFixed(1) : n.toFixed(1).replace('.', ',');
}
function log(text) {
  const el = $('hp-log');
  if (el) el.textContent = text;
}
function renderPanel() {
  if (!$('hp-gate')) return;
  const t = T();
  $('hp-gate-state').textContent = panel.busy ? (panel.gate ? t.closing : t.opening) : panel.gate ? t.open : t.closed;
  $('hp-gate-btn').textContent = panel.gate ? t.btnClose : t.btnOpen;
  $('hp-gate-btn').disabled = panel.busy;
  $('hp-gate').classList.toggle('on', panel.gate);
  $('hp-temp').textContent = fmt(panel.temp);
  $('hp-co2').textContent = String(Math.round(panel.co2));
  $('hp-air-btn').textContent = panel.boost ? t.auto : t.boost;
  $('hp-leak-state').textContent = panel.leak ? t.leak : t.ok;
  $('hp-leak-btn').textContent = panel.leak ? t.reset : t.simulate;
  $('hp-leak').classList.toggle('alarm', panel.leak);
}
function initPanel() {
  if (!$('hp-gate')) return;
  $('hp-gate-btn').addEventListener('click', () => {
    panel.busy = true;
    renderPanel();
    setTimeout(() => {
      panel.gate = !panel.gate;
      panel.busy = false;
      renderPanel();
      if (panel.gate) log(T().logGate);
    }, 900);
  });
  const step = (d) => {
    panel.temp = Math.min(26, Math.max(16, panel.temp + d));
    renderPanel();
    log(T().logTemp(fmt(panel.temp)));
  };
  $('hp-temp-down').addEventListener('click', () => step(-0.5));
  $('hp-temp-up').addEventListener('click', () => step(0.5));
  $('hp-air-btn').addEventListener('click', () => {
    panel.boost = !panel.boost;
    clearInterval(co2Timer);
    const target = panel.boost ? 480 : 640;
    co2Timer = setInterval(() => {
      panel.co2 += (target - panel.co2) * 0.25;
      if (Math.abs(target - panel.co2) < 2) { panel.co2 = target; clearInterval(co2Timer); }
      renderPanel();
    }, 250);
    renderPanel();
    log(panel.boost ? T().logBoost : T().logAuto);
  });
  $('hp-leak-btn').addEventListener('click', () => {
    panel.leak = !panel.leak;
    renderPanel();
    log(panel.leak ? T().logLeak : T().logOk);
  });
  renderPanel();
}

/* ---------- Goals picker ---------- */
function renderGoals() {
  const list = $('goals-list');
  if (!list) return;
  list.innerHTML = GOALS.map((goal) => {
    const [title, sub] = g(goal);
    const on = selected.has(goal.id);
    return `<button type="button" class="goal" data-id="${goal.id}" aria-pressed="${on}">
      <span class="g-ico">${icon(goal.id)}</span>
      <span><span class="g-t">${esc(title)}</span><span class="g-s">${esc(sub)}</span></span>
      <span class="g-check">${on ? check : ''}</span>
    </button>`;
  }).join('');
  renderResult();
}
function renderResult() {
  const box = $('goal-result');
  if (!box) return;
  if (!selected.size) { box.innerHTML = ''; return; }
  const t = T();
  const chosen = GOALS.filter((x) => selected.has(x.id));
  const items = chosen.map((goal) => {
    const [title, , gets, needs] = g(goal);
    return `<div class="gr-item"><h4>${esc(title)}</h4>
      <ul>${gets.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="gr-need">${esc(t.need)}: ${esc(needs.join(', '))}</p></div>`;
  }).join('');
  const calcHref = L() === 'lv' ? '/calculator/' : `/calculator/?lang=${L()}`;
  box.innerHTML = `<h3>${esc(t.resTitle)}</h3><div class="gr-grid">${items}</div>
    <div class="gr-actions">
      <button type="button" class="btn btn-lime btn-lg" id="goal-cta">${esc(t.cta)}</button>
      <a class="btn btn-ghost-dark btn-lg" href="${calcHref}">${esc(t.calc)}</a>
      <span class="hint">${esc(t.note)}</span>
    </div>`;
  $('goal-cta').addEventListener('click', () => {
    try { sessionStorage.setItem('shl_topics', JSON.stringify([...selected])); } catch { /* storage blocked */ }
    location.href = L() === 'lv' ? '/kontakti/' : `/kontakti/?lang=${L()}`;
  });
}
function initGoals() {
  const list = $('goals-list');
  if (!list) return;
  list.addEventListener('click', (e) => {
    const b = e.target.closest('.goal');
    if (!b) return;
    const id = b.dataset.id;
    if (selected.has(id)) selected.delete(id); else selected.add(id);
    renderGoals();
    list.querySelector(`[data-id="${id}"]`)?.focus();
  });
  renderGoals();
}

/* ---------- Contact form topics ---------- */
function renderTopics() {
  const box = $('topic-chips');
  if (!box) return;
  box.innerHTML = GOALS.map((goal) => `<button type="button" class="topic-chip" data-id="${goal.id}" aria-pressed="${topics.has(goal.id)}">${esc(g(goal)[0])}</button>`).join('');
}
function initTopics() {
  const box = $('topic-chips');
  if (!box) return;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('.topic-chip');
    if (!b) return;
    const id = b.dataset.id;
    if (topics.has(id)) topics.delete(id); else topics.add(id);
    renderTopics();
    box.querySelector(`[data-id="${id}"]`)?.focus();
  });
  // Runs before site.js's submit handler (registered first): add chosen topics to the message.
  try {
    const saved = JSON.parse(sessionStorage.getItem('shl_topics') || '[]');
    saved.forEach((id) => GOALS.some((x) => x.id === id) && topics.add(id));
    sessionStorage.removeItem('shl_topics');
  } catch { /* storage blocked */ }
  const form = $('contact-form');
  form.addEventListener('submit', () => {
    if (!topics.size) return;
    const msg = $('c-msg');
    const names = GOALS.filter((x) => topics.has(x.id)).map((x) => g(x)[0]).join(', ');
    const line = `${T().topicsPrefix}: ${names}.`;
    if (!msg.value.includes(line)) msg.value = msg.value.trim() ? `${line}\n${msg.value}` : line;
  });
  form.addEventListener('reset', () => { topics.clear(); setTimeout(renderTopics); });
  renderTopics();
}

/* ---------- Mobile action bar ---------- */
function initBar() {
  const bar = $('mobile-bar');
  const contact = $('contact');
  if (!bar || !contact || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) bar.classList.toggle('hide', en.isIntersecting);
  }, { threshold: 0.15 });
  io.observe(contact);
}

initPanel();
initGoals();
initTopics();
initBar();

document.addEventListener('shl:lang', () => {
  renderPanel();
  renderGoals();
  renderTopics();
  log('');
});
