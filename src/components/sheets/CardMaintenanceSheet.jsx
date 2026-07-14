import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Wallet, Zap, CreditCard, Bitcoin, Globe, Check, AlertCircle } from 'lucide-react';
import { tg } from '../../lib/tg';
import { getBalance, payCardMaintenance } from '../../api';
import { openBotPayment } from '../../lib/payFlow';
import { LegalNotice } from '../AutoRenewNotice';

const METHODS = [
  { id: 'balance', icon: Wallet,     label: 'С баланса FLY', sub: 'Без комиссии · мгновенно' },
  { id: 'sbp',     icon: Zap,        label: 'СБП',           sub: 'Без комиссии' },
  { id: 'card',    icon: CreditCard, label: 'Банковская карта', sub: 'Без комиссии' },
  { id: 'crypto',  icon: Bitcoin,    label: 'Криптовалюта',  sub: 'USDT, BTC, ETH' },
  { id: 'foreign', icon: Globe,      label: 'Зарубежная карта', sub: 'Visa · Mastercard' },
];

export function CardMaintenanceSheet({ card, onClose, onPaid }) {
  const [method, setMethod] = useState('balance');
  const [balance, setBalance] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    getBalance().catch(() => null).then((b) => {
      if (b?.balance != null) setBalance(Number(b.balance));
    });
  }, []);

  const fee = Number(card?.maintenanceFeeRub || 0);
  const balanceInsufficient =
    method === 'balance' && balance != null && balance < fee;

  const submit = async () => {
    if (submitting || !card?.san) return;
    if (balanceInsufficient) {
      setError(`На балансе ${balance.toFixed(0)} ₽. Нужно ${fee.toLocaleString('ru-RU')} ₽.`);
      tg.hapticNotify('error');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      tg.hapticImpact('medium');
      const res = await payCardMaintenance(card.san, method);
      if (method === 'balance') {
        tg.hapticNotify('success');
        setDone(true);
        onPaid?.();
        setTimeout(() => onClose?.(), 800);
      } else {
        openBotPayment(res, tg);
        onClose?.();
      }
    } catch (e) {
      tg.hapticNotify('error');
      setError(e?.message || 'Не удалось оплатить обслуживание');
    } finally {
      setSubmitting(false);
    }
  };

  const last4 = (card?.lastFour || '••••');

  return (
    <div className="pt-2 pb-2">
      <h2 className="text-[20px] font-bold text-ink leading-tight">Оплатить обслуживание</h2>
      <p className="mt-1 text-[14px] text-ink-muted leading-snug">
        Карта •• {last4} · продление на 12 месяцев
      </p>

      <div className="mt-5 rounded-xl bg-violet/5 border border-violet/15 p-4">
        <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
          Сумма к оплате
        </p>
        <p className="mt-1 text-[28px] font-bold text-ink leading-none tabular-nums">
          {fee.toLocaleString('ru-RU')} ₽
        </p>
      </div>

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
            На FLY-балансе {balance?.toFixed(0)} ₽, не хватает {(fee - balance).toFixed(0)} ₽. Пополни баланс или выбери другой способ.
          </p>
        </div>
      )}

      {error && (
        <p className="mt-3 text-[12px] text-error text-center">{error}</p>
      )}

      <LegalNotice className="mt-4" product="cards-topup" />

      <motion.button
        whileTap={!submitting && !balanceInsufficient ? { scale: 0.985 } : undefined}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={submit}
        disabled={submitting || done || balanceInsufficient}
        className={`mt-5 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors ${
          !submitting && !balanceInsufficient
            ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep'
            : 'bg-bg-card text-ink-soft border border-line-card'
        }`}
      >
        {done
          ? 'Готово'
          : submitting
            ? 'Обработка…'
            : `${method === 'balance' ? 'Оплатить' : 'Перейти к оплате'} · ${fee.toLocaleString('ru-RU')} ₽`}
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
