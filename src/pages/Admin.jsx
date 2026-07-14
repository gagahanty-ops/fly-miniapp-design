import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShoppingBag,
  Users,
  Package,
  Globe,
  Tag,
  FileText,
  Wallet,
  TrendingUp,
  TrendingDown,
  Shield,
  UserCog,
  Trophy,
  Settings,
  ChevronRight,
  Activity,
  AlertTriangle,
  Smartphone,
  Zap,
  Minus,
  CreditCard,
  Truck,
  MessageSquare,
  Megaphone,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { PeriodFilter } from '../components/admin/PeriodFilter';
import { cn } from '../lib/cn';
import {
  adminCheckAdmin,
  adminGetStats,
  adminGetServerStatus,
  adminGetDashboard,
} from '../api';

const SERVICE_ICON = {
  Smartphone,
  Shield,
  Zap,
  Wallet,
};

const TONE_CLASS = {
  violet: { bg: 'bg-violet/10', text: 'text-violet', bar: 'bg-violet' },
  success: { bg: 'bg-success/10', text: 'text-success', bar: 'bg-success' },
  warning: { bg: 'bg-warning/10', text: 'text-warning', bar: 'bg-warning' },
  info: { bg: 'bg-violet/10', text: 'text-violet', bar: 'bg-violet' },
};

function fmtRub(v) {
  if (v == null) return '—';
  const n = Number(v);
  if (Number.isNaN(n)) return '—';
  return n.toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + ' ₽';
}

function fmtNum(v) {
  if (v == null) return '0';
  return Number(v).toLocaleString('ru-RU');
}

function ServiceCard({ service }) {
  const Icon = SERVICE_ICON[service.icon] || Shield;
  const tone = TONE_CLASS[service.tone] || TONE_CLASS.violet;
  const delta = service.delta || {};
  const deltaAbs = delta.abs || 0;
  const deltaPct = delta.pct;
  const isUp = deltaAbs > 0.5;
  const isDown = deltaAbs < -0.5;
  const Arrow = isUp ? TrendingUp : isDown ? TrendingDown : Minus;
  const arrowClass = isUp ? 'text-success' : isDown ? 'text-error' : 'text-ink-soft';

  return (
    <div className="rounded-xl bg-bg-card border border-line-card p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'shrink-0 w-8 h-8 rounded-lg grid place-items-center',
              tone.bg,
              tone.text,
            )}
          >
            <Icon size={16} strokeWidth={2.2} />
          </span>
          <p className="text-[13px] font-semibold text-ink">{service.label}</p>
        </div>
        {deltaPct != null && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-full',
              isUp && 'bg-success/10',
              isDown && 'bg-error/10',
              !isUp && !isDown && 'bg-bg-elev',
            )}
          >
            <Arrow size={11} strokeWidth={2.5} className={arrowClass} />
            <span className={arrowClass}>
              {deltaPct > 0 ? '+' : ''}
              {deltaPct}%
            </span>
          </span>
        )}
      </div>

      <p className="mt-3 text-[22px] font-bold text-ink tabular-nums leading-none">
        {fmtRub(service.period_revenue)}
      </p>
      <p className="mt-1.5 text-[11px] text-ink-muted">
        {fmtNum(service.period_count)} {pluralize(service.period_count, ['операция', 'операции', 'операций'])} ·{' '}
        {fmtNum(service.period_users)} {pluralize(service.period_users, ['юзер', 'юзера', 'юзеров'])}
      </p>

      <div className="mt-3 pt-3 border-t border-line-card flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-wide font-semibold text-ink-soft">Всего</p>
          <p className="text-[13px] font-semibold text-ink-muted tabular-nums">
            {fmtRub(service.alltime_revenue)}
          </p>
        </div>
        {service.active_subscriptions != null && (
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wide font-semibold text-ink-soft">Подписок</p>
            <p className="text-[13px] font-semibold text-success tabular-nums">
              {fmtNum(service.active_subscriptions)}
            </p>
          </div>
        )}
        {service.period_margin != null && (
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wide font-semibold text-ink-soft">Маржа</p>
            <p className="text-[13px] font-semibold text-success tabular-nums">
              {fmtRub(service.period_margin)}
            </p>
          </div>
        )}
      </div>

      {Array.isArray(service.gateways) && service.gateways.length > 0 && (
        <div className="mt-3 pt-3 border-t border-line-card">
          <p className="text-[10px] uppercase tracking-wide font-semibold text-ink-soft mb-1.5">
            По платёжкам
          </p>
          <div className="space-y-1">
            {service.gateways.map((g) => (
              <div key={g.label} className="flex items-center justify-between text-[12px]">
                <span className="text-ink-muted">{g.label}</span>
                <span className="tabular-nums font-semibold text-ink">{fmtRub(g.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function pluralize(n, [one, few, many]) {
  const abs = Math.abs(Number(n) || 0);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

function StackedBarChart({ data }) {
  if (!data || data.length === 0) return null;
  const max = Math.max(
    1,
    ...data.map((d) => (d.esim || 0) + (d.vpn || 0) + (d.cards || 0) + (d.topup || 0)),
  );
  return (
    <div className="rounded-xl bg-bg-card border border-line-card p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[12px] font-semibold text-ink">Выручка по сервисам</p>
        <div className="flex items-center gap-2 text-[10px]">
          <Legend color="bg-violet" label="eSIM" />
          <Legend color="bg-success" label="VPN" />
          <Legend color="bg-warning" label="Карты" />
        </div>
      </div>
      <div className="flex items-end gap-[2px] h-20">
        {data.map((d, i) => {
          const sum = (d.esim || 0) + (d.vpn || 0) + (d.cards || 0);
          const totalH = (sum / max) * 76;
          return (
            <div key={i} className="flex-1 flex flex-col justify-end" title={`${d.date}: ${fmtRub(sum)}`}>
              {totalH > 0 && (
                <div className="w-full flex flex-col gap-[1px] rounded-sm overflow-hidden" style={{ height: `${Math.max(2, totalH)}px` }}>
                  {d.esim > 0 && <div className="w-full bg-violet" style={{ flex: d.esim }} />}
                  {d.vpn > 0 && <div className="w-full bg-success" style={{ flex: d.vpn }} />}
                  {d.cards > 0 && <div className="w-full bg-warning" style={{ flex: d.cards }} />}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-ink-soft tabular-nums">
        <span>{data[0]?.date?.slice(5)}</span>
        <span>{data[data.length - 1]?.date?.slice(5)}</span>
      </div>
    </div>
  );
}

function Legend({ color, label }) {
  return (
    <span className="inline-flex items-center gap-1 text-ink-muted">
      <span className={cn('w-2 h-2 rounded-sm', color)} />
      {label}
    </span>
  );
}

const GROUP_META = {
  'Финансы': { Icon: TrendingUp, tone: 'text-violet bg-violet/10' },
  'Выплаты': { Icon: Wallet, tone: 'text-violet bg-violet/10' },
  'eSIM': { Icon: Smartphone, tone: 'text-violet bg-violet/10' },
  'VPN': { Icon: Shield, tone: 'text-success bg-success/10' },
  'Карты': { Icon: CreditCard, tone: 'text-warning bg-warning/10' },
  'Юзеры': { Icon: Users, tone: 'text-violet bg-violet/10' },
  'Маркетинг': { Icon: Megaphone, tone: 'text-warning bg-warning/10' },
  'Команда': { Icon: UserCog, tone: 'text-ink-muted bg-bg-alt' },
  'Инструменты': { Icon: Settings, tone: 'text-ink-muted bg-bg-alt' },
};

function MenuGroup({ title, items, navigate }) {
  if (items.length === 0) return null;
  const meta = GROUP_META[title];
  const GroupIcon = meta?.Icon;
  return (
    <div className="mt-5">
      <div className="flex items-center gap-2 ml-1 mb-2">
        {GroupIcon && (
          <span className={cn('shrink-0 w-5 h-5 rounded-md grid place-items-center', meta.tone)}>
            <GroupIcon size={12} strokeWidth={2.4} />
          </span>
        )}
        <p className="text-[12px] font-semibold text-ink-muted uppercase tracking-wider">
          {title}
        </p>
      </div>
      <div className="rounded-xl bg-bg-card overflow-hidden border border-line-card divide-y divide-line-card">
        {items.map((item) => (
          <button
            key={item.key}
            onClick={() => navigate(item.path)}
            className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5 transition-colors"
          >
            <span className="shrink-0 w-9 h-9 rounded-full bg-violet/10 text-violet grid place-items-center">
              {item.icon}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-semibold text-ink leading-tight truncate">
                {item.title}
              </p>
              <p className="text-[11.5px] text-ink-muted truncate mt-0.5">{item.sub}</p>
            </div>
            {item.badge != null && item.badge > 0 && (
              <span className="shrink-0 text-[10px] font-bold bg-warning text-white px-1.5 py-0.5 rounded-full tabular-nums">
                {item.badge}
              </span>
            )}
            <ChevronRight size={16} strokeWidth={2} className="shrink-0 text-ink-soft" />
          </button>
        ))}
      </div>
    </div>
  );
}

const SERVICE_TABS = [
  { key: 'all', label: 'Все', icon: Activity },
  { key: 'esim', label: 'eSIM', icon: Smartphone },
  { key: 'vpn', label: 'VPN', icon: Shield },
  { key: 'cards', label: 'Карты', icon: CreditCard },
];

function ServiceTabs({ value, onChange }) {
  return (
    <div className="mt-5 grid grid-cols-4 gap-1 p-1 rounded-xl bg-bg-card border border-line-card">
      {SERVICE_TABS.map((t) => {
        const Icon = t.icon;
        const active = value === t.key;
        return (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
            className={cn(
              'flex items-center justify-center gap-1.5 h-9 rounded-lg text-[12px] font-semibold transition-all',
              active ? 'bg-violet text-white shadow-fly-sm' : 'text-ink-muted active:bg-violet/5',
            )}
          >
            <Icon size={13} strokeWidth={2.2} />
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

function Admin() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [server, setServer] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [isSuper, setIsSuper] = useState(false);
  const [shellLoading, setShellLoading] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [period, setPeriod] = useState({ days: 30 });
  const [periodLoading, setPeriodLoading] = useState(false);
  const [serviceTab, setServiceTab] = useState('all');

  useEffect(() => {
    adminCheckAdmin()
      .then((r) => {
        if (r?.is_super === true) setIsSuper(true);
      })
      .catch(() => {});

    Promise.all([
      adminGetStats().catch(() => null),
      adminGetServerStatus().catch(() => null),
    ]).then(([s, ss]) => {
      setIsSuper(s?.is_super === true);
      setStats(s);
      setServer(ss);
      setShellLoading(false);
    });

    setDashboardLoading(true);
    adminGetDashboard(period)
      .then((d) => {
        setDashboard(d);
        if (d?.is_super === true) setIsSuper(true);
      })
      .catch(() => {})
      .finally(() => setDashboardLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refetch dashboard when period changes (skip initial mount where it's already loaded above)
  const initialRef = React.useRef(true);
  useEffect(() => {
    if (initialRef.current) {
      initialRef.current = false;
      return;
    }
    setPeriodLoading(true);
    adminGetDashboard(period)
      .then(setDashboard)
      .catch(() => {})
      .finally(() => setPeriodLoading(false));
  }, [period]);

  const services = dashboard?.services || [];
  const totals = dashboard?.totals || {};
  const selectedService = useMemo(
    () => services.find((s) => s.key === serviceTab) || null,
    [services, serviceTab],
  );
  const periodRevenue = useMemo(() => {
    if (serviceTab === 'all') {
      return services.reduce((sum, s) => sum + (s.period_revenue || 0), 0);
    }
    return selectedService?.period_revenue || 0;
  }, [services, serviceTab, selectedService]);
  const periodCount = useMemo(() => {
    if (serviceTab === 'all') {
      return services.reduce((sum, s) => sum + (s.period_count || 0), 0);
    }
    return selectedService?.period_count || 0;
  }, [services, serviceTab, selectedService]);
  const periodUsers = useMemo(() => {
    if (serviceTab === 'all') return totals.total_users || 0;
    return selectedService?.period_users || 0;
  }, [services, serviceTab, totals, selectedService]);

  const periodLabel = useMemo(() => {
    if (period.from && period.to) return `${period.from} → ${period.to}`;
    const d = period.days || 30;
    if (d === 7) return '7 дней';
    if (d === 30) return '30 дней';
    if (d === 90) return '90 дней';
    if (d === 365) return 'год';
    return `${d} дн.`;
  }, [period]);

  const menuGroups = useMemo(() => {
    const pendingPayouts = totals.pending_payouts_count || 0;
    return [
      {
        title: 'Юзеры',
        items: [
          {
            key: 'users',
            icon: <Users size={16} strokeWidth={2} />,
            title: 'Пользователи',
            sub: `${fmtNum(stats?.total_users || 0)} всего · +${fmtNum(totals.new_users_period || 0)} за 30 дней`,
            path: '/admin/users',
          },
          isSuper && {
            key: 'users-analytics',
            icon: <Activity size={16} strokeWidth={2} />,
            title: 'Аналитика пользователей',
            sub: 'Активации, продления, триал → платёж',
            path: '/admin/users-analytics',
          },
          {
            key: 'referrals',
            icon: <Trophy size={16} strokeWidth={2} />,
            title: 'Рефералы · топ',
            sub: 'Кто кого пригласил, рейтинг',
            path: '/admin/referrals',
          },
        ].filter(Boolean),
      },
      {
        title: isSuper ? 'Финансы' : 'Выплаты',
        items: [
          isSuper && {
            key: 'finance',
            icon: <TrendingUp size={16} strokeWidth={2} />,
            title: 'Финансы и аналитика',
            sub: 'Графики, способы оплат, маржа',
            path: '/admin/finance',
          },
          {
            key: 'withdrawals',
            icon: <Wallet size={16} strokeWidth={2} />,
            title: 'Заявки на вывод',
            sub: 'Реферальные выплаты',
            path: '/admin/withdrawals',
            badge: pendingPayouts,
          },
        ].filter(Boolean),
      },
      {
        title: 'eSIM',
        items: [
          {
            key: 'orders',
            icon: <ShoppingBag size={16} strokeWidth={2} />,
            title: 'Заказы',
            sub: `${fmtNum(stats?.total_orders || 0)} всего · ${fmtNum(stats?.pending_orders || 0)} в ожидании`,
            path: '/admin/orders',
            badge: stats?.pending_orders || 0,
          },
          {
            key: 'stuck',
            icon: <AlertTriangle size={16} strokeWidth={2} />,
            title: 'Зависшие',
            sub: 'Оплачены, но не выдан eSIM',
            path: '/admin/stuck-orders',
          },
          {
            key: 'plans',
            icon: <Package size={16} strokeWidth={2} />,
            title: 'Тарифы',
            sub: `${fmtNum(stats?.total_plans || 0)} тарифов`,
            path: '/admin/plans',
          },
          {
            key: 'countries',
            icon: <Globe size={16} strokeWidth={2} />,
            title: 'Страны',
            sub: `${fmtNum(stats?.total_countries || 0)} стран`,
            path: '/admin/countries',
          },
          isSuper && {
            key: 'esim-provider',
            icon: <Smartphone size={16} strokeWidth={2} />,
            title: 'Провайдер eSIM',
            sub: 'Остаток на балансе личного кабинета',
            path: '/admin/providers',
          },
        ].filter(Boolean),
      },
      {
        title: 'VPN',
        items: [
          {
            key: 'vpn',
            icon: <Shield size={16} strokeWidth={2} />,
            title: 'Подписки',
            sub: `${fmtNum(totals.active_vpn_subs || 0)} активных · промо, выплаты`,
            path: '/admin/vpn',
          },
        ].filter(Boolean),
      },
      {
        title: 'Карты',
        items: [
          {
            key: 'cards',
            icon: <CreditCard size={16} strokeWidth={2} />,
            title: 'Все карты',
            sub: 'Список, выпуск, баланс, KYC, подарки',
            path: '/admin/cards',
          },
          {
            key: 'physical-cards',
            icon: <Truck size={16} strokeWidth={2} />,
            title: 'Физический пластик',
            sub: 'Заявки на доставку, смена статуса',
            path: '/admin/physical-cards',
          },
          {
            key: 'cards-topup-rate',
            icon: <TrendingUp size={16} strokeWidth={2} />,
            title: 'Управление курсами',
            sub: 'Курс ₽/$ для пополнения карт',
            path: '/admin/cards/topup-rate',
          },
          isSuper && {
            key: 'cards-provider',
            icon: <CreditCard size={16} strokeWidth={2} />,
            title: 'Провайдер карт',
            sub: 'Остаток на балансе личного кабинета',
            path: '/admin/providers',
          },
        ].filter(Boolean),
      },
      {
        title: 'Маркетинг',
        items: [
          {
            key: 'promos',
            icon: <Tag size={16} strokeWidth={2} />,
            title: 'Промокоды',
            sub: 'Управление скидками',
            path: '/admin/promos',
          },
          {
            key: 'campaigns',
            icon: <Megaphone size={16} strokeWidth={2} />,
            title: 'Рекламные кампании',
            sub: 'UTM-метки, награды, статистика',
            path: '/admin/campaigns',
          },
          {
            key: 'reviews',
            icon: <MessageSquare size={16} strokeWidth={2} />,
            title: 'Отзывы',
            sub: 'Модерация · публикация',
            path: '/admin/reviews',
          },
        ].filter(Boolean),
      },
      {
        title: 'Команда',
        items: [
          isSuper && {
            key: 'staff',
            icon: <UserCog size={16} strokeWidth={2} />,
            title: 'Админы и модераторы',
            sub: 'Назначить · сменить роль',
            path: '/admin/staff',
          },
        ].filter(Boolean),
      },
      {
        title: 'Инструменты',
        items: [
          {
            key: 'tools',
            icon: <Settings size={16} strokeWidth={2} />,
            title: 'Инструменты',
            sub: 'Синхронизация, рассылка, бэкап',
            path: '/admin/tools',
          },
          {
            key: 'logs',
            icon: <FileText size={16} strokeWidth={2} />,
            title: 'Аудит-логи',
            sub: 'Действия админов',
            path: '/admin/logs',
          },
        ].filter(Boolean),
      },
    ];
  }, [isSuper, stats, totals]);

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => navigate('/')} />
      <div className="px-safe pt-2 pb-8">
        <h1 className="text-[24px] font-bold text-ink tracking-tight">Админ-панель</h1>
        {isSuper && (
          <p className="mt-1 text-[14px] text-ink-muted">
            {dashboardLoading
              ? 'Загрузка метрик…'
              : `${fmtNum(totals.total_users || 0)} юзеров · ${fmtRub(periodRevenue)} за ${periodLabel}`}
          </p>
        )}
        {!isSuper && (
          <p className="mt-1 text-[14px] text-ink-muted">Модерация заявок и пользователей</p>
        )}

        {isSuper && (
          dashboardLoading ? (
            <div className="mt-5 grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[140px] rounded-xl" />
              ))}
            </div>
          ) : (
            <>
              <ServiceTabs value={serviceTab} onChange={setServiceTab} />

              <motion.div
                key={serviceTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="mt-3 relative overflow-hidden rounded-xl bg-gradient-to-br from-violet to-violet-deep text-white p-5 shadow-fly-md"
              >
                <span
                  aria-hidden
                  className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 pointer-events-none"
                />
                <div className="relative flex items-center gap-2 text-[11px] text-white/70 font-medium">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
                  </span>
                  {`Онлайн · сегодня ${fmtRub(server?.revenue_today || 0)}`}
                </div>
                <div className="relative mt-3">
                  <p className="text-[11px] uppercase tracking-wide text-white/65 font-semibold">
                    {serviceTab === 'all' ? 'Выручка' : `${SERVICE_TABS.find((t) => t.key === serviceTab)?.label} · выручка`} · {periodLabel}
                  </p>
                  <p className="mt-1 text-[30px] font-extrabold tracking-tight leading-none tabular-nums">
                    {fmtRub(periodRevenue)}
                  </p>
                </div>
                <div className="relative mt-4 grid grid-cols-3 gap-3">
                  {serviceTab === 'all' ? (
                    <>
                      <HeroMetric label="Юзеров" value={fmtNum(totals.total_users || 0)} />
                      <HeroMetric label="VPN подписок" value={fmtNum(totals.active_vpn_subs || 0)} />
                      <HeroMetric label="Балансы" value={fmtRub(totals.balance_held || 0)} />
                    </>
                  ) : (
                    <>
                      <HeroMetric label="Операций" value={fmtNum(periodCount)} />
                      <HeroMetric label="Юзеров" value={fmtNum(periodUsers)} />
                      {serviceTab === 'vpn' ? (
                        <HeroMetric
                          label="Активных подписок"
                          value={fmtNum(selectedService?.active_subscriptions || 0)}
                        />
                      ) : serviceTab === 'esim' && selectedService?.period_margin != null ? (
                        <HeroMetric
                          label="Маржа"
                          value={fmtRub(selectedService.period_margin)}
                        />
                      ) : (
                        <HeroMetric
                          label="Всего"
                          value={fmtRub(selectedService?.alltime_revenue || 0)}
                        />
                      )}
                    </>
                  )}
                </div>
              </motion.div>

              <PeriodFilter value={period} onChange={setPeriod} />

              {serviceTab === 'all' && services.length > 0 && (
                <>
                  <div className="mt-5 mb-2 flex items-center justify-between">
                    <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
                      По сервисам · {periodLabel}
                    </p>
                    {periodLoading && (
                      <span className="text-[10px] text-ink-soft animate-pulse">обновление…</span>
                    )}
                  </div>
                  <div className={cn('grid grid-cols-2 gap-3 transition-opacity', periodLoading && 'opacity-60')}>
                    {services.map((s) => (
                      <ServiceCard key={s.key} service={s} />
                    ))}
                  </div>
                </>
              )}

              {serviceTab !== 'all' && selectedService && (
                <div className={cn('mt-5 transition-opacity', periodLoading && 'opacity-60')}>
                  <ServiceCard service={selectedService} />
                </div>
              )}

              {serviceTab === 'all' && dashboard?.daily && dashboard.daily.length > 0 && (
                <div className="mt-4">
                  <StackedBarChart data={dashboard.daily} />
                </div>
              )}

              <div className="mt-4 grid grid-cols-3 gap-3">
                <StatTile
                  icon={<Activity size={14} strokeWidth={2} />}
                  label="Сегодня"
                  value={fmtNum(server?.orders_today || 0)}
                  accent="success"
                />
                <StatTile
                  icon={<AlertTriangle size={14} strokeWidth={2} />}
                  label="Ошибок"
                  value={fmtNum(server?.errors_24h || 0)}
                  accent={server?.errors_24h > 0 ? 'warning' : undefined}
                />
                <StatTile
                  icon={<Wallet size={14} strokeWidth={2} />}
                  label="К выплате"
                  value={fmtNum(totals.pending_payouts_count || 0)}
                  accent={totals.pending_payouts_count > 0 ? 'warning' : undefined}
                />
              </div>
            </>
          )
        )}

        {shellLoading ? (
          <div className="mt-6 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        ) : (
          menuGroups.map((g) => (
            <MenuGroup key={g.title} title={g.title} items={g.items} navigate={navigate} />
          ))
        )}
      </div>
    </Screen>
  );
}

function HeroMetric({ label, value }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-white/55 font-semibold">
        {label}
      </div>
      <div className="text-[14px] font-bold text-white mt-0.5 tabular-nums">{value}</div>
    </div>
  );
}

function StatTile({ icon, label, value, accent }) {
  const color =
    accent === 'success' ? 'text-success'
      : accent === 'warning' ? 'text-warning'
        : 'text-ink';
  return (
    <div className="rounded-xl bg-bg-card p-3 border border-line-card">
      <div className="flex items-center gap-1.5 text-ink-soft">
        <span className="text-violet">{icon}</span>
        <p className="text-[10px] uppercase tracking-wide font-semibold">{label}</p>
      </div>
      <p className={cn('mt-1 text-[18px] font-bold leading-tight tabular-nums', color)}>
        {value}
      </p>
    </div>
  );
}

export default Admin;
