import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  RefreshCw,
  SlidersHorizontal,
  ChevronDown,
  Globe,
  Check,
  Star,
  Info,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { Input } from '../components/ui/Input';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { Skeleton } from '../components/ui/Skeleton';
import { FadeSwap } from '../components/ui/FadeSwap';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { getCountries, cachedGetCountries } from '../api';
import { goBack } from '../lib/nav';

const REGION_ICONS = {
  EU: '🇪🇺', AF: '🌍', AS: '🌏', SA: '🌎', NA: '🌎',
  GL: '🌐', ME: '🕌', CB: '🏝️', CN: '🇨🇳', SGMYTH: '🌏', CNJPKR: '🌏',
};

function getRegionIcon(code) {
  if (!code) return '🌐';
  for (const [prefix, icon] of Object.entries(REGION_ICONS)) {
    if (code.startsWith(prefix)) return icon;
  }
  return '🌐';
}

function getFavorites() {
  try { return JSON.parse(localStorage.getItem('fav_countries') || '[]'); } catch { return []; }
}
function toggleFavorite(id) {
  const favs = getFavorites();
  const next = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id];
  localStorage.setItem('fav_countries', JSON.stringify(next));
  return next;
}

const SORT_OPTIONS = [
  { key: 'default', label: 'По умолчанию' },
  { key: 'cheap', label: 'Сначала дешёвые' },
  { key: 'expensive', label: 'Сначала дорогие' },
  { key: 'popular', label: 'Популярные' },
  { key: 'az', label: 'А → Я' },
];

const CONTINENT_FILTERS = [
  { key: 'all', label: 'Все', codes: null },
  { key: 'europe', label: 'Европа', codes: ['DE','FR','IT','ES','GB','PT','NL','BE','AT','CH','SE','NO','DK','FI','PL','CZ','GR','IE','HR','HU','RO','BG','SK','SI','LT','LV','EE','LU','MT','CY','IS','AL','BA','ME','MK','RS','XK','MD','UA','BY'] },
  { key: 'asia', label: 'Азия', codes: ['CN','JP','KR','TH','VN','MY','SG','ID','PH','IN','LK','BD','NP','KH','LA','MM','MN','KZ','UZ','KG','TJ','TW','HK','MO'] },
  { key: 'middleeast', label: 'Б. Восток', codes: ['AE','TR','SA','QA','BH','KW','OM','JO','LB','IL','EG','IQ','IR'] },
  { key: 'americas', label: 'Америка', codes: ['US','CA','MX','BR','AR','CL','CO','PE','EC','UY','PY','BO','CR','PA','DO','PR','JM','TT','GT','HN','SV','NI','CU'] },
  { key: 'africa', label: 'Африка', codes: ['ZA','MA','TN','KE','NG','GH','TZ','ET','SN','CI','CM','UG','MZ','MG','MU','SC'] },
  { key: 'oceania', label: 'Океания', codes: ['AU','NZ','FJ','PG'] },
];

function sortCountries(list, sortKey) {
  const sorted = [...list];
  switch (sortKey) {
    case 'cheap':
      return sorted.sort((a, b) => parseFloat(a.min_price || 0) - parseFloat(b.min_price || 0));
    case 'expensive':
      return sorted.sort((a, b) => parseFloat(b.min_price || 0) - parseFloat(a.min_price || 0));
    case 'popular':
      return sorted.sort((a, b) => (b.order_count || 0) - (a.order_count || 0));
    case 'az':
      return sorted.sort((a, b) => (a.name_ru || a.name || '').localeCompare(b.name_ru || b.name || '', 'ru'));
    default:
      return sorted;
  }
}

function CountryRow({ country, isSelected, isFav, onClick, onFav, last }) {
  const code = country.code?.toLowerCase();
  const isFlagAvailable = code && code.length === 2 && /^[a-z]{2}$/.test(code);
  return (
    <button
      onClick={() => onClick(country)}
      className={cn(
        'w-full flex items-center gap-3 px-4 py-3.5 transition-colors duration-100 text-left',
        !last && 'border-b border-line-card',
        isSelected ? 'bg-violet/5' : 'active:bg-lavender-tint/50',
      )}
    >
      {isFlagAvailable ? (
        <img
          src={`https://flagcdn.com/w160/${code}.png`}
          alt={country.code}
          loading="lazy"
          decoding="async"
          className="w-9 h-7 rounded-md object-cover shadow-fly-sm shrink-0"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      ) : (
        <span className="shrink-0 w-9 h-7 rounded-md bg-violet/10 grid place-items-center text-[18px]">
          {getRegionIcon(country.code)}
        </span>
      )}
      <div className="flex-1 min-w-0">
        <p className={cn('text-[14px] font-semibold truncate', isSelected ? 'text-violet' : 'text-ink')}>
          {country.name_ru || country.name}
        </p>
        {country.min_price && parseFloat(country.min_price) > 0 && (
          <p className="text-[12px] text-ink-muted mt-0.5">
            от {parseFloat(country.min_price).toFixed(0)} ₽
          </p>
        )}
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          tg.hapticImpact('light');
          onFav(country.id);
        }}
        className="shrink-0 w-8 h-8 rounded-full grid place-items-center text-ink-soft active:scale-90 transition-transform"
        aria-label="favorite"
      >
        <Star
          size={16}
          strokeWidth={2}
          className={cn('transition-colors', isFav ? 'fill-warning text-warning' : 'text-ink-soft')}
        />
      </button>
      {isSelected && (
        <div className="shrink-0 w-5 h-5 rounded-full bg-violet flex items-center justify-center">
          <Check size={11} strokeWidth={2.5} className="text-white" />
        </div>
      )}
    </button>
  );
}

function SelectCountry() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [countries, setCountries] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [favs, setFavs] = useState(getFavorites());
  const [refreshing, setRefreshing] = useState(false);
  const [sort, setSort] = useState('default');
  const [priceFrom, setPriceFrom] = useState('');
  const [priceTo, setPriceTo] = useState('');
  const [continent, setContinent] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const searchRef = useRef(null);

  const isRegion = false;

  const fetchCountries = useCallback(async (force = false) => {
    if (!force) setLoading(true);
    setError(null);
    try {
      const data = search
        ? await getCountries(search, isRegion)
        : await cachedGetCountries('', isRegion);
      setCountries(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, isRegion]);

  useEffect(() => {
    const timer = setTimeout(fetchCountries, 300);
    return () => clearTimeout(timer);
  }, [fetchCountries]);

  const handleFav = (id) => {
    setFavs(toggleFavorite(id));
  };

  const handleRefresh = () => {
    tg.hapticImpact('light');
    setRefreshing(true);
    localStorage.removeItem(`countries_${isRegion}`);
    fetchCountries(true);
  };

  const handleContinue = () => {
    if (selected) {
      tg.hapticImpact('medium');
      navigate(`/plans/${selected.id}`);
    }
  };

  // Apply filters & sort
  const filtered = countries.filter((c) => {
    const price = parseFloat(c.min_price || 0);
    if (priceFrom && price < parseFloat(priceFrom)) return false;
    if (priceTo && price > parseFloat(priceTo)) return false;
    if (continent !== 'all') {
      const cont = CONTINENT_FILTERS.find((f) => f.key === continent);
      if (cont?.codes && !cont.codes.includes(c.code?.toUpperCase())) return false;
    }
    return true;
  });
  const sorted = sortCountries(filtered, sort);
  const favCountries = sorted.filter((c) => favs.includes(c.id));
  const otherCountries = sorted.filter((c) => !favs.includes(c.id));
  const hasActiveFilters = sort !== 'default' || priceFrom || priceTo || continent !== 'all';
  const activeFiltersCount = [sort !== 'default' && 1, (priceFrom || priceTo) && 1, continent !== 'all' && 1].filter(Boolean).length;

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
                <span className="text-[24px] font-bold text-white leading-none">1</span>
              </div>
            </div>
          </div>

          <h2 className="mt-2 text-[22px] font-bold text-ink text-center tracking-tight">
            Выберите страну
          </h2>
          <p className="mt-1.5 text-[14px] text-ink-muted text-center leading-snug">
            Оставайтесь онлайн за границей с арендой eSIM
          </p>

          {/* Info banner */}
          <div className="mt-4 flex items-start gap-3 p-3.5 rounded-xl bg-bg-card border border-violet/20">
            <Info size={16} strokeWidth={2} className="text-violet mt-0.5 shrink-0" />
            <p className="text-[13px] text-ink-muted leading-snug">
              eSIM работают только в выбранной локации и могут не работать за её пределами.
            </p>
          </div>

          {/* Search */}
          <div className="mt-4" ref={searchRef}>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => {
                setTimeout(() => {
                  searchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 250);
              }}
              placeholder="Поиск..."
              iconLeft={<Search size={17} strokeWidth={2} />}
              iconRight={
                search ? (
                  <button
                    onClick={() => setSearch('')}
                    className="w-6 h-6 rounded-full bg-bg-elev grid place-items-center text-ink-soft active:scale-90 transition-transform"
                    aria-label="clear"
                  >
                    <X size={12} strokeWidth={2.4} />
                  </button>
                ) : null
              }
            />
          </div>

          {/* Filter row */}
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={() => {
                tg.hapticImpact('light');
                setShowFilters(!showFilters);
              }}
              className={cn(
                'flex-1 flex items-center justify-between px-3.5 h-11 rounded-xl border transition-colors',
                hasActiveFilters
                  ? 'bg-violet/10 border-violet/30 text-violet'
                  : 'bg-bg-card border-line-card text-ink-muted',
              )}
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal size={15} strokeWidth={2.2} />
                <span className="text-[13px] font-semibold">Фильтры и сортировка</span>
                {activeFiltersCount > 0 && (
                  <span className="bg-violet text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none">
                    {activeFiltersCount}
                  </span>
                )}
              </span>
              <ChevronDown
                size={14}
                strokeWidth={2.2}
                className={cn('transition-transform', showFilters && 'rotate-180')}
              />
            </button>
            <button
              onClick={handleRefresh}
              className="shrink-0 w-11 h-11 rounded-xl bg-bg-card border border-line-card grid place-items-center text-violet active:scale-95 transition-transform"
              aria-label="refresh"
            >
              <RefreshCw size={15} strokeWidth={2.2} className={refreshing ? 'animate-spin' : ''} />
            </button>
          </div>

          {/* Filter panel */}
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
                  {/* Sort */}
                  <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
                    Сортировка
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {SORT_OPTIONS.map((s) => (
                      <button
                        key={s.key}
                        onClick={() => {
                          tg.hapticImpact('light');
                          setSort(s.key);
                        }}
                        className={cn(
                          'px-3.5 py-2 rounded-full text-[12px] font-semibold transition-colors',
                          sort === s.key
                            ? 'bg-violet text-white shadow-fly-sm'
                            : 'bg-bg-elev text-ink-muted',
                        )}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  {/* Price */}
                  <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
                    Цена (от — до, ₽)
                  </p>
                  <div className="flex items-center gap-2 mb-4">
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="от"
                      value={priceFrom}
                      onChange={(e) => setPriceFrom(e.target.value)}
                      className={cn(
                        'flex-1 h-11 px-3.5 rounded-xl bg-bg-elev text-ink text-[14px] outline-none border transition-colors',
                        priceFrom ? 'border-violet/40' : 'border-transparent',
                      )}
                    />
                    <span className="text-ink-soft">—</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="до"
                      value={priceTo}
                      onChange={(e) => setPriceTo(e.target.value)}
                      className={cn(
                        'flex-1 h-11 px-3.5 rounded-xl bg-bg-elev text-ink text-[14px] outline-none border transition-colors',
                        priceTo ? 'border-violet/40' : 'border-transparent',
                      )}
                    />
                  </div>

                  {/* Continent */}
                  <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
                    Регион мира
                  </p>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {CONTINENT_FILTERS.map((f) => (
                      <button
                        key={f.key}
                        onClick={() => {
                          tg.hapticImpact('light');
                          setContinent(f.key);
                        }}
                        className={cn(
                          'px-3.5 py-2 rounded-full text-[12px] font-semibold transition-colors',
                          continent === f.key
                            ? 'bg-violet text-white shadow-fly-sm'
                            : 'bg-bg-elev text-ink-muted',
                        )}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {hasActiveFilters && (
                      <button
                        onClick={() => {
                          setSort('default');
                          setPriceFrom('');
                          setPriceTo('');
                          setContinent('all');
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
                      Показать ({sorted.length})
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Country list */}
          <div className="mt-4 min-h-[200px]">
            <FadeSwap swapKey={loading ? 'loading' : error ? 'error' : countries.length === 0 ? 'empty' : 'ready'}>
            {loading ? (
              <div className="rounded-xl bg-bg-card overflow-hidden">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className={cn('flex items-center gap-3 px-4 py-3.5', i < 5 && 'border-b border-line-card')}>
                    <Skeleton className="w-9 h-7 rounded-md" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-1/2 rounded" />
                      <Skeleton className="h-3 w-1/3 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="rounded-xl bg-bg-card py-12 text-center">
                <div className="w-14 h-14 rounded-full bg-error/10 grid place-items-center mx-auto mb-3">
                  <X size={22} strokeWidth={2.2} className="text-error" />
                </div>
                <p className="text-[14px] text-ink-muted">{error}</p>
              </div>
            ) : countries.length === 0 ? (
              <div className="rounded-xl bg-bg-card py-12 text-center">
                <Globe size={28} strokeWidth={1.6} className="mx-auto mb-3 text-ink-soft" />
                <p className="text-[14px] text-ink-muted">Ничего не найдено</p>
              </div>
            ) : (
              <>
                {/* Favorites */}
                {favCountries.length > 0 && !search && (
                  <>
                    <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Star size={11} strokeWidth={2.5} className="fill-warning text-warning" />
                      Избранное
                    </p>
                    <div className="rounded-xl bg-bg-card overflow-hidden mb-4">
                      {favCountries.map((c, i) => (
                        <CountryRow
                          key={c.id}
                          country={c}
                          isSelected={selected?.id === c.id}
                          isFav
                          onClick={setSelected}
                          onFav={handleFav}
                          last={i === favCountries.length - 1}
                        />
                      ))}
                    </div>
                  </>
                )}

                {!search && favCountries.length > 0 && (
                  <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
                    Все страны
                  </p>
                )}
                <div className="rounded-xl bg-bg-card overflow-hidden">
                  {(search ? countries : otherCountries).map((c, i, arr) => (
                    <CountryRow
                      key={c.id}
                      country={c}
                      isSelected={selected?.id === c.id}
                      isFav={favs.includes(c.id)}
                      onClick={setSelected}
                      onFav={handleFav}
                      last={i === arr.length - 1}
                    />
                  ))}
                </div>
              </>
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

export default SelectCountry;
