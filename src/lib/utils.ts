import type { Message } from './types';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function initials(name: string): string {
  const clean = (name || '?').trim();
  const parts = clean.split(/[\s_.-]+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function fmtDay(iso: string): string {
  const d = new Date(iso);
  const today = startOfDay(new Date());
  const day = startOfDay(d);
  const diff = Math.round((today - day) / 86_400_000);
  if (diff === 0) return 'Сегодня';
  if (diff === 1) return 'Вчера';
  if (diff > 1 && diff < 7) return d.toLocaleDateString('ru-RU', { weekday: 'long' });
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}

export function fmtListTime(iso: string): string {
  const d = new Date(iso);
  const diff = Math.round((startOfDay(new Date()) - startOfDay(d)) / 86_400_000);
  if (diff === 0) return fmtTime(iso);
  if (diff === 1) return 'вчера';
  if (diff < 7) return d.toLocaleDateString('ru-RU', { weekday: 'short' });
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
}

export function fmtDuration(ms: number | null | undefined): string {
  const total = Math.max(0, Math.round((ms ?? 0) / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function sameDay(a: string, b: string): boolean {
  return startOfDay(new Date(a)) === startOfDay(new Date(b));
}

export function previewOf(m: Message | null | undefined): string {
  if (!m) return '';
  if (m.kind === 'voice') return '🎤 Голосовое сообщение';
  const body = (m.body ?? '').replace(/\s+/g, ' ').trim();
  return body.length > 60 ? body.slice(0, 60) + '…' : body;
}

export function emailFor(username: string): string {
  return `${username.trim().toLowerCase()}@buddygram.app`;
}

export function sanitizeSearch(q: string): string {
  return q.replace(/[,()%\\]/g, ' ').trim();
}

export function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Неверный username или пароль';
  if (m.includes('user already registered')) return 'Этот username уже занят';
  if (m.includes('password should be at least')) return 'Пароль слишком короткий — минимум 6 символов';
  if (m.includes('email not confirmed')) return 'E-mail не подтверждён. Отключи «Confirm email» в Supabase → Authentication → Sign In / Providers → Email';
  if (m.includes('database error saving new user')) return 'Username уже занят — попробуй другой';
  if (m.includes('rate limit') || m.includes('too many')) return 'Слишком много попыток. Подожди минуту';
  if (m.includes('failed to fetch') || m.includes('networkerror')) return 'Нет связи с Supabase. Проверь URL проекта и интернет';
  if (m.includes('invalid api key') || m.includes('no api key')) return 'Неверный anon key — проверь настройки';
  return message;
}

/** Детерминированный «псевдо-вейвформ» из строки */
export function waveBars(seed: string, count = 26): number[] {
  let h = 7;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 1_000_003;
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    h = (h * 1103515245 + 12345) % 2147483648;
    out.push(0.22 + ((h % 1000) / 1000) * 0.78);
  }
  return out;
}

export function pickAudioMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c)) return c;
    } catch {
      /* ignore */
    }
  }
  return '';
}

export function extForMime(mime: string): string {
  if (mime.includes('webm')) return 'webm';
  if (mime.includes('mp4') || mime.includes('m4a')) return 'm4a';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('mpeg')) return 'mp3';
  if (mime.includes('wav')) return 'wav';
  return 'bin';
}
