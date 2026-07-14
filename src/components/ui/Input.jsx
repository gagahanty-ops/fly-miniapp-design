import React, { forwardRef } from 'react';
import { cn } from '../../lib/cn';

export const Input = forwardRef(function Input({ className, iconLeft, iconRight, ...rest }, ref) {
  return (
    <div className="relative">
      {iconLeft && (
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft">
          {iconLeft}
        </span>
      )}
      <input
        ref={ref}
        className={cn(
          'w-full h-12 rounded-full bg-bg-card border border-line-card px-5 text-[15px] text-ink placeholder:text-ink-soft outline-none',
          'transition-all duration-base ease-fly',
          'focus-visible:border-violet focus-visible:ring-4 focus-visible:ring-violet/20 focus-visible:shadow-aurora-soft',
          iconLeft && 'pl-12',
          iconRight && 'pr-12',
          className
        )}
        {...rest}
      />
      {iconRight && (
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft">
          {iconRight}
        </span>
      )}
    </div>
  );
});
