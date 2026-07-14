import React from 'react';

/**
 * Юридическая плашка под выбором способа оплаты.
 * - AutoRenewNotice — про автопродление (показывается для методов с автосписанием:
 *   карта, баланс). Включает в себя LegalNotice.
 * - LegalNotice — про оферту и обработку ПД. Должна показываться всегда,
 *   включая СБП/крипту, где автопродления нет.
 *
 * Пропс `product`:
 * - 'esim' — ссылки ведут на eSIM-диск (qXw2ldItZvhgAg).
 * - всё остальное (по умолчанию) — старый диск (mE9FHDN9Fr3TQg) для VPN,
 *   карт и общего пополнения баланса.
 */

const LEGAL_URL_ESIM = 'https://disk.yandex.ru/d/qXw2ldItZvhgAg';
const LEGAL_URL_DEFAULT = 'https://disk.yandex.ru/d/mE9FHDN9Fr3TQg';

export function LegalNotice({ className = '', product }) {
  const url = product === 'esim' ? LEGAL_URL_ESIM : LEGAL_URL_DEFAULT;
  return (
    <p className={`text-[11px] text-ink-soft leading-snug ${className}`}>
      Продолжая, вы принимаете{' '}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-violet underline"
      >
        условия оферты
      </a>
      , соглашаетесь с{' '}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-violet underline"
      >
        Политикой обработки ПД
      </a>
      , и даёте согласие на обработку ПД.
    </p>
  );
}

export function AutoRenewNotice({
  className = '',
  method,
  product,
  cardRecurrent = false,
  cpRecurrent = false,
}) {
  if (
    method === 'sbp' ||
    method === 'crypto' ||
    method === 'foreign' ||
    (method === 'card' && !cardRecurrent && !cpRecurrent)
  ) {
    return <LegalNotice className={`mt-3 ${className}`} product={product} />;
  }
  const renewSuffix =
    method === 'card' && cardRecurrent ? ' картой через Lava' : '';
  return (
    <div className={`mt-3 space-y-2 ${className}`}>
      <p className="text-[11px] text-ink-soft leading-snug">
        Продолжая, вы соглашаетесь с подпиской, которая автоматически
        продлевается{renewSuffix}. Отменить подписку вы можете в разделе «Профиль».
      </p>
      <LegalNotice product={product} />
    </div>
  );
}