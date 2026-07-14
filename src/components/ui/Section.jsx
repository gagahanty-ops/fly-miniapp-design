import React from 'react';
import { cn } from '../../lib/cn';

export function Section({ title, action, children, className }) {
  return (
    <section className={cn('px-safe', className)}>
      {(title || action) && (
        <header className="flex items-end justify-between mb-3">
          {title && (
            <h2 className="text-h3 text-ink font-semibold leading-tight">{title}</h2>
          )}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
