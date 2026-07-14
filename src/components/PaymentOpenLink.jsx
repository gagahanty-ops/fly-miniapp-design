import { tg } from '../lib/tg';
import { safePaymentRedirectUrl } from '../lib/payFlow';
import { cn } from '../lib/cn';

/**
 * Ручная ссылка на оплату — fallback для Safari, где popup после await блокируется.
 */
export function PaymentOpenLink({ url, res, className, hint = true, compact = false }) {
  const href = url || safePaymentRedirectUrl(res);
  if (!href) return null;

  return (
    <div className={compact ? '' : 'mt-4'}>
      {hint && (
        <p className="px-2 text-[12px] text-ink-soft leading-relaxed text-center">
          {compact
            ? 'Страница не открылась? Нажмите ниже.'
            : 'Если страница оплаты не открылась автоматически, нажмите кнопку ниже.'}
        </p>
      )}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'flex h-12 items-center justify-center rounded-xl bg-violet text-white text-[14px] font-semibold',
          hint ? 'mt-3' : '',
          className,
        )}
        onClick={() => tg.hapticImpact('light')}
      >
        Открыть страницу оплаты
      </a>
    </div>
  );
}
