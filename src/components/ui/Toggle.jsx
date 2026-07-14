import React from 'react';
import { cn } from '../../lib/cn';
import { tg } from '../../lib/tg';

export function Toggle({ on, onChange, disabled }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        tg.hapticImpact('light');
        onChange?.();
      }}
      className={cn(
        'shrink-0 relative inline-flex h-6 w-11 rounded-full transition-colors duration-base ease-fly disabled:opacity-50',
        on ? 'bg-violet' : 'bg-line-divider'
      )}
      aria-pressed={on}
    >
      <span
        className={cn(
          'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-fly-sm transition-transform duration-base ease-fly',
          on ? 'translate-x-5' : 'translate-x-0.5'
        )}
      />
    </button>
  );
}
