export const SURCHARGE_METHODS = new Set(['sbp', 'crypto', 'foreign']);

export const SURCHARGE_MULTIPLIER = 1.1;

export function hasPaymentSurcharge(method) {
  return SURCHARGE_METHODS.has(method);
}

export function applySurchargeDisplay(rub, method) {
  const base = Number(rub);
  if (!Number.isFinite(base)) return 0;
  return hasPaymentSurcharge(method) ? Math.round(base * SURCHARGE_MULTIPLIER) : base;
}

export function paymentMethodShortLabel(method) {
  if (method === 'sbp') return 'СБП';
  if (method === 'crypto') return 'криптовалюту';
  if (method === 'foreign') return 'зарубежную карту';
  if (method === 'card') return 'карту';
  return 'выбранный способ';
}
