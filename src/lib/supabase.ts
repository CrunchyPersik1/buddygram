import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getConfig } from './config';

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!client) {
    const cfg = getConfig();
    if (!cfg) throw new Error('Supabase не настроен');
    client = createClient(cfg.url, cfg.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      realtime: {
        params: { eventsPerSecond: 20 },
      },
    });
  }
  return client;
}

export function resetSupabase(): void {
  client = null;
}
