import React from 'react';
import { cn } from '../../lib/cn';

export function Skeleton({ className }) {
  return (
    <div
      className={cn(
        'rounded-md bg-lavender-tint relative overflow-hidden',
        'before:absolute before:inset-0 before:animate-shimmer',
        'before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.6),transparent)]',
        'before:bg-[length:200%_100%]',
        className
      )}
    />
  );
}
