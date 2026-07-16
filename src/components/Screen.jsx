import React from 'react';
import { motion } from 'framer-motion';
import { SafeBottom } from './tg/SafeBottom';
import { TopContentInset } from './tg/TopContentInset';
import { cn } from '../lib/cn';
import { AuroraBackdrop } from './AuroraBackdrop';

function BgImage({ slot }) {
  const webp = slot === 'light' ? '/back16.webp' : '/back14.webp';
  const png = slot === 'light' ? '/back16.png' : '/back14.png';
  const vis = slot === 'light' ? 'dark:hidden' : 'hidden dark:block';
  return (
    <picture
      className={cn(
        'pointer-events-none absolute inset-x-0 top-0 w-full z-0 select-none',
        vis
      )}
    >
      <source srcSet={webp} type="image/webp" />
      <img aria-hidden src={png} alt="" className="w-full" />
    </picture>
  );
}

/**
 * Screen — экран миниапп с aurora-фоном и отступом под BottomTabBar/MainButton.
 */
export function Screen({
  bottomBar,
  children,
  contentClassName,
  showBgImage = false,
  sceneBg = null,
  className,
}) {
  const hasCustomPb = contentClassName && /\bpb-/.test(contentClassName);

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.12, ease: 'linear' }}
      className={cn(
        'relative w-full min-h-dvh flex flex-col bg-bg overflow-x-hidden fly-screen-shell',
        className
      )}
    >
      {showBgImage && (
        <>
          <BgImage slot="light" />
          <BgImage slot="dark" />
        </>
      )}

      <AuroraBackdrop />

      {sceneBg && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0"
          style={{ background: sceneBg, transition: 'background 600ms ease' }}
        />
      )}

      <main
        className={cn(
          'relative z-10 flex-1 overflow-x-hidden touch-pan-y fly-screen-main',
          bottomBar && !hasCustomPb && 'pb-tab-screen',
          contentClassName
        )}
      >
        <TopContentInset />
        {children}
      </main>
      {!bottomBar && !hasCustomPb && <SafeBottom />}
      {bottomBar}
    </motion.div>
  );
}
