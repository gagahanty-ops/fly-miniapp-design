import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Smartphone, CreditCard as CreditCardIcon,
  Calendar, Database, ChevronRight, Wallet,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { BottomTabBar } from '../components/tg/BottomTabBar';
import { PageHeader } from '../components/tg/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { FadeSwap } from '../components/ui/FadeSwap';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { goBack } from '../lib/nav';
import {
  getBalance,
  getUserOrders,
  getVpnSubscription,
} from '../api';

const MONTHS_RU = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

function fmtRuDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${MONTHS_RU[d.getMonth()]} ${d.getFullYear()}`;
}

function isEsimActive(o) {
  const expired = ['USED_UP', 'USED_EXPIRED', 'UNUSED_EXPIRED', 'CANCEL'].includes(o.esim_status);
  return (o.status === 'paid' || o.status === 'completed') && !expired;
}

function mapSubscription(raw) {
  if (!raw) return null;
  const active = raw.status === 'active' || raw.is_active === true || raw.active === true;
  if (!active) return null;

  const started = raw.started_at ? new Date(raw.started_at) : null;
  const expires = raw.expires_at ? new Date(raw.expires_at) : null;
  const now = new Date();
  let daysLeft = raw.days_left ?? raw.daysLeft;
  if (daysLeft == null && expires) {
    daysLeft = Math.max(0, Math.ceil((expires - now) / (24 * 3600 * 1000)));
  }
  let daysTotal = raw.days_total ?? raw.daysTotal;
  if (daysTotal == null && started && expires) {
    daysTotal = Math.max(1, Math.ceil((expires - started) / (24 * 3600 * 1000)));
  }
  daysLeft = Number(daysLeft) || 0;
  daysTotal = Number(daysTotal) || Math.max(daysLeft, 30);

  return {
    active: true,
    tariffName: raw.tier_label || raw.tariff_name || raw.plan_name || 'FLY VPN',
    daysLeft,
    daysTotal,
    dataUsedGb: Number(raw.traffic_used_gb ?? raw.data_used_gb ?? raw.dataUsedGb ?? 0),
    dataLimitGb: raw.traffic_limit_gb ?? raw.data_limit_gb ?? raw.dataLimitGb ?? null,
    devicesUsed: Number(raw.devices_used ?? raw.devicesUsed ?? 0),
    devicesMax: Number(raw.devices_max ?? raw.devicesMax ?? 5),
    nextBilling: fmtRuDate(raw.cp_next_charge_at) || fmtRuDate(raw.expires_at) || '—',
    nextBillingPrice:
      raw.cp_next_charge_amount_rub ?? raw.auto_renew_price ?? raw.next_billing_price ?? null,
    autoRenew: Boolean(raw.cp_recurring_active && raw.auto_renew),
    cpRecurringActive: Boolean(raw.cp_recurring_active),
  };
}

export function Subscription() {
  const navigate = useNavigate();
  const [supportOpen, setSupportOpen] = useState(false);
  const [topupOpen, setTopupOpen] = useState(false);

  const [usage, setUsage] = useState({
    esimsOwned: 0,
    cardsOwned: 0,
    balanceRub: 0,
  });
  const [sub, setSub] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getBalance().catch(() => null),
      getUserOrders().catch(() => []),
      getVpnSubscription().catch(() => null),
    ]).then(([bal, orders, vpn]) => {
      if (cancelled) return;
      setUsage({
        esimsOwned: Array.isArray(orders) ? orders.filter(isEsimActive).length : 0,
        cardsOwned: 0,
        balanceRub: bal?.balance != null ? Math.round(parseFloat(bal.balance) || 0) : 0,
      });
      setSub(mapSubscription(vpn?.subscription));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const dataPercent = sub
    ? Math.max(0, Math.min(100, Math.round((sub.dataUsedGb / (sub.dataLimitGb || 1)) * 100)))
    : 0;
  const daysPercent = sub
    ? Math.max(0, Math.min(100, Math.round(((sub.daysTotal - sub.daysLeft) / sub.daysTotal) * 100)))
    : 0;

  return (
    <>
      <Screen
        bottomBar={<BottomTabBar activeTab="subscription" firstTab="esims" />}
      >
        <PageHeader
          onBack={() => goBack(navigate, '/')}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          {/* Заголовок */}
          <motion.div
          >
            <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">Моя подписка</h1>
            <p className="mt-1 text-[14px] text-ink-muted leading-snug">
              Всё, что вы используете в FLY — в одном месте
            </p>
          </motion.div>

          {/* Баланс */}
          <div className="mt-5 relative">
            {/* Gradient backdrop light mode */}
            <div aria-hidden className="pointer-events-none dark:hidden absolute inset-0 rounded-xl overflow-hidden">
              <div style={{ position: 'absolute', inset: '-15%', background: 'radial-gradient(ellipse at 42% 38%, rgba(120,88,255,0.38) 0%, rgba(130,96,255,0.22) 30%, transparent 62%)', filter: 'blur(12px)' }} />
              <div style={{ position: 'absolute', inset: '-15%', background: 'radial-gradient(ellipse at 68% 64%, rgba(200,160,255,0.22) 0%, rgba(160,120,255,0.10) 40%, transparent 65%)', filter: 'blur(20px)' }} />
            </div>
            {/* Gradient backdrop dark mode */}
            <div aria-hidden className="pointer-events-none hidden dark:block absolute inset-0 rounded-xl overflow-hidden">
              <div style={{ position: 'absolute', inset: '-15%', background: 'radial-gradient(ellipse at 42% 38%, rgba(109,75,255,0.82) 0%, rgba(118,85,255,0.56) 26%, rgba(76,48,210,0.26) 54%, transparent 74%)', filter: 'blur(8px)' }} />
              <div style={{ position: 'absolute', inset: '-15%', background: 'radial-gradient(ellipse at 68% 64%, rgba(195,148,255,0.44) 0%, rgba(155,108,250,0.22) 36%, transparent 62%)', filter: 'blur(18px)' }} />
            </div>
            <motion.button
              whileTap={{ scale: 0.985 }}
              onClick={() => setTopupOpen(true)}
              className="relative w-full text-left rounded-xl overflow-hidden p-5 flex items-center gap-4 text-white z-10"
              style={{
                background: 'rgba(109, 75, 255, 0.35)',
                backdropFilter: 'blur(40px) brightness(1.05)',
                WebkitBackdropFilter: 'blur(40px) brightness(1.05)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.55), inset 0 -1px 0 rgba(255, 255, 255, 0.05), 0 24px 64px rgba(80, 48, 200, 0.22)',
              }}
            >
              {/* Dark mode tint */}
              <div className="absolute inset-0 pointer-events-none hidden dark:block" style={{ background: 'rgba(22, 14, 52, 0.30)' }} />
              {/* Top edge reflection */}
              <div className="absolute inset-x-0 top-0 h-px pointer-events-none z-20"
                style={{ background: 'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.90) 35%, rgba(255,255,255,0.70) 65%, transparent 95%)' }} />
              {/* Highlight blob */}
              <div className="absolute -top-12 -left-12 w-40 h-40 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(220, 180, 255, 0.22) 0%, transparent 65%)' }} />

              <div className="relative shrink-0 w-12 h-12 rounded-xl bg-white/15 backdrop-blur-sm grid place-items-center text-white">
                <Wallet size={20} strokeWidth={2} />
              </div>
              <div className="relative flex-1 min-w-0">
                <p className="text-[12px] text-white/80 font-medium uppercase tracking-wider">Баланс</p>
                <p className="text-[24px] font-bold text-white leading-tight mt-0.5 tabular-nums">
                  {usage.balanceRub} <span className="text-[16px] font-semibold text-white/85">₽</span>
                </p>
              </div>
              <span className="relative shrink-0 inline-flex items-center justify-center text-[12px] font-semibold text-violet bg-white/90 px-3.5 py-1.5 rounded-full">
                Пополнить
              </span>
            </motion.button>
          </div>

          {/* VPN: активная подписка */}
          <FadeSwap
            swapKey={loading ? 'loading' : sub ? 'ready' : 'none'}
            duration={0.22}
          >
            {loading ? (
              <div className="mt-5 rounded-xl bg-bg-card overflow-hidden" aria-hidden>
                <div className="w-full flex items-center gap-4 px-4 py-4">
                  <Skeleton className="shrink-0 w-11 h-11 rounded-xl" />
                  <div className="flex-1 min-w-0 space-y-2">
                    <Skeleton className="h-4 w-2/5 rounded" />
                    <Skeleton className="h-3 w-3/5 rounded" />
                  </div>
                  <Skeleton className="shrink-0 w-4 h-4 rounded" />
                </div>
                <div className="px-4 pb-4 grid grid-cols-2 gap-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="rounded-lg bg-bg-elev p-3 space-y-2">
                      <Skeleton className="h-3 w-3/5 rounded" />
                      <Skeleton className="h-5 w-2/5 rounded" />
                      <Skeleton className="h-1.5 w-full rounded" />
                    </div>
                  ))}
                </div>
              </div>
            ) : sub ? (
              <motion.div
                className="mt-5 rounded-xl bg-bg-card overflow-hidden"
              >
                <button
                  onClick={() => navigate('/vpn')}
                  className="w-full flex items-center gap-4 px-4 py-4 active:bg-violet/5"
                >
                  <span className="shrink-0 w-11 h-11 rounded-xl bg-violet/10 grid place-items-center">
                    <img src="/logo.svg" alt="FLY" className="w-7 h-auto" />
                  </span>
                  <div className="flex-1 text-left min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[15px] font-semibold text-ink truncate">FLY VPN</p>
                      {sub.active && (
                        <span className="text-[10px] font-semibold text-success bg-success/15 px-2 py-0.5 rounded-full leading-none">
                          Активна
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] text-ink-muted mt-0.5 truncate">{sub.tariffName}</p>
                  </div>
                  <ChevronRight size={18} strokeWidth={2} className="text-ink-soft shrink-0" />
                </button>

                <div className="px-4 pb-4 grid grid-cols-2 gap-3">
                  {/* Дни */}
                  <div className="rounded-lg bg-bg-elev p-3">
                    <div className="flex items-center gap-1.5 text-ink-muted">
                      <Calendar size={13} strokeWidth={2} />
                      <p className="text-[11px] font-medium uppercase tracking-wider">Дней осталось</p>
                    </div>
                    <p className="mt-1 text-[20px] font-bold text-ink tabular-nums leading-none">
                      {sub.daysLeft}<span className="text-[12px] text-ink-muted ml-1 font-medium">/ {sub.daysTotal}</span>
                    </p>
                    <div className="mt-2 h-1.5 rounded-full bg-line-card overflow-hidden">
                      <div className="h-full bg-violet" style={{ width: `${100 - daysPercent}%` }} />
                    </div>
                  </div>
                  {/* ГБ */}
                  <div className="rounded-lg bg-bg-elev p-3">
                    <div className="flex items-center gap-1.5 text-ink-muted">
                      <Database size={13} strokeWidth={2} />
                      <p className="text-[11px] font-medium uppercase tracking-wider">Трафик</p>
                    </div>
                    <p className="mt-1 text-[20px] font-bold text-ink tabular-nums leading-none">
                      {sub.dataUsedGb.toFixed(1)}<span className="text-[12px] text-ink-muted ml-1 font-medium">/ {sub.dataLimitGb ?? '∞'} ГБ</span>
                    </p>
                    <div className="mt-2 h-1.5 rounded-full bg-line-card overflow-hidden">
                      <div className="h-full bg-violet" style={{ width: `${dataPercent}%` }} />
                    </div>
                  </div>
                  {/* Устройства */}
                  <div className="rounded-lg bg-bg-elev p-3">
                    <div className="flex items-center gap-1.5 text-ink-muted">
                      <Smartphone size={13} strokeWidth={2} />
                      <p className="text-[11px] font-medium uppercase tracking-wider">Устройства</p>
                    </div>
                    <p className="mt-1 text-[20px] font-bold text-ink tabular-nums leading-none">
                      {sub.devicesUsed}<span className="text-[12px] text-ink-muted ml-1 font-medium">/ {sub.devicesMax}</span>
                    </p>
                    <div className="mt-2 h-1.5 rounded-full bg-line-card overflow-hidden">
                      <div className="h-full bg-violet" style={{ width: `${(sub.devicesUsed / sub.devicesMax) * 100}%` }} />
                    </div>
                  </div>
                  {sub.cpRecurringActive ? (
                    <div className="rounded-lg bg-bg-elev p-3">
                      <div className="flex items-center gap-1.5 text-ink-muted">
                        <Wallet size={13} strokeWidth={2} />
                        <p className="text-[11px] font-medium uppercase tracking-wider">След. списание</p>
                      </div>
                      <p className="mt-1 text-[16px] font-bold text-ink leading-none">
                        {sub.nextBillingPrice != null ? `${sub.nextBillingPrice} ₽` : '—'}
                      </p>
                      <p className="mt-1 text-[11px] text-ink-muted">{sub.nextBilling}</p>
                    </div>
                  ) : (
                    <div className="rounded-lg bg-bg-elev p-3">
                      <div className="flex items-center gap-1.5 text-ink-muted">
                        <Wallet size={13} strokeWidth={2} />
                        <p className="text-[11px] font-medium uppercase tracking-wider">Действует до</p>
                      </div>
                      <p className="mt-1 text-[16px] font-bold text-ink leading-none">{sub.nextBilling}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              <div className="hidden" aria-hidden />
            )}
          </FadeSwap>

          {/* Сервисы */}
          <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
            Сервисы
          </p>

          <div className="mt-3 grid grid-cols-1 gap-3">
            <ServiceRow
              icon={Smartphone}
              title="eSIM"
              metricValue={usage.esimsOwned}
              metricLabel={usage.esimsOwned === 1 ? 'eSIM активна' : 'eSIM активны'}
              cta={usage.esimsOwned > 0 ? 'Управлять' : 'Купить'}
              onClick={() => navigate(usage.esimsOwned > 0 ? '/my-esims' : '/esim')}
            />
            <ServiceRow
              icon={CreditCardIcon}
              title="Зарубежные карты"
              metricValue={usage.cardsOwned}
              metricLabel={usage.cardsOwned === 1 ? 'карта' : 'карт'}
              cta={usage.cardsOwned > 0 ? 'Управлять' : 'Заказать'}
              onClick={() => navigate('/')}
            />
          </div>

          <p className="mt-6 px-2 text-[12px] text-ink-soft text-center leading-relaxed">
            Все ваши подписки и сервисы FLY собраны здесь. Управление, продление и история — в один тап.
          </p>
        </div>
      </Screen>

      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet onClose={() => setTopupOpen(false)} />
      </Sheet>
    </>
  );
}

function ServiceRow({ icon: Icon, title, metricValue, metricLabel, cta, onClick }) {
  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      onClick={onClick}
      className="w-full flex items-center gap-4 p-4 rounded-xl bg-bg-card text-left active:bg-violet/5"
    >
      <span className="shrink-0 w-11 h-11 rounded-xl bg-violet/10 text-violet grid place-items-center">
        <Icon size={20} strokeWidth={2} />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold text-ink truncate">{title}</p>
        <p className="text-[13px] text-ink-muted mt-0.5 truncate">
          <span className="font-semibold text-ink">{metricValue}</span>{' '}
          <span>{metricLabel}</span>
        </p>
      </div>
      <span className="shrink-0 inline-flex items-center justify-center text-[12px] font-semibold text-violet bg-violet/10 px-3.5 py-1.5 rounded-full">
        {cta}
      </span>
    </motion.button>
  );
}

export default Subscription;
