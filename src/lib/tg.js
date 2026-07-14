/**
 * Lightweight wrapper around window.Telegram.WebApp.
 * Falls back to no-ops outside Telegram.
 */
function wa() {
  return typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined;
}

function safe(fn) {
  try {
    fn();
  } catch (_) {
    /* noop */
  }
}

function insetPx(inset, side) {
  const v = inset?.[side];
  return typeof v === 'number' && v > 0 ? v : 0;
}

function cssVarPx(name) {
  if (typeof document === 'undefined') return 0;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

function envInsetPx(side) {
  if (typeof window === 'undefined' || !window.getComputedStyle) return 0;
  const v = getComputedStyle(document.documentElement).getPropertyValue(
    `env(safe-area-inset-${side})`
  );
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

function minTopPad(w) {
  if (!w) return 0;
  if (w.isFullscreen === true) {
    return w.platform === 'ios' ? 96 : 80;
  }
  return w.platform === 'ios' ? 64 : 56;
}

function readInsets() {
  const w = wa();
  const sa = w?.safeAreaInset;
  const csa = w?.contentSafeAreaInset;
  const fullscreen = w?.isFullscreen === true;

  const apiTop = insetPx(sa, 'top') + insetPx(csa, 'top');
  const cssTop =
    cssVarPx('--tg-safe-area-inset-top') + cssVarPx('--tg-content-safe-area-inset-top');
  const envTop = envInsetPx('top');

  let padContentTop = Math.max(apiTop, cssTop, envTop);
  if (w) {
    padContentTop = Math.max(padContentTop, minTopPad(w));
  }

  const sideSum = (name) => {
    const fromApi = insetPx(sa, name) + insetPx(csa, name);
    const fromCss =
      cssVarPx(`--tg-safe-area-inset-${name}`) +
      cssVarPx(`--tg-content-safe-area-inset-${name}`);
    const fromEnv = name === 'top' || name === 'bottom' ? envInsetPx(name) : 0;
    let v = Math.max(fromApi, fromCss, fromEnv);
    if (w && v < 1 && name === 'bottom') {
      v = Math.max(fromEnv, w.platform === 'ios' ? 34 : 0);
    }
    return v;
  };

  return {
    padContentTop,
    top: padContentTop,
    right: sideSum('right'),
    bottom: sideSum('bottom'),
    left: sideSum('left'),
    fullscreen,
  };
}

function applySafeAreaInsets() {
  if (typeof document === 'undefined') return;
  const { padContentTop, right, bottom, left, fullscreen } = readInsets();
  const root = document.documentElement;
  root.style.setProperty('--pad-content-top', `${padContentTop}px`);
  root.style.setProperty('--safe-top', `${padContentTop}px`);
  root.style.setProperty('--safe-right', `${right}px`);
  root.style.setProperty('--safe-bottom', `${bottom}px`);
  root.style.setProperty('--safe-left', `${left}px`);
  const w = wa();
  if (w) {
    root.dataset.tg = '1';
    root.dataset.tgFullscreen = fullscreen ? '1' : '0';
    if (w.platform) root.dataset.tgPlatform = w.platform;
  }
  window.dispatchEvent(new CustomEvent('fly-safe-area'));
}

let _cachedUser = null;
let _viewportBound = false;
let _refreshTimers = [];

function scheduleInsetRefresh() {
  applySafeAreaInsets();
  _refreshTimers.forEach(clearTimeout);
  _refreshTimers = [0, 80, 200, 500, 1000, 2000, 3500].map((ms) =>
    setTimeout(applySafeAreaInsets, ms)
  );
}

function bindViewportEvents() {
  if (_viewportBound || typeof window === 'undefined') return;
  _viewportBound = true;
  const w = wa();
  if (!w?.onEvent) return;
  const refresh = () => scheduleInsetRefresh();
  safe(() => w.onEvent('safeAreaChanged', refresh));
  safe(() => w.onEvent('contentSafeAreaInsetChanged', refresh));
  safe(() => w.onEvent('viewportChanged', refresh));
  safe(() => w.onEvent('fullscreenChanged', refresh));
}

function getUser() {
  if (_cachedUser) return _cachedUser;
  const u = wa()?.initDataUnsafe?.user;
  if (!u || !u.first_name) {
    return { id: 0, first_name: 'Гость', last_name: '', username: '', photo_url: '' };
  }
  // photo_url: Telegram populates it inconsistently (in some launch contexts it's
  // missing). Fall back to backend endpoint that proxies bot.get_user_profile_photos.
  const fallback = u.id ? `/api/users/${u.id}/avatar` : '';
  _cachedUser = {
    id: u.id || 0,
    first_name: u.first_name,
    last_name: u.last_name || '',
    username: u.username || '',
    photo_url: u.photo_url || fallback,
  };
  return _cachedUser;
}

/** Desktop browser shell (not Telegram mini app). */
export function isBrowserLayout() {
  if (typeof document === 'undefined') return false;
  return document.documentElement.dataset.layout === 'browser';
}

/** True only inside the Telegram client (not when telegram-web-app.js stub runs in a normal browser). */
export function isTelegramMiniApp() {
  const initData = wa()?.initData;
  return typeof initData === 'string' && initData.length > 0;
}

/** 'light' | 'dark' — from Telegram client, or null outside Mini App. */
export function getTelegramColorScheme() {
  if (!isTelegramMiniApp()) return null;
  const scheme = wa()?.colorScheme;
  return scheme === 'dark' || scheme === 'light' ? scheme : null;
}

export const tg = {
  ready: () => safe(() => wa()?.ready()),
  colorScheme: getTelegramColorScheme,
  expand: () => safe(() => wa()?.expand()),
  isFullscreen: () => wa()?.isFullscreen === true,

  /** Fullscreen + safe-area CSS vars; call before first paint and on mount. */
  initViewport: () => {
    const w = wa();
    safe(() => w?.ready?.());
    safe(() => w?.expand?.());
    safe(() => w?.disableVerticalSwipes?.());
    safe(() => {
      if (typeof w?.requestFullscreen === 'function') w.requestFullscreen();
    });
    safe(() => {
      try {
        w?.setHeaderColor?.('secondary_bg_color');
        w?.setBackgroundColor?.('secondary_bg_color');
      } catch (_) {
        /* noop */
      }
    });
    scheduleInsetRefresh();
    bindViewportEvents();
  },

  /** Hide native TG back in fullscreen (in-app header has back). */
  syncBackButton: (pathname, onBack) => {
    const w = wa();
    if (!w?.BackButton) return () => {};
    const hide = pathname === '/' || w.isFullscreen === true;
    safe(() => (hide ? w.BackButton.hide() : w.BackButton.show()));
    if (!hide && onBack) {
      safe(() => w.BackButton.onClick(onBack));
      return () => safe(() => w.BackButton.offClick(onBack));
    }
    return () => {};
  },

  user: getUser,

  hapticImpact: (style = 'light') => {
    safe(() => wa()?.HapticFeedback?.impactOccurred(style));
  },
  hapticNotify: (type) => {
    safe(() => wa()?.HapticFeedback?.notificationOccurred(type));
  },
  hapticSelection: () => {
    safe(() => wa()?.HapticFeedback?.selectionChanged());
  },

  openLink: (url) => {
    if (!url) return;
    const w = wa();
    if (w?.openLink) {
      safe(() => w.openLink(url));
    } else if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  },

  openTelegramLink: (url) => {
    const w = wa();
    if (w?.openTelegramLink) {
      safe(() => w.openTelegramLink(url));
    } else {
      tg.openLink(url);
    }
  },
};
