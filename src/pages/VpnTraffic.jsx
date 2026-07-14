import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Gauge,
  Sparkles,
  Calendar,
  Wallet,
  CreditCard,
  Zap,
  Bitcoin,
  Globe,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { ProgressBar } from '../components/ui/ProgressBar';
import { FadeSwap } from '../components/ui/FadeSwap';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { getVpnTraffic, buyVpnTraffic, getVpnBalance, getVpnTrafficPending } from '../api';
import {
  openBotPayment,
  preparePaymentWindow,
  rememberPaymentUrl,
} from '../lib/payFlow';
import { closePreparedPaymentWindow } from '../lib/payRedirect';
import { goBack } from '../lib/nav';
import { applySurchargeDisplay, paymentMethodShortLabel } from '../lib/paymentSurcharge';

const PAY_METHODS = [
  { id: 'balance', icon: Wallet, label: 'С баланса', sub: 'Без комиссии · мгновенно' },
  { id: 'card', icon: CreditCard, label: 'Картой', sub: 'Visa · Mastercard · МИР' },
  { id: 'sbp', icon: Zap, label: 'СБП', sub: 'Комиссия +10%' },
  { id: 'crypto', icon: Bitcoin, label: 'Криптовалюта', sub: 'Комиссия +10%' },
  { id: 'foreign', icon: Globe, label: 'Зарубежная карта', sub: 'Комиссия +10%' },
];

function VpnTraffic() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [pendingPayUrl, setPendingPayUrl] = useState(null);
  const [selectedGb, setSelectedGb] = useState(null);
  const [method, setMethod] = useState('balance');
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');
  const pollRef = useRef(null);
  const payCardRef = useRef(null);

  const awaitingPayment = Boolean(pendingPayUrl && buying);
  const payMethodLabel = paymentMethodShortLabel(method);

  const load = async () => {
    try {
      const [t, b] = await Promise.all([getVpnTraffic(), getVpnBalance()]);
      setData(t);
      setBalance(b.balance || 0);
      // pick default selection
      if (t?.packages?.length) {
        setSelectedGb((cur) =>
          cur != null && t.packages.some((p) => p.gb === cur)
            ? cur
            : t.packages[Math.min(1, t.packages.length - 1)].gb,
        );
      }
    } catch (e) {
      setErr(e.message || 'Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  useEffect(() => {
    if (!awaitingPayment || !payCardRef.current) return;
    payCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [awaitingPayment]);

  const selectedPkg = useMemo(() => {
    if (!data) return null;
    return data.packages.find((p) => p.gb === selectedGb) || null;
  }, [data, selectedGb]);

  const enoughBalance = selectedPkg ? balance >= selectedPkg.price : false;
  const totalRub = selectedPkg ? applySurchargeDisplay(selectedPkg.price, method) : 0;
  const canPay = method === 'balance' ? enoughBalance : true;

  const pollPending = (pendingId) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const p = await getVpnTrafficPending(pendingId);
        if (p?.status === 'paid') {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setBuying(false);
          setPendingPayUrl(null);
          setToast(`+${p.gb} ГБ добавлены`);
          tg.hapticNotify('success');
          setTimeout(() => setToast(''), 2200);
          await load();
        } else if (p?.status === 'canceled') {
          clearInterval(pollRef.current);
          pollRef.current = null;
          setBuying(false);
          setPendingPayUrl(null);
          setErr('Платёж отменён');
          tg.hapticNotify('error');
        }
      } catch (_) {}
    }, 3000);
  };

  const handleBuy = async () => {
    if (!selectedPkg || buying) return;
    tg.hapticImpact('medium');
    setBuying(true);
    setErr('');
    setPendingPayUrl(null);
    const prepared = preparePaymentWindow();
    try {
      const r = await buyVpnTraffic(selectedPkg.gb, method);
      if (r?.status === 'paid' || r?.ok) {
        closePreparedPaymentWindow(prepared);
        await load();
        setToast(`+${selectedPkg.gb} ГБ добавлены`);
        tg.hapticNotify('success');
        setTimeout(() => setToast(''), 2200);
        setBuying(false);
        return;
      }
      if (r?.status === 'pending' && r.pending_id && r.payment_url) {
        const url = rememberPaymentUrl(r.pending_id, r);
        setPendingPayUrl(url);
        openBotPayment({ payment_url: r.payment_url, redirect_url: r.payment_url }, tg, prepared);
        pollPending(r.pending_id);
        return;
      }
      closePreparedPaymentWindow(prepared);
      throw new Error('Не удалось обработать платёж');
    } catch (e) {
      closePreparedPaymentWindow(prepared);
      setErr(e.message || 'Не удалось купить пакет');
      tg.hapticNotify('error');
      setBuying(false);
    }
  };

  const pct = data
    ? Math.min(100, (data.used_gb / data.total_quota_gb) * 100)
    : 0;
  const remainingFrac = data
    ? Math.max(0, Math.min(1, data.remaining_gb / data.total_quota_gb))
    : 0;
  const resetDate = data?.reset_at
    ? new Date(data.reset_at).toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: 'long',
      })
    : '—';

  return (
    <Screen contentClassName="pb-cta-screen">
      <PageHeader onBack={() => goBack(navigate)} />

      <div className="px-safe pt-2 pb-8">
        <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">
          Купить трафик
        </h1>
        <p className="mt-1.5 text-[14px] text-ink-muted">
          {awaitingPayment
            ? 'Завершите оплату — ГБ добавятся автоматически'
            : 'Докупай ГБ — расходуются после бесплатного лимита'}
        </p>

        {awaitingPayment && selectedPkg && (
          <motion.div
            ref={payCardRef}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-5 relative overflow-hidden rounded-xl bg-gradient-to-br from-violet to-violet-deep p-5 text-white shadow-fly-md"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full bg-white/10"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-10 -left-6 w-32 h-32 rounded-full bg-white/5"
            />
            <div className="relative">
              <p className="text-[11px] uppercase tracking-wider text-white/75 font-semibold">
                Оплата пакета +{selectedPkg.gb} ГБ
              </p>
              <p className="mt-1 text-[36px] font-bold leading-none tabular-nums">
                {totalRub.toLocaleString('ru-RU')}{' '}
                <span className="text-[20px] font-semibold opacity-80">₽</span>
              </p>
              <span className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse" />
                Ожидаем оплату · {payMethodLabel}
              </span>
              <a
                href={pendingPayUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => tg.hapticImpact('medium')}
                className="mt-5 flex h-[52px] items-center justify-center rounded-xl bg-white text-violet text-[15px] font-bold shadow-fly-sm active:opacity-90"
              >
                Открыть страницу оплаты
              </a>
              <p className="mt-3 text-[12px] text-white/80 text-center leading-snug">
                Если вкладка не открылась — нажмите кнопку выше или внизу экрана
              </p>
            </div>
          </motion.div>
        )}

        <FadeSwap swapKey={loading ? 'loading' : !data ? 'empty' : awaitingPayment ? 'pay' : 'ready'}>
        {loading ? (
          <div className="mt-5 rounded-xl bg-bg-card p-8 text-center">
            <p className="text-[14px] text-ink-muted">Загружаем…</p>
          </div>
        ) : !data ? (
          <div className="mt-5 px-3 py-2.5 rounded-xl bg-error/10 text-error text-[13px]">
            {err || 'Нет данных'}
          </div>
        ) : (
          <div className={cn(awaitingPayment && 'opacity-60 pointer-events-none select-none')}>
          <>
            {/* Aurora usage hero */}
            <motion.div
              className="mt-5 relative aurora-pulse"
            >
              <div
                className="relative rounded-[28px] overflow-hidden text-white px-5 py-6"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(109,75,255,0.95) 0%, rgba(76,40,196,0.92) 100%)',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.10), 0 24px 64px rgba(80,48,200,0.32)',
                }}
              >
                <div
                  aria-hidden
                  className="absolute -top-16 -left-12 w-56 h-56 rounded-full pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(220,180,255,0.35) 0%, transparent 65%)',
                  }}
                />
                <div
                  aria-hidden
                  className="absolute -bottom-20 -right-10 w-64 h-64 rounded-full pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(166,147,255,0.4) 0%, transparent 65%)',
                  }}
                />

                <div className="relative flex items-center gap-3">
                  <span className="shrink-0 w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md grid place-items-center border border-white/30">
                    <Gauge size={22} strokeWidth={2.2} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-widest">
                      <Sparkles size={11} strokeWidth={2.5} />
                      Трафик
                    </p>
                    <p className="text-[12px] text-white/80 mt-1.5">
                      Осталось в этом месяце
                    </p>
                  </div>
                </div>

                <div className="relative mt-3 flex items-baseline gap-1.5">
                  <span className="text-[40px] font-bold tracking-tight leading-none tabular-nums">
                    {data.remaining_gb.toFixed(1)}
                  </span>
                  <span className="text-[16px] font-semibold text-white/85">ГБ</span>
                </div>

                <p className="relative mt-1 text-[12.5px] text-white/75">
                  из {data.total_quota_gb.toFixed(0)} ГБ ({data.free_monthly_gb} бесплатно
                  {data.extra_gb > 0
                    ? ` + ${data.extra_gb.toFixed(0)} докуплено`
                    : ''}
                  )
                </p>

                <ProgressBar
                  value={remainingFrac}
                  tone="success"
                  className="relative mt-3 bg-white/15"
                />

                <div className="relative mt-2.5 flex items-center justify-between text-[11.5px] text-white/80">
                  <span>Использовано: {data.used_gb.toFixed(1)} ГБ</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={11} strokeWidth={2.2} />
                    Сброс {resetDate}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* GB picker */}
            <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
              Сколько ГБ докупить
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {data.packages.map((pkg) => {
                const selected = selectedGb === pkg.gb;
                const per = +(pkg.price / pkg.gb).toFixed(1);
                return (
                  <motion.button
                    key={pkg.gb}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      tg.hapticSelection();
                      setSelectedGb(pkg.gb);
                    }}
                    className={cn(
                      'rounded-xl p-3 text-left transition-all bg-bg-card',
                      selected
                        ? 'ring-2 ring-violet shadow-fly-sm'
                        : 'ring-1 ring-line-card',
                    )}
                  >
                    <div className="flex items-baseline gap-0.5">
                      <span
                        className={cn(
                          'text-[22px] font-bold leading-none tabular-nums',
                          selected ? 'text-violet' : 'text-ink',
                        )}
                      >
                        {pkg.gb}
                      </span>
                      <span className="text-[11px] font-semibold text-ink-soft">
                        ГБ
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] font-bold text-ink tabular-nums">
                      {pkg.price.toLocaleString('ru-RU')} ₽
                    </p>
                    <p className="text-[10.5px] text-ink-soft mt-0.5 tabular-nums">
                      {per} ₽/ГБ
                    </p>
                  </motion.button>
                );
              })}
            </div>

            {/* Summary */}
            {selectedPkg && (
              <div className="mt-4 rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
                <div className="px-4 py-3.5 flex items-center justify-between">
                  <p className="text-[13px] text-ink-muted">Пакет</p>
                  <p className="text-[14px] font-semibold text-ink">
                    +{selectedPkg.gb} ГБ
                  </p>
                </div>
                <div className="px-4 py-3.5 flex items-center justify-between">
                  <p className="text-[13px] text-ink-muted">Итого после покупки</p>
                  <p className="text-[14px] font-semibold text-ink tabular-nums">
                    {(data.remaining_gb + selectedPkg.gb).toFixed(1)} ГБ
                  </p>
                </div>
                {method === 'balance' && (
                  <div className="px-4 py-3.5 flex items-center justify-between">
                    <p className="text-[13px] text-ink-muted">Баланс</p>
                    <p className="text-[14px] font-semibold text-ink tabular-nums">
                      {Math.round(balance).toLocaleString('ru-RU')} ₽
                    </p>
                  </div>
                )}
                <div className="px-4 py-3.5 flex items-center justify-between">
                  <p className="text-[13px] text-ink-muted">К оплате</p>
                  <p className="text-[14px] font-bold text-violet tabular-nums">
                    {totalRub.toLocaleString('ru-RU')} ₽
                  </p>
                </div>
              </div>
            )}

            {/* Payment method picker */}
            <p className="mt-5 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
              Откуда списать
            </p>
            <div className="space-y-2">
              {PAY_METHODS.map((m) => {
                const Icon = m.icon;
                const selected = method === m.id;
                const disabled = m.id === 'balance' && selectedPkg && !enoughBalance;
                return (
                  <motion.button
                    key={m.id}
                    whileTap={!disabled ? { scale: 0.98 } : undefined}
                    onClick={() => {
                      if (disabled) return;
                      tg.hapticImpact('light');
                      setMethod(m.id);
                    }}
                    disabled={disabled}
                    className={cn(
                      'w-full flex items-center gap-4 p-3.5 rounded-xl transition-all',
                      selected
                        ? 'bg-violet/10 border border-violet'
                        : 'bg-bg-card border border-line-card',
                      disabled && 'opacity-50',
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
                      <p className="text-[12px] text-ink-muted mt-0.5">
                        {disabled ? 'Недостаточно средств' : m.sub}
                      </p>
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

            {method === 'balance' && selectedPkg && !enoughBalance && (
              <button
                onClick={() => { tg.hapticImpact('light'); navigate('/vpn/topup'); }}
                className="mt-3 w-full h-12 rounded-xl bg-bg-card border border-violet/30 text-violet text-[14px] font-semibold inline-flex items-center justify-center gap-1.5"
              >
                Пополнить баланс
              </button>
            )}

            {err && (
              <div className="mt-3 px-3 py-2.5 rounded-xl bg-error/10 text-error text-[13px]">
                {err}
              </div>
            )}
          </>
          </div>
        )}
        </FadeSwap>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            exit={{ opacity: 0, y: 8 }}
            className="fixed left-1/2 -translate-x-1/2 bottom-[120px] z-40 px-4 py-2.5 rounded-full bg-success text-white text-[13.5px] font-semibold shadow-fly-md inline-flex items-center gap-1.5"
          >
            <Check size={16} strokeWidth={2.4} />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {data && selectedPkg && (
        awaitingPayment ? (
          <MainButton
            href={pendingPayUrl}
            text={`Перейти к оплате · ${totalRub.toLocaleString('ru-RU')} ₽`}
          />
        ) : (
          <MainButton
            text={
              method === 'balance'
                ? `Купить ${selectedPkg.gb} ГБ за ${totalRub.toLocaleString('ru-RU')} ₽`
                : `Оплатить ${totalRub.toLocaleString('ru-RU')} ₽`
            }
            onClick={handleBuy}
            loading={buying}
            disabled={!canPay || buying}
          />
        )
      )}
    </Screen>
  );
}

export default VpnTraffic;
