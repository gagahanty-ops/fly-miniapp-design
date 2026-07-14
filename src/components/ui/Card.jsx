import React, { forwardRef } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';

const card = cva('', {
  variants: {
    variant: {
      default: 'bg-bg-card border border-line-card',
      elevated: 'bg-bg-card shadow-card',
      flat: 'bg-bg-card',
      tinted: 'bg-lavender-tint',
      glass: 'glass shadow-aurora-soft',
      aurora: 'bg-aurora-hero text-white shadow-aurora',
    },
    radius: {
      md: 'rounded-md',
      lg: 'rounded-lg',
      xl: 'rounded-xl',
      '2xl': 'rounded-xl',
    },
    padding: {
      none: '',
      sm: 'p-3',
      md: 'p-4',
      lg: 'p-5',
      xl: 'p-6',
    },
  },
  defaultVariants: { variant: 'default', radius: 'lg', padding: 'md' },
});

export const Card = forwardRef(function Card({ className, variant, radius, padding, ...props }, ref) {
  return <div ref={ref} className={cn(card({ variant, radius, padding }), className)} {...props} />;
});
