import React from 'react';
import { Eye, EyeOff, Gift, Lock, Clock, Truck, Package } from 'lucide-react';
import { motion } from 'framer-motion';
import { tg } from '../../lib/tg';
import { currencySymbol } from '../../lib/currency';
import { AnimatedBalance } from './AnimatedBalance';

const DELIVERY_LABEL = {
  awaiting_production: 'Ожидает производства',
  producing: 'Изготавливается',
  shipped: 'В пути',
  delivered: 'Доставлена',
};

const DELIVERY_ICON = {
  awaiting_production: Clock,
  producing: Package,
  shipped: Truck,
  delivered: null,
};

// ─── Variant theming (тот же визуальный язык, что в карусели CardSelect) ──
// Premium: dark velvet + золотой акцент. Travel: фиолет + глобус-меридианы.
// Business: deep purple + neon-stripe + grid.
const VARIANT_BG = {
  premium:  'linear-gradient(135deg, #1E1631 0%, #2A1F47 55%, #16101F 100%)',
  travel:   'linear-gradient(135deg, #8A6FFF 0%, #6447F0 55%, #3F1FCC 100%)',
  business: 'linear-gradient(135deg, #4E2DC9 0%, #2A1F47 100%)',
};

export const VARIANT_BORDER = {
  premium:  'rgba(233,196,106,0.45)',
  travel:   'rgba(255,255,255,0.30)',
  business: 'rgba(170,130,255,0.45)',
};

// Маленькая визуальная плашка-превью карты (для списка подарков, выбора
// тарифа в чекаутах и т.п.). Тот же вариант оформления, что у CardItem.
export function MiniCardPreview({ tariffId, gradient, className = '', style }) {
  return (
    <div
      className={`relative rounded-lg overflow-hidden ${className}`}
      style={{
        border: `1px solid ${(tariffId && VARIANT_BORDER[tariffId]) || 'rgba(255,255,255,0.25)'}`,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 2px 6px rgba(20,10,50,0.25)',
        ...style,
      }}
    >
      <VariantBackdrop variant={tariffId} gradient={gradient} />
      <div
        className="absolute inset-x-0 top-0 h-px pointer-events-none z-10"
        style={{ background: 'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.85) 50%, transparent 95%)' }}
      />
      <img
        src="/logo.svg"
        alt=""
        className="absolute top-1.5 left-1.5 w-3.5 h-auto opacity-90 z-10"
        aria-hidden
      />
    </div>
  );
}

function PremiumDecor({ dimmed }) {
  return (
    <>
      {/* Гильош-узор золотом */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: dimmed ? 0.10 : 0.18,
          background:
            'repeating-linear-gradient(115deg, rgba(233,196,106,0.5) 0 1px, transparent 1px 14px),' +
            'repeating-linear-gradient(-115deg, rgba(233,196,106,0.4) 0 1px, transparent 1px 18px)',
        }}
      />
      <div
        className="absolute -top-12 -right-10 w-44 h-44 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(closest-side, rgba(233,196,106,0.22), transparent)' }}
      />
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{ background: 'radial-gradient(120% 80% at 80% 0%, rgba(233,196,106,0.30), transparent 60%)' }}
      />
    </>
  );
}

function TravelDecor({ dimmed }) {
  return (
    <>
      {/* Дуги-меридианы как у глобуса справа */}
      <svg
        viewBox="0 0 220 130"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden
        preserveAspectRatio="xMidYMid slice"
        style={{ opacity: dimmed ? 0.6 : 1 }}
      >
        <g fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1">
          <ellipse cx="170" cy="65" rx="80" ry="70" />
          <ellipse cx="170" cy="65" rx="55" ry="70" />
          <ellipse cx="170" cy="65" rx="30" ry="70" />
          <path d="M90 65 H250" />
          <path d="M100 30 Q170 50 240 30" />
          <path d="M100 100 Q170 80 240 100" />
        </g>
      </svg>
      {/* Aurora-блик из левого нижнего угла */}
      <div
        className="absolute -bottom-10 -left-10 w-44 h-44 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(closest-side, rgba(196,178,255,0.32), transparent)' }}
      />
      {/* Диагональный мягкий гланц */}
      <div
        className="absolute -inset-1 pointer-events-none"
        style={{
          background:
            'linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.16) 50%, transparent 65%)',
        }}
      />
    </>
  );
}

function BusinessDecor({ dimmed }) {
  return (
    <>
      {/* Тех-сетка точек */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: dimmed ? 0.12 : 0.22,
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.55) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />
      <div
        className="absolute -top-14 -right-10 w-44 h-44 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(closest-side, rgba(170,130,255,0.32), transparent)' }}
      />
      {/* Неоновая косая полоса — без mix-blend (на iOS-snap'е ловил кадры
          из-за форс-перерисовки composited layer'а) */}
      <div
        className="absolute -inset-1 pointer-events-none"
        style={{
          background:
            'linear-gradient(115deg, transparent 38%, rgba(200,170,255,0.22) 50%, transparent 62%)',
          opacity: dimmed ? 0.6 : 1,
        }}
      />
    </>
  );
}

function GenericDecor({ gradient, dimmed }) {
  return (
    <>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: gradient,
          opacity: dimmed ? 0.45 : 0.62,
          filter: dimmed ? 'saturate(0.7)' : 'none',
        }}
      />
      <div
        className="absolute -top-10 -right-10 w-40 h-40 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(220,180,255,0.30) 0%, transparent 65%)' }}
      />
      <div
        className="absolute -bottom-12 -left-10 w-44 h-44 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(100,70,200,0.20) 0%, transparent 65%)' }}
      />
    </>
  );
}

export function VariantBackdrop({ variant, gradient, dimmed }) {
  if (variant && VARIANT_BG[variant]) {
    return (
      <>
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: VARIANT_BG[variant],
            filter: dimmed ? 'saturate(0.65) brightness(0.85)' : 'none',
          }}
        />
        {variant === 'premium'  && <PremiumDecor  dimmed={dimmed} />}
        {variant === 'travel'   && <TravelDecor   dimmed={dimmed} />}
        {variant === 'business' && <BusinessDecor dimmed={dimmed} />}
      </>
    );
  }
  return <GenericDecor gradient={gradient} dimmed={dimmed} />;
}

export function CardItem({
  card,
  hidden,
  onToggleHidden,
  locked = false,
  topupPending = false,
  topupStartedAt = null,
  topupOutcome = null,
}) {
  const isGift = card.status === 'gift';
  // Физический пластик: пока не доставлен — карта визуально «в производстве»,
  // реквизиты не показываем (виртуалка от CardsPro есть, но юзер должен ждать).
  const physicalPending =
    !!card.physical && card.deliveryStatus && card.deliveryStatus !== 'delivered';
  // Подарочный плейсхолдер всегда заблокирован визуально — поверх замок-иконка
  // с подписью и подсказкой про KYC.
  const effectiveLocked = locked || isGift || physicalPending;
  const effectiveHidden = effectiveLocked || hidden;
  const DeliveryIcon = physicalPending ? DELIVERY_ICON[card.deliveryStatus] : null;

  const variant = card.tariffId; // 'premium' | 'travel' | 'business' | null
  const borderColor = (variant && VARIANT_BORDER[variant]) || 'rgba(255, 255, 255, 0.25)';
  return (
    <div
      className="relative w-full rounded-xl overflow-hidden p-5 text-white shrink-0 flex flex-col"
      style={{
        border: `1px solid ${borderColor}`,
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.45), inset 0 -1px 0 rgba(255, 255, 255, 0.05), 0 6px 16px rgba(20, 10, 50, 0.35)',
        aspectRatio: '1.7 / 1',
        // GPU-слой + paint-containment: декорации не вызывают перерисовку
        // соседних карт, а CSS scroll-snap не «зависает» при свайпе.
        transform: 'translateZ(0)',
        contain: 'layout paint',
      }}
    >
      <VariantBackdrop variant={variant} gradient={card.gradient} dimmed={effectiveLocked} />
      <div className="absolute inset-0 pointer-events-none hidden dark:block" style={{ background: 'rgba(22, 14, 52, 0.18)' }} />
      <div
        className="absolute inset-x-0 top-0 h-px pointer-events-none z-20"
        style={{ background: 'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.90) 35%, rgba(255,255,255,0.70) 65%, transparent 95%)' }}
      />

      <div className="relative flex items-start justify-between">
        <img src="/logo.svg" alt="FLY" className="w-7 h-auto opacity-90" />
        {!effectiveLocked && (
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => { tg.hapticImpact('light'); onToggleHidden(); }}
            aria-label={effectiveHidden ? 'Показать данные' : 'Скрыть данные'}
            className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm grid place-items-center"
          >
            {effectiveHidden ? <EyeOff size={16} strokeWidth={2} /> : <Eye size={16} strokeWidth={2} />}
          </motion.button>
        )}
      </div>

      {/* Замок в центре карты — для обычно-locked и для gift-плейсхолдера. */}
      {effectiveLocked && (
        <div className="absolute inset-0 grid place-items-center pointer-events-none z-10">
          <span className="grid place-items-center w-16 h-16 rounded-full bg-white/20 backdrop-blur-md border border-white/30">
            {isGift
              ? <Gift size={28} strokeWidth={2.2} />
              : physicalPending && DeliveryIcon
                ? <DeliveryIcon size={28} strokeWidth={2.2} />
                : <Lock size={28} strokeWidth={2.2} />}
          </span>
        </div>
      )}

      {physicalPending && (
        <div className="absolute top-3 left-3 z-10 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-[11px] font-semibold text-white">
            {DELIVERY_LABEL[card.deliveryStatus] || 'Ожидается'}
          </span>
        </div>
      )}

      <div className="relative mt-auto flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-white/75 font-medium uppercase tracking-wider truncate">
            {isGift && card.senderDisplay
              ? `Подарок от ${card.senderDisplay}`
              : card.name}
          </p>
          <p className="mt-1 text-[28px] font-bold leading-none tabular-nums">
            {effectiveHidden ? (
              '••••'
            ) : (
              <AnimatedBalance
                value={Number(card.balance) || 0}
                symbol={currencySymbol(card.currency)}
                pending={topupPending}
                startedAt={topupStartedAt}
                outcome={topupOutcome}
              />
            )}
          </p>
        </div>
        <p className="shrink-0 text-[11px] text-white/70 font-medium tabular-nums tracking-[0.16em]">
          {effectiveHidden ? '•• ••••' : `•• ${card.lastFour}`}
        </p>
      </div>
    </div>
  );
}
