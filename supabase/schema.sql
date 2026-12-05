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
  banner_id    text not null default 'aurora',
  frame_id     text not null default 'none',
  extra_usernames text[] not null default '{}',
  created_at   timestamptz not null default now()
);

-- для баз, созданных до появления оформления профиля
alter table public.profiles
  add column if not exists banner_id text not null default 'aurora',
  add column if not exists frame_id text not null default 'none',
  add column if not exists extra_usernames text[] not null default '{}';

-- аватар, баннер, рамки, био, тема, баланс buddy
alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists banner_url text,
  add column if not exists banner_frame text not null default 'none',
  add column if not exists bio text not null default '',
  add column if not exists theme text not null default 'buddy',
  add column if not exists buddy_balance integer not null default 1000,
  add column if not exists bonus_claimed_at timestamptz;

alter table public.profiles drop constraint if exists profiles_extra_usernames_len;
alter table public.profiles
  add constraint profiles_extra_usernames_len
  check (array_length(extra_usernames, 1) is null or array_length(extra_usernames, 1) <= 11);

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

-- кружочки (видеосообщения) и подарки
alter table public.messages
  add column if not exists video_path text,
  add column if not exists gift_id text,
  add column if not exists gift_sold_at timestamptz;

alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages
  add constraint messages_kind_check
  check (kind in ('text', 'voice', 'circle', 'gift'));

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
--    Учитывает и главный, и дополнительные юзернеймы.
-- ------------------------------------------------------------
create or replace function public.username_available(u text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select not exists (
    select 1
    from public.profiles p
    where lower(p.username) = lower(trim(u))
       or exists (
         select 1 from unnest(p.extra_usernames) x
         where lower(x) = lower(trim(u))
       )
  );
$$;

grant execute on function public.username_available(text) to anon, authenticated;

-- Поиск по главному и дополнительным юзернеймам
create or replace function public.search_profiles(q text, me uuid)
returns setof public.profiles
language sql
security definer
set search_path = public
as $$
  select *
  from public.profiles p
  where p.id <> me
    and (
      p.username ilike '%' || q || '%'
      or p.display_name ilike '%' || q || '%'
      or exists (
        select 1 from unnest(p.extra_usernames) x
        where x ilike '%' || q || '%'
      )
    )
  order by p.username
  limit 24;
$$;

grant execute on function public.search_profiles(text, uuid) to authenticated;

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

-- ------------------------------------------------------------
-- 9. Подарки: каталог, отправка, ежедневный бонус
--    Цена берётся из каталога на сервере, а не от клиента.
-- ------------------------------------------------------------
create table if not exists public.gift_catalog (
  gift_id text primary key,
  name    text not null,
  price   integer not null check (price >= 0),
  rarity  text not null default 'common',
  kind    text not null default 'regular'
);

-- kind появился вместе с NFT: 'regular' — обычные, 'nft' — коллекционные
alter table public.gift_catalog
  add column if not exists kind text not null default 'regular';

-- ровно те 11 подарков, что есть в Telegram (getAvailableGifts), те же цены
insert into public.gift_catalog (gift_id, name, price, rarity, kind) values
  ('heart',     'Сердце',       15, 'common', 'regular'),
  ('bear',      'Мишка',        15, 'common', 'regular'),
  ('gift',      'Подарок',      25, 'common', 'regular'),
  ('rose',      'Роза',         25, 'common', 'regular'),
  ('cake',      'Тортик',       50, 'rare',   'regular'),
  ('bouquet',   'Букет',        50, 'rare',   'regular'),
  ('rocket',    'Ракета',       50, 'rare',   'regular'),
  ('champagne', 'Шампанское',   50, 'rare',   'regular'),
  ('cup',       'Кубок',       100, 'epic',   'regular'),
  ('ring',      'Кольцо',      100, 'epic',   'regular'),
  ('gem',       'Алмаз',       100, 'epic',   'regular')
on conflict (gift_id) do update
  set name = excluded.name, price = excluded.price,
      rarity = excluded.rarity, kind = excluded.kind;

-- первые 5 коллекционных (NFT) подарков — базовые модели, как в Telegram
insert into public.gift_catalog (gift_id, name, price, rarity, kind) values
  ('jelly-bunny',  'Jelly Bunny',  500, 'legendary', 'nft'),
  ('berry-box',    'Berry Box',    700, 'legendary', 'nft'),
  ('jingle-bells', 'Jingle Bells', 900, 'legendary', 'nft'),
  ('santa-hat',    'Santa Hat',   1100, 'legendary', 'nft'),
  ('scared-cat',   'Scared Cat',  1500, 'legendary', 'nft')
on conflict (gift_id) do update
  set name = excluded.name, price = excluded.price,
      rarity = excluded.rarity, kind = excluded.kind;

-- убираем подарки, которых больше нет в наборе
delete from public.gift_catalog
 where gift_id not in (
   'heart', 'bear', 'gift', 'rose', 'cake', 'bouquet',
   'rocket', 'champagne', 'cup', 'ring', 'gem',
   'jelly-bunny', 'berry-box', 'jingle-bells', 'santa-hat', 'scared-cat'
 );

alter table public.gift_catalog enable row level security;

drop policy if exists "gift_catalog_read" on public.gift_catalog;
create policy "gift_catalog_read" on public.gift_catalog
  for select to authenticated using (true);

grant select on public.gift_catalog to authenticated;

create or replace function public.send_gift(p_recipient uuid, p_gift text, p_note text default null)
returns public.messages
language plpgsql
security definer
set search_path = public
as $$
declare
  v_price integer;
  v_row   public.messages;
begin
  if auth.uid() is null then
    raise exception 'Нужно войти в аккаунт';
  end if;
  if p_recipient = auth.uid() then
    raise exception 'Себе подарок не отправить';
  end if;

  select price into v_price from public.gift_catalog where gift_id = p_gift;
  if v_price is null then
    raise exception 'Такого подарка нет';
  end if;

  update public.profiles
     set buddy_balance = buddy_balance - v_price
   where id = auth.uid()
     and buddy_balance >= v_price;
  if not found then
    raise exception 'Не хватает buddy на балансе';
  end if;

  insert into public.messages (sender_id, recipient_id, kind, gift_id, body)
  values (auth.uid(), p_recipient, 'gift', p_gift, nullif(trim(coalesce(p_note, '')), ''))
  returning * into v_row;

  return v_row;
end $$;

grant execute on function public.send_gift(uuid, text, text) to authenticated;

create or replace function public.claim_bonus()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
begin
  update public.profiles
     set buddy_balance = buddy_balance + 250,
         bonus_claimed_at = now()
   where id = auth.uid()
     and (bonus_claimed_at is null or bonus_claimed_at < now() - interval '12 hours');

  if not found then
    raise exception 'Бонус уже получен — приходи позже';
  end if;

  select buddy_balance into v_balance from public.profiles where id = auth.uid();
  return v_balance;
end $$;

grant execute on function public.claim_bonus() to authenticated;

-- Продажа подарка: только получатель, только один раз.
-- Возвращает цену подарка, которая упала на баланс.
create or replace function public.sell_gift(p_message uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_row   public.messages;
  v_price integer;
begin
  if v_uid is null then
    raise exception 'Нужно войти в аккаунт';
  end if;

  select * into v_row from public.messages where id = p_message for update;
  if not found then
    raise exception 'Подарок не найден';
  end if;
  if v_row.kind <> 'gift' then
    raise exception 'Это не подарок';
  end if;
  if v_row.recipient_id <> v_uid then
    raise exception 'Продать может только получатель подарка';
  end if;
  if v_row.gift_sold_at is not null then
    raise exception 'Подарок уже продан';
  end if;

  select price into v_price from public.gift_catalog where gift_id = v_row.gift_id;
  if v_price is null then
    raise exception 'Такого подарка нет в каталоге';
  end if;

  update public.messages set gift_sold_at = now() where id = p_message;
  update public.profiles
     set buddy_balance = buddy_balance + v_price
   where id = v_uid;

  return v_price;
end $$;

grant execute on function public.sell_gift(uuid) to authenticated;

-- ------------------------------------------------------------
-- 10. Хранилище: media (аватары и баннеры) + circle (кружочки)
-- ------------------------------------------------------------
do $do$
begin
  insert into storage.buckets (id, name, public)
  values ('media', 'media', true)
  on conflict (id) do update set public = true;

  insert into storage.buckets (id, name, public)
  values ('circle', 'circle', false)
  on conflict (id) do nothing;

  -- media: каждый пишет только в свою папку
  execute $sql$drop policy if exists "media_insert_own" on storage.objects$sql$;
  execute $sql$create policy "media_insert_own" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text)$sql$;

  execute $sql$drop policy if exists "media_update_own" on storage.objects$sql$;
  execute $sql$create policy "media_update_own" on storage.objects
    for update to authenticated
    using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text)$sql$;

  execute $sql$drop policy if exists "media_delete_own" on storage.objects$sql$;
  execute $sql$create policy "media_delete_own" on storage.objects
    for delete to authenticated
    using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text)$sql$;

  -- circle: приватные кружочки
  execute $sql$drop policy if exists "circle_insert_own" on storage.objects$sql$;
  execute $sql$create policy "circle_insert_own" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'circle' and (storage.foldername(name))[1] = auth.uid()::text)$sql$;

  execute $sql$drop policy if exists "circle_select_auth" on storage.objects$sql$;
  execute $sql$create policy "circle_select_auth" on storage.objects
    for select to authenticated
    using (bucket_id = 'circle')$sql$;

  execute $sql$drop policy if exists "circle_delete_own" on storage.objects$sql$;
  execute $sql$create policy "circle_delete_own" on storage.objects
    for delete to authenticated
    using (bucket_id = 'circle' and (storage.foldername(name))[1] = auth.uid()::text)$sql$;
exception
  when others then
    raise notice 'Storage-политики media/circle не созданы (%): создай их в Dashboard → Storage', sqlerrm;
end
$do$;

-- ------------------------------------------------------------
-- 11. Realtime для профилей (живое обновление аватарок и рамок)
-- ------------------------------------------------------------
alter table public.profiles replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.profiles;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;


-- ------------------------------------------------------------
-- 12. Админка: доступ только у тех, кто в public.admins
-- ------------------------------------------------------------
-- админы: отдельная таблица, доступ только у тех, кто в ней
create table if not exists public.admins (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

drop policy if exists "admins_select_self" on public.admins;
create policy "admins_select_self" on public.admins
  for select to authenticated
  using (user_id = auth.uid());

grant select on public.admins to authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to authenticated;

-- общая статистика
create or replace function public.admin_stats()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v json;
begin
  if not public.is_admin() then
    raise exception 'Нет доступа';
  end if;

  select json_build_object(
    'users',        (select count(*) from public.profiles),
    'users_week',   (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'messages',     (select count(*) from public.messages),
    'messages_day', (select count(*) from public.messages where created_at > now() - interval '24 hours'),
    'gifts',        (select count(*) from public.messages where kind = 'gift'),
    'gifts_sold',   (select count(*) from public.messages where gift_sold_at is not null),
    'balance',      (select coalesce(sum(buddy_balance), 0) from public.profiles)
  ) into v;

  return v;
end $$;

grant execute on function public.admin_stats() to authenticated;

-- список пользователей
create or replace function public.admin_users(p_query text default null, p_limit integer default 200)
returns table (
  id            uuid,
  username      text,
  display_name  text,
  buddy_balance integer,
  created_at    timestamptz,
  messages      bigint,
  gifts         bigint,
  last_active   timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Нет доступа';
  end if;

  return query
    select p.id,
           p.username,
           p.display_name,
           p.buddy_balance,
           p.created_at,
           (select count(*) from public.messages m
             where m.sender_id = p.id or m.recipient_id = p.id) as messages,
           (select count(*) from public.messages m
             where m.recipient_id = p.id and m.kind = 'gift' and m.gift_sold_at is null) as gifts,
           (select max(m.created_at) from public.messages m
             where m.sender_id = p.id or m.recipient_id = p.id) as last_active
      from public.profiles p
     where p_query is null
        or p_query = ''
        or p.username ilike '%' || p_query || '%'
        or p.display_name ilike '%' || p_query || '%'
     order by p.created_at desc
     limit greatest(1, least(p_limit, 500));
end $$;

grant execute on function public.admin_users(text, integer) to authenticated;

-- выдать / списать buddy
create or replace function public.admin_add_balance(p_user uuid, p_delta integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
begin
  if not public.is_admin() then
    raise exception 'Нет доступа';
  end if;

  update public.profiles
     set buddy_balance = greatest(0, buddy_balance + p_delta)
   where id = p_user
   returning buddy_balance into v_balance;

  if v_balance is null then
    raise exception 'Пользователь не найден';
  end if;

  return v_balance;
end $$;

grant execute on function public.admin_add_balance(uuid, integer) to authenticated;

-- удалить пользователя целиком
create or replace function public.admin_delete_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Нет доступа';
  end if;
  if p_user = auth.uid() then
    raise exception 'Себя удалять нельзя';
  end if;

  delete from public.messages where sender_id = p_user or recipient_id = p_user;
  delete from public.profiles where id = p_user;
  delete from auth.users where id = p_user;
end $$;

grant execute on function public.admin_delete_user(uuid) to authenticated;

-- цена подарка
create or replace function public.admin_set_gift_price(p_gift text, p_price integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Нет доступа';
  end if;
  if p_price is null or p_price < 0 then
    raise exception 'Цена должна быть положительной';
  end if;

  update public.gift_catalog set price = p_price where gift_id = p_gift;
  if not found then
    raise exception 'Такого подарка нет';
  end if;
end $$;

grant execute on function public.admin_set_gift_price(text, integer) to authenticated;

-- последние сообщения
create or replace function public.admin_messages(p_limit integer default 60)
returns table (
  id         uuid,
  kind       text,
  body       text,
  gift_id    text,
  created_at timestamptz,
  sender     text,
  recipient  text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Нет доступа';
  end if;

  return query
    select m.id, m.kind, m.body, m.gift_id, m.created_at, s.username, r.username
      from public.messages m
      left join public.profiles s on s.id = m.sender_id
      left join public.profiles r on r.id = m.recipient_id
     order by m.created_at desc
     limit greatest(1, least(p_limit, 200));
end $$;

grant execute on function public.admin_messages(integer) to authenticated;

create or replace function public.admin_delete_message(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Нет доступа';
  end if;
  delete from public.messages where id = p_id;
end $$;

grant execute on function public.admin_delete_message(uuid) to authenticated;

-- владелец
insert into public.admins (user_id)
select id from public.profiles where username = 'sleepyusa'
on conflict (user_id) do nothing;


-- Готово.
