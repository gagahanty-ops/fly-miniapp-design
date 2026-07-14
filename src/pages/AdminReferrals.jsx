import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Trophy,
  Users,
  Crown,
  Medal,
  ChevronRight,
  Send,
  CreditCard,
} from 'lucide-react';
import { adminReferralsLeaderboard } from '../api';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { cn } from '../lib/cn';

function fmtNum(n) {
  return Number(n || 0).toLocaleString('ru-RU');
}
function fmtRub(n) {
  return `${Math.round(Number(n || 0)).toLocaleString('ru-RU')} ₽`;
}

const TABS = {
  invited: {
    label: 'Приглашения',
    icon: Send,
    sortKey: 'invited_count',
    valueLabel: 'приглашено',
    formatValue: fmtNum,
    superOnly: false,
  },
  paid: {
    label: 'Оплаты',
    icon: CreditCard,
    sortKey: 'paid_count',
    valueLabel: 'оплат',
    formatValue: fmtNum,
    superOnly: false,
  },
  bonus: {
    label: 'Заработок',
    icon: Trophy,
    sortKey: 'total_bonus',
    valueLabel: 'заработал',
    formatValue: fmtRub,
    superOnly: true,
  },
};

export default function AdminReferrals() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('invited');
  const [err, setErr] = useState('');

  useEffect(() => {
    setLoading(true);
    adminReferralsLeaderboard(200)
      .then((r) => { setData(r); setErr(''); })
      .catch((e) => setErr(e.message || 'Ошибка'))
      .finally(() => setLoading(false));
  }, []);

  const isSuper = data?.is_super === true;
  const summary = data?.summary || {};

  const visibleTabs = useMemo(
    () => Object.entries(TABS).filter(([, v]) => !v.superOnly || isSuper),
    [isSuper],
  );

  const tabDef = TABS[tab] || TABS.invited;
  const sorted = useMemo(() => {
    const items = data?.leaderboard || [];
    return [...items]
      .filter((e) => (e[tabDef.sortKey] || 0) > 0)
      .sort((a, b) => (b[tabDef.sortKey] || 0) - (a[tabDef.sortKey] || 0))
      .slice(0, 100)
      .map((e, i) => ({ ...e, rank: i + 1 }));
  }, [data, tabDef]);

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => navigate('/admin')} />
      <div className="px-safe pt-2 pb-8">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-full bg-violet/10 text-violet grid place-items-center">
            <Trophy size={20} strokeWidth={2.2} />
          </span>
          <div>
            <h1 className="text-[24px] font-bold text-ink tracking-tight leading-none">
              Рефералы
            </h1>
            <p className="mt-1 text-[13px] text-ink-muted">
              Топ пригласителей
            </p>
          </div>
        </div>

        {!loading && data && (
          <div className={cn('mt-5 grid gap-2', isSuper ? 'grid-cols-2' : 'grid-cols-3')}>
            <SummaryTile
              icon={<Users size={14} strokeWidth={2.2} />}
              label="Рефереров"
              value={fmtNum(summary.referrers_total)}
            />
            <SummaryTile
              icon={<Send size={14} strokeWidth={2.2} />}
              label="Приглашений"
              value={fmtNum(summary.invites_total)}
            />
            <SummaryTile
              icon={<CreditCard size={14} strokeWidth={2.2} />}
              label="Оплат"
              value={fmtNum(summary.paid_invitees_total)}
            />
            {isSuper && (
              <SummaryTile
                icon={<Trophy size={14} strokeWidth={2.2} />}
                label="Выплачено"
                accent="violet"
                value={fmtRub(summary.bonus_total)}
              />
            )}
          </div>
        )}

        {/* Sections */}
        <div className="mt-5 inline-flex rounded-md bg-bg-card border border-line-card p-1 gap-1 w-full">
          {visibleTabs.map(([k, v]) => {
            const Icon = v.icon;
            return (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={cn(
                  'flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-[12px] font-semibold transition',
                  tab === k ? 'bg-violet text-white' : 'text-ink-muted active:text-ink',
                )}
              >
                <Icon size={13} strokeWidth={2.2} />
                {v.label}
              </button>
            );
          })}
        </div>

        {err && (
          <div className="mt-4 rounded-md bg-error/10 border border-error/25 text-error px-3 py-2.5 text-[12px]">
            {err}
          </div>
        )}

        {loading ? (
          <div className="mt-4 space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[64px] rounded-md" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="mt-4 rounded-xl bg-bg-card border border-line-card px-4 py-8 text-center text-[13px] text-ink-muted">
            {tab === 'invited' ? 'Пока никто не приглашал'
              : tab === 'paid' ? 'Ещё нет оплат от рефералов'
              : 'Ещё нет выплаченных бонусов'}
          </div>
        ) : (
          <div className="mt-4 rounded-xl bg-bg-card overflow-hidden border border-line-card divide-y divide-line-card">
            {sorted.map((e) => (
              <LeaderRow
                key={e.telegram_id}
                entry={e}
                isSuper={isSuper}
                tabDef={tabDef}
                onClick={() => e.user_id && navigate(`/admin/users/${e.user_id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </Screen>
  );
}

function SummaryTile({ icon, label, value, accent }) {
  const tone = accent === 'violet' ? 'text-violet' : 'text-ink';
  return (
    <div className="rounded-md bg-bg-card border border-line-card px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-ink-soft">
        <span className="text-violet">{icon}</span>
        <p className="text-[10px] uppercase tracking-wide font-semibold">{label}</p>
      </div>
      <p className={cn('mt-1 text-[16px] font-bold tabular-nums leading-tight', tone)}>
        {value}
      </p>
    </div>
  );
}

function RankBadge({ rank }) {
  if (rank === 1) {
    return (
      <span className="w-9 h-9 shrink-0 rounded-full bg-gradient-to-br from-warning to-warning/60 text-white grid place-items-center shadow-fly-sm">
        <Crown size={16} strokeWidth={2.4} />
      </span>
    );
  }
  if (rank === 2 || rank === 3) {
    const opacity = rank === 2 ? '60' : '40';
    return (
      <span
        className={`w-9 h-9 shrink-0 rounded-full text-white grid place-items-center bg-gradient-to-br from-warning/${opacity} to-warning/20`}
      >
        <Medal size={16} strokeWidth={2.4} />
      </span>
    );
  }
  return (
    <span className="w-9 h-9 shrink-0 rounded-full bg-bg-elev text-ink-muted grid place-items-center text-[13px] font-bold tabular-nums">
      {rank}
    </span>
  );
}

function LeaderRow({ entry, isSuper, tabDef, onClick }) {
  const name = entry.first_name
    || (entry.username ? `@${entry.username}` : `#${entry.telegram_id}`);
  const canOpen = entry.user_id != null;
  const mainValue = entry[tabDef.sortKey] || 0;
  // Дополнительные стат-цифры под именем зависят от активной вкладки.
  const subline = [];
  if (tabDef.sortKey !== 'invited_count' && entry.invited_count > 0) {
    subline.push(`${fmtNum(entry.invited_count)} приглашено`);
  }
  if (tabDef.sortKey !== 'paid_count' && entry.paid_count > 0) {
    subline.push(`${fmtNum(entry.paid_count)} оплат`);
  }
  if (tabDef.sortKey !== 'total_bonus' && isSuper && entry.total_bonus > 0) {
    subline.push(`${fmtRub(entry.total_bonus)} бонусов`);
  }

  return (
    <button
      onClick={canOpen ? onClick : undefined}
      disabled={!canOpen}
      className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5 disabled:active:bg-transparent transition-colors"
    >
      <RankBadge rank={entry.rank} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <p className="text-[14px] font-semibold text-ink leading-tight truncate">
            {name}
          </p>
          {entry.username && entry.first_name && (
            <span className="text-[11px] text-ink-soft truncate">@{entry.username}</span>
          )}
        </div>
        <p className="text-[11px] text-ink-muted truncate mt-0.5">
          TG: {entry.telegram_id}
          {subline.length > 0 && <span className="ml-2">· {subline.join(' · ')}</span>}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-[20px] font-bold text-ink tabular-nums leading-none">
          {tabDef.formatValue(mainValue)}
        </p>
        <p className="text-[10px] uppercase tracking-wide text-ink-soft font-semibold mt-0.5">
          {tabDef.valueLabel}
        </p>
      </div>
      {canOpen && <ChevronRight size={16} strokeWidth={2} className="shrink-0 text-ink-soft" />}
    </button>
  );
}
