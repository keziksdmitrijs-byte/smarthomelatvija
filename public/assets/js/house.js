// Interactive house: buttons change the picture, a phone notification explains what happened.
// Language follows <html lang>; site.js fires 'shl:lang' when it changes.

const L = () => (['lv', 'ru', 'en'].includes(document.documentElement.lang) ? document.documentElement.lang : 'lv');
const $ = (id) => document.getElementById(id);

const TXT = {
  lv: {
    rooms: { bed: 'Guļamistaba', tech: 'Tehniskā telpa', liv: 'Viesistaba', kit: 'Virtuve' },
    tg: { light: 'Gaisma', gate: 'Vārti', heat: 'Apkure', vent: 'Ventilācija', blinds: 'Žalūzijas', alarm: 'Apsardze', leak: 'Noplūde', night: 'Nakts' },
    sc: { leave: 'Es aizbraucu', home: 'Es atgriežos', sleep: 'Labu nakti' },
    app: 'Mājas',
    hint: 'Spiediet pogas zemāk — attēlā redzēsiet, kas notiek.',
    n: {
      light1: 'Gaisma ieslēgta visās telpās. Ikdienā to izdara kustības sensori.',
      light0: 'Gaisma izslēgta.',
      gate1: 'Vārti atveras — mašīna iebrauc. Var arī automātiski, kad piebraucat.',
      gate0: 'Vārti aizvērti.',
      heat1: 'Apkure sasilda viesistabu līdz 22 °C lētākajās elektrības stundās.',
      heat0: 'Apkure ekonomijas režīmā — 19 °C.',
      vent1: 'CO₂ bija par augstu → rekuperators strādā jaudīgāk, gaiss kļūst svaigs.',
      vent0: 'Ventilācija minimālā režīmā.',
      blinds1: 'Žalūzijas nolaistas.',
      blinds0: 'Žalūzijas paceltas.',
      alarm1: 'Apsardze ieslēgta. Ja kāds ienāks — ziņa telefonā un ieraksts no kameras.',
      alarm0: 'Apsardze izslēgta.',
      leak1: 'Virtuvē noplūde! Ūdens jau ir aizvērts automātiski.',
      leak0: 'Noplūde novērsta, ūdens atkal ieslēgts.',
      night1: 'Iestājusies nakts.',
      night0: 'Ir diena.',
      leave: 'Jūs aizbraucāt: gaisma izslēgta, apkure ekonomijas režīmā, apsardze ieslēgta.',
      home: 'Laipni lūgti mājās! Vārti atvērti, māja jau silta, gaisma ieslēgta.',
      sleep: 'Labu nakti: gaisma izslēgta, žalūzijas nolaistas, apsardze ieslēgta.',
    },
    title: 'Gudrās mājas ilustrācija',
  },
  ru: {
    rooms: { bed: 'Спальня', tech: 'Техпомещение', liv: 'Гостиная', kit: 'Кухня' },
    tg: { light: 'Свет', gate: 'Ворота', heat: 'Отопление', vent: 'Вентиляция', blinds: 'Жалюзи', alarm: 'Охрана', leak: 'Протечка', night: 'Ночь' },
    sc: { leave: 'Я уехал', home: 'Я вернулся', sleep: 'Спокойной ночи' },
    app: 'Дом',
    hint: 'Нажимайте кнопки ниже — на картинке увидите, что происходит.',
    n: {
      light1: 'Свет включён во всех комнатах. В жизни это делают датчики движения.',
      light0: 'Свет выключен.',
      gate1: 'Ворота открываются — машина заезжает. Можно и автоматически, когда вы подъезжаете.',
      gate0: 'Ворота закрыты.',
      heat1: 'Отопление прогревает гостиную до 22 °C в самые дешёвые часы.',
      heat0: 'Отопление в экономном режиме — 19 °C.',
      vent1: 'CO₂ был слишком высоким → рекуператор работает сильнее, воздух становится свежим.',
      vent0: 'Вентиляция на минимуме.',
      blinds1: 'Жалюзи опущены.',
      blinds0: 'Жалюзи подняты.',
      alarm1: 'Охрана включена. Если кто-то войдёт — сообщение на телефон и запись с камеры.',
      alarm0: 'Охрана выключена.',
      leak1: 'Протечка на кухне! Вода уже перекрыта автоматически.',
      leak0: 'Протечка устранена, вода снова включена.',
      night1: 'Наступила ночь.',
      night0: 'Сейчас день.',
      leave: 'Вы уехали: свет выключен, отопление в экономном режиме, охрана включена.',
      home: 'С возвращением! Ворота открыты, дом уже тёплый, свет включён.',
      sleep: 'Спокойной ночи: свет выключен, жалюзи опущены, охрана включена.',
    },
    title: 'Иллюстрация умного дома',
  },
  en: {
    rooms: { bed: 'Bedroom', tech: 'Utility room', liv: 'Living room', kit: 'Kitchen' },
    tg: { light: 'Lights', gate: 'Gate', heat: 'Heating', vent: 'Ventilation', blinds: 'Blinds', alarm: 'Alarm', leak: 'Leak', night: 'Night' },
    sc: { leave: "I'm leaving", home: "I'm home", sleep: 'Good night' },
    app: 'Home',
    hint: 'Press the buttons below — the picture shows what happens.',
    n: {
      light1: 'Lights on in every room. Day to day, motion sensors do this.',
      light0: 'Lights off.',
      gate1: 'The gate opens and the car drives in. It can open by itself as you arrive.',
      gate0: 'Gate closed.',
      heat1: 'Heating warms the living room to 22 °C in the cheapest electricity hours.',
      heat0: 'Heating in eco mode — 19 °C.',
      vent1: 'CO₂ was too high → the recuperator runs harder and the air gets fresh.',
      vent0: 'Ventilation at minimum.',
      blinds1: 'Blinds down.',
      blinds0: 'Blinds up.',
      alarm1: 'Alarm on. If someone comes in — a message on your phone and a camera recording.',
      alarm0: 'Alarm off.',
      leak1: 'Leak in the kitchen! The water has already been shut off automatically.',
      leak0: 'Leak fixed, water back on.',
      night1: "It's night.",
      night0: "It's daytime.",
      leave: "You've left: lights off, heating in eco mode, alarm on.",
      home: 'Welcome home! Gate open, the house is already warm, lights on.',
      sleep: 'Good night: lights off, blinds down, alarm on.',
    },
    title: 'Smart home illustration',
  },
};

const ICON = {
  light: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3Z"/>',
  gate: '<path d="M3 21V8M21 21V8M3 12h18M7 12v9M11 12v9M15 12v9M19 12v9"/>',
  heat: '<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0Z"/>',
  vent: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7"/>',
  blinds: '<path d="M4 3h16M5 3v14M19 3v14M5 7h14M5 11h14M5 15h14M12 17v4"/>',
  alarm: '<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8.2 7.5 9.5 4.3-1.3 7.5-5 7.5-9.5V6Z"/>',
  leak: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
  night: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
};
const KEYS = ['light', 'gate', 'heat', 'vent', 'blinds', 'alarm', 'leak', 'night'];

const st = { light: false, gate: false, heat: false, vent: false, blinds: false, alarm: false, leak: false, night: false };
let temp = 19;
let co2 = 1150;
let anim = null;
let leakTimer = null;
let notifTimer = null;
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function fmt(n) {
  return L() === 'en' ? n.toFixed(1) : n.toFixed(1).replace('.', ',');
}

function notify(text) {
  const box = $('notif');
  if (!box) return;
  box.querySelector('.notif-txt b').textContent = TXT[L()].app;
  box.querySelector('.notif-txt span').textContent = text;
  box.classList.add('show');
  clearTimeout(notifTimer);
  notifTimer = setTimeout(() => box.classList.remove('show'), 5000);
}

function animateNumbers() {
  cancelAnimationFrame(anim);
  const tT = st.heat ? 22 : 19;
  const tC = st.vent ? 620 : 1150;
  if (reduce()) { temp = tT; co2 = tC; paintNumbers(); return; }
  const tick = () => {
    temp += (tT - temp) * 0.06;
    co2 += (tC - co2) * 0.06;
    if (Math.abs(tT - temp) < 0.05) temp = tT;
    if (Math.abs(tC - co2) < 2) co2 = tC;
    paintNumbers();
    if (temp !== tT || co2 !== tC) anim = requestAnimationFrame(tick);
  };
  anim = requestAnimationFrame(tick);
}
function paintNumbers() {
  $('h-temp').textContent = fmt(Math.round(temp * 10) / 10);
  $('h-co2-val').textContent = String(Math.round(co2 / 10) * 10);
  const box = $('h-co2');
  box.classList.toggle('bad', co2 > 1000);
  box.classList.toggle('good', co2 < 800);
}

function paint() {
  const h = $('house');
  h.classList.toggle('light-on', st.light);
  h.classList.toggle('gate-open', st.gate);
  h.classList.toggle('heat-on', st.heat);
  h.classList.toggle('vent-on', st.vent);
  h.classList.toggle('blinds-down', st.blinds);
  h.classList.toggle('alarm-on', st.alarm);
  h.classList.toggle('is-night', st.night);
  h.classList.toggle('leak', st.leak);
  if (!st.leak) h.classList.remove('valve-closed');
  document.querySelectorAll('.tgl').forEach((b) => b.setAttribute('aria-pressed', String(st[b.dataset.k])));
  animateNumbers();
}

function set(k, v, silent) {
  st[k] = v;
  const h = $('house');
  if (k === 'gate' && v) setTimeout(() => h.classList.add('car-in'), 300);
  if (k === 'leak') {
    clearTimeout(leakTimer);
    if (v) leakTimer = setTimeout(() => h.classList.add('valve-closed'), reduce() ? 0 : 1300);
  }
  paint();
  if (!silent) notify(TXT[L()].n[k + (v ? '1' : '0')]);
}

function scene(name) {
  const h = $('house');
  if (name === 'leave') {
    Object.assign(st, { light: false, gate: false, heat: false, vent: false, blinds: true, alarm: true });
    h.classList.remove('car-in');
  } else if (name === 'home') {
    Object.assign(st, { light: true, gate: true, heat: true, vent: true, blinds: false, alarm: false });
    setTimeout(() => h.classList.add('car-in'), 300);
  } else if (name === 'sleep') {
    Object.assign(st, { light: false, gate: false, heat: true, vent: true, blinds: true, alarm: true, night: true });
  }
  paint();
  notify(TXT[L()].n[name]);
}

function labels() {
  const t = TXT[L()];
  document.querySelectorAll('#house [data-h]').forEach((el) => { el.textContent = t.rooms[el.dataset.h]; });
  const title = $('house-title');
  if (title) title.textContent = t.title;
  document.querySelectorAll('.tgl').forEach((b) => { b.querySelector('span').textContent = t.tg[b.dataset.k]; });
  document.querySelectorAll('.scene').forEach((b) => { b.textContent = t.sc[b.dataset.s]; });
}

function build() {
  const tg = $('toggles');
  tg.innerHTML = KEYS.map((k) => `<button type="button" class="tgl${k === 'leak' ? ' warn' : ''}" data-k="${k}" aria-pressed="false"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg><span></span></button>`).join('');
  $('scenes').innerHTML = ['leave', 'home', 'sleep'].map((s) => `<button type="button" class="scene" data-s="${s}"></button>`).join('');
  tg.addEventListener('click', (e) => {
    const b = e.target.closest('.tgl');
    if (b) set(b.dataset.k, !st[b.dataset.k]);
  });
  $('scenes').addEventListener('click', (e) => {
    const b = e.target.closest('.scene');
    if (b) scene(b.dataset.s);
  });
}

if ($('house') && $('toggles')) {
  build();
  labels();
  paint();
  const hintBox = $('notif');
  const setHint = () => { hintBox.querySelector('.notif-txt b').textContent = TXT[L()].app; hintBox.querySelector('.notif-txt span').textContent = TXT[L()].hint; };
  setHint();
  document.addEventListener('shl:lang', () => { labels(); paintNumbers(); setHint(); });
}
