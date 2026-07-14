import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Smartphone, CreditCard, RefreshCw, AlertCircle, ExternalLink } from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { cn } from '../lib/cn';
import { adminGetProvidersBalance } from '../api';
import { tg } from '../lib/tg';

const CURRENCY_SIGN = { USD: '$', EUR: '€', RUB: '₽', GBP: '£' };

function fmtCurrency(value, currency = 'USD') {
  const sign = CURRENCY_SIGN[currency] || '';
  const n = Number(value || 0);
  const txt = n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${sign}${txt}`;
}

export default function AdminProviders() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastFetchedAt, setLastFetchedAt] = useState(null);

  const load = useCallback(async () => {
    try {
      const d = await adminGetProvidersBalance();
      setData(d);
      setLastFetchedAt(new Date());
    } catch (e) {
      setData({ esim: { error: e?.message || 'Не удалось загрузить' }, cards: { error: e?.message || 'Не удалось загрузить' } });
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    if (refreshing) return;
    tg.hapticImpact('light');
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const fetchedAgo = lastFetchedAt
    ? Math.round((Date.now() - lastFetchedAt.getTime()) / 1000)
    : null;

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => navigate('/admin')} />

      <div className="px-safe pt-2 pb-8">
        <div className="flex items-center justify-between">
          <h1 className="text-[24px] font-bold text-ink tracking-tight">Провайдеры</h1>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="w-9 h-9 rounded-full bg-bg-card border border-line-card grid place-items-center text-ink-muted active:bg-violet/5"
            aria-label="Обновить"
          >
            <RefreshCw size={16} strokeWidth={2.2} className={refreshing ? 'animate-spin' : ''} />
          </button>
        </div>
        <p className="mt-1 text-[14px] text-ink-muted">
          Остатки на балансах личных кабинетов
          {fetchedAgo != null && fetchedAgo < 60 && ` · обновлено ${fetchedAgo}с назад`}
          {fetchedAgo != null && fetchedAgo >= 60 && ` · обновлено ${Math.round(fetchedAgo/60)} мин назад`}
        </p>

        {loading ? (
          <>
            <Skeleton className="mt-5 h-[140px] rounded-xl" />
            <Skeleton className="mt-3 h-[140px] rounded-xl" />
          </>
        ) : (
          <>
            <ProviderCard
              title="Провайдер eSIM"
              subtitle="eSIM Access — поставщик тарифов"
              Icon={Smartphone}
              tone="violet"
              error={data?.esim?.error}
              balances={data?.esim?.balance_usd != null
                ? [{ total: data.esim.balance_usd, currency: data.esim.currency || 'USD' }]
                : []
              }
              providerUrl="https://esimaccess.com/dashboard"
            />
            <ProviderCard
              title="Провайдер карт"
              subtitle="CardsPro — эмитент виртуальных и физических карт"
              Icon={CreditCard}
              tone="warning"
              error={data?.cards?.error}
              balances={data?.cards?.balances || []}
              providerUrl="https://wasabicard.com/dashboard"
            />
          </>
        )}
      </div>
    </Screen>
  );
}

function ProviderCard({ title, subtitle, Icon, tone, balances, error, providerUrl }) {
  const toneClass = tone === 'warning'
    ? 'bg-warning/10 text-warning'
    : 'bg-violet/10 text-violet';
  return (
    <div className="mt-5 rounded-xl bg-bg-card border border-line-card overflow-hidden">
      <div className="p-4 flex items-start gap-3">
        <span className={cn('shrink-0 w-11 h-11 rounded-xl grid place-items-center', toneClass)}>
          <Icon size={20} strokeWidth={2.2} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-bold text-ink leading-tight">{title}</p>
          <p className="mt-0.5 text-[12px] text-ink-muted leading-snug">{subtitle}</p>
        </div>
      </div>

      <div className="border-t border-line-card p-4">
        {error ? (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-error/10 border border-error/30">
            <AlertCircle size={16} strokeWidth={2.2} className="text-error shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold text-ink">Не удалось получить баланс</p>
              <p className="mt-0.5 text-[11px] text-ink-muted break-all">{error}</p>
            </div>
          </div>
        ) : balances.length === 0 ? (
          <p className="text-[13px] text-ink-muted text-center py-3">Нет данных</p>
        ) : (
          <div className="space-y-2">
            {balances.map((b, i) => {
              const isLow = b.currency === 'USD' && b.total < 5;
              return (
                <div key={`${b.currency}-${i}`} className="flex items-end justify-between gap-3">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-ink-soft">
                    Баланс {b.currency}
                  </p>
                  <p className={cn(
                    'text-[24px] font-bold tabular-nums leading-none',
                    isLow ? 'text-error' : 'text-ink',
                  )}>
                    {fmtCurrency(b.total, b.currency)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {providerUrl && (
        <a
          href={providerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 px-4 py-3 border-t border-line-card text-[12px] font-semibold text-ink-soft active:bg-violet/5"
        >
          Открыть кабинет провайдера
          <ExternalLink size={13} strokeWidth={2.2} />
        </a>
      )}
    </div>
  );
}
