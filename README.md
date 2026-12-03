# BuddyGram

**Живая версия:** https://buddygram-nx4e.onrender.com

Мессенджер на React + Vite, бэкенд — Supabase (Auth, Postgres, Realtime, Storage).
Регистрация по username, поиск людей, текстовые и голосовые сообщения, статусы «в сети»
и «печатает…», галочки прочтения. Работает с телефона и компьютера одновременно.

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
    api.ts         все запросы: auth, профили, сообщения, storage
    utils.ts       форматирование, перевод ошибок, mime для записи
  components/
    AuthScreen     вход / регистрация
    SetupScreen    подключение своего Supabase
    Messenger      состояние, realtime, presence, поиск, список чатов
    ChatPanel      лента сообщений + композер
    Recorder       запись голосового через MediaRecorder
    VoicePlayer    плеер с волной и перемоткой
    MessageBubble  пузырь сообщения, время, галочки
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
