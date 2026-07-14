import React from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/cn';
import { isDesktopNavVisible } from '../../lib/nav';
import { isBrowserLayout, tg } from '../../lib/tg';

const colorMap = {
  violet: 'bg-violet hover:bg-violet-deep active:bg-violet-deep',
  success: 'bg-success hover:opacity-90',
  error: 'bg-error hover:opacity-90',
};

export function MainButton({
  text,
  onClick,
  href,
  visible = true,
  loading,
  disabled,
  color = 'violet',
  portal = true,
}) {
  const { pathname } = useLocation();
  const alignWithSidebar = isBrowserLayout() && isDesktopNavVisible(pathname);

  const bar = (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className={cn(
            'fixed inset-x-0 bottom-0 z-30 pt-3 pb-fixed-cta fly-main-cta-bar',
            !alignWithSidebar && 'fly-main-cta-bar--full',
          )}
        >
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => tg.hapticImpact('medium')}
              className={cn('fly-cta-btn w-full inline-flex items-center justify-center', colorMap[color])}
            >
              {text}
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (disabled || loading) return;
                tg.hapticImpact('medium');
                onClick?.();
              }}
              disabled={disabled || loading}
              className={cn('fly-cta-btn w-full', colorMap[color])}
            >
              {loading ? (
                <span className="inline-flex items-center gap-2 justify-center">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  {text}
                </span>
              ) : (
                text
              )}
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (!portal) return bar;
  if (typeof document === 'undefined') return null;
  return createPortal(bar, document.body);
}
