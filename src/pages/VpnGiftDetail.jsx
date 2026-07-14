import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Gift,
  Calendar,
  Gauge,
  Plus,
  Copy,
  Send,
  Check,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { ProgressBar } from '../components/ui/ProgressBar';
import { FadeSwap } from '../components/ui/FadeSwap';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { goBack } from '../lib/nav';
import {
  getVpnGiftDetail,
  extendVpnGift,
  buyVpnGiftTraffic,
  getVpnBalance,
} from '../api';
import { VPN_TIERS } from '../data/vpnPlans';

function VpnGiftDetail() {
  const navigate = useNavigate();
  const { giftHash } = useParams();

  const [data, setData] = useState(null);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [extendOpen, setExtendOpen] = useState(false);
  const [trafficOpen, setTrafficOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [copied, setCopied] = useState(false);

  const load = async () => {
    try {
      const [d, b] = await Promise.all([
        getVpnGiftDetail(giftHash),
        getVpnBalance().catch(() => ({ balance: 0 })),
      ]);
      setData(d);
      setBalance(b?.balance || 0);
    } catch (e) {
      setErr(e.message || 'Не удалось загрузить подарок');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [giftHash]);

  const showToast = (text) => {
    setToast(text);
    setTimeout(() => setToast(''), 2200);
  };

  const tier = VPN_TIERS.find((t) => t.id === data?.tier_id);
  const tierLabel = data?.tier_label || tier?.label || 'FLY VPN';
  const isActivated = (data?.status || 'pending') === 'activated';
  const isPending = (data?.status || 'pending') === 'pending';

  const copyLink = () => {
    if (!data?.share_link) return;
    navigator.clipboard.writeText(data.share_link).then(() => {
      tg.hapticNotify('success');
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  };

  const shareLink = () => {
    if (!data?.share_link) return;
    const txt = encodeURIComponent(
      `Тебе подарок — Fly VPN (${tierLabel}, ${data.plan_days ?? ''} дн.)\n${data.share_link}`,
    );
    tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(data.share_link)}&text=${txt}`);
  };

  const traffic = data?.traffic;
  const trafficPct = traffic
    ? Math.max(0, Math.min(1, traffic.remaining_gb / Math.max(traffic.limit_gb, 0.0001)))
    : 0;

  return (
    <>
      <Screen contentClassName="pb-cta-screen">
        <PageHeader
          onBack={() => goBack(navigate, '/vpn')}
          onSupport
        />

        <div className="px-safe pt-2 pb-8">
          <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">
            Подарок
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            {tierLabel}
            {data?.plan_days ? ` · ${data.plan_days} дн.` : ''}
            {data?.gift_hash ? ` · #${data.gift_hash.slice(0, 6)}` : ''}
          </p>

          <FadeSwap swapKey={loading ? 'loading' : err ? 'err' : 'ready'}>
            {loading ? (
              <div className="mt-5 rounded-xl bg-bg-card p-8 text-center">
                <p className="text-[14px] text-ink-muted">Загружаем…</p>
              </div>
            ) : err ? (
              <div className="mt-5 px-3 py-2.5 rounded-xl bg-error/10 text-error text-[13px]">
                {err}
              </div>
            ) : (
              <>
                {/* Status / activated user */}
                <div className="mt-5 rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
                  <div className="px-4 py-3.5 flex items-center justify-between">
                    <p className="text-[13px] text-ink-muted">Статус</p>
                    <StatusPill status={data.status} />
                  </div>
                  <div className="px-4 py-3.5 flex items-center justify-between">
                    <p className="text-[13px] text-ink-muted">Устройств</p>
                    <p className="text-[14px] font-semibold text-ink">
                      {data.devices_max ?? tier?.devices ?? '—'}
                    </p>
                  </div>
                  <div className="px-4 py-3.5 flex items-center justify-between">
                    <p className="text-[13px] text-ink-muted">Стоимость</p>
                    <p className="text-[14px] font-semibold text-ink tabular-nums">
                      {Number(data.price || 0).toLocaleString('ru-RU')} ₽
                    </p>
                  </div>
                </div>

                {/* Subscription stats */}
                {isActivated && (
                  <motion.div className="mt-5 relative">
                    <div
                      className="relative rounded-[24px] overflow-hidden text-white px-5 py-5"
                      style={{
                        background:
                          'linear-gradient(135deg, rgba(109,75,255,0.95) 0%, rgba(76,40,196,0.92) 100%)',
                        boxShadow:
                          'inset 0 1px 0 rgba(255,255,255,0.45), 0 24px 64px rgba(80,48,200,0.32)',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span className="shrink-0 w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md grid place-items-center border border-white/30">
                          <Calendar size={22} strokeWidth={2.2} />
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-widest">
                            <Sparkles size={11} strokeWidth={2.5} />
                            Подписка
                          </p>
                          <p className="text-[12px] text-white/80 mt-1.5">
                            У получателя осталось
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-baseline gap-1.5">
                        <span className="text-[40px] font-bold tracking-tight leading-none tabular-nums">
                          {data.recipient_days_left ?? 0}
                        </span>
                        <span className="text-[16px] font-semibold text-white/85">дн.</span>
                      </div>
                      {data.recipient_expires_at && (
                        <p className="mt-1 text-[12.5px] text-white/75">
                          до {new Date(data.recipient_expires_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* Traffic stats */}
                {isActivated && traffic && (
                  <div className="mt-4 rounded-xl bg-bg-card border border-line-card p-4">
                    <div className="flex items-center gap-3">
                      <span className="shrink-0 w-10 h-10 rounded-xl bg-violet/10 text-violet grid place-items-center">
                        <Gauge size={18} strokeWidth={2} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] text-ink-muted">LTE-трафик</p>
                        <p className="text-[15px] font-bold text-ink tabular-nums">
                          {traffic.remaining_gb.toFixed(1)} / {traffic.limit_gb.toFixed(0)} ГБ
                        </p>
                      </div>
                    </div>
                    <ProgressBar value={trafficPct} tone="success" className="mt-3" />
                    <div className="mt-2 flex items-center justify-between text-[11.5px] text-ink-soft">
                      <span>Использовано: {traffic.used_gb.toFixed(1)} ГБ</span>
                      <span>
                        {traffic.free_monthly_gb.toFixed(0)} бесплатно
                        {traffic.extra_gb > 0
                          ? ` + ${traffic.extra_gb.toFixed(0)} докуплено`
                          : ''}
                      </span>
                    </div>
                  </div>
                )}

                {/* Pending — share buttons */}
                {isPending && (
                  <div className="mt-5 rounded-xl bg-bg-card border border-line-card p-4">
                    <p className="text-[12px] text-ink-soft mb-1">Ссылка-подарок</p>
                    <p className="text-[12px] font-mono text-ink break-all leading-snug mb-3">
                      {data.share_link}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={copyLink}
                        className="h-11 rounded-xl bg-bg-elev border border-line-card text-ink text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        {copied
                          ? <Check size={14} strokeWidth={2.4} className="text-success" />
                          : <Copy size={14} strokeWidth={2.2} />}
                        {copied ? 'Скопировано' : 'Скопировать'}
                      </button>
                      <button
                        onClick={shareLink}
                        className="h-11 rounded-xl bg-violet text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <Send size={14} strokeWidth={2.4} />
                        Переслать
                      </button>
                    </div>
                  </div>
                )}

                {/* Actions: extend / buy GB (only for activated) */}
                {isActivated && (
                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => { tg.hapticImpact('light'); setExtendOpen(true); }}
                      className="h-14 rounded-xl bg-violet text-white text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 shadow-fly-sm active:bg-violet-deep"
                    >
                      <RefreshCw size={16} strokeWidth={2.4} />
                      Продлить
                    </button>
                    <button
                      onClick={() => { tg.hapticImpact('light'); setTrafficOpen(true); }}
                      className="h-14 rounded-xl bg-bg-card border border-violet/30 text-violet text-[14px] font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Plus size={16} strokeWidth={2.4} />
                      Докупить ГБ
                    </button>
                  </div>
                )}
              </>
            )}
          </FadeSwap>
        </div>
      </Screen>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed left-1/2 -translate-x-1/2 bottom-[120px] z-40 px-4 py-2.5 rounded-full bg-success text-white text-[13.5px] font-semibold shadow-fly-md inline-flex items-center gap-1.5"
          >
            <Check size={16} strokeWidth={2.4} />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <Sheet open={extendOpen} onClose={() => setExtendOpen(false)}>
        {data && (
          <ExtendSheet
            gift={data}
            balance={balance}
            onDone={(daysAdded) => {
              setExtendOpen(false);
              showToast(`+${daysAdded} дн. добавлено`);
              load();
            }}
            onTopup={() => {
              setExtendOpen(false);
              navigate('/vpn/topup');
            }}
          />
        )}
      </Sheet>

      <Sheet open={trafficOpen} onClose={() => setTrafficOpen(false)}>
        {data && (
          <TrafficBuySheet
            gift={data}
            balance={balance}
            onDone={(gb) => {
              setTrafficOpen(false);
              showToast(`+${gb} ГБ добавлено`);
              load();
            }}
            onTopup={() => {
              setTrafficOpen(false);
              navigate('/vpn/topup');
            }}
          />
        )}
      </Sheet>
    </>
  );
}

function StatusPill({ status }) {
  const cfg = {
    activated: { label: 'Активирован', bg: 'bg-success/10', text: 'text-success' },
    active: { label: 'Активирован', bg: 'bg-success/10', text: 'text-success' },
    pending: { label: 'Ожидает', bg: 'bg-warning/10', text: 'text-warning' },
    expired: { label: 'Истёк', bg: 'bg-error/10', text: 'text-error' },
  };
  const c = cfg[status] || cfg.pending;
  return (
    <span className={cn('text-[11px] font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full', c.bg, c.text)}>
      {c.label}
    </span>
  );
}

function ExtendSheet({ gift, balance, onDone, onTopup }) {
  const initialTier = VPN_TIERS.find((t) => t.id === gift.tier_id) || VPN_TIERS[0];
  const initialPlanId = gift.plan_id && gift.plan_id !== '1m' ? gift.plan_id : '3m';
  const [tierId, setTierId] = useState(initialTier.id);
  const [planId, setPlanId] = useState(initialPlanId);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const tier = VPN_TIERS.find((t) => t.id === tierId) || VPN_TIERS[0];
  const plans = (tier.plans || []).filter((p) => p.id !== '1m');
  const plan = plans.find((p) => p.id === planId) || plans[0];
  const total = plan?.total || 0;
  const enough = balance >= total;

  const submit = async () => {
    if (!plan || busy || !enough) return;
    tg.hapticImpact('medium');
    setBusy(true);
    setErr('');
    try {
      const r = await extendVpnGift(gift.gift_hash, {
        tier_id: tier.id,
        plan_id: plan.id,
        payment_method: 'balance',
      });
      tg.hapticNotify('success');
      onDone?.(r?.days_added || 0);
    } catch (e) {
      tg.hapticNotify('error');
      setErr(e?.message || 'Не удалось продлить');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pt-1 pb-2">
      <h2 className="text-[18px] font-bold text-ink">Продлить подарок</h2>
      <p className="text-[12px] text-ink-muted mt-0.5">
        Подписка #{(gift.gift_hash || '').slice(0, 6)}
        {gift.recipient_days_left != null ? ` · осталось ${gift.recipient_days_left} дн.` : ''}
      </p>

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

      <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Срок
      </p>
      <div className="grid grid-cols-3 gap-2">
        {plans.map((p) => (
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

      <div className="mt-4 rounded-xl bg-bg-card border border-line-card px-4 py-3 flex items-center justify-between">
        <div>
          <p className="text-[13px] text-ink-muted">С баланса</p>
          <p className="text-[12px] text-ink-soft tabular-nums">
            Доступно: {Math.round(balance).toLocaleString('ru-RU')} ₽
            {!enough && <span className="text-error ml-1">· недостаточно</span>}
          </p>
        </div>
        <p className="text-[14px] font-bold text-violet tabular-nums">
          {total.toLocaleString('ru-RU')} ₽
        </p>
      </div>

      {err && (
        <div className="mt-3 px-3 py-2.5 rounded-xl bg-error/10 text-error text-[13px]">
          {err}
        </div>
      )}

      {!enough && (
        <button
          onClick={onTopup}
          className="mt-3 w-full h-12 rounded-xl bg-bg-card border border-violet/30 text-violet text-[14px] font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Plus size={16} strokeWidth={2.4} />
          Пополнить баланс
        </button>
      )}

      <button
        onClick={submit}
        disabled={!enough || busy}
        className={cn(
          'mt-4 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors',
          enough && !busy
            ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep'
            : 'bg-bg-card text-ink-soft border border-line-card',
        )}
      >
        {busy ? 'Продлеваем…' : `Продлить · ${total.toLocaleString('ru-RU')} ₽`}
      </button>
    </div>
  );
}

function TrafficBuySheet({ gift, balance, onDone, onTopup }) {
  const packages = gift?.traffic_packages || [];
  const [selectedGb, setSelectedGb] = useState(
    packages.length ? packages[Math.min(1, packages.length - 1)].gb : null,
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const pkg = packages.find((p) => p.gb === selectedGb) || null;
  const total = pkg?.price || 0;
  const enough = balance >= total;

  const submit = async () => {
    if (!pkg || busy || !enough) return;
    tg.hapticImpact('medium');
    setBusy(true);
    setErr('');
    try {
      await buyVpnGiftTraffic(gift.gift_hash, pkg.gb);
      tg.hapticNotify('success');
      onDone?.(pkg.gb);
    } catch (e) {
      tg.hapticNotify('error');
      setErr(e?.message || 'Не удалось докупить ГБ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pt-1 pb-2">
      <h2 className="text-[18px] font-bold text-ink">Докупить ГБ получателю</h2>
      <p className="text-[12px] text-ink-muted mt-0.5">
        Подписка #{(gift.gift_hash || '').slice(0, 6)}
      </p>

      {packages.length === 0 ? (
        <p className="mt-5 text-[13px] text-ink-muted text-center">
          Пакеты ГБ временно недоступны
        </p>
      ) : (
        <>
          <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
            Сколько ГБ докупить
          </p>
          <div className="grid grid-cols-3 gap-2">
            {packages.map((p) => {
              const isSel = selectedGb === p.gb;
              const per = +(p.price / p.gb).toFixed(1);
              return (
                <button
                  key={p.gb}
                  onClick={() => { tg.hapticSelection(); setSelectedGb(p.gb); }}
                  className={cn(
                    'rounded-xl p-3 text-left transition bg-bg-card',
                    isSel ? 'ring-2 ring-violet shadow-fly-sm' : 'ring-1 ring-line-card',
                  )}
                >
                  <div className="flex items-baseline gap-0.5">
                    <span className={cn(
                      'text-[20px] font-bold leading-none tabular-nums',
                      isSel ? 'text-violet' : 'text-ink',
                    )}>
                      {p.gb}
                    </span>
                    <span className="text-[11px] font-semibold text-ink-soft">ГБ</span>
                  </div>
                  <p className="mt-1.5 text-[13px] font-bold text-ink tabular-nums">
                    {p.price.toLocaleString('ru-RU')} ₽
                  </p>
                  <p className="text-[10.5px] text-ink-soft mt-0.5 tabular-nums">
                    {per} ₽/ГБ
                  </p>
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-xl bg-bg-card border border-line-card px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-[13px] text-ink-muted">С баланса</p>
              <p className="text-[12px] text-ink-soft tabular-nums">
                Доступно: {Math.round(balance).toLocaleString('ru-RU')} ₽
                {!enough && <span className="text-error ml-1">· недостаточно</span>}
              </p>
            </div>
            <p className="text-[14px] font-bold text-violet tabular-nums">
              {total.toLocaleString('ru-RU')} ₽
            </p>
          </div>

          {err && (
            <div className="mt-3 px-3 py-2.5 rounded-xl bg-error/10 text-error text-[13px]">
              {err}
            </div>
          )}

          {!enough && (
            <button
              onClick={onTopup}
              className="mt-3 w-full h-12 rounded-xl bg-bg-card border border-violet/30 text-violet text-[14px] font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus size={16} strokeWidth={2.4} />
              Пополнить баланс
            </button>
          )}

          <button
            onClick={submit}
            disabled={!pkg || !enough || busy}
            className={cn(
              'mt-4 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors',
              pkg && enough && !busy
                ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep'
                : 'bg-bg-card text-ink-soft border border-line-card',
            )}
          >
            {busy
              ? 'Зачисляем…'
              : pkg
                ? `Докупить ${pkg.gb} ГБ · ${total.toLocaleString('ru-RU')} ₽`
                : 'Выбери пакет'}
          </button>
        </>
      )}
    </div>
  );
}

export default VpnGiftDetail;
