import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CreditCard, Search, Plus, RefreshCw, Snowflake, ShieldCheck, ShieldOff,
  Wallet, Minus, X, User as UserIcon, Check, AlertTriangle, Truck,
  ChevronRight, Loader2, Eye, Mail, Phone, Lock, Trash2, History,
  Gift, FileText, Clock, ExternalLink,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { Sheet } from '../components/ui/Sheet';
import { cn } from '../lib/cn';
import { tg } from '../lib/tg';
import {
  adminListCards, adminCardsCatalog, adminCardDetail, adminCardTransactions,
  adminCardTopup, adminCardWithdraw, adminCardFreeze, adminCardUnfreeze,
  adminCardBlock, adminIssueCard,
  adminListKycUsers, adminSetKycStatus,
  adminGetUsers,
  adminCardReveal, adminCardUpdateEmail, adminCardUpdatePhone,
  adminCardSetPin, adminCardDelete, adminCardEvents,
  adminKycApplicant,
  adminListCardGifts, adminCancelCardGift,
  adminListStuckCards, adminCardPollStatus, adminCardMarkFailed,
} from '../api';

const TABS = [
  { key: 'all', label: 'Карты', Icon: CreditCard },
  { key: 'stuck', label: 'Зависшие', Icon: Clock },
  { key: 'issue', label: 'Выпуск', Icon: Plus },
  { key: 'gifts', label: 'Подарки', Icon: Gift },
  { key: 'kyc', label: 'KYC', Icon: ShieldCheck },
];

// Имена для продкодов, реально используемых у нас. Названия совпадают с
// `cardsTariffsMock` из data/cardsMocks.js; W02111035 — физическая без
// холдера (см. `_NO_HOLDER_PRODUCT_CODES` в routes/cards.py).
const KNOWN_PRODUCT_NAMES = {
  'P00PD20251024007073': 'Физическая карта',
  'S00E0W00009': 'Карта для путешествий',
  'S00SV000023': 'Карта для подписок и игр',
  'W02111035': 'Физическая · без холдера',
};
// Quick-pick карточки в табе «Выпуск». W02111035 убран по запросу —
// доступен только через «другие продукты CardsPro» дропдаун.
const KNOWN_PRODUCT_ORDER = [
  'P00PD20251024007073',
  'S00E0W00009',
  'S00SV000023',
];

// Градиенты для мини-превью карт по продкоду — те же, что в cardsTariffsMock.
const PRODUCT_GRADIENTS = {
  'P00PD20251024007073': 'linear-gradient(135deg, #1E1631 0%, #2A1F47 55%, #16101F 100%)',
  'S00E0W00009': 'linear-gradient(135deg, #8A6FFF 0%, #6D4BFF 55%, #5232E6 100%)',
  'S00SV000023': 'linear-gradient(135deg, #4E2DC9 0%, #2A1F47 100%)',
  'W02111035': 'linear-gradient(135deg, #2A2F3A 0%, #1A1E2A 100%)',
};
const DEFAULT_GRADIENT = 'linear-gradient(135deg, #6D4BFF 0%, #4520E0 100%)';

function gradientFor(productCode) {
  return PRODUCT_GRADIENTS[productCode] || DEFAULT_GRADIENT;
}

const GIFT_STATUS_META = {
  pending: { label: 'Ожидает', tone: 'text-warning bg-warning/10' },
  claimed: { label: 'Получен', tone: 'text-success bg-success/10' },
  failed: { label: 'Ошибка', tone: 'text-error bg-error/10' },
  cancelled: { label: 'Отмена', tone: 'text-ink-soft bg-bg' },
  expired: { label: 'Истёк', tone: 'text-ink-soft bg-bg' },
};

const CARD_STATUS_META = {
  issuing: { label: 'Выпуск', tone: 'text-warning bg-warning/10', dot: 'bg-warning' },
  active: { label: 'Активна', tone: 'text-success bg-success/10', dot: 'bg-success' },
  frozen: { label: 'Заморожена', tone: 'text-violet bg-violet/10', dot: 'bg-violet' },
  blocking: { label: 'Блокируется', tone: 'text-warning bg-warning/10', dot: 'bg-warning' },
  blocked: { label: 'Заблок.', tone: 'text-ink-soft bg-bg-alt', dot: 'bg-ink-soft' },
  expired: { label: 'Истекла', tone: 'text-ink-soft bg-bg-alt', dot: 'bg-ink-soft' },
  failed: { label: 'Ошибка', tone: 'text-error bg-error/10', dot: 'bg-error' },
};

const KYC_STATUS_META = {
  none: { label: 'Не начат', tone: 'text-ink-soft bg-bg' },
  pending: { label: 'Проверка', tone: 'text-warning bg-warning/10' },
  approved: { label: 'Одобрен', tone: 'text-success bg-success/10' },
  rejected: { label: 'Отклонён', tone: 'text-error bg-error/10' },
};

function fmtMoney(v, ccy) {
  if (v == null) return '—';
  const n = Number(v);
  if (Number.isNaN(n)) return '—';
  return `${n.toFixed(2)} ${ccy || ''}`.trim();
}

function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('ru-RU', {
    day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

function userLabel(u) {
  if (!u) return 'User';
  return u.username ? `@${u.username}` : (u.firstName || String(u.telegramId || ''));
}

function userInitials(u) {
  if (!u) return '?';
  const src = u.firstName || u.username || String(u.telegramId || '?');
  return src.trim().charAt(0).toUpperCase() || '?';
}

// ===================== Shared visual components =====================

function StatTile({ label, value, tone = 'violet', onClick, active }) {
  const toneClass = {
    violet: 'bg-violet/10 text-violet',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    error: 'bg-error/10 text-error',
    neutral: 'bg-bg-alt text-ink-muted',
  }[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-xl p-3 text-left transition-all',
        active
          ? 'bg-bg-card border-2 border-violet shadow-fly-sm'
          : 'bg-bg-card border border-line-card active:bg-lavender-tint/30',
      )}
    >
      <div className={cn('inline-flex items-center justify-center w-7 h-7 rounded-lg mb-1.5', toneClass)}>
        <span className="text-[12px] font-bold leading-none">{value}</span>
      </div>
      <p className="text-[10px] text-ink-soft uppercase tracking-wide leading-tight">{label}</p>
    </button>
  );
}

function MiniCardPreview({ card }) {
  const gradient = gradientFor(card.productCode);
  const pan = card.panMasked || '•••• •••• •••• ••••';
  const exp = card.expMonth ? `${String(card.expMonth).padStart(2, '0')}/${String(card.expYear || '').slice(-2)}` : '——/——';
  const sys = (card.cardSystem || '').toUpperCase();
  const productName = KNOWN_PRODUCT_NAMES[card.productCode] || card.productCode;
  return (
    <div
      className="relative rounded-xl overflow-hidden p-4 text-white"
      style={{ background: gradient, aspectRatio: '1.78 / 1' }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-wider opacity-70">{productName}</p>
          <p className="text-[10px] opacity-60 mt-0.5">{card.currency}</p>
        </div>
        <div className="text-[10px] font-bold opacity-90">{sys || 'CARD'}</div>
      </div>
      <p className="font-mono text-[14px] tracking-widest mt-4 opacity-95">{pan}</p>
      <div className="flex items-end justify-between mt-2">
        <p className="font-mono text-[10px] opacity-70">{exp}</p>
        <p className="text-[18px] font-bold">{fmtMoney(card.balance, card.currency)}</p>
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, hint }) {
  return (
    <div className="mt-12 text-center px-6">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-bg-alt mb-3">
        <Icon size={24} className="text-ink-soft" />
      </div>
      <p className="text-[14px] font-semibold text-ink">{title}</p>
      {hint && <p className="text-[12px] text-ink-soft mt-1">{hint}</p>}
    </div>
  );
}

function SectionLabel({ children, hint }) {
  return (
    <div className="flex items-baseline justify-between mb-2 mt-1">
      <p className="text-[11px] font-semibold text-ink-soft uppercase tracking-wider">{children}</p>
      {hint && <p className="text-[11px] text-ink-soft">{hint}</p>}
    </div>
  );
}

function FilterPill({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'shrink-0 h-9 px-3.5 rounded-full text-[12px] font-semibold transition-all',
        active
          ? 'bg-violet text-white shadow-fly-sm'
          : 'bg-bg-card text-ink-muted border border-line-card active:bg-lavender-tint/40',
      )}
    >
      {children}
    </button>
  );
}

function Avatar({ user, size = 36 }) {
  return (
    <div
      className="shrink-0 rounded-full bg-violet/10 text-violet flex items-center justify-center font-bold"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {userInitials(user)}
    </div>
  );
}

// ===================== Tab: All cards =====================

function TabAllCards({ onPickCard, initialQ = '' }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState(initialQ);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await adminListCards({
        q: q || undefined,
        status: status || undefined,
        limit: 100,
      });
      setItems(r?.items || []);
      setTotal(r?.total || 0);
    } catch (e) {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => { load(); }, [load]);

  const stats = useMemo(() => {
    const s = { active: 0, frozen: 0, blocked: 0, issuing: 0, totalBalance: 0 };
    for (const c of items) {
      if (c.status === 'active') s.active += 1;
      else if (c.status === 'frozen') s.frozen += 1;
      else if (c.status === 'blocked' || c.status === 'blocking') s.blocked += 1;
      else if (c.status === 'issuing') s.issuing += 1;
      if (c.status === 'active' && c.balance) s.totalBalance += Number(c.balance);
    }
    return s;
  }, [items]);

  const statusOptions = useMemo(
    () => [['', 'Все'], ...Object.entries(CARD_STATUS_META).map(([k, v]) => [k, v.label])],
    [],
  );

  return (
    <div>
      {/* KPI tiles */}
      <div className="grid grid-cols-4 gap-2 mb-3">
        <StatTile
          label="Активных" value={stats.active} tone="success"
          active={status === 'active'} onClick={() => { tg.hapticImpact('light'); setStatus(status === 'active' ? '' : 'active'); }}
        />
        <StatTile
          label="Заморож." value={stats.frozen} tone="violet"
          active={status === 'frozen'} onClick={() => { tg.hapticImpact('light'); setStatus(status === 'frozen' ? '' : 'frozen'); }}
        />
        <StatTile
          label="Выпуск" value={stats.issuing} tone="warning"
          active={status === 'issuing'} onClick={() => { tg.hapticImpact('light'); setStatus(status === 'issuing' ? '' : 'issuing'); }}
        />
        <StatTile
          label="Заблок." value={stats.blocked} tone="neutral"
          active={status === 'blocked'} onClick={() => { tg.hapticImpact('light'); setStatus(status === 'blocked' ? '' : 'blocked'); }}
        />
      </div>

      {/* Total balance row */}
      {stats.totalBalance > 0 && (
        <div className="rounded-xl bg-violet/5 border border-violet/20 px-3 py-2 mb-3 flex items-center justify-between">
          <p className="text-[11px] text-ink-muted">Сумма на активных картах</p>
          <p className="text-[14px] font-bold text-violet">${stats.totalBalance.toFixed(2)}</p>
        </div>
      )}

      {/* Search */}
      <div className="relative mb-3">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="@username, TG ID, SAN, #id"
          className="w-full h-11 pl-10 pr-3 rounded-xl bg-bg-card border border-line-card text-[13px] text-ink placeholder:text-ink-soft outline-none focus:border-violet"
        />
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-safe px-safe [&::-webkit-scrollbar]:hidden">
        {statusOptions.map(([key, label]) => (
          <FilterPill
            key={key || 'all'}
            active={status === key}
            onClick={() => { tg.hapticImpact('light'); setStatus(key); }}
          >
            {label}
          </FilterPill>
        ))}
      </div>

      <p className="text-[11px] text-ink-soft mb-2 mt-1">Найдено: {total}</p>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[68px] rounded-xl" />)}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Карт не найдено"
          hint="Попробуйте сменить фильтр или поиск"
        />
      ) : (
        <div className="space-y-2">
          {items.map((c) => {
            const meta = CARD_STATUS_META[c.status] || CARD_STATUS_META.active;
            const productName = KNOWN_PRODUCT_NAMES[c.productCode] || c.productCode;
            return (
              <button
                key={c.id}
                onClick={() => { tg.hapticImpact('light'); onPickCard(c); }}
                className="w-full text-left rounded-xl bg-bg-card border border-line-card p-3 active:bg-lavender-tint/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Avatar user={c.user} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[13px] font-semibold text-ink truncate">
                        {userLabel(c.user)}
                      </p>
                      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', meta.dot)} />
                      {c.physical && <Truck size={11} className="text-ink-soft shrink-0" />}
                    </div>
                    <p className="text-[11px] text-ink-muted mt-0.5 truncate">
                      {productName}
                    </p>
                    <p className="text-[10px] text-ink-soft mt-0.5 font-mono truncate">
                      {c.panMasked || 'no PAN'} · #{c.id}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[14px] font-bold text-ink">
                      {fmtMoney(c.balance, c.currency)}
                    </p>
                    <span className={cn(
                      'inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold',
                      meta.tone,
                    )}>{meta.label}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ===================== Card detail sheet =====================

function CardDetailSheet({ cardId, onClose, onChanged, isStuckMode }) {
  const [card, setCard] = useState(null);
  const [provider, setProvider] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState('');
  // mode: 'topup' | 'withdraw' | 'email' | 'phone' | 'pin'
  const [mode, setMode] = useState(null);
  const [textInput, setTextInput] = useState('');
  const [textInput2, setTextInput2] = useState('');
  const [revealed, setRevealed] = useState(null);
  const [events, setEvents] = useState(null);
  const [showEvents, setShowEvents] = useState(false);

  const reload = useCallback(async (refresh = false) => {
    if (!cardId) return;
    setLoading(true);
    try {
      const r = await adminCardDetail(cardId, { refresh });
      setCard(r?.card || null);
      setProvider(r?.provider || null);
      try {
        const tx = await adminCardTransactions(cardId, { limit: 20 });
        setTransactions(tx?.items || []);
      } catch {
        setTransactions([]);
      }
    } finally {
      setLoading(false);
    }
  }, [cardId]);

  useEffect(() => {
    if (cardId) {
      reload(false);
    } else {
      setCard(null);
      setProvider(null);
      setTransactions([]);
      setMode(null);
      setAmount('');
      setTextInput('');
      setTextInput2('');
      setRevealed(null);
      setEvents(null);
      setShowEvents(false);
    }
  }, [cardId, reload]);

  const doAction = async (fn, label) => {
    if (busy) return;
    setBusy(true);
    tg.hapticImpact('light');
    try {
      await fn();
      tg.hapticNotify('success');
      await reload(true);
      onChanged?.();
    } catch (e) {
      tg.hapticNotify('error');
      alert(`${label}: ${e?.message || 'ошибка'}`);
    } finally {
      setBusy(false);
    }
  };

  const submitAmount = () => {
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) {
      alert('Введите сумму');
      return;
    }
    const fn = mode === 'topup' ? adminCardTopup : adminCardWithdraw;
    doAction(() => fn(cardId, { amount: n, currency: card?.currency || 'USD' }), mode);
    setMode(null);
    setAmount('');
  };

  const submitText = () => {
    if (mode === 'email') {
      if (!/^.+@.+\..+$/.test(textInput.trim())) { alert('Некорректный email'); return; }
      doAction(() => adminCardUpdateEmail(cardId, textInput.trim()), 'email');
    } else if (mode === 'phone') {
      const zone = textInput.trim().replace(/^\+/, '');
      const phone = textInput2.trim().replace(/\D/g, '');
      if (!/^\d{1,4}$/.test(zone)) { alert('Код страны 1–4 цифры'); return; }
      if (!/^\d{4,15}$/.test(phone)) { alert('Номер 4–15 цифр'); return; }
      doAction(() => adminCardUpdatePhone(cardId, zone, phone), 'phone');
    } else if (mode === 'pin') {
      if (!/^\d{4}$/.test(textInput)) { alert('PIN — 4 цифры'); return; }
      doAction(() => adminCardSetPin(cardId, textInput), 'pin');
    }
    setMode(null);
    setTextInput('');
    setTextInput2('');
  };

  const doReveal = async () => {
    if (!confirm('Открыть полные PAN/CVV? Это действие записывается в audit-log.')) return;
    setBusy(true);
    try {
      const r = await adminCardReveal(cardId);
      setRevealed(r?.details || null);
      tg.hapticNotify('success');
    } catch (e) {
      tg.hapticNotify('error');
      alert(`reveal: ${e?.message || 'ошибка'}`);
    } finally {
      setBusy(false);
    }
  };

  const loadEvents = async () => {
    setShowEvents(true);
    if (events !== null) return;
    try {
      const r = await adminCardEvents(cardId, 50);
      setEvents(r?.items || []);
    } catch {
      setEvents([]);
    }
  };

  const doDelete = async () => {
    if (!confirm('Удалить локальную запись о карте и её транзакциях?')) return;
    setBusy(true);
    try {
      await adminCardDelete(cardId);
      tg.hapticNotify('success');
      onChanged?.();
      onClose();
    } catch (e) {
      tg.hapticNotify('error');
      alert(`delete: ${e?.message || 'ошибка'}`);
    } finally {
      setBusy(false);
    }
  };

  const doPoll = async () => {
    setBusy(true);
    try {
      const r = await adminCardPollStatus(cardId);
      tg.hapticNotify('success');
      alert(`Статус провайдера: ${r?.providerStatus || '—'}${r?.moved ? ' (перемещено)' : ''}`);
      await reload(true);
      onChanged?.();
    } catch (e) {
      tg.hapticNotify('error');
      alert(`poll: ${e?.message || 'ошибка'}`);
    } finally {
      setBusy(false);
    }
  };

  const doMarkFailed = async () => {
    if (!confirm('Пометить карту как failed?')) return;
    setBusy(true);
    try {
      await adminCardMarkFailed(cardId);
      tg.hapticNotify('success');
      await reload(true);
      onChanged?.();
    } catch (e) {
      tg.hapticNotify('error');
      alert(`mark-failed: ${e?.message || 'ошибка'}`);
    } finally {
      setBusy(false);
    }
  };

  const meta = card ? (CARD_STATUS_META[card.status] || CARD_STATUS_META.active) : null;
  const isActive = card?.status === 'active';
  const isFrozen = card?.status === 'frozen';
  const canFreeze = isActive;
  const canUnfreeze = isFrozen;
  const canBlock = isActive || isFrozen;

  return (
    <Sheet open={!!cardId} onClose={onClose} height="auto">
      {!cardId ? null : loading && !card ? (
        <div className="px-4 py-10 text-center">
          <Loader2 size={20} className="animate-spin mx-auto text-ink-soft" />
        </div>
      ) : !card ? (
        <div className="px-4 py-10 text-center text-ink-muted text-[14px]">Не найдено</div>
      ) : (
        <div className="px-4 pb-6 pt-2">
          {/* Header */}
          <div className="flex items-center gap-3 mb-3">
            <Avatar user={card.user} size={42} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-ink truncate">
                {userLabel(card.user)}
              </p>
              <p className="text-[11px] text-ink-soft truncate">
                TG {card.user?.telegramId || '—'} · карта #{card.id}
              </p>
            </div>
            <span className={cn(
              'shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold',
              meta.tone,
            )}>
              <span className={cn('w-1.5 h-1.5 rounded-full', meta.dot)} />
              {meta.label}
            </span>
            <button onClick={onClose} className="shrink-0 p-1 -m-1 text-ink-soft active:text-ink">
              <X size={20} />
            </button>
          </div>

          {/* Mini card preview */}
          <div className="mb-3">
            <MiniCardPreview card={card} />
          </div>

          {/* Refresh + meta */}
          <div className="rounded-xl bg-bg-card border border-line-card p-3 mb-3">
            <div className="flex items-center justify-between mb-2">
              <SectionLabel>Детали</SectionLabel>
              <button
                onClick={() => reload(true)}
                disabled={busy || loading}
                className="text-ink-soft active:text-ink disabled:opacity-50 flex items-center gap-1 text-[11px]"
              >
                <RefreshCw size={11} className={loading ? 'animate-spin' : ''} />
                Синхр.
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[12px]">
              <Info label="SAN" value={card.san || '—'} mono />
              <Info label="Email" value={card.cardholderEmail || '—'} />
              <Info label="Создана" value={fmtDate(card.createdAt)} />
              <Info label="Выпущена" value={fmtDate(card.issuedAt)} />
            </div>
          </div>

          {card.status === 'issuing' ? (
            <div className="grid grid-cols-2 gap-2 mb-3">
              <ActionBtn icon={RefreshCw} label="Опросить провайдера" onClick={doPoll} disabled={busy} />
              <ActionBtn icon={AlertTriangle} label="Пометить failed" tone="error" onClick={doMarkFailed} disabled={busy} />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 mb-3">
              <ActionBtn icon={Wallet} label="Пополнить" onClick={() => { setMode('topup'); setAmount(''); }} disabled={busy || !card.san} />
              <ActionBtn icon={Minus} label="Списать" onClick={() => { setMode('withdraw'); setAmount(''); }} disabled={busy || !card.san} />
              <ActionBtn
                icon={canUnfreeze ? Check : Snowflake}
                label={canUnfreeze ? 'Разморозить' : 'Заморозить'}
                onClick={() => doAction(
                  () => (canUnfreeze ? adminCardUnfreeze(cardId) : adminCardFreeze(cardId)),
                  canUnfreeze ? 'unfreeze' : 'freeze',
                )}
                disabled={busy || (!canFreeze && !canUnfreeze)}
              />
              <ActionBtn
                icon={ShieldOff}
                label="Заблокировать"
                tone="error"
                onClick={() => {
                  if (!confirm('Заблокировать карту? Операция необратима.')) return;
                  doAction(() => adminCardBlock(cardId), 'block');
                }}
                disabled={busy || !canBlock}
              />
            </div>
          )}

          {card.status !== 'issuing' && (
            <div className="grid grid-cols-3 gap-2 mb-3">
              <ActionBtn icon={Eye} label="PAN/CVV" onClick={doReveal} disabled={busy || !card.san} />
              <ActionBtn icon={Mail} label="Email" onClick={() => { setMode('email'); setTextInput(card.cardholderEmail || ''); }} disabled={busy || !card.san} />
              <ActionBtn icon={Phone} label="Телефон" onClick={() => { setMode('phone'); setTextInput(''); setTextInput2(''); }} disabled={busy || !card.san} />
              <ActionBtn icon={Lock} label="PIN" onClick={() => { setMode('pin'); setTextInput(''); }} disabled={busy || !card.san} />
              <ActionBtn icon={History} label="События" onClick={loadEvents} disabled={busy} />
              {(card.status === 'blocked' || card.status === 'failed') && (
                <ActionBtn icon={Trash2} label="Удалить" tone="error" onClick={doDelete} disabled={busy} />
              )}
            </div>
          )}

          {revealed && (
            <div className="rounded-xl bg-warning/10 border border-warning/30 p-3 mb-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[12px] font-semibold text-ink">Полные данные карты</p>
                <button onClick={() => setRevealed(null)} className="text-ink-soft active:text-ink">
                  <X size={14} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <Info label="PAN" value={revealed.pan || '—'} mono />
                <Info label="CVV" value={revealed.cvv || revealed.cvv2 || '—'} mono />
                <Info label="Exp" value={revealed.expMonth ? `${String(revealed.expMonth).padStart(2, '0')}/${String(revealed.expYear || '').slice(-2)}` : '—'} mono />
                <Info label="Holder" value={revealed.holder || revealed.cardName || '—'} />
              </div>
            </div>
          )}

          {showEvents && (
            <div className="rounded-xl bg-bg-card border border-line-card p-3 mb-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[12px] font-semibold text-ink-muted">Webhook-события</p>
                <button onClick={() => setShowEvents(false)} className="text-ink-soft active:text-ink">
                  <X size={14} />
                </button>
              </div>
              {events === null ? (
                <Loader2 size={14} className="animate-spin text-ink-soft" />
              ) : events.length === 0 ? (
                <p className="text-[11px] text-ink-soft">Нет событий</p>
              ) : (
                <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
                  {events.map((e) => (
                    <div key={e.id} className="text-[11px] py-1 border-b border-line-card last:border-0">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink">{e.eventType}</span>
                        <span className="text-ink-soft">{fmtDate(e.receivedAt)}</span>
                      </div>
                      <p className="text-ink-soft text-[10px]">
                        {e.processedAt ? 'обработано' : 'НЕ обработано'}
                        {e.error ? ` · ошибка: ${e.error}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(mode === 'topup' || mode === 'withdraw') && (
            <div className="rounded-xl bg-bg-card border border-line-card p-3 mb-3">
              <p className="text-[13px] font-semibold text-ink mb-2">
                {mode === 'topup' ? 'Пополнить карту' : 'Списать с карты'} ({card.currency})
              </p>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="flex-1 h-10 px-3 rounded-lg bg-bg border border-line-card text-[14px] text-ink outline-none focus:border-violet"
                />
                <button
                  onClick={submitAmount}
                  disabled={busy}
                  className="h-10 px-4 rounded-lg bg-violet text-white text-[13px] font-semibold disabled:opacity-50"
                >
                  Ок
                </button>
                <button
                  onClick={() => { setMode(null); setAmount(''); }}
                  className="h-10 px-3 rounded-lg bg-bg-card border border-line-card text-ink-muted text-[13px]"
                >
                  Отм.
                </button>
              </div>
            </div>
          )}

          {(mode === 'email' || mode === 'pin') && (
            <div className="rounded-xl bg-bg-card border border-line-card p-3 mb-3">
              <p className="text-[13px] font-semibold text-ink mb-2">
                {mode === 'email' ? 'Новый email' : 'Новый PIN (4 цифры)'}
              </p>
              <div className="flex gap-2">
                <input
                  type={mode === 'email' ? 'email' : 'text'}
                  inputMode={mode === 'pin' ? 'numeric' : undefined}
                  maxLength={mode === 'pin' ? 4 : undefined}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={mode === 'email' ? 'user@example.com' : '0000'}
                  className="flex-1 h-10 px-3 rounded-lg bg-bg border border-line-card text-[14px] text-ink outline-none focus:border-violet"
                />
                <button
                  onClick={submitText}
                  disabled={busy}
                  className="h-10 px-4 rounded-lg bg-violet text-white text-[13px] font-semibold disabled:opacity-50"
                >
                  Ок
                </button>
                <button
                  onClick={() => { setMode(null); setTextInput(''); }}
                  className="h-10 px-3 rounded-lg bg-bg-card border border-line-card text-ink-muted text-[13px]"
                >
                  Отм.
                </button>
              </div>
            </div>
          )}

          {mode === 'phone' && (
            <div className="rounded-xl bg-bg-card border border-line-card p-3 mb-3">
              <p className="text-[13px] font-semibold text-ink mb-2">Новый телефон</p>
              <div className="flex gap-2 mb-2">
                <input
                  inputMode="numeric"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="код (7)"
                  className="w-20 h-10 px-3 rounded-lg bg-bg border border-line-card text-[14px] text-ink outline-none focus:border-violet"
                />
                <input
                  inputMode="numeric"
                  value={textInput2}
                  onChange={(e) => setTextInput2(e.target.value)}
                  placeholder="9991234567"
                  className="flex-1 h-10 px-3 rounded-lg bg-bg border border-line-card text-[14px] text-ink outline-none focus:border-violet"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={submitText}
                  disabled={busy}
                  className="flex-1 h-10 rounded-lg bg-violet text-white text-[13px] font-semibold disabled:opacity-50"
                >Ок</button>
                <button
                  onClick={() => { setMode(null); setTextInput(''); setTextInput2(''); }}
                  className="h-10 px-3 rounded-lg bg-bg-card border border-line-card text-ink-muted text-[13px]"
                >Отм.</button>
              </div>
            </div>
          )}

          {provider?.error && (
            <div className="rounded-xl bg-error/10 border border-error/30 p-3 mb-3 text-[12px] text-error">
              <AlertTriangle size={12} className="inline mr-1" />
              CardsPro: {provider.error}
            </div>
          )}

          <div>
            <p className="text-[12px] font-semibold text-ink-muted mb-2">Транзакции</p>
            {transactions.length === 0 ? (
              <p className="text-[12px] text-ink-soft">Нет транзакций</p>
            ) : (
              <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
                {transactions.map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-[12px] py-1 border-b border-line-card last:border-0">
                    <div className="min-w-0">
                      <p className="text-ink truncate">{t.merchant}</p>
                      <p className="text-ink-soft text-[10px]">{t.date} {t.time} · {t.type}</p>
                    </div>
                    <p className={cn(
                      'shrink-0 ml-2 font-semibold',
                      Number(t.amount) > 0 ? 'text-success' : 'text-ink',
                    )}>
                      {fmtMoney(t.amount, t.currency)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Sheet>
  );
}

function Info({ label, value, mono }) {
  return (
    <div>
      <p className="text-ink-soft text-[10px] uppercase tracking-wide">{label}</p>
      <p className={cn('text-ink', mono && 'font-mono')}>{String(value)}</p>
    </div>
  );
}

function ActionBtn({ icon: Icon, label, onClick, disabled, tone }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'h-11 rounded-lg flex items-center justify-center gap-1.5 text-[12px] font-semibold transition-colors',
        tone === 'error'
          ? 'bg-error/10 text-error border border-error/30 active:bg-error/15'
          : 'bg-bg-card border border-line-card text-ink active:bg-lavender-tint/40',
        'disabled:opacity-50',
      )}
    >
      <Icon size={14} />
      {label}
    </button>
  );
}

// ===================== Tab: Issue =====================

function TabIssue({ onIssued }) {
  const [catalog, setCatalog] = useState([]);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [productCode, setProductCode] = useState('');
  const [amount, setAmount] = useState('');
  const [email, setEmail] = useState('');
  const [bypassKyc, setBypassKyc] = useState(true);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminCardsCatalog()
      .then((r) => {
        const items = r?.items || [];
        // Известные продукты — наверху в нашем порядке, остальные — после
        // в алфавитном порядке по productCode.
        const known = KNOWN_PRODUCT_ORDER
          .map((code) => items.find((p) => p.productCode === code))
          .filter(Boolean);
        const rest = items
          .filter((p) => !KNOWN_PRODUCT_NAMES[p.productCode])
          .sort((a, b) => a.productCode.localeCompare(b.productCode));
        setCatalog([...known, ...rest]);
      })
      .catch(() => setCatalog([]));
  }, []);

  useEffect(() => {
    if (!userSearch || userSearch.length < 2) {
      setUsers([]);
      return;
    }
    setLoading(true);
    const t = setTimeout(() => {
      adminGetUsers({ search: userSearch, limit: 20 })
        .then((r) => setUsers(Array.isArray(r) ? r : (r?.items || r?.users || [])))
        .catch(() => setUsers([]))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(t);
  }, [userSearch]);

  const product = catalog.find((p) => p.productCode === productCode);

  const submit = async () => {
    if (!selectedUser) { alert('Выберите пользователя'); return; }
    if (!productCode) { alert('Выберите продукт'); return; }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt < 0) { alert('Введите сумму'); return; }
    setBusy(true);
    tg.hapticImpact('medium');
    try {
      await adminIssueCard({
        user_id: selectedUser.id,
        productCode,
        currency: product?.currency || 'USD',
        amount: amt,
        email: email || undefined,
        bypassKyc,
      });
      tg.hapticNotify('success');
      alert('Запрос на выпуск отправлен. Карта появится после callback CARD_ISSUE.');
      setSelectedUser(null);
      setUserSearch('');
      setProductCode('');
      setAmount('');
      setEmail('');
      onIssued?.();
    } catch (e) {
      tg.hapticNotify('error');
      alert(`Ошибка выпуска: ${e?.message || ''}`);
    } finally {
      setBusy(false);
    }
  };

  const stepNum = (n, done) => (
    <div className={cn(
      'shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold',
      done ? 'bg-success/10 text-success' : 'bg-violet/10 text-violet',
    )}>
      {done ? <Check size={12} strokeWidth={3} /> : n}
    </div>
  );

  return (
    <div className="space-y-3">
      {/* Step 1 — User */}
      <div className="rounded-xl bg-bg-card border border-line-card p-3">
        <div className="flex items-center gap-2 mb-2">
          {stepNum(1, !!selectedUser)}
          <p className="text-[13px] font-semibold text-ink">Пользователь</p>
        </div>
        {selectedUser ? (
          <div className="flex items-center gap-3">
            <Avatar
              user={{ username: selectedUser.username, firstName: selectedUser.first_name, telegramId: selectedUser.telegram_id }}
              size={36}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-ink truncate">
                {userLabel({ username: selectedUser.username, firstName: selectedUser.first_name, telegramId: selectedUser.telegram_id })}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <p className="text-[11px] text-ink-soft">TG {selectedUser.telegram_id}</p>
                {selectedUser.kyc_status && selectedUser.kyc_status !== 'none' && (
                  <span className={cn(
                    'inline-block px-1.5 py-0.5 rounded text-[9px] font-semibold',
                    (KYC_STATUS_META[selectedUser.kyc_status] || KYC_STATUS_META.none).tone,
                  )}>
                    KYC {(KYC_STATUS_META[selectedUser.kyc_status] || KYC_STATUS_META.none).label}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={() => { setSelectedUser(null); setUserSearch(''); }}
              className="shrink-0 w-8 h-8 rounded-full bg-bg-alt text-ink-soft active:text-ink flex items-center justify-center"
            ><X size={14} /></button>
          </div>
        ) : (
          <>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="@username, имя, TG ID"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-bg border border-line-card text-[13px] text-ink placeholder:text-ink-soft outline-none focus:border-violet"
              />
            </div>
            {loading && (
              <div className="flex items-center gap-2 mt-2 text-ink-soft">
                <Loader2 size={11} className="animate-spin" />
                <p className="text-[11px]">Поиск…</p>
              </div>
            )}
            {users.length > 0 && (
              <div className="mt-2 max-h-[220px] overflow-y-auto space-y-1">
                {users.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => setSelectedUser(u)}
                    className="w-full text-left flex items-center gap-2 p-2 rounded-lg active:bg-lavender-tint/40"
                  >
                    <Avatar
                      user={{ username: u.username, firstName: u.first_name, telegramId: u.telegram_id }}
                      size={32}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-ink truncate">
                        {u.username ? `@${u.username}` : (u.first_name || `id${u.telegram_id}`)}
                      </p>
                      <p className="text-[11px] text-ink-soft">TG {u.telegram_id} · KYC {u.kyc_status || '—'}</p>
                    </div>
                    <ChevronRight size={14} className="text-ink-soft" />
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Step 2 — Product (card-style chooser for known products) */}
      <div className="rounded-xl bg-bg-card border border-line-card p-3">
        <div className="flex items-center gap-2 mb-2">
          {stepNum(2, !!productCode)}
          <p className="text-[13px] font-semibold text-ink">Продукт</p>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-2">
          {KNOWN_PRODUCT_ORDER.map((code) => {
            const p = catalog.find((x) => x.productCode === code);
            if (!p) return null;
            const name = KNOWN_PRODUCT_NAMES[code];
            const active = productCode === code;
            return (
              <button
                key={code}
                onClick={() => { tg.hapticImpact('light'); setProductCode(code); }}
                className={cn(
                  'relative rounded-xl overflow-hidden p-2.5 text-left text-white transition-all',
                  active ? 'ring-2 ring-violet shadow-fly-md' : '',
                )}
                style={{ background: gradientFor(code), aspectRatio: '1.7 / 1' }}
              >
                <p className="text-[11px] font-bold leading-tight">{name}</p>
                <p className="text-[9px] opacity-70 mt-0.5">{p.currency} · min {p.issueMinAmount}</p>
                <p className="text-[8px] opacity-50 mt-auto absolute bottom-2 left-2.5 right-2.5 font-mono truncate">{code}</p>
                {active && (
                  <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
                    <Check size={12} strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
        {catalog.length > KNOWN_PRODUCT_ORDER.length && (
          <select
            value={KNOWN_PRODUCT_NAMES[productCode] ? '' : productCode}
            onChange={(e) => setProductCode(e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-bg border border-line-card text-[12px] text-ink outline-none focus:border-violet"
          >
            <option value="">— другие продукты CardsPro —</option>
            {catalog
              .filter((p) => !KNOWN_PRODUCT_NAMES[p.productCode])
              .map((p) => (
                <option key={p.productCode} value={p.productCode}>
                  {p.productCode} ({p.currency}, min {p.issueMinAmount})
                </option>
              ))}
          </select>
        )}
      </div>

      {/* Step 3 — Amount, email, KYC */}
      <div className="rounded-xl bg-bg-card border border-line-card p-3">
        <div className="flex items-center gap-2 mb-3">
          {stepNum(3, !!amount)}
          <p className="text-[13px] font-semibold text-ink">Параметры</p>
        </div>

        <SectionLabel hint={product?.issueMinAmount != null ? `min ${product.issueMinAmount}` : null}>
          Сумма {product?.currency ? `(${product.currency})` : ''}
        </SectionLabel>
        <div className="relative">
          <input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full h-11 px-3 pr-12 rounded-lg bg-bg border border-line-card text-[14px] font-semibold text-ink outline-none focus:border-violet"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-soft font-semibold">
            {product?.currency || 'USD'}
          </span>
        </div>

        <SectionLabel hint={productCode === 'W02111035' ? 'не передаётся для этого продукта' : null}>
          Email
        </SectionLabel>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
          disabled={productCode === 'W02111035'}
          className="w-full h-11 px-3 rounded-lg bg-bg border border-line-card text-[14px] text-ink placeholder:text-ink-soft outline-none focus:border-violet disabled:opacity-40"
        />

        <label className={cn(
          'flex items-center gap-3 mt-3 p-2.5 rounded-lg cursor-pointer transition-colors',
          bypassKyc ? 'bg-warning/10' : 'bg-bg',
        )}>
          <input
            type="checkbox"
            checked={bypassKyc}
            onChange={(e) => setBypassKyc(e.target.checked)}
            className="accent-violet w-4 h-4"
          />
          <div className="flex-1">
            <p className="text-[12px] font-semibold text-ink">Обойти KYC</p>
            <p className="text-[10px] text-ink-soft mt-0.5">Admin override — выпуск без верификации</p>
          </div>
          {bypassKyc && <AlertTriangle size={14} className="text-warning shrink-0" />}
        </label>
      </div>

      <button
        onClick={submit}
        disabled={busy || !selectedUser || !productCode}
        className="w-full h-12 rounded-xl bg-violet text-white text-[14px] font-semibold disabled:opacity-40 flex items-center justify-center gap-2 shadow-fly-sm"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
        Выпустить карту
      </button>
    </div>
  );
}

// ===================== Tab: KYC =====================

const KYC_FILTERS = [
  { key: '', label: 'Активные' },
  { key: 'all', label: 'Все' },
  { key: 'pending', label: 'Проверка' },
  { key: 'approved', label: 'Одобрены' },
  { key: 'rejected', label: 'Отклонены' },
];

function TabKyc() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [applicantUserId, setApplicantUserId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await adminListKycUsers({ status: filter || undefined, q: q || undefined, limit: 200 });
      setItems(r?.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [filter, q]);

  useEffect(() => { load(); }, [load]);

  const change = async (u, status) => {
    if (u.kycStatus === status) return;
    if (status === 'approved' && !confirm(`Одобрить KYC для ${userLabel(u)}? Это разрешит ему выпускать карты.`)) return;
    setBusyId(u.id);
    tg.hapticImpact('light');
    try {
      await adminSetKycStatus(u.id, status);
      tg.hapticNotify('success');
      await load();
    } catch (e) {
      tg.hapticNotify('error');
      alert(`KYC: ${e?.message || 'ошибка'}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="relative mb-3">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="@username, имя, TG ID"
          className="w-full h-11 pl-10 pr-3 rounded-xl bg-bg-card border border-line-card text-[13px] text-ink placeholder:text-ink-soft outline-none focus:border-violet"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 -mx-safe px-safe [&::-webkit-scrollbar]:hidden">
        {KYC_FILTERS.map((f) => (
          <FilterPill
            key={f.key || 'active'}
            active={filter === f.key}
            onClick={() => { tg.hapticImpact('light'); setFilter(f.key); }}
          >
            {f.label}
          </FilterPill>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2 mt-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-[120px] rounded-xl" />)}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={UserIcon}
          title="Юзеров не найдено"
          hint="Смените фильтр или поиск"
        />
      ) : (
        <div className="space-y-2 mt-2">
          {items.map((u) => {
            const meta = KYC_STATUS_META[u.kycStatus] || KYC_STATUS_META.none;
            return (
              <div key={u.id} className="rounded-xl bg-bg-card border border-line-card p-3">
                <div className="flex items-center gap-3">
                  <Avatar user={{ username: u.username, firstName: u.firstName, telegramId: u.telegramId }} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink truncate">
                      {userLabel(u)}
                    </p>
                    <p className="text-[11px] text-ink-soft mt-0.5">
                      TG {u.telegramId} · {fmtDate(u.kycUpdatedAt)}
                    </p>
                    {u.sumsubApplicantId && (
                      <p className="text-[10px] text-ink-soft mt-0.5 font-mono truncate">
                        {u.sumsubApplicantId}
                      </p>
                    )}
                  </div>
                  <span className={cn(
                    'shrink-0 inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold',
                    meta.tone,
                  )}>{meta.label}</span>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-1.5">
                  {[
                    { k: 'approved', label: 'Одобр' },
                    { k: 'pending', label: 'Проверка' },
                    { k: 'rejected', label: 'Откл' },
                    { k: 'none', label: 'Сброс' },
                  ].map((b) => {
                    const active = u.kycStatus === b.k;
                    const disabled = busyId === u.id || active;
                    return (
                      <button
                        key={b.k}
                        disabled={disabled}
                        onClick={() => change(u, b.k)}
                        className={cn(
                          'h-9 rounded-lg text-[11px] font-semibold transition-colors',
                          active
                            ? 'bg-violet/10 text-violet cursor-default ring-1 ring-violet/30'
                            : 'bg-bg text-ink-muted border border-line-card active:bg-lavender-tint/40 disabled:opacity-50',
                        )}
                      >
                        {b.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setApplicantUserId(u.id)}
                  className="mt-2 w-full h-9 rounded-lg bg-bg border border-line-card text-ink-muted text-[11px] font-semibold flex items-center justify-center gap-1.5 active:bg-lavender-tint/40"
                >
                  <FileText size={11} /> Sumsub applicant
                  <ChevronRight size={11} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <KycApplicantSheet
        userId={applicantUserId}
        onClose={() => setApplicantUserId(null)}
      />
    </div>
  );
}

function KycApplicantSheet({ userId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (!userId) { setData(null); setErr(null); return; }
    setLoading(true);
    adminKycApplicant(userId)
      .then((r) => { setData(r); setErr(null); })
      .catch((e) => setErr(e?.message || 'ошибка'))
      .finally(() => setLoading(false));
  }, [userId]);

  const review = data?.status?.reviewResult || data?.applicant?.review?.reviewResult;
  const reviewAnswer = review?.reviewAnswer || data?.status?.reviewStatus;
  const rejectLabels = review?.rejectLabels || [];
  const moderationComment = review?.moderationComment || review?.clientComment;
  const applicantId = data?.applicant?.id || data?.user?.sumsubApplicantId;
  const dashboardUrl = applicantId ? `https://cockpit.sumsub.com/#/applicants/${applicantId}` : null;

  return (
    <Sheet open={!!userId} onClose={onClose} height="auto">
      {!userId ? null : (
        <div className="px-4 pb-6 pt-2">
          <div className="flex items-start justify-between gap-2 mb-3">
            <p className="text-[16px] font-semibold text-ink">Sumsub applicant</p>
            <button onClick={onClose} className="shrink-0 p-1 -m-1 text-ink-soft active:text-ink">
              <X size={20} />
            </button>
          </div>

          {loading && !data ? (
            <Loader2 size={20} className="animate-spin mx-auto text-ink-soft" />
          ) : err ? (
            <p className="text-error text-[12px]">{err}</p>
          ) : !data ? null : (
            <>
              <div className="rounded-xl bg-bg-card border border-line-card p-3 mb-3">
                <div className="grid grid-cols-2 gap-2 text-[12px]">
                  <Info label="Юзер" value={data.user?.username ? `@${data.user.username}` : (data.user?.telegramId || '—')} />
                  <Info label="Local KYC" value={data.user?.kycStatus || '—'} />
                  <Info label="Applicant ID" value={applicantId || '—'} mono />
                  <Info label="Review answer" value={reviewAnswer || '—'} />
                </div>
              </div>

              {data.error && (
                <div className="rounded-xl bg-error/10 border border-error/30 p-3 mb-3 text-[12px] text-error">
                  {data.error}
                </div>
              )}

              {rejectLabels.length > 0 && (
                <div className="rounded-xl bg-warning/10 border border-warning/30 p-3 mb-3">
                  <p className="text-[12px] font-semibold text-ink mb-1">Reject labels</p>
                  <p className="text-[11px] text-ink-muted">{rejectLabels.join(', ')}</p>
                </div>
              )}

              {moderationComment && (
                <div className="rounded-xl bg-bg-card border border-line-card p-3 mb-3">
                  <p className="text-[12px] font-semibold text-ink-muted mb-1">Комментарий модератора</p>
                  <p className="text-[12px] text-ink whitespace-pre-wrap">{moderationComment}</p>
                </div>
              )}

              {dashboardUrl && (
                <a
                  href={dashboardUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full h-11 rounded-lg bg-violet text-white text-[13px] font-semibold flex items-center justify-center gap-2 mb-3"
                >
                  <ExternalLink size={14} /> Открыть в Sumsub Dashboard
                </a>
              )}

              <details className="text-[11px] text-ink-soft">
                <summary className="cursor-pointer">Raw JSON</summary>
                <pre className="mt-2 p-2 bg-bg rounded-lg overflow-x-auto text-[10px]">
                  {JSON.stringify(data, null, 2)}
                </pre>
              </details>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}

// ===================== Tab: Gifts =====================

const GIFT_FILTERS = [
  { key: '', label: 'Все' },
  { key: 'pending', label: 'Ожидают' },
  { key: 'claimed', label: 'Получены' },
  { key: 'failed', label: 'Ошибки' },
  { key: 'cancelled', label: 'Отменены' },
  { key: 'expired', label: 'Истекли' },
];

function TabGifts() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await adminListCardGifts({ status: filter || undefined, q: q || undefined, limit: 100 });
      setItems(r?.items || []);
      setTotal(r?.total || 0);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [filter, q]);

  useEffect(() => { load(); }, [load]);

  const cancel = async (g, refund) => {
    const msg = refund
      ? `Отменить подарок #${g.id} и вернуть ${g.amountRub} ₽ на баланс отправителя?`
      : `Отменить подарок #${g.id} без возврата?`;
    if (!confirm(msg)) return;
    setBusyId(g.id);
    tg.hapticImpact('light');
    try {
      await adminCancelCardGift(g.id, { refund });
      tg.hapticNotify('success');
      await load();
    } catch (e) {
      tg.hapticNotify('error');
      alert(`gift cancel: ${e?.message || 'ошибка'}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="relative mb-3">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="@username получателя или #id"
          className="w-full h-11 pl-10 pr-3 rounded-xl bg-bg-card border border-line-card text-[13px] text-ink placeholder:text-ink-soft outline-none focus:border-violet"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 -mx-safe px-safe [&::-webkit-scrollbar]:hidden">
        {GIFT_FILTERS.map((f) => (
          <FilterPill
            key={f.key || 'all'}
            active={filter === f.key}
            onClick={() => { tg.hapticImpact('light'); setFilter(f.key); }}
          >
            {f.label}
          </FilterPill>
        ))}
      </div>

      <p className="text-[11px] text-ink-soft mb-2 mt-1">Найдено: {total}</p>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-[110px] rounded-xl" />)}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Gift}
          title="Подарков не найдено"
          hint="Смените фильтр"
        />
      ) : (
        <div className="space-y-2">
          {items.map((g) => {
            const meta = GIFT_STATUS_META[g.status] || GIFT_STATUS_META.pending;
            const tariffName = KNOWN_PRODUCT_NAMES[g.productCode] || g.productCode;
            return (
              <div key={g.id} className="rounded-xl bg-bg-card border border-line-card p-3">
                <div className="flex items-center gap-3">
                  <div
                    className="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center text-white"
                    style={{ background: gradientFor(g.productCode) }}
                  >
                    <Gift size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[13px] font-semibold text-ink truncate">
                        {userLabel(g.sender)}
                      </p>
                      <ChevronRight size={11} className="text-ink-soft shrink-0" />
                      <p className="text-[13px] font-semibold text-violet truncate">
                        @{g.recipientUsername}
                      </p>
                    </div>
                    <p className="text-[11px] text-ink-muted mt-0.5 truncate">
                      {tariffName} · {fmtMoney(g.amountUsd, g.currency)}
                    </p>
                    <p className="text-[10px] text-ink-soft mt-0.5">
                      {Number(g.amountRub).toFixed(0)} ₽ · #{g.id}
                    </p>
                  </div>
                  <span className={cn(
                    'shrink-0 inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold',
                    meta.tone,
                  )}>{meta.label}</span>
                </div>
                {g.message && (
                  <div className="mt-2.5 px-3 py-2 rounded-lg bg-bg text-[11px] text-ink-muted italic">
                    «{g.message}»
                  </div>
                )}
                {g.lastIssueError && (
                  <div className="mt-2.5 px-3 py-2 rounded-lg bg-error/5 border border-error/20 text-[11px] text-error">
                    <AlertTriangle size={11} className="inline mr-1" />
                    попыток: {g.issueAttempts} · {g.lastIssueError}
                  </div>
                )}
                <p className="text-[10px] text-ink-soft mt-2">
                  создан {fmtDate(g.createdAt)} · истекает {fmtDate(g.expiresAt)}
                </p>
                {g.status === 'pending' && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => cancel(g, false)}
                      disabled={busyId === g.id}
                      className="h-9 rounded-lg bg-bg text-ink-muted border border-line-card text-[11px] font-semibold active:bg-lavender-tint/40 disabled:opacity-50"
                    >Отменить</button>
                    <button
                      onClick={() => cancel(g, true)}
                      disabled={busyId === g.id}
                      className="h-9 rounded-lg bg-violet/10 text-violet border border-violet/30 text-[11px] font-semibold active:bg-violet/15 disabled:opacity-50"
                    >Отмена + возврат</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ===================== Tab: Stuck =====================

function TabStuck({ onPickCard }) {
  const [items, setItems] = useState([]);
  const [olderMin, setOlderMin] = useState(15);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await adminListStuckCards({ olderThanMinutes: olderMin });
      setItems(r?.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [olderMin]);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <SectionLabel hint={!loading && `${items.length} карт`}>Порог</SectionLabel>
      <div className="flex items-center gap-2 mb-3">
        {[15, 60, 360, 1440].map((m) => (
          <FilterPill
            key={m}
            active={olderMin === m}
            onClick={() => { tg.hapticImpact('light'); setOlderMin(m); }}
          >
            {m < 60 ? `${m} мин` : m < 1440 ? `${m / 60} ч` : `${m / 1440} дн`}
          </FilterPill>
        ))}
        <button
          onClick={load}
          className="ml-auto h-9 w-9 rounded-full bg-bg-card border border-line-card text-ink-soft active:text-ink flex items-center justify-center"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-[76px] rounded-xl" />)}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Check}
          title="Зависших карт нет"
          hint={`Все выпуски укладываются в ${olderMin} мин`}
        />
      ) : (
        <div className="space-y-2">
          {items.map((c) => {
            const ageMs = c.createdAt ? Date.now() - new Date(c.createdAt).getTime() : 0;
            const ageMin = Math.floor(ageMs / 60000);
            // Цветовая градация по возрасту: <1ч warning, 1–6ч orange-error, >6ч error
            const severity = ageMin < 60 ? 'warning' : ageMin < 360 ? 'warning' : 'error';
            const sev = severity === 'error' ? 'error' : 'warning';
            return (
              <button
                key={c.id}
                onClick={() => { tg.hapticImpact('light'); onPickCard(c); }}
                className={cn(
                  'w-full text-left rounded-xl p-3 transition-colors',
                  sev === 'error'
                    ? 'bg-error/5 border border-error/30 active:bg-error/10'
                    : 'bg-warning/5 border border-warning/30 active:bg-warning/10',
                )}
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'shrink-0 w-10 h-10 rounded-xl flex items-center justify-center',
                    sev === 'error' ? 'bg-error/10 text-error' : 'bg-warning/10 text-warning',
                  )}>
                    <Clock size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink truncate">
                      {userLabel(c.user)} · #{c.id}
                    </p>
                    <p className="text-[11px] text-ink-soft mt-0.5 truncate">
                      {KNOWN_PRODUCT_NAMES[c.productCode] || c.productCode}
                    </p>
                    <p className={cn(
                      'text-[11px] mt-0.5 font-semibold',
                      sev === 'error' ? 'text-error' : 'text-warning',
                    )}>
                      висит {ageMin < 60 ? `${ageMin} мин` : `${(ageMin / 60).toFixed(1)} ч`}
                    </p>
                  </div>
                  <ChevronRight size={14} className="text-ink-soft shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ===================== Page root =====================

export default function AdminCards() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const seedQ = searchParams.get('q') || '';
  const seedCardId = searchParams.get('card_id');
  const [tab, setTab] = useState('all');
  const [pickedCardId, setPickedCardId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (seedCardId) {
      setPickedCardId(Number(seedCardId));
      const next = new URLSearchParams(searchParams);
      next.delete('card_id');
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedCardId]);

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader title="Карты" onBack={() => navigate('/admin')} />

      <div className="px-safe pt-2 pb-8">
        <div className="flex gap-1.5 mb-4 overflow-x-auto -mx-safe px-safe pb-1 [&::-webkit-scrollbar]:hidden">
          {TABS.map((t) => {
            const Icon = t.Icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => { tg.hapticImpact('light'); setTab(t.key); }}
                className={cn(
                  'shrink-0 h-10 px-4 rounded-xl text-[13px] font-semibold transition-all flex items-center gap-1.5',
                  active
                    ? 'bg-violet text-white shadow-fly-sm'
                    : 'bg-bg-card text-ink-muted border border-line-card active:bg-lavender-tint/40',
                )}
              >
                <Icon size={14} strokeWidth={2.2} />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'all' && (
          <TabAllCards
            key={reloadKey}
            onPickCard={(c) => setPickedCardId(c.id)}
            initialQ={seedQ}
          />
        )}
        {tab === 'stuck' && (
          <TabStuck
            key={reloadKey}
            onPickCard={(c) => setPickedCardId(c.id)}
          />
        )}
        {tab === 'issue' && (
          <TabIssue onIssued={() => setReloadKey((x) => x + 1)} />
        )}
        {tab === 'gifts' && <TabGifts />}
        {tab === 'kyc' && <TabKyc />}
      </div>

      <CardDetailSheet
        cardId={pickedCardId}
        onClose={() => setPickedCardId(null)}
        onChanged={() => setReloadKey((x) => x + 1)}
      />
    </Screen>
  );
}
