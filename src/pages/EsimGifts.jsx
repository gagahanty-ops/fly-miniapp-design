import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Gift,
  ChevronRight,
  ChevronLeft,
  Check,
  AtSign,
  Globe,
  Search,
  X,
  Package,
  Zap,
  Wallet,
  CreditCard,
  Bitcoin,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { Input } from '../components/ui/Input';
import { PageHeader } from '../components/tg/PageHeader';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { PickRecipientButton } from '../components/gift/PickRecipientButton';
import { Skeleton } from '../components/ui/Skeleton';
import { FadeSwap } from '../components/ui/FadeSwap';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { goBack } from '../lib/nav';
import { applySurchargeDisplay } from '../lib/paymentSurcharge';
import {
  getCountries,
  cachedGetCountries,
  getPlans,
  createEsimGift,
  listMyEsimGifts,
  cancelEsimGift,
  getEsimGiftPending,
} from '../api';
import { openBotPayment } from '../lib/payFlow';

const GIFT_PAY_METHODS = [
  { id: 'balance', icon: Wallet, label: 'С баланса', sub: 'Без комиссии · мгновенно' },
  { id: 'card', icon: CreditCard, label: 'Картой', sub: 'Visa · Mastercard · МИР' },
  { id: 'sbp', icon: Zap, label: 'СБП', sub: 'Комиссия +10%' },
  { id: 'crypto', icon: Bitcoin, label: 'Криптовалюта', sub: 'Комиссия +10%' },
  { id: 'foreign', icon: Globe, label: 'Зарубежная карта', sub: 'Комиссия +10%' },
];

const STATUS_CFG = {
  active:  { label: 'Активна',  cls: 'bg-success/10 text-success' },
  pending: { label: 'Ожидает',  cls: 'bg-warning/10 text-warning' },
  expired: { label: 'Истёк',    cls: 'bg-error/10 text-error' },
};

function formatDataShort(mb) {
  if (!mb) return '—';
  return mb >= 1024 ? `${(mb / 1024).toFixed(0)} ГБ` : `${mb} МБ`;
}

function durationLabel(days) {
  const d = Number(days);
  if (d === 1) return '1 день';
  if (d >= 2 && d <= 4) return `${d} дня`;
  return `${d} дней`;
}

function EsimGifts() {
  const navigate = useNavigate();
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [gifts, setGifts] = useState([]);
  const [giftsLoading, setGiftsLoading] = useState(true);

  // Country search state
  const [tab, setTab] = useState('countries');
  const [search, setSearch] = useState('');
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Picker state
  const [pickedCountry, setPickedCountry] = useState(null);
  const [pickedPlan, setPickedPlan] = useState(null);
  const [selectedGift, setSelectedGift] = useState(null);

  const isRegion = tab === 'regions';

  const fetchCountries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = search
        ? await getCountries(search, isRegion)
        : await cachedGetCountries('', isRegion);
      setCountries(data || []);
    } catch (err) {
      setError(err.message || 'Не удалось загрузить страны');
    } finally {
      setLoading(false);
    }
  }, [search, isRegion]);

  useEffect(() => {
    const t = setTimeout(fetchCountries, 300);
    return () => clearTimeout(t);
  }, [fetchCountries]);

  const refreshGifts = useCallback(async () => {
    try {
      const data = await listMyEsimGifts();
      setGifts(Array.isArray(data) ? data : []);
    } catch (err) {
      // History is non-critical — silent
    } finally {
      setGiftsLoading(false);
    }
  }, []);

  useEffect(() => { refreshGifts(); }, [refreshGifts]);

  const handleCancelGift = useCallback(async (giftId) => {
    try {
      await cancelEsimGift(giftId);
      tg.hapticNotify('success');
      setSelectedGift(null);
      await refreshGifts();
    } catch (err) {
      alert(err?.message || 'Не удалось отменить подарок');
    }
  }, [refreshGifts]);

  const closePicker = () => {
    setPickedCountry(null);
    setPickedPlan(null);
  };

  return (
    <>
      <Screen contentClassName="pb-cta-screen">
        <PageHeader
          onBack={() => goBack(navigate, '/esim')}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">Подарить eSIM</h1>
            <p className="mt-1 text-[14px] text-ink-muted leading-snug">
              Выберите страну и тариф — друг получит QR-код в Telegram
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1], delay: 0.06 }}
            className="mt-5 rounded-xl overflow-hidden p-5 text-white relative"
            style={{
              background: 'linear-gradient(135deg, #8A6FFF 0%, #6D4BFF 55%, #5232E6 100%)',
              boxShadow: '0 12px 32px -8px rgba(109, 75, 255, 0.4)',
            }}
          >
            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/15 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-12 -left-10 w-44 h-44 rounded-full bg-violet/20 blur-2xl pointer-events-none" />
            <div className="relative flex items-center gap-4">
              <div className="shrink-0 w-14 h-14 rounded-xl bg-white/20 backdrop-blur-sm grid place-items-center">
                <Gift size={26} strokeWidth={2} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[16px] font-bold leading-tight">eSIM в подарок</p>
                <p className="mt-1 text-[12px] text-white/85 leading-snug">
                  Полный каталог: 200+ стран и регионов, любые объёмы трафика
                </p>
              </div>
            </div>
          </motion.div>

          {/* Tabs */}
          <div className="mt-5 flex rounded-xl bg-bg-card p-1 gap-1">
            {[
              { key: 'countries', label: 'Страны' },
              { key: 'regions', label: 'Регионы' },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => { tg.hapticImpact('light'); setTab(t.key); }}
                className={cn(
                  'flex-1 h-9 rounded-lg text-[13px] font-semibold transition-all',
                  tab === t.key ? 'bg-violet text-white shadow-fly-sm' : 'text-ink-muted',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="mt-3">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isRegion ? 'Поиск региона...' : 'Поиск страны...'}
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
                <div className="rounded-xl bg-bg-card overflow-hidden">
                  {countries.map((c, i, arr) => (
                    <CountryRow
                      key={c.id}
                      country={c}
                      onClick={() => { tg.hapticImpact('medium'); setPickedCountry(c); }}
                      last={i === arr.length - 1}
                    />
                  ))}
                </div>
              )}
            </FadeSwap>
          </div>

          {/* Gift history */}
          <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
            История подарков
          </p>
          {giftsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          ) : gifts.length === 0 ? (
            <div className="rounded-xl bg-bg-card p-6 text-center">
              <Gift size={28} strokeWidth={1.6} className="mx-auto mb-3 text-ink-soft" />
              <p className="text-[14px] text-ink-muted">
                Вы пока никому не дарили eSIM.<br />Самое время поделиться!
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {gifts.map((g) => (
                <GiftHistoryRow key={g.id} gift={g} onClick={() => setSelectedGift(g)} />
              ))}
            </div>
          )}

          <p className="mt-7 px-2 text-[12px] text-ink-soft text-center leading-relaxed">
            Сумма списывается с вашего баланса при отправке. eSIM активируется у получателя — он получит QR-код после принятия подарка.
          </p>
        </div>
      </Screen>

      {/* Country → plan → recipient picker */}
      <Sheet
        open={!!pickedCountry}
        onClose={pickedPlan ? () => setPickedPlan(null) : closePicker}
      >
        {pickedCountry && !pickedPlan && (
          <PlanPickerSheet
            country={pickedCountry}
            onBack={closePicker}
            onPick={(plan) => { tg.hapticImpact('medium'); setPickedPlan(plan); }}
          />
        )}
        {pickedCountry && pickedPlan && (
          <RecipientSheet
            country={pickedCountry}
            plan={pickedPlan}
            onBack={() => setPickedPlan(null)}
            onSuccess={() => { closePicker(); refreshGifts(); }}
            onClose={closePicker}
          />
        )}
      </Sheet>

      <Sheet open={!!selectedGift} onClose={() => setSelectedGift(null)}>
        {selectedGift && (
          <GiftDetailSheet
            gift={selectedGift}
            onCancel={selectedGift.status === 'pending' ? () => handleCancelGift(selectedGift.id) : null}
          />
        )}
      </Sheet>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

function FlagThumb({ code, size = 'md' }) {
  const lc = code?.toLowerCase();
  const isFlag = lc && lc.length === 2 && /^[a-z]{2}$/.test(lc);
  const cls = size === 'sm' ? 'w-9 h-7 rounded-md' : 'w-12 h-12 rounded-xl';
  return (
    <div className={cn('shrink-0 overflow-hidden bg-bg-elev grid place-items-center', cls)}>
      {isFlag ? (
        <img
          src={`https://flagcdn.com/w160/${lc}.png`}
          alt=""
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <Globe size={size === 'sm' ? 16 : 22} strokeWidth={2} className="text-violet" />
      )}
    </div>
  );
}

function CountryRow({ country, onClick, last }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 px-4 py-3.5 text-left active:bg-violet/5 transition-colors',
        !last && 'border-b border-line-card',
      )}
    >
      <FlagThumb code={country.code} size="sm" />
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-semibold text-ink truncate">
          {country.name_ru || country.name}
        </p>
        {country.min_price && parseFloat(country.min_price) > 0 && (
          <p className="text-[12px] text-ink-muted mt-0.5">
            от {parseFloat(country.min_price).toFixed(0)} ₽
          </p>
        )}
      </div>
      <ChevronRight size={16} strokeWidth={2} className="shrink-0 text-ink-soft" />
    </button>
  );
}

function PlanPickerSheet({ country, onBack, onPick }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    getPlans(country.id)
      .then((data) => {
        if (!alive) return;
        setPlans(data?.plans || []);
      })
      .catch((err) => {
        if (!alive) return;
        setError(err.message || 'Не удалось загрузить тарифы');
      })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [country.id]);

  const grouped = (() => {
    const map = new Map();
    plans.forEach((p) => {
      const key = p.duration_days;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(p);
    });
    return Array.from(map.entries())
      .map(([dur, list]) => ({
        duration: Number(dur),
        plans: [...list].sort((a, b) => a.data_mb - b.data_mb),
      }))
      .sort((a, b) => a.duration - b.duration);
  })();

  return (
    <div className="pt-1 pb-2 max-h-[75vh] flex flex-col">
      <div className="flex items-center gap-3 pb-3">
        <button
          onClick={() => { tg.hapticImpact('light'); onBack(); }}
          className="shrink-0 w-9 h-9 grid place-items-center rounded-full bg-bg-elev text-ink active:bg-violet/10"
          aria-label="Назад"
        >
          <ChevronLeft size={18} strokeWidth={2.4} />
        </button>
        <FlagThumb code={country.code} size="sm" />
        <div className="flex-1 min-w-0">
          <h2 className="text-[16px] font-bold text-ink leading-tight truncate">
            {country.name_ru || country.name}
          </h2>
          <p className="text-[12px] text-ink-muted">Выберите тариф для подарка</p>
        </div>
      </div>

      <div className="overflow-y-auto -mx-1 px-1 pb-1">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl bg-bg-elev py-10 text-center">
            <p className="text-[14px] text-ink-muted">{error}</p>
          </div>
        ) : plans.length === 0 ? (
          <div className="rounded-xl bg-bg-elev py-10 text-center">
            <Package size={26} strokeWidth={1.6} className="mx-auto mb-2 text-ink-soft" />
            <p className="text-[14px] text-ink-muted">Нет доступных тарифов</p>
          </div>
        ) : (
          <div className="space-y-4">
            {grouped.map((g) => (
              <div key={g.duration}>
                <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
                  {durationLabel(g.duration)}
                </p>
                <div className="space-y-2">
                  {g.plans.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => onPick(p)}
                      className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-bg-elev border border-line-card text-left active:bg-violet/5 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-violet/10 text-violet grid place-items-center shrink-0">
                          <Zap size={16} strokeWidth={2.2} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[15px] font-semibold text-ink">
                            {formatDataShort(p.data_mb)}
                          </p>
                          <p className="text-[12px] text-ink-muted">{p.duration_days} дн.</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[15px] font-bold text-ink tabular-nums">
                          {Number(p.price).toFixed(0)} ₽
                        </span>
                        <ChevronRight size={16} strokeWidth={2} className="text-ink-soft" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function formatGiftDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' });
  } catch {
    return '';
  }
}

function GiftHistoryRow({ gift, onClick }) {
  const dateLabel = formatGiftDate(gift.created_at);
  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      onClick={() => { tg.hapticImpact('light'); onClick(); }}
      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-bg-card text-left active:bg-violet/5"
    >
      <div className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-violet grid place-items-center">
        <Gift size={18} strokeWidth={2} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-semibold text-ink truncate">{gift.recipient_display || '—'}</p>
        <p className="text-[12px] text-ink-muted truncate">{gift.pack_name}{dateLabel ? ` · ${dateLabel}` : ''}</p>
      </div>
      <GiftStatusBadge status={gift.status} />
      <ChevronRight size={16} strokeWidth={2} className="shrink-0 text-ink-soft" />
    </motion.button>
  );
}

function GiftStatusBadge({ status }) {
  const c = STATUS_CFG[status] ?? { label: status || '—', cls: 'bg-bg-elev text-ink-muted' };
  return (
    <span className={cn('shrink-0 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full', c.cls)}>
      {c.label}
    </span>
  );
}

function ctaLabel(phase, valid, totalRub, method) {
  if (phase === 'submitting') return method === 'balance' ? 'Отправка…' : 'Ждём оплату…';
  if (!valid) return 'Введите username';
  const verb = method === 'balance' ? 'Отправить' : 'Оплатить';
  return `${verb} · ${totalRub.toLocaleString('ru-RU')} ₽`;
}

function RecipientSheet({ country, plan, onBack, onSuccess, onClose }) {
  const [recipient, setRecipient] = useState('');
  const [message, setMessage] = useState('');
  const [method, setMethod] = useState('balance');
  const [phase, setPhase] = useState('idle');
  const [errorMsg, setErrorMsg] = useState(null);
  const timersRef = useRef([]);
  const pollRef = useRef(null);

  useEffect(() => () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    if (pollRef.current) clearInterval(pollRef.current);
  }, []);

  const handle = recipient.trim().replace(/^@+/, '');
  const valid = handle.length >= 3;
  const priceRub = Number(plan.price) || 0;
  const totalRub = applySurchargeDisplay(priceRub, method);

  const pollPending = (pendingId) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const p = await getEsimGiftPending(pendingId);
        if (p?.status === 'paid') {
          clearInterval(pollRef.current);
          pollRef.current = null;
          tg.hapticNotify('success');
          setPhase('done');
          timersRef.current.push(window.setTimeout(() => onSuccess?.(), 900));
        } else if (p?.status === 'canceled') {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setErrorMsg('Платёж отменён');
          setPhase('idle');
          tg.hapticNotify('error');
        }
      } catch (_) {}
    }, 3000);
  };

  const submit = async () => {
    if (!valid || phase !== 'idle') return;
    tg.hapticImpact('medium');
    setPhase('submitting');
    setErrorMsg(null);
    try {
      const r = await createEsimGift({
        planId: plan.id,
        recipientUsername: handle,
        message: message.trim() || null,
        paymentMethod: method,
      });
      if (r?.status === 'paid' || r?.id) {
        tg.hapticNotify('success');
        setPhase('done');
        timersRef.current.push(window.setTimeout(() => onSuccess?.(), 900));
        return;
      }
      if (r?.status === 'pending' && r.pending_id && r.payment_url) {
        openBotPayment({ payment_url: r.payment_url, redirect_url: r.payment_url }, tg);
        pollPending(r.pending_id);
        return;
      }
      throw new Error('Не удалось обработать платёж');
    } catch (err) {
      tg.hapticNotify('error');
      setErrorMsg(err?.message || 'Не удалось отправить подарок');
      setPhase('idle');
    }
  };

  if (phase === 'done') {
    return (
      <div className="pt-6 pb-6 flex flex-col items-center text-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="w-16 h-16 rounded-full bg-violet text-white grid place-items-center shadow-fly-md"
        >
          <Check size={28} strokeWidth={3} />
        </motion.div>
        <h2 className="mt-4 text-[20px] font-bold text-ink">Подарок отправлен</h2>
        <p className="mt-1 text-[14px] text-ink-muted">
          @{handle} получит уведомление в Telegram, когда откроет бота
        </p>
      </div>
    );
  }

  return (
    <div className="pt-1 pb-2">
      <div className="flex items-center gap-3 pb-3">
        <button
          onClick={() => { tg.hapticImpact('light'); onBack(); }}
          className="shrink-0 w-9 h-9 grid place-items-center rounded-full bg-bg-elev text-ink active:bg-violet/10"
          aria-label="Назад"
        >
          <ChevronLeft size={18} strokeWidth={2.4} />
        </button>
        <FlagThumb code={country.code} size="sm" />
        <div className="flex-1 min-w-0">
          <h2 className="text-[16px] font-bold text-ink leading-tight truncate">
            {country.name_ru || country.name}
          </h2>
          <p className="text-[12px] text-ink-muted">
            {formatDataShort(plan.data_mb)} · {plan.duration_days} дн. ·{' '}
            <span className="font-semibold text-ink">{priceRub.toLocaleString('ru-RU')} ₽</span>
          </p>
        </div>
      </div>

      <p className="mt-3 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Telegram-аккаунт получателя
      </p>
      <div className="flex items-center gap-2 px-4 h-[56px] rounded-xl bg-bg-elev border border-line-card focus-within:border-violet transition-colors">
        <AtSign size={18} strokeWidth={2} className="text-ink-soft" />
        <input
          type="text"
          inputMode="text"
          autoCapitalize="none"
          autoCorrect="off"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="username"
          className="flex-1 bg-transparent outline-none text-[16px] font-medium text-ink placeholder:text-ink-soft"
        />
      </div>
      <PickRecipientButton
        service="esim"
        url="https://t.me/ullubiewbot"
        text="Дарю тебе подарок в Fly"
      />

      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Сообщение (необязательно)
      </p>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value.slice(0, 120))}
        rows={2}
        placeholder="Хорошего путешествия!"
        className="w-full px-4 py-3 rounded-xl bg-bg-elev border border-line-card focus:border-violet focus:outline-none text-[14px] text-ink placeholder:text-ink-soft resize-none transition-colors"
      />
      <p className="mt-1 text-right text-[11px] text-ink-soft tabular-nums">{message.length} / 120</p>

      {/* Способ оплаты */}
      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Откуда списать
      </p>
      <div className="space-y-2">
        {GIFT_PAY_METHODS.map((m) => {
          const Icon = m.icon;
          const selected = method === m.id;
          return (
            <motion.button
              key={m.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => { tg.hapticImpact('light'); setMethod(m.id); }}
              className={cn(
                'w-full flex items-center gap-4 p-3.5 rounded-xl transition-all',
                selected
                  ? 'bg-violet/10 border border-violet'
                  : 'bg-bg-elev border border-line-card',
              )}
            >
              <span
                className={cn(
                  'w-10 h-10 rounded-xl grid place-items-center shrink-0',
                  selected ? 'bg-violet text-white' : 'bg-violet/10 text-violet',
                )}
              >
                <Icon size={18} strokeWidth={2} />
              </span>
              <div className="flex-1 text-left min-w-0">
                <p className="text-[14px] font-semibold text-ink">{m.label}</p>
                <p className="text-[12px] text-ink-muted mt-0.5">{m.sub}</p>
              </div>
              <span
                className={cn(
                  'shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center',
                  selected ? 'border-violet bg-violet' : 'border-line-card',
                )}
              >
                {selected && <Check size={11} strokeWidth={3} className="text-white" />}
              </span>
            </motion.button>
          );
        })}
      </div>

      {errorMsg && (
        <p className="mt-3 text-[12px] text-error leading-snug">{errorMsg}</p>
      )}

      <motion.button
        whileTap={valid && phase === 'idle' ? { scale: 0.985 } : undefined}
        onClick={submit}
        disabled={!valid || phase !== 'idle'}
        className={cn(
          'mt-5 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors',
          valid && phase === 'idle'
            ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep'
            : 'bg-bg-elev text-ink-soft'
        )}
      >
        {ctaLabel(phase, valid, totalRub, method)}
      </motion.button>
    </div>
  );
}

function GiftDetailSheet({ gift, onCancel }) {
  const c = STATUS_CFG[gift.status] ?? { label: gift.status || '—', cls: 'bg-bg-elev text-ink-muted' };
  const amount = Number(gift.amount_rub) || 0;
  const dateLabel = formatGiftDate(gift.created_at);
  return (
    <div className="pt-2 pb-2">
      <div className="flex items-center gap-3">
        <div className="shrink-0 w-12 h-12 rounded-xl bg-violet/10 text-violet grid place-items-center">
          <Gift size={22} strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-[18px] font-bold text-ink leading-tight truncate">{gift.recipient_display || '—'}</h2>
          {gift.recipient_username && (
            <p className="text-[12px] text-ink-muted truncate">@{gift.recipient_username}</p>
          )}
        </div>
        <span className={cn('shrink-0 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full', c.cls)}>
          {c.label}
        </span>
      </div>

      {gift.status === 'pending' && !gift.recipient_resolved && (
        <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-warning/10 text-warning text-[12px] leading-snug">
          Получатель ещё не запускал бота. Подарок ждёт его — активируется автоматически, когда он откроет приложение.
        </div>
      )}

      <div className="mt-4 rounded-xl bg-bg-card overflow-hidden">
        <DetailRow label="Тариф" value={gift.pack_name || '—'} />
        <DetailRow label="Сумма" value={`${amount.toLocaleString('ru-RU')} ₽`} bordered />
        {dateLabel && <DetailRow label="Дата" value={dateLabel} bordered />}
      </div>

      {gift.message && (
        <div className="mt-3 px-4 py-3 rounded-xl bg-violet/10">
          <p className="text-[11px] font-semibold text-violet uppercase tracking-wider mb-1">Сообщение</p>
          <p className="text-[14px] text-ink leading-snug">{gift.message}</p>
        </div>
      )}

      {onCancel && (
        <motion.button
          whileTap={{ scale: 0.985 }}
          onClick={() => {
            if (window.confirm('Отменить подарок? Сумма вернётся на ваш баланс.')) {
              onCancel();
            }
          }}
          className="mt-5 w-full h-[48px] rounded-xl bg-error/10 text-error text-[14px] font-semibold"
        >
          Отменить подарок и вернуть деньги
        </motion.button>
      )}
    </div>
  );
}

function DetailRow({ label, value, bordered }) {
  return (
    <div className={cn('flex items-center justify-between gap-3 px-4 py-3.5', bordered && 'border-t border-line-card')}>
      <p className="text-[13px] text-ink-muted">{label}</p>
      <p className="text-[14px] font-semibold text-ink text-right truncate">{value}</p>
    </div>
  );
}

export default EsimGifts;
