import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CreditCard as CardIcon, Zap, Bitcoin, Globe, Check, Wallet } from 'lucide-react';
import { tg } from '../../lib/tg';
import { getBalance, topupBalance } from '../../api';
import {
  openBotPayment,
  preparePaymentWindow,
  safePaymentRedirectUrl,
} from '../../lib/payFlow';
import { closePreparedPaymentWindow } from '../../lib/payRedirect';
import { PaymentOpenLink } from '../PaymentOpenLink';
import { AutoRenewNotice } from '../AutoRenewNotice';
import { TopupAmountPresets } from '../TopupAmountPresets';
import { cn } from '../../lib/cn';
import { applySurchargeDisplay, hasPaymentSurcharge } from '../../lib/paymentSurcharge';
const MIN = 50;
const MAX = 50000;

const ALL_METHODS = [
  { id: 'card', icon: CardIcon, label: 'Банковской картой', sub: 'Visa, Mastercard, МИР' },
  { id: 'sbp', icon: Zap, label: 'По СБП', sub: 'Комиссия +10%' },
  { id: 'crypto', icon: Bitcoin, label: 'Криптовалюта', sub: 'Комиссия +10% · USDT, BTC, ETH' },
  { id: 'foreign', icon: Globe, label: 'Зарубежная карта', sub: 'Комиссия +10% · Visa · Mastercard' },
];

export function TopupSheet({ onClose, allowCard = false }) {
  const methods = allowCard ? ALL_METHODS : ALL_METHODS.filter((m) => m.id !== 'card');
  const amountInputRef = useRef(null);
  const [amount, setAmount] = useState('500');
  const [method, setMethod] = useState('sbp');
  const [submitting, setSubmitting] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState(null);
  const [error, setError] = useState('');
  const [balance, setBalance] = useState(null);

  useEffect(() => {
    getBalance().then((b) => setBalance(b?.balance ?? 0)).catch(() => {});
  }, []);

  const value = Number(amount);
  const tooLow = value < MIN;
  const tooHigh = value > MAX;
  const valid = Number.isFinite(value) && !tooLow && !tooHigh;

  const onChange = (e) => {
    setAmount(e.target.value.replace(/[^\d]/g, '').slice(0, 6));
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
    <div className="w-full pt-2 pb-2">
      <h2 className="text-[20px] font-bold text-ink leading-tight">Пополнить баланс</h2>

      {/* Стеклянная карточка баланса — фирменный стиль FLY */}
      <div
        className="relative mt-3 rounded-[22px] overflow-hidden glass"
        style={{
          border: 'none',
          boxShadow: '0 16px 44px -18px rgba(109,85,255,0.28)',
        }}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'linear-gradient(135deg, rgba(120,88,255,0.14) 0%, rgba(168,138,255,0.06) 55%, transparent 100%)' }}
        />
        <div className="absolute -top-10 -right-8 w-36 h-36 rounded-full bg-violet/25 blur-2xl pointer-events-none" />
        <div className="relative flex items-center gap-3.5 p-4">
          <div className="shrink-0 w-12 h-12 rounded-2xl bg-violet text-white grid place-items-center shadow-fly-md">
            <Wallet size={22} strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider">Ваш баланс FLY</p>
            <p className="mt-0.5 text-[27px] font-bold text-ink leading-none tabular-nums">
              {balance == null ? '—' : Number(balance).toLocaleString('ru-RU')}
              <span className="text-[17px] text-ink-muted font-semibold ml-1">₽</span>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
          Сумма пополнения
        </p>
        <div
          className={`flex items-center gap-2 px-5 h-[68px] rounded-2xl bg-bg-card transition-colors ${
            tooHigh ? 'bg-error/10' : 'focus-within:bg-violet/5'
          }`}
        >
          <input
            ref={amountInputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={amount}
            onChange={onChange}
            placeholder="0"
            className="flex-1 bg-transparent outline-none text-[30px] font-bold text-ink placeholder:text-ink-soft tabular-nums"
          />
          <span className="text-[22px] font-bold text-ink-muted">₽</span>
        </div>
        {tooLow && value > 0 && (
          <p className="mt-1.5 text-[12px] text-ink-muted">Минимум {MIN} ₽</p>
        )}
        {tooHigh && (
          <p className="mt-1.5 text-[12px] text-error">
            Максимум {MAX.toLocaleString('ru-RU')} ₽
          </p>
        )}
      </div>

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

      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Способ оплаты
      </p>
      <div className="space-y-2">
        {methods.map((m) => {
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
              className={`w-full flex items-center gap-4 p-3.5 rounded-xl transition-all duration-base ease-fly ${
                selected
                  ? 'bg-violet/15'
                  : 'bg-bg-card'
              }`}
            >
              <span
                className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${
                  selected ? 'bg-violet text-white' : 'bg-violet/10 text-violet'
                }`}
              >
                <Icon size={18} strokeWidth={2} />
              </span>
              <div className="flex-1 text-left">
                <p className="text-[14px] font-semibold text-ink">{m.label}</p>
                <p className="text-[12px] text-ink-muted mt-0.5">{m.sub}</p>
              </div>
              <span
                className={`shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center ${
                  selected ? 'border-violet bg-violet' : 'border-line-card'
                }`}
              >
                {selected && <Check size={11} strokeWidth={3} className="text-white" />}
              </span>
            </motion.button>
          );
        })}
      </div>

      <AutoRenewNotice method={method} />

      {hasPaymentSurcharge(method) && valid && (
        <p className="mt-3 px-2 text-[12px] text-ink-muted text-center leading-snug">
          К списанию <span className="text-ink font-semibold tabular-nums">{applySurchargeDisplay(value, method).toLocaleString('ru-RU')} ₽</span> с учётом комиссии +10%
        </p>
      )}

      {error && (
        <p className="mt-3 text-[12px] text-error text-center">{error}</p>
      )}

      {paymentUrl && <PaymentOpenLink url={paymentUrl} compact />}

      <div className="fly-sheet-cta-row">
        <button
          type="button"
          onClick={submit}
          disabled={!valid || submitting}
          className={cn(
            'fly-cta-btn w-full',
            valid && !submitting
              ? 'bg-violet hover:bg-violet-deep active:bg-violet-deep'
              : 'bg-bg-card text-ink-soft shadow-none'
          )}
        >
          {submitting
            ? 'Обработка…'
            : valid
              ? (hasPaymentSurcharge(method)
                  ? `Оплатить ${applySurchargeDisplay(value, method).toLocaleString('ru-RU')} ₽`
                  : `Пополнить на ${value} ₽`)
              : 'Введите сумму'}
        </button>
      </div>
    </div>
  );
}
