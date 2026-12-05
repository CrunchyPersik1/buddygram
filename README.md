# BuddyGram

**Живая версия:** https://buddygram-nx4e.onrender.com

Мессенджер на React + Vite, бэкенд — Supabase (Auth, Postgres, Realtime, Storage).
Регистрация по username, поиск людей, текстовые сообщения, голосовые и кружочки,
статусы «в сети» и «печатает…», галочки прочтения. Работает с телефона и компьютера одновременно.

## Что внутри

| | |
|---|---|
| **Админка** | панель владельца: статистика, пользователи и балансы, цены подарков, лента сообщений — доступ только у аккаунтов из `public.admins` |
| **Профиль как в Telegram** | отдельная страница: обложка с рамкой, аватар, имя, статус, юзернеймы, кнопки «Написать»/«Подарить», блок подарков с сеткой и экраном подарка |
| **Юзернеймы** | один главный + до 11 дополнительных, все участвуют в поиске |
| **Подарки** | те самые 11 подарков Telegram: оригинальные Lottie-анимации из `getAvailableGifts`, пиксель в пиксель |
| **Кружочки** | видеосообщения с камеры, круглый плеер с прогресс-кольцом, до 60 секунд |
| **Темы** | Buddy, Неоновый Токсин (`#B4FF00` / `#0A1F00`), Фиолетовый Туман, Поток Лавы, КиберВолна |

Подарки стоят buddy: 1000 на старте + бонус 250 раз в 12 часов. Цену проверяет сервер
через `public.gift_catalog`, клиент не может отправить подарок за 0.

Набор и цены совпадают с Telegram: сердце и мишка — 15, подарок и роза — 25,
тортик, букет, ракета и шампанское — 50, кубок, кольцо и алмаз — 100.

Арт не нарисован руками: в `public/gifts/lottie` лежат настоящие `.tgs` из
Telegram, распакованные в Lottie JSON, а в `public/gifts/webp` — их превью.
`GiftView` проигрывает анимацию через lottie-web на размерах от 80px и берёт
готовый WebP на мелких иконках; если файл не загрузился — откат на эмодзи.

В переписке подарок — сервисная карточка по центру чата, как в Telegram:
«Подарок от <кто подарил>», строка «<получатель> может показать этот подарок
на своей странице или обменять его на N buddy» и кнопка «Посмотреть».
N — всегда цена из каталога (`gift.price`), та же, за которую подарок покупают.

По нажатию открывается экран подарка: большой арт, название, редкость,
строки «От / Кому / Дата / Стоимость», подпись и кнопка **«Продать за N buddy»**.
Продать может только получатель и только один раз — это проверяет RPC
`public.sell_gift`, она же зачисляет цену на баланс и ставит `gift_sold_at`.
Проданный подарок остаётся в чате с пометкой «Подарок продан за N buddy»
и пропадает из «Мои подарки» и карточки профиля.

### Админка

Настройки → Аккаунт → «Админ-панель» — пункт виден только тем, кто есть
в таблице `public.admins`. Доступ проверяется на сервере: каждая функция
(`is_admin`, `admin_stats`, `admin_users`, `admin_add_balance`,
`admin_set_gift_price`, `admin_messages`, `admin_delete_message`,
`admin_delete_user`) — `security definer` и первым делом кидает
`Нет доступа`, если `auth.uid()` не админ. Спрятать кнопку мало — без строки
в `admins` RPC всё равно не ответит.

Добавить админа:

```sql
insert into public.admins (user_id)
select id from public.profiles where username = 'sleepyusa'
on conflict do nothing;
```

Убрать: `delete from public.admins where user_id = '<uuid>';`

---

## 1. Supabase (5 минут)

1. Создай проект на [supabase.com/dashboard](https://supabase.com/dashboard).
2. **SQL Editor → New query** → вставь целиком `supabase/schema.sql` → **Run**.
   Скрипт создаёт таблицы `profiles` и `messages`, RLS-политики, bucket `voice`,
   realtime-публикацию и триггер, который сам создаёт профиль при регистрации.
3. **Authentication → Sign In / Providers → Email** → выключи **Confirm email**.
   Без этого после регистрации не будет сессии (аккаунты без реальной почты).
4. **Project Settings → API** → скопируй:
   - `Project URL` — вида `https://xxxxxxxx.supabase.co`
   - `anon public` — длинный JWT

Эти два значения и есть всё, что нужно приложению.

## 2. Запуск локально

```bash
npm install
```

Создай `.env` (по образцу `.env.example`):

```
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

```bash
npm run dev
```

Без `.env` приложение при первом открытии покажет экран настройки — там можно вставить
URL и ключ руками, они сохранятся в браузере.

## 3. Деплой на Render

Вариант A — Blueprint (в репозитории уже лежит `render.yaml`):

1. Залей проект в GitHub/GitLab.
2. Render → **New → Blueprint** → выбери репозиторий.
3. Render спросит `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` — вставь значения.
4. Deploy.

Вариант B — вручную:

1. Render → **New → Static Site** → подключи репозиторий.
2. Build Command: `npm ci && npm run build`
3. Publish Directory: `dist`
4. **Environment → Add Environment Variable**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
5. **Redirects/Rewrites**: `/*` → `/index.html` (тип Rewrite).

`VITE_*` переменные вшиваются в бандл на этапе сборки — после их изменения нужен
**Manual Deploy → Clear build cache & deploy**.

## 4. Как переписываться с двух устройств

1. Открой ссылку Render на телефоне и на компьютере.
2. Зарегистрируй два разных аккаунта (например `@alex` и `@mira`).
3. На одном устройстве найди второго по username в поиске сверху → напиши.
4. На втором устройстве войди под своим аккаунтом — диалог уже там.

Голосовые работают только по HTTPS (или на `localhost`) — на Render HTTPS есть по умолчанию.

---

## Структура

```
src/
  lib/
    config.ts      чтение/запись Supabase-конфига (env + localStorage)
    supabase.ts    ленивый клиент
    api.ts         все запросы: auth, профили, сообщения, подарки, storage
    looks.ts       каталог баннеров и рамок
    gifts.ts       каталог подарков, редкости, цены
    theme.ts       темы и их применение
    utils.ts       форматирование, сжатие картинок, mime для записи
  components/
    AuthScreen     вход / регистрация
    SetupScreen    подключение своего Supabase
    Messenger      состояние, realtime, presence, поиск, список чатов
    ChatPanel      лента сообщений + композер
    Recorder       запись голосового через MediaRecorder
    CircleRecorder запись кружочка с камеры
    CircleMessage  круглый видеоплеер
    VoicePlayer    плеер с волной и перемоткой
    MessageBubble  пузырь сообщения и кружочек
    GiftMessage    карточка подарка по центру чата + модалка «Посмотреть»
    Settings       настройки: профиль, оформление, подарки, темы, аккаунт
    GiftPicker     выбор и отправка подарка с анимацией
    GiftView       Lottie-анимация Telegram + WebP/эмодзи-фолбэки
    GiftArt        эмодзи-фолбэк, если не загрузился ни один файл
    ProfileCard    профиль как в TG: обложка, аватар, действия, подарки
    GiftDetail     экран подарка (арт, редкость, цена, продажа)
supabase/schema.sql  вся схема базы
render.yaml          blueprint для Render
```

## Если что-то не работает

| Симптом | Причина |
| --- | --- |
| «Ключи верные, но таблиц нет» | не прогнан `supabase/schema.sql` |
| После регистрации пустой экран | включён `Confirm email` — выключи его |
| Сообщения не приходят в реальном времени | в SQL Editor выполни `alter publication supabase_realtime add table public.messages;` |
| «Нет доступа к микрофону» | сайт открыт по `http://` — нужен `https://` или `localhost` |
| Пустой список чатов | ещё нет ни одного сообщения — найди человека через поиск |
