import { supabase } from './supabase';
import type {
  AdminMessage,
  AdminStats,
  AdminUser,
  Message,
  Profile,
  ProfilePatch,
} from './types';
import { emailFor } from './utils';

/* ----------------------------- auth ----------------------------- */

export async function isUsernameFree(username: string): Promise<boolean> {
  const { data, error } = await supabase().rpc('username_available', { u: username.trim().toLowerCase() });
  if (error) {
    console.warn('username_available failed', error.message);
    return true;
  }
  return data !== false;
}

export async function signUp(username: string, password: string, displayName: string) {
  const u = username.trim().toLowerCase();

  const free = await isUsernameFree(u);
  if (!free) throw new Error('Этот username уже занят');

  const { data, error } = await supabase().auth.signUp({
    email: emailFor(u),
    password,
    options: { data: { username: u, display_name: displayName.trim() || u } },
  });
  if (error) throw error;
  return data;
}

export async function signIn(username: string, password: string) {
  const { data, error } = await supabase().auth.signInWithPassword({
    email: emailFor(username.trim().toLowerCase()),
    password,
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  await supabase().auth.signOut();
}

/* ---------------------------- profiles --------------------------- */

export async function fetchProfile(id: string): Promise<Profile | null> {
  const { data, error } = await supabase().from('profiles').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Profile) ?? null;
}

export async function createProfile(id: string, username: string, displayName: string): Promise<Profile> {
  const { data, error } = await supabase()
    .from('profiles')
    .insert({
      id,
      username: username.trim().toLowerCase(),
      display_name: displayName.trim() || username.trim().toLowerCase(),
    })
    .select()
    .single();
  if (error) throw error;
  return data as Profile;
}

export async function updateProfile(id: string, patch: ProfilePatch): Promise<Profile> {
  const { data, error } = await supabase().from('profiles').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data as Profile;
}

export async function searchProfiles(query: string, me: string): Promise<Profile[]> {
  const q = query.trim();
  if (!q) return [];
  const { data, error } = await supabase()
    .from('profiles')
    .select('*')
    .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
    .neq('id', me)
    .limit(24);
  if (error) throw error;
  return (data ?? []) as Profile[];
}

export async function fetchProfiles(ids: string[]): Promise<Profile[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase().from('profiles').select('*').in('id', ids);
  if (error) throw error;
  return (data ?? []) as Profile[];
}

/* ---------------------------- messages --------------------------- */

function rlsHint(message: string): string {
  if (/row-level security|violates row-level|permission denied|not authorized/i.test(message)) {
    return 'Нет прав на отправку. Проверь RLS-политики таблицы messages — SQL в supabase/schema.sql.';
  }
  if (/does not exist|schema cache/i.test(message)) {
    return 'Таблиц нет в базе. Прогони supabase/schema.sql в SQL Editor.';
  }
  return message;
}

export async function fetchMyMessages(me: string, limit = 3000): Promise<Message[]> {
  const { data, error } = await supabase()
    .from('messages')
    .select('*')
    .or(`sender_id.eq.${me},recipient_id.eq.${me}`)
    .order('created_at', { ascending: true })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Message[];
}

export async function sendText(me: string, peer: string, body: string): Promise<Message> {
  const { data, error } = await supabase()
    .from('messages')
    .insert({ sender_id: me, recipient_id: peer, kind: 'text', body })
    .select()
    .single();
  if (error) throw new Error(rlsHint(error.message));
  return data as Message;
}

export async function sendVoice(
  me: string,
  peer: string,
  blob: Blob,
  durationMs: number,
  ext: string,
): Promise<Message> {
  const path = `${me}/${crypto.randomUUID()}.${ext}`;
  const contentType = (blob.type || 'audio/webm').split(';')[0];

  const { error: uploadError } = await supabase()
    .storage.from('voice')
    .upload(path, blob, { contentType, cacheControl: '3600', upsert: false });
  if (uploadError) {
    if (/row-level security|not authorized|permission|policy/i.test(uploadError.message)) {
      throw new Error(
        'Нет прав на загрузку голосового. Проверь bucket «voice» и его политики — SQL в supabase/schema.sql.',
      );
    }
    throw uploadError;
  }

  const { data, error } = await supabase()
    .from('messages')
    .insert({
      sender_id: me,
      recipient_id: peer,
      kind: 'voice',
      audio_path: path,
      duration_ms: Math.round(durationMs),
    })
    .select()
    .single();
  if (error) throw new Error(rlsHint(error.message));
  return data as Message;
}

export async function sendCircle(
  me: string,
  peer: string,
  blob: Blob,
  durationMs: number,
  ext: string,
): Promise<Message> {
  const path = `${me}/${crypto.randomUUID()}.${ext}`;
  const contentType = (blob.type || 'video/webm').split(';')[0];

  const { error: uploadError } = await supabase()
    .storage.from('circle')
    .upload(path, blob, { contentType, cacheControl: '3600', upsert: false });
  if (uploadError) {
    if (/row-level security|not authorized|permission|policy/i.test(uploadError.message)) {
      throw new Error(
        'Нет прав на загрузку кружочка. Проверь bucket «circle» — SQL в supabase/schema.sql.',
      );
    }
    throw uploadError;
  }

  const { data, error } = await supabase()
    .from('messages')
    .insert({
      sender_id: me,
      recipient_id: peer,
      kind: 'circle',
      video_path: path,
      duration_ms: Math.round(durationMs),
    })
    .select()
    .single();
  if (error) throw new Error(rlsHint(error.message));
  return data as Message;
}

export async function sendGift(peer: string, giftId: string, note: string): Promise<Message> {
  const { data, error } = await supabase().rpc('send_gift', {
    p_recipient: peer,
    p_gift: giftId,
    p_note: note.trim() || null,
  });
  if (error) {
    if (/Не хватает|Себе подарок|Такого подарка|Нужно войти/i.test(error.message)) {
      throw new Error(error.message);
    }
    throw new Error(rlsHint(error.message));
  }
  return data as Message;
}

export async function claimBonus(): Promise<number> {
  const { data, error } = await supabase().rpc('claim_bonus');
  if (error) throw new Error(error.message);
  return data as number;
}

/** Продать полученный подарок обратно в buddy. Возвращает зачисленную сумму. */
export async function sellGift(messageId: string): Promise<number> {
  const { data, error } = await supabase().rpc('sell_gift', { p_message: messageId });
  if (error) {
    if (/Продать может|Подарок уже продан|Подарок не найден|не подарок|Нужно войти|каталоге/i.test(error.message)) {
      throw new Error(error.message);
    }
    throw new Error(rlsHint(error.message));
  }
  return data as number;
}

export async function fetchGifts(userId: string): Promise<Message[]> {
  const { data, error } = await supabase()
    .from('messages')
    .select('*')
    .eq('recipient_id', userId)
    .eq('kind', 'gift')
    .is('gift_sold_at', null)
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) throw error;
  return (data ?? []) as Message[];
}

export async function markRead(me: string, peer: string): Promise<void> {
  const { error } = await supabase()
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_id', me)
    .eq('sender_id', peer)
    .is('read_at', null);
  if (error) throw error;
}

/* ----------------------------- storage --------------------------- */

const urlCache = new Map<string, { url: string; exp: number }>();

export function publicMediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return supabase().storage.from('media').getPublicUrl(path).data.publicUrl;
}

export async function uploadImage(me: string, file: Blob, folder: 'avatars' | 'banners'): Promise<string> {
  const ext = (file.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg').split(';')[0];
  const path = `${me}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase()
    .storage.from('media')
    .upload(path, file, { contentType: file.type || 'image/jpeg', cacheControl: '31536000', upsert: false });
  if (error) {
    if (/row-level security|not authorized|permission|policy/i.test(error.message)) {
      throw new Error('Нет прав на загрузку картинки. Проверь bucket «media» — SQL в supabase/schema.sql.');
    }
    throw error;
  }
  return path;
}

export async function getSignedUrl(bucket: 'voice' | 'circle', path: string): Promise<string> {
  const key = `${bucket}:${path}`;
  const now = Date.now();
  const cached = urlCache.get(key);
  if (cached && cached.exp > now + 60_000) return cached.url;

  const { data, error } = await supabase().storage.from(bucket).createSignedUrl(path, 3600);
  if (error || !data) throw error ?? new Error('Не удалось получить ссылку на файл');
  urlCache.set(key, { url: data.signedUrl, exp: now + 3_600_000 });
  return data.signedUrl;
}

export function getAudioUrl(path: string): Promise<string> {
  return getSignedUrl('voice', path);
}

/* ----------------------------- админка ---------------------------- */

export async function isAdmin(): Promise<boolean> {
  const { data, error } = await supabase().rpc('is_admin');
  if (error) return false;
  return Boolean(data);
}

export async function adminStats(): Promise<AdminStats> {
  const { data, error } = await supabase().rpc('admin_stats');
  if (error) throw new Error(error.message);
  return data as AdminStats;
}

export async function adminUsers(query = ''): Promise<AdminUser[]> {
  const { data, error } = await supabase().rpc('admin_users', { p_query: query, p_limit: 200 });
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminUser[];
}

export async function adminAddBalance(userId: string, delta: number): Promise<number> {
  const { data, error } = await supabase().rpc('admin_add_balance', { p_user: userId, p_delta: delta });
  if (error) throw new Error(error.message);
  return data as number;
}

export async function adminDeleteUser(userId: string): Promise<void> {
  const { error } = await supabase().rpc('admin_delete_user', { p_user: userId });
  if (error) throw new Error(error.message);
}

export async function adminSetGiftPrice(giftId: string, price: number): Promise<void> {
  const { error } = await supabase().rpc('admin_set_gift_price', { p_gift: giftId, p_price: price });
  if (error) throw new Error(error.message);
}

export async function adminMessages(limit = 60): Promise<AdminMessage[]> {
  const { data, error } = await supabase().rpc('admin_messages', { p_limit: limit });
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminMessage[];
}

export async function adminDeleteMessage(id: string): Promise<void> {
  const { error } = await supabase().rpc('admin_delete_message', { p_id: id });
  if (error) throw new Error(error.message);
}

export type CatalogRow = { gift_id: string; name: string; price: number; rarity: string };

export async function fetchCatalog(): Promise<CatalogRow[]> {
  const { data, error } = await supabase()
    .from('gift_catalog')
    .select('gift_id, name, price, rarity')
    .order('price', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as CatalogRow[];
}
