import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

// Аккордеон-строка (вынесен из CardSelect, чтобы переиспользовать на
// детальной странице тарифа). Управляемый: open/onToggle снаружи.
// accent — необязательная тема { chipBg, chipColor }: перекрашивает чип иконки
// и цвет иконки/шеврона в открытом состоянии (по умолчанию — фирменный violet).
export function AccordionItem({ icon: Icon, title, open, onToggle, children, accent }) {
  const accentBorder = accent && open && /^#[0-9a-fA-F]{6}$/.test(accent.chipColor)
    ? { borderColor: `${accent.chipColor}4D` }
    : undefined;
  return (
    <div
      className={cn(
        'rounded-2xl bg-bg-card border overflow-hidden transition-colors duration-base',
        open ? 'border-violet/30 shadow-fly-sm' : 'border-line-card',
      )}
      style={accentBorder}
    >
      <motion.button
        onClick={onToggle}
        whileTap={{ scale: 0.99 }}
        transition={{ type: 'spring', stiffness: 400, damping: 28 }}
        className="w-full flex items-center gap-3 px-4 py-3.5 text-left active:bg-lavender-tint/40 transition-colors"
      >
        <span
          className={cn(
            'w-9 h-9 rounded-xl grid place-items-center shrink-0 transition-colors duration-base',
            !accent && (open ? 'bg-violet text-white' : 'bg-violet/10 text-violet'),
          )}
          style={accent ? {
            background: open ? accent.chipColor : accent.chipBg,
            color: open ? '#FFFFFF' : accent.chipColor,
          } : undefined}
        >
          <Icon size={17} strokeWidth={2} />
        </span>
        <span className="flex-1 text-[14px] font-semibold text-ink">{title}</span>
        <ChevronDown
          size={18}
          strokeWidth={2.2}
          className={cn(
            'text-ink-soft shrink-0 transition-transform duration-base',
            open && 'rotate-180',
            open && !accent && 'text-violet',
          )}
          style={accent && open ? { color: accent.chipColor } : undefined}
        />
      </motion.button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-1 text-[13px] text-ink-muted leading-relaxed">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
