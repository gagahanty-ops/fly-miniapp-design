import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Wallet, Zap, Bitcoin, Globe, Check, AlertCircle,
} from 'lucide-react';
import { tg } from '../../lib/tg';
import {
  getBalance,
  getCardTopupRate,
  createCardTopupCheckout,
} from '../../api';
import { openBotPayment } from '../../lib/payFlow';
import { currencySymbol } from '../../lib/currency';
import { LegalNotice } from '../AutoRenewNotice';

const USD_PRESETS_BASE = [5, 10, 20, 50, 100];
const USD_MIN_FALLBACK = 1;
const USD_MAX_FALLBACK = 1000;

const METHODS = [
  { id: 'balance', icon: Wallet,   label: 'С баланса FLY', sub: 'Без комиссии' },
  { id: 'sbp',     icon: Zap,      label: 'СБП',           sub: 'Без комиссии' },
  { id: 'crypto',  icon: Bitcoin,  label: 'Криптовалюта',  sub: 'USDT, BTC, ETH' },
  { id: 'foreign', icon: Globe,    label: 'Зарубежная карта', sub: 'Visa · Mastercard' },
];

export function CardTopupSheet({ card, onClose, onTopupSuccess }) {
  const inputRef = useRef(null);
  const [amount, setAmount] = useState('20');
  const [method, setMethod] = useState('balance');
  const [rate, setRate] = useState(null);          // ₽/$
  const [balance, setBalance] = useState(null);    // ₽
  const [usdMin, setUsdMin] = useState(USD_MIN_FALLBACK);
  const [usdMax, setUsdMax] = useState(USD_MAX_FALLBACK);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  // Sync flag: для balance-метода каждое нажатие — атомарное списание.
  // useState не успевает дисэйблить кнопку за один тик.
  const submittingRef = useRef(false);

  useEffect(() => {
    Promise.all([
      getCardTopupRate(card?.productCode).catch(() => null),
      getBalance().catch(() => null),
    ]).then(([r, b]) => {
      if (r?.usd_rub_rate) setRate(Number(r.usd_rub_rate));
      if (r?.topup_min_usd) setUsdMin(Number(r.topup_min_usd));
      if (r?.topup_max_usd) setUsdMax(Number(r.topup_max_usd));
      if (b?.balance != null) setBalance(Number(b.balance));
    });
  }, [card?.productCode]);

  const presets = useMemo(
    () => USD_PRESETS_BASE.filter((v) => v >= usdMin && v <= usdMax),
    [usdMin, usdMax],
  );

  const usd = Number(amount);
  const valid = Number.isFinite(usd) && usd >= usdMin && usd <= usdMax;

  const rubBase = useMemo(
    () => (rate && valid ? Math.round(usd * rate * 100) / 100 : null),
    [rate, usd, valid],
  );
  // С момента отказа от UI-надбавки +10% rubCharged === rubBase для всех методов.
  // Оставляю переменную, чтобы не править остальные места рендера.
  const rubCharged = rubBase;

  const balanceInsufficient = method === 'balance' && balance != null && rubBase != null && balance < rubBase;

  const onAmountChange = (e) => {
    setAmount(e.target.value.replace(/[^\d.]/g, '').slice(0, 7));
  };

  const submit = async () => {
    if (submittingRef.current) return;
    if (!valid || !card?.san) return;
    if (balanceInsufficient) {
      setError(`На балансе ${balance.toFixed(0)} ₽. Нужно ${rubBase.toFixed(0)} ₽.`);
      tg.hapticNotify('error');
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setError('');
    try {
      tg.hapticImpact('medium');
      const res = await createCardTopupCheckout(card.san, {
        amount_usd: usd,
        method,
      });
      if (method === 'balance') {
        // Мгновенное пополнение — закрываем; родитель запустит поллинг и анимацию.
        tg.hapticNotify('success');
        setDone(true);
        onTopupSuccess?.(usd);
        setTimeout(() => onClose?.(), 1000);
      } else {
        // Внешний шлюз — открываем checkout.
        openBotPayment(res, tg);
        onClose?.();
      }
    } catch (e) {
      if (import.meta.env?.DEV) console.warn('card topup failed', e);
      tg.hapticNotify('error');
      setError('Не удалось создать пополнение. Попробуйте ещё раз.');
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
    }
  };

  const sym = card?.currency ? currencySymbol(card.currency) : '$';

  return (
    <div className="pt-2 pb-2">
      <h2 className="text-[20px] font-bold text-ink leading-tight">Пополнить карту</h2>
      {card && (
        <p className="mt-1 text-[14px] text-ink-muted leading-snug">
          {card.name} · •• {card.lastFour}
          {card.balance != null && (
            <> · {sym}{Number(card.balance).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</>
          )}
        </p>
      )}

      {/* Сумма в USD */}
      <div className="mt-5 mb-2 flex items-center justify-between gap-2">
        <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
          Сумма пополнения
        </p>
        <span className="inline-flex items-center px-2.5 h-6 rounded-full bg-violet/10 text-violet text-[12px] font-bold tabular-nums">
          От ${usdMin % 1 === 0 ? usdMin : usdMin.toFixed(2)}
        </span>
      </div>
      <div className="flex items-center gap-2 px-4 h-[64px] rounded-xl bg-bg-card border border-line-card focus-within:border-violet transition-colors">
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          value={amount}
          onChange={onAmountChange}
          placeholder="0"
          className="flex-1 bg-transparent outline-none text-[28px] font-bold text-ink placeholder:text-ink-soft tabular-nums"
        />
        <span className="text-[20px] font-semibold text-ink-muted">$</span>
      </div>

      {/* Пресеты USD */}
      <div className="mt-3 flex gap-2 flex-wrap">
        {presets.map((v) => (
          <button
            key={v}
            onClick={() => { tg.hapticImpact('light'); setAmount(String(v)); inputRef.current?.focus(); }}
            className={`px-3 h-9 rounded-full border text-[13px] font-semibold tabular-nums transition-colors ${
              usd === v
                ? 'bg-violet text-white border-violet'
                : 'bg-bg-card text-ink border-line-card active:bg-violet/5'
            }`}
          >
            ${v}
          </button>
        ))}
      </div>

      {/* Курс / итог в ₽ */}
      {rate != null && valid && rubBase != null && (
        <div className="mt-3 px-2 text-[12px] text-ink-muted leading-snug">
          По курсу <span className="text-ink font-semibold">{rate.toFixed(2)} ₽/$</span>
          {' · '}
          итог{' '}
          <span className="text-ink font-semibold tabular-nums">
            {rubCharged.toLocaleString('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ₽
          </span>
        </div>
      )}

      {/* Способ оплаты */}
      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Способ оплаты
      </p>
      <div className="space-y-2">
        {METHODS.map((m) => {
          const Icon = m.icon;
          const selected = method === m.id;
          const subInfo = m.id === 'balance' && balance != null
            ? `Доступно ${balance.toLocaleString('ru-RU')} ₽`
            : m.sub;
          return (
            <motion.button
              key={m.id}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              onClick={() => { tg.hapticImpact('light'); setMethod(m.id); setError(''); }}
              className={`w-full flex items-center gap-4 p-3.5 rounded-xl transition-all duration-base ease-fly ${
                selected
                  ? 'bg-violet/10 border border-violet'
                  : 'bg-bg-card border border-transparent'
              }`}
            >
              <span className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${
                selected ? 'bg-violet text-white' : 'bg-violet/10 text-violet'
              }`}>
                <Icon size={18} strokeWidth={2} />
              </span>
              <div className="flex-1 text-left">
                <p className="text-[14px] font-semibold text-ink">{m.label}</p>
                <p className="text-[12px] text-ink-muted mt-0.5">{subInfo}</p>
              </div>
              <span className={`shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center ${
                selected ? 'border-violet bg-violet' : 'border-line-card'
              }`}>
                {selected && <Check size={11} strokeWidth={3} className="text-white" />}
              </span>
            </motion.button>
          );
        })}
      </div>

      {balanceInsufficient && (
        <div className="mt-3 flex items-start gap-2.5 p-3 rounded-xl bg-warning/10 border border-warning/30">
          <AlertCircle size={15} strokeWidth={2.2} className="text-warning shrink-0 mt-0.5" />
          <p className="text-[12px] text-ink leading-snug">
            На FLY-балансе {balance?.toFixed(0)} ₽, не хватает {(rubBase - balance).toFixed(0)} ₽. Пополни баланс или выбери другой способ.
          </p>
        </div>
      )}

      {error && (
        <p className="mt-3 text-[12px] text-error text-center">{error}</p>
      )}

      <LegalNotice className="mt-4" product="cards-topup" />

      <motion.button
        whileTap={valid && !submitting && !balanceInsufficient ? { scale: 0.985 } : undefined}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={submit}
        disabled={!valid || submitting || done || balanceInsufficient}
        className={`mt-5 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors ${
          valid && !submitting && !balanceInsufficient
            ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep'
            : 'bg-bg-card text-ink-soft border border-line-card'
        }`}
      >
        {done
          ? 'Готово'
          : submitting
            ? 'Обработка…'
            : !valid
              ? `Сумма от $${usdMin % 1 === 0 ? usdMin : usdMin.toFixed(2)} до $${usdMax % 1 === 0 ? usdMax : usdMax.toFixed(2)}`
              : rubCharged != null
                ? `${method === 'balance' ? 'Пополнить на' : 'Оплатить'} ${rubCharged.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽`
                : 'Загружаем курс…'
        }
      </motion.button>

      <button
        onClick={() => { tg.hapticImpact('light'); onClose?.(); }}
        className="mt-2 w-full h-11 rounded-full text-[14px] font-semibold text-ink-muted"
      >
        Закрыть
      </button>
    </div>
  );
}
