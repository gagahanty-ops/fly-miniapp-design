import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn';
import { isBrowserLayout } from '../../lib/tg';

// Bottom sheet on mobile / Telegram; centered modal on desktop browser.
// `mounted` defers mounting children until open; unmount waits for exit animation.
const EXIT_MS = 320;

export function Sheet({ open, onClose, children, height = 'auto', className }) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(open);
  const [modal, setModal] = useState(false);

  useEffect(() => {
    setModal(isBrowserLayout());
  }, []);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const r1 = requestAnimationFrame(() => {
        const r2 = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(r2);
      });
      return () => cancelAnimationFrame(r1);
    }
    setVisible(false);
    const t = setTimeout(() => setMounted(false), EXIT_MS);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;
  if (!mounted) return null;

  return createPortal(
    <div
      aria-hidden={!open}
      className={cn(
        'fixed inset-0 z-50 transition-opacity duration-200',
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      )}
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-md"
      />
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className={cn(
          modal
            ? cn(
                'fly-sheet-modal absolute left-1/2 top-1/2 flex flex-col w-[min(100%-32px,540px)]',
                'rounded-[24px] border border-line-card bg-bg-card shadow-aurora',
                'transition-all duration-300 ease-out will-change-transform',
                height === 'full' ? 'h-[min(85vh,720px)]' : '',
                visible
                  ? '-translate-x-1/2 -translate-y-1/2 opacity-100 scale-100'
                  : '-translate-x-1/2 -translate-y-[46%] opacity-0 scale-[0.97]'
              )
            : cn(
                'absolute inset-x-0 bottom-0 flex flex-col bg-bg-card shadow-aurora',
                'rounded-t-[28px] transition-transform duration-300 ease-out will-change-transform',
                visible ? 'translate-y-0' : 'translate-y-full',
                height === 'full' ? 'top-12' : 'max-h-[88%]'
              ),
          className
        )}
      >
        {!modal && (
          <div className="flex justify-center pt-2.5 pb-1">
            <span className="block h-1 w-10 rounded-full bg-ink-soft/30" />
          </div>
        )}
        <div
          className={cn(
            'flex-1 overflow-y-auto overscroll-contain',
            modal ? 'px-6 py-5' : 'px-safe pb-[max(24px,calc(16px+var(--safe-bottom)))]'
          )}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
