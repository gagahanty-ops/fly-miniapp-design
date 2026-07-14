import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  RefreshCw,
  RotateCcw,
  Undo2,
  Clock,
  Wallet,
  CreditCard,
} from 'lucide-react';
import {
  adminListStuckOrders,
  adminRetryProvision,
  adminRefundCancelOrder,
} from '../api';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Sheet } from '../components/ui/Sheet';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { Badge } from '../components/ui/Badge';
import { cn } from '../lib/cn';

const THRESHOLDS = [
  { value: 5, label: '5 мин+' },
  { value: 30, label: '30 мин+' },
  { value: 60, label: '1 ч+' },
  { value: 1440, label: 'сутки+' },
];

function notify(t) {
  try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred(t); } catch (_) {}
}

function fmtRub(n) {
  return `${Math.round(Number(n || 0)).toLocaleString('ru-RU')} ₽`;
}

function fmtStuck(mins) {
  if (mins == null) return '—';
  if (mins < 60) return `${mins} мин`;
  if (mins < 1440) return `${Math.floor(mins / 60)} ч ${mins % 60} мин`;
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  return `${d} д ${h} ч`;
}

const PM_LABEL = {
  balance: 'С баланса',
  card: 'Карта',
  sbp: 'СБП',
  crypto: 'Крипта',
};

export default function AdminStuckOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [threshold, setThreshold] = useState(5);
  const [busy, setBusy] = useState(null); // orderId being acted on
  const [confirm, setConfirm] = useState(null); // { order, action }
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    adminListStuckOrders(threshold)
      .then((r) => {
        setOrders(r.orders || []);
      })
      .catch((e) => setError(e.message || 'Ошибка загрузки'))
      .finally(() => setLoading(false));
  }, [threshold]);

  useEffect(load, [load]);

  const doRetry = async (order) => {
    setBusy(order.id);
    setError('');
    setSuccess('');
    try {
      const r = await adminRetryProvision(order.id);
      notify('success');
      setSuccess(r.message || `Заказ #${order.id}: ${r.iccid ? 'eSIM выдан' : 'orderNo записан'}`);
      load();
    } catch (e) {
      notify('error');
      setError(`#${order.id}: ${e.message || 'Ошибка'}`);
    } finally {
      setBusy(null);
      setConfirm(null);
    }
  };

  const doRefund = async (order) => {
    setBusy(order.id);
    setError('');
    setSuccess('');
    try {
      const r = await adminRefundCancelOrder(order.id);
      notify('success');
      setSuccess(
        r.refunded_to_balance
          ? `Заказ #${order.id} отменён, ${fmtRub(order.amount)} возвращены на баланс`
          : `Заказ #${order.id} отменён (для возврата через Lava — вручную)`,
      );
      load();
    } catch (e) {
      notify('error');
      setError(`#${order.id}: ${e.message || 'Ошибка'}`);
    } finally {
      setBusy(null);
      setConfirm(null);
    }
  };

  return (
    <>
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => navigate('/admin')} />
        <div className="px-safe pt-2 pb-8">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-warning/15 text-warning grid place-items-center">
              <AlertTriangle size={20} strokeWidth={2.2} />
            </span>
            <div>
              <h1 className="text-[24px] font-bold text-ink tracking-tight leading-none">
                Зависшие заказы
              </h1>
              <p className="mt-1 text-[13px] text-ink-muted">
                Оплачены, но eSIM не выдан
              </p>
            </div>
          </div>

          {/* Threshold filter */}
          <div className="mt-5 flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5">
            {THRESHOLDS.map((t) => (
              <button
                key={t.value}
                onClick={() => setThreshold(t.value)}
                className={cn(
                  'shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold transition',
                  threshold === t.value
                    ? 'bg-violet text-white'
                    : 'bg-bg-card border border-line-card text-ink-muted',
                )}
              >
                {t.label}
              </button>
            ))}
            <button
              onClick={load}
              className="shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold bg-bg-card border border-line-card text-ink-muted inline-flex items-center gap-1.5"
              disabled={loading}
            >
              <RefreshCw size={12} strokeWidth={2.4} className={loading ? 'animate-spin' : ''} />
              Обновить
            </button>
          </div>

          {/* Notices */}
          {error && (
            <div className="mt-3 rounded-md bg-error/10 border border-error/25 text-error px-3 py-2.5 text-[12px]">
              {error}
            </div>
          )}
          {success && (
            <div className="mt-3 rounded-md bg-success/10 border border-success/30 text-success px-3 py-2.5 text-[12px]">
              {success}
            </div>
          )}

          {/* Help block */}
          <div className="mt-4 rounded-md bg-bg-card border border-line-card px-3 py-3 text-[12px] text-ink-muted leading-relaxed">
            <p>
              <b>Что это:</b> заказ оплачен (status=paid), но провижининг eSIM
              у провайдера не прошёл — нет orderNo/QR. Автоматический reconcile
              работает только первые 2 часа после оплаты, дальше нужен ручной retry.
            </p>
            <p className="mt-2">
              <b>Retry</b> — повторить вызов eSIM Access. Если eSIM выдан — заказ
              станет `completed`, юзер получит QR в боте.
              <br />
              <b>Refund</b> — отменить заказ. При оплате с баланса деньги вернутся
              на счёт, при оплате через Lava возврат делается вручную.
            </p>
          </div>

          {/* List */}
          {loading ? (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-[100px] rounded-md" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="mt-4 rounded-xl bg-bg-card border border-line-card px-4 py-10 text-center">
              <p className="text-[14px] font-semibold text-success">
                Зависших заказов нет
              </p>
              <p className="text-[12px] text-ink-muted mt-1">
                Всё в порядке — провижининг работает
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {orders.map((o) => (
                <StuckOrderCard
                  key={o.id}
                  order={o}
                  busy={busy === o.id}
                  onRetry={() => setConfirm({ order: o, action: 'retry' })}
                  onRefund={() => setConfirm({ order: o, action: 'refund' })}
                  onOpenUser={() => o.user?.id && navigate(`/admin/users/${o.user.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </Screen>

      <Sheet open={!!confirm} onClose={() => !busy && setConfirm(null)}>
        {confirm && (
          <div>
            <h2 className="text-[18px] font-bold text-ink">
              {confirm.action === 'retry' ? 'Повторить provisioning' : 'Откатить заказ'}
            </h2>
            <p className="text-[12px] text-ink-muted mt-1">
              Заказ #{confirm.order.id} · {fmtRub(confirm.order.amount)} · {PM_LABEL[confirm.order.payment_method] || confirm.order.payment_method}
            </p>

            <div className="mt-4 rounded-md bg-bg-card border border-line-card px-3 py-3 text-[12px] text-ink-muted">
              {confirm.action === 'retry' ? (
                <>
                  Вызовем <code className="text-ink">order_profile</code> у eSIM Access
                  и попробуем получить QR. Если провайдер не отвечает — попробуйте
                  ещё раз через 1-2 минуты.
                </>
              ) : confirm.order.payment_method === 'balance' ? (
                <>
                  {fmtRub(confirm.order.amount)} вернутся на баланс пользователя.
                  Юзер получит уведомление в боте. Действие необратимо.
                </>
              ) : (
                <>
                  Заказ будет помечен <code className="text-ink">cancelled</code>.
                  Деньги были оплачены через {PM_LABEL[confirm.order.payment_method] || confirm.order.payment_method},
                  возврат делается через Lava вручную.
                </>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button
                variant="ghost"
                onClick={() => setConfirm(null)}
                disabled={busy}
              >
                Отмена
              </Button>
              <Button
                variant={confirm.action === 'retry' ? 'primary' : 'danger'}
                disabled={busy}
                onClick={() => confirm.action === 'retry'
                  ? doRetry(confirm.order)
                  : doRefund(confirm.order)}
              >
                {busy ? 'Выполняется…' : confirm.action === 'retry' ? 'Retry' : 'Refund'}
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}

function StuckOrderCard({ order, busy, onRetry, onRefund, onOpenUser }) {
  const userName = order.user?.first_name
    || (order.user?.username ? `@${order.user.username}` : `#${order.user?.telegram_id || '—'}`);
  const planLabel = order.plan
    ? `${order.plan.data_mb} МБ · ${order.plan.duration_days} дн.`
    : '—';
  const country = order.country?.name_ru || '—';
  const PmIcon = order.payment_method === 'balance' ? Wallet : CreditCard;

  return (
    <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden">
      <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2">
        <button
          onClick={onOpenUser}
          disabled={!order.user?.id}
          className="text-left flex-1 min-w-0 disabled:cursor-default"
        >
          <p className="text-[14px] font-semibold text-ink truncate">
            #{order.id} · {userName}
          </p>
          <p className="text-[11px] text-ink-muted truncate mt-0.5">
            {country} · {planLabel}
          </p>
        </button>
        <Badge tone="warning" className="shrink-0">
          <Clock size={11} strokeWidth={2.2} className="mr-1" />
          {fmtStuck(order.stuck_minutes)}
        </Badge>
      </div>

      <div className="px-4 pb-3 flex items-center gap-3 text-[12px] text-ink-muted">
        <span className="inline-flex items-center gap-1 text-ink font-semibold tabular-nums">
          <PmIcon size={12} strokeWidth={2.2} />
          {fmtRub(order.amount)}
        </span>
        <span>{PM_LABEL[order.payment_method] || order.payment_method || '—'}</span>
        {order.esim_order_no && (
          <span className="truncate">orderNo: {order.esim_order_no}</span>
        )}
      </div>

      <div className="border-t border-line-card grid grid-cols-2 divide-x divide-line-card">
        <button
          onClick={onRetry}
          disabled={busy}
          className="flex items-center justify-center gap-1.5 py-2.5 text-[13px] font-semibold text-violet active:bg-violet/5 disabled:opacity-50 transition"
        >
          <RotateCcw size={14} strokeWidth={2.2} />
          Retry
        </button>
        <button
          onClick={onRefund}
          disabled={busy}
          className="flex items-center justify-center gap-1.5 py-2.5 text-[13px] font-semibold text-error active:bg-error/5 disabled:opacity-50 transition"
        >
          <Undo2 size={14} strokeWidth={2.2} />
          Refund
        </button>
      </div>
    </div>
  );
}
