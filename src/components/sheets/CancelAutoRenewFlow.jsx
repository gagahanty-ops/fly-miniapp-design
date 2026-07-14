import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, ChevronLeft } from 'lucide-react';
import { Sheet } from '../ui/Sheet';
import { tg } from '../../lib/tg';
import { saveSelection } from '../../data/vpnPlans';
import {
  vpnAutoRenewCancelStep2,
  vpnAutoRenewCancelConfirm,
} from '../../api';

const BUFFER_TEXT =
  'Вы уверены, что хотите отменить подписку?\n\n' +
  'Чаще всего подписку отменяют, если не получилось настроить VPN или скорость ' +
  'кажется низкой. Наша поддержка быстро решает такие проблемы!\n\n' +
  'Давайте мы поможем вам всё настроить?';

const SUPPORT_URL = 'https://t.me/flysup_bot';

/**
 * Трёхшаговая отмена автопродления VPN — как cancel_subscription в боте.
 * step1: буфер + поддержка / передумал / да, отменить
 * step2: оффер 30% (только при активном CP)
 * confirm: отказ от скидки → отмена CP
 */
export function CancelAutoRenewFlow({ open, onClose, onComplete }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [offer, setOffer] = useState(null);
  const [doneMessage, setDoneMessage] = useState('');

  const reset = () => {
    setStep(1);
    setBusy(false);
    setErr('');
    setOffer(null);
    setDoneMessage('');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const finish = (subscription, message) => {
    if (subscription) {
      onComplete({ auto_renew: false, subscription, message });
    } else {
      onComplete({ auto_renew: false, message });
    }
    setStep(4);
    setDoneMessage(message || 'Автоплатеж отключен.');
  };

  const goStep2 = async () => {
    setBusy(true);
    setErr('');
    try {
      const r = await vpnAutoRenewCancelStep2();
      if (!r.has_cp) {
        if (r.lava_only) {
          await confirmCancel();
          return;
        }
        finish(null, r.message || 'Автоплатёж уже отключён.');
        tg.hapticNotify('success');
        return;
      }
      setOffer(r);
      setStep(2);
      tg.hapticImpact('light');
    } catch (e) {
      setErr(e.message || 'Ошибка');
      tg.hapticNotify('error');
    } finally {
      setBusy(false);
    }
  };

  const acceptOffer = () => {
    if (!offer?.tier_id || !offer?.plan_id) return;
    saveSelection(offer.tier_id, offer.plan_id);
    tg.hapticImpact('medium');
    handleClose();
    navigate(
      `/vpn/checkout?retention_cancel=1&tier=${encodeURIComponent(offer.tier_id)}&plan=${encodeURIComponent(offer.plan_id)}`,
      {
        state: {
          retentionOffer: {
            tier_id: offer.tier_id,
            plan_id: offer.plan_id,
            discounted_amount: offer.discounted_amount,
            full_amount: offer.full_amount,
            label: offer.retain_button,
          },
        },
      }
    );
  };

  const confirmCancel = async () => {
    setBusy(true);
    setErr('');
    try {
      const r = await vpnAutoRenewCancelConfirm();
      finish(r.subscription, r.message);
      tg.hapticNotify('success');
    } catch (e) {
      setErr(e.message || 'Не удалось отменить автоплатеж');
      tg.hapticNotify('error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={handleClose}>
      {step === 1 && (
        <>
          <h2 className="text-[19px] font-bold text-ink leading-snug">
            Отмена автопродления
          </h2>
          <p className="mt-3 text-[14px] text-ink-muted leading-relaxed whitespace-pre-line">
            {BUFFER_TEXT}
          </p>
          {err && (
            <p className="mt-3 text-[13px] text-error">{err}</p>
          )}
          <div className="mt-5 space-y-2">
            <a
              href={SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => tg.hapticImpact('light')}
              className="w-full h-12 rounded-full bg-success/10 text-success border border-success/25 font-semibold text-[14px] flex items-center justify-center gap-2"
            >
              <MessageCircle size={16} strokeWidth={2.2} />
              Написать в поддержку (Поможем!)
            </a>
            <button
              type="button"
              onClick={handleClose}
              className="w-full h-12 rounded-full bg-bg-card border border-line-card text-ink font-semibold text-[14px]"
            >
              Я передумал
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={goStep2}
              className="w-full h-12 rounded-full bg-error/10 text-error border border-error/25 font-semibold text-[14px] disabled:opacity-50"
            >
              {busy ? 'Загрузка…' : 'Да, точно отменить'}
            </button>
          </div>
        </>
      )}

      {step === 2 && offer && (
        <>
          <h2 className="text-[19px] font-bold text-ink leading-snug">
            Специальное предложение
          </h2>
          <p className="mt-3 text-[14px] text-ink-muted leading-relaxed whitespace-pre-line">
            {offer.step2_text || (
              'Не спеши уходить! Мы подготовили предложение: 30% скидка от последней ' +
              'оплаченной подписки.\nОставляем?'
            )}
          </p>
          {err && (
            <p className="mt-3 text-[13px] text-error">{err}</p>
          )}
          <div className="mt-5 space-y-2">
            <button
              type="button"
              disabled={busy}
              onClick={acceptOffer}
              className="w-full h-12 rounded-full bg-violet text-white font-semibold text-[14px] shadow-fly-sm disabled:opacity-50"
            >
              {offer.retain_button ||
                `Да, оставить со скидкой 30% — ${offer.discounted_amount} ₽`}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={confirmCancel}
              className="w-full h-12 rounded-full bg-error/10 text-error border border-error/25 font-semibold text-[14px] disabled:opacity-50"
            >
              {busy ? 'Отмена…' : 'Отказаться от скидки'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setStep(1)}
              className="w-full h-11 rounded-full text-ink-muted font-semibold text-[13px] inline-flex items-center justify-center gap-1"
            >
              <ChevronLeft size={16} strokeWidth={2.2} />
              Назад
            </button>
          </div>
        </>
      )}

      {step === 4 && (
        <>
          <h2 className="text-[19px] font-bold text-ink">Готово</h2>
          <p className="mt-3 text-[14px] text-ink-muted leading-relaxed whitespace-pre-line">
            {doneMessage}
          </p>
          <button
            type="button"
            onClick={handleClose}
            className="mt-5 w-full h-12 rounded-full bg-violet text-white font-semibold text-[14px]"
          >
            Понятно
          </button>
        </>
      )}
    </Sheet>
  );
}
