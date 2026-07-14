import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, AlertTriangle, Check, AlertCircle, ChevronLeft } from 'lucide-react';
import { tg } from '../../lib/tg';
import { updateCardEmail, blockCard } from '../../api';

export function CardSettingsSheet({ card, onClose, onChanged }) {
  const [step, setStep] = useState('menu'); // 'menu' | 'email' | 'close'

  if (step === 'email') {
    return (
      <EmailStep
        card={card}
        onBack={() => setStep('menu')}
        onDone={() => { onChanged?.(); onClose?.(); }}
      />
    );
  }
  if (step === 'close') {
    return (
      <CloseStep
        card={card}
        onBack={() => setStep('menu')}
        onDone={() => { onChanged?.(); onClose?.(); }}
      />
    );
  }
  return <Menu card={card} onClose={onClose} onSelect={setStep} />;
}

function Menu({ card, onClose, onSelect }) {
  const items = [
    {
      key: 'email',
      icon: Mail,
      label: 'Email',
      sub: card?.cardholderEmail || 'Не указан',
    },
    {
      key: 'close',
      icon: AlertTriangle,
      label: 'Закрыть карту',
      sub: 'Необратимо. Остаток вернётся на счёт.',
      danger: true,
    },
  ];
  return (
    <div className="pt-2 pb-2">
      <h2 className="text-[20px] font-bold text-ink leading-tight">Настройки карты</h2>
      {card?.name && (
        <p className="mt-1 text-[14px] text-ink-muted leading-snug">
          {card.name} · •• {card.lastFour}
        </p>
      )}
      <div className="mt-5 space-y-2">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <motion.button
              key={it.key}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              onClick={() => { tg.hapticImpact('light'); onSelect(it.key); }}
              className="w-full flex items-center gap-4 p-3.5 rounded-xl bg-bg-card text-left"
            >
              <span
                className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${
                  it.danger ? 'bg-error/10 text-error' : 'bg-violet/10 text-violet'
                }`}
              >
                <Icon size={18} strokeWidth={2} />
              </span>
              <div className="flex-1 min-w-0">
                <p className={`text-[14px] font-semibold ${it.danger ? 'text-error' : 'text-ink'}`}>
                  {it.label}
                </p>
                <p className="text-[12px] text-ink-muted mt-0.5 truncate">{it.sub}</p>
              </div>
            </motion.button>
          );
        })}
      </div>
      <button
        onClick={() => { tg.hapticImpact('light'); onClose?.(); }}
        className="mt-4 w-full h-11 rounded-full text-[14px] font-semibold text-ink-muted"
      >
        Закрыть
      </button>
    </div>
  );
}

function StepHeader({ title, onBack }) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => { tg.hapticImpact('light'); onBack?.(); }}
        className="w-9 h-9 rounded-full grid place-items-center text-ink-muted active:bg-violet/5 -ml-1"
        aria-label="Назад"
      >
        <ChevronLeft size={20} strokeWidth={2.2} />
      </button>
      <h2 className="text-[20px] font-bold text-ink leading-tight">{title}</h2>
    </div>
  );
}

function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div className="mt-3 flex items-start gap-2.5 p-3 rounded-xl bg-warning/10 border border-warning/30">
      <AlertCircle size={15} strokeWidth={2.2} className="text-warning shrink-0 mt-0.5" />
      <p className="text-[12px] text-ink leading-snug">{message}</p>
    </div>
  );
}

function PrimaryButton({ disabled, submitting, done, onClick, doneLabel, label }) {
  const enabled = !disabled && !submitting && !done;
  return (
    <motion.button
      whileTap={enabled ? { scale: 0.985 } : undefined}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      onClick={onClick}
      disabled={!enabled}
      className={`mt-5 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors flex items-center justify-center gap-2 ${
        enabled
          ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep'
          : 'bg-bg-card text-ink-soft border border-line-card'
      }`}
    >
      {done ? (
        <>
          <Check size={16} strokeWidth={2.6} /> {doneLabel || 'Готово'}
        </>
      ) : submitting ? (
        'Сохраняем…'
      ) : (
        label
      )}
    </motion.button>
  );
}

function EmailStep({ card, onBack, onDone }) {
  const [email, setEmail] = useState(card?.cardholderEmail || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const submit = async () => {
    if (!valid || submitting || !card?.san) return;
    setSubmitting(true);
    setError('');
    try {
      tg.hapticImpact('medium');
      await updateCardEmail(card.san, email.trim());
      tg.hapticNotify('success');
      setDone(true);
      setTimeout(() => onDone?.(), 900);
    } catch (e) {
      tg.hapticNotify('error');
      setError(e?.message || 'Не удалось обновить email');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-2 pb-2">
      <StepHeader title="Email" onBack={onBack} />
      <p className="mt-2 text-[13px] text-ink-muted">
        На этот адрес CardsPro отправляет уведомления и квитанции.
      </p>
      <label className="block mt-5">
        <span className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
          Email
        </span>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          className="mt-1.5 w-full h-[56px] px-4 rounded-xl bg-bg-card border border-line-card focus:border-violet text-[15px] text-ink outline-none transition-colors"
        />
      </label>
      <ErrorBanner message={error} />
      <PrimaryButton
        disabled={!valid}
        submitting={submitting}
        done={done}
        onClick={submit}
        label="Сохранить email"
      />
    </div>
  );
}

function CloseStep({ card, onBack, onDone }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  const canConfirm = confirmText.trim().toUpperCase() === 'ЗАКРЫТЬ';

  const submit = async () => {
    if (!canConfirm || submitting || !card?.san) return;
    setSubmitting(true);
    setError('');
    try {
      tg.hapticImpact('heavy');
      await blockCard(card.san);
      tg.hapticNotify('success');
      setDone(true);
      setTimeout(() => onDone?.(), 1000);
    } catch (e) {
      tg.hapticNotify('error');
      setError(e?.message || 'Не удалось закрыть карту');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-2 pb-2">
      <StepHeader title="Закрыть карту" onBack={onBack} />
      <div className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-error/10 border border-error/30">
        <AlertTriangle size={15} strokeWidth={2.2} className="text-error shrink-0 mt-0.5" />
        <p className="text-[12px] text-ink leading-snug">
          Действие необратимо. После закрытия карта перестанет работать,
          а остаток вернётся на счёт в течение нескольких минут.
        </p>
      </div>
      <label className="block mt-5">
        <span className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
          Введи «ЗАКРЫТЬ» для подтверждения
        </span>
        <input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="ЗАКРЫТЬ"
          className="mt-1.5 w-full h-[56px] px-4 rounded-xl bg-bg-card border border-line-card focus:border-error text-[15px] text-ink outline-none transition-colors"
        />
      </label>
      <ErrorBanner message={error} />
      <motion.button
        whileTap={canConfirm && !submitting && !done ? { scale: 0.985 } : undefined}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={submit}
        disabled={!canConfirm || submitting || done}
        className={`mt-5 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors flex items-center justify-center gap-2 ${
          canConfirm && !submitting && !done
            ? 'bg-error text-white active:bg-error/90'
            : 'bg-bg-card text-ink-soft border border-line-card'
        }`}
      >
        {done ? (
          <>
            <Check size={16} strokeWidth={2.6} /> Заявка отправлена
          </>
        ) : submitting ? (
          'Закрываем…'
        ) : (
          'Закрыть карту'
        )}
      </motion.button>
    </div>
  );
}
