import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wallet,
  CreditCard as CardIcon,
  Zap,
  Bitcoin,
  Globe,
  Tag,
  Check,
  X,
  Sparkles,
  ChevronDown,
  AlertTriangle,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { AutoRenewNotice, LegalNotice } from '../components/AutoRenewNotice';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { VPN_TIERS, getSavedSelection } from '../data/vpnPlans';
import { goBack } from '../lib/nav';
import {
  validateVpnPromo,
  createVpnPurchase,
  getVpnPurchase,
  getVpnBalance,
  getVpnCatalog,
} from '../api';
import { openBotPayment, preparePaymentWindow, rememberPaymentUrl, recallPaymentUrl, safePaymentRedirectUrl } from '../lib/payFlow';
import { closePreparedPaymentWindow } from '../lib/payRedirect';
import { hasPaymentSurcharge, paymentMethodShortLabel } from '../lib/paymentSurcharge';

const METHODS = [
  { id: 'balance', icon: Wallet, label: 'С баланса', sub: 'Без комиссии · мгновенно' },
  { id: 'card', icon: CardIcon, label: 'Картой', sub: 'Visa · Mastercard · МИР' },
  { id: 'sbp', icon: Zap, label: 'СБП', sub: 'Комиссия +10%' },
  { id: 'crypto', icon: Bitcoin, label: 'Криптовалюта', sub: 'Комиссия +10%' },
  { id: 'foreign', icon: Globe, label: 'Зарубежная карта', sub: 'Комиссия +10% · Visa · Mastercard' },
];

function findTier(id) {
  return VPN_TIERS.find((t) => t.id === id) || VPN_TIERS[0];
}
function findPlan(tier, id) {
  return tier.plans.find((p) => p.id === id) || tier.plans[2];
}

function VpnCheckout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { purchaseId } = useParams();
  const [qs] = useSearchParams();
  const retentionCancel = qs.get('retention_cancel') === '1';
  const retentionOffer = location.state?.retentionOffer || null;

  const [mode, setMode] = useState(purchaseId ? 'pay' : 'create');
  const [purchase, setPurchase] = useState(null);

  const savedSel = getSavedSelection();
  const tierId = qs.get('tier') || savedSel.tierId;
  const planId = qs.get('plan') || savedSel.planId;
  const resolvedTierId = purchase?.tier_id || tierId;
  const resolvedPlanId = purchase?.plan_id || planId;
  const tier = useMemo(() => findTier(resolvedTierId), [resolvedTierId]);
  const plan = useMemo(() => findPlan(tier, resolvedPlanId), [tier, resolvedPlanId]);

  const [method, setMethod] = useState('card');
  const [balance, setBalance] = useState(null);
  const [promo, setPromo] = useState('');
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [promoInfo, setPromoInfo] = useState(null);
  const [localBreakdown, setLocalBreakdown] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);
  const [lavaRecurrent, setLavaRecurrent] = useState(false);
  const [pendingPaymentUrl, setPendingPaymentUrl] = useState(null);

  // Load balance + recurrent flag
  useEffect(() => {
    getVpnBalance().then((r) => setBalance(r.balance)).catch(() => setBalance(0));
    getVpnCatalog()
      .then((c) => setLavaRecurrent(!!c.lava_recurrent_enabled))
      .catch(() => setLavaRecurrent(false));
  }, []);

  const pollPurchase = async () => {
    const id = purchaseId || purchase?.purchase_id || purchase?.id;
    if (!id) return;
    try {
      const p = await getVpnPurchase(id);
      setPurchase(p);
      if (p.status === 'paid') {
        tg.hapticNotify('success');
        navigate('/vpn/keys', { replace: true });
      }
    } catch (_) {
      /* keep polling */
    }
  };

  useEffect(() => {
    if (!purchaseId) return;
    setMode('pay');
    const saved = recallPaymentUrl(purchaseId);
    if (saved) setPendingPaymentUrl(saved);
    pollPurchase();
  }, [purchaseId]);

  useEffect(() => {
    if (mode !== 'pay' || purchase?.status === 'paid') return;
    const t = setInterval(pollPurchase, 4000);
    return () => clearInterval(t);
  }, [mode, purchase?.status, purchaseId]);

  // Recompute breakdown locally on method/promo change
  const methodHasSurcharge = (m) =>
    hasPaymentSurcharge(m) || (m === 'card' && lavaRecurrent);

  useEffect(() => {
    if (mode !== 'create') return;
    if (retentionCancel && retentionOffer) {
      const discounted = Number(retentionOffer.discounted_amount) || 0;
      const surcharge = methodHasSurcharge(method) ? Math.round(discounted * 0.1) : 0;
      setLocalBreakdown({
        base: retentionOffer.full_amount || discounted,
        discount: (retentionOffer.full_amount || discounted) - discounted,
        subtotal: discounted,
        surcharge,
        total: discounted + surcharge,
        promo_code: null,
        promo_label: '−30% (оффер при отмене)',
      });
      return;
    }
    if (
      promoInfo &&
      (promoInfo.promo_code || '').toUpperCase() === promo.trim().toUpperCase() &&
      promo.trim()
    ) {
      const subtotal = promoInfo.subtotal;
      const surcharge = methodHasSurcharge(method) ? Math.round(subtotal * 0.1) : 0;
      setLocalBreakdown({ ...promoInfo, surcharge, total: subtotal + surcharge });
      return;
    }
    const base = plan.total;
    const surcharge = methodHasSurcharge(method) ? Math.round(base * 0.1) : 0;
    setLocalBreakdown({
      base,
      discount: 0,
      subtotal: base,
      surcharge,
      total: base + surcharge,
      promo_code: null,
      promo_label: null,
    });
  }, [plan, method, promo, promoInfo, mode, retentionCancel, retentionOffer, lavaRecurrent]);

  const applyPromo = async () => {
    const code = promo.trim().toUpperCase();
    if (!code) return;
    tg.hapticImpact('light');
    setPromoError('');
    try {
      const r = await validateVpnPromo(code, tier.id, plan.id, method);
      setPromoInfo(r);
      tg.hapticNotify('success');
    } catch (e) {
      setPromoError(e.message || 'Промокод не подошёл');
      setPromoInfo(null);
      tg.hapticNotify('error');
    }
  };

  const clearPromo = () => {
    setPromo('');
    setPromoInfo(null);
    setPromoError('');
  };

  const handlePay = async () => {
    if (busy) return;
    tg.hapticImpact('medium');
    const prepared = preparePaymentWindow();
    setBusy(true);
    setErr('');
    try {
      const r = await createVpnPurchase({
        tier_id: tier.id,
        plan_id: plan.id,
        payment_method: method,
        promo_code: promoInfo ? promoInfo.promo_code : null,
        retention_cancel_offer: retentionCancel,
      });
      if (r.status === 'paid') {
        closePreparedPaymentWindow(prepared);
        tg.hapticNotify('success');
        navigate('/vpn/keys', { replace: true });
        return;
      }
      const payUrl = safePaymentRedirectUrl(r);
      if (payUrl) {
        const pid = r.purchase_id || r.id;
        rememberPaymentUrl(pid, r);
        setPendingPaymentUrl(payUrl);
        openBotPayment(r, tg, prepared);
        setMode('pay');
        setPurchase(r);
        navigate(`/vpn/checkout/${pid}`, { replace: true });
        return;
      }
      closePreparedPaymentWindow(prepared);
      setErr('Не удалось получить ссылку на оплату');
    } catch (e) {
      closePreparedPaymentWindow(prepared);
      setErr(e.message || 'Не удалось оформить оплату');
      tg.hapticNotify('error');
    } finally {
      setBusy(false);
    }
  };

  const bd = mode === 'create' ? localBreakdown : purchase?.breakdown || null;
  const currentMethod = mode === 'pay' ? purchase?.method || method : method;
  const payUrl =
    pendingPaymentUrl
    || recallPaymentUrl(purchaseId || purchase?.purchase_id || purchase?.id)
    || safePaymentRedirectUrl(purchase);

  return (
    <>
      <Screen contentClassName="pb-cta-screen">
        <PageHeader
          onBack={() => goBack(navigate)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          {/* Header block */}
          <motion.div
            className="px-2"
          >
            <p className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-violet/10 text-violet text-[10px] font-bold uppercase tracking-widest">
              <Sparkles size={11} strokeWidth={2.5} />
              {mode === 'pay' ? 'Оплата' : 'Оформление'}
            </p>
            <h1 className="mt-2 text-[22px] font-bold text-ink leading-tight tracking-tight">
              {tier.label}
            </h1>
            <p className="text-[13px] text-ink-muted leading-snug mt-0.5">
              {plan.label} · {plan.perMonth} ₽/мес
            </p>
          </motion.div>

          {mode === 'pay' && purchase ? (
            <>
              {/* PAY MODE — pending purchase card */}
              <motion.div
                className="mt-5 relative overflow-hidden rounded-xl bg-gradient-to-br from-violet to-violet-deep p-5 text-white shadow-fly-md"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full bg-white/10"
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute -bottom-10 -left-6 w-32 h-32 rounded-full bg-white/5"
                />
                <div className="relative">
                  <p className="text-[11px] uppercase tracking-wider text-white/75 font-semibold">
                    К оплате
                  </p>
                  <p className="mt-1 text-[36px] font-bold leading-none tabular-nums">
                    {bd?.total?.toLocaleString('ru-RU')}{' '}
                    <span className="text-[20px] font-semibold opacity-80">₽</span>
                  </p>
                  <span className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-[11px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-warning animate-pulse" />
                    Ожидаем оплату ·{' '}
                    {currentMethod === 'sbp'
                      ? 'СБП'
                      : currentMethod === 'balance'
                      ? 'С баланса'
                      : currentMethod === 'crypto'
                      ? 'Криптой'
                      : 'Картой'}
                  </span>
                  {payUrl && (
                    <>
                      <a
                        href={payUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => tg.hapticImpact('medium')}
                        className="mt-5 flex h-[52px] items-center justify-center rounded-xl bg-white text-violet text-[15px] font-bold shadow-fly-sm active:opacity-90"
                      >
                        Открыть страницу оплаты
                      </a>
                      <p className="mt-3 text-[12px] text-white/80 text-center leading-snug">
                        После оплаты подписка активируется автоматически
                      </p>
                    </>
                  )}
                </div>
              </motion.div>

              {err && (
                <p className="mt-4 text-[12px] text-error text-center bg-error/10 border border-error/20 rounded-xl px-3 py-2">
                  {err}
                </p>
              )}
            </>
          ) : (
            <>
              {/* CREATE MODE — summary card */}
              <motion.div
                className="mt-5"
              >
                <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
                  Тариф
                </p>
                <div className="rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
                  <Row label="Подписка" value={`${tier.label} · ${plan.label}`} />
                  <Row label="Устройств" value={`${tier.devices}`} />
                  <Row label="В месяц" value={`${plan.perMonth} ₽`} />
                  <Row label="Протокол" value="VLESS · Reality" />
                </div>
              </motion.div>

              {retentionCancel && retentionOffer && (
                <div className="mt-5 rounded-xl bg-violet/10 border border-violet/25 px-4 py-3">
                  <p className="text-[13px] font-semibold text-violet">
                    Скидка 30% при отмене автопродления
                  </p>
                  <p className="mt-1 text-[12px] text-ink-muted leading-snug">
                    Спецпредложение действует 24 часа с момента показа.
                  </p>
                </div>
              )}

              {/* Promo (collapsible) */}
              {!retentionCancel && (
              <motion.div
                className="mt-5"
              >
                <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
                  Промокод
                </p>
                <div className="rounded-xl bg-bg-card overflow-hidden">
                  {promoInfo ? (
                    <div className="flex items-center gap-3 px-4 py-3.5">
                      <span className="shrink-0 w-9 h-9 rounded-xl bg-success/10 text-success grid place-items-center">
                        <Check size={16} strokeWidth={2.4} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-semibold text-ink truncate">
                          {promoInfo.promo_code}
                        </p>
                        <p className="text-[12px] text-success truncate">
                          {promoInfo.promo_label || 'Промокод применён'}
                        </p>
                      </div>
                      <button
                        onClick={clearPromo}
                        className="shrink-0 w-8 h-8 grid place-items-center rounded-full bg-bg text-ink-muted active:bg-line-card"
                        aria-label="Сбросить"
                      >
                        <X size={14} strokeWidth={2.2} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          tg.hapticImpact('light');
                          setPromoOpen((v) => !v);
                        }}
                        className="w-full flex items-center justify-between px-4 py-3.5"
                      >
                        <span className="flex items-center gap-3">
                          <span className="shrink-0 w-9 h-9 rounded-xl bg-violet/10 text-violet grid place-items-center">
                            <Tag size={16} strokeWidth={2} />
                          </span>
                          <span className="text-[14px] font-semibold text-ink">
                            Ввести промокод
                          </span>
                        </span>
                        <ChevronDown
                          size={16}
                          strokeWidth={2}
                          className={cn(
                            'text-ink-soft transition-transform',
                            promoOpen && 'rotate-180'
                          )}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {promoOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-4 flex gap-2">
                              <input
                                type="text"
                                placeholder="НАПРИМЕР, SAVE20"
                                value={promo}
                                onChange={(e) => {
                                  setPromo(e.target.value.toUpperCase());
                                  setPromoError('');
                                }}
                                className="flex-1 h-11 rounded-full bg-bg border border-line-card px-4 text-[13px] font-mono tracking-wider text-ink placeholder:text-ink-soft outline-none focus:border-violet"
                              />
                              <motion.button
                                whileTap={promo.trim() ? { scale: 0.96 } : undefined}
                                onClick={applyPromo}
                                disabled={!promo.trim()}
                                className={cn(
                                  'shrink-0 h-11 px-4 rounded-full text-[13px] font-semibold',
                                  promo.trim()
                                    ? 'bg-violet text-white shadow-fly-sm active:bg-violet-deep'
                                    : 'bg-bg text-ink-soft border border-line-card opacity-60'
                                )}
                              >
                                Применить
                              </motion.button>
                            </div>
                            {promoError && (
                              <p className="px-4 pb-3 -mt-2 text-[12px] text-error">
                                {promoError}
                              </p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  )}
                </div>
              </motion.div>
              )}

              {/* Payment methods */}
              <motion.div
                className="mt-5"
              >
                <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
                  Способ оплаты
                </p>
                <div className="space-y-2">
                  {METHODS.map((m) => {
                    const Icon = m.icon;
                    const disabled =
                      m.id === 'balance' &&
                      balance !== null &&
                      bd &&
                      balance < bd.total;
                    const selected = method === m.id;
                    const label =
                      m.id === 'card' && lavaRecurrent ? 'Картой (+10%)' : m.label;
                    const subText =
                      m.id === 'balance' && balance !== null
                        ? `Баланс: ${Math.round(balance)} ₽${disabled ? ' · недостаточно' : ''}`
                        : m.id === 'card' && lavaRecurrent
                          ? 'Комиссия +10% · автопродление'
                          : m.sub;
                    return (
                      <motion.button
                        key={m.id}
                        whileTap={!disabled ? { scale: 0.98 } : undefined}
                        onClick={() => {
                          if (disabled) return;
                          tg.hapticImpact('light');
                          setMethod(m.id);
                        }}
                        disabled={disabled}
                        className={cn(
                          'w-full flex items-center gap-4 p-3.5 rounded-xl transition-all duration-base ease-fly',
                          selected
                            ? 'bg-violet/10 border border-violet'
                            : 'bg-bg-card border border-line-card',
                          disabled && 'opacity-50'
                        )}
                      >
                        <span
                          className={cn(
                            'w-10 h-10 rounded-xl grid place-items-center shrink-0',
                            selected
                              ? 'bg-violet text-white'
                              : 'bg-violet/10 text-violet'
                          )}
                        >
                          <Icon size={18} strokeWidth={2} />
                        </span>
                        <div className="flex-1 text-left">
                          <p className="text-[14px] font-semibold text-ink">{label}</p>
                          <p className="text-[12px] text-ink-muted mt-0.5">{subText}</p>
                        </div>
                        <span
                          className={cn(
                            'shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center',
                            selected ? 'border-violet bg-violet' : 'border-line-card'
                          )}
                        >
                          {selected && (
                            <Check size={11} strokeWidth={3} className="text-white" />
                          )}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {(() => {
                  const cardAutoRenewLava =
                    method === 'card' &&
                    lavaRecurrent &&
                    !retentionCancel &&
                    !promoInfo?.promo_code;
                  const cpCardAutoRenew =
                    method === 'card' &&
                    !promoInfo?.promo_code &&
                    (retentionCancel || !lavaRecurrent);
                  const showAutoRenew =
                    cardAutoRenewLava || cpCardAutoRenew || method === 'balance';
                  if (!showAutoRenew && (method === 'crypto' || method === 'foreign' || method === 'sbp' || method === 'card')) {
                    const noAutoLabel = paymentMethodShortLabel(method);
                    return (
                      <>
                        <div className="mt-3 flex items-start gap-2.5 p-3.5 rounded-xl bg-warning/10 border border-warning/20 text-warning">
                          <AlertTriangle size={16} strokeWidth={2.2} className="shrink-0 mt-0.5" />
                          <p className="text-[12.5px] leading-snug">
                            <b>Внимание:</b> при оплате через {noAutoLabel} подписка <b>не</b> будет автоматически продлеваться. Вам заранее придёт уведомление о необходимости продления вручную. Отслеживать статус подписки можно в разделе «Профиль».
                          </p>
                        </div>
                        <LegalNotice className="mt-3 ml-2" />
                      </>
                    );
                  }
                  return (
                    <AutoRenewNotice
                      className="ml-2"
                      method={method}
                      cardRecurrent={cardAutoRenewLava}
                      cpRecurrent={cpCardAutoRenew}
                    />
                  );
                })()}
              </motion.div>

              {/* Breakdown */}
              {bd && (
                <motion.div
                  className="mt-5"
                >
                  <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
                    Расчёт
                  </p>
                  <div className="rounded-xl bg-bg-card p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-ink-muted">Тариф</span>
                      <span className="text-ink font-semibold tabular-nums">
                        {bd.base.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                    {bd.discount > 0 && (
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="text-success">
                          Скидка {bd.promo_label || ''}
                        </span>
                        <span className="text-success font-semibold tabular-nums">
                          −{bd.discount.toLocaleString('ru-RU')} ₽
                        </span>
                      </div>
                    )}
                    {bd.surcharge > 0 && (
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="text-ink-muted">Комиссия СБП</span>
                        <span className="text-ink font-semibold tabular-nums">
                          +{bd.surcharge.toLocaleString('ru-RU')} ₽
                        </span>
                      </div>
                    )}
                    <div className="border-t border-line-card pt-2.5 flex items-baseline justify-between">
                      <span className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
                        К оплате
                      </span>
                      <span className="text-[22px] font-bold text-violet leading-none tabular-nums">
                        {bd.total.toLocaleString('ru-RU')}{' '}
                        <span className="text-[14px] font-semibold">₽</span>
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}

              {err && (
                <p className="mt-4 text-[12px] text-error text-center bg-error/10 border border-error/20 rounded-xl px-3 py-2">
                  {err}
                </p>
              )}

            </>
          )}
        </div>
      </Screen>

      {mode === 'pay' ? (
        payUrl ? (
          <MainButton
            href={payUrl}
            text={`Перейти к оплате · ${bd?.total?.toLocaleString('ru-RU') ?? '—'} ₽`}
          />
        ) : null
      ) : (
        <MainButton
          text={
            busy
              ? 'Оформляем…'
              : `Оплатить ${bd ? bd.total.toLocaleString('ru-RU') : plan.total.toLocaleString('ru-RU')} ₽`
          }
          onClick={handlePay}
          disabled={busy || !bd}
          loading={busy}
          color="violet"
        />
      )}

      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

function Row({ label, value }) {
  return (
    <div className="px-4 py-3.5 flex items-center justify-between">
      <p className="text-[13px] text-ink-muted">{label}</p>
      <p className="text-[14px] font-semibold text-ink">{value}</p>
    </div>
  );
}

export default VpnCheckout;
