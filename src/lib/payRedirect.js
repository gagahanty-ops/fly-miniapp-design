// Безопасный редирект на платёжный URL, возвращённый бэком.
// Бэкенд получает URL от платёжного провайдера (Lava, CryptoCloud и т.п.) и
// форвардит во фронт. Если ответ провайдера когда-нибудь будет
// скомпрометирован/спуфнут, и бэк прокинет вражеский URL — мы не должны
// автоматически открыть фишинг в Telegram WebView. Поэтому валидируем хост.

const ALLOWED_HOSTS = [
  // Lava (СБП / карта)
  'lava.ru',
  'pay.lava.ru',
  'lava.kz',
  'gate.lava.ru',
  'business.lava.ru',
  // Platega (крипта)
  'platega.io',
  // CloudPayments (карта)
  'cloudpayments.ru',
  'orders.cloudpayments.ru',
  'widget.cloudpayments.ru',
  // CryptoCloud (редиректы Platega)
  'cryptocloud.plus',
  'pay.cryptocloud.plus',
];

function isHostAllowed(host) {
  if (!host) return false;
  const h = host.toLowerCase();
  return ALLOWED_HOSTS.some((a) => h === a || h.endsWith('.' + a));
}

export function isInTelegramWebApp() {
  if (typeof window === 'undefined') return false;
  const w = window.Telegram?.WebApp;
  return Boolean(w?.initData || w?.platform);
}

export function validatePaymentUrl(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    throw new Error('Платёжная ссылка повреждена');
  }
  if (u.protocol !== 'https:') {
    throw new Error('Платёжный шлюз требует HTTPS');
  }
  if (!isHostAllowed(u.host)) {
    throw new Error(`Неизвестный платёжный шлюз: ${u.host}`);
  }
  return u.toString();
}

/**
 * Safari / iOS блокирует window.open после await. Вызывать синхронно в onClick
 * до запроса к API (в Telegram WebApp — no-op, там openLink).
 */
export function preparePaymentWindow() {
  if (typeof window === 'undefined' || isInTelegramWebApp()) {
    return null;
  }
  try {
    return window.open('about:blank', '_blank', 'noopener,noreferrer');
  } catch {
    return null;
  }
}

export function closePreparedPaymentWindow(prepared) {
  try {
    if (prepared && !prepared.closed) prepared.close();
  } catch {
    /* ignore */
  }
}

export function openPaymentUrl(rawUrl, tg, preparedWindow = null) {
  let url;
  try {
    url = validatePaymentUrl(rawUrl);
  } catch (e) {
    closePreparedPaymentWindow(preparedWindow);
    throw e;
  }

  const inTelegram = isInTelegramWebApp();
  const w = typeof window !== 'undefined' ? window.Telegram?.WebApp : null;

  if (inTelegram && w?.openLink) {
    closePreparedPaymentWindow(preparedWindow);
    w.openLink(url);
    return { mode: 'telegram', url };
  }

  if (inTelegram && tg && typeof tg.openLink === 'function') {
    closePreparedPaymentWindow(preparedWindow);
    tg.openLink(url);
    return { mode: 'telegram', url };
  }

  if (preparedWindow && !preparedWindow.closed) {
    preparedWindow.location.href = url;
    return { mode: 'popup', url };
  }

  // Без prepared popup не уходим автоматически — Safari часто блокирует окно,
  // а ручная кнопка PaymentOpenLink надёжнее.
  return { mode: 'manual', url };
}
