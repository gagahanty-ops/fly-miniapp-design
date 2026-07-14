import React from 'react';
import { cn } from '../../lib/cn';

/** Резервирует место под кнопки Telegram (закрыть / меню) — фон Screen остаёт на весь экран. */
export function TopContentInset({ className }) {
  return (
    <div
      aria-hidden
      className={cn('tg-top-inset w-full shrink-0 pointer-events-none', className)}
    />
  );
}
