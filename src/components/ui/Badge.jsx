import React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';

const badge = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide uppercase',
  {
    variants: {
      tone: {
        violet: 'bg-violet/10 text-violet',
        success: 'bg-success/10 text-success',
        warning: 'bg-warning/10 text-warning',
        error: 'bg-error/10 text-error',
        soon: 'bg-violet/10 text-violet',
        neutral: 'bg-bg-card text-ink-muted',
        solid: 'bg-violet text-white',
      },
    },
    defaultVariants: { tone: 'neutral' },
  }
);

export function Badge({ className, tone, ...props }) {
  return <span className={cn(badge({ tone }), className)} {...props} />;
}
