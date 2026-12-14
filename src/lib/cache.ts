/**
 * Небольшой localStorage-кэш, чтобы при возврате во вкладку приложение
 * сразу показывало прежний экран, а не splash на время запроса к Supabase.
 * Всё, что здесь лежит, потом перепроверяется сервером.
 */
const PREFIX = 'buddygram:ui:';

export function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeCache(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* квота или приватный режим — просто без кэша */
  }
}

export function dropUserCache(userId: string): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(PREFIX) && key.includes(`:${userId}`)) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    /* ignore */
  }
}
