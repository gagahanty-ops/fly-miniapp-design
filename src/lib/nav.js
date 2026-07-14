const DESKTOP_NAV_HIDDEN = ['/login', '/admin', '/payment/', '/privacy', '/terms'];

/** Desktop sidebar visible for this route (browser layout, ≥1024px). */
export function isDesktopNavVisible(pathname) {
  const path = pathname || '/';
  return !DESKTOP_NAV_HIDDEN.some((p) => path === p || path.startsWith(p));
}

/**
 * Universal "back" handler — go to the previous history entry when possible,
 * otherwise fall back to a sensible default (section root or home).
 *
 * Use in PageHeader `onBack` instead of raw `navigate(-1)` or hard-coded
 * paths. Raw `navigate(-1)` walks the user OUT of the app on deep-link
 * entry (DM/share link); hard-coded paths ignore where they actually came
 * from. This helper does the right thing in both cases.
 *
 * Usage:
 *   <PageHeader onBack={() => goBack(navigate)} />
 *   <PageHeader onBack={() => goBack(navigate, '/vpn')} />  // section root fallback
 */
export function goBack(navigate, fallback = '/') {
  if (typeof window !== 'undefined' && window.history.length > 1) {
    navigate(-1);
  } else {
    navigate(fallback);
  }
}

/**
 * Двухступенчатая «домой» для центральной FLY-кнопки в нижнем меню.
 *
 * Логика:
 *   - на главной сервиса (/esim, /vpn, /cards) → ведём в глобальную главную /
 *   - на любой подстранице сервиса → ведём в главную этого сервиса
 *   - нейтральные страницы (/profile, /referrals, /transactions, legal) → сразу /
 *
 * Двух физических кликов нет — состояние «где мы» однозначно задаётся URL'ом:
 *   /my-esims → /esim → /  (два клика подряд работают как две ступени)
 *
 * Глубокие цепочки оплаты (/payment/X → /order/Y) пропускаем целиком —
 * иначе домой-кнопка превращается в «шаг назад», что нелогично для логотипа.
 */
const ESIM_PREFIXES = ['/esim', '/countries', '/plans/', '/payment/', '/order/', '/my-esims', '/topup'];
const VPN_PREFIXES = ['/vpn', '/subscriptions'];
const CARDS_PREFIXES = ['/cards'];

function inSection(path, prefixes) {
  return prefixes.some((p) => path === p || path.startsWith(p === '/' ? p : p + (p.endsWith('/') ? '' : '/')) || path === p.replace(/\/$/, ''));
}

export function smartHomeTarget(pathname) {
  const p = pathname || '/';
  if (p === '/') return '/';

  // VPN-секция. /subscriptions намеренно НЕ относим сюда — это отдельный
  // top-level раздел (есть таб «Подписка» в нижнем меню), и FLY на нём
  // должен сразу вести на глобальную главную.
  // /vpn/referrals — реферальная программа: формально под /vpn/, но это
  // нейтральный раздел со своим табом в нижнем меню → сразу /.
  if (p === '/vpn') return '/';
  if (p === '/vpn/referrals') return '/';
  if (p.startsWith('/vpn/')) return '/vpn';

  // eSIM-секция (включая countries/plans/payment/order/my-esims/topup/esim-gifts)
  if (p === '/esim') return '/';
  if (
    p === '/countries' || p === '/topup' || p === '/my-esims' ||
    p.startsWith('/esim/') || p.startsWith('/plans/') ||
    p.startsWith('/payment/') || p.startsWith('/order/')
  ) return '/esim';

  // Cards-секция
  if (p === '/cards') return '/';
  if (p.startsWith('/cards/')) return '/cards';

  // Нейтральные страницы (profile, referrals, transactions, privacy/terms,
  // admin/*) — сразу домой, без промежуточных шагов.
  return '/';
}
