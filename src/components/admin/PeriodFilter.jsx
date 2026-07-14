import React, { useState, useEffect } from 'react';
import { Calendar, Check } from 'lucide-react';
import { cn } from '../../lib/cn';
import { tg } from '../../lib/tg';

const PRESETS = [
  { key: '1', days: 1, label: 'Сегодня' },
  { key: '7', days: 7, label: '7 дней' },
  { key: '30', days: 30, label: '30 дней' },
  { key: '90', days: 90, label: '90 дней' },
  { key: '365', days: 365, label: 'Год' },
  { key: 'custom', days: null, label: 'Период' },
];

function toIsoDate(d) {
  if (!d) return '';
  const dt = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(dt.getTime())) return '';
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function today() {
  return toIsoDate(new Date());
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toIsoDate(d);
}

/**
 * Period filter with quick presets (7/30/90/365 days) and custom from-to range.
 *
 * Props:
 *  - value: { days?: number, from?: string, to?: string }
 *  - onChange: (next) => void
 *  - className?: string
 */
export function PeriodFilter({ value, onChange, className }) {
  const activeKey = value?.from && value?.to
    ? 'custom'
    : String(value?.days || 30);

  const [showCustom, setShowCustom] = useState(activeKey === 'custom');
  const [from, setFrom] = useState(value?.from || daysAgo(30));
  const [to, setTo] = useState(value?.to || today());
  const [error, setError] = useState(null);

  useEffect(() => {
    if (value?.from) setFrom(value.from);
    if (value?.to) setTo(value.to);
  }, [value?.from, value?.to]);

  const selectPreset = (preset) => {
    tg.hapticImpact('light');
    if (preset.key === 'custom') {
      setShowCustom(true);
      return;
    }
    setShowCustom(false);
    setError(null);
    onChange({ days: preset.days });
  };

  const applyCustom = () => {
    if (!from || !to) {
      setError('Укажите обе даты');
      return;
    }
    if (from > to) {
      setError('«От» должна быть раньше «До»');
      return;
    }
    setError(null);
    tg.hapticImpact('medium');
    onChange({ from, to });
  };

  return (
    <div className={cn('mt-4', className)}>
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-5 px-5">
        {PRESETS.map((p) => {
          const active = activeKey === p.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => selectPreset(p)}
              className={cn(
                'shrink-0 px-3.5 py-2 rounded-full text-[12px] font-semibold transition-colors inline-flex items-center gap-1.5',
                active
                  ? 'bg-violet text-white shadow-fly-sm'
                  : 'bg-bg-card border border-line-card text-ink-muted',
              )}
            >
              {p.key === 'custom' && <Calendar size={12} strokeWidth={2.2} />}
              {p.label}
            </button>
          );
        })}
      </div>

      {showCustom && (
        <div className="mt-3 rounded-xl bg-bg-card border border-line-card p-3.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-[10px] font-bold text-ink-soft uppercase tracking-wider mb-1">От</p>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                max={to || today()}
                className="w-full h-10 px-3 rounded-lg bg-bg-elev text-ink text-[13px] outline-none border border-transparent focus-visible:border-violet"
              />
            </div>
            <div>
              <p className="text-[10px] font-bold text-ink-soft uppercase tracking-wider mb-1">До</p>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                min={from}
                max={today()}
                className="w-full h-10 px-3 rounded-lg bg-bg-elev text-ink text-[13px] outline-none border border-transparent focus-visible:border-violet"
              />
            </div>
          </div>
          {error && (
            <p className="mt-2 text-[11px] text-error">{error}</p>
          )}
          <button
            type="button"
            onClick={applyCustom}
            className="mt-3 w-full h-10 rounded-lg bg-violet text-white text-[13px] font-semibold shadow-fly-sm inline-flex items-center justify-center gap-1.5"
          >
            <Check size={14} strokeWidth={2.5} />
            Применить
          </button>
        </div>
      )}
    </div>
  );
}

export const periodFilterPresets = PRESETS;