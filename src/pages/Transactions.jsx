import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  ArrowDownLeft,
  Globe2,
  Wallet,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Gift,
  Plus,
  Search,
  ChevronRight,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { FadeSwap } from '../components/ui/FadeSwap';
import { Badge } from '../components/ui/Badge';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { tg } from '../lib/tg';
import { getUserOrders, getTransactions } from '../api';
import { goBack } from '../lib/nav';

const TXN_TYPE_LABEL = {
  topup: 'Пополнение баланса',
  purchase: 'Покупка eSIM',
  refund: 'Возврат',
  referral: 'Реферальный бонус',
};

const METHOD_LABEL = {
  sbp: 'СБП',
  card: 'Карта',
  crypto: 'Крипта',
  balance: 'Баланс',
};

const TXN_BADGE = {
  pending: { label: 'Ожидание', tone: 'warning' },
  confirmed: { label: 'Зачислено', tone: 'success' },
  canceled: { label: 'Отменено', tone: 'error' },
  failed: { label: 'Ошибка', tone: 'error' },
};

const ORDER_BADGE = {
  pending: { label: 'Ожидание', tone: 'warning' },
  paid: { label: 'Оплачено', tone: 'violet' },
  active: { label: 'Активна', tone: 'success' },
  completed: { label: 'Завершена', tone: 'success' },
  cancelled: { label: 'Отменено', tone: 'error' },
  failed: { label: 'Ошибка', tone: 'error' },
  expired: { label: 'Истекла', tone: 'neutral' },
};

const FILTERS = [
  { key: 'all', label: 'Все' },
  { key: 'orders', label: 'Заказы' },
  { key: 'topups', label: 'Пополнения' },
  { key: 'bonuses', label: 'Бонусы' },
];

function formatRu(iso, withTime = false) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

function dateKey(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yest = new Date(today);
  yest.setDate(yest.getDate() - 1);

  const dDay = new Date(d);
  dDay.setHours(0, 0, 0, 0);

  if (dDay.getTime() === today.getTime()) return 'Сегодня';
  if (dDay.getTime() === yest.getTime()) return 'Вчера';
  return d.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year:
      d.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  });
}

function formatData(mb) {
  if (!mb) return '—';
  return mb >= 1024 ? `${(mb / 1024).toFixed(0)} ГБ` : `${mb} МБ`;
}

function Transactions() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [walletTxns, setWalletTxns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  useEffect(() => {
    Promise.all([
      getUserOrders().catch(() => []),
      getTransactions().catch(() => []),
    ])
      .then(([o, t]) => {
        setOrders(o || []);
        // 'purchase' txns are skipped — orders show separately
        setWalletTxns((t || []).filter((x) => x.type !== 'purchase'));
      })
      .finally(() => setLoading(false));
  }, []);

  // Build a unified, grouped timeline
  const grouped = useMemo(() => {
    const items = [];

    if (filter === 'all' || filter === 'orders') {
      orders.forEach((o) => {
        items.push({
          kind: 'order',
          id: `o-${o.id}`,
          ts: o.created_at,
          data: o,
        });
      });
    }
    if (filter === 'all' || filter === 'topups') {
      walletTxns
        .filter((t) => t.type === 'topup' || t.type === 'refund')
        .forEach((t) =>
          items.push({ kind: 'txn', id: `t-${t.id}`, ts: t.created_at, data: t }),
        );
    }
    if (filter === 'all' || filter === 'bonuses') {
      walletTxns
        .filter((t) => t.type === 'referral')
        .forEach((t) =>
          items.push({ kind: 'txn', id: `t-${t.id}`, ts: t.created_at, data: t }),
        );
    }

    items.sort((a, b) => {
      const aT = a.ts ? new Date(a.ts).getTime() : 0;
      const bT = b.ts ? new Date(b.ts).getTime() : 0;
      return bT - aT;
    });

    // Group by date
    const groups = [];
    let last = null;
    items.forEach((it) => {
      const key = dateKey(it.ts);
      if (!last || last.key !== key) {
        last = { key, items: [] };
        groups.push(last);
      }
      last.items.push(it);
    });
    return groups;
  }, [orders, walletTxns, filter]);

  const totalOrders = orders.length;
  const totalSpent = orders.reduce((s, o) => {
    if (['paid', 'active', 'completed'].includes(o.status)) {
      return s + parseFloat(o.amount || 0);
    }
    return s;
  }, 0);
  const totalTopups = walletTxns
    .filter((t) => t.type === 'topup' && t.status === 'confirmed')
    .reduce((s, t) => s + Math.abs(parseFloat(t.amount || 0)), 0);

  const handleOrderClick = (order) => {
    tg.hapticImpact('light');
    navigate(`/order/${order.id}`);
  };

  return (
    <>
      <Screen showBgImage contentClassName="pb-scroll-screen">
        <PageHeader
          onBack={() => goBack(navigate)}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          {/* Title */}
          <motion.div
          >
            <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">
              Транзакции
            </h1>
            <p className="mt-1 text-[14px] text-ink-muted leading-snug">
              История покупок, пополнений и бонусов
            </p>
          </motion.div>

          {/* Stats */}
          {!loading && (orders.length > 0 || walletTxns.length > 0) && (
            <motion.div
              className="mt-4 grid grid-cols-3 gap-2"
            >
              <div className="rounded-xl bg-bg-card border border-line-card p-3 text-center">
                <p className="text-[18px] font-bold text-ink leading-none tabular-nums">
                  {totalOrders}
                </p>
                <p className="mt-1 text-[11px] text-ink-muted leading-tight">
                  Заказов
                </p>
              </div>
              <div className="rounded-xl bg-bg-card border border-line-card p-3 text-center">
                <p className="text-[18px] font-bold text-violet leading-none tabular-nums">
                  {Math.round(totalTopups)} ₽
                </p>
                <p className="mt-1 text-[11px] text-ink-muted leading-tight">
                  Пополнено
                </p>
              </div>
              <div className="rounded-xl bg-bg-card border border-line-card p-3 text-center">
                <p className="text-[18px] font-bold text-ink leading-none tabular-nums">
                  {Math.round(totalSpent)} ₽
                </p>
                <p className="mt-1 text-[11px] text-ink-muted leading-tight">
                  Потрачено
                </p>
              </div>
            </motion.div>
          )}

          {/* Filters */}
          {!loading && (orders.length > 0 || walletTxns.length > 0) && (
            <motion.div
              className="mt-4 flex gap-2 overflow-x-auto -mx-1 px-1 pb-1"
            >
              {FILTERS.map((f) => {
                const active = filter === f.key;
                return (
                  <motion.button
                    key={f.key}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      tg.hapticSelection();
                      setFilter(f.key);
                    }}
                    className={`shrink-0 h-9 px-4 rounded-full text-[13px] font-semibold transition-colors ${
                      active
                        ? 'bg-violet text-white shadow-fly-sm'
                        : 'bg-bg-card text-ink-muted border border-line-card'
                    }`}
                  >
                    {f.label}
                  </motion.button>
                );
              })}
            </motion.div>
          )}

          {/* List */}
          <div className="mt-5 space-y-5">
            <FadeSwap swapKey={loading ? 'loading' : grouped.length === 0 ? 'empty' : 'ready'}>
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            ) : grouped.length === 0 ? (
              <EmptyState
                hasData={orders.length > 0 || walletTxns.length > 0}
                onShop={() => navigate('/countries')}
                onTopup={() => setTopupOpen(true)}
              />
            ) : (
              grouped.map((g) => (
                <div key={g.key}>
                  <p className="ml-2 mb-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
                    {g.key}
                  </p>
                  <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                    {g.items.map((it) =>
                      it.kind === 'order' ? (
                        <OrderRow
                          key={it.id}
                          order={it.data}
                          onClick={() => handleOrderClick(it.data)}
                        />
                      ) : (
                        <TxnRow key={it.id} txn={it.data} />
                      ),
                    )}
                  </div>
                </div>
              ))
            )}
            </FadeSwap>
          </div>
        </div>
      </Screen>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

function OrderRow({ order, onClick }) {
  const st = ORDER_BADGE[order.status] || ORDER_BADGE.pending;
  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5 transition-colors"
    >
      {order.country_code ? (
        <img
          className="shrink-0 w-10 h-10 rounded-lg object-cover bg-bg-elev"
          src={`https://flagcdn.com/w160/${order.country_code.toLowerCase()}.png`}
          alt={order.country_code}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      ) : (
        <span className="shrink-0 w-10 h-10 rounded-lg bg-violet/10 text-violet grid place-items-center">
          <Globe2 size={18} strokeWidth={2} />
        </span>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-semibold text-ink truncate">
          {order.country_name || 'eSIM'}
        </p>
        <p className="mt-0.5 text-[12px] text-ink-muted truncate">
          {formatData(order.data_mb)} · {order.duration_days} дн. ·{' '}
          {formatRu(order.created_at, true)}
        </p>
      </div>
      <div className="shrink-0 flex flex-col items-end gap-1">
        <span className="text-[14px] font-bold text-ink tabular-nums">
          −{parseFloat(order.amount || 0).toFixed(0)} ₽
        </span>
        <Badge tone={st.tone}>{st.label}</Badge>
      </div>
      <ChevronRight
        size={16}
        strokeWidth={2}
        className="shrink-0 text-ink-soft ml-1"
      />
    </motion.button>
  );
}

function TxnRow({ txn }) {
  const badge = TXN_BADGE[txn.status] || TXN_BADGE.pending;
  const amount = parseFloat(txn.amount || 0);
  const isCredit = amount >= 0;
  const sign = isCredit ? '+' : '−';

  const config = (() => {
    if (txn.type === 'topup')
      return {
        Icon: Wallet,
        bg: 'bg-violet/10',
        fg: 'text-violet',
      };
    if (txn.type === 'referral')
      return {
        Icon: Gift,
        bg: 'bg-success/10',
        fg: 'text-success',
      };
    if (txn.type === 'refund')
      return {
        Icon: RotateCcw,
        bg: 'bg-warning/10',
        fg: 'text-warning',
      };
    return {
      Icon: isCredit ? ArrowDownLeft : ArrowUpRight,
      bg: 'bg-violet/10',
      fg: 'text-violet',
    };
  })();
  const Icon = config.Icon;

  return (
    <div className="w-full flex items-center gap-3 px-4 py-3">
      <span
        className={`shrink-0 w-10 h-10 rounded-lg grid place-items-center ${config.bg} ${config.fg}`}
      >
        <Icon size={18} strokeWidth={2} />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-semibold text-ink truncate">
          {TXN_TYPE_LABEL[txn.type] || txn.type}
        </p>
        <p className="mt-0.5 text-[12px] text-ink-muted truncate">
          {txn.payment_method
            ? `${METHOD_LABEL[txn.payment_method] || txn.payment_method} · `
            : ''}
          {formatRu(txn.created_at, true)}
        </p>
      </div>
      <div className="shrink-0 flex flex-col items-end gap-1">
        <span
          className={`text-[14px] font-bold tabular-nums ${
            isCredit ? 'text-success' : 'text-ink'
          }`}
        >
          {sign}
          {Math.abs(amount).toFixed(0)} ₽
        </span>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </div>
    </div>
  );
}

function EmptyState({ hasData, onShop, onTopup }) {
  if (hasData) {
    return (
      <div className="rounded-xl bg-bg-card border border-line-card p-8 text-center">
        <span className="mx-auto mb-3 w-14 h-14 rounded-full bg-violet/10 text-violet grid place-items-center">
          <Search size={26} strokeWidth={1.8} />
        </span>
        <p className="text-[15px] font-semibold text-ink">Ничего не найдено</p>
        <p className="mt-1 text-[13px] text-ink-muted leading-snug">
          В этом разделе пока нет операций
        </p>
      </div>
    );
  }
  return (
    <div className="rounded-xl bg-bg-card border border-line-card p-8 text-center">
      <span className="mx-auto mb-3 w-16 h-16 rounded-full bg-violet/10 text-violet grid place-items-center">
        <Clock size={28} strokeWidth={1.7} />
      </span>
      <p className="text-[16px] font-bold text-ink">Нет транзакций</p>
      <p className="mt-1 text-[13px] text-ink-muted leading-snug">
        Здесь появятся ваши покупки, пополнения и бонусы
      </p>
      <div className="mt-5 flex gap-2 justify-center">
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={onTopup}
          className="h-10 px-4 rounded-full bg-violet/10 text-violet text-[13px] font-semibold inline-flex items-center gap-1.5"
        >
          <Plus size={15} strokeWidth={2.4} />
          Пополнить
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={onShop}
          className="h-10 px-4 rounded-full bg-violet text-white text-[13px] font-semibold shadow-fly-sm inline-flex items-center gap-1.5"
        >
          <Globe2 size={15} strokeWidth={2.4} />
          Купить eSIM
        </motion.button>
      </div>
    </div>
  );
}

export default Transactions;
