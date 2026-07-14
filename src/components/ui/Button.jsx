import React from 'react';
import { motion } from 'framer-motion';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { tg } from '../../lib/tg';

const button = cva(
  'inline-flex items-center justify-center gap-2 font-semibold select-none transition-all duration-base ease-fly disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
  {
    variants: {
      variant: {
        primary: 'bg-gradient-to-b from-violet-soft to-violet text-white shadow-aurora-soft hover:shadow-aurora hover:to-violet-deep active:to-violet-deep',
        secondary: 'bg-lavender-tint text-violet hover:bg-lavender-mist',
        ghost: 'bg-transparent text-ink hover:bg-lavender-tint',
        danger: 'bg-error text-white hover:opacity-90 shadow-fly-sm',
        glass: 'glass text-ink',
      },
      size: {
        sm: 'h-9 px-4 text-[13px] rounded-full',
        md: 'h-12 px-5 text-[15px] rounded-full',
        lg: 'h-14 px-6 text-[16px] rounded-full',
        icon: 'h-11 w-11 rounded-full',
      },
      block: {
        true: 'w-full',
        false: '',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md', block: false },
  }
);

export function Button({
  className,
  variant,
  size,
  block,
  haptic = 'light',
  loading,
  disabled,
  children,
  onClick,
  ...rest
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={cn(button({ variant, size, block }), className)}
      onClick={(e) => {
        if (haptic) tg.hapticImpact(haptic);
        onClick?.(e);
      }}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? (
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        children
      )}
    </motion.button>
  );
}
