import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Gift, ShieldCheck, CreditCard, Smartphone } from 'lucide-react';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';

const VPN_ROWS = [
  { label: '1 месяц', bonus: '100 ₽' },
  { label: '3 месяца и более', bonus: '300 ₽' },
];

const CARD_ROWS = [
  { label: 'Карта для подписок', bonus: '500 ₽' },
  { label: 'Карта для путешествий', bonus: '1 000 ₽' },
  { label: 'Физическая карта', bonus: '2 000 ₽' },
];

function Row({ label, bonus, last }) {
  return (
    <div
      className={cn(
        'flex items-center justify-between px-3.5 py-2.5 text-[13px]',
        !last && 'border-b border-line-card',
      )}
    >
      <span className="text-ink-muted">{label}</span>
      <span className="font-semibold text-ink tabular-nums">{bonus}</span>
    </div>
  );
}

function Block({ icon: Icon, title, hint, rows }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <span className="shrink-0 w-7 h-7 rounded-lg bg-violet/10 text-violet grid place-items-center">
          <Icon size={14} strokeWidth={2.2} />
        </span>
        <p className="text-[13px] font-semibold text-ink">{title}</p>
      </div>
      {hint && (
        <p className="ml-9 mb-2 text-[11.5px] text-ink-soft leading-snug">{hint}</p>
      )}
      <div className="ml-9 rounded-lg bg-bg-elev border border-line-card overflow-hidden">
        {rows.map((r, i) => (
          <Row key={r.label} label={r.label} bonus={r.bonus} last={i === rows.length - 1} />
        ))}
      </div>
    </div>
  );
}

export function BonusConditions({ className }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={cn('mt-4', className)}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.985 }}
        onClick={() => {
          tg.hapticImpact('light');
          setOpen((v) => !v);
        }}
        className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-bg-card border border-line-card text-left"
      >
        <span className="inline-flex items-center gap-2.5">
          <span className="shrink-0 w-8 h-8 rounded-xl bg-violet/10 text-violet grid place-items-center">
            <Gift size={16} strokeWidth={2.2} />
          </span>
          <span className="text-[14px] font-semibold text-ink">Бонусы и условия</span>
        </span>
        <ChevronDown
          size={18}
          strokeWidth={2.2}
          className={cn(
            'text-ink-soft transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </motion.button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-2 p-4 rounded-xl bg-bg-card border border-line-card space-y-5">
              <Block icon={ShieldCheck} title="VPN" rows={VPN_ROWS} />
              <Block
                icon={CreditCard}
                title="Карты"
                hint="Какая карта по счёту"
                rows={CARD_ROWS}
              />
              <div className="rounded-lg bg-warning/10 border border-warning/30 p-3 flex items-start gap-2.5">
                <span className="shrink-0 w-7 h-7 rounded-lg bg-warning/20 text-warning grid place-items-center">
                  <Smartphone size={14} strokeWidth={2.2} />
                </span>
                <p className="text-[12.5px] text-ink leading-snug">
                  <span className="font-semibold">eSIM не участвует</span> в реферальной программе.
                  Бонусы начисляются за VPN и Карты.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
