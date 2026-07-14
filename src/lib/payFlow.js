import {
  closePreparedPaymentWindow,
  openPaymentUrl,
  preparePaymentWindow,
  validatePaymentUrl,
} from './payRedirect';

export { preparePaymentWindow, closePreparedPaymentWindow };

const PAY_URL_PREFIX = 'fly_pay_url:';

/** URL платёжного шлюза Lava из ответа бэка (orders, topup, VPN). */
export function paymentRedirectUrl(res) {
  if (!res) return null;
  return res.redirect_url || res.payment_url || null;
}

/** Безопасный URL для ссылок в UI (с проверкой хоста). */
export function safePaymentRedirectUrl(res) {
  const raw = paymentRedirectUrl(res);
  if (!raw) return null;
  try {
    return validatePaymentUrl(raw);
  } catch {
    return null;
  }
}

/** Сохранить ссылку оплаты (eSIM-заказ, pending gift и т.д.). */
export function rememberPaymentUrl(id, resOrUrl) {
  const url = typeof resOrUrl === 'string'
    ? safePaymentRedirectUrl({ payment_url: resOrUrl })
    : safePaymentRedirectUrl(resOrUrl);
  if (url && id != null) {
    try {
      sessionStorage.setItem(`${PAY_URL_PREFIX}${id}`, url);
    } catch {
      /* ignore */
    }
  }
  return url;
}

/** Прочитать сохранённую ссылку оплаты. */
export function recallPaymentUrl(id) {
  if (id == null) return null;
  try {
    const raw = sessionStorage.getItem(`${PAY_URL_PREFIX}${id}`);
    if (!raw) return null;
    return validatePaymentUrl(raw);
  } catch {
    return null;
  }
}

export function forgetPaymentUrl(id) {
  if (id == null) return;
  try {
    sessionStorage.removeItem(`${PAY_URL_PREFIX}${id}`);
  } catch {
    /* ignore */
  }
}

/**
 * Открыть оплату во внешнем браузере.
 * @param {object} res — ответ API с payment_url / redirect_url
 * @param {object} tg — хелпер из lib/tg
 * @param {Window|null} preparedWindow — из preparePaymentWindow() до await
 */
export function openBotPayment(res, tg, preparedWindow = null) {
  const url = paymentRedirectUrl(res);
  if (!url) {
    closePreparedPaymentWindow(preparedWindow);
    throw new Error('Не удалось получить ссылку на оплату');
  }
  return openPaymentUrl(url, tg, preparedWindow);
}
