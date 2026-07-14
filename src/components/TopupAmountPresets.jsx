import React from 'react';
import { motion } from 'framer-motion';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';

export const TOPUP_QUICK_AMOUNTS = [300, 500, 1000, 2000];

function presetActive(value, preset) {
  return Number.isFinite(value) && value === preset;
}

function customActive(value) {
  return !TOPUP_QUICK_AMOUNTS.includes(value);
}

export function TopupAmountPresets({
  value,
  onSelectAmount,
  onFocusInput,
  className,
  buttonClassName = 'h-10',
}) {
  const pickPreset = (v) => {
    tg.hapticImpact('light');
    onSelectAmount(String(v));
  };

  const pickCustom = () => {
    tg.hapticImpact('light');
    if (TOPUP_QUICK_AMOUNTS.includes(value)) {
      onSelectAmount('');
    }
    onFocusInput?.();
  };

  const chipClass = (active) =>
    cn(
      'rounded-full text-[13px] font-semibold transition-colors',
      buttonClassName,
      active
        ? 'bg-violet text-white shadow-fly-sm'
        : 'bg-violet/10 text-violet active:bg-violet/20'
    );

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex gap-2">
        {TOPUP_QUICK_AMOUNTS.slice(0, 3).map((v) => (
          <motion.button
            key={v}
            type="button"
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            onClick={() => pickPreset(v)}
            className={cn(chipClass(presetActive(value, v)), 'flex-1')}
          >
            {v} ₽
          </motion.button>
        ))}
      </div>
      <div className="flex gap-2">
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          onClick={() => pickPreset(TOPUP_QUICK_AMOUNTS[3])}
          className={cn(
            chipClass(presetActive(value, TOPUP_QUICK_AMOUNTS[3])),
            'flex-1 min-w-0'
          )}
        >
          {TOPUP_QUICK_AMOUNTS[3]} ₽
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          onClick={pickCustom}
          className={cn(chipClass(customActive(value)), 'flex-[1.4] min-w-0')}
        >
          Другая
        </motion.button>
      </div>
      <p className="text-[11px] text-ink-muted text-center leading-snug px-1">
        Любая сумма от 50 ₽ — введите в поле выше
      </p>
    </div>
  );
}
