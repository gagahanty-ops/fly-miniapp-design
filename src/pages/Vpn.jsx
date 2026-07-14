import React, { useEffect, useMemo, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  ChevronRight,
  Check,
  Copy,
  Settings,
  RefreshCw,
  Smartphone,
  Gift,
  Send,
  Plus,
  X,
  Wifi,
  Info,
  Wallet,
  CreditCard,
  Zap,
  Bitcoin,
  Globe,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { ProgressBar } from '../components/ui/ProgressBar';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { AutoRenewNotice } from '../components/AutoRenewNotice';
import { tg } from '../lib/tg';
import { formatVpnDeviceLastSeen, vpnDeviceSubtitle, vpnDeviceTitle } from '../lib/vpnDevice';
import { cn } from '../lib/cn';
import { applySurchargeDisplay } from '../lib/paymentSurcharge';
import { PickRecipientButton } from '../components/gift/PickRecipientButton';
import { goBack } from '../lib/nav';
import { VPN_TIERS, getSavedSelection, saveSelection } from '../data/vpnPlans';
import { VpnKeysInner } from './VpnKeys';
import {
  getVpnSubscription,
  activateVpnTrial,
  getVpnDevices,
  deleteVpnDevice,
  setVpnAutoRenew,
  listVpnGifts,
  extendVpnGift,
  getVpnBalance,
  createVpnGift,
  getVpnGiftPending,
} from '../api';
import { PaymentOpenLink } from '../components/PaymentOpenLink';
import {
  openBotPayment,
  preparePaymentWindow,
  rememberPaymentUrl,
} from '../lib/payFlow';
import { closePreparedPaymentWindow } from '../lib/payRedirect';

const VPN_TABS = new Set(['tariffs', 'profile', 'gift']);

function Vpn() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');
  const [tab, setTab] = useState(() => (VPN_TABS.has(urlTab) ? urlTab : 'tariffs')); // 'tariffs' | 'profile' | 'gift'
  const [sub, setSub] = useState(null); // 'devices' | null

  const [subscription, setSubscription] = useState(null);
  const [trialAvailable, setTrialAvailable] = useState(false);
  const [trialBusy, setTrialBusy] = useState(false);
  const [trialError, setTrialError] = useState(null);
  const [devices, setDevices] = useState([]);
  const [gifts, setGifts] = useState([]);

  const [trialOpen, setTrialOpen] = useState(false);
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  // Gift flow (inline — confirm/result lives in this same screen)
  const [vpnBalance, setVpnBalance] = useState(0);
  const [giftConfirm, setGiftConfirm] = useState(null); // { tier, plan } | null
  const [giftBusy, setGiftBusy] = useState(false);
  const [giftPendingPayUrl, setGiftPendingPayUrl] = useState(null);
  const [giftErr, setGiftErr] = useState('');
  const [giftResult, setGiftResult] = useState(null);
  const [giftLinkCopied, setGiftLinkCopied] = useState(false);

  // Extend gift flow
  const [extendGiftTarget, setExtendGiftTarget] = useState(null); // gift
  const [extendBusy, setExtendBusy] = useState(false);
  const [extendErr, setExtendErr] = useState('');
  const [extendDone, setExtendDone] = useState(null); // { days_added }

  const saved = getSavedSelection();
  const [tierId, setTierId] = useState(saved.tierId);

  useEffect(() => {
    const next = VPN_TABS.has(urlTab) ? urlTab : 'tariffs';
    if (next !== tab) {
      setTab(next);
    }
  }, [urlTab, tab]);

  const selectTab = (k) => {
    tg.hapticImpact('light');
    setTab(k);
    const next = new URLSearchParams(searchParams);
    if (k === 'tariffs') {
      next.delete('tab');
    } else {
      next.set('tab', k);
    }
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    (async () => {
      try {
        const r = await getVpnSubscription();
        setSubscription(r.subscription || null);
        setTrialAvailable(Boolean(r.trial_available));
      } catch (_) {}
      try {
        const d = await getVpnDevices();
        if (d?.devices) setDevices(d.devices);
      } catch (_) {}
      try {
        const g = await listVpnGifts();
        if (Array.isArray(g)) setGifts(g);
        else if (g?.sent) setGifts(g.sent);
      } catch (_) {}
      try {
        const b = await getVpnBalance();
        setVpnBalance(b?.balance || 0);
      } catch (_) {}
    })();
  }, []);

  const giftPollRef = useRef(null);
  useEffect(() => () => {
    if (giftPollRef.current) clearInterval(giftPollRef.current);
  }, []);

  const pollGiftPending = (pendingId) => {
    if (giftPollRef.current) clearInterval(giftPollRef.current);
    giftPollRef.current = setInterval(async () => {
      try {
        const p = await getVpnGiftPending(pendingId);
        if (p?.status === 'paid') {
          clearInterval(giftPollRef.current);
          giftPollRef.current = null;
          setGiftBusy(false);
          setGiftPendingPayUrl(null);
          setGiftResult({
            gift: p.gift,
            share_link: p.share_link,
            delivered: !!p.delivered,
            recipient_username: p.recipient_username || null,
          });
          if (p.gift) setGifts((prev) => [p.gift, ...prev]);
          tg.hapticNotify('success');
        } else if (p?.status === 'canceled') {
          clearInterval(giftPollRef.current);
          giftPollRef.current = null;
          setGiftBusy(false);
          setGiftPendingPayUrl(null);
          setGiftErr('Платёж отменён');
          tg.hapticNotify('error');
        }
      } catch (_) {}
    }, 3000);
  };

  const handleCreateGift = async ({ recipientUsername, message, paymentMethod, preparedWindow } = {}) => {
    if (!giftConfirm || giftBusy) return;
    tg.hapticImpact('medium');
    setGiftBusy(true);
    setGiftErr('');
    setGiftPendingPayUrl(null);
    const method = paymentMethod || 'balance';
    try {
      const r = await createVpnGift({
        tier_id: giftConfirm.tier.id,
        plan_id: giftConfirm.plan.id,
        recipient_username: recipientUsername,
        message,
        payment_method: method,
      });
      if (r?.status === 'paid' || r?.gift) {
        closePreparedPaymentWindow(preparedWindow);
        setGiftResult(r);
        tg.hapticNotify('success');
        if (method === 'balance') {
          setVpnBalance((b) => Math.max(0, b - giftConfirm.plan.total));
        }
        if (r?.gift) setGifts((prev) => [r.gift, ...prev]);
        setGiftBusy(false);
        return;
      }
      if (r?.status === 'pending' && r.pending_id && r.payment_url) {
        const url = rememberPaymentUrl(r.pending_id, r);
        setGiftPendingPayUrl(url);
        openBotPayment({ payment_url: r.payment_url, redirect_url: r.payment_url }, tg, preparedWindow);
        pollGiftPending(r.pending_id);
        return;
      }
      closePreparedPaymentWindow(preparedWindow);
      throw new Error('Не удалось создать подарок');
    } catch (e) {
      closePreparedPaymentWindow(preparedWindow);
      setGiftErr(e?.message || 'Не удалось создать подарок');
      tg.hapticNotify('error');
      setGiftBusy(false);
    }
  };

  const handleExtendGift = async ({ tierId: tId, planId, method }) => {
    if (!extendGiftTarget || extendBusy) return;
    setExtendBusy(true);
    setExtendErr('');
    tg.hapticImpact('medium');
    try {
      const r = await extendVpnGift(extendGiftTarget.gift_hash, {
        tier_id: tId,
        plan_id: planId,
        payment_method: method,
      });
      tg.hapticNotify('success');
      setExtendDone({ days_added: r?.days_added || 0 });
      if (method === 'balance' && r?.price != null) {
        setVpnBalance((b) => Math.max(0, b - Number(r.price)));
      }
      // Перезагружаем список — у получателя обновился days_left.
      try {
        const g = await listVpnGifts();
        if (Array.isArray(g)) setGifts(g);
        else if (g?.sent) setGifts(g.sent);
      } catch (_) {}
    } catch (e) {
      tg.hapticNotify('error');
      setExtendErr(e?.message || 'Не удалось продлить');
    } finally {
      setExtendBusy(false);
    }
  };

  const closeExtendSheet = () => {
    if (extendBusy) return;
    setExtendGiftTarget(null);
    setExtendDone(null);
    setExtendErr('');
  };

  const copyTimerRef = useRef(null);
  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
  }, []);

  const copyGiftLink = (link) => {
    if (!link) return;
    navigator.clipboard.writeText(link).then(() => {
      setGiftLinkCopied(true);
      tg.hapticImpact('medium');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setGiftLinkCopied(false), 1800);
    });
  };

  const shareGiftLink = (link, gift) => {
    if (!link) return;
    const tierLbl = VPN_TIERS.find((t) => t.id === gift?.tier_id)?.label || '';
    const txt = encodeURIComponent(
      `Тебе подарок — Fly VPN (${tierLbl}, ${gift?.plan_days ?? ''} дн.)\n${link}`,
    );
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${txt}`,
      '_blank',
    );
    tg.hapticImpact('light');
  };

  const closeGiftSheet = () => {
    if (giftPollRef.current) {
      clearInterval(giftPollRef.current);
      giftPollRef.current = null;
    }
    setGiftConfirm(null);
    setGiftResult(null);
    setGiftErr('');
    setGiftBusy(false);
    setGiftPendingPayUrl(null);
  };

  const handleTrial = async () => {
    if (trialBusy) return;
    tg.hapticImpact('medium');
    setTrialBusy(true);
    setTrialError(null);
    try {
      const r = await activateVpnTrial();
      setSubscription(r.subscription);
      setTrialAvailable(false);
      setTrialOpen(false);
      tg.hapticNotify('success');
      navigate('/vpn/keys', { replace: true });
    } catch (e) {
      tg.hapticNotify('error');
      setTrialError(e?.message || 'Не удалось активировать пробный период');
    } finally {
      setTrialBusy(false);
    }
  };

  const handleBack = () => {
    if (sub) {
      setSub(null);
      return;
    }
    goBack(navigate);
  };

  const isActive = subscription && (subscription.status === 'active' || subscription.is_active);
  // Backend returns `subscription_url` (Remnawave sub page). Keep the legacy
  // names as fallbacks in case any older payload still uses them.
  const vpnKey =
    subscription?.subscription_url ||
    subscription?.access_url ||
    subscription?.key ||
    subscription?.vless_url ||
    '';

  return (
    <>
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader
          onBack={handleBack}
          onProfile={() => navigate('/vpn/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        {sub === null && (
          <>
            {/* HERO — Home-style: image card + title + subtitle */}
            <div className="px-safe pt-2">
              <div className="fly-hero-card-inner">
                <img
                  src="/logo_glass_1%202.webp"
                  alt=""
                  aria-hidden
                  loading="lazy"
                  decoding="async"
                  className="fly-hero-card-visual block w-[78%] max-w-[260px] mx-auto h-auto pointer-events-none select-none"
                />
                <div className="fly-hero-card-copy px-5 py-4 text-center">
                  <h1 className="text-[20px] font-bold text-ink leading-tight tracking-tight">
                    FLY VPN
                  </h1>
                  <p className="mt-0.5 text-[13px] text-ink-muted leading-snug">
                    Быстрый и приватный VPN — без ограничений и блокировок
                  </p>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="px-5 pt-3">
              <div className="flex gap-1 p-1 rounded-xl bg-bg-card">
                {[
                  { k: 'tariffs', label: 'Тарифы' },
                  { k: 'profile', label: 'Профиль' },
                  { k: 'gift', label: 'Подарок' },
                ].map((t) => (
                  <button
                    key={t.k}
                    onClick={() => selectTab(t.k)}
                    className={cn(
                      'flex-1 h-10 rounded-xl text-[13px] font-semibold transition-all duration-base ease-fly',
                      tab === t.k
                        ? 'bg-violet text-white shadow-fly-sm'
                        : 'text-ink-muted'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tab}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                {tab === 'tariffs' && (
                  <TariffsTab
                    tierId={tierId}
                    setTierId={setTierId}
                    trialAvailable={trialAvailable && !isActive}
                    onOpenTrial={() => setTrialOpen(true)}
                    onPickPlan={(t, p) => {
                      saveSelection(t.id, p.id);
                      navigate('/vpn/checkout');
                    }}
                  />
                )}
                {tab === 'profile' && <VpnKeysInner />}
                {tab === 'gift' && (
                  <GiftTab
                    tierId={tierId}
                    setTierId={setTierId}
                    gifts={gifts}
                    onPickPlan={(t, p) => {
                      saveSelection(t.id, p.id);
                      setGiftConfirm({ tier: t, plan: p });
                      setGiftResult(null);
                      setGiftErr('');
                    }}
                    onExtend={(g) => {
                      setExtendGiftTarget(g);
                      setExtendDone(null);
                      setExtendErr('');
                    }}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </>
        )}

        {sub === 'devices' && (
          <DevicesScreen
            devices={devices}
            max={subscription?.devices_max || subscription?.max_devices || 5}
            onDisconnect={async (hwid) => {
              tg.hapticImpact('medium');
              try {
                await deleteVpnDevice(hwid);
                setDevices((d) => d.filter((x) => x.hwid !== hwid && x.id !== hwid));
              } catch (_) {}
            }}
          />
        )}
      </Screen>

      {/* Trial Sheet */}
      <Sheet open={trialOpen} onClose={() => setTrialOpen(false)}>
        <TrialSheet
          busy={trialBusy}
          error={trialError}
          onActivate={handleTrial}
        />
      </Sheet>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet allowCard onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>

      {/* Extend gift sheet — sender продлевает подписку получателя */}
      <Sheet open={!!extendGiftTarget} onClose={closeExtendSheet}>
        {extendGiftTarget && (
          <GiftExtendSheet
            gift={extendGiftTarget}
            balance={vpnBalance}
            busy={extendBusy}
            error={extendErr}
            done={extendDone}
            onSubmit={handleExtendGift}
            onClose={closeExtendSheet}
            onTopup={() => {
              closeExtendSheet();
              navigate('/vpn/topup');
            }}
          />
        )}
      </Sheet>

      {/* Gift confirm / result sheet — replaces the old /vpn/gifts page */}
      <Sheet open={!!giftConfirm} onClose={closeGiftSheet}>
        {giftConfirm && giftResult ? (
          <GiftResultSheet
            result={giftResult}
            linkCopied={giftLinkCopied}
            onCopy={() => copyGiftLink(giftResult.share_link)}
            onShare={() => shareGiftLink(giftResult.share_link, giftResult.gift)}
            onClose={closeGiftSheet}
          />
        ) : giftConfirm ? (
          <GiftConfirmSheet
            tier={giftConfirm.tier}
            plan={giftConfirm.plan}
            balance={vpnBalance}
            enoughBalance={vpnBalance >= giftConfirm.plan.total}
            busy={giftBusy}
            error={giftErr}
            paymentUrl={giftPendingPayUrl}
            onConfirm={handleCreateGift}
            onTopup={() => {
              closeGiftSheet();
              navigate('/vpn/topup');
            }}
          />
        ) : null}
      </Sheet>
    </>
  );
}

/* ─── ТАРИФЫ ─── */

function TariffsTab({ tierId, setTierId, trialAvailable, onOpenTrial, onPickPlan }) {
  const tier = useMemo(() => VPN_TIERS.find((t) => t.id === tierId) || VPN_TIERS[0], [tierId]);

  return (
    <div className="px-5 pt-5 pb-10">
      {/* Trial card */}
      {trialAvailable && (
        <motion.button
          whileTap={{ scale: 0.985 }}
          onClick={() => {
            tg.hapticImpact('light');
            onOpenTrial();
          }}
          className="mt-5 w-full text-left relative rounded-xl p-4 bg-gradient-to-br from-violet to-violet-deep shadow-fly-md"
        >
          <span className="absolute -top-2 right-3 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-violet">
            Старт за 0 ₽
          </span>
          <div className="flex items-center gap-3">
            <div className="shrink-0 w-12 h-12 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
              <Sparkles size={22} strokeWidth={2} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[16px] font-bold text-white leading-tight">
                Пробная подписка
              </p>
              <p className="mt-0.5 text-[12px] text-white/80 leading-snug">
                3 дня бесплатно · без карты · 1 устройство
              </p>
            </div>
            <ArrowRight size={18} strokeWidth={2.5} className="shrink-0 text-white" />
          </div>
        </motion.button>
      )}

      {/* Tier switcher */}
      <div className="mt-5 flex gap-1 p-1 rounded-xl bg-bg-card">
        {VPN_TIERS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              tg.hapticImpact('light');
              setTierId(t.id);
            }}
            className={cn(
              'flex-1 h-9 rounded-xl text-[12px] font-semibold transition-all',
              tierId === t.id
                ? 'bg-violet text-white shadow-fly-sm'
                : 'text-ink-muted'
            )}
          >
            {t.short}
          </button>
        ))}
      </div>

      {/* Tier facts */}
      <TierFacts tier={tier} />

      {/* Tariff list */}
      <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
        Все тарифы
      </p>
      <div className="space-y-3">
        {tier.plans.map((p) => (
          <PlanRow
            key={p.id}
            tier={tier}
            plan={p}
            onClick={() => {
              tg.hapticImpact('light');
              onPickPlan(tier, p);
            }}
          />
        ))}
      </div>

      {tier.lte_gb > 0 && (
        <div className="mt-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-bg-card border border-violet/20">
          <Info size={16} strokeWidth={2} className="text-violet shrink-0 mt-0.5" />
          <p className="text-[13px] text-ink-muted leading-snug">
            На все серверы — трафик без ограничений. Для LTE-сервера включено{' '}
            <span className="font-semibold text-ink">{tier.lte_gb} ГБ</span> в месяц.
          </p>
        </div>
      )}
    </div>
  );
}

function TierFacts({ tier }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-2 max-w-[280px] mx-auto">
      <FactCell
        icon={<Smartphone size={14} strokeWidth={2.2} />}
        label="Устройств"
        value={`${tier.devices} шт`}
      />
      <FactCell
        icon={<Wifi size={14} strokeWidth={2.2} />}
        label="LTE/мес"
        value={tier.lte_gb ? `${tier.lte_gb} ГБ` : '—'}
      />
    </div>
  );
}

function FactCell({ icon, label, value }) {
  return (
    <div className="rounded-xl bg-bg-card border border-line-card px-3 py-2.5 flex flex-col items-center text-center">
      <div className="flex items-center justify-center gap-1.5 text-ink-soft">
        <span className="text-violet">{icon}</span>
        <p className="text-[10px] font-semibold uppercase tracking-wider">{label}</p>
      </div>
      <p className="mt-0.5 text-[14px] font-bold text-ink tabular-nums leading-tight">{value}</p>
    </div>
  );
}

function PlanRow({ tier, plan, onClick }) {
  const popular = plan.id === '6m';
  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      onClick={onClick}
      className="relative w-full bg-bg-card rounded-xl p-4 text-left flex items-center gap-3"
    >
      {popular && (
        <span className="absolute -top-2 right-3 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-violet text-white">
          Популярный
        </span>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold text-ink leading-tight">{plan.label}</p>
        <div className="mt-1.5 flex items-center gap-3 text-[12px] text-ink-muted">
          <span>{tier.devices} устройств</span>
          <span>·</span>
          <span>{plan.months} мес</span>
        </div>
      </div>
      <div className="text-right shrink-0">
        <p className="text-[16px] font-bold text-ink leading-none">
          {plan.total.toLocaleString('ru')} ₽
        </p>
        <p className="text-[11px] text-ink-soft mt-1">{plan.perMonth} ₽/мес</p>
      </div>
      <ChevronRight size={16} strokeWidth={2} className="shrink-0 text-ink-soft" />
    </motion.button>
  );
}

/* ─── ПОДАРОК ─── */

function GiftTab({ tierId, setTierId, gifts, onPickPlan, onExtend }) {
  const tier = useMemo(() => VPN_TIERS.find((t) => t.id === tierId) || VPN_TIERS[0], [tierId]);

  return (
    <div className="px-5 pt-5 pb-10">
      <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">
        Подарить другу
      </h1>
      <p className="mt-1.5 text-[14px] text-ink-muted">Поделись свободой с близкими</p>

      <div className="mt-5 flex justify-center">
        <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-violet to-violet-deep flex items-center justify-center shadow-fly-md">
          <Gift size={36} strokeWidth={2} className="text-white" />
        </div>
      </div>

      {/* Tier switcher */}
      <div className="mt-6 flex gap-1 p-1 rounded-xl bg-bg-card">
        {VPN_TIERS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              tg.hapticImpact('light');
              setTierId(t.id);
            }}
            className={cn(
              'flex-1 h-9 rounded-xl text-[12px] font-semibold transition-all',
              tierId === t.id ? 'bg-violet text-white shadow-fly-sm' : 'text-ink-muted'
            )}
          >
            {t.short}
          </button>
        ))}
      </div>

      {/* Tier facts — те же два центрированных блока, как на /vpn и /vpn/plans */}
      <TierFacts tier={tier} />

      <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
        Выберите тариф
      </p>
      <div className="space-y-3">
        {/* Подарок — минимальный план от 3 месяцев (1m исключаем чтобы
            подарок ощущался ценнее, плюс это убирает кейс «подарил на месяц»). */}
        {tier.plans.filter((p) => p.id !== '1m').map((p) => (
          <PlanRow
            key={p.id}
            tier={tier}
            plan={p}
            onClick={() => onPickPlan(tier, p)}
          />
        ))}
      </div>

      {tier.lte_gb > 0 && (
        <div className="mt-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-bg-card border border-violet/20">
          <Info size={16} strokeWidth={2} className="text-violet shrink-0 mt-0.5" />
          <p className="text-[13px] text-ink-muted leading-snug">
            На все серверы — трафик без ограничений. Для LTE-сервера включено{' '}
            <span className="font-semibold text-ink">{tier.lte_gb} ГБ</span> в месяц.
          </p>
        </div>
      )}

      <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
        История подарков
      </p>

      {gifts.length === 0 ? (
        <div className="rounded-xl bg-bg-card p-6 text-center">
          <Gift size={28} strokeWidth={1.6} className="mx-auto mb-3 text-ink-soft" />
          <p className="text-[14px] text-ink-muted">
            Ты ещё никому не дарил подписку.
            <br />
            Самое время поделиться!
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {gifts.slice(0, 5).map((g) => (
            <GiftHistoryRow
              key={g.id || g.gift_hash}
              gift={g}
              onExtend={onExtend}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function GiftHistoryRow({ gift, onExtend }) {
  const navigate = useNavigate();
  const tier = VPN_TIERS.find((t) => t.id === gift.tier_id);
  const tierLabel = tier?.label || 'FLY VPN';
  const subtitle = [
    gift.plan_days ? `${gift.plan_days} дн.` : null,
    gift.price ? `${Number(gift.price).toLocaleString('ru-RU')} ₽` : null,
  ].filter(Boolean).join(' · ');
  const idLabel = (gift.gift_hash || gift.id || '').toString().slice(0, 6);
  const isActivated = gift.status === 'activated' || gift.status === 'active';
  const isPending = (gift.status || 'pending') === 'pending';
  const daysLeft = gift.recipient_days_left;
  const [copied, setCopied] = useState(false);

  const openDetail = () => {
    if (!gift.gift_hash) return;
    tg.hapticImpact('light');
    navigate(`/vpn/gifts/${encodeURIComponent(gift.gift_hash)}`);
  };

  const copyLink = () => {
    const link = gift.share_link
      || (gift.gift_hash ? `https://t.me/fafffffsdf_bot?start=${gift.gift_hash}` : null);
    if (!link) return;
    navigator.clipboard.writeText(link).then(() => {
      tg.hapticNotify('success');
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  };

  const shareLink = () => {
    const link = gift.share_link
      || (gift.gift_hash ? `https://t.me/fafffffsdf_bot?start=${gift.gift_hash}` : null);
    if (!link) return;
    const txt = encodeURIComponent(
      `Тебе подарок — Fly VPN (${tierLabel}, ${gift.plan_days ?? ''} дн.)\n${link}`,
    );
    tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${txt}`);
  };

  return (
    <div className="w-full rounded-xl bg-bg-card overflow-hidden">
      <button
        onClick={openDetail}
        className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5 transition-colors"
      >
        <div className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-violet flex items-center justify-center">
          <Gift size={18} strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-semibold text-ink truncate">
            {tierLabel}{idLabel ? ` · #${idLabel}` : ''}
          </p>
          <p className="text-[12px] text-ink-muted truncate">{subtitle || 'Подарок'}</p>
        </div>
        <GiftStatusBadge status={gift.status || 'pending'} />
        <ChevronRight size={16} strokeWidth={2.2} className="text-ink-soft shrink-0" />
      </button>

      {isActivated && (
        <div className="border-t border-line-card px-4 py-2.5 flex items-center justify-between gap-3">
          <p className="text-[12px] text-ink-muted">
            У получателя осталось{' '}
            <span className="text-ink font-semibold tabular-nums">
              {daysLeft != null ? `${daysLeft} дн.` : '—'}
            </span>
          </p>
          <button
            onClick={() => onExtend?.(gift)}
            className="shrink-0 inline-flex items-center gap-1 h-8 px-3 rounded-full bg-violet text-white text-[12px] font-semibold active:bg-violet-deep"
          >
            <Plus size={13} strokeWidth={2.4} />
            Продлить
          </button>
        </div>
      )}

      {isPending && (
        <div className="border-t border-line-card px-4 py-2.5">
          <p className="text-[12px] text-ink-soft mb-2">
            Подарок не активирован — отправьте ссылку получателю
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={copyLink}
              className="h-9 rounded-full bg-bg-elev border border-line-card text-ink text-[12px] font-semibold active:bg-violet/5 inline-flex items-center justify-center gap-1.5"
            >
              {copied ? <Check size={13} strokeWidth={2.4} className="text-success" /> : <Copy size={13} strokeWidth={2.2} />}
              {copied ? 'Скопировано' : 'Скопировать'}
            </button>
            <button
              onClick={shareLink}
              className="h-9 rounded-full bg-violet text-white text-[12px] font-semibold active:bg-violet-deep inline-flex items-center justify-center gap-1.5"
            >
              <Send size={13} strokeWidth={2.4} />
              Переслать
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function GiftStatusBadge({ status }) {
  const cfg = {
    active: { label: 'Активирован', bg: 'bg-success/10', text: 'text-success' },
    activated: { label: 'Активирован', bg: 'bg-success/10', text: 'text-success' },
    pending: { label: 'Ожидает', bg: 'bg-warning/10', text: 'text-warning' },
    expired: { label: 'Истёк', bg: 'bg-error/10', text: 'text-error' },
  };
  const c = cfg[status] || cfg.pending;
  return (
    <span
      className={cn(
        'text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full shrink-0',
        c.bg,
        c.text
      )}
    >
      {c.label}
    </span>
  );
}

/* ─── SUB SCREENS ─── */

function DevicesScreen({ devices, max, onDisconnect }) {
  return (
    <div className="px-5 pt-5 pb-10">
      <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">Устройства</h1>
      <p className="mt-1.5 text-[14px] text-ink-muted">
        {devices.length} из {max}
      </p>
      <ProgressBar value={max ? devices.length / max : 0} className="mt-3" />

      {devices.length === 0 ? (
        <div className="mt-6 rounded-xl bg-bg-card p-6 text-center">
          <Smartphone size={28} strokeWidth={1.6} className="mx-auto mb-3 text-ink-soft" />
          <p className="text-[14px] text-ink-muted">
            Пока ни одно устройство не подключено
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-2">
          {devices.map((d) => {
            const lastSeenStr = formatVpnDeviceLastSeen(d.last_seen_at);
            return (
            <div
              key={d.hwid || d.id}
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-bg-card"
            >
              <div className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-violet flex items-center justify-center">
                <Smartphone size={18} strokeWidth={2} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-semibold text-ink truncate">
                  {vpnDeviceTitle(d)}
                </p>
                <p className="text-[12px] text-ink-muted truncate">
                  {vpnDeviceSubtitle(d, lastSeenStr)}
                </p>
              </div>
              <button
                onClick={() => onDisconnect(d.hwid || d.id)}
                className="shrink-0 h-8 px-3 rounded-full bg-error/10 text-error text-[12px] font-semibold"
              >
                Отключить
              </button>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─── SHEETS ─── */

function TrialSheet({ busy, error, onActivate }) {
  return (
    <div className="pt-2 pb-2">
      <div className="flex items-center gap-2 mb-2">
        <Sparkles size={20} strokeWidth={2} className="text-violet" />
        <h2 className="text-h2 text-ink">Пробная подписка</h2>
      </div>
      <p className="text-[14px] text-ink-muted leading-snug">
        Бесплатные 3 дня с полным доступом ко всем функциям FLY VPN. Без карты,
        без ограничений по скорости.
      </p>

      <div className="mt-5 rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
        <SheetRow label="Срок" value="3 дня" />
        <SheetRow label="Устройств" value="1" />
        <SheetRow label="Стоимость" value="0 ₽" highlight />
      </div>

      {error && (
        <p className="mt-3 text-[12px] text-error text-center">{error}</p>
      )}

      <div className="h-[80px]" />
      <MainButton
        portal={false}
        text={busy ? 'Активируем…' : 'Активировать пробную'}
        onClick={onActivate}
        loading={busy}
        disabled={busy}
      />
    </div>
  );
}


function SheetRow({ label, value, highlight }) {
  return (
    <div className="px-4 py-3 flex items-center justify-between">
      <span className="text-[13px] text-ink-muted">{label}</span>
      <span
        className={cn(
          'text-[14px] font-semibold',
          highlight ? 'text-violet' : 'text-ink'
        )}
      >
        {value}
      </span>
    </div>
  );
}

const GIFT_PAY_METHODS = [
  { id: 'balance', icon: Wallet, label: 'С баланса', sub: 'Без комиссии · мгновенно' },
  { id: 'card', icon: CreditCard, label: 'Картой', sub: 'Visa · Mastercard · МИР' },
  { id: 'sbp', icon: Zap, label: 'СБП', sub: 'Комиссия +10%' },
  { id: 'crypto', icon: Bitcoin, label: 'Криптовалюта', sub: 'Комиссия +10%' },
  { id: 'foreign', icon: Globe, label: 'Зарубежная карта', sub: 'Комиссия +10%' },
];

function GiftConfirmSheet({
  tier,
  plan,
  balance,
  enoughBalance,
  busy,
  error,
  paymentUrl,
  onConfirm,
  onTopup,
}) {
  const [recipient, setRecipient] = useState('');
  const [message, setMessage] = useState('');
  const [method, setMethod] = useState('balance');
  const handle = recipient.trim().replace(/^@+/, '');
  const validHandle = handle.length >= 3;

  const totalRub = applySurchargeDisplay(plan.total, method);
  const balanceOk = method !== 'balance' || enoughBalance;
  const canSend = validHandle && balanceOk && !busy;

  return (
    <div className="pt-2 pb-2">
      <h2 className="text-[20px] font-bold text-ink leading-tight tracking-tight">
        Подарить подписку
      </h2>
      <p className="mt-1 text-[14px] text-ink-muted">
        {tier.label} · {plan.label}
      </p>

      <div className="mt-5 rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
        <div className="px-4 py-3.5 flex items-center justify-between">
          <p className="text-[13px] text-ink-muted">Тариф</p>
          <p className="text-[14px] font-semibold text-ink">{tier.label}</p>
        </div>
        <div className="px-4 py-3.5 flex items-center justify-between">
          <p className="text-[13px] text-ink-muted">Срок</p>
          <p className="text-[14px] font-semibold text-ink">{plan.label}</p>
        </div>
        <div className="px-4 py-3.5 flex items-center justify-between">
          <p className="text-[13px] text-ink-muted">Устройств</p>
          <p className="text-[14px] font-semibold text-ink">{tier.devices}</p>
        </div>
        {method === 'balance' && (
          <div className="px-4 py-3.5 flex items-center justify-between">
            <p className="text-[13px] text-ink-muted">Баланс</p>
            <p className="text-[14px] font-semibold text-ink tabular-nums">
              {Math.round(balance).toLocaleString('ru-RU')} ₽
            </p>
          </div>
        )}
        <div className="px-4 py-3.5 flex items-center justify-between">
          <p className="text-[13px] text-ink-muted">К оплате</p>
          <p className="text-[14px] font-bold text-violet tabular-nums">
            {totalRub.toLocaleString('ru-RU')} ₽
          </p>
        </div>
      </div>

      {/* Recipient @username */}
      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Telegram-аккаунт получателя
      </p>
      <div className="flex items-center gap-2 px-4 h-[56px] rounded-xl bg-bg-card border border-line-card focus-within:border-violet transition-colors">
        <span className="text-ink-soft text-[18px] font-semibold">@</span>
        <input
          type="text"
          inputMode="text"
          autoCapitalize="none"
          autoCorrect="off"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="username"
          className="flex-1 bg-transparent outline-none text-[16px] font-medium text-ink placeholder:text-ink-soft"
        />
      </div>
      <PickRecipientButton
        service="vpn"
        url="https://t.me/ullubiewbot"
        text="Дарю тебе Fly VPN"
      />
      <div className="mt-2 flex items-start gap-2 px-3 py-2.5 rounded-xl bg-warning/10 border border-warning/20">
        <Info size={14} strokeWidth={2.2} className="text-warning mt-0.5 shrink-0" />
        <p className="text-[12px] text-ink-muted leading-snug">
          <span className="text-ink font-semibold">Важно:</span> пользователь, которому вы хотите подарить подписку, должен зайти в miniapp.
        </p>
      </div>

      {/* Optional message */}
      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Сообщение (необязательно)
      </p>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value.slice(0, 120))}
        rows={2}
        placeholder="С Днём Рождения!"
        className="w-full px-4 py-3 rounded-xl bg-bg-card border border-line-card focus:border-violet focus:outline-none text-[14px] text-ink placeholder:text-ink-soft resize-none transition-colors"
      />
      <p className="mt-1 text-right text-[11px] text-ink-soft tabular-nums">{message.length} / 120</p>

      {/* Payment method picker */}
      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Откуда списать
      </p>
      <div className="space-y-2">
        {GIFT_PAY_METHODS.map((m) => {
          const Icon = m.icon;
          const selected = method === m.id;
          const disabled = m.id === 'balance' && !enoughBalance;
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
                'w-full flex items-center gap-4 p-3.5 rounded-xl transition-all',
                selected ? 'bg-violet/10 border border-violet' : 'bg-bg-card border border-line-card',
                disabled && 'opacity-50',
              )}
            >
              <span
                className={cn(
                  'w-10 h-10 rounded-xl grid place-items-center shrink-0',
                  selected ? 'bg-violet text-white' : 'bg-violet/10 text-violet',
                )}
              >
                <Icon size={18} strokeWidth={2} />
              </span>
              <div className="flex-1 text-left min-w-0">
                <p className="text-[14px] font-semibold text-ink">{m.label}</p>
                <p className="text-[12px] text-ink-muted mt-0.5">
                  {m.id === 'balance' && !enoughBalance ? 'Недостаточно средств' : m.sub}
                </p>
              </div>
              <span
                className={cn(
                  'shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center',
                  selected ? 'border-violet bg-violet' : 'border-line-card',
                )}
              >
                {selected && <Check size={11} strokeWidth={3} className="text-white" />}
              </span>
            </motion.button>
          );
        })}
      </div>

      {error && (
        <div className="mt-3 px-3 py-2.5 rounded-xl bg-error/10 text-error text-[13px]">
          {error}
        </div>
      )}

      {method === 'balance' && !enoughBalance && (
        <button
          onClick={onTopup}
          className="mt-3 w-full h-12 rounded-xl bg-bg-card border border-violet/30 text-violet text-[14px] font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Plus size={16} strokeWidth={2.4} />
          Пополнить баланс
        </button>
      )}

      <AutoRenewNotice method={method} />

      {paymentUrl && busy && <PaymentOpenLink url={paymentUrl} compact />}

      <div className="h-[80px]" />
      <MainButton
        portal={false}
        text={
          busy
            ? (method === 'balance' ? 'Отправка…' : 'Ждём оплату…')
            : !validHandle
              ? 'Введите username'
              : method === 'balance'
                ? `Подарить · ${totalRub.toLocaleString('ru-RU')} ₽`
                : `Оплатить · ${totalRub.toLocaleString('ru-RU')} ₽`
        }
        onClick={() => {
          const prepared = preparePaymentWindow();
          onConfirm({
            recipientUsername: handle,
            message: message.trim(),
            paymentMethod: method,
            preparedWindow: prepared,
          });
        }}
        loading={busy}
        disabled={!canSend}
      />
    </div>
  );
}

function GiftResultSheet({ result, linkCopied, onCopy, onShare, onClose }) {
  const gift = result?.gift;
  const tierLabel = VPN_TIERS.find((t) => t.id === gift?.tier_id)?.label || 'VPN';
  const delivered = !!result?.delivered;
  const recipientUname = result?.recipient_username;

  return (
    <div className="pt-2 pb-2">
      <div className="flex flex-col items-center text-center">
        <span className="w-16 h-16 rounded-full bg-success/15 text-success grid place-items-center">
          <Check size={32} strokeWidth={2.4} />
        </span>
        <h2 className="mt-4 text-[20px] font-bold text-ink leading-tight tracking-tight">
          {delivered ? 'Подарок отправлен' : 'Подарок готов'}
        </h2>
        <p className="mt-1.5 text-[14px] text-ink-muted max-w-[280px]">
          {delivered
            ? `@${recipientUname} получит уведомление в Telegram с кнопкой активации`
            : recipientUname
              ? `@${recipientUname} ещё не запускал бота — отправьте ссылку вручную`
              : 'Отправь ссылку другу — он активирует подписку одним тапом'}
        </p>
      </div>

      <div className="mt-5 rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
        <div className="px-4 py-3.5 flex items-center justify-between">
          <p className="text-[13px] text-ink-muted">Тариф</p>
          <p className="text-[14px] font-semibold text-ink">
            {tierLabel} · {gift?.plan_days} дн.
          </p>
        </div>
        <div className="px-4 py-3.5 flex items-center justify-between">
          <p className="text-[13px] text-ink-muted">Стоимость</p>
          <p className="text-[14px] font-bold text-violet tabular-nums">
            {gift?.price} ₽
          </p>
        </div>
      </div>

      {/* Show share link only when bot couldn't deliver (recipient not in DB) */}
      {!delivered && (
        <>
          <div className="mt-3 rounded-xl bg-bg p-3 border border-line-card">
            <p className="text-[11px] uppercase tracking-wide text-ink-soft mb-1.5">
              Ссылка-подарок
            </p>
            <p className="text-[12px] font-mono text-ink break-all leading-snug">
              {result?.share_link}
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              onClick={onCopy}
              className="h-12 rounded-xl bg-bg-card border border-line-card text-ink text-[14px] font-semibold inline-flex items-center justify-center gap-1.5"
            >
              {linkCopied ? (
                <>
                  <Check size={16} strokeWidth={2.4} className="text-success" />
                  Скопировано
                </>
              ) : (
                <>
                  <Copy size={16} strokeWidth={2.2} />
                  Копировать
                </>
              )}
            </button>
            <button
              onClick={onShare}
              className="h-12 rounded-xl bg-violet text-white text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 shadow-fly-sm"
            >
              <Send size={16} strokeWidth={2.2} />
              Поделиться
            </button>
          </div>
        </>
      )}

      <div className="h-[80px]" />
      <MainButton portal={false} text="Готово" onClick={onClose} />
    </div>
  );
}

function GiftExtendSheet({ gift, balance, busy, error, done, onSubmit, onClose, onTopup }) {
  // Стартовые выборы — изначально берём тариф/срок исходного подарка.
  // Если подарок был 1m (исторические данные), стартуем с 3m т.к. extend min = 3m.
  const initialTier = VPN_TIERS.find((t) => t.id === gift.tier_id) || VPN_TIERS[0];
  const initialPlanId = gift.plan_id && gift.plan_id !== '1m' ? gift.plan_id : '3m';
  const [tierId, setTierId] = useState(initialTier.id);
  const [planId, setPlanId] = useState(initialPlanId);
  const [method, setMethod] = useState('balance');

  const tier = useMemo(() => VPN_TIERS.find((t) => t.id === tierId) || VPN_TIERS[0], [tierId]);
  const plansSelectable = useMemo(
    () => (tier.plans || []).filter((p) => p.id !== '1m'),
    [tier],
  );
  const plan = plansSelectable.find((p) => p.id === planId) || plansSelectable[0];
  const total = plan?.total || 0;
  const enoughBalance = balance >= total;
  const canSubmit = !busy && plan && (method !== 'balance' || enoughBalance);

  if (done) {
    return (
      <div className="pt-1 pb-2">
        <div className="flex flex-col items-center text-center">
          <span className="w-14 h-14 rounded-full bg-success/15 text-success grid place-items-center">
            <Check size={26} strokeWidth={2.4} />
          </span>
          <h2 className="mt-3 text-[20px] font-bold text-ink">Подписка продлена</h2>
          <p className="mt-1 text-[13px] text-ink-muted leading-snug max-w-[280px]">
            Добавили <b className="text-ink">{done.days_added} дней</b> к подписке получателя.
            Он получит уведомление в боте.
          </p>
        </div>
        <button
          onClick={onClose}
          className="mt-5 w-full h-12 rounded-full bg-violet text-white font-semibold active:bg-violet-deep"
        >
          Готово
        </button>
      </div>
    );
  }

  return (
    <div className="pt-1 pb-2">
      <h2 className="text-[18px] font-bold text-ink">Продлить подарок</h2>
      <p className="text-[12px] text-ink-muted mt-0.5">
        Подписка #{(gift.gift_hash || '').slice(0, 6)} ·{' '}
        {gift.recipient_days_left != null
          ? `осталось ${gift.recipient_days_left} дн.`
          : 'у получателя'}
      </p>

      {/* Tier */}
      <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Тариф
      </p>
      <div className="flex gap-1 p-1 rounded-xl bg-bg-card">
        {VPN_TIERS.map((t) => (
          <button
            key={t.id}
            onClick={() => { tg.hapticImpact('light'); setTierId(t.id); }}
            className={cn(
              'flex-1 h-9 rounded-xl text-[12px] font-semibold transition-all',
              tierId === t.id ? 'bg-violet text-white shadow-fly-sm' : 'text-ink-muted',
            )}
          >
            {t.short}
          </button>
        ))}
      </div>

      {/* Plan */}
      <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Срок
      </p>
      <div className="grid grid-cols-3 gap-2">
        {plansSelectable.map((p) => (
          <button
            key={p.id}
            onClick={() => { tg.hapticImpact('light'); setPlanId(p.id); }}
            className={cn(
              'rounded-xl border px-2 py-2.5 text-center transition',
              planId === p.id
                ? 'border-violet bg-violet/10 text-ink'
                : 'border-line-card bg-bg-card text-ink-muted',
            )}
          >
            <p className="text-[13px] font-bold text-ink">{p.months} мес</p>
            <p className="text-[11px] text-ink-muted tabular-nums">
              {p.total.toLocaleString('ru-RU')} ₽
            </p>
          </button>
        ))}
      </div>

      {/* Payment method — пока только с баланса (карта/СБП через Lava не
          подключены к extend-flow, см. backend GiftExtendIn). */}
      <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Способ оплаты
      </p>
      <div className="rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
        {[
          { key: 'balance', label: 'С баланса', sub: `Доступно: ${Math.round(balance).toLocaleString('ru-RU')} ₽` },
        ].map((m) => {
          const isSel = method === m.key;
          const disabled = m.key === 'balance' && !enoughBalance;
          return (
            <button
              key={m.key}
              onClick={() => { tg.hapticImpact('light'); setMethod(m.key); }}
              disabled={disabled}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5 disabled:opacity-50',
                isSel ? 'bg-violet/5' : '',
              )}
            >
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-semibold text-ink">{m.label}</p>
                <p className="text-[11px] text-ink-muted truncate">
                  {m.sub}
                  {disabled && <span className="text-error ml-1">· недостаточно</span>}
                </p>
              </div>
              <div className={cn(
                'shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center',
                isSel ? 'bg-violet border-violet' : 'border-line-divider bg-bg',
              )}>
                {isSel && <Check size={11} strokeWidth={3} className="text-white" />}
              </div>
            </button>
          );
        })}
      </div>

      {!enoughBalance && method === 'balance' && (
        <button
          onClick={onTopup}
          className="mt-2 w-full h-10 rounded-xl bg-bg-card border border-violet/30 text-violet text-[13px] font-semibold"
        >
          Пополнить баланс
        </button>
      )}

      <AutoRenewNotice method={method} />


      {error && (
        <div className="mt-3 rounded-md bg-error/10 border border-error/25 text-error px-3 py-2.5 text-[12px]">
          {error}
        </div>
      )}

      <button
        onClick={() => onSubmit({ tierId, planId, method })}
        disabled={!canSubmit}
        className={cn(
          'mt-4 w-full h-12 rounded-full font-semibold transition disabled:opacity-50',
          'bg-violet text-white active:bg-violet-deep',
        )}
      >
        {busy ? 'Продление…' : `Продлить · ${total.toLocaleString('ru-RU')} ₽`}
      </button>
    </div>
  );
}

export default Vpn;
