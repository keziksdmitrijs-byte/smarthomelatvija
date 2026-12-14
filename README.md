# SmartHomeLatvija.lv

Сайт установщика умных домов + кабинет клиента для удалённого доступа к Home Assistant через Cloudflare Tunnel + админ-панель.

- **Главная** (`/`) — LV / RU / EN: интерактивный дом (кнопки меняют картинку, `assets/js/house.js` + `assets/css/house.css`), «Что для вас важно?» (`assets/js/interactive.js`), ссылки на разделы.
- **Разделы:** `/risinajumi/` (почему мы, экономия, примеры), `/ka-stradajam/` (этапы работы + удалённый доступ), `/buj/` (вопросы), `/kontakti/` (форма заявки). Иллюстрации — `public/assets/img/*.svg`.
- **Калькулятор** (`/calculator/`) — примерная стоимость умного дома в 3 шага (перенесён со старого сайта, те же цены). Цены и коэффициенты — в начале `public/assets/js/calc.js`. Кнопка «Запросить предложение» подставляет расчёт в форму заявки.
- **Кабинет клиента** (`/portal/`) — мастер подключения в 5 шагов: адрес → приложение Cloudflared → ключ (токен) → настройка HA → автоматическая проверка. Также: статус, обновление ключа, история, обращения в поддержку.
- **Админ-панель** (`/admin/`, на русском) — все подключения со статусами, диагностика, ротация токена, сброс соединений, отзыв доступа, клиенты и ссылки-приглашения, обращения, заявки с сайта.

Всё работает на бесплатном тарифе Cloudflare: **Pages** (сайт), **Pages Functions** (API), **D1** (база данных). Туннели создаются в вашем аккаунте Cloudflare через API. Ключ API хранится только на сервере, в браузер не попадает. Токены туннелей в базе не хранятся: их каждый раз читают из Cloudflare.

## Как это работает

```
Клиент в кабинете ──► /api (Pages Functions) ──► Cloudflare API
                                                   1. создать туннель (config_src: cloudflare)
                                                   2. маршрут: имя.smarthomelatvija.lv → http://homeassistant:8123
                                                   3. DNS CNAME → <tunnel-id>.cfargotunnel.com (proxied)
                                                   4. получить токен
Клиент вставляет токен в приложение Cloudflared в HA (поле tunnel_token) → туннель онлайн
```

Статусы Cloudflare переводятся так: `healthy` → онлайн, `degraded` → нестабильно, `down` → офлайн, `inactive` → ждёт настройки.

## Запуск на компьютере (демо, без Cloudflare)

```bash
npm install
cp .dev.vars.example .dev.vars      # DEMO_MODE=true — Cloudflare API имитируется
npm run dev                         # http://localhost:8788
```

- Админка: http://localhost:8788/admin/, пароль из `.dev.vars` (`demo-admin-password`).
- Кабинет: http://localhost:8788/portal/. В демо разрешена свободная регистрация. Туннель «подключается» сам через 20 секунд.
- Тесты: `npm test`.

## Публикация в Cloudflare

1. **База данных**
   ```bash
   npx wrangler login
   npx wrangler d1 create smarthomelatvija
   ```
   Скопируйте `database_id` из ответа в `wrangler.toml`, затем:
   ```bash
   npm run db:migrate:remote
   ```

2. **Проект Pages.** Workers & Pages → Create → Pages → *Connect to Git* → этот репозиторий.
   - Build command: *(пусто)*
   - Build output directory: `public`

   Привязка D1 возьмётся из `wrangler.toml`. Можно и без Git: `npm run deploy`.

3. **Токен Cloudflare API.** My Profile → API Tokens → Create Token → *Custom token*:
   - Account → **Cloudflare Tunnel** → Edit
   - Zone → **DNS** → Edit (Zone Resources: только `smarthomelatvija.lv`)

4. **Секреты.** Pages-проект → Settings → Variables and Secrets (или `npx wrangler pages secret put ИМЯ`):

   | Имя | Что это |
   |---|---|
   | `CF_API_TOKEN` | токен из шага 3 |
   | `CF_ACCOUNT_ID` | ID аккаунта (Overview домена, справа) |
   | `CF_ZONE_ID` | Zone ID домена |
   | `ADMIN_PASSWORD` | пароль админ-панели |
   | `SESSION_SECRET` | случайная строка ≥ 24 символов: `openssl rand -base64 32` |

5. **Домен.** Pages-проект → Custom domains → `smarthomelatvija.lv`. Зона домена должна быть в Cloudflare.

6. **Защита админки (настроено).** Access-приложение «SmartHomeLatvija admin»: `smarthomelatvija.lv/admin*` и `smarthomelatvija.lv/api/admin*`, вход только по коду на e-mail владельца. На других адресах (`www`, `*.pages.dev`) `functions/_middleware.js` перенаправляет `/admin` на основной домен и закрывает `/api/admin`.

   Было в инструкции: Zero Trust → Access → Applications → Self-hosted: пути `smarthomelatvija.lv/admin*` и `smarthomelatvija.lv/api/admin*`, доступ только для вашего e-mail. Бесплатно до 50 пользователей. Пароль админки при этом остаётся вторым уровнем защиты.

Остальные настройки — в `wrangler.toml` (`[vars]`): `BASE_DOMAIN`, `DEFAULT_SERVICE`, `MAX_CONNECTIONS_PER_CLIENT`, `ALLOW_SIGNUP`, `DNS_RECORD_LIMIT`.

## Работа с клиентами

1. Админка → **Клиенты → Новый клиент** → ссылка-приглашение. Отправьте её клиенту; по ней он задаёт пароль.
2. Клиент сам проходит мастер в кабинете. Или вы при установке создаёте подключение сами: **+ Подключение** → токен сразу вставляете в Cloudflared.
3. Если клиент забыл пароль — **Сброс пароля** даёт новую ссылку.
4. Если что-то не работает, в карточке подключения видно:
   - на месте ли DNS и маршрут;
   - сколько соединений у туннеля (у здорового — 4);
   - чем отвечает адрес: 400 — не включён trusted proxy в HA, 502 — неверный локальный адрес, 530/1033 — туннель не подключён.

Регистрация без приглашения выключена (`ALLOW_SIGNUP = "false"`), чтобы посторонние не создавали туннели в вашем аккаунте.

## Ограничения Cloudflare, о которых стоит помнить

- **Туннели:** 1000 на аккаунт бесплатно.
- **DNS-записи:** на бесплатном тарифе 200 на зону, если зона добавлена после 01.09.2024, и 1000 — если раньше. Каждому клиенту нужна одна запись. Текущий расход виден в админке; лимит задаётся в `DNS_RECORD_LIMIT`.
- **Адреса клиентов только одного уровня:** `имя.smarthomelatvija.lv`. Бесплатный сертификат (Universal SSL) не покрывает `имя.ha.smarthomelatvija.lv`.

## Что ещё нужно сделать перед переключением домена

- **Старые подключения.** Подключения, созданные старым сайтом, есть в Cloudflare, но не в этой базе. Их можно добавить через «Новый клиент» + новое подключение или перенести скриптом.
- **Уведомления (по желанию).** Письма о новых заявках и обращениях и проверка статусов по расписанию — это отдельный Worker с cron. Сейчас статусы обновляются, когда открывается админка или кабинет.

## Структура

```
public/                 статический сайт
  index.html            главная (LV, переводы RU/EN в assets/js/site.js)
  risinajumi/ ka-stradajam/ buj/ kontakti/   остальные страницы (общие шапка, подвал и переводы)
  calculator/index.html калькулятор       → assets/js/calc.js, assets/css/calc.css
  portal/index.html     кабинет клиента  → assets/js/portal.js, portal-i18n.js
  admin/index.html      админ-панель     → assets/js/admin.js
  assets/fonts/         шрифты Inter, Manrope, JetBrains Mono (локально, без Google)
  _headers              заголовки безопасности (CSP и др.)
functions/api/          API (Cloudflare Pages Functions)
src/lib/                логика: Cloudflare API, сессии, пароли, подключения
migrations/             схема базы D1
tests/                  unit-тесты (npm test)
```
