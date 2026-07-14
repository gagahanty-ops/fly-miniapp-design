const MONTHS_RU = [
  'янв', 'фев', 'мар', 'апр', 'май', 'июн',
  'июл', 'авг', 'сен', 'окт', 'ноя', 'дек',
];

export function fmtCpChargeDate(iso) {
  if (!iso) return '';
  const normalized = String(iso).trim().replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${MONTHS_RU[d.getMonth()]} ${d.getFullYear()}`;
}

/** Подпись для блока автоплатежа: сумма и дата из CloudPayments или Lava. */
export function cpAutopaySubtitle(sub) {
  const cpActive = sub?.cp_recurring_active;
  const lavaActive = sub?.lava_recurring_active;
  if (!cpActive && !lavaActive) return '';

  const amount = cpActive
    ? (sub.cp_next_charge_amount_rub ?? sub.auto_renew_price)
    : (sub.lava_next_charge_amount_rub ?? sub.auto_renew_price);
  const dateIso = cpActive ? sub.cp_next_charge_at : sub.lava_next_charge_at;
  const dateStr = fmtCpChargeDate(dateIso);

  if (!sub.auto_renew) {
    return 'Автоплатёж отключён — продлевай вручную';
  }

  const methodLabel = lavaActive && !cpActive ? 'карты (Lava)' : 'карты';
  const parts = [];
  if (amount != null) parts.push(`след. списание ${amount} ₽`);
  if (dateStr) parts.push(dateStr);
  if (parts.length) {
    return `${parts.join(' · ')} (${methodLabel})`;
  }
  return lavaActive && !cpActive ? 'Списание с карты (Lava)' : 'Списание с карты';
}
