import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wallet,
  CreditCard,
  Smartphone,
  Copy,
  Check,
  X,
  Clock,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { PageHeader } from '../components/tg/PageHeader';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { adminListWithdrawals, adminProcessWithdrawal, adminRevealWithdrawalCard } from '../api';

const FILTERS = [
  { key: '', label: 'Все' },
  { key: 'pending', label: 'В обработке' },
  { key: 'approved', label: 'Выплачено' },
  { key: 'rejected', label: 'Отклонено' },
];

const STATUS_META = {
  pending: { label: 'В обработке', tone: 'warning', Icon: Clock },
  approved: { label: 'Выплачено', tone: 'success', Icon: CheckCircle2 },
  rejected: { label: 'Отклонено', tone: 'error', Icon: XCircle },
};

const TYPE_META = {
  card: { label: 'На карту', Icon: CreditCard },
  esim_balance: { label: 'На eSIM баланс', Icon: Smartphone },
};

function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCard(num) {
  if (!num) return '—';
  return String(num);
}

export default function AdminWithdrawals() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  // Detail sheet state
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [confirmKind, setConfirmKind] = useState(null); // 'approve' | 'reject' | null

  const load = useCallback(() => {
    setLoading(true);
    adminListWithdrawals(filter)
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const copy = (text, key) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1200);
    tg.hapticImpact?.('light');
  };

  const openDetails = (w) => {
    setSelected(w);
    setNote('');
    setConfirmKind(null);
  };

  const closeDetails = () => {
    setSelected(null);
    setNote('');
    setConfirmKind(null);
  };

  const submitDecision = async () => {
    if (!selected || !confirmKind) return;
    const approve = confirmKind === 'approve';
    setBusyId(selected.id);
    try {
      await adminProcessWithdrawal(selected.id, approve, note || null);
      await load();
      closeDetails();
    } catch (e) {
      alert(e.message || 'Ошибка');
    } finally {
      setBusyId(null);
    }
  };

  const pendingTotal = rows
    .filter((r) => r.status === 'pending')
    .reduce((s, r) => s + Number(r.amount || 0), 0);

  return (
    <>
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => navigate('/admin')} />
        <div className="px-safe pt-2 pb-8">
          <h1 className="text-[24px] font-bold text-ink tracking-tight">Заявки на вывод</h1>
          <p className="mt-1 text-[14px] text-ink-muted">
            {rows.length} всего
            {filter === 'pending' && pendingTotal > 0 && ` · ${pendingTotal.toFixed(2)} ₽ к выплате`}
          </p>

          {/* Filter chips */}
          <div className="mt-5 -mx-5 px-5 flex gap-2 overflow-x-auto no-scrollbar">
            {FILTERS.map((f) => {
              const active = filter === f.key;
              return (
                <motion.button
                  key={f.key || 'all'}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    tg.hapticImpact?.('light');
                    setFilter(f.key);
                  }}
                  className={cn(
                    'shrink-0 px-4 h-9 rounded-full text-[13px] font-semibold transition-colors',
                    active
                      ? 'bg-violet text-white shadow-fly-sm'
                      : 'bg-bg-card text-ink-muted border border-line-card'
                  )}
                >
                  {f.label}
                </motion.button>
              );
            })}
          </div>

          {/* Content */}
          <div className="mt-5">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-[150px] rounded-xl" />
                ))}
              </div>
            ) : rows.length === 0 ? (
              <div className="rounded-xl bg-bg-card border border-line-card py-12 px-5 text-center">
                <div className="mx-auto w-14 h-14 rounded-full bg-violet/10 text-violet grid place-items-center mb-3">
                  <Wallet size={22} strokeWidth={2} />
                </div>
                <p className="text-[15px] font-semibold text-ink">
                  Нет заявок{filter === 'pending' ? ' в обработке' : ''}
                </p>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Здесь появятся реферальные выплаты
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {rows.map((w) => (
                  <WithdrawalCard key={w.id} w={w} onClick={() => openDetails(w)} />
                ))}
              </div>
            )}
          </div>
        </div>
      </Screen>

      {/* ── Details Sheet ── */}
      <Sheet open={!!selected} onClose={closeDetails}>
        {selected && (
          <DetailsSheet
            w={selected}
            note={note}
            setNote={setNote}
            confirmKind={confirmKind}
            setConfirmKind={setConfirmKind}
            onClose={closeDetails}
            onSubmit={submitDecision}
            busy={busyId === selected.id}
            copy={copy}
            copiedKey={copiedKey}
          />
        )}
      </Sheet>
    </>
  );
}

function WithdrawalCard({ w, onClick }) {
  const st = STATUS_META[w.status] || STATUS_META.pending;
  const tm = TYPE_META[w.type] || TYPE_META.card;
  const initial = (w.user_name || '?').charAt(0).toUpperCase();
  return (
    <motion.button
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className="w-full text-left rounded-xl bg-bg-card border border-line-card p-4 active:bg-violet/5 transition-colors"
    >
      <div className="flex items-start gap-3">
        <div className="shrink-0 w-11 h-11 rounded-full bg-violet text-white grid place-items-center font-bold text-[15px]">
          {initial}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14px] font-semibold text-ink truncate">
              {w.user_name || `ID ${w.telegram_id}`}
            </p>
            <Badge tone={st.tone}>
              <st.Icon size={11} strokeWidth={2.4} />
              {st.label}
            </Badge>
          </div>
          <p className="text-[11px] text-ink-soft tabular-nums mt-0.5 truncate">
            TG: {w.telegram_id}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3 rounded-md bg-violet/5 px-3 py-2.5">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-ink-soft font-semibold">
            Сумма
          </p>
          <p className="text-[22px] font-bold text-ink leading-none tabular-nums mt-1">
            {Number(w.amount).toFixed(2)}{' '}
            <span className="text-[13px] font-semibold text-ink-muted">₽</span>
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-violet">
          <tm.Icon size={14} strokeWidth={2.2} />
          {tm.label}
        </div>
      </div>

      <p className="mt-2 text-[11px] text-ink-soft">
        {formatDateTime(w.created_at)}
      </p>
    </motion.button>
  );
}

function DetailsSheet({
  w,
  note,
  setNote,
  confirmKind,
  setConfirmKind,
  onClose,
  onSubmit,
  busy,
  copy,
  copiedKey,
}) {
  const st = STATUS_META[w.status] || STATUS_META.pending;
  const tm = TYPE_META[w.type] || TYPE_META.card;

  return (
    <div>
      <div className="flex items-center justify-between mb-4 pt-1">
        <h3 className="text-[18px] font-bold text-ink tracking-tight">Заявка #{w.id}</h3>
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={onClose}
          className="shrink-0 w-9 h-9 grid place-items-center rounded-full bg-bg-card border border-line-card text-ink-muted"
          aria-label="Закрыть"
        >
          <X size={18} strokeWidth={2} />
        </motion.button>
      </div>

      {/* User */}
      <div className="flex items-center gap-3 mb-4">
        <div className="shrink-0 w-12 h-12 rounded-full bg-violet text-white grid place-items-center font-bold text-[18px]">
          {(w.user_name || '?').charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="text-[16px] font-semibold text-ink truncate">
            {w.user_name || `ID ${w.telegram_id}`}
          </p>
          <p className="text-[12px] text-ink-soft truncate tabular-nums">
            TG: {w.telegram_id}
          </p>
        </div>
        <div className="ml-auto">
          <Badge tone={st.tone}>
            <st.Icon size={11} strokeWidth={2.4} />
            {st.label}
          </Badge>
        </div>
      </div>

      {/* Amount */}
      <div className="rounded-md bg-violet/5 p-4 mb-3">
        <p className="text-[11px] uppercase tracking-wide text-ink-soft font-semibold">
          Сумма к выплате
        </p>
        <p className="mt-1 text-[28px] font-extrabold text-ink leading-none tabular-nums">
          {Number(w.amount).toFixed(2)}{' '}
          <span className="text-[15px] font-semibold text-ink-muted">₽</span>
        </p>
        <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-violet">
          <tm.Icon size={14} strokeWidth={2.2} />
          {tm.label}
        </div>
      </div>

      {/* Payout requisites */}
      {w.type === 'card' && w.card_number && (
        <RevealableCardField
          masked={w.card_number}
          requestId={w.id}
          copied={copiedKey === `c-${w.id}`}
          onCopy={(value) => copy(value, `c-${w.id}`)}
        />
      )}
      {w.type === 'card' && w.card_holder && (
        <CopyableField
          label="Получатель"
          value={w.card_holder}
          copyValue={w.card_holder}
          copied={copiedKey === `h-${w.id}`}
          onCopy={() => copy(w.card_holder, `h-${w.id}`)}
        />
      )}
      {w.type === 'card' && w.bank_name && (
        <CopyableField
          label="Банк"
          value={w.bank_name}
          copyValue={w.bank_name}
          copied={copiedKey === `b-${w.id}`}
          onCopy={() => copy(w.bank_name, `b-${w.id}`)}
        />
      )}

      {/* Meta */}
      <div className="mt-3 rounded-md bg-bg-card border border-line-card p-3 space-y-1">
        <MetaRow label="Создано" value={formatDateTime(w.created_at)} />
        {w.processed_at && (
          <MetaRow label="Обработано" value={formatDateTime(w.processed_at)} />
        )}
      </div>

      {w.note && (
        <div className="mt-3 rounded-md bg-warning/10 text-warning p-3 text-[13px]">
          <span className="font-semibold">Примечание: </span>
          {w.note}
        </div>
      )}

      {/* Actions */}
      {w.status === 'pending' && (
        <div className="mt-5">
          {confirmKind ? (
            <div>
              <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5 ml-1">
                {confirmKind === 'approve' ? 'Комментарий (опц.)' : 'Причина отклонения'}
              </p>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  confirmKind === 'approve'
                    ? 'Например: оплата отправлена'
                    : 'Причина будет видна пользователю'
                }
                rows={3}
                className="w-full rounded-md bg-bg border border-line-card px-4 py-3 text-[14px] text-ink placeholder:text-ink-soft outline-none focus:border-violet focus:ring-4 focus:ring-violet/20 resize-y"
              />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  size="lg"
                  block
                  onClick={() => setConfirmKind(null)}
                  disabled={busy}
                >
                  Назад
                </Button>
                <Button
                  variant={confirmKind === 'approve' ? 'primary' : 'danger'}
                  size="lg"
                  block
                  loading={busy}
                  onClick={() => {
                    if (confirmKind === 'reject' && !note.trim()) return;
                    onSubmit();
                  }}
                  disabled={confirmKind === 'reject' && !note.trim()}
                >
                  {confirmKind === 'approve' ? (
                    <>
                      <Check size={16} strokeWidth={2.4} />
                      Подтвердить
                    </>
                  ) : (
                    <>
                      <X size={16} strokeWidth={2.4} />
                      Отклонить
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="danger"
                size="lg"
                block
                onClick={() => setConfirmKind('reject')}
              >
                <X size={16} strokeWidth={2.4} />
                Отклонить
              </Button>
              <Button
                variant="primary"
                size="lg"
                block
                onClick={() => setConfirmKind('approve')}
              >
                <Check size={16} strokeWidth={2.4} />
                Одобрить
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CopyableField({ label, value, copied, onCopy, mono }) {
  return (
    <div className="mt-3">
      <p className="text-[10px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5 ml-1">
        {label}
      </p>
      <motion.button
        whileTap={{ scale: 0.99 }}
        onClick={onCopy}
        className="w-full flex items-center justify-between gap-3 rounded-md bg-bg-card border border-line-card px-4 py-3 text-left active:bg-violet/5 transition-colors"
      >
        <span className={`text-[15px] text-ink truncate ${mono ? 'font-mono' : ''}`}>
          {value}
        </span>
        <span className="shrink-0 flex items-center gap-1 text-[12px] font-semibold text-violet">
          {copied ? (
            <>
              <Check size={14} strokeWidth={2.4} />
              скопировано
            </>
          ) : (
            <>
              <Copy size={14} strokeWidth={2.2} />
              копировать
            </>
          )}
        </span>
      </motion.button>
    </div>
  );
}

function RevealableCardField({ masked, requestId, copied, onCopy }) {
  const [revealed, setRevealed] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const value = revealed || masked;

  const handleReveal = async () => {
    if (revealed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await adminRevealWithdrawalCard(requestId);
      setRevealed(r?.card_number || null);
    } catch (e) {
      setError(e?.message || 'Не удалось раскрыть номер');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3">
      <p className="text-[10px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5 ml-1">
        Номер телефона
      </p>
      <div className="rounded-md bg-bg-card border border-line-card px-4 py-3 flex items-center justify-between gap-3">
        <span className="text-[15px] text-ink truncate font-mono">
          {revealed ? (value || '—') : formatCard(value)}
        </span>
        <div className="shrink-0 flex items-center gap-3">
          {!revealed && (
            <button
              onClick={handleReveal}
              disabled={busy}
              className="text-[12px] font-semibold text-violet active:opacity-70 disabled:opacity-40"
            >
              {busy ? '…' : 'показать'}
            </button>
          )}
          <button
            onClick={() => onCopy(value)}
            className="text-[12px] font-semibold text-violet active:opacity-70 flex items-center gap-1"
          >
            {copied ? (
              <><Check size={14} strokeWidth={2.4} />скопировано</>
            ) : (
              <><Copy size={14} strokeWidth={2.2} />копировать</>
            )}
          </button>
        </div>
      </div>
      {error && <p className="mt-1 text-[12px] text-error">{error}</p>}
    </div>
  );
}

function MetaRow({ label, value }) {
  return (
    <div className="flex items-center justify-between text-[12px]">
      <span className="text-ink-soft">{label}</span>
      <span className="text-ink font-medium tabular-nums">{value}</span>
    </div>
  );
}
