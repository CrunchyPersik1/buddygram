-- ============================================================
--  BuddyGram — схема базы данных для Supabase
--  Вставь этот файл целиком в Supabase → SQL Editor → Run
--  Файл можно запускать повторно, он идемпотентный.
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1. Профили
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  username     text not null unique,
  display_name text not null,
  avatar_color text not null default '#7c5cff',
  created_at   timestamptz not null default now()
);

create unique index if not exists profiles_username_lower_idx
  on public.profiles (lower(username));

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_all" on public.profiles;
create policy "profiles_select_all" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles
  for insert to authenticated with check (id = auth.uid());

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ------------------------------------------------------------
-- 2. Сообщения
-- ------------------------------------------------------------
create table if not exists public.messages (
  id           uuid primary key default gen_random_uuid(),
  sender_id    uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  kind         text not null default 'text' check (kind in ('text', 'voice')),
  body         text,
  audio_path   text,
  duration_ms  integer,
  created_at   timestamptz not null default now(),
  read_at      timestamptz
);

create index if not exists messages_sender_idx    on public.messages (sender_id, created_at desc);
create index if not exists messages_recipient_idx on public.messages (recipient_id, created_at desc);

alter table public.messages enable row level security;

drop policy if exists "messages_select_own" on public.messages;
create policy "messages_select_own" on public.messages
  for select to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid());

drop policy if exists "messages_insert_own" on public.messages;
create policy "messages_insert_own" on public.messages
  for insert to authenticated with check (sender_id = auth.uid());

drop policy if exists "messages_update_read" on public.messages;
create policy "messages_update_read" on public.messages
  for update to authenticated
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

-- ------------------------------------------------------------
-- 3. Права на таблицы для ролей API
--    RLS ограничивает строки, GRANT открывает саму таблицу.
--    Без этого PostgREST вернёт "permission denied for table".
-- ------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.messages to authenticated;

grant all on public.profiles to service_role;
grant all on public.messages to service_role;

-- ------------------------------------------------------------
-- 4. Realtime (живая доставка сообщений)
-- ------------------------------------------------------------
alter table public.messages replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.messages;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- ------------------------------------------------------------
-- 5. Проверка свободного username (доступна без логина)
-- ------------------------------------------------------------
create or replace function public.username_available(u text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(trim(u)));
$$;

grant execute on function public.username_available(text) to anon, authenticated;

-- ------------------------------------------------------------
-- 6. Цвет аватарки из uuid
-- ------------------------------------------------------------
create or replace function public.pick_color(seed uuid)
returns text
language sql
immutable
as $$
  select (array['#7c5cff', '#22d3ee', '#f472b6', '#fbbf24', '#34d399', '#fb7185', '#60a5fa', '#a78bfa'])
         [1 + (abs(hashtext(seed::text)::bigint) % 8)];
$$;

-- ------------------------------------------------------------
-- 7. Автосоздание профиля при регистрации
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uname text := lower(trim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  dname text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
begin
  if uname = '' then
    uname := 'user_' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;
  if dname is null then
    dname := uname;
  end if;

  insert into public.profiles (id, username, display_name, avatar_color)
  values (new.id, uname, dname, public.pick_color(new.id))
  on conflict (id) do nothing;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 8. Хранилище голосовых (приватный bucket "voice")
--    Обёрнуто в DO: если у роли нет прав на storage.objects,
--    остальная схема всё равно создастся (будет NOTICE).
-- ------------------------------------------------------------
do $do$
begin
  insert into storage.buckets (id, name, public)
  values ('voice', 'voice', false)
  on conflict (id) do nothing;

  execute $sql$drop policy if exists "voice_insert_own" on storage.objects$sql$;
  execute $sql$create policy "voice_insert_own" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'voice' and (storage.foldername(name))[1] = auth.uid()::text)$sql$;

  execute $sql$drop policy if exists "voice_select_auth" on storage.objects$sql$;
  execute $sql$create policy "voice_select_auth" on storage.objects
    for select to authenticated
    using (bucket_id = 'voice')$sql$;

  execute $sql$drop policy if exists "voice_delete_own" on storage.objects$sql$;
  execute $sql$create policy "voice_delete_own" on storage.objects
    for delete to authenticated
    using (bucket_id = 'voice' and (storage.foldername(name))[1] = auth.uid()::text)$sql$;
exception
  when others then
    raise notice 'Storage-политики не созданы (%): создай их в Dashboard → Storage → voice → Policies', sqlerrm;
end
$do$;

-- Готово.
