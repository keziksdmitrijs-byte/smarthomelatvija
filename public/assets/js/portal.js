import { h, icon, api, ApiError, toast, copyText, fmtDate, mount } from './ui.js';
import { LANGS, saveLang } from './i18n.js';
import { T } from './portal-i18n.js';

// Repository with the Cloudflared app for Home Assistant (homeassistant-apps, formerly brenner-tobias).
const APP_REPOSITORY = 'https://github.com/homeassistant-apps/repository';
const MY_HA_ADD_REPO = `https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=${encodeURIComponent(APP_REPOSITORY)}`;
const TRUSTED_PROXY = '172.30.33.0/24';
const PHONE = '+371 29814911';
const YAML = `http:\n  use_x_forwarded_for: true\n  trusted_proxies:\n    - ${TRUSTED_PROXY}`;

const app = document.getElementById('app');
const state = {
  config: {},
  user: null,
  connections: [],
  tickets: [],
  setup: null, // { connId, step, token, justCreated, name, service, nameCheck, check }
  ticketConn: null,
};

let lang = 'lv';

function t(key, vars = {}) {
  let s = (T[lang] && T[lang][key]) ?? T.lv[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

// Trusted static HTML from the dictionary (contains only <strong>/<code>).
function tHtml(tag, key, attrs = {}) {
  return h(tag, { ...attrs, html: t(key) });
}

function errText(err) {
  if (err instanceof ApiError) {
    if (T.lv[`err.${err.code}`]) return t(`err.${err.code}`);
    if (err.status === 401) return t('err.unauthorized');
    if (err.code === 'cloudflare') return t('err.cloudflare');
  }
  return t('err.generic');
}

function notice(kind, text, iconName) {
  return h('div', { class: `notice ${kind}`, role: kind === 'error' ? 'alert' : 'status' },
    icon(iconName || (kind === 'ok' ? 'okCircle' : kind === 'warn' ? 'warn' : 'info'), 20), h('span', {}, text));
}

function statusPill(status) {
  const s = ['online', 'degraded', 'offline', 'pending', 'revoked'].includes(status) ? status : 'unknown';
  return h('span', { class: `pill ${s}` }, t(`status.${s}`));
}

function copyButton(text, cls = 'btn btn-ghost') {
  const btn = h('button', { type: 'button', class: cls }, t('copy'));
  btn.addEventListener('click', async () => {
    if (await copyText(text)) {
      btn.textContent = t('copied');
      toast(t('copied'));
      setTimeout(() => { btn.textContent = t('copy'); }, 2000);
    }
  });
  return btn;
}

/* ---------- language & header ---------- */

function initialLang(userLang) {
  const q = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(q)) return q;
  try {
    const saved = localStorage.getItem('shl_lang');
    if (LANGS.includes(saved)) return saved;
  } catch { /* ignore */ }
  return LANGS.includes(userLang) ? userLang : 'lv';
}

function renderChrome() {
  document.documentElement.lang = lang;
  document.title = `${t('brand')} — SmartHomeLatvija`;
  document.getElementById('brand-title').textContent = t('brand');
  document.querySelectorAll('.lang-mini button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));

  const demo = document.getElementById('demo');
  demo.hidden = !state.config.demo;
  demo.textContent = t('demo');

  const nav = document.getElementById('nav');
  const who = document.getElementById('who');
  const logout = document.getElementById('logout');
  if (state.user) {
    const route = location.hash.split('/')[0] || '#';
    nav.hidden = false;
    mount(nav,
      h('a', { href: '#', 'aria-current': route === '#' || route === '' ? 'page' : null }, t('nav.home')),
      h('a', { href: '#setup', 'aria-current': route === '#setup' ? 'page' : null }, t('nav.setup')),
      h('a', { href: '#help', 'aria-current': route === '#help' ? 'page' : null }, t('nav.help')));
    who.textContent = state.user.email;
    logout.hidden = false;
    logout.textContent = t('logout');
  } else {
    nav.hidden = true;
    who.textContent = '';
    logout.hidden = true;
  }
}

document.querySelectorAll('.lang-mini button').forEach((b) => b.addEventListener('click', async () => {
  lang = b.dataset.lang;
  saveLang(lang);
  if (state.user) api('PATCH', '/api/me', { lang }).catch(() => {});
  route();
}));

document.getElementById('logout').addEventListener('click', async () => {
  await api('POST', '/api/auth/logout').catch(() => {});
  state.user = null;
  location.hash = '';
  route();
});

/* ---------- routing ---------- */

async function route() {
  renderChrome();
  if (!state.user) return renderAuth();
  const [name, id] = location.hash.replace(/^#/, '').split('/');
  try {
    if (name === 'setup') return await renderSetup(id ? Number(id) : null);
    return await renderHome(name === 'help');
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      state.user = null;
      return route();
    }
    mount(app, notice('error', errText(err)));
  }
}

window.addEventListener('hashchange', route);

/* ---------- sign-in / invite ---------- */

async function renderAuth() {
  const invite = new URLSearchParams(location.search).get('invite');
  if (invite) return renderInvite(invite);

  let mode = 'login';
  const draw = () => {
    const err = h('div');
    const fields = [];
    if (mode === 'register') {
      fields.push(h('div', { class: 'field' }, h('label', { for: 'a-name' }, t('auth.name')),
        h('input', { class: 'input', id: 'a-name', name: 'name', autocomplete: 'name', maxlength: '120' })));
    }
    fields.push(
      h('div', { class: 'field' }, h('label', { for: 'a-email' }, t('auth.email')),
        h('input', { class: 'input', id: 'a-email', name: 'email', type: 'email', autocomplete: 'email', required: true })),
      h('div', { class: 'field' }, h('label', { for: 'a-pass' }, t('auth.password')),
        h('input', { class: 'input', id: 'a-pass', name: 'password', type: 'password', required: true,
          autocomplete: mode === 'login' ? 'current-password' : 'new-password', minlength: mode === 'login' ? null : '10' })),
    );
    const submit = h('button', { class: 'btn', type: 'submit' }, mode === 'login' ? t('auth.login') : t('auth.register'));
    const form = h('form', { novalidate: true }, fields, err, submit);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      submit.disabled = true;
      mount(err);
      const data = Object.fromEntries(new FormData(form).entries());
      try {
        const res = mode === 'login'
          ? await api('POST', '/api/auth/login', data)
          : await api('POST', '/api/auth/register', { ...data, lang });
        state.user = res.user;
        route();
      } catch (ex) {
        mount(err, notice('error', errText(ex)));
        submit.disabled = false;
      }
    });
    const switcher = state.config.allowSignup
      ? h('button', { type: 'button', class: 'btn-link', onClick: () => { mode = mode === 'login' ? 'register' : 'login'; draw(); } },
        mode === 'login' ? t('auth.toRegister') : t('auth.toLogin'))
      : null;
    mount(app, h('div', { class: 'auth-wrap' }, h('div', { class: 'auth-card' },
      h('h1', {}, mode === 'login' ? t('auth.title') : t('auth.registerTitle')),
      h('p', { class: 'muted' }, t('auth.lead')),
      form,
      switcher,
      h('p', { class: 'auth-foot' }, t('auth.noAccount', { phone: PHONE })))));
  };
  draw();
}

async function renderInvite(code) {
  mount(app, h('p', { class: 'muted' }, t('loading')));
  let info;
  try {
    info = await api('GET', `/api/auth/invite?code=${encodeURIComponent(code)}`);
  } catch (err) {
    mount(app, h('div', { class: 'auth-wrap' }, h('div', { class: 'auth-card' },
      h('h1', {}, t('invite.titleNoName')), notice('error', t('err.invite_invalid')),
      h('p', { class: 'auth-foot' }, t('auth.noAccount', { phone: PHONE })))));
    return;
  }
  const err = h('div');
  const submit = h('button', { class: 'btn', type: 'submit' }, t('invite.submit'));
  const form = h('form', { novalidate: true },
    h('input', { type: 'email', name: 'username', autocomplete: 'username', value: info.email, hidden: true, readonly: true }),
    h('div', { class: 'field' }, h('label', { for: 'i-pass' }, t('invite.password')),
      h('input', { class: 'input', id: 'i-pass', name: 'password', type: 'password', autocomplete: 'new-password', minlength: '10', required: true })),
    err, submit);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submit.disabled = true;
    mount(err);
    try {
      const res = await api('POST', '/api/auth/register', { invite: code, password: form.password.value, lang });
      state.user = res.user;
      history.replaceState(null, '', '/portal/');
      const list = await api('GET', '/api/connections');
      location.hash = list.connections.length ? '' : '#setup';
      route();
    } catch (ex) {
      mount(err, notice('error', errText(ex)));
      submit.disabled = false;
    }
  });
  mount(app, h('div', { class: 'auth-wrap' }, h('div', { class: 'auth-card' },
    h('h1', {}, info.name ? t('invite.title', { name: info.name }) : t('invite.titleNoName')),
    h('p', { class: 'muted' }, t('invite.lead', { email: info.email })),
    form)));
}

/* ---------- home: my connection ---------- */

async function loadData() {
  const [c, tk] = await Promise.all([api('GET', '/api/connections'), api('GET', '/api/tickets')]);
  state.connections = c.connections;
  state.tickets = tk.tickets;
}

async function renderHome(scrollToHelp) {
  if (!app.querySelector('.page-head')) mount(app, h('p', { class: 'muted' }, t('loading')));
  await loadData();

  const head = h('div', { class: 'page-head' },
    h('h1', {}, t('home.title')),
    state.connections.length && state.connections.length < (state.config.maxConnections || 3)
      ? h('a', { class: 'btn btn-ghost', href: '#setup' }, icon('plus', 16, 2.2), t('home.addAnother'))
      : null);

  const main = h('div', { class: 'col-main' });
  if (!state.connections.length) {
    main.append(h('section', { class: 'panel empty' },
      h('h2', {}, t('home.empty.title')),
      h('p', {}, t('home.empty.lead')),
      h('a', { class: 'btn btn-lime', href: '#setup' }, t('home.empty.cta'))));
  }
  for (const conn of state.connections) main.append(...connectionBlocks(conn));

  mount(app, head, h('div', { class: 'cols' }, main, h('aside', { class: 'col-side', id: 'help' }, helpPanel(), ticketsPanel())));
  if (scrollToHelp) document.getElementById('help').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function connectionBlocks(conn) {
  const checkBox = h('div');
  const checkBtn = h('button', { type: 'button', class: 'btn btn-ghost-dark' }, t('conn.check'));
  checkBtn.addEventListener('click', async () => {
    checkBtn.disabled = true;
    mount(checkBox, h('p', { class: 'muted' }, t('s5.checking')));
    try {
      const res = await api('POST', `/api/connections/${conn.id}/check`);
      mount(checkBox, checksView(res, true));
    } catch (err) {
      mount(checkBox, notice('error', errText(err)));
    } finally {
      checkBtn.disabled = false;
    }
  });

  const copyAddr = h('button', { type: 'button', class: 'btn btn-ghost-dark' }, t('conn.copy'));
  copyAddr.addEventListener('click', async () => { if (await copyText(conn.url)) toast(t('copied')); });

  const lastChange = conn.inactiveAt || conn.activeAt || (conn.lastStatusAt ? conn.lastStatusAt : null);
  const dark = h('section', { class: 'panel dark-panel', 'aria-label': conn.hostname },
    h('div', { class: 'panel-head' }, statusPill(conn.status),
      lastChange ? h('span', { class: 'muted' }, `${t('conn.lastChange')}: ${fmtDate(lastChange, lang, true)}`) : null),
    h('div', {}, h('div', { class: 'muted' }, t('conn.address')), h('div', { class: 'big-address' }, conn.hostname)),
    h('div', { class: 'btn-row' },
      conn.status === 'pending'
        ? h('a', { class: 'btn btn-lime', href: `#setup/${conn.id}` }, t('conn.continue'))
        : h('a', { class: 'btn btn-lime', href: conn.url, target: '_blank', rel: 'noopener' }, t('conn.open'), icon('external', 16)),
      copyAddr, checkBtn),
    checkBox,
    h('dl', { class: 'meta' },
      h('div', {}, h('dt', {}, t('conn.created')), h('dd', {}, fmtDate(conn.createdAt, lang))),
      h('div', {}, h('dt', {}, t('conn.local')), h('dd', { class: 'mono' }, conn.service.replace(/^https?:\/\//, '')))));

  return [dark, keyPanel(conn), eventsPanel(conn)];
}

function keyPanel(conn) {
  const out = h('div', { class: 'btn-row' });
  const tokenBox = h('div');
  let shown = false;

  const showBtn = h('button', { type: 'button', class: 'btn btn-ghost' }, t('key.show'));
  showBtn.addEventListener('click', async () => {
    if (shown) { shown = false; mount(tokenBox); showBtn.textContent = t('key.show'); return; }
    showBtn.disabled = true;
    try {
      const { token } = await api('GET', `/api/connections/${conn.id}/token`);
      shown = true;
      showBtn.textContent = t('key.hide');
      mount(tokenBox, h('div', { class: 'token-row' }, h('div', { class: 'code-box' }, token), copyButton(token)));
    } catch (err) {
      mount(tokenBox, notice('error', errText(err)));
    } finally {
      showBtn.disabled = false;
    }
  });

  const rotateBtn = h('button', { type: 'button', class: 'btn btn-warn' }, t('key.rotate'));
  rotateBtn.addEventListener('click', () => {
    const yes = h('button', { type: 'button', class: 'btn btn-warn' }, t('key.confirmYes'));
    const no = h('button', { type: 'button', class: 'btn btn-ghost' }, t('cancel'));
    no.addEventListener('click', () => mount(tokenBox));
    yes.addEventListener('click', async () => {
      yes.disabled = true;
      try {
        const { token } = await api('POST', `/api/connections/${conn.id}/rotate`);
        shown = true;
        showBtn.textContent = t('key.hide');
        mount(tokenBox, h('div', { class: 'stack' },
          notice('ok', t('key.rotated')),
          h('div', { class: 'token-row' }, h('div', { class: 'code-box' }, token), copyButton(token))));
      } catch (err) {
        mount(tokenBox, notice('error', errText(err)));
      }
    });
    mount(tokenBox, h('div', { class: 'notice warn' }, icon('warn', 20),
      h('div', {}, h('p', {}, t('key.confirm')), h('div', { class: 'btn-row', style: null }, yes, no))));
  });
  mount(out, showBtn, rotateBtn);

  const issued = t('key.issued', { date: fmtDate(conn.tokenIssuedAt, lang) })
    + (conn.tokenRotations ? t('key.rotations', { n: conn.tokenRotations }) : '');
  return h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h2', {}, t('key.title')), h('span', { class: 'muted' }, issued)),
    h('p', { class: 'muted' }, t('key.lead')),
    out, tokenBox);
}

function eventLabel(ev) {
  if (ev.type === 'status') return t(`ev.status.${ev.detail}`);
  return t(`ev.${ev.type}`);
}

function eventsPanel(conn) {
  if (!conn.events || !conn.events.length) return null;
  return h('section', { class: 'panel' },
    h('h2', {}, t('events.title')),
    h('ul', { class: 'list' }, conn.events.map((ev) => {
      const dot = ev.type === 'status' ? (ev.detail === 'online' ? 'ok' : ev.detail === 'offline' ? 'bad' : '') : '';
      return h('li', {}, h('span', { class: `ev-dot ${dot}` }), h('span', { class: 'grow' }, eventLabel(ev)),
        h('span', { class: 'when' }, fmtDate(ev.created_at, lang, true)));
    })));
}

function helpPanel() {
  const err = h('div');
  const conns = state.connections;
  const select = conns.length > 1
    ? h('div', { class: 'field' }, h('label', { for: 'h-conn' }, t('help.conn')),
      h('select', { class: 'select', id: 'h-conn', name: 'connectionId' },
        conns.map((c) => h('option', { value: String(c.id), selected: state.ticketConn === c.id ? true : null }, c.hostname))))
    : null;
  const submit = h('button', { class: 'btn', type: 'submit' }, t('help.send'));
  const form = h('form', { class: 'stack' },
    select,
    h('div', { class: 'field' }, h('label', { for: 'h-msg' }, t('help.message')),
      h('textarea', { class: 'textarea', id: 'h-msg', name: 'message', rows: '4', maxlength: '4000', placeholder: t('help.placeholder') })),
    conns.length ? h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'diag', checked: true }), h('span', {}, t('help.diag'))) : null,
    err, submit);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submit.disabled = true;
    mount(err);
    const connectionId = conns.length ? Number(form.connectionId ? form.connectionId.value : conns[0].id) : null;
    try {
      await api('POST', '/api/tickets', {
        message: form.message.value,
        connectionId,
        attachDiagnostics: !!(form.diag && form.diag.checked),
      });
      toast(t('help.sent'));
      await renderHome(true);
    } catch (ex) {
      mount(err, notice('error', errText(ex)));
      submit.disabled = false;
    }
  });
  return h('section', { class: 'panel' },
    h('h2', {}, t('help.title')),
    h('p', { class: 'muted' }, t('help.lead')),
    form,
    h('a', { href: `tel:${PHONE.replace(/\s/g, '')}`, class: 'muted' }, t('help.call', { phone: PHONE })));
}

function ticketsPanel() {
  if (!state.tickets.length) return null;
  return h('section', { class: 'panel' },
    h('h2', {}, t('tickets.title')),
    state.tickets.map((tk) => {
      const replyBox = h('div');
      if (tk.status === 'open') {
        const ta = h('textarea', { class: 'textarea', rows: '2', 'aria-label': t('ticket.reply'), placeholder: t('ticket.replyPh') });
        const send = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' }, t('ticket.reply'));
        send.addEventListener('click', async () => {
          if (!ta.value.trim()) return;
          send.disabled = true;
          try {
            await api('POST', `/api/tickets/${tk.id}/messages`, { message: ta.value });
            await renderHome(true);
          } catch (err) {
            toast(errText(err));
            send.disabled = false;
          }
        });
        mount(replyBox, ta, h('div', { class: 'btn-row' }, send));
      }
      return h('div', { class: 'ticket' },
        h('div', { class: 'ticket-head' }, h('strong', {}, `#${tk.id}`),
          h('span', { class: `pill plain ${tk.status === 'open' ? 'degraded' : 'online'}` }, tk.status === 'open' ? t('ticket.open') : t('ticket.closed'))),
        tk.messages.map((m) => h('div', { class: `bubble ${m.author === 'admin' ? 'admin' : ''}` },
          m.body,
          h('span', { class: 'who' }, `${m.author === 'admin' ? t('ticket.support') : t('ticket.you')} · ${fmtDate(m.createdAt, lang, true)}`))),
        replyBox);
    }));
}

/* ---------- setup wizard ---------- */

const STEP_KEY = (id) => `shl_setup_step_${id}`;

function savedStep(id) {
  try { return Number(localStorage.getItem(STEP_KEY(id))) || 2; } catch { return 2; }
}

async function renderSetup(connId) {
  if (connId) {
    if (!state.setup || state.setup.connId !== connId) {
      const list = await api('GET', '/api/connections');
      state.connections = list.connections;
      const conn = list.connections.find((c) => c.id === connId);
      if (!conn) { location.hash = '#setup'; return; }
      state.setup = { connId, step: savedStep(connId), token: null, justCreated: false };
    }
  } else if (!state.setup || state.setup.connId) {
    state.setup = { connId: null, step: 1, name: '', service: state.config.defaultService || '', nameCheck: null };
  }
  drawSetup();
}

function currentConn() {
  return state.connections.find((c) => c.id === state.setup.connId);
}

function goStep(n) {
  state.setup.step = n;
  state.setup.check = n === 5 ? state.setup.check : null;
  if (state.setup.connId) {
    try { localStorage.setItem(STEP_KEY(state.setup.connId), String(n)); } catch { /* ignore */ }
  }
  drawSetup();
  app.querySelector('.step-body').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function drawSetup() {
  const s = state.setup;
  const steps = [1, 2, 3, 4, 5].map((n) => {
    const done = n < s.step || (n === 1 && s.connId);
    const reachable = s.connId ? n >= 2 : n === 1;
    return h('li', {}, h('button', {
      type: 'button',
      class: done && n !== s.step ? 'done' : '',
      'aria-current': n === s.step ? 'step' : null,
      disabled: !reachable || n === s.step ? true : null,
      onClick: () => goStep(n),
    },
    h('span', { class: 'step-circle' }, done && n !== s.step ? icon('check', 16, 3) : String(n)),
    h('span', { class: 'step-text' }, h('span', { class: 'step-title' }, t(`s${n}.t`)), h('span', { class: 'step-desc' }, t(`s${n}.d`)))));
  });

  const body = h('section', { class: 'step-body' });
  const content = [stepOne, stepTwo, stepThree, stepFour, stepFive][s.step - 1]();
  body.append(h('div', { class: 'step-kicker' }, t('step', { n: s.step })), ...[content].flat());

  // footer
  const helpBtn = h('a', { class: 'btn-link', href: '#help', onClick: () => { state.ticketConn = s.connId; } }, icon('help', 18), t('helpBtn'));
  const nav = h('div', { class: 'btn-row' });
  if (s.step > 2) nav.append(h('button', { type: 'button', class: 'btn btn-ghost', onClick: () => goStep(s.step - 1) }, t('back')));
  if (s.step >= 2 && s.step < 5) {
    nav.append(h('button', { type: 'button', class: 'btn', onClick: () => goStep(s.step + 1) }, s.step === 4 ? t('toCheck') : t('next')));
  }
  if (s.step >= 2) body.append(h('div', { class: 'step-foot' }, helpBtn, nav));

  mount(app,
    h('div', { class: 'page-head' }, h('div', { class: 'stack' }, h('h1', {}, t('setup.title')), h('p', { class: 'muted' }, t('setup.lead')))),
    h('div', { class: 'wizard' }, h('ol', { class: 'stepper', 'aria-label': t('setup.title') }, steps), body));
}

function stepOne() {
  const s = state.setup;
  const base = state.config.baseDomain || 'smarthomelatvija.lv';
  const stateLine = h('div', { class: 'name-state' });
  const preview = h('span', { class: 'mono' }, `https://${s.name || '…'}.${base}`);
  const err = h('div');
  let timer = null;
  let seq = 0;

  const renderState = () => {
    const c = s.nameCheck;
    const rule = h('span', { class: 'muted' }, t('s1.rule'));
    if (!c) return mount(stateLine, rule);
    if (c === 'checking') return mount(stateLine, h('span', { class: 'muted' }, t('s1.checking')), rule);
    if (c.ok) return mount(stateLine, h('span', { class: 'ok' }, icon('check', 16, 2.6), ' ', t('s1.free')), rule);
    return mount(stateLine, h('span', { class: 'bad' }, t(`err.${c.reason}`)));
  };

  const input = h('input', {
    id: 'sub', type: 'text', value: s.name, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'none',
    inputmode: 'url', maxlength: '30', 'aria-describedby': 'sub-state',
  });
  input.addEventListener('input', () => {
    s.name = input.value.trim().toLowerCase();
    preview.textContent = `https://${s.name || '…'}.${base}`;
    clearTimeout(timer);
    if (!s.name) { s.nameCheck = null; renderState(); return; }
    s.nameCheck = 'checking';
    renderState();
    const my = ++seq;
    timer = setTimeout(async () => {
      try {
        const res = await api('GET', `/api/names/check?name=${encodeURIComponent(s.name)}`);
        if (my === seq) s.nameCheck = res;
      } catch {
        if (my === seq) s.nameCheck = null;
      }
      if (my === seq) renderState();
    }, 400);
  });
  stateLine.id = 'sub-state';
  renderState();

  const service = h('input', { class: 'input mono', id: 'local', type: 'text', value: s.service, spellcheck: 'false' });
  service.addEventListener('input', () => { s.service = service.value; });

  const create = h('button', { type: 'button', class: 'btn' }, t('s1.create'));
  create.addEventListener('click', async () => {
    create.disabled = true;
    create.textContent = t('s1.creating');
    mount(err);
    try {
      const res = await api('POST', '/api/connections', { name: s.name, service: s.service });
      state.connections.push({ ...res.connection, events: [] });
      state.setup = { connId: res.connection.id, step: 2, token: res.token, justCreated: true };
      history.replaceState(null, '', `#setup/${res.connection.id}`);
      try { localStorage.setItem(STEP_KEY(res.connection.id), '2'); } catch { /* ignore */ }
      drawSetup();
    } catch (ex) {
      mount(err, notice('error', errText(ex)));
      create.disabled = false;
      create.textContent = t('s1.create');
    }
  });

  return [
    h('h2', {}, t('s1.h')),
    h('p', { class: 'lead' }, t('s1.p')),
    h('div', { class: 'field' }, h('label', { for: 'sub' }, t('s1.label')),
      h('div', { class: 'name-input' }, input, h('span', { class: 'suffix' }, `.${base}`)), stateLine),
    h('div', { class: 'preview' }, h('span', { class: 'hint' }, t('s1.preview')), preview),
    h('details', { class: 'more' }, h('summary', {}, t('s1.advanced')),
      h('div', { class: 'field' }, h('label', { for: 'local' }, t('s1.local')), service, h('span', { class: 'hint' }, t('s1.localHint')))),
    err,
    h('div', { class: 'btn-row' }, create),
  ];
}

function stepTwo() {
  const conn = currentConn();
  const created = state.setup.justCreated && conn
    ? (() => {
      const [a, b] = t('s2.created').split('{host}');
      return h('div', { class: 'notice ok', role: 'status' }, icon('okCircle', 20), h('span', {}, a, h('strong', {}, conn.hostname), b));
    })()
    : null;
  return [
    created,
    h('h2', {}, t('s2.h')),
    h('p', { class: 'lead' }, t('s2.p')),
    h('div', { class: 'stack' },
      h('a', { class: 'btn', href: MY_HA_ADD_REPO, target: '_blank', rel: 'noopener' }, icon('external', 18), t('s2.btn')),
      h('span', { class: 'hint' }, t('s2.btnHint'))),
    h('details', { class: 'more' }, h('summary', {}, t('s2.manual')),
      h('ol', { class: 'howto' },
        tHtml('li', 's2.m1'),
        h('li', {}, h('div', { class: 'stack' }, h('span', { html: t('s2.m2') }),
          h('div', { class: 'token-row' }, h('div', { class: 'code-box' }, APP_REPOSITORY), copyButton(APP_REPOSITORY)))),
        tHtml('li', 's2.m3'))),
  ];
}

function stepThree() {
  const s = state.setup;
  const box = h('div', { class: 'code-box' }, '…');
  const toggle = h('button', { type: 'button', class: 'btn btn-ghost' }, t('show'));
  const copyHolder = h('span');
  let shown = false;
  const fill = () => {
    if (!s.token) return;
    box.textContent = shown ? s.token : `${s.token.slice(0, 18)}${'•'.repeat(24)}${s.token.slice(-6)}`;
    toggle.textContent = shown ? t('hide') : t('show');
    mount(copyHolder, copyButton(s.token, 'btn btn-lime'));
  };
  toggle.addEventListener('click', () => { shown = !shown; fill(); });
  if (s.token) fill();
  else {
    api('GET', `/api/connections/${s.connId}/token`)
      .then((r) => { s.token = r.token; fill(); })
      .catch((err) => { box.textContent = errText(err); });
  }
  return [
    h('h2', {}, t('s3.h')),
    h('div', { class: 'field' }, h('span', { class: 'label' }, t('s3.your')),
      h('div', { class: 'token-row' }, box, h('div', { class: 'btn-row' }, copyHolder, toggle))),
    h('ol', { class: 'howto' }, tHtml('li', 's3.l1'), tHtml('li', 's3.l2'), tHtml('li', 's3.l3')),
    h('div', { class: 'notice warn' }, icon('warn', 20), h('span', { html: t('s3.warn') })),
  ];
}

function stepFour() {
  return [
    h('h2', {}, t('s4.h')),
    h('p', { class: 'lead' }, t('s4.p')),
    notice('info', t('s4.info')),
    h('ol', { class: 'howto' }, tHtml('li', 's4.l1'), tHtml('li', 's4.l2'),
      h('li', {}, h('div', { class: 'stack' }, h('span', {}, t('s4.l3')),
        h('div', { class: 'token-row' }, h('div', { class: 'code-box' }, TRUSTED_PROXY), copyButton(TRUSTED_PROXY))))),
    h('details', { class: 'more' }, h('summary', {}, t('s4.yaml')),
      h('pre', { class: 'code-box' }, YAML),
      h('div', { class: 'btn-row' }, copyButton(YAML)),
      h('p', { class: 'hint' }, t('s4.yamlNote'))),
  ];
}

function checksView(res, compact = false) {
  const http = res.checks.find((c) => c.id === 'http');
  const tunnel = res.checks.find((c) => c.id === 'tunnel');
  const allOk = res.checks.every((c) => c.ok);
  let hint = null;
  if (!allOk) {
    const code = tunnel && !tunnel.ok ? 'tunnel_offline' : http ? http.result : 'unknown';
    hint = notice('warn', t(`hint.${code}`) !== `hint.${code}` ? t(`hint.${code}`) : t('hint.unknown'));
  }
  return h('div', { class: 'stack' },
    compact ? null : (allOk
      ? h('div', { class: 'big-ok', role: 'status' }, h('span', { class: 'circle' }, h('span', { style: null }, icon('check', 24, 3))), t('s5.ok'))
      : h('h3', {}, t('s5.fail'))),
    h('ul', { class: 'checks' }, res.checks.map((c) => h('li', {},
      h('span', { class: `ck ${c.ok ? 'ok' : 'bad'}` }, icon(c.ok ? 'check' : 'x', 14, 3)),
      h('span', { class: 'ck-text' }, h('span', { class: 'ck-title' }, t(`check.${c.id}`)),
        h('span', { class: 'ck-detail' }, c.ok ? t('ok') : (c.id === 'http' && c.httpStatus ? `HTTP ${c.httpStatus}` : t('notOk'))))))),
    hint);
}

function stepFive() {
  const s = state.setup;
  const conn = currentConn();
  const out = h('div');
  const btn = h('button', { type: 'button', class: 'btn' }, s.check ? t('s5.again') : t('s5.btn'));
  const run = async () => {
    btn.disabled = true;
    btn.textContent = t('s5.checking');
    try {
      s.check = await api('POST', `/api/connections/${s.connId}/check`);
      drawSetup();
    } catch (err) {
      mount(out, notice('error', errText(err)));
      btn.disabled = false;
      btn.textContent = t('s5.btn');
    }
  };
  btn.addEventListener('click', run);

  const parts = [h('h2', {}, t('s5.h'))];
  if (!s.check) {
    parts.push(h('p', { class: 'lead' }, t('s5.p')), h('div', { class: 'btn-row' }, btn), out);
    return parts;
  }
  parts.push(checksView(s.check), out);
  if (s.check.checks.every((c) => c.ok) && conn) {
    parts.push(
      h('div', { class: 'btn-row' },
        h('a', { class: 'btn btn-lime', href: conn.url, target: '_blank', rel: 'noopener' }, t('s5.open', { host: conn.hostname })),
        h('a', { class: 'btn btn-ghost', href: '#' }, t('s5.toHome'))),
      h('p', { class: 'hint' }, t('s5.app')));
  } else {
    parts.push(h('div', { class: 'btn-row' }, btn));
  }
  return parts;
}

/* ---------- start ---------- */

(async function boot() {
  state.config = await api('GET', '/api/config').catch(() => ({}));
  try {
    const me = await api('GET', '/api/me');
    state.user = me.user;
  } catch {
    state.user = null;
  }
  lang = initialLang(state.user && state.user.lang);
  route();
})();
