import { supabase } from './supabase';
import type { Message, Profile } from './types';
import { emailFor } from './utils';

/* ----------------------------- auth ----------------------------- */

export async function signUp(username: string, password: string, displayName: string) {
  const u = username.trim().toLowerCase();

  const { data: free, error: checkError } = await supabase().rpc('username_available', { u });
  if (checkError) {
    // RPC может отсутствовать, если SQL не прогнан — не блокируем регистрацию
    console.warn('username_available failed', checkError.message);
  } else if (free === false) {
    throw new Error('Этот username уже занят');
  }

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

export async function updateProfile(id: string, patch: Partial<Pick<Profile, 'display_name'>>): Promise<void> {
  const { error } = await supabase().from('profiles').update(patch).eq('id', id);
  if (error) throw error;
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

export async function markRead(me: string, peer: string): Promise<void> {
  const { error } = await supabase()
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_id', me)
    .eq('sender_id', peer)
    .is('read_at', null);
  if (error) throw error;
}

/* ----------------------------- audio ---------------------------- */

const urlCache = new Map<string, { url: string; exp: number }>();

export async function getAudioUrl(path: string): Promise<string> {
  const now = Date.now();
  const cached = urlCache.get(path);
  if (cached && cached.exp > now + 60_000) return cached.url;

  const { data, error } = await supabase().storage.from('voice').createSignedUrl(path, 3600);
  if (error || !data) throw error ?? new Error('Не удалось получить ссылку на аудио');
  urlCache.set(path, { url: data.signedUrl, exp: now + 3_600_000 });
  return data.signedUrl;
}
