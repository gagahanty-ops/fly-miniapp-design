import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '../../lib/cn';

/** Circular arrow chip — lucide arrow-up-right is optically top-heavy. */
export function ArrowChip({ size = 'sm', className, iconClassName }) {
  const box = size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const iconSize = size === 'lg' ? 18 : 15;
  const stroke = size === 'lg' ? 2.4 : 2.5;

  return (
    <span
      className={cn(
        'fly-arrow-chip shrink-0 rounded-full bg-violet text-white shadow-fly-sm',
        box,
        className
      )}
    >
      <ArrowUpRight
        size={iconSize}
        strokeWidth={stroke}
        className={cn('block shrink-0', iconClassName)}
        aria-hidden
      />
    </span>
  );
}

export default ArrowChip;
