import React from 'react';
import { motion } from 'framer-motion';
import { tg } from '../../lib/tg';
import { currencySymbol } from '../../lib/currency';

const STATUS_DOT = {
  success: 'bg-success',
  pending: 'bg-warning',
  declined: 'bg-error',
};

const STATUS_LABEL = {
  success: 'Успешно',
  pending: 'В ожидании',
  declined: 'Отменено',
};

// CardsPro отдаёт суммы всегда положительными — направление в типе.
const CREDIT_TYPES = new Set(['topup', 'refund', 'reversal']);

function formatMoney(amount, currency) {
  return `${currencySymbol(currency)}${Math.abs(amount).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function TransactionItem({ tx, onClick }) {
  const isCredit = CREDIT_TYPES.has(tx.type);

  // Основная сумма — в валюте карты (billAmount/billCurrency). Если bill-поля
  // нет (старые записи / комиссии) — fallback на amount/currency.
  // billAmount уже включает комиссию (см. cards_callback._handle_extra_fee).
  const primaryAmount = tx.billAmount ?? tx.amount;
  const primaryCurrency = tx.billCurrency || tx.currency;
  const formatted = `${isCredit ? '+' : '−'}${formatMoney(primaryAmount, primaryCurrency)}`;

  // Под основной — сумма мерчанта в его валюте, ТОЛЬКО если она отличается
  // от валюты карты. Когда валюты совпадают — `amount` без комиссии вводил
  // бы в заблуждение «суммой меньше списанной», поэтому не показываем.
  const showMerchant = tx.currency
    && tx.amount != null
    && tx.currency !== primaryCurrency;
  const merchantText = showMerchant ? formatMoney(tx.amount, tx.currency) : null;

  const amountClass = tx.status === 'declined'
    ? 'text-ink-soft line-through'
    : isCredit
      ? 'text-success'
      : 'text-ink';

  return (
    <motion.button
      whileTap={onClick ? { scale: 0.99 } : undefined}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      onClick={() => { if (onClick) { tg.hapticImpact('light'); onClick(tx); } }}
      className="w-full flex items-start gap-3 px-4 py-3 text-left active:bg-violet/5 transition-colors"
    >
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold text-ink truncate">{tx.merchant}</p>
        <p className="mt-0.5 text-[12px] text-ink-muted flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[tx.status]}`} />
          <span>{STATUS_LABEL[tx.status]}</span>
          <span>·</span>
          <span className="tabular-nums">{tx.time}</span>
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className={`text-[15px] font-extrabold tabular-nums ${amountClass}`}>{formatted}</p>
        {merchantText && (
          <p className="mt-0.5 text-[12px] text-ink-soft tabular-nums">{merchantText}</p>
        )}
      </div>
    </motion.button>
  );
}
