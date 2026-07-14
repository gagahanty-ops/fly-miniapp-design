import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';

const COUNT_DURATION_MS = 700;
const POLL_BUDGET_MS = 8000;
const DONE_HOLD_MS = 1100;

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function useTweenedNumber(target, duration = COUNT_DURATION_MS) {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  const rafRef = useRef(0);

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    const start = performance.now();
    const from = fromRef.current;
    if (target === from) return;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = easeOutCubic(t);
      const cur = from + (target - from) * eased;
      setValue(cur);
      fromRef.current = cur;
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return value;
}

export function AnimatedBalance({
  value,
  symbol = '$',
  pending = false,
  startedAt = null,
  outcome = null, // 'success' | 'timeout' | null — что показывать при переходе pending→false
}) {
  const animated = useTweenedNumber(value);
  const [now, setNow] = useState(() => Date.now());
  const [justFinished, setJustFinished] = useState(false);
  const wasPendingRef = useRef(pending);

  useEffect(() => {
    if (!pending) return;
    // Обновляем тикер раз в 150мс — этого хватает для плавности прогресс-кольца.
    const id = setInterval(() => setNow(Date.now()), 150);
    setNow(Date.now());
    return () => clearInterval(id);
  }, [pending]);

  useEffect(() => {
    if (pending) {
      wasPendingRef.current = true;
      return;
    }
    // pending=false. Если до этого был pending — показываем финиш только при success.
    if (wasPendingRef.current) {
      wasPendingRef.current = false;
      if (outcome === 'success') {
        setJustFinished(true);
        const id = setTimeout(() => setJustFinished(false), DONE_HOLD_MS);
        return () => clearTimeout(id);
      }
    }
  }, [pending, outcome]);

  const progress = pending && startedAt
    ? Math.min(0.92, (now - startedAt) / POLL_BUDGET_MS)
    : (justFinished ? 1 : 0);

  const formatted = animated.toLocaleString('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const showRing = pending || justFinished;

  return (
    <span className="relative inline-flex items-baseline gap-2 align-baseline">
      <span
        className="tabular-nums leading-none"
        style={{
          animation: pending
            ? 'fly-bal-pulse 1.5s ease-in-out infinite'
            : justFinished
              ? 'fly-bal-flash 0.9s ease-out forwards'
              : undefined,
        }}
      >
        {symbol}{formatted}
      </span>
      {showRing && (
        <span
          className="self-center shrink-0"
          style={{ transform: 'translateY(-1px)' }}
        >
          <ProgressRing progress={progress} done={justFinished} />
        </span>
      )}
      <style>{`
        @keyframes fly-bal-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.55; }
        }
        @keyframes fly-bal-flash {
          0% { text-shadow: 0 0 0 rgba(138,111,255,0); }
          25% { text-shadow: 0 0 18px rgba(138,111,255,0.85); }
          100% { text-shadow: 0 0 0 rgba(138,111,255,0); }
        }
      `}</style>
    </span>
  );
}

function ProgressRing({ progress, done }) {
  const SIZE = 14;
  const STROKE = 1.6;
  const r = (SIZE - STROKE) / 2;
  const c = 2 * Math.PI * r;
  const dash = c * Math.max(0.04, Math.min(1, progress));
  return (
    <span
      className="relative inline-grid place-items-center"
      style={{ width: SIZE, height: SIZE }}
    >
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="absolute inset-0"
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          opacity={done ? 0 : 1}
          style={{ transition: 'stroke-dasharray 0.35s ease-out, opacity 0.2s linear' }}
        />
      </svg>
      {done && <Check size={9} strokeWidth={3} className="relative" />}
    </span>
  );
}
