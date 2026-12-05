import { useCallback, useEffect, useState } from 'react';
import {
  adminAddBalance,
  adminDeleteMessage,
  adminDeleteUser,
  adminMessages,
  adminSetGiftPrice,
  adminStats,
  adminUsers,
  fetchCatalog,
  isAdmin,
  type CatalogRow,
} from '../lib/api';
import { RARITY_GRADIENT, fmtBuddy, giftById } from '../lib/gifts';
import type { AdminMessage, AdminStats, AdminUser } from '../lib/types';
import { fmtDay, fmtTime, initials } from '../lib/utils';
import GiftView from './GiftView';
import { IconBack, IconCoin, IconGift, IconTrash, IconUsers } from './Icons';

type Props = {
  onClose: () => void;
  onToast: (message: string) => void;
};

type Tab = 'overview' | 'users' | 'gifts' | 'messages';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'overview', label: 'Обзор' },
  { id: 'users', label: 'Люди' },
  { id: 'gifts', label: 'Подарки' },
  { id: 'messages', label: 'Сообщения' },
];

export default function AdminPanel({ onClose, onToast }: Props) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [error, setError] = useState('');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [catalog, setCatalog] = useState<CatalogRow[] | null>(null);
  const [messages, setMessages] = useState<AdminMessage[] | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let alive = true;
    isAdmin()
      .then((ok) => {
        if (alive) setAllowed(ok);
      })
      .catch(() => {
        if (alive) setAllowed(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const loadStats = useCallback(async () => {
    try {
      setStats(await adminStats());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  const loadUsers = useCallback(async (q: string) => {
    try {
      setUsers(await adminUsers(q));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  const loadGifts = useCallback(async () => {
    try {
      setCatalog(await fetchCatalog());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  const loadMessages = useCallback(async () => {
    try {
      setMessages(await adminMessages(80));
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    if (allowed !== true) return;
    if (tab === 'overview') void loadStats();
    if (tab === 'users') void loadUsers(query);
    if (tab === 'gifts') void loadGifts();
    if (tab === 'messages') void loadMessages();
  }, [allowed, tab, loadStats, loadUsers, loadGifts, loadMessages, query]);

  if (allowed === null) {
    return (
      <div className="admin-panel">
        <header className="admin-top">
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Назад">
            <IconBack size={20} />
          </button>
          <div className="admin-top-text">
            <b>Админка</b>
            <span>проверяю доступ…</span>
          </div>
        </header>
        <div className="admin-body">
          <div className="admin-empty">Секунду…</div>
        </div>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="admin-panel">
        <header className="admin-top">
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Назад">
            <IconBack size={20} />
          </button>
          <div className="admin-top-text">
            <b>Админка</b>
            <span>доступ закрыт</span>
          </div>
        </header>
        <div className="admin-body">
          <div className="admin-empty">
            <b>Нет доступа</b>
            <span>Эта панель работает только у владельца BuddyGram.</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-panel">
      <header className="admin-top">
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Назад">
          <IconBack size={20} />
        </button>
        <div className="admin-top-text">
          <b>Админка</b>
          <span>только для владельца</span>
        </div>
        <span className="admin-badge">owner</span>
      </header>

      <nav className="admin-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`admin-tab${tab === t.id ? ' active' : ''}`}
            onClick={() => {
              setError('');
              setTab(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="admin-body">
        {error ? <div className="alert alert-error">{error}</div> : null}

        {tab === 'overview' ? (
          stats ? (
            <>
              <div className="admin-stats">
                <div className="admin-stat">
                  <span>Пользователи</span>
                  <b>{fmtBuddy(stats.users)}</b>
                  <i>+{fmtBuddy(stats.users_week)} за неделю</i>
                </div>
                <div className="admin-stat">
                  <span>Сообщения</span>
                  <b>{fmtBuddy(stats.messages)}</b>
                  <i>{fmtBuddy(stats.messages_day)} за сутки</i>
                </div>
                <div className="admin-stat">
                  <span>Подарки</span>
                  <b>{fmtBuddy(stats.gifts)}</b>
                  <i>{fmtBuddy(stats.gifts_sold)} продано</i>
                </div>
                <div className="admin-stat">
                  <span>Buddy в системе</span>
                  <b>{fmtBuddy(stats.balance)}</b>
                  <i>на всех балансах</i>
                </div>
              </div>
              <button type="button" className="admin-refresh" onClick={() => void loadStats()}>
                Обновить
              </button>
            </>
          ) : (
            <div className="admin-empty">Загружаю…</div>
          )
        ) : null}

        {tab === 'users' ? (
          <>
            <input
              className="admin-search"
              value={query}
              placeholder="Поиск по имени или @username"
              onChange={(e) => setQuery(e.target.value)}
            />
            {users === null ? (
              <div className="admin-empty">Загружаю…</div>
            ) : users.length === 0 ? (
              <div className="admin-empty">Никого не нашёл</div>
            ) : (
              <div className="admin-list">
                {users.map((u) => (
                  <UserRow
                    key={u.id}
                    user={u}
                    onToast={onToast}
                    onChanged={(balance) =>
                      setUsers((prev) =>
                        prev ? prev.map((x) => (x.id === u.id ? { ...x, buddy_balance: balance } : x)) : prev,
                      )
                    }
                    onDeleted={() => setUsers((prev) => (prev ? prev.filter((x) => x.id !== u.id) : prev))}
                  />
                ))}
              </div>
            )}
          </>
        ) : null}

        {tab === 'gifts' ? (
          catalog === null ? (
            <div className="admin-empty">Загружаю…</div>
          ) : (
            <div className="admin-list">
              {catalog.map((g) => (
                <GiftRow
                  key={g.gift_id}
                  row={g}
                  onSaved={(price) => {
                    setCatalog((prev) =>
                      prev ? prev.map((x) => (x.gift_id === g.gift_id ? { ...x, price } : x)) : prev,
                    );
                    onToast(`Цена «${g.name}» — ${fmtBuddy(price)} buddy`);
                  }}
                  onError={(msg) => setError(msg)}
                />
              ))}
            </div>
          )
        ) : null}

        {tab === 'messages' ? (
          messages === null ? (
            <div className="admin-empty">Загружаю…</div>
          ) : messages.length === 0 ? (
            <div className="admin-empty">Сообщений нет</div>
          ) : (
            <div className="admin-list">
              {messages.map((m) => (
                <div className="admin-msg" key={m.id}>
                  <span className="admin-msg-kind">
                    {m.kind === 'gift' ? (
                      <IconGift size={16} />
                    ) : m.kind === 'voice' ? (
                      '🎤'
                    ) : m.kind === 'circle' ? (
                      '⭕'
                    ) : (
                      '💬'
                    )}
                  </span>
                  <span className="admin-msg-body">
                    <b>
                      @{m.sender ?? '?'} → @{m.recipient ?? '?'}
                    </b>
                    <span>
                      {m.kind === 'gift'
                        ? `подарок: ${giftById(m.gift_id)?.name ?? m.gift_id}`
                        : m.body || (m.kind === 'voice' ? 'голосовое' : 'кружочек')}
                    </span>
                    <i>
                      {fmtDay(m.created_at)}, {fmtTime(m.created_at)}
                    </i>
                  </span>
                  <button
                    type="button"
                    className="admin-icon danger"
                    aria-label="Удалить"
                    onClick={async () => {
                      try {
                        await adminDeleteMessage(m.id);
                        setMessages((prev) => (prev ? prev.filter((x) => x.id !== m.id) : prev));
                        onToast('Сообщение удалено');
                      } catch (e) {
                        setError((e as Error).message);
                      }
                    }}
                  >
                    <IconTrash size={16} />
                  </button>
                </div>
              ))}
            </div>
          )
        ) : null}
      </div>
    </div>
  );
}

function UserRow({
  user,
  onChanged,
  onDeleted,
  onToast,
}: {
  user: AdminUser;
  onChanged: (balance: number) => void;
  onDeleted: () => void;
  onToast: (m: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('100');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function apply(sign: 1 | -1) {
    const value = Math.abs(Number(amount) || 0);
    if (!value) return;
    setBusy(true);
    try {
      const balance = await adminAddBalance(user.id, sign * value);
      onChanged(balance);
      onToast(`${sign > 0 ? '+' : '−'}${fmtBuddy(value)} buddy → @${user.username}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`admin-user${open ? ' open' : ''}`}>
      <button type="button" className="admin-user-head" onClick={() => setOpen((v) => !v)}>
        <span className="admin-ava" style={{ background: user.id ? undefined : undefined }}>
          {initials(user.display_name || user.username)}
        </span>
        <span className="admin-user-text">
          <b>{user.display_name || user.username}</b>
          <span>
            @{user.username} · {fmtBuddy(user.messages)} сообщ. · {fmtBuddy(user.gifts)} подарк.
          </span>
          <i>
            с {fmtDay(user.created_at)}
            {user.last_active ? ` · был(а) ${fmtDay(user.last_active)}` : ''}
          </i>
        </span>
        <span className="admin-balance">
          <IconCoin size={13} /> {fmtBuddy(user.buddy_balance)}
        </span>
      </button>

      {open ? (
        <div className="admin-user-actions">
          <input
            className="admin-amount"
            value={amount}
            inputMode="numeric"
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 7))}
            placeholder="100"
          />
          <button type="button" className="admin-btn" onClick={() => void apply(1)} disabled={busy}>
            + Выдать
          </button>
          <button type="button" className="admin-btn ghost" onClick={() => void apply(-1)} disabled={busy}>
            − Списать
          </button>
          {confirmDelete ? (
            <button
              type="button"
              className="admin-btn danger"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await adminDeleteUser(user.id);
                  onDeleted();
                  onToast(`@${user.username} удалён`);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Точно удалить?
            </button>
          ) : (
            <button type="button" className="admin-icon danger" onClick={() => setConfirmDelete(true)} aria-label="Удалить">
              <IconTrash size={16} />
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

function GiftRow({
  row,
  onSaved,
  onError,
}: {
  row: CatalogRow;
  onSaved: (price: number) => void;
  onError: (msg: string) => void;
}) {
  const [price, setPrice] = useState(String(row.price));
  const [busy, setBusy] = useState(false);
  const def = giftById(row.gift_id);
  const dirty = Number(price) !== row.price;

  return (
    <div className="admin-gift" style={{ ['--rar' as string]: def ? RARITY_GRADIENT[def.rarity] : undefined }}>
      <span className="admin-gift-art">
        <GiftView id={row.gift_id} size={44} />
      </span>
      <span className="admin-gift-text">
        <b>{row.name}</b>
        <i>{row.gift_id}</i>
      </span>
      <input
        className="admin-amount small"
        value={price}
        inputMode="numeric"
        onChange={(e) => setPrice(e.target.value.replace(/\D/g, '').slice(0, 7))}
      />
      <button
        type="button"
        className="admin-btn"
        disabled={!dirty || busy}
        onClick={async () => {
          setBusy(true);
          try {
            const value = Math.max(0, Number(price) || 0);
            await adminSetGiftPrice(row.gift_id, value);
            onSaved(value);
          } catch (e) {
            onError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {dirty ? 'Сохранить' : 'OK'}
      </button>
    </div>
  );
}
