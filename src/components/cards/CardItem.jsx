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

// ─── НОВЫЙ визуал карты: богатый градиент + 3D-объект (арт дизайнера) ───
const VARIANT_CARDG = {
  premium:  'radial-gradient(135% 125% at 80% 44%, #e2ac58 0%, #b07f34 38%, #6e4c1f 72%, #4a3316 100%)',
  travel:   'radial-gradient(135% 125% at 80% 44%, #5484ff 0%, #2a55d6 38%, #16357f 72%, #0f2660 100%)',
  business: 'radial-gradient(135% 125% at 80% 44%, #8f6cff 0%, #5f3fe0 38%, #3a219e 72%, #281566 100%)',
};
const VARIANT_OBJ = { premium: '/obj_physical.png?v=1', travel: '/obj_travel.png?v=1', business: '/obj_business.png?v=1' };
const VARIANT_OBJSTYLE = {
  premium:  { height: '69%', right: '7%', top: '47%' },
  travel:   { height: '80%', right: '4%', top: '50%' },
  business: { height: '82%', right: '4%', top: '50%' },
};

const VARIANT_GLOW = { premium: 'rgba(150,110,40,0.42)', travel: 'rgba(36,72,200,0.52)', business: 'rgba(92,52,214,0.52)' };
const FACE_IMG = { premium: '/card1_face.webp', travel: '/card2_face.webp', business: '/card3_face.webp' };
const FACE_SCRIM = {
  premium:  'radial-gradient(150% 95% at -6% 0%, rgba(40,26,10,.82) 0%, transparent 54%), linear-gradient(98deg, rgba(40,26,10,.99) 0%, rgba(40,26,10,.98) 38%, rgba(40,26,10,.78) 47%, rgba(40,26,10,.3) 57%, rgba(40,26,10,0) 68%), linear-gradient(0deg, rgba(40,26,10,.55) 0%, transparent 40%)',
  travel:   'radial-gradient(150% 95% at -6% 0%, rgba(8,20,54,.82) 0%, transparent 54%), linear-gradient(98deg, rgba(8,20,54,.99) 0%, rgba(8,20,54,.98) 38%, rgba(8,20,54,.78) 47%, rgba(8,20,54,.3) 57%, rgba(8,20,54,0) 68%), linear-gradient(0deg, rgba(8,20,54,.55) 0%, transparent 40%)',
  business: 'radial-gradient(150% 95% at -6% 0%, rgba(26,15,70,.82) 0%, transparent 54%), linear-gradient(98deg, rgba(26,15,70,.99) 0%, rgba(26,15,70,.98) 38%, rgba(26,15,70,.78) 47%, rgba(26,15,70,.3) 57%, rgba(26,15,70,0) 68%), linear-gradient(0deg, rgba(26,15,70,.55) 0%, transparent 40%)',
};

function HeroBackdrop({ variant, dimmed }) {
  const face = FACE_IMG[variant];
  return (
    <>
      <div className="absolute inset-0 pointer-events-none" style={{ background: VARIANT_CARDG[variant] }} />
      {face && (
        <img src={face} alt="" aria-hidden className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ objectFit: 'cover', filter: dimmed ? 'saturate(0.7) brightness(0.85)' : 'none' }} />
      )}
      <div className="absolute inset-0 pointer-events-none" style={{ background: FACE_SCRIM[variant] }} />
    </>
  );
}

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
        boxShadow: `0 26px 52px -14px rgba(0,0,0,0.6), 0 16px 50px -20px ${VARIANT_GLOW[variant] || 'rgba(90,70,190,0.4)'}, 0 0 0 1px rgba(255,255,255,0.14), inset 0 2px 0 rgba(255,255,255,0.16)`,
        aspectRatio: '1.7 / 1',
        // GPU-слой + paint-containment: декорации не вызывают перерисовку
        // соседних карт, а CSS scroll-snap не «зависает» при свайпе.
        transform: 'translateZ(0)',
        contain: 'layout',
      }}
    >
      {VARIANT_CARDG[variant]
        ? <HeroBackdrop variant={variant} dimmed={effectiveLocked} />
        : <VariantBackdrop variant={variant} gradient={card.gradient} dimmed={effectiveLocked} />}
      <div className="absolute inset-0 pointer-events-none hidden dark:block" style={{ background: 'rgba(22, 14, 52, 0.18)' }} />
      <div
        className="absolute inset-x-0 top-0 h-px pointer-events-none z-20"
        style={{ background: 'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.90) 35%, rgba(255,255,255,0.70) 65%, transparent 95%)' }}
      />

      <div className="relative flex items-start justify-between">
        <img src="/logo.svg" alt="FLY" className="w-7 h-auto opacity-95" />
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

      <div className="relative mt-auto flex flex-col items-start">
        <span className="inline-flex items-center max-w-[76%] truncate mb-2.5 px-3 py-1.5 rounded-full text-[12px] font-semibold text-white"
          style={{ background: 'rgba(255,255,255,0.17)', border: '1px solid rgba(255,255,255,0.30)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)', textShadow: '0 1px 3px rgba(0,0,0,0.3)' }}>
          {isGift && card.senderDisplay ? `Подарок от ${card.senderDisplay}` : card.name}
        </span>
        <p className="text-[33px] font-extrabold leading-none tabular-nums tracking-[-0.02em]" style={{ textShadow: '0 3px 18px rgba(0,0,0,0.5)' }}>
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
        <p className="mt-2.5 text-[12px] font-medium text-white/75 tabular-nums tracking-[0.14em]">
          {effectiveHidden ? '•• ••••' : `•••• ${card.lastFour}`}
        </p>
      </div>
    </div>
  );
}
