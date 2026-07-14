import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Zap,
  Bitcoin,
  Globe,
  Wallet,
  Check,
  Info,
  AlertCircle,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { AutoRenewNotice, LegalNotice } from '../components/AutoRenewNotice';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { createOrder, getBalance, getPlan } from '../api';
import { goBack } from '../lib/nav';
import { openBotPayment, preparePaymentWindow, rememberPaymentUrl, recallPaymentUrl } from '../lib/payFlow';
import { closePreparedPaymentWindow } from '../lib/payRedirect';
import { applySurchargeDisplay } from '../lib/paymentSurcharge';

const METHODS = [
  {
    key: 'sbp',
    icon: Zap,
    title: 'СБП',
    subtitle: 'Комиссия +10%',
  },
  {
    key: 'crypto',
    icon: Bitcoin,
    title: 'Криптовалюта',
    subtitle: 'Комиссия +10% · USDT, BTC, ETH',
  },
  {
    key: 'foreign',
    icon: Globe,
    title: 'Зарубежная карта',
    subtitle: 'Комиссия +10% · Visa · Mastercard',
  },
];

function Payment() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState(null);
  const [method, setMethod] = useState('sbp');
  const [balance, setBalance] = useState(null);
  const [plan, setPlan] = useState(null);
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  useEffect(() => {
    getBalance().then(setBalance).catch(() => {});
    getPlan(planId).then(setPlan).catch(() => {});
  }, []);

  const handlePay = async () => {
    setPaying(true);
    setError(null);
    const prepared = preparePaymentWindow();
    try {
      tg.hapticImpact('heavy');
      const order = await createOrder(planId, method);
      if (order.redirect_url || order.payment_url) {
        if (order.order_id) {
          rememberPaymentUrl(order.order_id, order);
        }
        openBotPayment(order, tg, prepared);
        if (order.order_id) {
          navigate(`/order/${order.order_id}`, {
            state: { paymentUrl: recallPaymentUrl(order.order_id) },
          });
        }
      } else if (order.order_id) {
        closePreparedPaymentWindow(prepared);
        navigate(`/order/${order.order_id}`);
      } else {
        closePreparedPaymentWindow(prepared);
        throw new Error('Не удалось создать заказ');
      }
    } catch (err) {
      closePreparedPaymentWindow(prepared);
      setError(err.message);
      tg.hapticNotify('error');
      setPaying(false);
    }
  };

  const balanceNum = balance ? parseFloat(balance.balance) : 0;
  const planPrice = plan ? Number(plan.price) : 0;
  const planCode = plan?.country?.code?.toLowerCase();
  const isFlag = planCode && planCode.length === 2 && /^[a-z]{2}$/.test(planCode);
  const balanceEnough = balanceNum >= planPrice;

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
                <span className="text-[24px] font-bold text-white leading-none">3</span>
              </div>
            </div>
          </div>

          <h2 className="mt-2 text-[22px] font-bold text-ink text-center tracking-tight">
            Оплата
          </h2>
          <p className="mt-1.5 text-[14px] text-ink-muted text-center leading-snug">
            Выберите способ оплаты и подтвердите заказ
          </p>

          {/* Order summary */}
          {plan && (
            <motion.div
              className="mt-5 rounded-xl bg-bg-card p-4 border border-line-card"
            >
              <div className="flex items-center gap-3">
                {isFlag ? (
                  <img
                    src={`https://flagcdn.com/w80/${planCode}.png`}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="w-10 h-7 rounded-md object-cover shadow-fly-sm"
                  />
                ) : (
                  <span className="w-10 h-7 rounded-md bg-violet/10 grid place-items-center text-[18px]">🌐</span>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-semibold text-ink leading-tight">
                    {plan.data_mb >= 1024 ? `${Math.round(plan.data_mb / 1024)} ГБ` : `${plan.data_mb} МБ`} · {plan.duration_days} дн.
                  </p>
                  <p className="text-[12px] text-ink-muted mt-0.5 truncate">
                    {plan.country?.name_ru || plan.country?.name}
                  </p>
                </div>
                <span className="text-[18px] font-bold text-ink shrink-0 tabular-nums">
                  {planPrice.toFixed(0)} ₽
                </span>
              </div>
            </motion.div>
          )}

          {/* Payment methods */}
          <p className="mt-5 text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
            Способ оплаты
          </p>
          <div className="rounded-xl bg-bg-card overflow-hidden">
            {/* Balance */}
            <button
              onClick={() => {
                tg.hapticImpact('light');
                setMethod('balance');
              }}
              disabled={!balanceEnough}
              className={cn(
                'w-full flex items-center gap-4 px-4 py-4 transition-colors border-b border-line-card text-left disabled:opacity-50',
                method === 'balance' ? 'bg-violet/5' : 'active:bg-lavender-tint/40',
              )}
            >
              <span
                className={cn(
                  'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                  method === 'balance' ? 'bg-violet text-white' : 'bg-violet/10 text-violet',
                )}
              >
                <Wallet size={18} strokeWidth={2} />
              </span>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-[14px] font-semibold text-ink">С баланса</p>
                <p className="text-[12px] text-ink-muted mt-0.5">
                  {balance ? `Доступно: ${balanceNum.toFixed(2)} ₽` : 'Загрузка…'}
                  {balance && !balanceEnough && (
                    <span className="text-error ml-1">· недостаточно</span>
                  )}
                </p>
              </div>
              <div
                className={cn(
                  'w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors shrink-0',
                  method === 'balance' ? 'bg-violet border-violet' : 'border-line-divider bg-bg',
                )}
              >
                {method === 'balance' && <Check size={10} strokeWidth={3} className="text-white" />}
              </div>
            </button>

            {METHODS.map((m, i) => {
              const Icon = m.icon;
              const isSel = method === m.key;
              return (
                <button
                  key={m.key}
                  onClick={() => {
                    tg.hapticImpact('light');
                    setMethod(m.key);
                  }}
                  className={cn(
                    'w-full flex items-center gap-4 px-4 py-4 transition-colors text-left',
                    i < METHODS.length - 1 && 'border-b border-line-card',
                    isSel ? 'bg-violet/5' : 'active:bg-lavender-tint/40',
                  )}
                >
                  <span
                    className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                      isSel ? 'bg-violet text-white' : 'bg-violet/10 text-violet',
                    )}
                  >
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-[14px] font-semibold text-ink">{m.title}</p>
                    <p className="text-[12px] text-ink-muted mt-0.5">{m.subtitle}</p>
                  </div>
                  <div
                    className={cn(
                      'w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors shrink-0',
                      isSel ? 'bg-violet border-violet' : 'border-line-divider bg-bg',
                    )}
                  >
                    {isSel && <Check size={10} strokeWidth={3} className="text-white" />}
                  </div>
                </button>
              );
            })}
          </div>

          {method === 'balance' ? (
            <AutoRenewNotice product="esim" />
          ) : (
            <LegalNotice className="mt-3" product="esim" />
          )}

          {/* Info banner */}
          <div className="mt-4 flex items-start gap-3 p-3.5 rounded-xl bg-bg-card border border-violet/20">
            <Info size={16} strokeWidth={2} className="text-violet mt-0.5 shrink-0" />
            <p className="text-[13px] text-ink-muted leading-snug">
              После оплаты eSIM будет выпущена автоматически и появится в разделе «Мои eSIM».
            </p>
          </div>

          {/* Error */}
          {error && (
            <motion.div
              className="mt-3 flex items-start gap-2.5 p-3.5 rounded-xl bg-error/10 border border-error/20"
            >
              <AlertCircle size={16} strokeWidth={2.2} className="text-error mt-0.5 shrink-0" />
              <p className="text-[13px] text-error leading-snug">{error}</p>
            </motion.div>
          )}
        </div>
      </Screen>

      <MainButton
        text={
          paying
            ? 'Обработка…'
            : `Оплатить ${applySurchargeDisplay(planPrice, method).toFixed(0)} ₽`
        }
        onClick={handlePay}
        loading={paying}
        disabled={!plan || paying}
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

export default Payment;