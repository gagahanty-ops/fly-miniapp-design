import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wallet,
  CreditCard as CardIcon,
  Zap,
  Bitcoin,
  Globe,
  Check,
  Plus,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { AutoRenewNotice } from '../components/AutoRenewNotice';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { PaymentOpenLink } from '../components/PaymentOpenLink';
import { topupBalance, getVpnBalance } from '../api';
import { goBack } from '../lib/nav';
import {
  openBotPayment,
  preparePaymentWindow,
  safePaymentRedirectUrl,
} from '../lib/payFlow';
import { closePreparedPaymentWindow } from '../lib/payRedirect';
import { applySurchargeDisplay, hasPaymentSurcharge } from '../lib/paymentSurcharge';
import { TopupAmountPresets } from '../components/TopupAmountPresets';
const MIN = 50;
const MAX = 50000;

const METHODS = [
  { id: 'sbp', icon: Zap, label: 'По СБП', sub: 'Мгновенное зачисление' },
  { id: 'card', icon: CardIcon, label: 'Банковской картой', sub: 'Visa, Mastercard, МИР' },
  { id: 'crypto', icon: Bitcoin, label: 'Криптовалюта', sub: 'Комиссия +10% · USDT, BTC, ETH' },
  { id: 'foreign', icon: Globe, label: 'Зарубежная карта', sub: 'Комиссия +10% · Visa · Mastercard' },
];

function VpnTopup() {
  const navigate = useNavigate();
  const amountInputRef = useRef(null);
  const [amount, setAmount] = useState('500');
  const [method, setMethod] = useState('sbp');
  const [submitting, setSubmitting] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState(null);
  const [error, setError] = useState('');
  const [balance, setBalance] = useState(null);
  const [supportOpen, setSupportOpen] = useState(false);

  useEffect(() => {
    getVpnBalance().then((b) => setBalance(b?.balance ?? 0)).catch(() => setBalance(0));
  }, []);

  const value = Number(amount);
  const tooLow = value < MIN;
  const tooHigh = value > MAX;
  const valid = Number.isFinite(value) && !tooLow && !tooHigh;

  const onChange = (e) => {
    setAmount(e.target.value.replace(/[^\d]/g, '').slice(0, 6));
    setError('');
  };

  const submit = async () => {
    if (!valid || submitting) return;
    tg.hapticImpact('medium');
    setSubmitting(true);
    setError('');
    setPaymentUrl(null);
    const prepared = preparePaymentWindow();
    try {
      const res = await topupBalance(value, method);
      const url = safePaymentRedirectUrl(res);
      if (url) setPaymentUrl(url);
      openBotPayment(res, tg, prepared);
    } catch (e) {
      closePreparedPaymentWindow(prepared);
      tg.hapticNotify('error');
      setError(e?.message || 'Не удалось создать пополнение');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Screen contentClassName="pb-cta-screen">
        <PageHeader
          onBack={() => goBack(navigate, '/vpn')}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          {/* Balance hero card */}
          <motion.div
            className="relative overflow-hidden rounded-xl bg-gradient-to-br from-violet to-violet-deep p-5 text-white shadow-fly-md"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-8 -left-6 w-28 h-28 rounded-full bg-white/5"
            />
            <div className="relative flex items-center gap-3">
              <span className="shrink-0 w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm grid place-items-center">
                <Wallet size={22} strokeWidth={2} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-white/75 font-semibold">
                  Баланс
                </p>
                <p className="mt-0.5 text-[28px] font-bold leading-none tabular-nums">
                  {balance == null ? '—' : Number(balance).toFixed(2)}{' '}
                  <span className="text-[16px] font-semibold opacity-80">₽</span>
                </p>
              </div>
            </div>
            <p className="relative mt-3 text-[12px] text-white/80 leading-snug">
              Общий баланс с eSIM — после оплаты можно купить VPN с баланса в один тап.
            </p>
          </motion.div>

          {/* Amount input */}
          <motion.div
            className="mt-5"
          >
            <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
              Сумма пополнения
            </p>
            <div
              className={cn(
                'flex items-center gap-2 px-5 h-[72px] rounded-xl bg-bg-card border transition-colors',
                tooHigh
                  ? 'border-error'
                  : 'border-line-card focus-within:border-violet'
              )}
            >
              <input
                ref={amountInputRef}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={amount}
                onChange={onChange}
                placeholder="0"
                className="flex-1 bg-transparent outline-none text-[32px] font-bold text-ink placeholder:text-ink-soft tabular-nums"
              />
              <span className="text-[24px] font-semibold text-ink-muted">₽</span>
            </div>
            {tooLow && value > 0 && (
              <p className="mt-1.5 ml-2 text-[12px] text-ink-muted">
                Минимум {MIN} ₽
              </p>
            )}
            {tooHigh && (
              <p className="mt-1.5 ml-2 text-[12px] text-error">
                Максимум {MAX.toLocaleString('ru-RU')} ₽
              </p>
            )}

            <TopupAmountPresets
              className="mt-3"
              value={value}
              onSelectAmount={setAmount}
              onFocusInput={() => {
                const el = amountInputRef.current;
                el?.focus();
                el?.select?.();
              }}
            />
          </motion.div>

          {/* Payment methods */}
          <motion.div
            className="mt-5"
          >
            <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
              Способ оплаты
            </p>
            <div className="space-y-2">
              {METHODS.map((m) => {
                const Icon = m.icon;
                const selected = method === m.id;
                return (
                  <motion.button
                    key={m.id}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    onClick={() => {
                      tg.hapticImpact('light');
                      setMethod(m.id);
                    }}
                    className={cn(
                      'w-full flex items-center gap-4 p-3.5 rounded-xl transition-all duration-base ease-fly',
                      selected
                        ? 'bg-violet/10 border border-violet'
                        : 'bg-bg-card border border-line-card'
                    )}
                  >
                    <span
                      className={cn(
                        'w-10 h-10 rounded-xl grid place-items-center shrink-0',
                        selected
                          ? 'bg-violet text-white'
                          : 'bg-violet/10 text-violet'
                      )}
                    >
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <div className="flex-1 text-left">
                      <p className="text-[14px] font-semibold text-ink">{m.label}</p>
                      <p className="text-[12px] text-ink-muted mt-0.5">{m.sub}</p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center',
                        selected ? 'border-violet bg-violet' : 'border-line-card'
                      )}
                    >
                      {selected && (
                        <Check size={11} strokeWidth={3} className="text-white" />
                      )}
                    </span>
                  </motion.button>
                );
              })}
            </div>
            <AutoRenewNotice className="ml-2" method={method} />
          </motion.div>

          {error && (
            <p className="mt-4 text-[12px] text-error text-center bg-error/10 border border-error/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          {paymentUrl && <PaymentOpenLink url={paymentUrl} />}

          {hasPaymentSurcharge(method) && valid && (
            <p className="mt-4 px-2 text-[12px] text-ink-muted text-center leading-snug">
              К списанию <span className="text-ink font-semibold tabular-nums">{applySurchargeDisplay(value, method).toLocaleString('ru-RU')} ₽</span> с учётом комиссии +10%
            </p>
          )}

          {/* Hint */}
          <p className="mt-5 px-2 text-[12px] text-ink-soft leading-relaxed text-center">
            Деньги поступают на баланс мгновенно после оплаты и могут быть использованы для покупки или продления любой подписки.
          </p>
        </div>
      </Screen>

      <MainButton
        text={
          submitting
            ? 'Создаём платёж…'
            : valid
              ? (hasPaymentSurcharge(method)
                  ? `Оплатить ${applySurchargeDisplay(value, method).toLocaleString('ru-RU')} ₽`
                  : `Пополнить на ${value.toLocaleString('ru-RU')} ₽`)
              : 'Введите сумму'
        }
        onClick={submit}
        disabled={!valid || submitting}
        loading={submitting}
        color="violet"
      />

      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

export default VpnTopup;
