import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  Check,
  Info,
  Package,
  Gift,
  ArrowLeft,
  User as UserIcon,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { Input } from '../components/ui/Input';
import { Skeleton } from '../components/ui/Skeleton';
import { Avatar } from '../components/ui/Avatar';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import {
  adminGetCountries,
  adminGetPlans,
  adminGetUserDetail,
  adminIssueUserEsim,
} from '../api';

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

function CountryRow({ country, isSelected, onClick, last }) {
  const code = country.code?.toLowerCase();
  const isFlag = code && code.length === 2 && /^[a-z]{2}$/.test(code);
  return (
    <button
      onClick={() => onClick(country)}
      className={cn(
        'w-full flex items-center gap-3 px-4 py-3.5 transition-colors duration-100 text-left',
        !last && 'border-b border-line-card',
        isSelected ? 'bg-violet/5' : 'active:bg-lavender-tint/50',
      )}
    >
      {isFlag ? (
        <img
          src={`https://flagcdn.com/w160/${code}.png`}
          alt={country.code}
          loading="lazy"
          decoding="async"
          className="w-9 h-7 rounded-md object-cover shadow-fly-sm shrink-0"
        />
      ) : (
        <span className="shrink-0 w-9 h-7 rounded-md bg-violet/10 grid place-items-center text-[18px]">
          🌐
        </span>
      )}
      <div className="flex-1 min-w-0">
        <p className={cn(
          'text-[14px] font-semibold truncate',
          isSelected ? 'text-violet' : 'text-ink',
        )}>
          {country.name_ru || country.name}
        </p>
        <p className="text-[11px] text-ink-soft mt-0.5 font-mono uppercase">
          {country.code}
        </p>
      </div>
      {isSelected && (
        <div className="shrink-0 w-5 h-5 rounded-full bg-violet flex items-center justify-center">
          <Check size={11} strokeWidth={2.5} className="text-white" />
        </div>
      )}
    </button>
  );
}

function PlanRow({ plan, isSelected, onClick }) {
  const days = Number(plan.duration_days) || 0;
  const priceUsd = Number(plan.price) || 0;
  const costUsd = plan.cost_price != null ? Number(plan.cost_price) : null;
  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      onClick={() => {
        try { tg.hapticImpact('light'); } catch (_) {}
        onClick(plan);
      }}
      className={cn(
        'relative w-full rounded-xl px-3.5 py-3 text-left overflow-hidden transition-all duration-base ease-fly',
        isSelected
          ? 'bg-gradient-to-br from-violet to-violet-deep text-white shadow-fly-md ring-2 ring-violet/40'
          : 'bg-bg-card text-ink ring-1 ring-line-card',
      )}
    >
      <div className="relative flex items-center gap-3">
        <span className={cn(
          'shrink-0 w-9 h-9 rounded-lg grid place-items-center transition-colors',
          isSelected
            ? 'bg-white/15 backdrop-blur-md border border-white/25 text-white'
            : 'bg-violet/10 text-violet',
        )}>
          <Package size={16} strokeWidth={2.2} />
        </span>
        <div className="flex-1 min-w-0">
          <p className={cn(
            'text-[15px] font-bold leading-none tracking-tight tabular-nums',
            isSelected ? 'text-white' : 'text-ink',
          )}>
            {formatDataShort(plan.data_mb)}
          </p>
          <p className={cn(
            'text-[11px] mt-1 leading-none',
            isSelected ? 'text-white/80' : 'text-ink-muted',
          )}>
            {durationLabel(days)}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className={cn(
            'text-[15px] font-bold leading-none tabular-nums tracking-tight',
            isSelected ? 'text-white' : 'text-ink',
          )}>
            ${priceUsd.toFixed(2)}
          </p>
          {costUsd != null && (
            <p className={cn(
              'text-[10px] mt-1 leading-none tabular-nums',
              isSelected ? 'text-white/70' : 'text-ink-soft',
            )}>
              себ. ${costUsd.toFixed(2)}
            </p>
          )}
        </div>
      </div>
    </motion.button>
  );
}

function UserChip({ user }) {
  if (!user) return null;
  const name = user.first_name || user.username || String(user.telegram_id);
  return (
    <div className="mt-3 flex items-center gap-3 p-3 rounded-xl bg-bg-card border border-line-card">
      <Avatar name={name} src={user.photo_url} size="md" />
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold text-ink truncate">{name}</p>
        <p className="text-[11px] text-ink-soft truncate">
          {user.username ? `@${user.username} · ` : ''}#{user.telegram_id}
        </p>
      </div>
      <Gift size={16} strokeWidth={2} className="text-violet" />
    </div>
  );
}

export default function AdminIssueEsim() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [userLoading, setUserLoading] = useState(true);

  const [stage, setStage] = useState('country'); // 'country' | 'plan'
  const [search, setSearch] = useState('');
  const [countries, setCountries] = useState([]);
  const [countriesLoading, setCountriesLoading] = useState(true);
  const [selectedCountry, setSelectedCountry] = useState(null);

  const [plans, setPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);

  // Load user info
  useEffect(() => {
    setUserLoading(true);
    adminGetUserDetail(userId)
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setUserLoading(false));
  }, [userId]);

  // Load countries once
  useEffect(() => {
    setCountriesLoading(true);
    adminGetCountries()
      .then((rows) => setCountries(Array.isArray(rows) ? rows : []))
      .catch(() => setCountries([]))
      .finally(() => setCountriesLoading(false));
  }, []);

  // Load plans when country chosen
  useEffect(() => {
    if (!selectedCountry?.id) {
      setPlans([]);
      return;
    }
    let cancelled = false;
    setPlansLoading(true);
    adminGetPlans(selectedCountry.id)
      .then((rows) => { if (!cancelled) setPlans(Array.isArray(rows) ? rows : []); })
      .catch(() => { if (!cancelled) setPlans([]); })
      .finally(() => { if (!cancelled) setPlansLoading(false); });
    return () => { cancelled = true; };
  }, [selectedCountry?.id]);

  const issuablePlans = useMemo(
    () => plans.filter((p) => p.is_active && p.package_code),
    [plans],
  );

  // Group by duration
  const planGroups = useMemo(() => {
    const map = new Map();
    issuablePlans.forEach((p) => {
      const key = p.duration_days;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(p);
    });
    return Array.from(map.entries())
      .map(([dur, list]) => ({
        duration: Number(dur),
        plans: list.sort((a, b) => a.data_mb - b.data_mb),
      }))
      .sort((a, b) => a.duration - b.duration);
  }, [issuablePlans]);

  const filteredCountries = useMemo(() => {
    const issuable = countries.filter((c) => !c.is_region);
    if (!search.trim()) return issuable;
    const q = search.trim().toLowerCase();
    return issuable.filter((c) =>
      (c.name_ru || '').toLowerCase().includes(q)
      || (c.name || '').toLowerCase().includes(q)
      || (c.code || '').toLowerCase().includes(q),
    );
  }, [countries, search]);

  const goToPlans = (country) => {
    try { tg.hapticImpact('light'); } catch (_) {}
    setSelectedCountry(country);
    setSelectedPlan(null);
    setStage('plan');
  };

  const goBackToCountry = useCallback(() => {
    try { tg.hapticImpact('light'); } catch (_) {}
    setStage('country');
    setSelectedPlan(null);
  }, []);

  const handleBack = () => {
    if (stage === 'plan') {
      goBackToCountry();
    } else {
      navigate(`/admin/users/${userId}`);
    }
  };

  const handleConfirm = async () => {
    if (!selectedPlan || busy) return;
    const summary =
      `Выдать ${selectedCountry.name_ru || selectedCountry.name} · `
      + `${formatDataShort(selectedPlan.data_mb)} / ${selectedPlan.duration_days} дн.?\n\n`
      + 'Заказ будет провижинен у провайдера (реальные расходы компании).';
    if (!confirm(summary)) return;
    setBusy(true);
    try {
      const res = await adminIssueUserEsim(userId, {
        plan_id: selectedPlan.id,
        notify,
      });
      try { tg.hapticImpact('medium'); } catch (_) {}
      if (res?.provision_error) {
        alert(`Заказ создан, но провижининг упал: ${res.provision_error}\nИспользуйте «Повтор» в карточке юзера.`);
      } else {
        alert(`eSIM #${res.order_id} выдан${res.iccid ? ` · ICCID ${res.iccid}` : ''}`);
      }
      navigate(`/admin/users/${userId}`);
    } catch (e) {
      alert(e.message || 'Ошибка выдачи');
    } finally {
      setBusy(false);
    }
  };

  const ctaLabel = busy
    ? 'Выдаём…'
    : selectedPlan
      ? `Выдать · $${Number(selectedPlan.price).toFixed(2)}`
      : 'Выберите тариф';

  return (
    <>
      <Screen contentClassName="pb-cta-screen">
        <PageHeader onBack={handleBack} />

        <div className="px-safe pt-2 pb-8">
          {/* Step indicator */}
          <div className="flex items-center justify-center" style={{ height: 110 }}>
            <div className="relative" style={{ width: 110, height: 110 }}>
              <div className="absolute inset-0 rounded-full bg-violet/10" />
              <div className="absolute inset-[14px] rounded-full bg-violet/20" />
              <div className="absolute inset-[28px] rounded-full bg-violet shadow-fly-md flex items-center justify-center">
                <span className="text-[24px] font-bold text-white leading-none">
                  {stage === 'country' ? '1' : '2'}
                </span>
              </div>
            </div>
          </div>

          <h2 className="mt-2 text-[22px] font-bold text-ink text-center tracking-tight">
            {stage === 'country' ? 'Подарить eSIM' : 'Выберите тариф'}
          </h2>
          <p className="mt-1.5 text-[14px] text-ink-muted text-center leading-snug">
            {stage === 'country'
              ? 'Админская выдача — без списания с пользователя'
              : 'Тариф будет провижинен у провайдера'}
          </p>

          {/* Recipient chip */}
          {userLoading ? (
            <Skeleton className="mt-3 h-[60px] rounded-xl" />
          ) : (
            <UserChip user={user} />
          )}

          {/* Info banner */}
          <div className="mt-4 flex items-start gap-3 p-3.5 rounded-xl bg-bg-card border border-warning/20">
            <Info size={16} strokeWidth={2} className="text-warning mt-0.5 shrink-0" />
            <p className="text-[13px] text-ink-muted leading-snug">
              eSIM работает только в выбранной локации. Доступны страны (без регионов),
              для которых есть активные пакеты у eSIM Access.
            </p>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {stage === 'country' && (
              <motion.div
                key="country-stage"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <div className="mt-4">
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Поиск страны…"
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

                <div className="mt-3 rounded-xl bg-bg-card border border-line-card overflow-hidden">
                  {countriesLoading ? (
                    <div className="p-3 space-y-2">
                      <Skeleton className="h-12 rounded-lg" />
                      <Skeleton className="h-12 rounded-lg" />
                      <Skeleton className="h-12 rounded-lg" />
                    </div>
                  ) : filteredCountries.length === 0 ? (
                    <div className="py-8 text-center text-[13px] text-ink-muted">
                      Ничего не найдено
                    </div>
                  ) : (
                    filteredCountries.map((c, i) => (
                      <CountryRow
                        key={c.id}
                        country={c}
                        isSelected={false}
                        onClick={goToPlans}
                        last={i === filteredCountries.length - 1}
                      />
                    ))
                  )}
                </div>
              </motion.div>
            )}

            {stage === 'plan' && (
              <motion.div
                key="plan-stage"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {/* Country header */}
                {selectedCountry && (
                  <button
                    onClick={goBackToCountry}
                    className="mt-4 w-full flex items-center gap-3 p-3 rounded-xl bg-violet/5 border border-violet/20 active:bg-violet/10 transition-colors"
                  >
                    <ArrowLeft size={16} strokeWidth={2} className="text-violet" />
                    {selectedCountry.code && /^[a-z]{2}$/i.test(selectedCountry.code) ? (
                      <img
                        src={`https://flagcdn.com/w80/${selectedCountry.code.toLowerCase()}.png`}
                        alt={selectedCountry.code}
                        loading="lazy"
                        decoding="async"
                        className="w-8 h-6 rounded-md object-cover shadow-fly-sm"
                      />
                    ) : (
                      <span className="w-8 h-6 rounded-md bg-violet/10 grid place-items-center text-[16px]">
                        🌐
                      </span>
                    )}
                    <p className="text-[14px] font-semibold text-ink truncate flex-1 text-left">
                      {selectedCountry.name_ru || selectedCountry.name}
                    </p>
                    <p className="text-[11px] text-violet font-semibold shrink-0">сменить</p>
                  </button>
                )}

                {plansLoading ? (
                  <div className="mt-4 space-y-2">
                    <Skeleton className="h-[68px] rounded-xl" />
                    <Skeleton className="h-[68px] rounded-xl" />
                    <Skeleton className="h-[68px] rounded-xl" />
                  </div>
                ) : planGroups.length === 0 ? (
                  <div className="mt-4 rounded-xl bg-bg-card border border-line-card py-8 text-center text-[13px] text-ink-muted">
                    Нет доступных тарифов с package_code
                  </div>
                ) : (
                  <div className="mt-4 space-y-5">
                    {planGroups.map((g) => (
                      <div key={g.duration}>
                        <p className="ml-2 mb-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
                          {durationLabel(g.duration)}
                        </p>
                        <div className="space-y-2">
                          {g.plans.map((p) => (
                            <PlanRow
                              key={p.id}
                              plan={p}
                              isSelected={selectedPlan?.id === p.id}
                              onClick={setSelectedPlan}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selectedPlan && (
                  <label className="mt-4 flex items-center gap-2 rounded-xl px-3 py-2.5 cursor-pointer bg-bg-card border border-line-card">
                    <input
                      type="checkbox"
                      checked={notify}
                      onChange={(e) => setNotify(e.target.checked)}
                    />
                    <span className="text-[13px] font-semibold text-ink flex-1">
                      Уведомить пользователя в Telegram
                    </span>
                  </label>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Screen>

      {stage === 'plan' && (
        <MainButton
          text={ctaLabel}
          onClick={handleConfirm}
          disabled={!selectedPlan || busy}
          loading={busy}
        />
      )}
    </>
  );
}
