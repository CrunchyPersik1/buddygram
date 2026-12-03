export type SupaConfig = { url: string; key: string };

const LS_KEY = 'buddygram:config:v1';

export function normalizeUrl(u: string): string {
  return u.trim().replace(/\/+$/, '');
}

function fromEnv(): SupaConfig | null {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  if (url && key && !url.includes('xxxxxxxx')) return { url: normalizeUrl(url), key };
  return null;
}

export function getConfig(): SupaConfig | null {
  const env = fromEnv();
  if (env) return env;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SupaConfig>;
    if (parsed.url && parsed.key) return { url: normalizeUrl(parsed.url), key: parsed.key.trim() };
  } catch {
    /* ignore */
  }
  return null;
}

export function saveConfig(cfg: SupaConfig): void {
  localStorage.setItem(LS_KEY, JSON.stringify({ url: normalizeUrl(cfg.url), key: cfg.key.trim() }));
}

export function clearConfig(): void {
  localStorage.removeItem(LS_KEY);
}

export function isEnvConfig(): boolean {
  return fromEnv() !== null;
}
