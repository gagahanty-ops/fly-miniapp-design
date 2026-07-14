import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CardItem } from './CardItem';
import { tg } from '../../lib/tg';

export function CardCarousel({
  cards,
  activeIndex,
  onActiveChange,
  topupSan = null,
  topupStartedAt = null,
  topupOutcome = null,
}) {
  const scrollerRef = useRef(null);
  const [hiddenIds, setHiddenIds] = useState(() => new Set());
  const activeIndexRef = useRef(activeIndex);
  const onActiveChangeRef = useRef(onActiveChange);
  const slideCentersRef = useRef([]);
  const lastHapticAtRef = useRef(0);

  useEffect(() => { activeIndexRef.current = activeIndex; }, [activeIndex]);
  useEffect(() => { onActiveChangeRef.current = onActiveChange; }, [onActiveChange]);

  const measureSlides = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    slideCentersRef.current = Array.from(el.children).map(
      (s) => s.offsetLeft + s.offsetWidth / 2,
    );
  }, []);

  useEffect(() => {
    measureSlides();
    window.addEventListener('resize', measureSlides);
    return () => window.removeEventListener('resize', measureSlides);
  }, [cards.length, measureSlides]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const center = el.scrollLeft + el.clientWidth / 2;
        const centers = slideCentersRef.current;
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < centers.length; i++) {
          const dist = Math.abs(centers[i] - center);
          if (dist < bestDist) { bestDist = dist; bestIdx = i; }
        }
        if (bestIdx !== activeIndexRef.current) {
          const now = Date.now();
          if (now - lastHapticAtRef.current > 120) {
            tg.hapticImpact('light');
            lastHapticAtRef.current = now;
          }
          onActiveChangeRef.current(bestIdx);
        }
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [cards.length]);

  // Pointer drag for desktop mouse (native scroll + snap).
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || cards.length <= 1) return;

    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let lock = null;
    let dragging = false;
    let activePointerId = null;

    const resetGesture = () => {
      dragging = false;
      lock = null;
      activePointerId = null;
    };

    const onPointerDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (activePointerId != null) return;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      startScrollLeft = el.scrollLeft;
      lock = null;
      dragging = false;
    };

    const onPointerMove = (e) => {
      if (e.pointerId !== activePointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);

      if (lock === null) {
        if (adx < 8 && ady < 8) return;
        lock = adx > ady * 1.3 ? 'x' : 'y';
        if (lock === 'x') {
          dragging = true;
          el.setPointerCapture(e.pointerId);
        } else {
          resetGesture();
          return;
        }
      }
      if (lock === 'x' && dragging) {
        if (e.cancelable) e.preventDefault();
        el.scrollLeft = startScrollLeft - dx;
      }
    };

    const onPointerUp = (e) => {
      if (e.pointerId !== activePointerId) return;
      if (dragging && el.hasPointerCapture(e.pointerId)) {
        el.releasePointerCapture(e.pointerId);
      }
      resetGesture();
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove, { passive: false });
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);
    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
    };
  }, [cards.length]);

  const scrollToIndex = (index) => {
    const el = scrollerRef.current;
    if (!el) return;
    measureSlides();
    const center = slideCentersRef.current[index];
    if (center == null) return;
    el.scrollTo({ left: center - el.clientWidth / 2, behavior: 'smooth' });
    if (index !== activeIndexRef.current) {
      tg.hapticImpact('light');
      onActiveChangeRef.current(index);
    }
  };

  const toggleHidden = (id) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="relative">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -inset-y-8 overflow-hidden">
        <div
          className="absolute top-[5%] left-[3%] w-[62%] h-[90%] rounded-full"
          style={{ background: 'radial-gradient(ellipse, rgba(118,82,255,0.62) 0%, transparent 68%)', filter: 'blur(26px)' }}
        />
        <div
          className="absolute top-0 right-[3%] w-[50%] h-[88%] rounded-full"
          style={{ background: 'radial-gradient(ellipse, rgba(192,144,255,0.52) 0%, transparent 65%)', filter: 'blur(32px)' }}
        />
        <div
          className="absolute bottom-[5%] left-[28%] w-[44%] h-[60%] rounded-full"
          style={{ background: 'radial-gradient(ellipse, rgba(68,40,188,0.44) 0%, transparent 62%)', filter: 'blur(22px)' }}
        />
      </div>

      <div
        ref={scrollerRef}
        className={`flex gap-3 overflow-x-auto snap-x snap-mandatory px-5 [&::-webkit-scrollbar]:hidden select-none cursor-grab active:cursor-grabbing ${
          cards.length === 1 ? 'justify-center' : ''
        }`}
        style={{
          scrollbarWidth: 'none',
          touchAction: 'pan-x',
          overscrollBehaviorX: 'contain',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {cards.map((card) => (
          <div
            key={card.id}
            className="snap-center shrink-0 w-[calc(100vw-72px)] max-w-[340px]"
            style={{ scrollSnapStop: 'always' }}
          >
            <CardItem
              card={card}
              hidden={hiddenIds.has(card.id)}
              onToggleHidden={() => toggleHidden(card.id)}
              locked={card.status !== 'active' || !!card.requiresMaintenance}
              topupPending={topupSan != null && card.san === topupSan}
              topupStartedAt={topupSan != null && card.san === topupSan ? topupStartedAt : null}
              topupOutcome={topupSan != null && card.san === topupSan ? topupOutcome : null}
            />
          </div>
        ))}
      </div>

      {cards.length > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          {cards.map((c, i) => (
            <button
              key={c.id}
              type="button"
              aria-label={`Карта ${i + 1}`}
              onClick={() => scrollToIndex(i)}
              className={`h-2 rounded-full transition-all duration-base ease-fly ${
                i === activeIndex ? 'w-6 bg-violet' : 'w-2 bg-violet/25'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
