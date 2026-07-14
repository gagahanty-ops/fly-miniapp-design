import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Check, AlertCircle } from 'lucide-react';
import { tg } from '../../lib/tg';
import { setCardPin, updateCardPin } from '../../api';

// Один шит — два режима: впервые установить PIN или сменить старый.
// При неуспехе `set-pin` (например, PIN уже задан) автоматически
// переключаемся в режим update.
export function PinSheet({ card, onClose }) {
  const [mode, setMode] = useState('set'); // 'set' | 'change'
  const [oldPin, setOldPin] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const firstInputRef = useRef(null);
  useEffect(() => {
    const t = setTimeout(() => firstInputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [mode]);

  const pinValid = /^\d{4}$/.test(pin);
  const confirmValid = pin === confirmPin && pinValid;
  const oldValid = /^\d{4}$/.test(oldPin);
  const canSubmit =
    !submitting && pinValid && confirmValid && (mode === 'set' || oldValid);

  const onlyDigits = (v) => v.replace(/\D/g, '').slice(0, 4);

  const submit = async () => {
    if (!canSubmit || !card?.san) return;
    setSubmitting(true);
    setError('');
    try {
      tg.hapticImpact('medium');
      if (mode === 'set') {
        await setCardPin(card.san, pin);
      } else {
        await updateCardPin(card.san, oldPin, pin);
      }
      tg.hapticNotify('success');
      setDone(true);
      setTimeout(() => onClose?.(), 900);
    } catch (e) {
      tg.hapticNotify('error');
      const msg = e?.message || 'Не удалось сохранить PIN';
      // Если бэк сказал, что PIN уже установлен — переключаем UI на смену.
      if (
        mode === 'set' &&
        /already|exists|есть|установлен|задан/i.test(msg)
      ) {
        setMode('change');
        setError('PIN уже установлен — введи старый, чтобы сменить.');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-2 pb-2">
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 rounded-xl bg-violet/10 grid place-items-center text-violet shrink-0">
          <Lock size={18} strokeWidth={2.2} />
        </span>
        <div className="flex-1 min-w-0">
          <h2 className="text-[20px] font-bold text-ink leading-tight">
            {mode === 'set' ? 'Установить PIN' : 'Сменить PIN'}
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-muted truncate">
            {card?.name ? `${card.name} · •• ${card.lastFour}` : '4-значный код'}
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-bg-elev">
        <ModeTab
          active={mode === 'set'}
          onClick={() => { tg.hapticImpact('light'); setMode('set'); setError(''); }}
          label="Установить"
        />
        <ModeTab
          active={mode === 'change'}
          onClick={() => { tg.hapticImpact('light'); setMode('change'); setError(''); }}
          label="Сменить"
        />
      </div>

      <div className="mt-5 space-y-3">
        {mode === 'change' && (
          <PinField
            ref={firstInputRef}
            label="Старый PIN"
            value={oldPin}
            onChange={(v) => setOldPin(onlyDigits(v))}
          />
        )}
        <PinField
          ref={mode === 'set' ? firstInputRef : null}
          label="Новый PIN"
          value={pin}
          onChange={(v) => setPin(onlyDigits(v))}
        />
        <PinField
          label="Повтор нового PIN"
          value={confirmPin}
          onChange={(v) => setConfirmPin(onlyDigits(v))}
          error={confirmPin.length === 4 && pin !== confirmPin}
        />
      </div>

      {confirmPin.length === 4 && pin !== confirmPin && (
        <p className="mt-3 text-[12px] text-error px-2">PIN-коды не совпадают</p>
      )}

      {error && (
        <div className="mt-3 flex items-start gap-2.5 p-3 rounded-xl bg-warning/10 border border-warning/30">
          <AlertCircle size={15} strokeWidth={2.2} className="text-warning shrink-0 mt-0.5" />
          <p className="text-[12px] text-ink leading-snug">{error}</p>
        </div>
      )}

      <motion.button
        whileTap={canSubmit ? { scale: 0.985 } : undefined}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={submit}
        disabled={!canSubmit || done}
        className={`mt-5 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors flex items-center justify-center gap-2 ${
          canSubmit && !done
            ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep'
            : 'bg-bg-card text-ink-soft border border-line-card'
        }`}
      >
        {done ? (
          <>
            <Check size={16} strokeWidth={2.6} /> Готово
          </>
        ) : submitting ? (
          'Сохраняем…'
        ) : mode === 'set' ? (
          'Установить PIN'
        ) : (
          'Сменить PIN'
        )}
      </motion.button>

      <button
        onClick={() => { tg.hapticImpact('light'); onClose?.(); }}
        className="mt-2 w-full h-11 rounded-full text-[14px] font-semibold text-ink-muted"
      >
        Закрыть
      </button>
    </div>
  );
}

function ModeTab({ active, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className={`h-9 rounded-lg text-[13px] font-semibold transition-colors ${
        active ? 'bg-bg-card text-ink shadow-sm' : 'text-ink-muted'
      }`}
    >
      {label}
    </button>
  );
}

const PinField = React.forwardRef(function PinField(
  { label, value, onChange, error },
  ref,
) {
  return (
    <label className="block">
      <span className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
        {label}
      </span>
      <input
        ref={ref}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={4}
        placeholder="••••"
        className={`mt-1.5 w-full h-[56px] px-4 rounded-xl bg-bg-card border text-center text-[24px] font-bold tabular-nums tracking-[0.5em] outline-none transition-colors ${
          error
            ? 'border-error focus:border-error'
            : 'border-line-card focus:border-violet'
        }`}
      />
    </label>
  );
});
