import React from 'react';
import { cn } from '../../lib/cn';

const TONE = {
  violet: 'bg-violet',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
};

export function ProgressBar({ value, className, tone = 'violet' }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className={cn('h-1.5 w-full rounded-full bg-lavender-tint overflow-hidden', className)}>
      <div
        className={cn(
          'h-full rounded-full transition-all duration-base ease-fly',
          tone === 'violet' && 'shadow-[0_0_8px_rgba(124,92,255,0.5)]',
          TONE[tone]
        )}
        style={{ width: `${v * 100}%` }}
      />
    </div>
  );
}
