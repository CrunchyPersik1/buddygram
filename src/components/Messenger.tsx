import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel, Session } from '@supabase/supabase-js';
import {
  fetchMyMessages,
  fetchProfile,
  fetchProfiles,
  markRead,
  searchProfiles,
  sendCircle,
  sendText,
  sendVoice,
} from '../lib/api';
import { readCache, writeCache } from '../lib/cache';
import { supabase } from '../lib/supabase';
import { applyTheme } from '../lib/theme';
import type { Message, Profile } from '../lib/types';
import { fmtListTime, previewOf, sanitizeSearch } from '../lib/utils';
import Avatar from './Avatar';
import ChatPanel from './ChatPanel';
import { IconClose, IconSearch, IconSettings, IconUsers } from './Icons';

// тяжёлые экраны грузим по требованию: в первом бандле их быть не должно
const Settings = lazy(() => import('./Settings'));
const ProfileCard = lazy(() => import('./ProfileCard'));
const GiftPicker = lazy(() => import('./GiftPicker'));

type Props = { session: Session; profile: Profile };

type ChatItem = { peer: string; last: Message | null; unread: number };

export default function Messenger({ session, profile }: Props) {
  const me = session.user.id;

  const [meProfile, setMeProfile] = useState<Profile>(profile);
  const [profiles, setProfiles] = useState<Record<string, Profile>>(() => ({
    ...(readCache<Record<string, Profile>>(`profiles:${me}`) ?? {}),
    [profile.id]: profile,
  }));
  const [messages, setMessages] = useState<Message[]>(() => readCache<Message[]>(`messages:${me}`) ?? []);
  const [loading, setLoading] = useState(() => !readCache<Message[]>(`messages:${me}`));
  const [activePeer, setActivePeer] = useState<string | null>(() => readCache<string | null>(`active:${me}`) ?? null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Profile[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [online, setOnline] = useState<Set<string>>(new Set());
  const [peerTyping, setPeerTyping] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cardPeer, setCardPeer] = useState<string | null>(null);
  const [giftOpen, setGiftOpen] = useState(false);
  const [bootError, setBootError] = useState('');

  const profilesRef = useRef<Record<string, Profile>>({ [profile.id]: profile });
  const requestedRef = useRef<Set<string>>(new Set());
  const typingChannelRef = useRef<RealtimeChannel | null>(null);
  const typingReadyRef = useRef(false);
  const typingTimeoutRef = useRef<number | undefined>(undefined);
  const lastTypingSentRef = useRef(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    profilesRef.current = profiles;
  }, [profiles]);

  /* локальный снимок экрана — чтобы возврат во вкладку не показывал пустоту */
  useEffect(() => {
    writeCache(`messages:${me}`, messages.slice(-200));
  }, [messages, me]);
  useEffect(() => {
    writeCache(`profiles:${me}`, profiles);
  }, [profiles, me]);
  useEffect(() => {
    writeCache(`active:${me}`, activePeer);
  }, [activePeer, me]);

  useEffect(() => {
    applyTheme(meProfile.theme);
  }, [meProfile.theme]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3800);
  }, []);

  const ensureProfile = useCallback(async (id: string) => {
    if (profilesRef.current[id] || requestedRef.current.has(id)) return;
    requestedRef.current.add(id);
    try {
      const p = await fetchProfile(id);
      if (p) setProfiles((prev) => ({ ...prev, [p.id]: p }));
    } catch {
      /* ignore */
    }
  }, []);

  /* ------------------------- initial load ------------------------- */
  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchMyMessages(me)
      .then(async (list) => {
        if (!alive) return;
        setMessages(list);
        const ids = new Set<string>();
        list.forEach((m) => ids.add(m.sender_id === me ? m.recipient_id : m.sender_id));
        if (ids.size > 0) {
          const ps = await fetchProfiles([...ids]);
          if (!alive) return;
          setProfiles((prev) => {
            const next = { ...prev };
            ps.forEach((p) => (next[p.id] = p));
            return next;
          });
        }
      })
      .catch((e) => {
        if (alive) setBootError((e as Error).message || 'Не удалось загрузить сообщения');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [me]);

  /* --------------------------- realtime --------------------------- */
  useEffect(() => {
    const ch = supabase()
      .channel('buddygram:messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const m = payload.new as Message;
        if (m.sender_id !== me && m.recipient_id !== me) return;
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        void ensureProfile(m.sender_id === me ? m.recipient_id : m.sender_id);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, (payload) => {
        const m = payload.new as Message;
        if (m.sender_id !== me && m.recipient_id !== me) return;
        setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, ...m } : x)));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, (payload) => {
        const p = payload.new as Profile;
        setProfiles((prev) => ({ ...prev, [p.id]: p }));
        if (p.id === me) setMeProfile(p);
      })
      .subscribe();

    return () => {
      void supabase().removeChannel(ch);
    };
  }, [me, ensureProfile]);

  /* --------------------------- presence --------------------------- */
  useEffect(() => {
    const ch = supabase().channel('buddygram:presence', {
      config: { presence: { key: me } },
    });
    ch.on('presence', { event: 'sync' }, () => {
      setOnline(new Set(Object.keys(ch.presenceState())));
    });
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') void ch.track({ at: new Date().toISOString() });
    });
    return () => {
      void supabase().removeChannel(ch);
    };
  }, [me]);

  /* ------------------------- read receipts ------------------------ */
  useEffect(() => {
    if (!activePeer) return;
    const unread = messages.some(
      (m) => m.sender_id === activePeer && m.recipient_id === me && !m.read_at,
    );
    if (!unread) return;
    const now = new Date().toISOString();
    setMessages((prev) =>
      prev.map((m) =>
        m.sender_id === activePeer && m.recipient_id === me && !m.read_at ? { ...m, read_at: now } : m,
      ),
    );
    void markRead(me, activePeer).catch(() => undefined);
  }, [activePeer, messages, me]);

  /* ---------------------- typing (broadcast) ---------------------- */
  useEffect(() => {
    setPeerTyping(false);
    typingReadyRef.current = false;
    if (!activePeer) return;

    const key = [me, activePeer].sort().join(':');
    const ch = supabase().channel(`typing:${key}`, { config: { broadcast: { self: false } } });
    ch.on('broadcast', { event: 'typing' }, ({ payload }) => {
      if (!payload || payload.from !== activePeer) return;
      setPeerTyping(true);
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = window.setTimeout(() => setPeerTyping(false), 3500);
    });
    ch.subscribe((status) => {
      typingReadyRef.current = status === 'SUBSCRIBED';
    });

    typingChannelRef.current = ch;
    return () => {
      window.clearTimeout(typingTimeoutRef.current);
      typingChannelRef.current = null;
      typingReadyRef.current = false;
      void supabase().removeChannel(ch);
    };
  }, [activePeer, me]);

  const notifyTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastTypingSentRef.current < 1300) return;
    lastTypingSentRef.current = now;
    const ch = typingChannelRef.current;
    if (ch && typingReadyRef.current) {
      void ch.send({ type: 'broadcast', event: 'typing', payload: { from: me } });
    }
  }, [me]);

  /* ---------------------------- search ---------------------------- */
  useEffect(() => {
    const q = sanitizeSearch(query);
    if (!q) {
      setResults(null);
      setSearching(false);
      return;
    }
    setSearching(true);
    const t = window.setTimeout(() => {
      void (async () => {
        try {
          const found = await searchProfiles(q, me);
          setResults(found);
        } catch (e) {
          showToast((e as Error).message || 'Поиск не сработал');
          setResults([]);
        } finally {
          setSearching(false);
        }
      })();
    }, 240);
    return () => window.clearTimeout(t);
  }, [query, me, showToast]);

  /* ---------------------------- actions --------------------------- */
  const openChat = useCallback((peer: Profile | string) => {
    const id = typeof peer === 'string' ? peer : peer.id;
    if (typeof peer !== 'string') setProfiles((prev) => ({ ...prev, [peer.id]: peer }));
    setActivePeer(id);
    setQuery('');
    setResults(null);
    void ensureProfile(id);
  }, [ensureProfile]);

  const handleSendText = useCallback(
    async (text: string) => {
      if (!activePeer) return;
      const row = await sendText(me, activePeer, text);
      setMessages((prev) => (prev.some((x) => x.id === row.id) ? prev : [...prev, row]));
    },
    [activePeer, me],
  );

  const handleSendVoice = useCallback(
    async (blob: Blob, durationMs: number, ext: string) => {
      if (!activePeer) return;
      const row = await sendVoice(me, activePeer, blob, durationMs, ext);
      setMessages((prev) => (prev.some((x) => x.id === row.id) ? prev : [...prev, row]));
    },
    [activePeer, me],
  );

  const handleSendCircle = useCallback(
    async (blob: Blob, durationMs: number, ext: string) => {
      if (!activePeer) return;
      const row = await sendCircle(me, activePeer, blob, durationMs, ext);
      setMessages((prev) => (prev.some((x) => x.id === row.id) ? prev : [...prev, row]));
    },
    [activePeer, me],
  );

  const handleGiftSent = useCallback(
    (row: Message) => {
      setMessages((prev) => (prev.some((x) => x.id === row.id) ? prev : [...prev, row]));
      void fetchProfile(me).then((p) => {
        if (!p) return;
        setMeProfile(p);
        setProfiles((prev) => ({ ...prev, [p.id]: p }));
      });
    },
    [me],
  );

  /* ---------------------------- derived --------------------------- */
  const chats = useMemo<ChatItem[]>(() => {
    const lastByPeer = new Map<string, Message>();
    const unreadByPeer = new Map<string, number>();

    for (const m of messages) {
      const peer = m.sender_id === me ? m.recipient_id : m.sender_id;
      const cur = lastByPeer.get(peer);
      if (!cur || m.created_at >= cur.created_at) lastByPeer.set(peer, m);
      if (m.recipient_id === me && !m.read_at) {
        unreadByPeer.set(peer, (unreadByPeer.get(peer) ?? 0) + 1);
      }
    }

    const items: ChatItem[] = [...lastByPeer.entries()].map(([peer, last]) => ({
      peer,
      last,
      unread: unreadByPeer.get(peer) ?? 0,
    }));

    if (activePeer && !lastByPeer.has(activePeer)) {
      items.unshift({ peer: activePeer, last: null, unread: 0 });
    }

    return items.sort((a, b) => {
      const at = a.last?.created_at ?? '';
      const bt = b.last?.created_at ?? '';
      return bt.localeCompare(at);
    });
  }, [messages, me, activePeer]);

  const thread = useMemo(() => {
    if (!activePeer) return [];
    return messages.filter(
      (m) =>
        (m.sender_id === me && m.recipient_id === activePeer) ||
        (m.sender_id === activePeer && m.recipient_id === me),
    );
  }, [messages, activePeer, me]);

  const totalUnread = chats.reduce((sum, c) => sum + c.unread, 0);

  /* ----------------------------- render --------------------------- */
  return (
    <div className={`app-shell${activePeer ? ' has-chat' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand">
            <span className="brand-mark" />
            <span className="brand-name">
              Buddy<span>Gram</span>
            </span>
          </div>
          <div className="sidebar-actions">
            {totalUnread > 0 ? <span className="pill-count">{totalUnread}</span> : null}
            <button type="button" className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label="Настройки">
              <IconSettings size={19} />
            </button>
          </div>
        </div>

        <div className="search-box">
          <IconSearch size={17} />
          <input
            ref={searchInputRef}
            className="search-input"
            placeholder="Найти по @username или имени"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            spellCheck={false}
            autoCapitalize="none"
          />
          {query ? (
            <button type="button" className="icon-btn tiny" onClick={() => setQuery('')} aria-label="Очистить">
              <IconClose size={15} />
            </button>
          ) : null}
        </div>

        <div className="chat-list">
          {results !== null ? (
            <>
              <div className="list-head">
                <span>{searching ? 'Ищу…' : results.length ? `Найдено: ${results.length}` : 'Никого не нашли'}</span>
                <button type="button" className="link" onClick={() => setQuery('')}>
                  Отмена
                </button>
              </div>
              {results.map((p) => (
                <button key={p.id} type="button" className="chat-item" onClick={() => openChat(p)}>
                  <Avatar profile={p} size={46} online={online.has(p.id)} />
                  <div className="chat-meta">
                    <div className="chat-name">{p.display_name}</div>
                    <div className="chat-preview">@{p.username}</div>
                  </div>
                </button>
              ))}
              {!searching && results.length === 0 ? (
                <div className="list-empty">Позови друга — он должен зарегистрироваться с этим username.</div>
              ) : null}
            </>
          ) : loading ? (
            <div className="list-skeleton">
              {Array.from({ length: 6 }).map((_, i) => (
                <div className="skel-row" key={i}>
                  <div className="skel-avatar" />
                  <div className="skel-lines">
                    <div className="skel-line w60" />
                    <div className="skel-line w90" />
                  </div>
                </div>
              ))}
            </div>
          ) : chats.length === 0 ? (
            <div className="list-empty">
              <IconUsers size={26} />
              <b>Пока пусто</b>
              <span>Найди человека по username сверху и напиши первым.</span>
            </div>
          ) : (
            chats.map(({ peer, last, unread }) => {
              const p = profiles[peer];
              return (
                <button
                  key={peer}
                  type="button"
                  className={`chat-item${activePeer === peer ? ' active' : ''}`}
                  onClick={() => setActivePeer(peer)}
                >
                  <Avatar profile={p} size={46} online={online.has(peer)} />
                  <div className="chat-meta">
                    <div className="chat-name">
                      <span>{p?.display_name ?? 'Пользователь'}</span>
                      {last ? <span className="chat-time">{fmtListTime(last.created_at)}</span> : null}
                    </div>
                    <div className="chat-preview">
                      <span className="chat-preview-text">
                        {last && last.sender_id === me ? 'Вы: ' : ''}
                        {previewOf(last)}
                      </span>
                      {unread > 0 ? <span className="badge">{unread > 99 ? '99+' : unread}</span> : null}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="sidebar-me">
          <Avatar profile={meProfile} size={38} />
          <div className="sidebar-me-text">
            <div className="sidebar-me-name">{meProfile.display_name}</div>
            <div className="sidebar-me-user">@{meProfile.username}</div>
          </div>
          <button type="button" className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label="Профиль">
            <IconSettings size={18} />
          </button>
        </div>
      </aside>

      <main className="main">
        {bootError ? (
          <div className="boot-error">
            <h2>Не получилось загрузить чаты</h2>
            <p>{bootError}</p>
            <p className="dim">
              Проверь, что SQL-скрипт из <code>supabase/schema.sql</code> прогнан и RLS-политики созданы.
            </p>
          </div>
        ) : activePeer ? (
          <ChatPanel
            me={me}
            myName={meProfile.display_name || meProfile.username}
            peerId={activePeer}
            peer={profiles[activePeer]}
            messages={thread}
            online={online.has(activePeer)}
            typing={peerTyping}
            onSendText={handleSendText}
            onSendVoice={handleSendVoice}
            onSendCircle={handleSendCircle}
            onBack={() => setActivePeer(null)}
            onTyping={notifyTyping}
            onOpenProfile={() => setCardPeer(activePeer)}
            onOpenGift={() => setGiftOpen(true)}
            onGiftSold={(price) =>
              setMeProfile((p) => ({ ...p, buddy_balance: p.buddy_balance + price }))
            }
          />
        ) : (
          <div className="chat-empty">
            <div className="orb">
              <span className="orb-mark" />
            </div>
            <h2>Твои сообщения</h2>
            <p>Выбери чат слева или найди человека по username.</p>
            <button type="button" className="btn btn-ghost" onClick={() => searchInputRef.current?.focus()}>
              <IconSearch size={17} /> Найти собеседника
            </button>
            <div className="chat-empty-tips">
              <span>🎤 голосовые</span>
              <span>⚡ realtime</span>
              <span>🔒 приватно</span>
            </div>
          </div>
        )}
      </main>

      {settingsOpen ? (
        <Suspense fallback={null}>
          <Settings
            profile={meProfile}
            onClose={() => setSettingsOpen(false)}
            onToast={showToast}
            onProfileChange={(p) => {
              setMeProfile(p);
              setProfiles((prev) => ({ ...prev, [p.id]: p }));
            }}
          />
        </Suspense>
      ) : null}

      {cardPeer && profiles[cardPeer] ? (
        <Suspense fallback={null}>
          <ProfileCard
            profile={profiles[cardPeer]}
            online={online.has(cardPeer)}
            onClose={() => setCardPeer(null)}
            onMessage={() => setCardPeer(null)}
            onGift={() => {
              setCardPeer(null);
              setGiftOpen(true);
            }}
          />
        </Suspense>
      ) : null}

      {giftOpen && activePeer && profiles[activePeer] ? (
        <Suspense fallback={null}>
          <GiftPicker
            peer={profiles[activePeer]}
            balance={meProfile.buddy_balance}
            onClose={() => setGiftOpen(false)}
            onSent={handleGiftSent}
            onToast={showToast}
          />
        </Suspense>
      ) : null}

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
