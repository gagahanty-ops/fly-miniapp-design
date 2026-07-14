import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Gift, ChevronRight, Check, AtSign, AlertCircle } from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { PickRecipientButton } from '../components/gift/PickRecipientButton';
import { cardsTariffsMock } from '../data/cardsMocks';
import { ArrowChip } from '../components/ui/ArrowChip';
import {
  listSentCardGifts,
  createCardGift,
  cancelCardGift,
} from '../api';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { goBack } from '../lib/nav';

const STATUS_CFG = {
  pending:   { label: 'Ожидает',   cls: 'bg-warning/10 text-warning' },
  claimed:   { label: 'Принят',    cls: 'bg-success/10 text-success' },
  failed:    { label: 'Ошибка',    cls: 'bg-error/10 text-error' },
  cancelled: { label: 'Отменён',   cls: 'bg-ink-soft/10 text-ink-muted' },
  expired:   { label: 'Истёк',     cls: 'bg-error/10 text-error' },
};

function formatGiftDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('ru-RU', {
      day: '2-digit', month: 'long', year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function tariffByProductCode(code) {
  return cardsTariffsMock.find((t) => t.productCode === code) || null;
}

// Дизайн — тот же, что в селекте карт: full-bleed обложки + стеклянная
// полоса цены. Тексты и бейджи адаптированы под подарочный контекст.
const GIFT_ART = { premium: '/g1_bg5.webp', travel: '/g2_bg5.webp', business: '/g3_bg5.webp' };
const GIFT_AR = { premium: '1000 / 501', travel: '1000 / 498', business: '1000 / 515' };
const FACE_IMG = {
  premium: '/card1_face.webp',
  travel: '/card2_face.webp',
  business: '/card3_face.webp',
};
const GIFT_TEXT = {
  premium: {
    title: 'Физическая',
    desc: 'Пластиковая карта для оплат и снятия наличных за границей',
    badge: 'Доставка получателю',
  },
  travel: {
    title: 'Карта для путешествий',
    desc: 'Виртуальная карта для поездок, такси и оплат за границей',
    badge: 'Выпуск карты за 3 минуты',
  },
  business: {
    title: 'Для подписок',
    desc: 'Оплата зарубежных сервисов, AI, игр и подписок',
    badge: 'Онлайн-оплаты по реквизитам',
  },
};

function CardsGifts() {
  const navigate = useNavigate();
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [pickedTariff, setPickedTariff] = useState(null);
  const [selectedGift, setSelectedGift] = useState(null);
  const [gifts, setGifts] = useState([]);
  const [loading, setLoading] = useState(true);

  const sendableTariffs = cardsTariffsMock.filter((t) => !t.comingSoon);

  const loadGifts = async () => {
    try {
      const rows = await listSentCardGifts();
      setGifts(Array.isArray(rows) ? rows : []);
    } catch (_) {
      setGifts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadGifts(); }, []);

  const onSent = () => {
    tg.hapticNotify('success');
    loadGifts();
  };

  const onCancel = async (giftId) => {
    try {
      await cancelCardGift(giftId);
      tg.hapticNotify('success');
      loadGifts();
      setSelectedGift(null);
    } catch (e) {
      tg.hapticNotify('error');
      alert(e?.message || 'Не удалось отменить подарок');
    }
  };

  return (
    <>
      <Screen>
        <PageHeader
          onBack={() => goBack(navigate, '/cards')}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">Подарить карту</h1>
            <p className="mt-1 text-[14px] text-ink-muted leading-snug">
              Карта выпускается на получателя после прохождения KYC
            </p>
          </motion.div>

          <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
            Выберите карту, чтобы подарить
          </p>
          <div className="space-y-3">
            {sendableTariffs.map((t, i) => (
              <GiftTariffRow
                key={t.id}
                tariff={t}
                delay={0.1 + i * 0.05}
                onClick={() => { tg.hapticImpact('medium'); setPickedTariff(t); }}
              />
            ))}
          </div>

          <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
            История подарков
          </p>
          {loading ? (
            <div className="rounded-xl bg-bg-card p-6 text-center text-[14px] text-ink-soft">
              Загружаем…
            </div>
          ) : gifts.length === 0 ? (
            <div className="rounded-xl bg-bg-card p-6 text-center">
              <Gift size={28} strokeWidth={1.6} className="mx-auto mb-3 text-ink-soft" />
              <p className="text-[14px] text-ink-muted">
                Вы пока никому не дарили карту.<br />Самое время поделиться!
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {gifts.map((g) => (
                <GiftHistoryRow key={g.id} gift={g} onClick={() => setSelectedGift(g)} />
              ))}
            </div>
          )}

          <p className="mt-7 px-2 text-[12px] text-ink-soft text-center leading-relaxed">
            Списание происходит сразу с FLY-баланса. Возврат не предусмотрен.
          </p>
        </div>
      </Screen>

      <Sheet open={!!pickedTariff} onClose={() => setPickedTariff(null)}>
        {pickedTariff && (
          <RecipientSheet
            tariff={pickedTariff}
            onSent={() => { onSent(); setPickedTariff(null); }}
            onClose={() => setPickedTariff(null)}
          />
        )}
      </Sheet>

      <Sheet open={!!selectedGift} onClose={() => setSelectedGift(null)}>
        {selectedGift && <GiftDetailSheet gift={selectedGift} onCancel={onCancel} />}
      </Sheet>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet allowCard onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

function GiftTariffRow({ tariff, delay, onClick }) {
  const text = GIFT_TEXT[tariff.id] || { title: tariff.name, desc: '', badge: '' };
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1], delay }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="relative block w-full text-left rounded-[24px] overflow-hidden group"
      style={{ boxShadow: '0 16px 40px -18px rgba(0,0,0,0.55)' }}
      aria-label={`Подарить: ${text.title}`}
    >
      <img
        src={GIFT_ART[tariff.id]}
        alt=""
        loading="eager"
        decoding="async"
        className="block w-full h-auto select-none pointer-events-none"
        style={{ aspectRatio: GIFT_AR[tariff.id] }}
      />
      <span className="absolute top-3 right-3 z-10">
        <ArrowChip className="shadow-fly-sm group-active:bg-violet-deep transition-colors" />
      </span>

      {/* Текстовая колонка строго левее мини-карты на арте, шрифты в vw —
          как в селекте: на узких экранах текст не упирается в карту */}
      <span
        className="absolute left-5 top-4 block"
        style={{ width: 'calc(55% - 20px)', textShadow: '0 1px 10px rgba(22,14,46,0.45)' }}
      >
        <span className="block font-bold text-white leading-[1.1] tracking-tight" style={{ fontSize: 'clamp(14px, 4.8vw, 19px)' }}>{text.title}</span>
        <span className="mt-1 block text-white/90 leading-[1.3]" style={{ fontSize: 'clamp(8.5px, 2.8vw, 11px)' }}>{text.desc}</span>
        {text.badge && (
          <span className="mt-2 inline-flex items-center px-2 py-[3px] rounded-full bg-black/25 backdrop-blur-sm text-white/95 font-semibold whitespace-nowrap" style={{ fontSize: 'clamp(8px, 2.6vw, 10px)' }}>
            {text.badge}
          </span>
        )}
      </span>

      {/* Стеклянная полоса: цена + стартовый баланс подарка */}
      <div className="absolute inset-x-2.5 bottom-2.5">
        <div
          className="relative overflow-hidden px-3.5 py-2 rounded-[16px] backdrop-blur-md flex items-center justify-between gap-1.5"
          style={{ background: 'rgba(12,9,28,0.38)' }}
        >
          <span
            aria-hidden
            className="absolute inset-x-3 top-0 h-px pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)' }}
          />
          <span className="text-[18px] font-bold text-white tabular-nums whitespace-nowrap">
            {tariff.priceRub.toLocaleString('ru-RU')} ₽
          </span>
          <span className="flex items-center gap-1.5">
            <span className="px-2 py-[3px] rounded-full bg-white/20 text-white text-[9px] font-semibold leading-none whitespace-nowrap">
              ${tariff.depositAmount} на карте
            </span>
            {tariff.recommended && (
              <span
                className="inline-flex items-center px-2 py-[3px] rounded-full text-[9px] font-bold uppercase tracking-wider leading-none whitespace-nowrap"
                style={{ background: '#E7C98B', color: '#42351F' }}
              >
                Топ
              </span>
            )}
          </span>
        </div>
      </div>
    </motion.button>
  );
}

function GiftHistoryRow({ gift, onClick }) {
  const tariff = tariffByProductCode(gift.productCode);
  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      onClick={() => { tg.hapticImpact('light'); onClick(); }}
      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-bg-card text-left active:bg-violet/5"
    >
      <div className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-violet grid place-items-center">
        <Gift size={18} strokeWidth={2} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-semibold text-ink truncate">{gift.recipientDisplay}</p>
        <p className="text-[12px] text-ink-muted truncate">
          {(tariff?.name) || gift.productCode} · {formatGiftDate(gift.createdAt)}
        </p>
      </div>
      <GiftStatusBadge status={gift.status} />
      <ChevronRight size={16} strokeWidth={2} className="shrink-0 text-ink-soft" />
    </motion.button>
  );
}

function GiftStatusBadge({ status }) {
  const c = STATUS_CFG[status] || STATUS_CFG.pending;
  return (
    <span className={cn('shrink-0 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full', c.cls)}>
      {c.label}
    </span>
  );
}

function ctaLabel(phase, valid, priceRub) {
  if (phase === 'submitting') return 'Отправка…';
  if (!valid) return 'Введите username';
  return `Отправить · ${priceRub.toLocaleString('ru-RU')} ₽`;
}

function RecipientSheet({ tariff, onSent, onClose }) {
  const [recipient, setRecipient] = useState('');
  const [message, setMessage] = useState('');
  const [phase, setPhase] = useState('idle');
  const [error, setError] = useState('');
  const timersRef = useRef([]);
  // Синхронная защита от двойного нажатия — иначе быстрый дабл-тап
  // успеет проскочить до setPhase('submitting') и создаст два подарка.
  const submittingRef = useRef(false);

  useEffect(() => () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  const handle = recipient.trim().replace(/^@+/, '').toLowerCase();
  const valid = handle.length >= 3;

  const submit = async () => {
    if (submittingRef.current) return;
    if (!valid || phase !== 'idle') return;
    submittingRef.current = true;
    tg.hapticImpact('medium');
    setError('');
    setPhase('submitting');
    try {
      await createCardGift({
        recipient_username: handle,
        product_code: tariff.productCode,
        amount_usd: tariff.depositAmount,
        message: message.trim() || undefined,
      });
      setPhase('done');
      timersRef.current.push(
        window.setTimeout(() => { onSent?.(); onClose(); }, 900)
      );
    } catch (e) {
      if (import.meta.env?.DEV) console.warn('gift create failed', e);
      tg.hapticNotify('error');
      setPhase('idle');
      setError('Не удалось отправить подарок. Проверьте username и попробуйте ещё раз.');
      submittingRef.current = false;
    }
  };

  if (phase === 'done') {
    return (
      <div className="pt-6 pb-6 flex flex-col items-center text-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="w-16 h-16 rounded-full bg-violet text-white grid place-items-center shadow-fly-md"
        >
          <Check size={28} strokeWidth={3} />
        </motion.div>
        <h2 className="mt-4 text-[20px] font-bold text-ink">Подарок отправлен</h2>
        <p className="mt-1 text-[14px] text-ink-muted">
          @{handle} получит уведомление в Telegram
        </p>
      </div>
    );
  }

  return (
    <div className="pt-2 pb-2">
      <div className="flex items-center gap-3">
        <img
          src={FACE_IMG[tariff.id]}
          alt=""
          className="shrink-0 w-[76px] h-auto rounded-[10px] shadow-fly-sm select-none pointer-events-none"
        />
        <div className="flex-1 min-w-0">
          <h2 className="text-[20px] font-bold text-ink leading-tight">Подарок другу</h2>
          <p className="mt-0.5 text-[14px] text-ink-muted leading-snug truncate">
            {tariff.name} · <span className="font-semibold text-ink">{tariff.priceRub.toLocaleString('ru-RU')} ₽</span>
          </p>
        </div>
      </div>

      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Telegram-аккаунт получателя
      </p>
      <div className="flex items-center gap-2 px-4 h-[56px] rounded-xl bg-bg-card border border-line-card focus-within:border-violet transition-colors">
        <AtSign size={18} strokeWidth={2} className="text-ink-soft" />
        <input
          type="text"
          inputMode="text"
          autoCapitalize="none"
          autoCorrect="off"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="username"
          autoFocus
          className="flex-1 bg-transparent outline-none text-[16px] font-medium text-ink placeholder:text-ink-soft"
        />
      </div>
      <PickRecipientButton
        service="cards"
        url="https://t.me/ullubiewbot"
        text="Дарю тебе подарок в Fly"
      />

      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Сообщение (необязательно)
      </p>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value.slice(0, 120))}
        rows={2}
        placeholder="С днём рождения 🎉"
        className="w-full px-4 py-3 rounded-xl bg-bg-card border border-line-card focus:border-violet focus:outline-none text-[14px] text-ink placeholder:text-ink-soft resize-none transition-colors"
      />
      <p className="mt-1 text-right text-[11px] text-ink-soft tabular-nums">{message.length} / 120</p>

      {error && (
        <div className="mt-3 flex items-start gap-2.5 p-3 rounded-xl bg-error/10 border border-error/30">
          <AlertCircle size={15} strokeWidth={2.2} className="text-error shrink-0 mt-0.5" />
          <p className="text-[12px] text-ink leading-snug">{error}</p>
        </div>
      )}

      <motion.button
        whileTap={valid && phase === 'idle' ? { scale: 0.985 } : undefined}
        onClick={submit}
        disabled={!valid || phase !== 'idle'}
        className={cn(
          'mt-5 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors',
          valid && phase === 'idle'
            ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep'
            : 'bg-bg-card text-ink-soft'
        )}
      >
        {ctaLabel(phase, valid, tariff.priceRub)}
      </motion.button>
    </div>
  );
}

function GiftDetailSheet({ gift, onCancel }) {
  const c = STATUS_CFG[gift.status] || STATUS_CFG.pending;
  const tariff = tariffByProductCode(gift.productCode);
  const tariffName = tariff?.name || gift.productCode;
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="pt-2 pb-2">
      <div className="flex items-center gap-3">
        {tariff ? (
          <img
            src={FACE_IMG[tariff.id]}
            alt=""
            className="shrink-0 w-[64px] h-auto rounded-[9px] shadow-fly-sm select-none pointer-events-none"
          />
        ) : (
          <div className="shrink-0 w-12 h-12 rounded-xl bg-violet/10 text-violet grid place-items-center">
            <Gift size={22} strokeWidth={2} />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h2 className="text-[18px] font-bold text-ink leading-tight truncate">{gift.recipientDisplay}</h2>
          {gift.recipientUsername && (
            <p className="text-[12px] text-ink-muted truncate">@{gift.recipientUsername}</p>
          )}
        </div>
        <span className={cn('shrink-0 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full', c.cls)}>
          {c.label}
        </span>
      </div>

      <div className="mt-4 rounded-xl bg-bg-card overflow-hidden">
        <DetailRow label="Тариф" value={tariffName} />
        <DetailRow
          label="Стартовый баланс"
          value={`$${Number(gift.amountUsd ?? 0).toFixed(2)}`}
          bordered
        />
        <DetailRow
          label="Списано с баланса"
          value={`${Number(gift.amountRub ?? 0).toLocaleString('ru-RU')} ₽`}
          bordered
        />
        <DetailRow label="Дата" value={formatGiftDate(gift.createdAt)} bordered />
        {gift.status === 'pending' && gift.expiresAt && (
          <DetailRow label="Истечёт" value={formatGiftDate(gift.expiresAt)} bordered />
        )}
      </div>

      {gift.message && (
        <div className="mt-3 px-4 py-3 rounded-xl bg-violet/10">
          <p className="text-[11px] font-semibold text-violet uppercase tracking-wider mb-1">Сообщение</p>
          <p className="text-[14px] text-ink leading-snug">{gift.message}</p>
        </div>
      )}

      {gift.status === 'pending' && (
        <motion.button
          whileTap={{ scale: 0.985 }}
          onClick={() => {
            if (confirming) { onCancel?.(gift.id); return; }
            setConfirming(true);
          }}
          className="mt-5 w-full h-[48px] rounded-full text-[14px] font-semibold border border-line-card text-error bg-bg-card active:bg-error/5"
        >
          {confirming ? 'Точно отменить? Деньги не возвращаются' : 'Отменить подарок'}
        </motion.button>
      )}
    </div>
  );
}

function DetailRow({ label, value, bordered }) {
  return (
    <div className={cn('flex items-center justify-between gap-3 px-4 py-3.5', bordered && 'border-t border-line-card')}>
      <p className="text-[13px] text-ink-muted">{label}</p>
      <p className="text-[14px] font-semibold text-ink text-right truncate">{value}</p>
    </div>
  );
}

export default CardsGifts;
