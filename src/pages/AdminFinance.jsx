import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ShoppingBag,
  CreditCard,
  Globe2,
  Users,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Layers,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Section } from '../components/ui/Section';
import { Skeleton } from '../components/ui/Skeleton';
import { cn } from '../lib/cn';
import { adminGetFinance, adminGetDashboard, vpnAdminStatsExtended } from '../api';
import { Smartphone, Shield } from 'lucide-react';
import { PeriodFilter } from '../components/admin/PeriodFilter';
import { tg } from '../lib/tg';

const SERVICE_META = {
  esim:  { label: 'eSIM',         Icon: Smartphone, color: 'rgb(109, 85, 255)',  bg: 'bg-violet/10',  text: 'text-violet' },
  vpn:   { label: 'VPN',          Icon: Shield,     color: 'rgb(63, 211, 122)',  bg: 'bg-success/10', text: 'text-success' },
  cards: { label: 'Карты',        Icon: CreditCard, color: 'rgb(255, 181, 70)',  bg: 'bg-warning/10', text: 'text-warning' },
  topup: { label: 'Пополнения',   Icon: Wallet,     color: 'rgb(154, 160, 166)', bg: 'bg-bg-elev',    text: 'text-ink-muted' },
};

const MC = { sbp: '63 211 122', card: '59 130 246', crypto: '255 181 70', balance: '109 85 255', unknown: '154 160 166' };
const ML = { sbp: 'СБП', card: 'Карта', crypto: 'Крипто', balance: 'Баланс', unknown: 'Другое' };
const MN = ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
const AVATAR_COLORS = ['#7c5cff', '#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#a78bfa'];

function fmtRub(n) { return n == null ? '0 ₽' : `${Math.round(n).toLocaleString('ru-RU')} ₽`; }
function fmtK(n) {
  if (n >= 1000000) return `${(n/1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n/1000).toFixed(1)}K`;
  return String(Math.round(n));
}
function pct(c, p) {
  if (!p) return c > 0 ? 100 : 0;
  return Math.round(((c - p) / p) * 100);
}
function pctStr(v) { return v > 0 ? `+${v}%` : `${v}%`; }
function periodLabel(period) {
  if (period?.from && period?.to) return `${period.from} → ${period.to}`;
  const d = period?.days || 30;
  if (d === 1) return 'сегодня';
  if (d === 7) return '7 дней';
  if (d === 30) return '30 дней';
  if (d === 90) return '90 дней';
  if (d === 365) return 'год';
  return `${d} дн.`;
}
function timeAgo(iso) {
  if (!iso) return '';
  const d = (Date.now() - new Date(iso).getTime()) / 1000;
  if (d < 60) return 'только что';
  if (d < 3600) return `${Math.floor(d/60)} мин`;
  if (d < 86400) return `${Math.floor(d/3600)} ч`;
  return `${Math.floor(d/86400)} дн`;
}

/* ── Animated counter ── */
function Anim({ value, format = fmtRub }) {
  const ref = useRef(null);
  const prev = useRef(0);
  useEffect(() => {
    const from = prev.current, to = value || 0;
    if (from === to) { if (ref.current) ref.current.textContent = format(to); return; }
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / 600, 1);
      const e = 1 - Math.pow(1 - p, 3);
      if (ref.current) ref.current.textContent = format(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    prev.current = to;
  }, [value, format]);
  return <span ref={ref}>{format(value || 0)}</span>;
}

/* ── SVG area chart with smooth curves ── */
function AreaChart({ data, dataKey = 'revenue', height = 130, color = '#7c5cff', onSelect, selected }) {
  const w = 320, h = height, padT = 16, padB = 24, padL = 0, padR = 0;
  const values = data.map(d => d[dataKey]);
  const max = Math.max(...values, 1);
  const chartH = h - padT - padB;
  const chartW = w - padL - padR;
  const stepX = chartW / Math.max(data.length - 1, 1);

  const points = values.map((v, i) => ({
    x: padL + i * stepX,
    y: padT + chartH - (v / max) * chartH,
  }));

  const linePath = useMemo(() => {
    if (points.length < 2) return '';
    let d = `M${points[0].x},${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(i - 1, 0)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(i + 2, points.length - 1)];
      const tension = 0.3;
      const cp1x = p1.x + (p2.x - p0.x) * tension;
      const cp1y = p1.y + (p2.y - p0.y) * tension;
      const cp2x = p2.x - (p3.x - p1.x) * tension;
      const cp2y = p2.y - (p3.y - p1.y) * tension;
      d += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
    }
    return d;
  }, [points]);

  const areaPath = linePath ? `${linePath} L${points[points.length-1].x},${h - padB} L${points[0].x},${h - padB} Z` : '';
  const gradId = `areaFill-${dataKey}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map(f => (
        <line key={f} x1={padL} y1={padT + chartH * (1-f)} x2={w - padR} y2={padT + chartH * (1-f)}
          stroke="currentColor" strokeWidth="0.5" strokeDasharray="3,3" className="text-line-card" />
      ))}
      {[0, 0.5, 1].map(f => (
        <text key={f} x={padL + 2} y={padT + chartH * (1-f) - 3} fontSize="8" fill="currentColor" className="text-ink-soft" fontWeight="600">
          {dataKey === 'revenue' ? fmtK(max * f) : Math.round(max * f)}
        </text>
      ))}
      {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
      {linePath && <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />}
      {points.map((p, i) => (
        <g key={i} onClick={() => onSelect?.(selected === i ? null : i)} style={{ cursor: 'pointer' }}>
          <rect x={p.x - stepX/2} y={0} width={stepX} height={h} fill="transparent" />
          {selected === i && <>
            <line x1={p.x} y1={padT} x2={p.x} y2={h - padB} stroke={color} strokeWidth="0.7" strokeDasharray="2,2" />
            <circle cx={p.x} cy={p.y} r="5" fill={color} stroke="#fff" strokeWidth="2" />
          </>}
          {selected !== i && values[i] > 0 && <circle cx={p.x} cy={p.y} r="2" fill={color} opacity="0.5" />}
        </g>
      ))}
      {data.map((d, i) => {
        const show = data.length <= 10 || i % 5 === 0 || i === data.length - 1;
        if (!show) return null;
        const dayNum = d.date.split('-')[2];
        return <text key={i} x={points[i].x} y={h - 6} textAnchor="middle" fontSize="8" fill="currentColor" className="text-ink-soft" fontWeight="500">{dayNum}</text>;
      })}
    </svg>
  );
}

/* ── Donut ── */
function Donut({ items, size = 96, label }) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  const r = 34, circ = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" className="text-line-card" strokeWidth="14" />
      {items.map((item, i) => {
        const p = item.value / total;
        const dash = circ * p;
        const gap = items.length > 1 ? 2 : 0;
        const o = offset; offset += dash + gap;
        return <circle key={i} cx="50" cy="50" r={r} fill="none" stroke={item.color} strokeWidth="14"
          strokeDasharray={`${Math.max(dash - gap, 0)} ${circ - Math.max(dash - gap, 0)}`} strokeDashoffset={-o}
          strokeLinecap="round"
          style={{ transform: 'rotate(-90deg)', transformOrigin: 'center' }} />;
      })}
      {label && (
        <text x="50" y="50" textAnchor="middle" dy="0.35em" fill="currentColor" className="text-ink" fontSize="14" fontWeight="800">
          {label}
        </text>
      )}
    </svg>
  );
}

/* ── Monthly bars ── */
function MonthlyChart({ months }) {
  const maxRev = Math.max(...months.map(m => m.revenue), 1);
  const w = 320, h = 120, padT = 14, padB = 38;
  const chartH = h - padT - padB;
  const barW = (w - 20) / months.length;
  const gap = 8;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <defs>
        <linearGradient id="mBarCur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a693ff" />
          <stop offset="100%" stopColor="#6d4bff" />
        </linearGradient>
        <linearGradient id="mBarOld" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(166,147,255,0.35)" />
          <stop offset="100%" stopColor="rgba(166,147,255,0.15)" />
        </linearGradient>
      </defs>
      {months.map((m, i) => {
        const bh = Math.max((m.revenue / maxRev) * chartH, 4);
        const x = 10 + i * barW + gap / 2;
        const bw = barW - gap;
        const y = padT + chartH - bh;
        const isCur = i === months.length - 1;
        const parts = m.month.split('-');
        return (
          <g key={m.month}>
            <rect x={x} y={y} width={bw} height={bh} rx="6" fill={isCur ? 'url(#mBarCur)' : 'url(#mBarOld)'} />
            <text x={x + bw/2} y={y - 4} textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor" className="text-ink">
              {fmtK(m.revenue)}
            </text>
            <text x={x + bw/2} y={h - padB + 14} textAnchor="middle" fontSize="10" fontWeight="600"
              fill="currentColor" className={isCur ? 'text-violet' : 'text-ink-soft'}>{MN[parseInt(parts[1], 10) - 1]}</text>
            <text x={x + bw/2} y={h - padB + 26} textAnchor="middle" fontSize="8" fill="currentColor" className="text-ink-soft">
              {m.orders} зак.
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function DeltaPill({ value }) {
  const up = value > 0, down = value < 0;
  return (
    <span className={cn(
      'inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold',
      up ? 'bg-success/15 text-success' : down ? 'bg-error/15 text-error' : 'bg-white/10 text-white/70'
    )}>
      {up ? <ArrowUpRight size={11} strokeWidth={2.5} /> : down ? <ArrowDownRight size={11} strokeWidth={2.5} /> : <Minus size={11} strokeWidth={2.5} />}
      {pctStr(value)}
    </span>
  );
}

function DeltaInline({ value }) {
  const up = value > 0, down = value < 0;
  return (
    <span className={cn(
      'inline-flex items-center gap-0.5 text-[12px] font-semibold',
      up ? 'text-success' : down ? 'text-error' : 'text-ink-soft'
    )}>
      {up ? <TrendingUp size={12} strokeWidth={2.5} /> : down ? <TrendingDown size={12} strokeWidth={2.5} /> : null}
      {pctStr(value)}
    </span>
  );
}

export default function AdminFinance() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [extended, setExtended] = useState(null);
  const [financeLoading, setFinanceLoading] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [period, setPeriod] = useState({ days: 30 });
  const [periodLoading, setPeriodLoading] = useState(false);

  useEffect(() => {
    adminGetFinance()
      .then(setData)
      .catch(() => null)
      .finally(() => setFinanceLoading(false));

    setDashboardLoading(true);
    adminGetDashboard(period)
      .then(setDashboard)
      .catch(() => null)
      .finally(() => setDashboardLoading(false));

    vpnAdminStatsExtended()
      .then(setExtended)
      .catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initialRef = useRef(true);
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

  if (financeLoading) {
    return (
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => navigate('/admin')} />
        <div className="px-safe pt-2 pb-8">
          <Skeleton className="h-7 w-32 rounded-md" />
          <Skeleton className="mt-4 h-[160px] rounded-xl" />
          <div className="mt-3 grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[88px] rounded-xl" />
            ))}
          </div>
          <Skeleton className="mt-4 h-[180px] rounded-xl" />
        </div>
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => navigate('/admin')} />
        <div className="px-safe pt-2 pb-8">
          <h1 className="text-[24px] font-bold text-ink tracking-tight">Финансы</h1>
          <div className="mt-6 rounded-xl bg-bg-card border border-line-card p-6 text-center text-ink-muted text-[13px]">
            Не удалось загрузить данные
          </div>
        </div>
      </Screen>
    );
  }

  const { totals } = data;
  const kassa = totals?.kassa;

  // ── Cross-service hero: касса (CP + Lava + Platega) = сумма шлюзов ──
  const services = dashboard?.services || [];
  const periodRevenue = kassa?.total ?? services.reduce((s, x) => s + (x.period_revenue || 0), 0);
  const periodCount = kassa?.count ?? services.reduce((s, x) => s + (x.period_count || 0), 0);
  const periodPrevRevenue = services.reduce((s, x) => {
    const prev = (x.period_revenue || 0) - (x.delta?.abs || 0);
    return s + prev;
  }, 0);
  const periodDelta = pct(periodRevenue, periodPrevRevenue);
  const periodLabelStr = periodLabel(period);

  // ── Hero-плитки: разбивка периода по сервисам (включая пополнения) ──
  const heroServices = services.filter((s) => (s.period_revenue || 0) > 0 || s.key === 'vpn' || s.key === 'esim');

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => navigate('/admin')} />

      <div className="px-safe pt-2 pb-8">
        <h1 className="text-[24px] font-bold text-ink tracking-tight">Финансы</h1>
        <p className="mt-1 text-[14px] text-ink-muted">Сводно по сервисам, депозиты и балансы</p>

        {/* Cross-service hero */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="mt-5 relative overflow-hidden rounded-xl bg-gradient-to-br from-violet to-violet-deep text-white p-5 shadow-fly-md"
        >
          <span aria-hidden className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 pointer-events-none" />
          <span aria-hidden className="absolute -bottom-16 -left-10 w-44 h-44 rounded-full bg-white/5 pointer-events-none" />

          <div className="relative flex items-center justify-between">
            <p className="text-[11px] uppercase tracking-wider text-white/70 font-semibold">
              Касса · {periodLabelStr}
            </p>
            {periodPrevRevenue > 0 && <DeltaPill value={periodDelta} />}
          </div>
          <p className="relative mt-1 text-[34px] font-bold leading-none tabular-nums tracking-tight">
            <Anim value={periodRevenue} />
          </p>
          <p className="relative mt-1 text-[12px] text-white/65">
            {periodCount} платежей
            {kassa ? ` · CP ${fmtK(kassa.cloudpayments)} · Lava ${fmtK(kassa.lava)}` : ''}
          </p>

          <div className="relative mt-4 grid grid-cols-3 gap-3">
            {heroServices.map((s) => (
              <HeroCell
                key={s.key}
                label={SERVICE_META[s.key]?.label || s.key}
                value={fmtK(s.period_revenue || 0)}
              />
            ))}
          </div>
        </motion.div>

        {/* По сервисам */}
        <PeriodFilter value={period} onChange={setPeriod} />
        {dashboardLoading ? (
          <div className="mt-5 space-y-3">
            <Skeleton className="h-[200px] rounded-xl" />
            <Skeleton className="h-[120px] rounded-xl" />
          </div>
        ) : dashboard?.services ? (
          <div className={cn('transition-opacity', periodLoading && 'opacity-60')}>
            <ServiceBreakdown
              services={dashboard.services}
              daily={dashboard.daily || []}
              period={period}
              esimFinance={data}
            />
          </div>
        ) : null}

        {/* Cross-service micro-tiles */}
        <div className="mt-3 grid grid-cols-3 gap-3">
          <MicroTile label="Депозиты FLY" value={fmtK(totals.total_deposited)} sub="всего" />
          <MicroTile label="На балансах" value={fmtK(totals.balance_held)} sub={`${totals.users_with_balance || 0} юз.`} />
          <MicroTile label="Возвраты" value={fmtRub(totals.refunds)} />
        </div>

        {extended && (
          <Section title="Воронка и реферальный топ" className="mt-5 px-0">
            <div className="rounded-xl bg-bg-card border border-line-card p-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <FunnelStat label="Бот /start · 7д" value={extended.funnel?.bot_starts_7d || 0} />
                <FunnelStat label="Бот /start · 30д" value={extended.funnel?.bot_starts_30d || 0} />
                <FunnelStat label="Новые юзеры · 7д" value={extended.funnel?.new_users_7d || 0} />
                <FunnelStat label="Новые юзеры · 30д" value={extended.funnel?.new_users_30d || 0} />
                <FunnelStat label="Использовали триал" value={extended.funnel?.trials_used_total || 0} />
                <FunnelStat label="Платящие юзеры · всего" value={extended.funnel?.paying_users_total || 0} />
                <FunnelStat label="Платящие · 30д" value={extended.funnel?.paying_users_30d || 0} />
                <FunnelStat label="Триал → оплата" value={`${extended.funnel?.trial_to_paid_pct ?? 0}%`} />
              </div>
            </div>

            {extended.top_referrers && extended.top_referrers.length > 0 && (
              <div className="mt-3 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                <p className="px-4 py-2.5 text-[11px] uppercase tracking-wider text-ink-soft font-bold">
                  Топ-10 рефереров
                </p>
                {extended.top_referrers.map((r, i) => (
                  <div key={r.telegram_id || i} className="flex items-center gap-3 px-4 py-3">
                    <span className="shrink-0 w-6 h-6 rounded-full bg-violet/10 text-violet text-[12px] font-bold grid place-items-center">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-ink truncate">
                        {r.first_name || (r.username ? `@${r.username}` : `ID ${r.telegram_id}`)}
                      </p>
                      <p className="text-[11px] text-ink-muted">{r.referral_count} приглашённых</p>
                    </div>
                    <p className="text-[13px] font-bold text-ink tabular-nums shrink-0">
                      {Math.round(r.sum_ref).toLocaleString('ru-RU')} ₽
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Section>
        )}
      </div>
    </Screen>
  );
}

function FunnelStat({ label, value }) {
  return (
    <div className="rounded-lg bg-bg-elev px-3 py-2.5">
      <p className="text-[10px] uppercase tracking-wider text-ink-soft font-semibold">{label}</p>
      <p className="mt-0.5 text-[16px] font-bold text-ink tabular-nums leading-tight">{value}</p>
    </div>
  );
}

function HeroCell({ label, value }) {
  return (
    <div className="rounded-md bg-white/10 backdrop-blur-sm px-2 py-2 text-center">
      <p className="text-[16px] font-bold text-white leading-tight tabular-nums">{value}</p>
      <p className="text-[9px] uppercase tracking-wider text-white/60 font-semibold mt-0.5">{label}</p>
    </div>
  );
}

function MicroTile({ label, value, sub }) {
  return (
    <div className="rounded-md bg-bg-card border border-line-card px-3 py-2.5 text-center">
      <p className="text-[14px] font-bold text-ink tabular-nums leading-tight">{value}</p>
      <p className="mt-0.5 text-[9px] uppercase tracking-wide text-ink-soft font-semibold">{label}</p>
      {sub && <p className="text-[8px] text-ink-muted mt-0.5">{sub}</p>}
    </div>
  );
}

function UserTab({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex-1 py-2 rounded-full text-[12px] font-bold transition-colors',
        active ? 'bg-violet text-white shadow-fly-sm' : 'text-ink-muted'
      )}
    >
      {children}
    </button>
  );
}

function MonthCol({ label, dotClass, rows, margin }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <span className={cn('w-2 h-2 rounded-full', dotClass)} />
        <span className="text-[12px] font-bold text-ink">{label}</span>
      </div>
      <div className="space-y-1">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <span className="text-[11px] text-ink-muted">{k}</span>
            <span className="text-[11px] font-semibold text-ink tabular-nums">{v}</span>
          </div>
        ))}
        <div className="flex justify-between">
          <span className="text-[11px] text-ink-muted">Маржа</span>
          <span className={cn('text-[11px] font-bold tabular-nums', margin >= 0 ? 'text-success' : 'text-error')}>
            {fmtRub(margin)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ── Service revenue breakdown (eSIM / VPN / Карты / Пополнения) ── */
function ServiceBreakdown({ services, daily, period, esimFinance }) {
  const navigate = useNavigate();
  const [active, setActive] = useState('all');
  const label = periodLabel(period);

  const tabs = [
    { key: 'all', label: 'Все', color: 'rgb(124, 92, 255)', Icon: Layers },
    ...services.map((s) => {
      const meta = SERVICE_META[s.key] || SERVICE_META.esim;
      return { key: s.key, label: meta.label, color: meta.color, Icon: meta.Icon };
    }),
  ];

  const handleSelect = (key) => {
    if (key !== active) tg.hapticImpact('light');
    setActive(key);
  };

  return (
    <div className="mt-4">
      {/* Service tab selector */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
        {tabs.map((t) => {
          const isActive = active === t.key;
          const Icon = t.Icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => handleSelect(t.key)}
              className={cn(
                'shrink-0 px-3.5 py-2 rounded-full text-[12px] font-semibold transition-colors inline-flex items-center gap-1.5',
                isActive
                  ? 'text-white shadow-fly-sm'
                  : 'bg-bg-card border border-line-card text-ink-muted',
              )}
              style={isActive ? { background: t.color } : undefined}
            >
              <Icon size={12} strokeWidth={2.4} />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="mt-2">
        {active === 'all'
          ? <ServiceOverview services={services} daily={daily} label={label} onSelect={handleSelect} />
          : <ServiceDetail
              service={services.find((s) => s.key === active)}
              daily={daily}
              label={label}
              esimFinance={esimFinance}
              onUserClick={(uid) => navigate(`/admin/users/${uid}`)}
            />}
      </div>
    </div>
  );
}

function ServiceOverview({ services, daily, label, onSelect }) {
  const total = services.reduce((s, x) => s + (x.period_revenue || 0), 0);
  const salesServices = services;
  const salesTotal = salesServices.reduce((s, x) => s + (x.period_revenue || 0), 0) || 1;
  const donutItems = salesServices
    .filter((s) => s.period_revenue > 0)
    .map((s) => ({
      value: s.period_revenue,
      color: SERVICE_META[s.key]?.color || '#7c5cff',
      key: s.key,
    }));

  const maxDay = Math.max(
    1,
    ...(daily || []).map((d) => (d.esim || 0) + (d.vpn || 0) + (d.cards || 0)),
  );

  return (
    <div className="rounded-xl bg-bg-card border border-line-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
            По сервисам · {label}
          </p>
          <p className="mt-0.5 text-[18px] font-bold text-ink tabular-nums">{fmtRub(total)}</p>
        </div>
        {donutItems.length > 0 && (
          <Donut items={donutItems} size={64} label={null} />
        )}
      </div>

      {/* Stacked daily bars */}
      {daily && daily.length > 0 && (
        <div className="mb-3">
          <div className="flex items-end gap-[2px] h-14">
            {daily.map((d, i) => {
              const sum = (d.esim || 0) + (d.vpn || 0) + (d.cards || 0);
              const h = (sum / maxDay) * 52;
              return (
                <div key={i} className="flex-1 flex flex-col justify-end" title={`${d.date}: ${fmtRub(sum)}`}>
                  {h > 0 && (
                    <div className="w-full flex flex-col gap-[1px] rounded-sm overflow-hidden" style={{ height: `${Math.max(2, h)}px` }}>
                      {d.esim > 0 && <div className="w-full bg-violet" style={{ flex: d.esim }} />}
                      {d.vpn > 0 && <div className="w-full bg-success" style={{ flex: d.vpn }} />}
                      {d.cards > 0 && <div className="w-full bg-warning" style={{ flex: d.cards }} />}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Service rows — clickable, opens detail tab */}
      <div className="space-y-1.5">
        {services.map((s) => {
          const meta = SERVICE_META[s.key] || SERVICE_META.esim;
          const Icon = meta.Icon;
          const share = salesTotal && s.key !== 'topup' ? Math.round((s.period_revenue / salesTotal) * 100) : null;
          const delta = s.delta || {};
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => onSelect(s.key)}
              className="w-full flex items-center gap-3 py-1.5 -mx-1 px-1 rounded-md active:bg-violet/5 text-left"
            >
              <span className={cn('shrink-0 w-8 h-8 rounded-lg grid place-items-center', meta.bg, meta.text)}>
                <Icon size={14} strokeWidth={2.2} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-[13px] font-semibold text-ink truncate">{meta.label}</p>
                  <p className="text-[13px] font-bold text-ink tabular-nums">{fmtRub(s.period_revenue)}</p>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <p className="text-[11px] text-ink-muted">
                    {s.period_count} оп. · {s.period_users} юзер.
                    {share != null && ` · ${share}%`}
                  </p>
                  {delta.pct != null && (
                    <span className={cn(
                      'text-[11px] font-semibold tabular-nums',
                      delta.pct > 0 ? 'text-success' : delta.pct < 0 ? 'text-error' : 'text-ink-soft',
                    )}>
                      {pctStr(delta.pct)}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 h-1 rounded-full bg-bg-elev overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${share || 0}%`, background: meta.color }}
                  />
                </div>
              </div>
              <ChevronRight size={14} strokeWidth={2} className="shrink-0 text-ink-soft" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ServiceDetail({ service, daily, label, esimFinance, onUserClick }) {
  const [chartSel, setChartSel] = useState(null);
  const [cardsTab, setCardsTab] = useState('depositors');
  if (!service) return null;
  const meta = SERVICE_META[service.key] || SERVICE_META.esim;
  const Icon = meta.Icon;
  const delta = service.delta || {};
  const avg = service.period_count > 0
    ? Math.round(service.period_revenue / service.period_count)
    : 0;

  const series = (daily || []).map((d) => ({
    date: d.date,
    revenue: d[service.key] || 0,
  }));
  const hasSeries = series.some((d) => d.revenue > 0);
  const selDay = chartSel !== null && series[chartSel] ? series[chartSel] : null;

  const gateways = Array.isArray(service.gateways) ? service.gateways : [];
  const gwTotal = gateways.reduce((s, g) => s + (g.revenue || 0), 0) || 1;

  // Cards-specific extras (depositors / balances)
  const isCards = service.key === 'cards';
  const cardsDepositors = isCards ? (service.top_depositors || []) : [];
  const cardsBalances = isCards ? (service.top_balances || []) : [];
  const cardsListData = cardsTab === 'depositors' ? cardsDepositors : cardsBalances;

  // eSIM-specific extras (months / countries / recent orders)
  const isEsim = service.key === 'esim';
  const months = isEsim ? (esimFinance?.months || []) : null;
  const curMonth = isEsim ? esimFinance?.current_month : null;
  const prevMonth = isEsim ? esimFinance?.previous_month : null;
  const topCountries = isEsim ? (esimFinance?.top_countries || []) : null;
  const recentOrders = isEsim ? (esimFinance?.recent_orders || []) : null;
  const monthRevChange = curMonth ? pct(curMonth.revenue, prevMonth?.revenue) : 0;
  const monthOrdersChange = curMonth ? pct(curMonth.orders, prevMonth?.orders) : 0;


  return (
    <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden">
      {/* Hero */}
      <div className="p-4 border-b border-line-card">
        <div className="flex items-start gap-3">
          <span
            className="shrink-0 w-11 h-11 rounded-xl grid place-items-center"
            style={{ background: `${meta.color}1f`, color: meta.color }}
          >
            <Icon size={18} strokeWidth={2.2} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
                {meta.label} · {label}
              </p>
              {delta.pct != null && <DeltaPill value={delta.pct} />}
            </div>
            <p className="mt-1 text-[26px] font-bold text-ink leading-none tabular-nums tracking-tight">
              {fmtRub(service.period_revenue)}
            </p>
            <p className="mt-1 text-[12px] text-ink-muted">
              {service.period_count} оп. · {service.period_users} юзер.
              {service.key === 'vpn' && service.active_subscriptions != null && (
                <> · {service.active_subscriptions} акт. подп.</>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Daily area chart for this service */}
      {hasSeries && (
        <div className="p-4 border-b border-line-card">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[12px] font-semibold text-ink uppercase tracking-wider">
              Выручка по дням
            </p>
          </div>
          <div className="text-[11px] text-ink-muted text-center min-h-[16px] font-medium">
            {selDay
              ? `${selDay.date.split('-').reverse().join('.')} — ${fmtRub(selDay.revenue)}`
              : ' '}
          </div>
          <AreaChart
            data={series}
            dataKey="revenue"
            color={meta.color}
            onSelect={setChartSel}
            selected={chartSel}
          />
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-px bg-line-card">
        <DetailStat label="Ср. чек" value={fmtRub(avg)} />
        <DetailStat
          label="За всё время"
          value={service.alltime_revenue != null ? fmtRub(service.alltime_revenue) : '—'}
          sub={service.alltime_count != null ? `${service.alltime_count} оп.` : null}
        />
        {service.key === 'esim' && service.period_margin != null ? (
          <DetailStat
            label="Маржа"
            value={fmtRub(service.period_margin)}
            tone={service.period_margin >= 0 ? 'success' : 'error'}
          />
        ) : service.key === 'vpn' && service.active_subscriptions != null ? (
          <DetailStat label="Акт. подп." value={String(service.active_subscriptions)} />
        ) : (
          <DetailStat
            label="Динамика"
            value={delta.pct != null ? pctStr(delta.pct) : '—'}
            tone={delta.pct > 0 ? 'success' : delta.pct < 0 ? 'error' : 'soft'}
          />
        )}
      </div>

      {/* Gateways */}
      {gateways.length > 0 && (
        <div className="p-4 border-t border-line-card">
          <p className="text-[12px] font-semibold text-ink uppercase tracking-wider mb-2">
            Платёжные шлюзы
          </p>
          <div className="space-y-2">
            {gateways.map((g) => {
              const p = Math.round((g.revenue / gwTotal) * 100);
              return (
                <div key={g.label} className="flex items-center gap-2">
                  <span className="flex-1 min-w-0 text-[13px] font-semibold text-ink truncate">
                    {g.label}
                  </span>
                  <span className="text-[11px] text-ink-muted tabular-nums">{g.count} оп.</span>
                  <span className="text-[12px] font-bold text-ink tabular-nums w-9 text-right">{p}%</span>
                  <span className="text-[11px] text-ink-muted tabular-nums min-w-[72px] text-right">
                    {fmtRub(g.revenue)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── eSIM-only blocks ── */}
      {isEsim && months && months.length > 0 && (
        <div className="p-4 border-t border-line-card">
          <p className="text-[12px] font-semibold text-ink uppercase tracking-wider mb-2">
            По месяцам
          </p>
          <MonthlyChart months={months} />
          {curMonth && prevMonth && (
            <>
              <div className="mt-3 grid grid-cols-2 gap-3 pt-3 border-t border-line-card">
                <MonthCol
                  label="Текущий"
                  dotClass="bg-violet"
                  rows={[
                    ['Выручка', fmtRub(curMonth.revenue)],
                    ['Заказов', String(curMonth.orders)],
                    ['Юзеров', String(curMonth.unique_users)],
                    ['Себест.', fmtRub(curMonth.cost_rub)],
                  ]}
                  margin={curMonth.margin}
                />
                <MonthCol
                  label="Прошлый"
                  dotClass="bg-violet/30"
                  rows={[
                    ['Выручка', fmtRub(prevMonth.revenue)],
                    ['Заказов', String(prevMonth.orders)],
                    ['Юзеров', String(prevMonth.unique_users)],
                    ['Себест.', fmtRub(prevMonth.cost_rub)],
                  ]}
                  margin={prevMonth.margin}
                />
              </div>
              <div className="mt-3 rounded-md bg-violet/5 px-3 py-2.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-ink-muted">Динамика выручки</span>
                  <DeltaInline value={monthRevChange} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-ink-muted">Динамика заказов</span>
                  <DeltaInline value={monthOrdersChange} />
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {isEsim && topCountries && topCountries.length > 0 && (
        <div className="p-4 border-t border-line-card">
          <p className="text-[12px] font-semibold text-ink uppercase tracking-wider mb-2">
            Топ стран
          </p>
          <div className="space-y-2">
            {topCountries.map((c, i) => (
              <div key={c.code || i} className="flex items-center gap-3">
                <span className="shrink-0 w-5 text-center text-[11px] font-extrabold text-ink-soft tabular-nums">
                  {i + 1}
                </span>
                <span className="shrink-0 w-7 h-7 rounded-full bg-violet/10 grid place-items-center text-[14px]">
                  {c.flag || <Globe2 size={12} className="text-violet" />}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-ink truncate">{c.name}</p>
                  <p className="text-[10px] text-ink-muted">{c.orders} заказов</p>
                </div>
                <span className="text-[13px] font-bold text-ink tabular-nums">{fmtRub(c.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {isEsim && recentOrders && recentOrders.length > 0 && (
        <div className="p-4 border-t border-line-card">
          <p className="text-[12px] font-semibold text-ink uppercase tracking-wider mb-2">
            Последние eSIM-заказы
          </p>
          <div className="space-y-1.5">
            {recentOrders.slice(0, 10).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => o.user_id && onUserClick?.(o.user_id)}
                className="w-full flex items-center gap-3 py-1.5 text-left active:bg-violet/5 rounded-md"
              >
                <span
                  className="shrink-0 w-8 h-8 rounded-full grid place-items-center text-[14px]"
                  style={{ background: `rgb(${MC[o.method] || MC.unknown} / 0.12)`, color: `rgb(${MC[o.method] || MC.unknown})` }}
                >
                  {o.flag || <ShoppingBag size={14} strokeWidth={2} />}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-semibold text-ink truncate">
                    {o.user_name} — {o.country}
                  </p>
                  <p className="text-[10px] text-ink-muted truncate">
                    {ML[o.method] || o.method} · {timeAgo(o.paid_at)}
                  </p>
                </div>
                <span className="text-[13px] font-bold text-success tabular-nums shrink-0">
                  +{fmtRub(o.amount)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Cards-only: Депозиты и Балансы ── */}
      {isCards && (cardsDepositors.length > 0 || cardsBalances.length > 0) && (
        <div className="p-4 border-t border-line-card">
          <div className="flex items-center gap-1 p-1 rounded-full bg-bg-elev">
            <UserTab active={cardsTab === 'depositors'} onClick={() => setCardsTab('depositors')}>
              Депозиты
            </UserTab>
            <UserTab active={cardsTab === 'balances'} onClick={() => setCardsTab('balances')}>
              Балансы
            </UserTab>
          </div>

          <div className="mt-2 flex items-center gap-2 text-ink-soft">
            <Users size={13} strokeWidth={2.4} />
            <p className="text-[11px] uppercase tracking-wide font-semibold">
              {cardsTab === 'depositors' ? 'Топ по пополнениям карт' : 'Активные балансы карт'}
            </p>
          </div>

          {cardsListData.length === 0 ? (
            <div className="px-4 py-6 text-center text-ink-muted text-[13px]">Нет данных</div>
          ) : (
            <div className="mt-1 divide-y divide-line-card">
              {cardsListData.map((u, i) => {
                const name = u.first_name || u.username || `#${u.telegram_id}`;
                let amount, sub;
                if (cardsTab === 'depositors') {
                  amount = fmtRub(u.topup_rub);
                  sub = `${u.op_count} пополнений`;
                } else {
                  amount = `$${(u.total_balance_usd || 0).toFixed(2)}`;
                  sub = `${u.card_count} ${u.card_count === 1 ? 'карта' : 'карт'}`;
                }
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => onUserClick?.(u.id)}
                    className="w-full flex items-center gap-3 py-2.5 text-left active:bg-warning/5"
                  >
                    <span className="shrink-0 w-5 text-center text-[11px] font-extrabold text-ink-soft tabular-nums">
                      {i + 1}
                    </span>
                    <span
                      className="shrink-0 w-8 h-8 rounded-full grid place-items-center text-white text-[12px] font-bold"
                      style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
                    >
                      {(name[0] || '?').toUpperCase()}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-ink truncate">{name}</p>
                      <p className="text-[10px] text-ink-muted truncate">{sub}</p>
                    </div>
                    <span className="text-[13px] font-bold text-ink tabular-nums shrink-0">{amount}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!hasSeries && gateways.length === 0 && !isEsim && !isCards && (
        <div className="p-4 text-center text-[12px] text-ink-muted">
          Нет операций за выбранный период
        </div>
      )}
    </div>
  );
}

function DetailStat({ label, value, sub, tone }) {
  const toneCls =
    tone === 'success' ? 'text-success'
    : tone === 'error' ? 'text-error'
    : tone === 'soft' ? 'text-ink-soft'
    : 'text-ink';
  return (
    <div className="bg-bg-card px-3 py-3 text-center">
      <p className="text-[10px] uppercase tracking-wider text-ink-soft font-semibold">{label}</p>
      <p className={cn('mt-1 text-[14px] font-bold tabular-nums leading-tight', toneCls)}>{value}</p>
      {sub && <p className="mt-0.5 text-[10px] text-ink-muted">{sub}</p>}
    </div>
  );
}
