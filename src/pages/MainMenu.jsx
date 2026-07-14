import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Sparkles, Wallet, Headphones } from 'lucide-react';
import { ArrowChip } from '../components/ui/ArrowChip';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { BottomTabBar } from '../components/tg/BottomTabBar';
import { PageHeader } from '../components/tg/PageHeader';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { tg, isTelegramMiniApp } from '../lib/tg';
import { getUser, getUserOrders, getUserCache } from '../api';

function MainMenu() {
  const navigate = useNavigate();
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [pendingOrder, setPendingOrder] = useState(null);
  const [profile, setProfile] = useState(() => getUserCache());

  const openCards = () => {
    navigate('/cards');
  };

  useEffect(() => {
    Promise.all([
      getUser().catch(() => null),
      getUserOrders().catch(() => []),
    ]).then(([userData, orders]) => {
      if (userData) setProfile(userData);
      // Только pending = реально не оплачен. `paid` — оплачен, ждёт
      // выдачи eSIM (это внутреннее переходное состояние, его называть
      // «Неоплачен» некорректно — заказ висел днями именно из-за этого).
      const pending = (orders || []).find((o) => o.status === 'pending');
      setPendingOrder(pending || null);
    });
  }, []);

  const displayName =
    profile?.first_name ||
    profile?.email?.split('@')[0] ||
    (isTelegramMiniApp() ? tg.user().first_name : null) ||
    'Гость';

  return (
    <>
      <Screen
        showBgImage
        bottomBar={<BottomTabBar activeTab="home" />}
      >
        <div className="fly-home-tg-header">
          <PageHeader
            variant="full"
            onProfile={() => navigate('/profile')}
            onTopup={() => setTopupOpen(true)}
            onSupport={() => setSupportOpen(true)}
          />
        </div>

        <div className="fly-home-browser-header items-center justify-between px-safe pt-5 pb-2 gap-4">
          <div className="min-w-0">
            <h1 className="text-[24px] font-bold text-ink tracking-tight">
              Привет, {displayName}
            </h1>
            <p className="mt-1 text-[14px] text-ink-muted">Все сервисы в одном месте</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => tg.openTelegramLink('https://t.me/flysup_bot')}
              aria-label="Поддержка"
              className="w-10 h-10 grid place-items-center rounded-full bg-bg-card border border-line-card text-violet hover:bg-violet/10 transition-colors"
            >
              <Headphones size={18} strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => setTopupOpen(true)}
              aria-label="Пополнить"
              className="w-10 h-10 grid place-items-center rounded-full bg-violet text-white shadow-fly-sm hover:bg-violet-deep transition-colors"
            >
              <Wallet size={18} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Pending order banner */}
        {pendingOrder && (
          <motion.button
            onClick={() => {
              tg.hapticImpact('medium');
              navigate(`/payment/${pendingOrder.plan_id}`);
            }}
            className="relative mx-safe mb-3 flex items-center gap-3 p-3.5 rounded-xl bg-warning/10 border border-warning/30 text-left"
          >
            <span className="shrink-0 w-9 h-9 rounded-full bg-warning/20 text-warning grid place-items-center">
              ⏳
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-ink truncate">
                Неоплачен заказ #{pendingOrder.id}
              </p>
              <p className="text-[12px] text-ink-muted truncate">
                {Number(pendingOrder.amount).toFixed(0)} ₽ — завершите оплату
              </p>
            </div>
            <ArrowUpRight size={16} strokeWidth={2.4} className="text-ink-soft" />
          </motion.button>
        )}

        {/* Aurora HERO — VPN */}
        <div className="fly-home-sections px-safe pt-3 pb-8">
        <motion.div
          className="relative fly-home-hero aurora-pulse"
        >
          <motion.button
            whileTap={{ scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            onClick={() => {
              tg.hapticImpact('medium');
              navigate('/vpn');
            }}
            className="relative w-full text-left rounded-[32px] overflow-hidden text-white z-10 fly-home-hero-card"
          >
            <div
              aria-hidden
              className="fly-home-hero-light-blobs pointer-events-none dark:hidden absolute inset-0 rounded-[32px] overflow-hidden"
              style={{ zIndex: 0 }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: '-15%',
                  background:
                    'radial-gradient(ellipse at 42% 38%, rgba(120,88,255,0.48) 0%, rgba(130,96,255,0.28) 30%, transparent 62%)',
                  filter: 'blur(12px)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: '-15%',
                  background:
                    'radial-gradient(ellipse at 68% 64%, rgba(200,160,255,0.3) 0%, rgba(160,120,255,0.14) 40%, transparent 65%)',
                  filter: 'blur(20px)',
                }}
              />
            </div>
            <div
              aria-hidden
              className="pointer-events-none hidden dark:block absolute inset-0 rounded-[32px] overflow-hidden"
              style={{ zIndex: 0 }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: '-15%',
                  background:
                    'radial-gradient(ellipse at 42% 38%, rgba(109,75,255,0.82) 0%, rgba(118,85,255,0.56) 26%, rgba(76,48,210,0.26) 54%, transparent 74%)',
                  filter: 'blur(8px)',
                }}
              />
            </div>

            <div
              className="absolute inset-0 pointer-events-none hidden dark:block"
              style={{ background: 'rgba(22, 14, 52, 0.30)' }}
            />
            <div
              className="fly-home-hero-shine absolute inset-x-0 top-0 h-px pointer-events-none z-20"
              style={{
                background:
                  'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.90) 35%, rgba(255,255,255,0.70) 65%, transparent 95%)',
              }}
            />
            <div
              className="fly-home-hero-corner-glow absolute -top-20 -left-20 w-64 h-64 rounded-full pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(220, 180, 255, 0.22) 0%, transparent 65%)',
              }}
            />

            <div className="fly-home-tile-glow fly-home-tile-glow--top absolute -top-12 -right-10 w-40 h-40 rounded-full bg-violet/30 blur-2xl pointer-events-none" />
            <div className="fly-home-tile-glow fly-home-tile-glow--bottom absolute -bottom-16 -left-12 w-44 h-44 rounded-full bg-violet-glow/25 blur-2xl pointer-events-none" />

            <div className="absolute top-4 right-4 z-20 fly-home-hero-arrow-float fly-home-card-arrow-float">
              <ArrowChip size="lg" className="bg-white/15 backdrop-blur-sm text-white shadow-none group-active:bg-white/25 transition-colors" />
            </div>

            <div className="fly-home-hero-card-inner fly-home-card-inner w-full">
              <div className="fly-home-hero-top fly-home-card-top relative pt-5 px-5 flex items-center justify-between">
                <div className="fly-home-hero-badge inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm text-white">
                  <Sparkles size={11} strokeWidth={2.5} className="text-white" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">
                    VPN сервис
                  </span>
                </div>
                <ArrowChip
                  size="lg"
                  className="bg-white/15 backdrop-blur-sm text-white shadow-none group-active:bg-white/25 transition-colors fly-home-hero-arrow-inline fly-home-card-arrow-inline"
                />
              </div>

              <div className="relative fly-home-hero-visual fly-home-card-visual w-full overflow-hidden flex justify-center">
                <img
                  src="/logo_glass_1%202.webp"
                  alt=""
                  aria-hidden
                  loading="lazy"
                  decoding="async"
                  className="block w-[130%] max-w-none h-auto pointer-events-none select-none"
                />
              </div>

              <div className="fly-home-hero-copy fly-home-card-copy relative px-5 pb-5">
                <p className="fly-home-hero-title fly-home-card-title text-[20px] font-bold tracking-tight">
                  FLY VPN
                </p>
                <p className="fly-home-hero-subtitle mt-1.5 text-[14px] text-white/85 leading-snug">
                  Быстрый и приватный VPN с защитой на любом устройстве
                </p>
              </div>
            </div>
          </motion.button>
        </motion.div>

        {/* Bento grid */}
        <div className="fly-home-bento pt-3">
          <div className="fly-home-bento-grid grid grid-cols-2 gap-3">
            <ProductTile
              variant="esim"
              badge="eSIM"
              title="eSIM"
              subtitle="Высокоскоростной интернет в 200+ странах"
              onClick={() => navigate('/esim')}
            />
            <ProductTile
              variant="cards"
              badge="Карты"
              title="Карты"
              subtitle="Зарубежные оплаты"
              onClick={openCards}
            />
            <ProductTile
              variant="apple"
              badge="Apple ID"
              title="Подарочные Apple"
              subtitle="Пополняй Apple ID и плати в App Store"
              onClick={() => navigate('/gifts/apple')}
            />
            <ProductTile
              variant="gifts"
              badge="Пополнение"
              title="Сертификаты"
              subtitle="Steam, PlayStation, Google Play и др."
              onClick={() => navigate('/certificates')}
            />
          </div>
        </div>
        </div>
      </Screen>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet onClose={() => setTopupOpen(false)} />
      </Sheet>

      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

function ProductTile({ variant, badge, title, subtitle, soon, onClick }) {
  const images = {
    esim: '/esim_2.webp',
    cards: '/card_2.webp',
    vpn: '/logo_glass_1%202.webp',
    apple: '/apple_crystal.png',
    soon: '/plus_soon.png',
    gifts: '/giftcard_v.png',
  };
  // Иконки нормализованы по ВИДИМОМУ размеру объекта. esim/card — широкие
  // изометрич. рендеры 2118×1200, объект занимает ~35–42% кадра (много
  // прозрачных полей). apple/soon — квадратные 640/512, объект заполняет
  // почти весь кадр, поэтому им нужен заметно меньший масштаб, иначе
  // читаются крупнее. Значения выверены по скриншоту.
  const imgScale =
    variant === 'esim' ? 'w-[122%]'
    : variant === 'apple' ? 'w-[40%]'
    : variant === 'gifts' ? 'w-[46%]'
    : variant === 'soon' ? 'w-[40%] opacity-80'
    : 'w-[120%]';
  // Квадратные иконки почти без прозрачных полей: общий visual pull (-2rem,
  // выверен под широкие иконки) затягивает их под бейдж. Сдвигаем вниз, чтобы
  // базовая линия иконки совпала с esim/card.
  const isSquare = variant === 'apple' || variant === 'soon' || variant === 'gifts';

  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      onClick={() => {
        tg.hapticImpact('light');
        onClick?.();
      }}
      className="relative w-full text-left rounded-[32px] overflow-hidden glass group fly-home-tile flex flex-col"
    >
      <div className="fly-home-tile-glow fly-home-tile-glow--top absolute -top-12 -right-10 w-40 h-40 rounded-full bg-violet/30 blur-2xl pointer-events-none" />
      <div className="fly-home-tile-glow fly-home-tile-glow--bottom absolute -bottom-16 -left-12 w-44 h-44 rounded-full bg-violet-glow/25 blur-2xl pointer-events-none" />

      <div className="absolute top-4 right-4 z-20 fly-home-card-arrow-float">
        <ArrowChip className="group-active:bg-violet-deep transition-colors" />
      </div>

      <div className="fly-home-card-inner w-full relative z-[1]">
        <div className="fly-home-card-top relative pt-5 px-5 flex items-center justify-between">
          {soon ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-violet/15 text-violet text-[10px] font-bold uppercase tracking-widest">
              Скоро
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-violet/10 text-violet text-[9.5px] font-bold uppercase tracking-wide whitespace-nowrap">
              {badge}
            </span>
          )}
          <ArrowChip className="group-active:bg-violet-deep transition-colors fly-home-card-arrow-inline" />
        </div>

        <div
          className="relative fly-home-card-visual w-full overflow-hidden flex justify-center"
          style={isSquare ? { marginTop: '-0.5rem', marginBottom: '0.25rem' } : undefined}
        >
          <img
            src={images[variant]}
            alt={title}
            loading="lazy"
            decoding="async"
            className={`block ${imgScale} max-w-none h-auto pointer-events-none select-none`}
          />
        </div>

        <div className="fly-home-card-copy relative px-5 pb-5">
          <p className="fly-home-card-title text-[20px] font-bold text-ink leading-tight tracking-tight">
            {title}
          </p>
          <p className="mt-1.5 text-[14px] text-ink/85 leading-snug line-clamp-2">
            {subtitle}
          </p>
        </div>
      </div>
    </motion.button>
  );
}

export default MainMenu;
