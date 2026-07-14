import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Power, Trash2, RefreshCw, Copy, Check, Link2, TrendingUp,
  BarChart3, Repeat, Calendar, Target, Flame, CreditCard,
  Smartphone, Shield, Signal, Wallet, Users,
} from 'lucide-react';

import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { cn } from '../lib/cn';
import {
  vpnAdminCampaignDetail,
  vpnAdminCampaignToggle,
  vpnAdminCampaignDelete,
} from '../api';

const BOT_USERNAME = 'fafffffsdf_bot';

function campaignLink(slug) {
  return `https://t.me/${BOT_USERNAME}?start=c_${slug}`;
}

function formatReward(type, value) {
  const v = Number(value) || 0;
  switch (type) {
    case 'balance':  return `+${v.toFixed(0)} ₽ к балансу`;
    case 'days':     return `+${v.toFixed(0)} дней триала`;
    case 'discount': return `Промокод -${v.toFixed(0)}%`;
    default:         return 'Без награды';
  }
}

const fmt = {
  rub: (v) => `${(Number(v) || 0).toLocaleString('ru-RU', { maximumFractionDigits: 0 })} ₽`,
  rubExact: (v) => `${(Number(v) || 0).toFixed(2)} ₽`,
  pct: (v) => `${(Number(v) || 0).toFixed(1)}%`,
  int: (v) => (Number(v) || 0).toLocaleString('ru-RU'),
  date: (iso) => {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' });
    } catch {
      return String(iso).slice(0, 10);
    }
  },
};

// Конфиг блоков сервисов: иконка + цвет + ключ в services
const SERVICE_BLOCKS = [
  {
    key: 'cards',
    label: 'Карты',
    icon: CreditCard,
    grad: 'linear-gradient(135deg, #4E2DC9 0%, #2A1F47 100%)',
    accent: 'rgba(170,130,255,0.45)',
    countLabel: 'Транзакций',
  },
  {
    key: 'esim',
    label: 'eSIM',
    icon: Smartphone,
    grad: 'linear-gradient(135deg, #16A172 0%, #0F6F4D 100%)',
    accent: 'rgba(100,220,170,0.45)',
    countLabel: 'Заказов',
  },
  {
    key: 'vpn',
    label: 'VPN',
    icon: Shield,
    grad: 'linear-gradient(135deg, #6447F0 0%, #3F1FCC 100%)',
    accent: 'rgba(180,150,255,0.45)',
    countLabel: 'Платежей',
  },
  {
    key: 'lte',
    label: 'LTE-трафик',
    icon: Signal,
    grad: 'linear-gradient(135deg, #FF7849 0%, #C73E10 100%)',
    accent: 'rgba(255,150,100,0.45)',
    countLabel: 'Покупок',
  },
];

export default function AdminCampaignDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [camp, setCamp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await vpnAdminCampaignDetail(id);
      setCamp(r);
    } catch (_) {
      setCamp(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      const r = await vpnAdminCampaignDetail(id);
      setCamp(r);
    } finally {
      setRefreshing(false);
    }
  };

  const doToggle = async () => {
    setBusy(true);
    try {
      await vpnAdminCampaignToggle(id);
      await load();
    } catch (e) {
      alert(e?.message || 'Ошибка');
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (!confirm('Удалить кампанию? Кампания, её визиты и (если был discount) привязанный промокод будут удалены. История платежей и привязка source_campaign_id у юзеров останутся.')) return;
    setBusy(true);
    try {
      await vpnAdminCampaignDelete(id);
      navigate('/admin/campaigns', { replace: true });
    } catch (e) {
      alert(e?.message || 'Ошибка');
      setBusy(false);
    }
  };

  const copy = () => {
    if (!camp?.slug) return;
    navigator.clipboard?.writeText(campaignLink(camp.slug)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  if (loading) {
    return (
      <Screen>
        <PageHeader onBack={() => navigate('/admin/campaigns')} />
        <div className="px-safe pt-2 pb-8 space-y-3">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      </Screen>
    );
  }

  if (!camp) {
    return (
      <Screen>
        <PageHeader onBack={() => navigate('/admin/campaigns')} />
        <div className="px-safe pt-8 text-center">
          <p className="text-[14px] text-ink-muted">Кампания не найдена</p>
        </div>
      </Screen>
    );
  }

  const s = camp.stats_full || {};
  const services = s.services || {};
  const conv = Number(s.conversion) || 0;
  const isHot = conv > 10;
  const hasBudget = (camp.budget || 0) > 0;

  // Подсветка лучшего сервиса по выручке для hero-блока
  const topService = SERVICE_BLOCKS.reduce((acc, b) => {
    const rev = services[b.key]?.revenue || 0;
    return rev > (acc?.rev || 0) ? { key: b.key, rev, label: b.label } : acc;
  }, null);

  return (
    <Screen>
      <PageHeader onBack={() => navigate('/admin/campaigns')} />

      <div className="px-safe pt-2 pb-8">
        {/* ── Шапка ─────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-[22px] font-bold text-ink leading-tight tracking-tight truncate">
                {camp.name}
              </h1>
              {isHot && <Flame size={18} className="shrink-0 text-warning" strokeWidth={2.4} />}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone={camp.is_active ? 'success' : 'neutral'}>
                {camp.is_active ? 'Активна' : 'Выключена'}
              </Badge>
              <span className="text-[11px] text-ink-soft">
                с {String(camp.created_at).slice(0, 10)}
              </span>
            </div>
          </div>
          <button
            onClick={refresh}
            disabled={refreshing}
            className="shrink-0 w-10 h-10 rounded-full bg-bg-card border border-line-card grid place-items-center text-violet active:scale-95 disabled:opacity-50"
            aria-label="Обновить"
          >
            <RefreshCw size={16} strokeWidth={2.2} className={refreshing ? 'animate-spin' : ''} />
          </button>
        </div>

        {camp.stats_error && (
          <div className="rounded-xl bg-error/10 border border-error/30 p-3 mb-3">
            <p className="text-[12px] text-error font-medium leading-snug">
              {camp.stats_error}
            </p>
          </div>
        )}

        {camp.description && (
          <div className="rounded-xl bg-bg-card border border-line-card p-3.5 mb-3">
            <p className="text-[13px] text-ink-muted leading-snug whitespace-pre-wrap">
              {camp.description}
            </p>
          </div>
        )}

        {/* ── Hero: общая выручка ────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-2xl p-5 text-white relative overflow-hidden mb-4"
          style={{
            background: 'linear-gradient(135deg, #7C5FFF 0%, #4B2BD6 100%)',
            boxShadow: '0 12px 32px -8px rgba(109,75,255,0.4)',
          }}
        >
          <div className="absolute -top-12 -right-10 w-44 h-44 rounded-full bg-white/15 blur-2xl pointer-events-none" />
          <div className="relative">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/75">
              Общая выручка
            </p>
            <p className="mt-2 text-[34px] font-extrabold tabular-nums leading-none">
              {fmt.rub(s.services_total || s.revenue)}
            </p>
            {topService && topService.rev > 0 && (
              <p className="mt-2 text-[12px] text-white/85">
                Лидер: <span className="font-semibold">{topService.label}</span> · {fmt.rub(topService.rev)}
              </p>
            )}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Mini label="Платежей" value={fmt.int(s.payments_count)} />
              <Mini label="Платящих" value={fmt.int(s.paying_users)} />
              <Mini label="Конверсия" value={fmt.pct(s.conversion)} highlight={isHot} />
            </div>
          </div>
        </motion.div>

        {/* ── ROI (если есть бюджет) ─────────────────────── */}
        {hasBudget && (
          <Block title="ROI кампании" icon={<TrendingUp size={14} strokeWidth={2.2} />}>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Бюджет" value={fmt.rub(camp.budget)} />
              <Stat label="ROI" value={fmt.pct(s.roi_pct)}
                    accent={(s.roi_pct ?? 0) >= 100 ? 'success' : (s.roi_pct ?? 0) >= 50 ? null : 'error'} />
              <Stat label="Прибыль"
                    value={`${(s.profit ?? 0) >= 0 ? '+' : ''}${fmt.rub(s.profit)}`}
                    accent={(s.profit ?? 0) >= 0 ? 'success' : 'error'} />
              <Stat label="CAC"
                    value={s.paying_users > 0 ? fmt.rub(camp.budget / s.paying_users) : '—'}
                    hint="стоимость 1 платящего" />
            </div>
          </Block>
        )}

        {/* ── Воронка ────────────────────────────────────── */}
        <Block title="Воронка" icon={<BarChart3 size={14} strokeWidth={2.2} />}>
          {/* Шаги воронки с конверсиями между ними */}
          <FunnelBars
            steps={[
              { label: 'Визиты', value: camp.stats?.visits || 0 },
              { label: 'Старт бота', value: camp.stats?.signups || 0 },
              { label: 'Триал', value: camp.stats?.activated || s.trials || 0 },
              { label: 'Платящие', value: s.paying_users || 0 },
            ]}
          />
          {/* Под FunnelBars — конверсии между парами шагов */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <ConvStat
              from={camp.stats?.visits || 0}
              to={camp.stats?.signups || 0}
              label="Старт"
            />
            <ConvStat
              from={camp.stats?.signups || 0}
              to={camp.stats?.activated || s.trials || 0}
              label="Триал"
            />
            <ConvStat
              from={camp.stats?.activated || s.trials || 0}
              to={s.paying_users || 0}
              label="Платящие"
              highlight
            />
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-soft">
            <span>Итоговая конверсия в платящего:</span>
            <b className={cn('tabular-nums', isHot ? 'text-success' : 'text-ink')}>
              {fmt.pct(s.conversion)}
            </b>
            {isHot && <Flame size={11} className="text-warning" strokeWidth={2.4} />}
          </div>
        </Block>

        {/* ── Купили карт / eSIM ─────────────────────────── */}
        <Block title="Покупки" icon={<CreditCard size={14} strokeWidth={2.2} />}>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Купили карт" value={fmt.int(camp.stats?.cards_taken)} accent="violet" />
            <Stat label="Купили eSIM" value={fmt.int(camp.stats?.esims_taken)} accent="violet" />
          </div>
        </Block>

        {/* ── Сервисы: блоки с hero per service ───────────── */}
        <p className="mt-6 mb-2 ml-1 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
          По сервисам
        </p>
        <div className="space-y-3">
          {SERVICE_BLOCKS.map((b) => {
            const svc = services[b.key] || { revenue: 0, count: 0, last_at: null };
            const share = (s.services_total > 0) ? (svc.revenue / s.services_total) * 100 : 0;
            return <ServiceCard key={b.key} cfg={b} data={svc} share={share} />;
          })}
        </div>

        {/* ── Деньги/чеки/ARPU ───────────────────────────── */}
        <Block title="Чеки и юнит-экономика" icon={<Wallet size={14} strokeWidth={2.2} />}>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Платежей" value={fmt.int(s.payments_count)} />
            <Stat label="Средний чек" value={fmt.rub(s.avg_check)} />
            <Stat label="Первый чек" value={fmt.rub(s.first_check)} />
            <Stat label="ARPU" value={fmt.rub(s.arpu)}
                  hint="на регистрацию" />
            <Stat label="LTV" value={fmt.rub(s.ltv)}
                  hint="на платящего" />
            <Stat label="Доход (legacy)" value={fmt.rub(s.revenue)}
                  hint="только VPN+LTE" />
          </div>
        </Block>

        {/* ── Когорта ────────────────────────────────────── */}
        <Block title="Когорта" icon={<Repeat size={14} strokeWidth={2.2} />}>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Продлили (2+)" value={fmt.int(s.renewed_users)}
                  hint={fmt.pct(s.renewal_rate) + ' от платящих'} />
            <Stat label="Retention 30д" value={fmt.int(s.retained_30d)}
                  hint={fmt.pct(s.retention_30)} />
          </div>
        </Block>

        {/* ── 7 дней ─────────────────────────────────────── */}
        <Block title="Регистрации за 7 дней" icon={<Calendar size={14} strokeWidth={2.2} />}>
          <DailyChart daily={s.daily || []} />
        </Block>

        {/* ── Ссылка ─────────────────────────────────────── */}
        <Block title="Ссылка" icon={<Link2 size={14} strokeWidth={2.2} />}>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bg-elev">
            <code className="flex-1 text-[11px] font-mono text-ink truncate">
              {campaignLink(camp.slug)}
            </code>
            <button
              onClick={copy}
              className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-violet"
            >
              {copied ? <Check size={12} strokeWidth={2.6} /> : <Copy size={12} strokeWidth={2} />}
              {copied ? 'OK' : 'Копировать'}
            </button>
          </div>
        </Block>

        {/* ── Награда + действия ─────────────────────────── */}
        <Block title="Награда" icon={<Target size={14} strokeWidth={2.2} />}>
          <p className="text-[14px] font-semibold text-ink">
            {formatReward(camp.reward_type, camp.reward_value)}
          </p>
        </Block>

        <div className="grid grid-cols-2 gap-2 mt-4">
          <button
            onClick={doToggle}
            disabled={busy}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 h-11 rounded-xl text-[13px] font-semibold disabled:opacity-50 active:scale-[0.98] transition-transform',
              camp.is_active ? 'bg-warning/15 text-warning' : 'bg-success/15 text-success',
            )}
          >
            <Power size={15} strokeWidth={2.6} />
            {camp.is_active ? 'Выключить' : 'Включить'}
          </button>
          <button
            onClick={doDelete}
            disabled={busy}
            className="inline-flex items-center justify-center gap-1.5 h-11 rounded-xl bg-error/15 text-error text-[13px] font-semibold disabled:opacity-50 active:scale-[0.98] transition-transform"
          >
            <Trash2 size={15} strokeWidth={2.6} />
            Удалить
          </button>
        </div>
      </div>
    </Screen>
  );
}

// ─── ServiceCard ────────────────────────────────────────────
function ServiceCard({ cfg, data, share }) {
  const Icon = cfg.icon;
  const rev = Number(data?.revenue) || 0;
  const cnt = Number(data?.count) || 0;
  const avg = cnt > 0 ? rev / cnt : 0;
  const empty = rev === 0 && cnt === 0;
  const pct = Math.max(0, Math.min(100, Number(share) || 0));
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-2xl p-4 text-white relative overflow-hidden"
      style={{
        background: empty
          ? 'linear-gradient(135deg, #2A2740 0%, #1A1730 100%)'
          : cfg.grad,
        boxShadow: empty ? 'none' : `0 10px 28px -8px ${cfg.accent}`,
      }}
    >
      {!empty && (
        <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/15 blur-2xl pointer-events-none" />
      )}
      <div className="relative flex items-start gap-3">
        <span className="shrink-0 grid place-items-center w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm">
          <Icon size={20} strokeWidth={2.2} />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/75">
              {cfg.label}
            </p>
            {!empty && pct > 0 && (
              <span className="text-[11px] font-bold tabular-nums text-white/85 px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm">
                {pct.toFixed(0)}%
              </span>
            )}
          </div>
          <p className={cn(
            'mt-0.5 font-extrabold tabular-nums leading-none',
            empty ? 'text-[20px] text-white/55' : 'text-[24px]',
          )}>
            {fmt.rub(rev)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-white/80">
            <span className="inline-flex items-center gap-1">
              <span className="opacity-70">{cfg.countLabel}:</span>
              <b className="tabular-nums">{fmt.int(cnt)}</b>
            </span>
            {avg > 0 && (
              <span className="inline-flex items-center gap-1">
                <span className="opacity-70">средний:</span>
                <b className="tabular-nums">{fmt.rub(avg)}</b>
              </span>
            )}
            {data?.last_at && (
              <span className="inline-flex items-center gap-1">
                <span className="opacity-70">последняя:</span>
                <b>{fmt.date(data.last_at)}</b>
              </span>
            )}
          </div>
          {/* Прогресс-бар доли в общей выручке */}
          {!empty && pct > 0 && (
            <div className="mt-2.5 h-1 rounded-full bg-white/15 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
                className="h-full bg-white/80 rounded-full"
              />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// Конверсия между двумя шагами воронки
function ConvStat({ from, to, label, highlight }) {
  const pct = from > 0 ? (to / from) * 100 : 0;
  const accent = highlight && pct >= 10 ? 'success' : null;
  return (
    <div className={cn(
      'rounded-lg px-3 py-2',
      highlight ? 'bg-violet/10 ring-1 ring-violet/15' : 'bg-bg-elev',
    )}>
      <p className={cn(
        'text-[10px] uppercase tracking-wider',
        highlight ? 'text-violet/80' : 'text-ink-soft',
      )}>→ {label}</p>
      <p className={cn(
        'text-[15px] font-bold tabular-nums leading-tight mt-0.5',
        accent === 'success' ? 'text-success' : highlight ? 'text-violet' : 'text-ink',
      )}>
        {pct.toFixed(1)}%
      </p>
      <p className="text-[10px] text-ink-soft mt-0.5 tabular-nums">{to}/{from}</p>
    </div>
  );
}

// ─── Block-обёртка ──────────────────────────────────────────
function Block({ title, icon, children }) {
  return (
    <section className="mb-3">
      <header className="flex items-center gap-2 mb-2 px-1">
        <span className="text-violet">{icon}</span>
        <h2 className="text-[12px] uppercase tracking-wider text-ink-soft font-semibold">{title}</h2>
      </header>
      <div className="rounded-xl bg-bg-card border border-line-card p-3.5">
        {children}
      </div>
    </section>
  );
}

// ─── Stat ──────────────────────────────────────────────────
function Stat({ label, value, hint, accent }) {
  const valueClass =
    accent === 'success' ? 'text-success' :
    accent === 'error'   ? 'text-error'   :
    accent === 'violet'  ? 'text-violet'  :
    'text-ink';
  const wrapClass = accent === 'violet'
    ? 'rounded-lg bg-violet/10 ring-1 ring-violet/15 px-3 py-2'
    : 'rounded-lg bg-bg-elev px-3 py-2';
  return (
    <div className={wrapClass}>
      <p className="text-[10px] uppercase tracking-wider text-ink-soft">{label}</p>
      <p className={cn('text-[15px] font-bold tabular-nums leading-tight mt-0.5', valueClass)}>
        {value}
      </p>
      {hint && <p className="text-[10px] text-ink-soft mt-0.5">{hint}</p>}
    </div>
  );
}

// ─── Mini (для hero) ───────────────────────────────────────
function Mini({ label, value, highlight }) {
  return (
    <div className="rounded-lg bg-white/15 backdrop-blur-sm px-2.5 py-2">
      <p className="text-[9px] font-semibold uppercase tracking-wider text-white/70">{label}</p>
      <p className={cn(
        'mt-0.5 text-[14px] font-bold tabular-nums leading-tight',
        highlight ? 'text-warning' : 'text-white',
      )}>
        {value}
      </p>
    </div>
  );
}

// ─── FunnelBars (визуальная воронка) ───────────────────────
function FunnelBars({ steps }) {
  const max = Math.max(1, ...steps.map((s) => s.value));
  return (
    <div className="space-y-1.5 mt-1">
      {steps.map((s, i) => {
        const pct = Math.max(2, Math.min(100, (s.value / max) * 100));
        return (
          <div key={i} className="flex items-center gap-2">
            <span className="text-[10px] text-ink-soft w-20 shrink-0">{s.label}</span>
            <div className="flex-1 h-4 rounded-full bg-bg-elev overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: i * 0.08 }}
                className="h-full bg-violet rounded-full"
              />
            </div>
            <span className="text-[11px] font-bold text-ink tabular-nums w-10 text-right shrink-0">
              {s.value}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── DailyChart ────────────────────────────────────────────
function DailyChart({ daily }) {
  const byKey = new Map((daily || []).map((d) => [d.date, d.count]));
  const todayMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(todayMs - (6 - i) * dayMs).toISOString().slice(0, 10),
  );
  const values = days.map((d) => ({ date: d, count: byKey.get(d) || 0 }));
  const max = Math.max(1, ...values.map((v) => v.count));

  return (
    <div className="space-y-1.5">
      {values.map((v, i) => {
        const pct = Math.max(2, Math.min(100, (v.count / max) * 100));
        return (
          <div key={v.date} className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-ink-soft tabular-nums w-10 shrink-0">
              {v.date.slice(5)}
            </span>
            <div className="flex-1 h-3 rounded-full bg-bg-elev overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: i * 0.05 }}
                className="h-full bg-violet/80 rounded-full"
              />
            </div>
            <span className="text-[11px] font-semibold text-ink tabular-nums w-6 text-right shrink-0">
              {v.count}
            </span>
          </div>
        );
      })}
    </div>
  );
}
