import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wallet,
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
import { topupBalance, getBalance } from '../api';
import { goBack } from '../lib/nav';
import { openBotPayment, preparePaymentWindow, safePaymentRedirectUrl } from '../lib/payFlow';
import { closePreparedPaymentWindow } from '../lib/payRedirect';
import { applySurchargeDisplay, hasPaymentSurcharge } from '../lib/paymentSurcharge';
import { PaymentOpenLink } from '../components/PaymentOpenLink';
import { TopupAmountPresets } from '../components/TopupAmountPresets';
const MIN = 50;
const MAX = 50000;

const METHODS = [
  {
    key: 'sbp',
    icon: Zap,
    label: 'По СБП',
    sub: 'Комиссия +10%',
  },
  {
    key: 'crypto',
    icon: Bitcoin,
    label: 'Криптовалюта',
    sub: 'Комиссия +10% · USDT, BTC, ETH',
  },
  {
    key: 'foreign',
    icon: Globe,
    label: 'Зарубежная карта',
    sub: 'Комиссия +10% · Visa · Mastercard',
  },
];

function Topup() {
  const navigate = useNavigate();
  const amountInputRef = useRef(null);
  const [amount, setAmount] = useState('1000');
  const [method, setMethod] = useState('sbp');
  const [submitting, setSubmitting] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState(null);
  const [error, setError] = useState('');
  const [balance, setBalance] = useState(null);
  const [supportOpen, setSupportOpen] = useState(false);

  useEffect(() => {
    getBalance()
      .then((b) => setBalance(b?.balance ?? 0))
      .catch(() => setBalance(0));
  }, []);

  const value = Number(amount);
  const tooLow = value > 0 && value < MIN;
  const tooHigh = value > MAX;
  const valid = Number.isFinite(value) && value >= MIN && value <= MAX;

  const onChange = (e) => {
    setAmount(e.target.value.replace(/[^\d]/g, '').slice(0, 6));
  };

  const handlePay = async () => {
    setError('');
    setPaymentUrl(null);
    if (!valid || submitting) return;
    setSubmitting(true);
    tg.hapticImpact('heavy');
    const prepared = preparePaymentWindow();
    try {
      const res = await topupBalance(value, method);
      const url = safePaymentRedirectUrl(res);
      if (url) setPaymentUrl(url);
      openBotPayment(res, tg, prepared);
      setSubmitting(false);
    } catch (e) {
      closePreparedPaymentWindow(prepared);
      tg.hapticNotify('error');
      setError(e?.message || 'Ошибка при создании платежа');
      setSubmitting(false);
    }
  };

  return (
    <>
      <Screen
        showBgImage
        contentClassName="pb-cta-screen"
      >
        <PageHeader
          onBack={() => goBack(navigate)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          {/* Title */}
          <motion.div
          >
            <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">
              Пополнение баланса
            </h1>
            <p className="mt-1 text-[14px] text-ink-muted leading-snug">
              Деньги зачислятся сразу после оплаты
            </p>
          </motion.div>

          {/* Balance hero */}
          <motion.div
            className="mt-4 relative"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-xl overflow-hidden"
            >
              <div
                style={{
                  position: 'absolute',
                  inset: '-15%',
                  background:
                    'radial-gradient(ellipse at 42% 38%, rgba(120,88,255,0.38) 0%, rgba(130,96,255,0.22) 30%, transparent 62%)',
                  filter: 'blur(12px)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: '-15%',
                  background:
                    'radial-gradient(ellipse at 68% 64%, rgba(200,160,255,0.22) 0%, rgba(160,120,255,0.10) 40%, transparent 65%)',
                  filter: 'blur(20px)',
                }}
              />
            </div>

            <div
              className="relative rounded-xl overflow-hidden p-5 flex items-center gap-4 text-white"
              style={{
                background: 'rgba(109, 75, 255, 0.30)',
                backdropFilter: 'blur(40px) brightness(1.05)',
                WebkitBackdropFilter: 'blur(40px) brightness(1.05)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                boxShadow:
                  'inset 0 1px 0 rgba(255, 255, 255, 0.55), inset 0 -1px 0 rgba(255, 255, 255, 0.05), 0 24px 64px rgba(80, 48, 200, 0.18)',
              }}
            >
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-px pointer-events-none z-20"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.85) 35%, rgba(255,255,255,0.65) 65%, transparent 95%)',
                }}
              />
              <span className="shrink-0 w-12 h-12 rounded-xl bg-white/15 backdrop-blur-sm grid place-items-center text-white">
                <Wallet size={20} strokeWidth={2} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-white/80 font-medium uppercase tracking-wider">
                  Текущий баланс
                </p>
                <p className="text-[24px] font-bold leading-tight mt-0.5 tabular-nums">
                  {balance == null ? '—' : Number(balance).toFixed(2)}{' '}
                  <span className="text-[15px] font-semibold text-white/85">₽</span>
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/90 text-violet">
                <Plus size={18} strokeWidth={2.5} />
              </span>
            </div>
          </motion.div>

          {/* Amount input */}
          <motion.div
            className="mt-5"
          >
            <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2 ml-2">
              Сумма пополнения
            </p>
            <div
              className={`flex items-center gap-2 px-4 h-[68px] rounded-xl bg-bg-card border transition-colors ${
                tooHigh
                  ? 'border-error'
                  : 'border-line-card focus-within:border-violet'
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
                className="flex-1 bg-transparent outline-none text-[28px] font-bold text-ink placeholder:text-ink-soft tabular-nums"
              />
              <span className="text-[20px] font-semibold text-ink-muted">
                ₽
              </span>
            </div>
            {tooLow && (
              <p className="mt-1.5 ml-2 text-[12px] text-ink-muted">
                Минимум {MIN} ₽
              </p>
            )}
            {tooHigh && (
              <p className="mt-1.5 ml-2 text-[12px] text-error">
                Максимум {MAX.toLocaleString('ru-RU')} ₽
              </p>
            )}
          </motion.div>

          <TopupAmountPresets
            className="mt-3"
            buttonClassName="h-11"
            value={value}
            onSelectAmount={setAmount}
            onFocusInput={() => {
              const el = amountInputRef.current;
              el?.focus();
              el?.select?.();
            }}
          />

          {/* Payment methods */}
          <motion.div
            className="mt-5"
          >
            <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2 ml-2">
              Способ оплаты
            </p>
            <div className="space-y-2">
              {METHODS.map((m) => {
                const Icon = m.icon;
                const selected = method === m.key;
                return (
                  <motion.button
                    key={m.key}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    onClick={() => {
                      tg.hapticImpact('light');
                      setMethod(m.key);
                    }}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-xl transition-all ${
                      selected
                        ? 'bg-violet/10 border border-violet'
                        : 'bg-bg-card border border-line-card'
                    }`}
                  >
                    <span
                      className={`shrink-0 w-11 h-11 rounded-xl grid place-items-center ${
                        selected
                          ? 'bg-violet text-white'
                          : 'bg-violet/10 text-violet'
                      }`}
                    >
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-[14px] font-semibold text-ink truncate">
                        {m.label}
                      </p>
                      <p className="text-[12px] text-ink-muted mt-0.5 truncate">
                        {m.sub}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center ${
                        selected
                          ? 'border-violet bg-violet'
                          : 'border-line-card'
                      }`}
                    >
                      {selected && (
                        <Check
                          size={11}
                          strokeWidth={3}
                          className="text-white"
                        />
                      )}
                    </span>
                  </motion.button>
                );
              })}
            </div>
            <AutoRenewNotice className="ml-2" method={method} product="esim" />
          </motion.div>

          {error && (
            <p className="mt-3 text-[13px] text-error text-center">{error}</p>
          )}

          {paymentUrl && <PaymentOpenLink url={paymentUrl} />}

          {hasPaymentSurcharge(method) && valid && (
            <p className="mt-4 px-2 text-[12px] text-ink-muted text-center leading-snug">
              К списанию <span className="text-ink font-semibold tabular-nums">{applySurchargeDisplay(value, method).toLocaleString('ru-RU')} ₽</span> с учётом комиссии +10%
            </p>
          )}

          {/* Hint */}
          <p className="mt-5 px-2 text-[12px] text-ink-soft text-center leading-relaxed">
            Безопасный платёж · Зачисление в течение минуты
            <br />
            При оплате принимаются{' '}
            <span className="text-violet font-semibold">условия сервиса</span>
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
        onClick={handlePay}
        disabled={!valid}
        loading={submitting}
        color="violet"
      />

      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

export default Topup;