export const CURRENCY_SYMBOL = {
  USD: '$',
  EUR: '€',
  RUB: '₽',
  GBP: '£',
  JPY: '¥',
  CNY: '¥',
  CHF: 'CHF ',
  CZK: 'Kč ',
  PLN: 'zł ',
  SEK: 'kr ',
  NOK: 'kr ',
  DKK: 'kr ',
  TRY: '₺',
  UAH: '₴',
  KZT: '₸',
  ILS: '₪',
  INR: '₹',
  KRW: '₩',
  THB: '฿',
  VND: '₫',
};

// Запасной вариант, если в CURRENCY_SYMBOL нет валюты — показываем код
// латиницей слева. Так лента не превратится в «−undefined100».
export function currencySymbol(code) {
  if (!code) return '';
  return CURRENCY_SYMBOL[code] ?? `${code} `;
}
