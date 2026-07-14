import React from 'react';
import { cn } from '../../lib/cn';

export function SafeBottom({ className }) {
  return (
    <div
      className={cn('h-[max(20px,var(--safe-bottom))] pointer-events-none shrink-0', className)}
    />
  );
}
