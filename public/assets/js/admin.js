import { h, icon, api, ApiError, toast, copyText, fmtDate, fmtAgo, mount, LOGO } from './ui.js';

const root = document.getElementById('root');
const L = 'ru';
const S = { session: null, overview: null, filter: 'all' };

const STATUS = {
  online: 'Онлайн', degraded: 'Нестабильно', offline: 'Офлайн', pending: 'Ждёт настройки',
  revoked: 'Отозван', unknown: 'Неизвестно',
};
const EVENTS = {
  created: 'Создан туннель, DNS-запись и маршрут', token_rotated: 'Токен ротирован', token_viewed: 'Токен просмотрен в админке',
  disconnected: 'Сброшены все соединения', revoked: 'Доступ отозван: туннель и DNS удалены',
};
const STATUS_EVENTS = {
  online: 'Туннель онлайн', offline: 'Туннель офлайн', degraded: 'Туннель нестабилен', pending: 'Ждёт первого подключения',
};
const CHECKS = {
  dns: 'DNS-запись на месте', route: 'Маршрут туннеля настроен', tunnel: 'Туннель подключён', http: 'Проверка адреса по HTTPS',
};
const HTTP_RESULT = {
  ok: 'Home Assistant отвечает', trusted_proxy: 'HTTP 400 — в HA не включён trusted proxy',
  bad_origin: 'HTTP 502/504 — туннель не достаёт до HA (неверный локальный адрес?)',
  tunnel_offline: 'HTTP 530 / ошибка 1033 — туннель не подключён', unreachable: 'Адрес не ответил', unknown: 'Неожиданный ответ',
};
const ATTENTION = {
  offline: (c, a) => `офлайн ${a.since ? fmtAgo(a.since, L).replace(/^через /, '') : ''}`.trim(),
  degraded: () => 'соединение нестабильно',
  never_connected: (c, a) => `не подключился после выдачи токена (${fmtAgo(a.since, L)})`,
  old_token: () => 'токену больше года — пора ротировать',
};

function errText(err) {
  if (err instanceof ApiError) return err.message || err.code;
  return 'Ошибка сети';
}

function pill(status) {
  return h('span', { class: `pill ${status in STATUS ? status : 'unknown'}` }, STATUS[status] || STATUS.unknown);
}

function copyBtn(text, label = 'Копировать', cls = 'btn btn-ghost btn-sm') {
  const b = h('button', { type: 'button', class: cls }, label);
  b.addEventListener('click', async () => { if (await copyText(text)) toast('Скопировано'); });
  return b;
}

/* ---------- modal ---------- */

function openModal(title, ...content) {
  const close = () => back.remove();
  const box = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'panel-head' }, h('h2', {}, title),
      h('button', { type: 'button', class: 'btn-link', 'aria-label': 'Закрыть', onClick: close }, icon('x', 20))),
    ...content);
  const back = h('div', { class: 'modal-back', onClick: (e) => { if (e.target === back) close(); } }, box);
  back.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  document.body.append(back);
  const first = box.querySelector('input, textarea, select, button.btn');
  if (first) first.focus();
  return close;
}

function confirmModal(title, text, okLabel, danger, action) {
  const err = h('div');
  const ok = h('button', { type: 'button', class: danger ? 'btn btn-danger' : 'btn' }, okLabel);
  const close = openModal(title, h('p', {}, text), err,
    h('div', { class: 'btn-row' }, ok, h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => close() }, 'Отмена')));
  ok.addEventListener('click', async () => {
    ok.disabled = true;
    try {
      await action(close);
    } catch (ex) {
      mount(err, h('div', { class: 'notice error' }, errText(ex)));
      ok.disabled = false;
    }
  });
}

function tokenModal(title, token, note) {
  openModal(title,
    note ? h('div', { class: 'notice warn' }, icon('warn', 20), h('span', {}, note)) : null,
    h('div', { class: 'code-box' }, token),
    h('div', { class: 'btn-row' }, copyBtn(token, 'Копировать токен', 'btn btn-lime')));
}

/* ---------- shell ---------- */

function shell(active, ...content) {
  const o = S.overview;
  const link = (hash, label, count, dim) => h('a', { href: hash, 'aria-current': active === hash ? 'page' : null }, label,
    count ? h('span', { class: dim ? 'count dim' : 'count' }, String(count)) : null);
  const usage = o && o.usage;
  mount(root, h('div', { class: 'admin-shell' },
    h('aside', { class: 'side' },
      h('a', { class: 'app-brand', href: '#', html: `${LOGO}<span>SHL · Админ</span>` }),
      h('nav', { 'aria-label': 'Админ-навигация' },
        link('#', 'Подключения', o ? o.connections.filter((c) => c.state === 'active').length : null, true),
        link('#clients', 'Клиенты'),
        link('#tickets', 'Обращения', o && o.openTickets),
        link('#leads', 'Заявки с сайта', o && o.newLeads),
        link('#settings', 'Настройки')),
      usage ? h('div', { class: 'side-box' },
        h('div', { class: 'row' }, h('span', {}, o.cloudflareError ? 'Cloudflare API: ошибка' : 'Cloudflare API подключён')),
        h('div', { class: 'row' }, h('span', {}, 'Туннели'), h('span', { class: 'val' }, `${usage.tunnels ?? '—'} / ${usage.tunnelLimit}`)),
        h('div', { class: 'row' }, h('span', {}, 'DNS-записи зоны'), h('span', { class: 'val' }, `${usage.dnsRecords ?? '—'} / ${usage.dnsLimit}`))) : null,
      h('button', { type: 'button', class: 'btn-link', onClick: logout }, 'Выйти')),
    h('main', { class: 'admin-main' }, ...content)));
}

async function logout() {
  await api('POST', '/api/admin/logout').catch(() => {});
  S.session.signedIn = false;
  location.hash = '';
  route();
}

/* ---------- login ---------- */

function renderLogin() {
  const err = h('div');
  const submit = h('button', { class: 'btn', type: 'submit' }, 'Войти');
  const form = h('form', {},
    h('input', { type: 'text', name: 'username', autocomplete: 'username', value: 'admin', hidden: true, readonly: true }),
    h('div', { class: 'field' }, h('label', { for: 'p' }, 'Пароль администратора'),
      h('input', { class: 'input', id: 'p', name: 'password', type: 'password', autocomplete: 'current-password', required: true })),
    err, submit);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submit.disabled = true;
    mount(err);
    try {
      await api('POST', '/api/admin/login', { password: form.password.value });
      S.session.signedIn = true;
      route();
    } catch (ex) {
      mount(err, h('div', { class: 'notice error' }, ex.status === 401 ? 'Неверный пароль' : errText(ex)));
      submit.disabled = false;
    }
  });
  mount(root, h('div', { class: 'auth-wrap' }, h('div', { class: 'auth-card' },
    h('div', { class: 'app-brand', html: `${LOGO}<span>SmartHomeLatvija · Админ</span>` }), form)));
}

/* ---------- connections overview ---------- */

const FILTERS = [
  ['all', 'Все'], ['attention', 'Требуют внимания'], ['online', 'Онлайн'], ['offline', 'Офлайн'],
  ['degraded', 'Нестабильно'], ['pending', 'Ждут настройки'], ['revoked', 'Отозваны'],
];

async function renderOverview() {
  S.overview = await api('GET', '/api/admin/overview');
  const o = S.overview;
  const attIds = new Set(o.attention.map((a) => a.connectionId));
  const byId = new Map(o.connections.map((c) => [c.id, c]));
  const search = h('input', { class: 'input', type: 'search', placeholder: 'Клиент, адрес, телефон…', 'aria-label': 'Поиск' });
  search.style.width = '260px';
  search.style.maxWidth = '100%';
  const tableBox = h('div', { class: 'table-box' });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Фильтр' });

  const draw = () => {
    const q = search.value.trim().toLowerCase();
    const rows = o.connections.filter((c) => {
      if (S.filter === 'attention' && !attIds.has(c.id)) return false;
      if (!['all', 'attention'].includes(S.filter) && c.status !== S.filter) return false;
      if (S.filter !== 'revoked' && S.filter !== 'all' && c.state !== 'active') return false;
      if (!q) return true;
      return [c.client.name, c.client.email, c.client.phone, c.hostname, c.client.site].some((v) => (v || '').toLowerCase().includes(q));
    });
    mount(chips, FILTERS.map(([key, label]) => {
      const n = key === 'all' ? o.connections.length : key === 'attention' ? attIds.size : o.counts[key] || 0;
      return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(S.filter === key), onClick: () => { S.filter = key; draw(); } }, `${label} · ${n}`);
    }));
    mount(tableBox,
      h('table', { class: 'data' },
        h('thead', {}, h('tr', {}, ['Клиент', 'Адрес', 'Статус', 'Последняя связь', 'Токен', ''].map((th) => h('th', { scope: 'col' }, th)))),
        h('tbody', {}, rows.length ? rows.map((c) => h('tr', { class: attIds.has(c.id) ? 'warn-row' : '' },
          h('td', {}, h('a', { href: `#c/${c.id}` }, c.client.name || c.client.email),
            h('div', { class: 'sub' }, [c.client.site, c.openTickets ? `обращений: ${c.openTickets}` : ''].filter(Boolean).join(' · ') || c.client.email)),
          h('td', { class: 'mono' }, c.name),
          h('td', {}, pill(c.status)),
          h('td', {}, lastSeen(c)),
          h('td', {}, fmtDate(c.tokenIssuedAt, L), c.tokenRotations ? h('div', { class: 'sub' }, `ротаций: ${c.tokenRotations}`) : null),
          h('td', {}, h('a', { href: `#c/${c.id}` }, 'Открыть'))))
          : h('tr', {}, h('td', { colspan: '6', class: 'muted' }, 'Нет подключений')))),
      h('div', { class: 'table-foot' }, h('span', {}, `Показано ${rows.length} из ${o.connections.length}`)));
  };
  search.addEventListener('input', draw);
  draw();

  const k = o.counts;
  shell('#',
    o.cloudflareError ? h('div', { class: 'notice error' }, icon('warn', 20), h('span', {}, `Cloudflare API: ${o.cloudflareError}`)) : null,
    h('div', { class: 'page-head' }, h('h1', {}, 'Подключения'),
      h('div', { class: 'btn-row' }, search, h('button', { type: 'button', class: 'btn', onClick: () => newConnectionModal() }, icon('plus', 16, 2.4), 'Новое подключение'))),
    h('div', { class: 'kpis' },
      kpi('Онлайн', k.online, 'ok'), kpi('Офлайн', k.offline, 'off'), kpi('Нестабильно', k.degraded, 'warn'),
      kpi('Ждут настройки', k.pending), kpi('Отозваны', k.revoked)),
    chips,
    h('div', { class: 'cols' },
      h('div', { class: 'col-main' }, tableBox),
      h('div', { class: 'col-side' },
        h('section', { class: 'panel' }, h('h2', {}, 'Требует внимания'),
          o.attention.length ? o.attention.map((a) => {
            const c = byId.get(a.connectionId);
            return h('div', { class: 'attn' }, h('div', {}, h('strong', {}, c.name), ' — ', ATTENTION[a.kind](c, a)),
              h('div', { class: 'btn-row' }, h('a', { class: 'btn btn-ghost btn-sm', href: `#c/${c.id}` }, 'Диагностика')));
          }) : h('p', { class: 'muted' }, 'Всё в порядке.')),
        o.openTickets ? h('section', { class: 'panel' }, h('h2', {}, 'Открытые обращения'),
          h('p', {}, h('a', { href: '#tickets' }, `Открыть обращения (${o.openTickets})`))) : null)));
}

function kpi(label, value, tone) {
  return h('div', { class: 'kpi' }, h('span', { class: 'k' }, label), h('span', { class: `v ${tone || ''}` }, String(value || 0)));
}

function lastSeen(c) {
  if (c.state !== 'active') return h('span', { class: 'muted' }, c.revokedAt ? `отозван ${fmtDate(c.revokedAt, L)}` : '—');
  if (c.status === 'online' || c.status === 'degraded') return 'сейчас';
  if (c.status === 'pending') return h('span', {}, 'ни разу', h('div', { class: 'sub' }, `токен выдан ${fmtAgo(c.tokenIssuedAt, L)}`));
  const ts = c.inactiveAt || c.lastStatusAt;
  return ts ? h('span', {}, fmtDate(ts, L, true), h('div', { class: 'sub' }, fmtAgo(ts, L))) : '—';
}

/* ---------- new connection / client ---------- */

async function newConnectionModal(preselectId) {
  const { clients } = await api('GET', '/api/admin/clients');
  const err = h('div');
  const base = S.session.baseDomain;
  const clientSel = h('select', { class: 'select', id: 'nc-client', name: 'clientId' },
    h('option', { value: '' }, '— выберите клиента —'),
    clients.map((c) => h('option', { value: String(c.id), selected: c.id === preselectId ? true : null }, `${c.name || c.email} (${c.email})`)));
  const submit = h('button', { type: 'submit', class: 'btn' }, 'Создать туннель');
  const form = h('form', { class: 'stack' },
    h('div', { class: 'field' }, h('label', { for: 'nc-client' }, 'Клиент'), clientSel,
      h('a', { href: '#clients', class: 'hint', onClick: () => close() }, 'Нет в списке? Сначала создайте клиента')),
    h('div', { class: 'field' }, h('label', { for: 'nc-name' }, `Адрес (…${base ? `.${base}` : ''})`),
      h('input', { class: 'input mono', id: 'nc-name', name: 'name', placeholder: 'kalnini-jurmala', autocomplete: 'off', spellcheck: 'false' })),
    h('div', { class: 'field' }, h('label', { for: 'nc-svc' }, 'Локальный адрес Home Assistant'),
      h('input', { class: 'input mono', id: 'nc-svc', name: 'service', value: S.session.defaultService })),
    err, submit);
  const close = openModal('Новое подключение', form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submit.disabled = true;
    mount(err);
    try {
      const res = await api('POST', '/api/admin/connections', {
        clientId: Number(form.clientId.value), name: form.name.value.trim().toLowerCase(), service: form.service.value,
      });
      close();
      tokenModal(`Токен для ${res.connection.hostname}`, res.token,
        'Вставьте токен в приложение Cloudflared (поле tunnel_token) у клиента или отправьте клиенту ссылку на кабинет — там он тоже доступен.');
      location.hash = `#c/${res.connection.id}`;
    } catch (ex) {
      mount(err, h('div', { class: 'notice error' }, errText(ex)));
      submit.disabled = false;
    }
  });
}

function inviteModal(name, invite) {
  openModal(`Ссылка для ${name}`,
    h('p', {}, 'Отправьте ссылку клиенту (e-mail, WhatsApp). По ней он задаст пароль и попадёт в кабинет. Ссылка действует до ',
      h('strong', {}, fmtDate(invite.expiresAt, L)), '.'),
    h('div', { class: 'code-box' }, invite.url),
    h('div', { class: 'btn-row' }, copyBtn(invite.url, 'Копировать ссылку', 'btn btn-lime')));
}

function newClientModal() {
  const err = h('div');
  const submit = h('button', { type: 'submit', class: 'btn' }, 'Создать и получить ссылку');
  const field = (id, label, attrs = {}, wide = false) => h('div', { class: `field ${wide ? 'wide' : ''}` },
    h('label', { for: id }, label), h('input', { class: 'input', id, name: id, ...attrs }));
  const form = h('form', { class: 'form-grid' },
    field('name', 'Имя'), field('email', 'E-mail', { type: 'email', required: true }),
    field('phone', 'Телефон', { type: 'tel' }), field('site', 'Объект (город, адрес)'),
    h('div', { class: 'field' }, h('label', { for: 'lang' }, 'Язык кабинета'),
      h('select', { class: 'select', id: 'lang', name: 'lang' }, h('option', { value: 'lv' }, 'Latviešu'), h('option', { value: 'ru' }, 'Русский'), h('option', { value: 'en' }, 'English'))),
    h('div', { class: 'field wide' }, h('label', { for: 'notes' }, 'Заметки'), h('textarea', { class: 'textarea', id: 'notes', name: 'notes', rows: '3' })),
    h('div', { class: 'wide' }, err), h('div', { class: 'wide' }, submit));
  const close = openModal('Новый клиент', form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submit.disabled = true;
    mount(err);
    try {
      const data = Object.fromEntries(new FormData(form).entries());
      const res = await api('POST', '/api/admin/clients', data);
      close();
      inviteModal(data.name || data.email, res.invite);
      if (location.hash === '#clients') renderClients();
    } catch (ex) {
      mount(err, h('div', { class: 'notice error' }, errText(ex)));
      submit.disabled = false;
    }
  });
}

/* ---------- connection card ---------- */

async function renderConnection(id) {
  if (!S.overview) S.overview = await api('GET', '/api/admin/overview').catch(() => null);
  const d = await api('GET', `/api/admin/connections/${id}`);
  const c = d.connection;
  const active = c.state === 'active';

  const rotate = () => confirmModal('Ротировать токен?',
    'Старый токен перестанет устанавливать новые соединения. Текущие соединения тоже будут сброшены — клиенту нужно будет вставить новый токен в Cloudflared.',
    'Ротировать', false, async (close) => {
      const { token } = await api('POST', `/api/admin/connections/${id}/action`, { action: 'rotate', disconnect: true });
      close();
      tokenModal('Новый токен', token, 'Токен показан один раз в этом окне. Клиент также увидит его в своём кабинете («Показать ключ»).');
      renderConnection(id);
    });
  const disconnect = () => confirmModal('Сбросить все соединения?',
    'Активные соединения cloudflared будут разорваны. Если токен не менялся, cloudflared у клиента переподключится сам.',
    'Сбросить', false, async (close) => {
      await api('POST', `/api/admin/connections/${id}/action`, { action: 'disconnect' });
      close();
      toast('Соединения сброшены');
      renderConnection(id);
    });
  const revoke = () => confirmModal('Отозвать доступ?',
    `Туннель и DNS-запись ${c.hostname} будут удалены в Cloudflare. Это необратимо: для нового доступа понадобится новое подключение.`,
    'Отозвать', true, async (close) => {
      await api('POST', `/api/admin/connections/${id}/action`, { action: 'revoke' });
      close();
      toast('Доступ отозван');
      S.overview = null;
      renderConnection(id);
    });
  const showToken = async () => {
    try {
      const { token } = await api('GET', `/api/admin/connections/${id}/token`);
      tokenModal(`Токен ${c.hostname}`, token, 'Просмотр токена записывается в журнал.');
    } catch (ex) {
      toast(errText(ex));
    }
  };

  shell('#',
    h('nav', { class: 'crumbs', 'aria-label': 'Путь' }, h('a', { href: '#' }, 'Подключения'), h('span', { 'aria-hidden': 'true' }, '/'), h('span', {}, d.client.name || d.client.email)),
    h('div', { class: 'page-head' },
      h('div', { class: 'stack' },
        h('div', { class: 'btn-row' }, h('h1', {}, d.client.name || d.client.email), pill(c.status)),
        h('span', { class: 'mono muted' }, c.hostname)),
      active ? h('div', { class: 'btn-row' },
        h('a', { class: 'btn btn-ghost', href: c.url, target: '_blank', rel: 'noopener' }, 'Открыть HA', icon('external', 16)),
        h('a', { class: 'btn btn-ghost', href: `mailto:${d.client.email}` }, 'Написать клиенту'),
        h('button', { type: 'button', class: 'btn', onClick: rotate }, 'Ротировать токен')) : null),
    h('div', { class: 'cols' },
      h('div', { class: 'col-main' },
        active ? diagnosticsPanel(id, d.diagnostics) : h('div', { class: 'notice info' }, icon('info', 20), `Доступ отозван ${fmtDate(c.revokedAt, L, true)}.`),
        h('section', { class: 'panel' }, h('h2', {}, 'Туннель и токен'),
          h('dl', { class: 'meta' },
            h('div', {}, h('dt', {}, 'Tunnel ID'), h('dd', { class: 'mono' }, c.tunnelId)),
            h('div', {}, h('dt', {}, 'Создан'), h('dd', {}, fmtDate(c.createdAt, L, true))),
            h('div', {}, h('dt', {}, 'Токен'), h('dd', {}, `выдан ${fmtDate(c.tokenIssuedAt, L)}${c.tokenRotations ? `, ротаций: ${c.tokenRotations}` : ', ротаций нет'}`)),
            h('div', {}, h('dt', {}, 'Локальный адрес'), h('dd', { class: 'mono' }, c.service))),
          h('p', { class: 'muted' }, 'После ротации старый токен не сможет открыть новые соединения, уже открытые продолжают работать до сброса. Ротация отсюда сбрасывает их сразу.'),
          active ? h('div', { class: 'btn-row' },
            h('button', { type: 'button', class: 'btn btn-ghost', onClick: showToken }, 'Показать токен'),
            h('button', { type: 'button', class: 'btn btn-ghost', onClick: disconnect }, 'Сбросить все соединения'),
            h('button', { type: 'button', class: 'btn btn-danger', onClick: revoke }, 'Отозвать доступ')) : null),
        h('section', { class: 'panel' }, h('h2', {}, 'Журнал'),
          d.events.length ? h('ul', { class: 'list' }, d.events.map((ev) => h('li', {},
            h('span', { class: 'when' }, fmtDate(ev.created_at, L, true)),
            h('span', { class: 'grow' }, ev.type === 'status' ? STATUS_EVENTS[ev.detail] || ev.detail : EVENTS[ev.type] || ev.type,
              ev.actor === 'client' ? ' (клиент)' : ev.actor === 'admin' ? ' (админ)' : ''))))
            : h('p', { class: 'muted' }, 'Пусто'))),
      h('div', { class: 'col-side' }, clientPanel(d.client, d.otherConnections), ...ticketPanels(d.tickets, () => renderConnection(id)))));
}

function diagnosticsPanel(id, diag) {
  const body = h('div', { class: 'stack' });
  const draw = (dg) => {
    if (!dg || dg.error) return mount(body, h('div', { class: 'notice error' }, dg ? dg.error : 'Нет данных'));
    const tunnel = dg.checks.find((c) => c.id === 'tunnel');
    const http = dg.checks.find((c) => c.id === 'http');
    let cause = null;
    if (tunnel && !tunnel.ok) cause = 'У клиента выключен Home Assistant, пропал интернет или остановлено приложение Cloudflared (или токен не вставлен). Если дома всё работает — попросите открыть Настройки → Приложения → Cloudflared → Журнал.';
    else if (http && http.result === 'trusted_proxy') cause = 'Туннель работает, но HA отвечает 400: включите Trust X-Forwarded-For и добавьте 172.30.33.0/24 в Настройки → Система → Сеть → Reverse proxy, затем перезапустите HA.';
    else if (http && http.result === 'bad_origin') cause = 'Туннель работает, но cloudflared не достаёт до Home Assistant: проверьте локальный адрес в маршруте.';
    mount(body,
      h('ul', { class: 'checks' }, dg.checks.map((c) => h('li', {},
        h('span', { class: `ck ${c.ok ? 'ok' : 'bad'}` }, icon(c.ok ? 'check' : 'x', 14, 3)),
        h('span', { class: 'ck-text' }, h('span', { class: 'ck-title' }, CHECKS[c.id] || c.id),
          h('span', { class: 'ck-detail mono' },
            c.id === 'http' ? `${c.httpStatus ? `HTTP ${c.httpStatus} · ` : ''}${HTTP_RESULT[c.result] || c.result}`
              : c.id === 'tunnel' ? `${c.detail} · соединений: ${c.connections}${c.lastSeen ? ` · ${fmtDate(c.lastSeen, L, true)}` : ''}`
                : c.detail))))),
      cause ? h('div', { class: 'notice info' }, h('div', {}, h('strong', {}, 'Вероятная причина. '), cause)) : null,
      h('p', { class: 'cheat' }, 'Шпаргалка: 400 — в HA не включён trusted proxy · 502 — неверный локальный адрес · 530 / 1033 — туннель не подключён. В норме у здорового туннеля 4 соединения.'));
  };
  draw(diag);
  const again = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, icon('refresh', 16), 'Перепроверить');
  again.addEventListener('click', async () => {
    again.disabled = true;
    try {
      draw(await api('POST', `/api/admin/connections/${id}/action`, { action: 'check' }));
    } catch (ex) {
      toast(errText(ex));
    } finally {
      again.disabled = false;
    }
  });
  return h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h2', {}, 'Диагностика'), again), body);
}

function clientPanel(client, others) {
  const notes = h('textarea', { class: 'textarea', id: 'cl-notes', rows: '3' });
  notes.value = client.notes || '';
  const save = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, 'Сохранить заметки');
  save.addEventListener('click', async () => {
    try {
      await api('PATCH', `/api/admin/clients/${client.id}`, { notes: notes.value });
      toast('Сохранено');
    } catch (ex) {
      toast(errText(ex));
    }
  });
  const invite = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, client.invitePending ? 'Новая ссылка-приглашение' : 'Ссылка для сброса пароля');
  invite.addEventListener('click', async () => {
    const res = await api('POST', `/api/admin/clients/${client.id}/invite`);
    inviteModal(client.name || client.email, res.invite);
  });
  const row = (k, v) => h('div', { class: 'panel-head' }, h('dt', { class: 'muted' }, k), h('dd', { class: 'mono-ish' }, v || '—'));
  return h('section', { class: 'panel' }, h('h2', {}, 'Клиент'),
    h('dl', { class: 'stack' },
      row('E-mail', client.email), row('Телефон', client.phone), row('Объект', client.site),
      row('Язык', client.lang.toUpperCase()), row('Последний вход', client.lastLoginAt ? fmtDate(client.lastLoginAt, L, true) : (client.invitePending ? 'ещё не входил' : '—'))),
    others.length ? h('div', {}, h('div', { class: 'label' }, 'Другие подключения'),
      h('ul', { class: 'list' }, others.map((o) => h('li', {}, h('a', { href: `#c/${o.id}`, class: 'grow mono' }, o.name), pill(o.status))))) : null,
    h('div', { class: 'field' }, h('label', { for: 'cl-notes' }, 'Заметки мастера'), notes),
    h('div', { class: 'btn-row' }, save, invite));
}

function ticketPanels(tickets, refresh) {
  return tickets.map((tk) => {
    const ta = h('textarea', { class: 'textarea', rows: '3', placeholder: 'Ответ клиенту…', 'aria-label': `Ответ на обращение ${tk.id}` });
    const send = h('button', { type: 'button', class: 'btn btn-sm' }, 'Отправить');
    send.addEventListener('click', async () => {
      if (!ta.value.trim()) return;
      send.disabled = true;
      try {
        await api('POST', `/api/admin/tickets/${tk.id}`, { message: ta.value });
        refresh();
      } catch (ex) {
        toast(errText(ex));
        send.disabled = false;
      }
    });
    const toggle = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, tk.status === 'open' ? 'Закрыть' : 'Открыть снова');
    toggle.addEventListener('click', async () => {
      await api('POST', `/api/admin/tickets/${tk.id}`, { status: tk.status === 'open' ? 'closed' : 'open' });
      refresh();
    });
    const templates = [
      ['Питание и интернет', 'Pārbaudiet, lūdzu, vai Home Assistant ir ieslēgts un vai mājās ir internets. / Проверьте, пожалуйста, включён ли Home Assistant и есть ли дома интернет.'],
      ['Перезапуск Cloudflared', 'Lūdzu, pārstartējiet Cloudflared: Iestatījumi → Lietotnes → Cloudflared → Restartēt. / Перезапустите, пожалуйста, Cloudflared: Настройки → Приложения → Cloudflared → Перезапустить.'],
      ['Новый ключ в кабинете', 'Jūsu portālā ir jauna atslēga: atveriet “Mans savienojums” → “Parādīt atslēgu” un ielīmējiet to Cloudflared lietotnē. / В кабинете есть новый ключ: «Моё подключение» → «Показать ключ», вставьте его в приложение Cloudflared.'],
    ].map(([label, txt]) => h('button', { type: 'button', class: 'chip', onClick: () => { ta.value = txt; ta.focus(); } }, label));
    return h('section', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', {}, `Обращение #${tk.id}`),
        h('span', { class: `pill plain ${tk.status === 'open' ? 'degraded' : 'online'}` }, tk.status === 'open' ? 'открыто' : 'закрыто')),
      tk.userName || tk.hostname ? h('div', { class: 'muted' }, [tk.userName || tk.userEmail, tk.hostname].filter(Boolean).join(' · ')) : null,
      tk.messages.map((m) => h('div', { class: `bubble ${m.author === 'admin' ? 'admin' : ''}` }, m.body,
        m.diagnostics && m.diagnostics.checks ? h('span', { class: 'who' }, `Диагностика: ${m.diagnostics.checks.map((c) => `${CHECKS[c.id] || c.id} — ${c.ok ? 'ок' : 'нет'}`).join('; ')}`) : null,
        h('span', { class: 'who' }, `${m.author === 'admin' ? 'Вы' : 'Клиент'} · ${fmtDate(m.createdAt, L, true)}`))),
      h('div', { class: 'chips' }, templates),
      ta,
      h('div', { class: 'btn-row' }, send, toggle));
  });
}

/* ---------- clients ---------- */

async function renderClients() {
  if (!S.overview) S.overview = await api('GET', '/api/admin/overview').catch(() => null);
  const { clients } = await api('GET', '/api/admin/clients');
  shell('#clients',
    h('div', { class: 'page-head' }, h('h1', {}, 'Клиенты'),
      h('button', { type: 'button', class: 'btn', onClick: newClientModal }, icon('plus', 16, 2.4), 'Новый клиент')),
    h('div', { class: 'table-box' }, h('table', { class: 'data' },
      h('thead', {}, h('tr', {}, ['Клиент', 'Контакты', 'Объект', 'Подключения', 'Кабинет', ''].map((th) => h('th', { scope: 'col' }, th)))),
      h('tbody', {}, clients.length ? clients.map((c) => {
        const invite = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, c.invitePending ? 'Ссылка' : 'Сброс пароля');
        invite.addEventListener('click', async () => inviteModal(c.name || c.email, (await api('POST', `/api/admin/clients/${c.id}/invite`)).invite));
        const conn = S.overview && S.overview.connections.find((x) => x.client.id === c.id && x.state === 'active');
        return h('tr', {},
          h('td', {}, conn ? h('a', { href: `#c/${conn.id}` }, c.name || '—') : h('strong', {}, c.name || '—')),
          h('td', {}, c.email, c.phone ? h('div', { class: 'sub' }, c.phone) : null),
          h('td', {}, c.site || '—'),
          h('td', {}, String(c.connections), c.openTickets ? h('div', { class: 'sub' }, `обращений: ${c.openTickets}`) : null),
          h('td', {}, c.invitePending ? h('span', { class: 'pill plain pending' }, 'приглашён') : c.lastLoginAt ? `вход ${fmtDate(c.lastLoginAt, L)}` : '—'),
          h('td', {}, h('div', { class: 'btn-row' }, invite,
            h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => newConnectionModal(c.id) }, '+ Подключение'))));
      }) : h('tr', {}, h('td', { colspan: '6', class: 'muted' }, 'Клиентов пока нет. Создайте первого — он получит ссылку в кабинет.'))))));
}

/* ---------- tickets ---------- */

async function renderTickets() {
  if (!S.overview) S.overview = await api('GET', '/api/admin/overview').catch(() => null);
  const { tickets } = await api('GET', '/api/admin/tickets');
  shell('#tickets',
    h('div', { class: 'page-head' }, h('h1', {}, 'Обращения')),
    tickets.length
      ? h('div', { class: 'grid-tickets cols' }, h('div', { class: 'col-main' }, ticketPanels(tickets, async () => { S.overview = null; renderTickets(); })))
      : h('p', { class: 'muted' }, 'Обращений пока нет.'));
}

/* ---------- leads ---------- */

async function renderLeads() {
  if (!S.overview) S.overview = await api('GET', '/api/admin/overview').catch(() => null);
  const { leads } = await api('GET', '/api/admin/leads');
  shell('#leads',
    h('div', { class: 'page-head' }, h('h1', {}, 'Заявки с сайта')),
    h('div', { class: 'table-box' }, h('table', { class: 'data' },
      h('thead', {}, h('tr', {}, ['Дата', 'Имя', 'Контакты', 'Сообщение', 'Статус'].map((th) => h('th', { scope: 'col' }, th)))),
      h('tbody', {}, leads.length ? leads.map((l) => {
        const btn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, l.status === 'new' ? 'Обработано' : 'Вернуть в новые');
        btn.addEventListener('click', async () => {
          await api('POST', `/api/admin/leads/${l.id}`, { status: l.status === 'new' ? 'done' : 'new' });
          S.overview = null;
          renderLeads();
        });
        return h('tr', { class: l.status === 'new' ? 'warn-row' : '' },
          h('td', {}, fmtDate(l.createdAt, L, true), h('div', { class: 'sub' }, l.lang.toUpperCase())),
          h('td', {}, l.name),
          h('td', {}, l.phone ? h('a', { href: `tel:${l.phone.replace(/\s/g, '')}` }, l.phone) : null,
            l.email ? h('div', {}, h('a', { href: `mailto:${l.email}` }, l.email)) : null),
          h('td', {}, h('div', { class: 'bubble' }, l.message || '—')),
          h('td', {}, l.status === 'new' ? h('span', { class: 'pill plain degraded' }, 'новая') : h('span', { class: 'pill plain online' }, 'обработана'), h('div', {}, btn)));
      }) : h('tr', {}, h('td', { colspan: '5', class: 'muted' }, 'Заявок пока нет.'))))));
}

/* ---------- settings ---------- */

async function renderSettings() {
  if (!S.overview) S.overview = await api('GET', '/api/admin/overview').catch(() => null);
  const o = S.overview;
  const u = o && o.usage;
  shell('#settings',
    h('div', { class: 'page-head' }, h('h1', {}, 'Настройки')),
    h('section', { class: 'panel' }, h('h2', {}, 'Текущая конфигурация'),
      h('dl', { class: 'meta' },
        h('div', {}, h('dt', {}, 'Режим'), h('dd', {}, S.session.demo ? 'ДЕМО (Cloudflare имитируется)' : 'Рабочий')),
        h('div', {}, h('dt', {}, 'Домен клиентов'), h('dd', { class: 'mono' }, `*.${S.session.baseDomain}`)),
        h('div', {}, h('dt', {}, 'Локальный адрес по умолчанию'), h('dd', { class: 'mono' }, S.session.defaultService)),
        h('div', {}, h('dt', {}, 'Туннели в аккаунте'), h('dd', {}, u ? `${u.tunnels ?? '—'} из ${u.tunnelLimit}` : '—')),
        h('div', {}, h('dt', {}, 'DNS-записи зоны'), h('dd', {}, u ? `${u.dnsRecords ?? '—'} из ${u.dnsLimit}` : '—'))),
      o && o.cloudflareError ? h('div', { class: 'notice error' }, `Cloudflare API: ${o.cloudflareError}`) : null),
    h('section', { class: 'panel' }, h('h2', {}, 'Где что меняется'),
      h('p', { class: 'muted' }, 'Ключи и пароли задаются в Cloudflare: Workers & Pages → проект → Settings → Variables and Secrets. После изменения — новый деплой.'),
      h('ul', { class: 'list' },
        h('li', {}, h('span', { class: 'mono grow' }, 'CF_API_TOKEN'), h('span', { class: 'muted' }, 'права: Cloudflare Tunnel Edit + DNS Edit')),
        h('li', {}, h('span', { class: 'mono grow' }, 'CF_ACCOUNT_ID, CF_ZONE_ID'), h('span', { class: 'muted' }, 'ID аккаунта и зоны домена')),
        h('li', {}, h('span', { class: 'mono grow' }, 'ADMIN_PASSWORD'), h('span', { class: 'muted' }, 'пароль этой панели')),
        h('li', {}, h('span', { class: 'mono grow' }, 'SESSION_SECRET'), h('span', { class: 'muted' }, 'случайная строка ≥ 24 символов')),
        h('li', {}, h('span', { class: 'mono grow' }, 'BASE_DOMAIN, DEFAULT_SERVICE, MAX_CONNECTIONS_PER_CLIENT, DNS_RECORD_LIMIT'), h('span', { class: 'muted' }, 'в wrangler.toml')))));
}

/* ---------- router ---------- */

async function route() {
  if (!S.session.signedIn) return renderLogin();
  const [name, id] = location.hash.replace(/^#/, '').split('/');
  try {
    if (name === 'c' && id) return await renderConnection(Number(id));
    if (name === 'clients') return await renderClients();
    if (name === 'tickets') return await renderTickets();
    if (name === 'leads') return await renderLeads();
    if (name === 'settings') return await renderSettings();
    return await renderOverview();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      S.session.signedIn = false;
      return renderLogin();
    }
    shell('', h('div', { class: 'notice error' }, errText(err)));
  }
}

window.addEventListener('hashchange', route);

(async function boot() {
  S.session = await api('GET', '/api/admin/session').catch(() => ({ signedIn: false }));
  document.getElementById('demo').hidden = !S.session.demo;
  route();
})();
