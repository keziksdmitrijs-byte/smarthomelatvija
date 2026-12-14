import { detectLang, saveLang, translateDom } from './i18n.js';
import './interactive.js';
import './house.js';

const DICT = {
  ru: {
    skip: 'Перейти к содержимому',
    'nav.menu': 'Меню', 'nav.about': 'Почему мы', 'nav.services': 'Услуги', 'nav.cases': 'Примеры',
    'nav.remote': 'Удалённый доступ', 'nav.faq': 'Вопросы', 'nav.contact': 'Контакты', 'nav.portal': 'Кабинет клиента',
    'hero.eyebrow': 'Установка и поддержка Home Assistant',
    'hero.title': 'Умный дом —<br>просто и недорого',
    'hero.lead': 'Делаем ваш дом умнее, безопаснее и экономичнее. Система работает локально, без ежемесячной платы — и ей можно управлять с телефона откуда угодно.',
    'cta.calc': 'Рассчитать стоимость', 'cta.contact': 'Связаться',
    'hero.f1': 'Открытое ПО', 'hero.f2': '3000+ интеграций', 'hero.f3': 'Без абонентской платы',
    'panel.aria': 'Пример панели умного дома', 'panel.title': 'Дом',
    'panel.gate': 'Въездные ворота', 'panel.gate.state': 'Закрыты', 'panel.gate.btn': 'Открыть',
    'panel.living': 'Гостиная', 'panel.living.note': 'Отопление: режим дешёвых часов',
    'panel.air': 'Воздух в спальне', 'panel.air.note': 'Рекуператор подстраивается сам',
    'panel.leak': 'Протечка воды', 'panel.leak.state': 'Всё в порядке', 'panel.leak.note': 'Кран перекроется сам',
    'about.title': 'Почему выбирают наше решение',
    'about.lead': 'Мы работаем с Home Assistant — открытой платформой, которая не привязана к одному производителю и работает у вас дома, а не в чьём-то облаке.',
    'about.1.t': 'Открытый код', 'about.1.d': 'Полностью бесплатное ПО с активным сообществом и постоянным развитием.',
    'about.2.t': 'Небольшие затраты', 'about.2.d': 'Умные устройства стоят чуть дороже обычных выключателей, но экономят на прокладке кабеля и работе электрика.',
    'about.3.t': '3000+ интеграций', 'about.3.d': 'Подключаем почти любое умное устройство — независимо от производителя.',
    'about.4.t': 'Полная гибкость', 'about.4.d': 'Автоматизации подстраиваем под ваш быт, а не наоборот.',
    'about.5.t': 'Без абонентской платы', 'about.5.d': 'Разовое вложение — система работает без ежемесячных платежей.',
    'about.6.t': 'Безопасность и приватность', 'about.6.d': 'Система работает локально — ваши данные остаются у вас дома.',
    'save.title': 'Как умный дом экономит деньги',
    'save.lead': 'Экономия складывается из трёх частей: меньше электромонтажа, меньше потраченной энергии и меньше поломок.',
    'save.1.t': 'Экономия на электромонтаже', 'save.1.d': 'Умные устройства заменяют сложную традиционную проводку — меньше кабеля, меньше работы.',
    'save.2.t': 'Умное освещение', 'save.2.d': 'Свет выключается сам, когда в комнате никого нет. Остальное делают датчики движения и расписания.',
    'save.3.t': 'Отопление по цене электричества', 'save.3.d': 'Дом прогревается в дешёвые часы и экономит в дорогие — экономия до 30%.',
    'save.4.t': 'Без режима ожидания', 'save.4.d': 'Умные розетки отключают приборы, которые тратят энергию «во сне», — до 10% общего потребления.',
    'save.5.t': 'Защита от протечек', 'save.5.d': 'Датчик сообщает о протечке и сам перекрывает воду, пока не случился дорогой ремонт.',
    'save.6.t': 'Умная вентиляция и климат', 'save.6.d': 'Вентиляция работает по уровню CO₂ и уличной температуре — комфорт без лишнего расхода.',
    'cases.title': 'Примеры из жизни', 'cases.lead': 'Реальные задачи, которые мы решили дешевле «готового» решения из магазина.',
    'case.ours': 'Наше решение',
    'case1.t': 'Въездные ворота частного дома', 'case1.d': 'Ворота открываются сами, когда телефон въезжает в посёлок, — не нужно ждать у ворот.',
    'case1.a': 'Готовая SIM-система', 'case1.ap': '150 € + 5 €/мес.', 'case1.bp': '20 €', 'case1.s': 'Экономия ~130 € + 5 €/мес.',
    'case2.t': 'Циркуляционный насос для горячей воды', 'case2.d': 'Горячая вода из крана сразу. Насос включается, только когда дома есть люди и вода остыла ниже 40 °C.',
    'case2.a': 'Умный насос', 'case2.ap': '350 €', 'case2.b': 'Обычный насос + умная розетка', 'case2.bp': '128 €', 'case2.s': 'Экономия ~222 €',
    'case3.t': 'Датчики CO₂ для рекуператора', 'case3.d': 'Датчик в каждой комнате, рекуператор работает по худшему показанию — воздух хороший везде, а не в одной комнате.',
    'case3.a': 'Датчик производителя (1 комната)', 'case3.ap': '180 €', 'case3.b': '3 комнаты × 30 €', 'case3.bp': '90 €', 'case3.s': 'Вдвое дешевле и во всех комнатах',
    'process.title': 'Как мы работаем', 'process.cta': 'Записаться на консультацию',
    'p1.t': 'Консультация', 'p1.d': 'Разбираемся в ваших задачах и предлагаем лучшее решение для дома.',
    'p2.t': 'Проектирование', 'p2.d': 'Подробный проект со всеми нужными устройствами и стоимостью.',
    'p3.t': 'Установка', 'p3.d': 'Устанавливаем и настраиваем систему, включая удалённый доступ. Вам остаётся пользоваться.',
    'p4.t': 'Обслуживание', 'p4.d': 'Поддержка, обновления и расширение системы в любой момент.',
    'remote.eyebrow': 'Удалённый доступ', 'remote.title': 'Ваш дом в телефоне — откуда угодно',
    'remote.lead': 'Безопасный доступ к вашему Home Assistant через Cloudflare Tunnel: без открытия портов на роутере, без статического IP и без абонентской платы.',
    'remote.cta': 'Подключить удалённый доступ', 'remote.cta2': 'У меня уже есть подключение',
    'remote.1.t': 'Выберите адрес', 'remote.1.d': 'Например, <span class="mono">majas-nams.smarthomelatvija.lv</span>',
    'remote.2.t': 'Вставьте ключ', 'remote.2.d': 'Кабинет создаёт ваш личный ключ. Вы вставляете его в приложение Cloudflared в своём Home Assistant.',
    'remote.3.t': 'Открывайте дом откуда угодно', 'remote.3.d': 'Кабинет сам проверяет подключение. Если что-то не так — мы видим статус и помогаем.',
    'faq.title': 'Частые вопросы',
    'faq.q1': 'Что такое Home Assistant?',
    'faq.a1': 'Home Assistant — бесплатная платформа с открытым кодом для управления умным домом. Она работает локально у вас дома, обеспечивая максимальную безопасность и приватность, и поддерживает более 3000 интеграций с разными устройствами.',
    'faq.q2': 'Сколько стоит умный дом?',
    'faq.a2': 'Стоимость зависит от размера жилья и нужных функций. Простая система для квартиры — от ~400 EUR, полная автоматизация дома может стоить несколько тысяч. Воспользуйтесь нашим калькулятором для примерного расчёта.',
    'faq.q3': 'Нужен ли интернет для работы системы?',
    'faq.a3': 'Нет, Home Assistant работает полностью локально. Интернет нужен только для первоначальной установки и обновлений. Все автоматизации продолжают работать и без интернета.',
    'faq.q4': 'Какие устройства совместимы с Home Assistant?',
    'faq.a4': 'Home Assistant поддерживает более 3000 интеграций — устройства Zigbee, Z-Wave, Wi-Fi, Bluetooth и многие другие. Популярные бренды — IKEA, Xiaomi, Philips Hue, Sonoff, Shelly и многие другие — полностью совместимы.',
    'faq.q5': 'Сколько длится установка?',
    'faq.a5': 'Простую систему можно установить за несколько часов. Сложные проекты с большим количеством устройств и автоматизаций занимают 1–3 дня. Перед установкой мы всё подробно планируем, чтобы работа шла как можно быстрее.',
    'faq.q6': 'Смогу ли я сам добавлять устройства после установки?',
    'faq.a6': 'Да! Home Assistant создан для расширения. Мы научим вас основам, и вы сможете сами добавлять новые устройства и автоматизации. И конечно, мы всегда на связи, если понадобится помощь.',
    'faq.q7': 'Когда лучше всего задуматься об умном доме?',
    'faq.a7': 'Идеальный момент — до электромонтажных работ, например при ремонте или строительстве. Так можно правильно спланировать проводку, избежать лишних затрат и сразу подготовить всё для умного дома.',
    'contact.title': 'Давайте обсудим ваш дом', 'contact.lead': 'Оставьте контакты — я свяжусь с вами в течение 24 часов.',
    'form.name': 'Имя', 'form.phone': 'Телефон', 'form.email': 'E-mail', 'form.message': 'Расскажите о своём доме и пожеланиях',
    'form.send': 'Отправить', 'form.privacy': 'Ваши данные используются только для связи с вами.',
    'form.ok': 'Спасибо! Я свяжусь с вами в течение 24 часов.', 'form.err': 'Не удалось отправить. Пожалуйста, позвоните или напишите на e-mail.',
    'form.need': 'Укажите имя и телефон или e-mail.', 'form.sending': 'Отправляем…',
    'footer.calc': 'Калькулятор',
    'nav.solutions': 'Решения', 'nav.how': 'Как работаем',
    'demo.title': 'Попробуйте сами', 'demo.lead': 'Нажимайте кнопки — на картинке увидите, что происходит в доме, а на телефон придёт сообщение.',
    'demo.scenes': 'Готовые сценарии — одна кнопка, много действий', 'house.title': 'Иллюстрация умного дома',
    'more.title': 'Узнайте больше', 'more.sol': 'Почему Home Assistant, как он экономит деньги и реальные примеры с ценами.',
    'more.how': 'От консультации до готовой системы — 4 простых шага.', 'more.rem': 'Ваш дом в телефоне из любого места — без абонентской платы.',
    'cta.band': 'Готовы начать? Рассчитайте стоимость или напишите нам.',
    'sol.h1': 'Решения, которые экономят деньги и время', 'sol.lead': 'Home Assistant объединяет ваши устройства в одну систему, которая работает у вас дома. Вот почему это выгодно.',
    'how.h1': 'От идеи до готового дома', 'how.lead': 'Мы всё делаем за вас — вам остаётся пользоваться. А если нужно, помогаем и удалённо.',
    'title.home': 'Умный дом в Латвии — установка Home Assistant', 'title.sol': 'Решения и примеры', 'title.how': 'Как мы работаем и удалённый доступ',
    'title.faq': 'Частые вопросы', 'title.contact': 'Контакты',
    'nav.goals': 'Что это даст', 'panel.try': 'Попробуйте — нажимайте кнопки, как в своём телефоне',
    'goals.title': 'Что для вас важно?', 'goals.lead': 'Выберите одно или несколько — покажем, что именно даст вам умный дом. Без технических терминов.',
    'form.topics': 'Что вас интересует? (можно выбрать несколько)', 'bar.call': 'Позвонить', 'bar.request': 'Оставить заявку',
  },
  en: {
    skip: 'Skip to content',
    'nav.menu': 'Menu', 'nav.about': 'Why us', 'nav.services': 'Services', 'nav.cases': 'Cases',
    'nav.remote': 'Remote access', 'nav.faq': 'FAQ', 'nav.contact': 'Contact', 'nav.portal': 'Client portal',
    'hero.eyebrow': 'Home Assistant installation and support',
    'hero.title': 'A smart home —<br>simple and affordable',
    'hero.lead': 'We make your home smarter, safer and more energy-efficient. The system runs locally with no monthly fee — and you can control it from your phone anywhere.',
    'cta.calc': 'Estimate the cost', 'cta.contact': 'Get in touch',
    'hero.f1': 'Open-source software', 'hero.f2': '3000+ integrations', 'hero.f3': 'No subscription fee',
    'panel.aria': 'Example smart home panel', 'panel.title': 'Home',
    'panel.gate': 'Driveway gate', 'panel.gate.state': 'Closed', 'panel.gate.btn': 'Open',
    'panel.living': 'Living room', 'panel.living.note': 'Heating: cheap-hours mode',
    'panel.air': 'Bedroom air', 'panel.air.note': 'Ventilation adjusts itself',
    'panel.leak': 'Water leak', 'panel.leak.state': 'All clear', 'panel.leak.note': 'The valve closes by itself',
    'about.title': 'Why choose our solution',
    'about.lead': "We work with Home Assistant — an open platform that isn't tied to one manufacturer and runs in your home, not in someone else's cloud.",
    'about.1.t': 'Open source', 'about.1.d': 'Completely free software with an active community and constant development.',
    'about.2.t': 'Low cost', 'about.2.d': 'Smart devices cost a little more than ordinary switches but save on wiring and electrician work.',
    'about.3.t': '3000+ integrations', 'about.3.d': 'We connect almost any smart device, whatever the brand.',
    'about.4.t': 'Full flexibility', 'about.4.d': 'Automations fit your daily life, not the other way round.',
    'about.5.t': 'No subscription', 'about.5.d': 'A one-time investment — the system runs without monthly payments.',
    'about.6.t': 'Security and privacy', 'about.6.d': 'The system runs locally — your data stays in your home.',
    'save.title': 'How a smart home saves money',
    'save.lead': 'Savings come from three places: less electrical work, less wasted energy and less damage.',
    'save.1.t': 'Savings on electrical work', 'save.1.d': 'Smart devices replace complex traditional wiring — fewer cables, less work.',
    'save.2.t': 'Smart lighting', 'save.2.d': 'Lights switch off by themselves when the room is empty. Motion sensors and schedules do the rest.',
    'save.3.t': 'Heating by electricity price', 'save.3.d': 'The house heats up in cheap hours and saves in expensive ones — up to 30% savings.',
    'save.4.t': 'No standby waste', 'save.4.d': 'Smart plugs cut devices that draw power in standby — up to 10% of total consumption.',
    'save.5.t': 'Leak protection', 'save.5.d': 'A sensor reports a leak and shuts off the water before costly damage happens.',
    'save.6.t': 'Smart ventilation and climate', 'save.6.d': 'Ventilation follows CO₂ levels and outdoor temperature — comfort without waste.',
    'cases.title': 'Real-life cases', 'cases.lead': 'Real tasks we solved for less than an off-the-shelf product.',
    'case.ours': 'Our solution',
    'case1.t': 'Driveway gate for a private house', 'case1.d': 'The gate opens by itself when your phone enters the village — no waiting at the gate.',
    'case1.a': 'Ready-made SIM system', 'case1.ap': '€150 + €5/month', 'case1.bp': '€20', 'case1.s': 'Savings ~€130 + €5/month',
    'case2.t': 'Hot-water circulation pump', 'case2.d': 'Hot water from the tap straight away. The pump runs only when someone is home and the water has cooled below 40 °C.',
    'case2.a': 'Smart pump', 'case2.ap': '€350', 'case2.b': 'Ordinary pump + smart plug', 'case2.bp': '€128', 'case2.s': 'Savings ~€222',
    'case3.t': 'CO₂ sensors for the ventilation unit', 'case3.d': 'A sensor in every room; the unit follows the worst reading, so the air is good everywhere, not just in one room.',
    'case3.a': "Manufacturer's sensor (1 room)", 'case3.ap': '€180', 'case3.b': '3 rooms × €30', 'case3.bp': '€90', 'case3.s': 'Half the price, in every room',
    'process.title': 'How we work', 'process.cta': 'Book a consultation',
    'p1.t': 'Consultation', 'p1.d': 'We learn what you need and suggest the best solution for your home.',
    'p2.t': 'Design', 'p2.d': 'A detailed plan with every device needed and its cost.',
    'p3.t': 'Installation', 'p3.d': 'We install and configure the system, remote access included. You just use it.',
    'p4.t': 'Maintenance', 'p4.d': 'Support, updates and expansion whenever you need.',
    'remote.eyebrow': 'Remote access', 'remote.title': 'Your home on your phone — from anywhere',
    'remote.lead': 'Secure access to your Home Assistant via Cloudflare Tunnel: no open router ports, no static IP and no subscription fee.',
    'remote.cta': 'Set up remote access', 'remote.cta2': 'I already have a connection',
    'remote.1.t': 'Choose an address', 'remote.1.d': 'For example, <span class="mono">majas-nams.smarthomelatvija.lv</span>',
    'remote.2.t': 'Paste the key', 'remote.2.d': 'The portal creates your personal key. You paste it into the Cloudflared app in your Home Assistant.',
    'remote.3.t': 'Open your home from anywhere', 'remote.3.d': 'The portal checks the connection itself. If something fails, we see the status and help.',
    'faq.title': 'Frequently asked questions',
    'faq.q1': 'What is Home Assistant?',
    'faq.a1': 'Home Assistant is a free, open-source smart home platform. It runs locally in your home for maximum security and privacy and supports more than 3,000 device integrations.',
    'faq.q2': 'How much does a smart home cost?',
    'faq.a2': 'It depends on the size of your home and the features you want. A simple apartment system can start from ~400 EUR, while full home automation can reach several thousand. Use our calculator for a rough estimate.',
    'faq.q3': 'Do I need the internet for the system to work?',
    'faq.a3': 'No, Home Assistant runs fully locally. The internet is needed only for the initial setup and updates. All automations keep working without an internet connection.',
    'faq.q4': 'Which devices work with Home Assistant?',
    'faq.a4': 'Home Assistant supports more than 3,000 integrations — Zigbee, Z-Wave, Wi-Fi, Bluetooth devices and many more. Popular brands such as IKEA, Xiaomi, Philips Hue, Sonoff and Shelly are fully compatible.',
    'faq.q5': 'How long does installation take?',
    'faq.a5': 'A simple system can be installed in a few hours. Larger projects with many devices and automations can take 1–3 days. We plan everything in detail beforehand so the work goes as quickly as possible.',
    'faq.q6': 'Can I add new devices myself after installation?',
    'faq.a6': "Yes! Home Assistant is built to be extended. We teach you the basics so you can add new devices and automations yourself — and we're always available if you need help.",
    'faq.q7': 'When is the best time to start planning a smart home?',
    'faq.a7': 'The ideal moment is before the electrical work — for example during a renovation or a new build. That way you can plan the wiring properly, avoid extra costs and have everything ready for a smart home from the start.',
    'contact.title': "Let's talk about your home", 'contact.lead': "Leave your details — I'll get back to you within 24 hours.",
    'form.name': 'Name', 'form.phone': 'Phone', 'form.email': 'E-mail', 'form.message': "Tell us about your home and what you'd like",
    'form.send': 'Send', 'form.privacy': 'Your details are used only to contact you.',
    'form.ok': "Thank you! I'll get back to you within 24 hours.", 'form.err': "Couldn't send. Please call or e-mail instead.",
    'form.need': 'Please give your name and a phone number or e-mail.', 'form.sending': 'Sending…',
    'footer.calc': 'Calculator',
    'nav.solutions': 'Solutions', 'nav.how': 'How we work',
    'demo.title': 'Try it yourself', 'demo.lead': "Press the buttons — the picture shows what happens in the house, and a message arrives on the phone.",
    'demo.scenes': 'Ready-made scenes — one button, many actions', 'house.title': 'Smart home illustration',
    'more.title': 'Learn more', 'more.sol': 'Why Home Assistant, how it saves money, and real examples with prices.',
    'more.how': 'From consultation to a finished system — 4 simple steps.', 'more.rem': 'Your home on your phone from anywhere — with no subscription.',
    'cta.band': 'Ready to start? Estimate the cost or write to us.',
    'sol.h1': 'Solutions that save money and time', 'sol.lead': 'Home Assistant joins your devices into one system that runs in your home. Here is why it pays off.',
    'how.h1': 'From idea to a finished home', 'how.lead': 'We do everything for you — you just use it. And if needed, we help remotely too.',
    'title.home': 'Smart home in Latvia — Home Assistant installation', 'title.sol': 'Solutions and examples', 'title.how': 'How we work and remote access',
    'title.faq': 'FAQ', 'title.contact': 'Contact',
    'nav.goals': 'What you get', 'panel.try': 'Try it — tap the buttons, just like on your phone',
    'goals.title': 'What matters to you?', 'goals.lead': "Pick one or more — we'll show what a smart home will actually do for you. No technical jargon.",
    'form.topics': 'What are you interested in? (pick any)', 'bar.call': 'Call', 'bar.request': 'Get in touch',
  },
};

const LV_EXTRA = {
  'form.ok': 'Paldies! Sazināšos ar jums 24 stundu laikā.',
  'form.err': 'Neizdevās nosūtīt. Lūdzu, zvaniet vai rakstiet e-pastā.',
  'form.need': 'Norādiet vārdu un telefonu vai e-pastu.',
  'form.sending': 'Sūtām…',
};

let lang = detectLang();

function t(key) {
  return lang === 'lv' ? LV_EXTRA[key] : (DICT[lang] && DICT[lang][key]) || LV_EXTRA[key];
}

function setLang(next) {
  lang = next;
  saveLang(next);
  translateDom(document, DICT, next);
  document.dispatchEvent(new CustomEvent('shl:lang', { detail: next }));
  const tk = document.documentElement.dataset.titleKey;
  if (tk) {
    if (!window.__lvTitle) window.__lvTitle = document.title;
    document.title = next === 'lv' ? window.__lvTitle : `${(DICT[next] && DICT[next][tk]) || ''} | SmartHomeLatvija`;
  }
  document.querySelectorAll('a[href^="/"]').forEach((a) => {
    const u = new URL(a.getAttribute('href'), location.origin);
    if (u.pathname.startsWith('/api') || u.pathname.startsWith('/admin')) return;
    if (next === 'lv') u.searchParams.delete('lang'); else u.searchParams.set('lang', next);
    a.setAttribute('href', u.pathname + u.search + u.hash);
  });
  document.querySelectorAll('.lang-switch button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === next)));
  const url = new URL(location.href);
  if (next === 'lv') url.searchParams.delete('lang');
  else url.searchParams.set('lang', next);
  history.replaceState(null, '', url);
}

document.querySelectorAll('.lang-switch button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
if (lang !== 'lv') setLang(lang);

// Mobile menu
const menuBtn = document.querySelector('.menu-btn');
const navBox = document.getElementById('site-nav');
menuBtn.addEventListener('click', () => {
  const open = navBox.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', String(open));
});
navBox.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
  navBox.classList.remove('open');
  menuBtn.setAttribute('aria-expanded', 'false');
}));

document.getElementById('year').textContent = String(new Date().getFullYear());

// Contact form → /api/contact
const form = document.getElementById('contact-form');
const statusBox = document.getElementById('contact-status');

function showStatus(kind, text) {
  statusBox.hidden = false;
  statusBox.className = `wide notice ${kind}`;
  statusBox.textContent = text;
}

if (form) form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  if (!data.name.trim() || (!data.phone.trim() && !data.email.trim())) {
    showStatus('error', t('form.need'));
    return;
  }
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true;
  showStatus('info', t('form.sending'));
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...data, lang }),
    });
    if (!res.ok) throw new Error(String(res.status));
    form.reset();
    showStatus('ok', t('form.ok'));
  } catch {
    showStatus('error', t('form.err'));
  } finally {
    btn.disabled = false;
  }
});

// Estimate passed from the calculator page → pre-fill the message.
try {
  const fromCalc = sessionStorage.getItem('shl_calc');
  const msg = document.getElementById('c-msg');
  if (fromCalc && msg && !msg.value) {
    msg.value = fromCalc;
    sessionStorage.removeItem('shl_calc');
  }
} catch {
  /* storage blocked */
}
