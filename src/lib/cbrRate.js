import { useEffect, useState } from 'react';

/**
 * Динамический курс карт: официальный курс ЦБ РФ + наценка тарифа.
 *
 * Источник — cbr-xml-daily.ru (официальное JSON-зеркало ЦБ, CORS открыт).
 * Кэш в localStorage на 30 минут + фолбэк, чтобы курс был всегда,
 * даже без сети. Обновляется на маунте и раз в 10 минут.
 */
const CBR_URL = 'https://www.cbr-xml-daily.ru/daily_json.js';
const CACHE_KEY = 'cbr_usd_rate';
const CACHE_TTL_MS = 30 * 60 * 1000;
const REFRESH_MS = 10 * 60 * 1000;
const FALLBACK_USD = 81.5;

// Наценка к курсу ЦБ по тарифу. Физическая — лучший курс.
export const RATE_MARKUP = { premium: 0.06, travel: 0.14, business: 0.2 };

function readCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (raw && typeof raw.rate === 'number' && raw.rate > 0) return raw;
  } catch (_) { /* noop */ }
  return null;
}

export async function getCbrUsd() {
  const cached = readCache();
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) return cached.rate;
  try {
    const res = await fetch(CBR_URL);
    const data = await res.json();
    const rate = data?.Valute?.USD?.Value;
    if (typeof rate === 'number' && rate > 0) {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ rate, ts: Date.now() })); } catch (_) { /* noop */ }
      return rate;
    }
  } catch (_) { /* noop */ }
  return cached ? cached.rate : FALLBACK_USD;
}

export function rateFor(cbrUsd, tariffId) {
  return cbrUsd * (1 + (RATE_MARKUP[tariffId] ?? 0));
}

// «$1 = 86,40 ₽» — формат как на дизайнерских карточках.
// Округляем до 10 копеек: последняя цифра всегда ноль (просьба заказчика).
export function formatRate(value) {
  const rounded = Math.round(value * 10) / 10;
  return `$1 = ${rounded.toFixed(2).replace('.', ',')} ₽`;
}

/**
 * Хук: { cbr, rates: { premium, travel, business } } — строки формата
 * «$1 = 86,39 ₽», сразу с фолбэком (не мигает пустотой), обновляется фоном.
 */
export function useCardRates() {
  const [cbr, setCbr] = useState(() => readCache()?.rate ?? FALLBACK_USD);

  useEffect(() => {
    let cancelled = false;
    const load = () => getCbrUsd().then((v) => { if (!cancelled && v > 0) setCbr(v); });
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  return {
    cbr,
    rates: {
      premium: formatRate(rateFor(cbr, 'premium')),
      travel: formatRate(rateFor(cbr, 'travel')),
      business: formatRate(rateFor(cbr, 'business')),
    },
  };
}
