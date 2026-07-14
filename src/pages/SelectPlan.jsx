import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SlidersHorizontal,
  ChevronDown,
  Check,
  Info,
  Package,
  Zap,
  Clock,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { Skeleton } from '../components/ui/Skeleton';
import { FadeSwap } from '../components/ui/FadeSwap';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { getPlans } from '../api';
import { goBack } from '../lib/nav';

function durationLabel(days) {
  const d = Number(days);
  if (d === 1) return '1 день';
  if (d >= 2 && d <= 4) return `${d} дня`;
  return `${d} дней`;
}

function formatDataShort(mb) {
  if (!mb) return '—';
  return mb >= 1024 ? `${(mb / 1024).toFixed(0)} ГБ` : `${mb} МБ`;
}

const VOLUME_FILTERS = [
  { value: 0, label: 'Все' },
  { value: 1024, label: 'от 1 ГБ' },
  { value: 3072, label: 'от 3 ГБ' },
  { value: 5120, label: 'от 5 ГБ' },
  { value: 10240, label: 'от 10 ГБ' },
];

const SORT_OPTIONS = [
  { key: 'default', label: 'По умолчанию' },
  { key: 'cheap', label: 'Сначала дешёвые' },
  { key: 'expensive', label: 'Сначала дорогие' },
  { key: 'data', label: 'Больше трафика' },
];

function PlanRow({ plan, selected, onClick, isBest }) {
  const isSel = selected?.id === plan.id;
  const days = Number(plan.duration_days) || 0;
  const price = Number(plan.price) || 0;
  const perDay = days > 0 ? price / days : null;
  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      onClick={() => {
        tg.hapticImpact('light');
        onClick(plan);
      }}
      className={cn(
        'relative w-full rounded-xl px-3.5 py-2.5 text-left overflow-hidden transition-all duration-base ease-fly',
        isSel
          ? 'bg-gradient-to-br from-violet to-violet-deep text-white shadow-fly-md ring-2 ring-violet/40'
          : 'bg-bg-card text-ink ring-1 ring-line-card hover:ring-violet/30',
      )}
    >
      {isSel && (
        <span
          aria-hidden
          className="absolute -bottom-10 -right-10 w-32 h-32 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(220,180,255,0.28) 0%, transparent 60%)' }}
        />
      )}
      {isBest && (
        <span
          className={cn(
            'absolute top-2 right-2 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full inline-flex items-center gap-0.5 z-10',
            isSel
              ? 'bg-white/25 text-white backdrop-blur-sm'
              : 'bg-gradient-to-br from-violet to-violet-deep text-white shadow-fly-sm',
          )}
        >
          <Zap size={9} strokeWidth={2.6} />
          Лучшее
        </span>
      )}
      <div className="relative flex items-center gap-3">
        <span
          className={cn(
            'shrink-0 w-9 h-9 rounded-lg grid place-items-center transition-colors',
            isSel
              ? 'bg-white/15 backdrop-blur-md border border-white/25 text-white'
              : 'bg-violet/10 text-violet',
          )}
        >
          <Package size={16} strokeWidth={2.2} />
        </span>
        <div className="flex-1 min-w-0">
          <p
            className={cn(
              'text-[15px] font-bold leading-none tracking-tight tabular-nums',
              isSel ? 'text-white' : 'text-ink',
            )}
          >
            {formatDataShort(plan.data_mb)}
          </p>
          <p
            className={cn(
              'text-[11px] mt-1 leading-none',
              isSel ? 'text-white/80' : 'text-ink-muted',
            )}
          >
            {durationLabel(days)}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p
            className={cn(
              'text-[15px] font-bold leading-none tabular-nums tracking-tight',
              isSel ? 'text-white' : 'text-ink',
            )}
          >
            {price.toFixed(0)} ₽
          </p>
          {perDay != null && (
            <p
              className={cn(
                'text-[10px] mt-1 leading-none tabular-nums',
                isSel ? 'text-white/70' : 'text-ink-soft',
              )}
            >
              ≈ {perDay < 1 ? perDay.toFixed(1) : perDay.toFixed(0)} ₽/день
            </p>
          )}
        </div>
      </div>
    </motion.button>
  );
}

function SelectPlan() {
  const { countryId } = useParams();
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [countryInfo, setCountryInfo] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [volFilter, setVolFilter] = useState(0);
  const [sortKey, setSortKey] = useState('default');
  const [showFilters, setShowFilters] = useState(false);
  const [openDuration, setOpenDuration] = useState(null);
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await getPlans(countryId);
        setPlans(data.plans || []);
        setCountryInfo(data.country || null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [countryId]);

  const bestPlanId = useMemo(() => {
    if (plans.length === 0) return null;
    let best = null, bestRatio = 0;
    plans.forEach((p) => {
      const ratio = p.data_mb / Number(p.price || 1);
      if (ratio > bestRatio) { bestRatio = ratio; best = p.id; }
    });
    return best;
  }, [plans]);

  const filtered = useMemo(() => {
    let result = plans.filter((p) => {
      if (volFilter && p.data_mb < volFilter) return false;
      return true;
    });
    switch (sortKey) {
      case 'cheap': result = [...result].sort((a, b) => Number(a.price) - Number(b.price)); break;
      case 'expensive': result = [...result].sort((a, b) => Number(b.price) - Number(a.price)); break;
      case 'data': result = [...result].sort((a, b) => b.data_mb - a.data_mb); break;
      default: break;
    }
    return result;
  }, [plans, volFilter, sortKey]);

  const groups = useMemo(() => {
    const map = new Map();
    filtered.forEach((p) => {
      const key = p.duration_days;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(p);
    });
    const arr = Array.from(map.entries()).map(([dur, list]) => {
      const sorted = [...list].sort((a, b) => a.data_mb - b.data_mb);
      const minPrice = Math.min(...sorted.map((p) => Number(p.price)));
      const maxData = Math.max(...sorted.map((p) => p.data_mb));
      return { duration: Number(dur), plans: sorted, minPrice, maxData };
    });
    arr.sort((a, b) => a.duration - b.duration);
    return arr;
  }, [filtered]);

  // Auto-open the group containing the selected plan
  useEffect(() => {
    if (selected && openDuration !== selected.duration_days) {
      setOpenDuration(selected.duration_days);
    }
  }, [selected]); // eslint-disable-line

  const handleContinue = () => {
    if (selected) {
      tg.hapticImpact('medium');
      navigate(`/payment/${selected.id}`);
    }
  };

  const hasFilters = volFilter || sortKey !== 'default';
  const filterCount = [volFilter && 1, sortKey !== 'default' && 1].filter(Boolean).length;
  const countryCode = countryInfo?.code?.toLowerCase();
  const isCountryFlag = countryCode && countryCode.length === 2 && /^[a-z]{2}$/.test(countryCode);

  return (
    <>
      <Screen contentClassName="pb-cta-screen">
        <PageHeader
          onBack={() => goBack(navigate)}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          {/* Step indicator */}
          <div className="flex items-center justify-center" style={{ height: 120 }}>
            <div className="relative" style={{ width: 120, height: 120 }}>
              <div className="absolute inset-0 rounded-full bg-violet/10" />
              <div className="absolute inset-[16px] rounded-full bg-violet/20" />
              <div className="absolute inset-[32px] rounded-full bg-violet shadow-fly-md flex items-center justify-center">
                <span className="text-[24px] font-bold text-white leading-none">2</span>
              </div>
            </div>
          </div>

          {/* Country title */}
          {countryInfo ? (
            <div className="mt-2 flex items-center gap-3 justify-center">
              {isCountryFlag ? (
                <img
                  src={`https://flagcdn.com/w80/${countryCode}.png`}
                  alt={countryInfo.code}
                  loading="lazy"
                  decoding="async"
                  className="w-9 h-7 rounded-md object-cover shadow-fly-sm"
                />
              ) : (
                <span className="w-9 h-7 rounded-md bg-violet/10 grid place-items-center text-[18px]">🌐</span>
              )}
              <h2 className="text-[22px] font-bold text-ink tracking-tight">
                {countryInfo.name_ru || countryInfo.name}
              </h2>
            </div>
          ) : (
            <h2 className="mt-2 text-[22px] font-bold text-ink text-center tracking-tight">
              Выберите тариф
            </h2>
          )}
          <p className="mt-1.5 text-[14px] text-ink-muted text-center leading-snug">
            Выберите объём данных и срок
          </p>

          {/* Info */}
          <div className="mt-4 flex items-start gap-3 p-3.5 rounded-xl bg-bg-card border border-violet/20">
            <Info size={16} strokeWidth={2} className="text-violet mt-0.5 shrink-0" />
            <p className="text-[13px] text-ink-muted leading-snug">
              Только интернет-трафик. Этот тариф не включает номер телефона.
            </p>
          </div>

          {/* Filters trigger */}
          {!loading && plans.length > 0 && (
            <>
              <button
                onClick={() => {
                  tg.hapticImpact('light');
                  setShowFilters(!showFilters);
                }}
                className={cn(
                  'mt-3 w-full flex items-center justify-between px-3.5 h-11 rounded-xl border transition-colors',
                  hasFilters
                    ? 'bg-violet/10 border-violet/30 text-violet'
                    : 'bg-bg-card border-line-card text-ink-muted',
                )}
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal size={15} strokeWidth={2.2} />
                  <span className="text-[13px] font-semibold">Фильтры и сортировка</span>
                  {filterCount > 0 && (
                    <span className="bg-violet text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none">
                      {filterCount}
                    </span>
                  )}
                </span>
                <ChevronDown
                  size={14}
                  strokeWidth={2.2}
                  className={cn('transition-transform', showFilters && 'rotate-180')}
                />
              </button>

              <AnimatePresence initial={false}>
                {showFilters && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 rounded-xl bg-bg-card p-4 border border-line-card">
                      <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
                        Сортировка
                      </p>
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {SORT_OPTIONS.map((s) => (
                          <button
                            key={s.key}
                            onClick={() => {
                              tg.hapticImpact('light');
                              setSortKey(s.key);
                            }}
                            className={cn(
                              'px-3.5 py-2 rounded-full text-[12px] font-semibold transition-colors',
                              sortKey === s.key
                                ? 'bg-violet text-white shadow-fly-sm'
                                : 'bg-bg-elev text-ink-muted',
                            )}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>

                      <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
                        Объём данных
                      </p>
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {VOLUME_FILTERS.map((f) => (
                          <button
                            key={f.value}
                            onClick={() => {
                              tg.hapticImpact('light');
                              setVolFilter(f.value);
                            }}
                            className={cn(
                              'px-3.5 py-2 rounded-full text-[12px] font-semibold transition-colors',
                              volFilter === f.value
                                ? 'bg-violet text-white shadow-fly-sm'
                                : 'bg-bg-elev text-ink-muted',
                            )}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex gap-2">
                        {hasFilters && (
                          <button
                            onClick={() => {
                              setVolFilter(0);
                              setSortKey('default');
                            }}
                            className="flex-1 h-11 rounded-xl bg-bg-elev text-ink-muted text-[13px] font-semibold"
                          >
                            Сбросить
                          </button>
                        )}
                        <button
                          onClick={() => setShowFilters(false)}
                          className="flex-1 h-11 rounded-xl bg-violet text-white text-[13px] font-semibold shadow-fly-sm"
                        >
                          Показать ({filtered.length})
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}

          {/* Plans */}
          <div className="mt-4 min-h-[200px]">
            <FadeSwap swapKey={loading ? 'loading' : error ? 'error' : filtered.length === 0 ? 'empty' : 'ready'}>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-xl" />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-xl bg-bg-card py-12 text-center">
                <p className="text-[14px] text-ink-muted">{error}</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-xl bg-bg-card py-12 text-center">
                <Package size={28} strokeWidth={1.6} className="mx-auto mb-3 text-ink-soft" />
                <p className="text-[14px] text-ink-muted">
                  {plans.length > 0 ? 'Нет тарифов по фильтру' : 'Нет доступных тарифов'}
                </p>
                {plans.length > 0 && (
                  <button
                    onClick={() => {
                      setVolFilter(0);
                      setSortKey('default');
                    }}
                    className="mt-3 text-violet text-[13px] font-semibold"
                  >
                    Сбросить фильтры
                  </button>
                )}
              </div>
            ) : sortKey !== 'default' ? (
              // Flat list when sort is active
              <div className="space-y-2">
                {filtered.map((p) => (
                  <PlanRow
                    key={p.id}
                    plan={p}
                    selected={selected}
                    onClick={setSelected}
                    isBest={p.id === bestPlanId}
                  />
                ))}
              </div>
            ) : (
              // Grouped accordion by duration
              <div className="space-y-4">
                {groups.map((group) => {
                  const open = openDuration === group.duration;
                  const count = group.plans.length;
                  const countWord = count === 1 ? 'тариф' : count < 5 ? 'тарифа' : 'тарифов';
                  return (
                    <div key={group.duration}>
                      <motion.button
                        whileTap={{ scale: 0.985 }}
                        onClick={() => {
                          tg.hapticImpact('light');
                          setOpenDuration(open ? null : group.duration);
                        }}
                        className={cn(
                          'relative w-full mb-2 px-4 py-3.5 rounded-2xl text-left overflow-hidden transition-all duration-base ease-fly',
                          open
                            ? 'bg-gradient-to-br from-violet to-violet-deep text-white shadow-fly-md ring-2 ring-violet/40'
                            : 'bg-bg-card text-ink ring-1 ring-line-card',
                        )}
                      >
                        {open && (
                          <span
                            aria-hidden
                            className="absolute -top-10 -right-10 w-32 h-32 rounded-full pointer-events-none"
                            style={{ background: 'radial-gradient(circle, rgba(220,180,255,0.28) 0%, transparent 60%)' }}
                          />
                        )}
                        <div className="relative flex items-center gap-3.5">
                          <span
                            className={cn(
                              'shrink-0 w-11 h-11 rounded-xl grid place-items-center transition-colors',
                              open
                                ? 'bg-white/15 backdrop-blur-md border border-white/25 text-white'
                                : 'bg-violet/10 text-violet',
                            )}
                          >
                            <Clock size={18} strokeWidth={2.2} />
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className={cn('text-[16px] font-bold leading-none tracking-tight', open ? 'text-white' : 'text-ink')}>
                              {durationLabel(group.duration)}
                            </p>
                            <p className={cn('mt-1.5 text-[12px] leading-none', open ? 'text-white/80' : 'text-ink-muted')}>
                              {count} {countWord} · от <span className="font-semibold tabular-nums">{group.minPrice.toFixed(0)} ₽</span>
                            </p>
                          </div>
                          <span
                            className={cn(
                              'shrink-0 w-8 h-8 rounded-full grid place-items-center transition-all',
                              open
                                ? 'bg-white/20 text-white'
                                : 'bg-bg-elev text-ink-soft',
                            )}
                          >
                            <ChevronDown
                              size={16}
                              strokeWidth={2.4}
                              className={cn('transition-transform duration-200', open && 'rotate-180')}
                            />
                          </span>
                        </div>
                      </motion.button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-2">
                              {group.plans.map((plan) => (
                                <PlanRow
                                  key={plan.id}
                                  plan={plan}
                                  selected={selected}
                                  onClick={setSelected}
                                  isBest={plan.id === bestPlanId}
                                />
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}
            </FadeSwap>
          </div>
        </div>
      </Screen>

      <MainButton
        text="Продолжить"
        onClick={handleContinue}
        disabled={!selected}
        visible
      />

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

export default SelectPlan;
