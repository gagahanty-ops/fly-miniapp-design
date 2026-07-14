import React from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { tg } from '../../lib/tg';
import { cn } from '../../lib/cn';

export function FilterChip({ label, active, withDropdown, onClick }) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      onClick={() => { tg.hapticImpact('light'); onClick(); }}
      className={cn(
        'inline-flex items-center gap-1 h-9 px-3.5 rounded-full text-[13px] font-semibold transition-colors shrink-0',
        active
          ? 'bg-violet text-white shadow-fly-sm'
          : 'bg-bg-card border border-line-card text-violet'
      )}
    >
      <span>{label}</span>
      {withDropdown && <ChevronDown size={14} strokeWidth={2.4} className="opacity-80" />}
    </motion.button>
  );
}
