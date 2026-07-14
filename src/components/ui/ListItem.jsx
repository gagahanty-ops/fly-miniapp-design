import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { tg } from '../../lib/tg';

export function ListItem({
  icon,
  title,
  subtitle,
  trailing,
  onClick,
  className,
  hideChevron,
  destructive,
}) {
  const interactive = !!onClick;
  return (
    <motion.div
      whileTap={interactive ? { scale: 0.98 } : undefined}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      onClick={() => {
        if (!interactive) return;
        tg.hapticImpact('light');
        onClick?.();
      }}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      className={cn(
        'flex items-center gap-3 min-h-[60px] px-4 py-3 rounded-lg',
        interactive && 'cursor-pointer active:bg-lavender-tint',
        className
      )}
    >
      {icon && (
        <span
          className={cn(
            'shrink-0 w-10 h-10 rounded-full grid place-items-center',
            destructive ? 'bg-error/10 text-error' : 'bg-violet/10 text-violet'
          )}
        >
          {icon}
        </span>
      )}
      <div className="flex-1 min-w-0">
        <div
          className={cn(
            'text-[15px] font-medium leading-tight truncate',
            destructive ? 'text-error' : 'text-ink'
          )}
        >
          {title}
        </div>
        {subtitle && (
          <div className="text-[13px] text-ink-muted leading-tight mt-0.5 truncate">
            {subtitle}
          </div>
        )}
      </div>
      {trailing}
      {interactive && !hideChevron && !trailing && (
        <ChevronRight size={18} strokeWidth={2} className="shrink-0 text-ink-soft" />
      )}
    </motion.div>
  );
}
