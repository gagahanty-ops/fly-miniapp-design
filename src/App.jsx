import React, { useEffect, useState, useCallback, Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation, useNavigationType } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Logo } from './components/Logo';
import BottomNav from './components/BottomNav';
import { DesktopNav } from './components/DesktopNav';
import { AdminGuard } from './components/AdminGuard';
import { RequireAuth } from './components/RequireAuth';
import { authUser, getVpnCatalog } from './api';
import { tg, isTelegramMiniApp } from './lib/tg';
import { getBrowserScrollRoot, readMaxScrollY, readScrollY, writeScrollY } from './lib/scrollRoot';
import { setVpnTiers } from './data/vpnPlans';

// User-facing pages — eager import to keep navigation instant (no Suspense flash).
import Home from './pages/Home';
import MainMenu from './pages/MainMenu';
import SelectCountry from './pages/SelectCountry';
import SelectPlan from './pages/SelectPlan';
import Payment from './pages/Payment';
import OrderStatus from './pages/OrderStatus';
import Profile from './pages/Profile';
import MyEsims from './pages/MyEsims';
import Transactions from './pages/Transactions';
import Topup from './pages/Topup';
import Vpn from './pages/Vpn';
import VpnPlans from './pages/VpnPlans';
import VpnKeys from './pages/VpnKeys';
import VpnReferrals from './pages/VpnReferrals';
import VpnTopup from './pages/VpnTopup';
import VpnCheckout from './pages/VpnCheckout';
import VpnGiftActivate from './pages/VpnGiftActivate';
import VpnGiftDetail from './pages/VpnGiftDetail';
import VpnTraffic from './pages/VpnTraffic';
import Subscriptions from './pages/Subscriptions';
import Login from './pages/Login';


// Rarely-visited screens stay lazy to keep the initial bundle lean.
const Privacy = lazy(() => import('./pages/Privacy'));
const Terms = lazy(() => import('./pages/Terms'));
const Admin = lazy(() => import('./pages/Admin'));
const AdminOrders = lazy(() => import('./pages/AdminOrders'));
const AdminUsers = lazy(() => import('./pages/AdminUsers'));
const AdminUserDetail = lazy(() => import('./pages/AdminUserDetail'));
const AdminIssueEsim = lazy(() => import('./pages/AdminIssueEsim'));
const AdminPlans = lazy(() => import('./pages/AdminPlans'));
const AdminCountries = lazy(() => import('./pages/AdminCountries'));
const AdminPromos = lazy(() => import('./pages/AdminPromos'));
const AdminTools = lazy(() => import('./pages/AdminTools'));
const AdminLogs = lazy(() => import('./pages/AdminLogs'));
const AdminReviews = lazy(() => import('./pages/AdminReviews'));
const AdminCampaigns = lazy(() => import('./pages/AdminCampaigns'));
const AdminCampaignDetail = lazy(() => import('./pages/AdminCampaignDetail'));
const AdminWithdrawals = lazy(() => import('./pages/AdminWithdrawals'));
const AdminFinance = lazy(() => import('./pages/AdminFinance'));
const AdminProviders = lazy(() => import('./pages/AdminProviders'));
const AdminVpn = lazy(() => import('./pages/AdminVpn'));
const AdminStaff = lazy(() => import('./pages/AdminStaff'));
const AdminReferrals = lazy(() => import('./pages/AdminReferrals'));
const AdminStuckOrders = lazy(() => import('./pages/AdminStuckOrders'));
const AdminPhysicalCards = lazy(() => import('./pages/AdminPhysicalCards'));
const AdminCardsTopupRate = lazy(() => import('./pages/AdminCardsTopupRate'));
const AdminCards = lazy(() => import('./pages/AdminCards'));
const Cards = lazy(() => import('./pages/Cards'));
const CardSelect = lazy(() => import('./pages/CardSelect'));
const CardTariffDetail = lazy(() => import('./pages/CardTariffDetail'));
const AppleGifts = lazy(() => import('./pages/AppleGifts'));
const Certificates = lazy(() => import('./pages/Certificates'));
const CardCheckout = lazy(() => import('./pages/CardCheckout'));
const CardKyc = lazy(() => import('./pages/CardKyc'));
const CardDetail = lazy(() => import('./pages/CardDetail'));
const CardHistory = lazy(() => import('./pages/CardHistory'));
const CardsGifts = lazy(() => import('./pages/CardsGifts'));
const EsimGifts = lazy(() => import('./pages/EsimGifts'));
const EsimGiftsIncoming = lazy(() => import('./pages/EsimGiftsIncoming'));

function getTg() {
  return typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined;
}

// Suspense fallback for the few remaining lazy routes (legal & admin).
// Stays blank for 200ms so quick chunk loads never flash a spinner.
function PageLoader() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 200);
    return () => clearTimeout(t);
  }, []);
  if (!visible) return <div className="min-h-[60vh]" aria-hidden />;
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="page-loader">
        <Logo variant="mark" tone="violet" size={28} />
        <div className="page-loader__ring" />
      </div>
    </div>
  );
}

/* ── Aurora Splash ── */
function AuroraSplash({ onDone }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let hideTimer;
    let fadeTimer;
    let armed = false;
    const start = Date.now();
    const MIN = 1200;
    const MAX = 3000;
    const FADE = 500;

    const triggerHide = () => {
      if (armed) return;
      armed = true;
      const elapsed = Date.now() - start;
      const wait = Math.max(0, MIN - elapsed);
      hideTimer = setTimeout(() => {
        setHidden(true);
        fadeTimer = setTimeout(onDone, FADE);
      }, wait);
    };

    const fontsReady = document.fonts?.ready;
    if (fontsReady?.then) {
      fontsReady.then(triggerHide).catch(triggerHide);
    } else {
      triggerHide();
    }

    const safety = setTimeout(triggerHide, MAX);

    return () => {
      clearTimeout(hideTimer);
      clearTimeout(fadeTimer);
      clearTimeout(safety);
    };
  }, [onDone]);

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-bg-alt overflow-hidden pb-safe"
        >
          {/* Aurora blobs */}
          <div
            aria-hidden
            className="pointer-events-none absolute top-1/4 -left-32 w-[480px] h-[480px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(140,110,255,0.55) 0%, rgba(140,110,255,0) 70%)',
              filter: 'blur(40px)',
              animation: 'fly-pulse 4s ease-in-out infinite',
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-0 -right-24 w-[420px] h-[420px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(200,170,255,0.45) 0%, rgba(200,170,255,0) 65%)',
              filter: 'blur(50px)',
              animation: 'fly-pulse 4s ease-in-out infinite 1.2s',
            }}
          />

          <style>{`
            @keyframes fly-pulse {
              0%, 100% { opacity: 0.6; transform: scale(1); }
              50% { opacity: 1; transform: scale(1.08); }
            }
            @keyframes fly-mark-in {
              0% { opacity: 0; transform: scale(0.4); }
              50% { opacity: 1; transform: scale(1.08); }
              100% { transform: scale(1); }
            }
            @keyframes fly-word-in {
              0% { opacity: 0; transform: translateY(12px); letter-spacing: 0.6em; }
              100% { opacity: 1; transform: translateY(0); letter-spacing: 0.08em; }
            }
            @keyframes fly-bar {
              0% { width: 0; }
              100% { width: 100%; }
            }
          `}</style>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="relative flex flex-col items-center gap-5"
          >
            <div
              className="relative w-24 h-24 rounded-[28px] grid place-items-center"
              style={{
                background:
                  'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.04) 100%)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.35)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,255,255,0.55), 0 24px 64px rgba(109,85,255,0.35)',
                animation: 'fly-mark-in 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards',
              }}
            >
              <Logo variant="mark" tone="violet" size={56} />
            </div>

            <div
              className="text-ink text-[24px] font-bold tracking-[0.08em]"
              style={{
                fontFamily: 'IBM Plex Sans, sans-serif',
                animation: 'fly-word-in 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both',
              }}
            >
              FLY
            </div>

            <div className="w-32 h-[3px] rounded-full bg-violet/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-violet"
                style={{
                  animation: 'fly-bar 1.6s cubic-bezier(0.16, 1, 0.3, 1) 0.4s forwards',
                  width: 0,
                }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Pages where the global BottomNav should not appear — either because they
// render their own BottomTabBar inside Screen, or because they show a fixed
// MainButton that would be hidden behind the nav.
const PAGES_WITH_OWN_TABBAR = new Set(['/', '/esim', '/vpn', '/profile', '/referrals', '/my-esims', '/subscriptions']);
const NO_NAV_PREFIXES = ['/admin', '/plans/', '/payment/', '/order/', '/vpn/', '/cards', '/gifts', '/certificates', '/login'];
const NO_NAV_EXACT = new Set(['/countries', '/topup', '/login']);

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const navigationType = useNavigationType(); // POP | PUSH | REPLACE
  const [showSplash, setShowSplash] = useState(true);

  // ── Scroll restoration ────────────────────────────────────────────────
  // Сохранение: на каждый скролл (rAF-throttle) пишем scrollY в session
  // под ключом pathname. Так позиция всегда актуальна — даже если юзер
  // тапнул раздел в момент инерционного скролла.
  // Восстановление: на POP — поднимаем сохранённое, на PUSH — в верх.
  // Контент страницы на момент back часто ещё не дорос (lazy-чанк, API,
  // framer-motion entry), поэтому делаем серию ретраев на 0/16/64/180/400/800 мс.
  // Каждый retry проверяет, не свайпнул ли юзер сам — тогда бросаем.
  // Browser-нативный scroll-restoration мешает: выключаем его раз и навсегда.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in window.history) {
      try { window.history.scrollRestoration = 'manual'; } catch (_) {}
    }
  }, []);

  // Текущий scroll-Y — в browser desktop скролл внутри .fly-screen-main;
  // в TG / мобильном браузере — window / document.
  const getScrollY = () => readScrollY();
  const setScrollY = (y) => writeScrollY(y);

  useEffect(() => {
    if (navigationType === 'REPLACE') return; // ?tab=… не трогаем

    // Тройной fallback хранилища — если в Telegram WebApp обнуляются
    // и session, и localStorage, hot in-memory map выживает в рамках
    // одного процесса JS (одно открытие WebApp).
    if (!window.__scrollMem) window.__scrollMem = {};
    let target = 0;
    let rawSession = null, rawLocal = null;
    try { rawSession = sessionStorage.getItem('sc:' + location.pathname); } catch (_) {}
    try { rawLocal = localStorage.getItem('sc:' + location.pathname); } catch (_) {}
    const rawMem = window.__scrollMem['sc:' + location.pathname];
    const raw = rawSession || rawLocal || (rawMem != null ? String(rawMem) : null);
    target = parseInt(raw || '0', 10) || 0;

    let cancelled = false;
    let inRestore = target > 0;
    let ourLastSet = -1;

    const tick = () => {
      if (cancelled || !inRestore) return;
      if (ourLastSet >= 0 && Math.abs(getScrollY() - ourLastSet) > 4) {
        inRestore = false;
        return;
      }
      setScrollY(target);
      ourLastSet = getScrollY();
    };
    tick();

    // Retry-цепочка только если есть куда восстанавливать
    const rafIds = [];
    const timers = [];
    let ro = null;
    if (target > 0) {
      let frame = 0;
      const rafLoop = () => {
        if (cancelled) return;
        tick();
        if (++frame < 6 && inRestore) rafIds.push(requestAnimationFrame(rafLoop));
      };
      rafIds.push(requestAnimationFrame(rafLoop));
      [180, 400, 800, 1400, 2000].forEach((ms) => timers.push(setTimeout(tick, ms)));
      // Через 2с гарантированно перестаём вмешиваться и разрешаем save
      timers.push(setTimeout(() => { inRestore = false; }, 2100));

      try {
        ro = new ResizeObserver(() => {
          if (cancelled || !inRestore) return;
          const max = readMaxScrollY();
          if (max >= target - 2) {
            tick();
            if (Math.abs(getScrollY() - target) <= 2) {
              ro && ro.disconnect();
              ro = null;
            }
          }
        });
        const scrollRoot = getBrowserScrollRoot();
        if (scrollRoot) {
          ro.observe(scrollRoot);
        } else {
          if (document.body) ro.observe(document.body);
          if (document.documentElement) ro.observe(document.documentElement);
        }
      } catch (_) {}
    }

    // ── Save ─────────────────────────────────────────────────────────
    // Ключевая проблема: новая страница (skeleton/Suspense) короче,
    // браузер клампит scrollY к (newHeight−innerHeight)≈0. Если читать
    // scrollY в cleanup, получаем ноль и затираем сохранённое.
    //
    // Решение: ТРИ независимых сохранения, чтобы хотя бы одно поймало
    // момент ДО navigation-clamp:
    //   (1) scroll listener — каждый кадр пишем последний lastReal
    //   (2) pointerdown/click — синхронно перед самым переходом
    //   (3) periodic 250мс — fallback
    //
    // В cleanup НЕ читаем scrollY заново — пишем уже захваченный lastReal.
    let lastReal = getScrollY();
    let saveRaf = 0;
    const writeBoth = (val) => {
      try { sessionStorage.setItem('sc:' + location.pathname, val); } catch (_) {}
      try { localStorage.setItem('sc:' + location.pathname, val); } catch (_) {}
      window.__scrollMem['sc:' + location.pathname] = val;
    };
    const updateLastReal = (forceCapture = false) => {
      const cur = getScrollY();
      const max = readMaxScrollY();
      if (!forceCapture) {
        // Подозрительный прыжок к 0 при ненулевой предыдущей позиции —
        // явно clamp от смены высоты документа во время навигации.
        if (cur === 0 && lastReal > 50) return;
        // Резкое уменьшение max-scroll (контент стал короче) и юзер «как
        // будто» прыгнул вниз → не верим, это тоже clamp.
        if (max < lastReal - 50 && cur < lastReal) return;
      }
      lastReal = cur;
    };
    const flushSave = () => {
      saveRaf = 0;
      if (inRestore) return;
      updateLastReal();
      writeBoth(String(lastReal));
    };
    const onScroll = () => {
      updateLastReal();
      if (!saveRaf) saveRaf = requestAnimationFrame(flushSave);
    };
    const scrollRoot = getBrowserScrollRoot();
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true });
    if (scrollRoot) scrollRoot.addEventListener('scroll', onScroll, { passive: true });

    // (2) Любой тап/клик: захватываем СИНХРОННО ровно текущий scrollY
    //     ДО того как React успел обработать клик и перейти на новую
    //     страницу. Это самый надёжный снимок — clamp ещё не случился.
    const captureOnInteraction = (ev) => {
      if (inRestore) return;
      const y = getScrollY();
      lastReal = y; // forceCapture: безоговорочно — момент тапа надёжный
      writeBoth(String(y));
    };
    window.addEventListener('pointerdown', captureOnInteraction, { capture: true });
    window.addEventListener('click', captureOnInteraction, { capture: true });
    window.addEventListener('touchend', captureOnInteraction, { capture: true });

    // (3) Периодика 250мс — fallback
    const periodic = setInterval(() => {
      if (cancelled || inRestore) return;
      updateLastReal();
      writeBoth(String(lastReal));
    }, 250);

    const onVis = () => {
      if (inRestore) return;
      updateLastReal();
      writeBoth(String(lastReal));
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onVis);
    window.addEventListener('blur', onVis);

    return () => {
      cancelled = true;
      inRestore = false;
      rafIds.forEach((id) => cancelAnimationFrame(id));
      timers.forEach(clearTimeout);
      clearInterval(periodic);
      ro && ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll);
      if (scrollRoot) scrollRoot.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointerdown', captureOnInteraction, { capture: true });
      window.removeEventListener('click', captureOnInteraction, { capture: true });
      window.removeEventListener('touchend', captureOnInteraction, { capture: true });
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', onVis);
      window.removeEventListener('blur', onVis);
      if (saveRaf) cancelAnimationFrame(saveRaf);
      // ВАЖНО: НЕ пишем в storage в cleanup. На момент cleanup'a браузер
      // уже клампнул scrollY к 0 (новая страница короче), и любая запись
      // отсюда — даже lastReal — рискованна. Доверяем тому, что уже
      // успели записать pointerdown/click/scroll/periodic ДО навигации.
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, navigationType]);

  const handleSplashDone = useCallback(() => setShowSplash(false), []);

  useEffect(() => {
    try {
      tg.initViewport();
      if (isTelegramMiniApp()) {
        authUser().catch(() => {});
      }
      getVpnCatalog()
        .then((c) => { if (Array.isArray(c?.tiers)) setVpnTiers(c.tiers); })
        .catch(() => {});
    } catch (e) {
      console.error('Init error:', e);
    }
  }, []);

  // Warm up the remaining lazy chunks once the app is idle, so the first
  // visit to a legal/admin page does not show the Suspense spinner.
  useEffect(() => {
    const prefetch = () => {
      import('./pages/Privacy');
      import('./pages/Terms');
      import('./pages/Admin');
      import('./pages/AdminOrders');
      import('./pages/AdminUsers');
      import('./pages/AdminUserDetail');
      import('./pages/AdminPlans');
      import('./pages/AdminCountries');
      import('./pages/AdminPromos');
      import('./pages/AdminTools');
      import('./pages/AdminLogs');
      import('./pages/AdminWithdrawals');
      import('./pages/AdminVpn');
      import('./pages/AdminStaff');
      import('./pages/AdminReferrals');
      import('./pages/AdminStuckOrders');
      import('./pages/Cards');
      import('./pages/CardSelect');
      import('./pages/CardCheckout');
      import('./pages/CardDetail');
      import('./pages/CardHistory');
      import('./pages/CardsGifts');
      import('./pages/EsimGifts');
    };
    const ric = window.requestIdleCallback;
    const id = ric
      ? ric(prefetch, { timeout: 2500 })
      : setTimeout(prefetch, 1500);
    return () => {
      if (ric && window.cancelIdleCallback) window.cancelIdleCallback(id);
      else clearTimeout(id);
    };
  }, []);

  // Native TG back only outside fullscreen (in-app PageHeader handles back)
  useEffect(() => {
    const handleBack = () => navigate(-1);
    let cleanup = () => {};
    const sync = () => {
      cleanup();
      cleanup = tg.syncBackButton(location.pathname, handleBack) || (() => {});
    };
    sync();
    window.addEventListener('fly-safe-area', sync);
    return () => {
      window.removeEventListener('fly-safe-area', sync);
      cleanup();
    };
  }, [location, navigate]);

  // Hide HTML fallback splash once React is up
  useEffect(() => {
    try {
      const fb = document.getElementById('splash-fallback');
      if (fb) fb.style.display = 'none';
    } catch (_) {}
  }, []);

  // iOS Telegram WebView (особенно на админских lazy-route'ах) после
  // navigate(-1) залипает между React commit и paint — экран остаётся
  // тёмным до пользовательского касания. Будим pipeline в несколько шагов:
  //   1) Force reflow (offsetHeight)
  //   2) Микро-translateZ на <body> — заставляет compositor пересобрать слой
  //   3) Микро-скролл 0→1→0 (визуально незаметно, но WebKit считает это
  //      «настоящим» движением и возобновляет paint).
  // Делаем это в 3 кадрах rAF: первый — настройка, второй — апплай, третий —
  // снятие. Иногда одного rAF мало (особенно если страница ещё догружает
  // данные после mount'а).
  useEffect(() => {
    const rafs = [];
    const body = document.body;
    if (!body) return;
    const prevTransform = body.style.transform;
    let stage = 0;
    const kick = () => {
      try {
        if (stage === 0) {
          void body.offsetHeight; // forced reflow
          body.style.transform = 'translateZ(0)';
          const x = window.scrollX, y = window.scrollY;
          window.scrollTo(x, y + 1);
          window.scrollTo(x, y);
          stage = 1;
          rafs.push(requestAnimationFrame(kick));
        } else if (stage === 1) {
          // ещё один кадр paint'а
          const x = window.scrollX, y = window.scrollY;
          window.scrollTo(x, y + 1);
          window.scrollTo(x, y);
          stage = 2;
          rafs.push(requestAnimationFrame(kick));
        } else {
          body.style.transform = prevTransform;
        }
      } catch (_) { /* noop */ }
    };
    rafs.push(requestAnimationFrame(kick));
    // backup: повторный пинок через 120мс — на случай, если paint всё ещё
    // не сработал (медленный chunk-loader, тяжёлый компонент)
    const backup = setTimeout(() => {
      try {
        void body.offsetHeight;
        const x = window.scrollX, y = window.scrollY;
        window.scrollTo(x, y + 1);
        window.scrollTo(x, y);
      } catch (_) {}
    }, 120);
    return () => {
      rafs.forEach((id) => cancelAnimationFrame(id));
      clearTimeout(backup);
      body.style.transform = prevTransform;
    };
  }, [location.pathname]);

  const path = location.pathname;
  const showGlobalNav =
    !PAGES_WITH_OWN_TABBAR.has(path) &&
    !NO_NAV_EXACT.has(path) &&
    !NO_NAV_PREFIXES.some((p) => path.startsWith(p));

  return (
    <>
      {showSplash && <AuroraSplash onDone={handleSplashDone} />}
      <div className={`app${!isTelegramMiniApp() ? ' app--browser' : ''}`}>
        {!isTelegramMiniApp() && <DesktopNav />}
        <div className="app__content">
          <RequireAuth>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/cabinet" element={<Navigate to="/vpn" replace />} />
              <Route path="/" element={<MainMenu />} />
              <Route path="/esim" element={<Home />} />
              <Route path="/countries" element={<SelectCountry />} />
              <Route path="/plans/:countryId" element={<SelectPlan />} />
              <Route path="/payment/:planId" element={<Payment />} />
              <Route path="/order/:orderId" element={<OrderStatus />} />
              <Route path="/profile" element={<Profile />} />
              {/* /admin/* — все обёрнуты в AdminGuard, super-only маршруты — в
                  AdminGuard requireSuper. Без обёрток UI рендерится для
                  не-админов (структура раскрывается), API получает 401 — но
                  это нарушение defence-in-depth. */}
              <Route path="/admin" element={<AdminGuard><Admin /></AdminGuard>} />
              <Route path="/admin/orders" element={<AdminGuard><AdminOrders /></AdminGuard>} />
              <Route path="/admin/users" element={<AdminGuard><AdminUsers /></AdminGuard>} />
              <Route path="/admin/users/:id" element={<AdminGuard><AdminUserDetail /></AdminGuard>} />
              <Route path="/admin/users/:userId/issue-esim" element={<AdminGuard requireSuper><AdminIssueEsim /></AdminGuard>} />
              <Route path="/admin/plans" element={<AdminGuard><AdminPlans /></AdminGuard>} />
              <Route path="/admin/countries" element={<AdminGuard><AdminCountries /></AdminGuard>} />
              <Route path="/admin/promos" element={<AdminGuard><AdminPromos /></AdminGuard>} />
              <Route path="/admin/tools" element={<AdminGuard><AdminTools /></AdminGuard>} />
              <Route path="/admin/logs" element={<AdminGuard><AdminLogs /></AdminGuard>} />
              <Route path="/admin/reviews" element={<AdminGuard><AdminReviews /></AdminGuard>} />
              <Route path="/admin/campaigns" element={<AdminGuard><AdminCampaigns /></AdminGuard>} />
              <Route path="/admin/campaigns/:id" element={<AdminGuard><AdminCampaignDetail /></AdminGuard>} />
              <Route path="/admin/withdrawals" element={<AdminGuard><AdminWithdrawals /></AdminGuard>} />
              <Route path="/admin/finance" element={<AdminGuard requireSuper><AdminFinance /></AdminGuard>} />
              <Route path="/admin/providers" element={<AdminGuard requireSuper><AdminProviders /></AdminGuard>} />
              <Route path="/my-esims" element={<MyEsims />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/referrals" element={<Navigate to="/vpn/referrals" replace />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/topup" element={<Topup />} />
              <Route path="/vpn" element={<Vpn />} />
              <Route path="/vpn/plans" element={<VpnPlans />} />
              <Route path="/vpn/keys" element={<VpnKeys />} />
              <Route path="/vpn/profile" element={<VpnKeys />} />
              <Route path="/vpn/referrals" element={<VpnReferrals />} />
              <Route path="/vpn/topup" element={<VpnTopup />} />
              <Route path="/vpn/checkout" element={<VpnCheckout />} />
              <Route path="/vpn/checkout/:purchaseId" element={<VpnCheckout />} />
              <Route path="/vpn/gift/:giftHash" element={<VpnGiftActivate />} />
              <Route path="/vpn/gifts/:giftHash" element={<VpnGiftDetail />} />
              <Route path="/vpn/traffic" element={<VpnTraffic />} />
              <Route path="/admin/vpn" element={<AdminGuard><AdminVpn /></AdminGuard>} />
              <Route path="/admin/staff" element={<AdminGuard requireSuper><AdminStaff /></AdminGuard>} />
              <Route path="/admin/referrals" element={<AdminGuard><AdminReferrals /></AdminGuard>} />
              <Route path="/admin/stuck-orders" element={<AdminGuard><AdminStuckOrders /></AdminGuard>} />
              <Route path="/admin/physical-cards" element={<AdminGuard><AdminPhysicalCards /></AdminGuard>} />
              <Route path="/admin/cards/topup-rate" element={<AdminGuard><AdminCardsTopupRate /></AdminGuard>} />
              <Route path="/admin/cards" element={<AdminGuard><AdminCards /></AdminGuard>} />
              <Route path="/subscriptions" element={<Subscriptions />} />
              <Route path="/cards" element={<Cards />} />
              <Route path="/cards/select" element={<CardSelect />} />
              <Route path="/cards/select/:tariffId" element={<CardTariffDetail />} />
              <Route path="/gifts/apple" element={<AppleGifts />} />
              <Route path="/certificates" element={<Certificates />} />
              <Route path="/certificates/:productKey" element={<AppleGifts />} />
              <Route path="/cards/history" element={<CardHistory />} />
              <Route path="/cards/gifts" element={<CardsGifts />} />
              <Route path="/cards/checkout/:tariffId" element={<CardCheckout />} />
              <Route path="/cards/kyc/:tariffId" element={<CardKyc />} />
              <Route path="/cards/kyc" element={<CardKyc />} />
              <Route path="/cards/:id" element={<CardDetail />} />
              <Route path="/esim/gifts" element={<EsimGifts />} />
              <Route path="/esim/gifts/incoming" element={<EsimGiftsIncoming />} />
            </Routes>
          </Suspense>
          </RequireAuth>
        </div>
        {showGlobalNav && <BottomNav />}
      </div>
    </>
  );
}

export default App;
