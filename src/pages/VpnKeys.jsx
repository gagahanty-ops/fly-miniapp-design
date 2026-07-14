import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  Key,
  Settings,
  Copy,
  Check,
  RefreshCw,
  Smartphone,
  ChevronRight,
  X,
  Eye,
  EyeOff,
  Sparkles,
  Download,
  Share2,
  ShieldCheck,
  Plus,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { ProgressBar } from '../components/ui/ProgressBar';
import { FadeSwap } from '../components/ui/FadeSwap';
import { Badge } from '../components/ui/Badge';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { CancelAutoRenewFlow } from '../components/sheets/CancelAutoRenewFlow';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import {
  getVpnSubscription,
  getVpnDevices,
  deleteVpnDevice,
  setVpnAutoRenew,
  getVpnTraffic,
  revokeVpnSubscriptionKey,
} from '../api';
import { formatVpnDeviceLastSeen, vpnDeviceSubtitle, vpnDeviceTitle } from '../lib/vpnDevice';
import { goBack } from '../lib/nav';
import { cpAutopaySubtitle } from '../lib/cpBilling';

const HAPP_STORES = {
  iOS:     'https://apps.apple.com/us/app/happ-proxy-utility/id6504287215',
  Android: 'https://play.google.com/store/apps/details?id=com.happproxy',
  Windows: 'https://github.com/Happ-proxy/happ-desktop/releases/latest',
  macOS:   'https://apps.apple.com/us/app/happ-proxy-utility/id6504287215',
};
const HAPP_SCHEME = 'happ://add/';

const APPS = [
  { os: 'iOS',     name: 'Happ', store: HAPP_STORES.iOS,     scheme: HAPP_SCHEME },
  { os: 'Android', name: 'Happ', store: HAPP_STORES.Android, scheme: HAPP_SCHEME },
  { os: 'Windows', name: 'Happ', store: HAPP_STORES.Windows, scheme: HAPP_SCHEME },
  { os: 'macOS',   name: 'Happ', store: HAPP_STORES.macOS,   scheme: HAPP_SCHEME },
];

const PLATFORMS = [
  {
    id: 'iOS',
    label: 'iPhone / iPad',
    app: 'Happ',
    steps: [
      'Установи Happ из App Store',
      'Скопируй ключ ниже и в Happ нажми «+» → «Импорт из буфера»',
      'Либо нажми «Открыть в приложении» — ключ добавится автоматически',
      'Выбери профиль и включи VPN переключателем',
    ],
  },
  {
    id: 'Android',
    label: 'Android',
    app: 'Happ',
    steps: [
      'Установи Happ из Google Play',
      'Скопируй ключ ниже → в Happ нажми «+» → «Импорт из буфера»',
      'Либо нажми «Открыть в приложении» — ключ подхватится автоматически',
      'Нажми «Подключиться» и разреши VPN',
    ],
  },
  {
    id: 'Windows',
    label: 'Windows',
    app: 'Happ',
    steps: [
      'Скачай Happ с GitHub и установи',
      'Скопируй ключ → в Happ «+» → «Импорт из буфера»',
      'Нажми «Подключиться»',
    ],
  },
  {
    id: 'macOS',
    label: 'macOS',
    app: 'Happ',
    steps: [
      'Установи Happ из App Store',
      'Скопируй ключ → в приложении «+» → «Импорт из буфера»',
      'Нажми «Подключиться» и разреши VPN-конфигурацию',
    ],
  },
];

function openExternal(url) {
  try {
    const w = window.Telegram?.WebApp;
    if (w?.openLink) return w.openLink(url, { try_instant_view: false });
  } catch (_) {}
  try { window.open(url, '_blank', 'noopener'); } catch (_) {}
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

function daysLeft(iso) {
  if (!iso) return 0;
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86400000));
}

function KeyAction({ icon, title, subtitle, onClick, last, destructive, highlight, trailing }) {
  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      onClick={() => { tg.hapticImpact('light'); onClick?.(); }}
      className={cn(
        'w-full px-4 py-3.5 flex items-center gap-3 text-left',
        !last && 'border-b border-line-card'
      )}
    >
      <span className={cn(
        'shrink-0 w-9 h-9 rounded-xl flex items-center justify-center',
        destructive ? 'bg-error/10 text-error'
          : highlight ? 'bg-success/10 text-success'
          : 'bg-violet/10 text-violet'
      )}>
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className={cn('text-[14px] font-semibold leading-tight', destructive ? 'text-error' : 'text-ink')}>
          {title}
        </p>
        {subtitle && <p className="text-[12px] text-ink-muted mt-0.5 truncate">{subtitle}</p>}
      </div>
      {trailing ?? <ChevronRight size={16} strokeWidth={2} className="shrink-0 text-ink-soft" />}
    </motion.button>
  );
}

export function VpnKeysInner() {
  const navigate = useNavigate();
  const [sub, setSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [keyVisible, setKeyVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [deletingHwid, setDeletingHwid] = useState(null);
  const [renewBusy, setRenewBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState('');
  const [traffic, setTraffic] = useState(null);

  // Sheets
  const [cancelRenewOpen, setCancelRenewOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [openPlatform, setOpenPlatform] = useState('iOS');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const r = await getVpnSubscription();
        if (!mounted) return;
        setSub(r.subscription || null);
        if (r.subscription && r.subscription.status === 'active') {
          setDevicesLoading(true);
          try {
            const d = await getVpnDevices();
            if (mounted) setDevices(d.devices || []);
          } catch (_) { /* ignore */ }
          finally { if (mounted) setDevicesLoading(false); }
          try {
            const t = await getVpnTraffic();
            if (mounted) setTraffic(t || null);
          } catch (_) { /* ignore */ }
        }
      } catch (_) { /* ignore */ }
      finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, []);

  const handleToggleRenew = async () => {
    if (renewBusy || !sub || sub.is_trial) return;
    if (sub.auto_renew) {
      tg.hapticImpact('light');
      setCancelRenewOpen(true);
      return;
    }
    setRenewBusy(true);
    try {
      const r = await setVpnAutoRenew(true);
      setSub((prev) => (prev ? { ...prev, auto_renew: r.auto_renew } : prev));
      tg.hapticImpact('light');
    } catch (_) {
      tg.hapticNotify('error');
    } finally {
      setRenewBusy(false);
    }
  };

  const onCancelRenewComplete = ({ subscription, auto_renew }) => {
    if (subscription) {
      setSub(subscription);
    } else if (auto_renew === false) {
      setSub((prev) => (prev ? { ...prev, auto_renew: false } : prev));
    }
  };

  const handleDelete = async (hwid) => {
    if (deletingHwid) return;
    setDeletingHwid(hwid);
    try {
      const r = await deleteVpnDevice(hwid);
      setDevices((prev) => prev.filter((d) => d.hwid !== hwid));
      setSub((prev) => prev ? { ...prev, devices_used: r.used } : prev);
      tg.hapticNotify('success');
    } catch (_) {
      tg.hapticNotify('error');
    } finally {
      setDeletingHwid(null);
    }
  };

  const copyKey = () => {
    if (!sub) return;
    navigator.clipboard.writeText(sub.subscription_url).then(() => {
      setCopied(true);
      tg.hapticImpact('medium');
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const handleResetKey = async () => {
    if (resetBusy) return;
    setResetBusy(true);
    setResetError('');
    try {
      const r = await revokeVpnSubscriptionKey();
      const nextSub = r.subscription
        ? { ...r.subscription, subscription_url: r.subscription_url || r.subscription.subscription_url }
        : null;
      if (nextSub) {
        setSub(nextSub);
      } else if (r.subscription_url) {
        setSub((prev) => (prev ? { ...prev, subscription_url: r.subscription_url } : prev));
      }
      const devs = await getVpnDevices();
      setDevices(devs.devices || []);
      setKeyVisible(false);
      if (r.warning) {
        setResetError(r.warning);
        tg.hapticNotify('warning');
      } else {
        tg.hapticNotify('success');
        setResetOpen(false);
      }
    } catch (e) {
      setResetError(e?.message || 'Не удалось сбросить ключ. Попробуйте позже.');
      tg.hapticNotify('error');
    } finally {
      setResetBusy(false);
    }
  };

  const openInApp = () => {
    if (!sub?.subscription_url) return;
    tg.hapticImpact('medium');
    openExternal(sub.subscription_url);
  };

  const shareKey = () => {
    if (!sub) return;
    const text = encodeURIComponent(`Мой ключ Fly VPN:\n${sub.subscription_url}`);
    window.open(`https://t.me/share/url?url=${encodeURIComponent(sub.subscription_url)}&text=${text}`, '_blank');
    tg.hapticImpact('light');
  };

  const isActive = sub && sub.status === 'active';
  const dLeft = isActive ? daysLeft(sub.expires_at) : 0;
  const totalDays = isActive
    ? Math.max(1, Math.round((new Date(sub.expires_at) - new Date(sub.started_at)) / 86400000))
    : 30;
  const daysFraction = isActive ? Math.max(0, Math.min(1, dLeft / totalDays)) : 0;

  const fullKey = sub?.subscription_url || '';
  const maskedKey = fullKey.length > 24
    ? fullKey.slice(0, 12) + '••••••••' + fullKey.slice(-8)
    : fullKey;

  return (
    <>
      <div className="px-safe pt-2 pb-8">
          <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">
            Мои ключи
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            {isActive ? (sub.is_trial ? 'Пробная подписка' : sub.tier_label) : 'Активные подписки Fly VPN'}
          </p>

          <FadeSwap swapKey={isActive ? 'active' : loading ? 'loading' : 'empty'}>
          {isActive ? (
            <>
              {/* Subscription hero */}
              <motion.div
                className="mt-5 relative rounded-xl overflow-hidden text-white p-5 aurora-pulse"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(109,75,255,0.96) 0%, rgba(76,40,196,0.94) 100%)',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.45), 0 24px 64px rgba(80,48,200,0.32)',
                }}
              >
                <span
                  aria-hidden
                  className="absolute -top-12 -right-10 w-44 h-44 rounded-full pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(220,180,255,0.30) 0%, transparent 65%)',
                  }}
                />
                <div className="relative flex items-center gap-3">
                  <span className="shrink-0 w-12 h-12 rounded-xl bg-white/15 backdrop-blur-md grid place-items-center border border-white/25">
                    <ShieldCheck size={22} strokeWidth={2.2} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-widest">
                      <Sparkles size={11} strokeWidth={2.5} />
                      {sub.is_trial ? 'Trial' : 'Активна'}
                    </p>
                    <p className="mt-1.5 text-[18px] font-bold tracking-tight leading-tight">
                      {sub.tier_label}
                    </p>
                    <p className="text-[12px] text-white/80 mt-0.5">
                      Осталось {dLeft} {dLeft === 1 ? 'день' : 'дней'} · до {formatDate(sub.expires_at)}
                    </p>
                  </div>
                </div>
                <ProgressBar value={daysFraction} tone="success" className="mt-4 bg-white/10" />
              </motion.div>

              {/* Hero metrics: дни / устройства */}
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-bg-card p-4 border border-line-card">
                  <p className="text-[11px] uppercase tracking-wide text-ink-soft">Осталось</p>
                  <p className="mt-1 text-[28px] font-bold text-ink leading-tight tabular-nums">{dLeft}</p>
                  <p className="text-[12px] text-ink-muted -mt-0.5">дней</p>
                  <ProgressBar value={daysFraction} className="mt-3" />
                </div>
                <div className="rounded-xl bg-bg-card p-4 border border-line-card">
                  <p className="text-[11px] uppercase tracking-wide text-ink-soft">Устройства</p>
                  <p className="mt-1 text-[28px] font-bold text-ink leading-tight tabular-nums">
                    {sub.devices_used}<span className="text-[16px] text-ink-muted font-semibold">/{sub.devices_max}</span>
                  </p>
                  <p className="text-[12px] text-ink-muted -mt-0.5">подключено</p>
                  <ProgressBar value={sub.devices_used / sub.devices_max} className="mt-3" />
                </div>
              </div>

              {/* LTE traffic card */}
              <LteTrafficCard
                traffic={traffic}
                onTopup={() => { tg.hapticImpact('medium'); navigate('/vpn/traffic'); }}
              />

              {/* Open in app button */}
              <motion.button
                whileTap={{ scale: 0.985 }}
                onClick={openInApp}
                className="mt-3 w-full rounded-xl p-4 bg-gradient-to-br from-violet to-violet-deep text-white shadow-fly-md flex items-center gap-3"
              >
                <span className="shrink-0 w-11 h-11 rounded-xl bg-white/15 grid place-items-center">
                  <Download size={20} strokeWidth={2} />
                </span>
                <div className="flex-1 text-left">
                  <p className="text-[15px] font-bold leading-tight">Открыть в приложении</p>
                  <p className="text-[12px] text-white/80 mt-0.5">Импорт ключа за один тап</p>
                </div>
                <ChevronRight size={18} strokeWidth={2.5} />
              </motion.button>

              {/* Ключ section */}
              <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
                Ключ
              </p>

              <div className="rounded-xl bg-bg-card overflow-hidden border border-line-card">
                {/* Key value with show/hide */}
                <div className="px-4 py-3.5 border-b border-line-card">
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-[12px] font-mono text-ink truncate">{keyVisible ? fullKey : maskedKey}</code>
                    <button
                      onClick={() => { tg.hapticImpact('light'); setKeyVisible(!keyVisible); }}
                      className="text-[11px] font-semibold text-violet shrink-0 inline-flex items-center gap-1"
                    >
                      {keyVisible ? <EyeOff size={14} strokeWidth={2} /> : <Eye size={14} strokeWidth={2} />}
                      {keyVisible ? 'Скрыть' : 'Показать'}
                    </button>
                  </div>
                </div>

                <KeyAction
                  icon={<Settings size={18} strokeWidth={2} />}
                  title="Как настроить"
                  subtitle="Инструкция для iOS, Android, Mac, Windows"
                  onClick={() => setSetupOpen(true)}
                />
                <KeyAction
                  icon={copied ? <Check size={18} strokeWidth={2.5} /> : <Copy size={18} strokeWidth={2} />}
                  title={copied ? 'Ключ скопирован' : 'Скопировать ключ'}
                  subtitle="В буфер обмена"
                  onClick={copyKey}
                  highlight={copied}
                />
                <KeyAction
                  icon={<Share2 size={18} strokeWidth={2} />}
                  title="Поделиться"
                  subtitle="Отправить в Telegram"
                  onClick={shareKey}
                />
                <KeyAction
                  icon={<Smartphone size={18} strokeWidth={2} />}
                  title="Устройства"
                  subtitle={`${devices.length || sub.devices_used} из ${sub.devices_max}`}
                  onClick={() => setDevicesOpen(true)}
                />
                <KeyAction
                  icon={<RefreshCw size={18} strokeWidth={2} />}
                  title="Сбросить ключ"
                  subtitle="Текущая ссылка перестанет работать"
                  onClick={() => { setResetError(''); setResetOpen(true); }}
                  destructive
                  last
                />
              </div>

              {/* QR */}
              <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
                QR-код
              </p>
              <div className="rounded-xl bg-bg-card border border-line-card p-5 flex flex-col items-center">
                <div className="p-3 bg-white rounded-xl shadow-fly-sm">
                  <QRCodeSVG value={fullKey} size={170} level="M" bgColor="#ffffff" fgColor="#111111" />
                </div>
                <p className="mt-3 text-[12px] text-ink-muted text-center leading-snug max-w-[260px]">
                  Отсканируй камерой в Happ — ключ импортируется автоматически
                </p>
              </div>

              {/* Auto-renew + extend */}
              {!sub.is_trial && (sub.cp_recurring_active || sub.lava_recurring_active) && (
                <div className="mt-3 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                  <div className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-ink">Автопродление активно</p>
                      <p className="text-[12px] text-ink-muted mt-0.5 leading-snug">
                        {cpAutopaySubtitle(sub)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleRenew}
                      disabled={renewBusy}
                      className={cn(
                        'shrink-0 h-9 px-4 rounded-full text-[13px] font-semibold transition-colors disabled:opacity-50',
                        sub.auto_renew
                          ? 'bg-bg-card border border-line-card text-ink-muted active:bg-line-card'
                          : 'bg-violet text-white shadow-fly-sm active:bg-violet-deep'
                      )}
                    >
                      {renewBusy ? '…' : sub.auto_renew ? 'Отключить' : 'Включить'}
                    </button>
                  </div>
                </div>
              )}

              <motion.button
                whileTap={{ scale: 0.985 }}
                onClick={() => {
                  tg.hapticImpact('medium');
                  navigate('/vpn/plans');
                }}
                className="mt-3 w-full rounded-xl p-4 bg-bg-card border border-line-card flex items-center gap-3 text-left"
              >
                <span className="shrink-0 w-11 h-11 rounded-xl bg-violet/10 text-violet grid place-items-center">
                  <RefreshCw size={20} strokeWidth={2} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-bold text-ink leading-tight">
                    {sub.is_trial ? 'Оформить полную подписку' : 'Продлить подписку'}
                  </p>
                  <p className="text-[12px] text-ink-muted mt-0.5">
                    Доступно до 12 месяцев
                  </p>
                </div>
                <span className="shrink-0 w-9 h-9 rounded-full bg-violet text-white grid place-items-center shadow-fly-sm">
                  <ChevronRight size={16} strokeWidth={2.5} />
                </span>
              </motion.button>

              {/* Apps */}
              <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
                Приложения
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {APPS.map((a) => (
                  <motion.button
                    key={a.os + a.name}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => { tg.hapticImpact('light'); openExternal(a.store); }}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-bg-card border border-line-card text-left"
                  >
                    <span className="shrink-0 w-9 h-9 rounded-xl bg-violet/10 text-violet grid place-items-center">
                      <Download size={16} strokeWidth={2} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">{a.os}</p>
                      <p className="text-[13px] font-bold text-ink leading-tight">{a.name}</p>
                    </div>
                  </motion.button>
                ))}
              </div>

              <p className="mt-6 text-[12px] text-ink-soft text-center px-6 leading-relaxed">
                Застрял? Напиши в поддержку — поможем подключить.
              </p>
            </>
          ) : loading ? (
            <div className="mt-10 text-center text-[13px] text-ink-muted">
              Загружаем подписку…
            </div>
          ) : (
            <div className="mt-6 rounded-xl bg-bg-card border border-line-card p-8 text-center">
              <div className="mx-auto w-16 h-16 rounded-xl bg-violet/10 grid place-items-center mb-4">
                <Key size={28} strokeWidth={1.8} className="text-violet" />
              </div>
              <p className="text-[17px] font-bold text-ink">Пока нет ключей</p>
              <p className="mt-2 text-[13px] text-ink-muted leading-snug max-w-[280px] mx-auto">
                Оформи подписку и ключ появится здесь. Можно скопировать, поделиться и подключить
                на нескольких устройствах.
              </p>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => { tg.hapticImpact('medium'); navigate('/vpn/plans'); }}
                className="mt-5 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-violet text-white text-[14px] font-bold shadow-fly-md"
              >
                Оформить подписку
                <ArrowRightInline />
              </motion.button>
            </div>
          )}
          </FadeSwap>
        </div>

      {/* Sheets */}
      <CancelAutoRenewFlow
        open={cancelRenewOpen}
        onClose={() => setCancelRenewOpen(false)}
        onComplete={onCancelRenewComplete}
      />

      {/* Setup guide */}
      <Sheet open={setupOpen} onClose={() => setSetupOpen(false)}>
        <div className="pt-2 pb-6">
          <h2 className="text-[20px] font-bold text-ink">Как настроить</h2>
          <p className="mt-1 text-[14px] text-ink-muted">Выбери платформу — покажем шаги.</p>

          <div className="mt-5 space-y-2">
            {PLATFORMS.map((p) => {
              const isOpen = openPlatform === p.id;
              return (
                <div key={p.id} className="rounded-xl bg-bg overflow-hidden border border-line-card">
                  <button
                    onClick={() => { tg.hapticImpact('light'); setOpenPlatform(isOpen ? null : p.id); }}
                    className="w-full flex items-center justify-between px-4 py-3.5"
                  >
                    <span className="text-[14px] font-semibold text-ink">{p.label}</span>
                    <ChevronRight
                      size={16}
                      strokeWidth={2}
                      className={cn('text-ink-soft transition-transform', isOpen && 'rotate-90')}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4">
                          <p className="text-[12px] text-ink-muted mb-3">
                            Приложение: <span className="font-semibold text-ink">{p.app}</span>
                          </p>
                          <ol className="space-y-2">
                            {p.steps.map((s, i) => (
                              <li key={i} className="flex gap-2 text-[13px] text-ink leading-snug">
                                <span className="shrink-0 w-5 h-5 rounded-full bg-violet/10 text-violet text-[11px] font-bold flex items-center justify-center">
                                  {i + 1}
                                </span>
                                <span>{s}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </Sheet>

      {/* Reset key */}
      <Sheet open={resetOpen} onClose={() => setResetOpen(false)}>
        <div className="pt-2 pb-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[20px] font-bold text-ink">Сбросить ключ?</h2>
            <button
              onClick={() => setResetOpen(false)}
              className="w-8 h-8 grid place-items-center rounded-full bg-bg text-ink-muted"
            >
              <X size={16} strokeWidth={2} />
            </button>
          </div>
          <p className="text-[14px] text-ink-muted leading-snug">
            Будет создана новая ссылка подписки, текущая перестанет работать. В Happ нужно
            заменить ключ на всех устройствах.
          </p>
          {resetError ? (
            <p className="mt-3 text-[13px] text-error leading-snug">{resetError}</p>
          ) : null}

          <div className="mt-6 space-y-2.5">
            <button
              onClick={handleResetKey}
              disabled={resetBusy}
              className="w-full h-[52px] rounded-xl bg-bg text-error text-[16px] font-semibold border border-error/30 disabled:opacity-50"
            >
              {resetBusy ? 'Обновляем…' : 'Да, сбросить'}
            </button>
            <button
              onClick={() => setResetOpen(false)}
              className="w-full h-[52px] rounded-xl bg-bg border border-violet/30 text-violet text-[16px] font-semibold"
            >
              Отмена
            </button>
          </div>
        </div>
      </Sheet>

      {/* Devices */}
      <Sheet open={devicesOpen} onClose={() => setDevicesOpen(false)}>
        <div className="pt-2 pb-6">
          <h2 className="text-[20px] font-bold text-ink">Устройства</h2>
          <p className="mt-1 text-[14px] text-ink-muted">
            {sub ? `${devices.length} из ${sub.devices_max}` : '—'}
          </p>

          {sub && (
            <ProgressBar value={devices.length / sub.devices_max} className="mt-3" />
          )}

          {devicesLoading ? (
            <div className="mt-6 text-center text-[13px] text-ink-muted">Загружаем устройства…</div>
          ) : devices.length === 0 ? (
            <div className="mt-6 rounded-xl bg-bg p-6 text-center">
              <Smartphone size={28} strokeWidth={1.6} className="mx-auto mb-3 text-ink-soft" />
              <p className="text-[14px] text-ink-muted">
                Пока ни одно устройство не подключено.<br />
                Добавь ключ в приложение — устройство появится здесь.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-2">
              {devices.map((d) => {
                const isBusy = deletingHwid === d.hwid;
                const lastSeenStr = formatVpnDeviceLastSeen(d.last_seen_at);
                return (
                  <div key={d.hwid} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-bg border border-line-card">
                    <div className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-violet flex items-center justify-center">
                      <Smartphone size={18} strokeWidth={2} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-ink truncate">{vpnDeviceTitle(d)}</p>
                      <p className="text-[12px] text-ink-muted truncate">
                        {vpnDeviceSubtitle(d, lastSeenStr)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(d.hwid)}
                      disabled={isBusy}
                      className="shrink-0 h-8 px-3 rounded-full bg-error/10 text-error text-[12px] font-semibold disabled:opacity-50"
                    >
                      {isBusy ? '…' : 'Отключить'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Sheet>
    </>
  );
}

function LteTrafficCard({ traffic, onTopup }) {
  const total = traffic?.total_quota_gb ?? 0;
  const remaining = traffic?.remaining_gb ?? 0;
  const extra = traffic?.extra_gb ?? 0;
  // Берём used напрямую с бэка — derived (total - remaining) даёт NaN/0
  // при гонке rounding'a после докупки.
  const used = traffic?.used_gb ?? 0;
  const usedFrac = total > 0 ? Math.min(1, Math.max(0, used / total)) : 0;
  const lowFrac = total > 0 ? remaining / total : null;
  const tone = lowFrac == null
    ? undefined
    : lowFrac < 0.1 ? 'error' : lowFrac < 0.25 ? 'warning' : 'success';

  return (
    <div className="mt-3 rounded-xl bg-bg-card p-4 border border-line-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wide text-ink-soft font-semibold">LTE-трафик</p>
          {traffic ? (
            <>
              <p className="mt-1 text-[24px] font-bold text-ink leading-tight tabular-nums">
                {used.toFixed(1)}
                <span className="text-[14px] text-ink-muted font-semibold"> / {total.toFixed(0)} ГБ</span>
              </p>
              <p className="text-[12px] text-ink-muted -mt-0.5">
                использовано{extra > 0 ? ` · +${extra.toFixed(0)} ГБ докуплено` : ''}
              </p>
            </>
          ) : (
            <>
              <p className="mt-1 text-[24px] font-bold text-ink-soft leading-tight">—</p>
              <p className="text-[12px] text-ink-muted -mt-0.5">данные подгружаются</p>
            </>
          )}
        </div>
        <button
          onClick={onTopup}
          className="shrink-0 inline-flex items-center gap-1.5 h-9 pl-2.5 pr-3.5 rounded-full bg-violet text-white text-[12px] font-semibold shadow-fly-sm active:bg-violet-deep"
        >
          <Plus size={14} strokeWidth={2.6} />
          Докупить ГБ
        </button>
      </div>
      {traffic && <ProgressBar value={usedFrac} tone={tone} className="mt-3" />}
    </div>
  );
}

function ArrowRightInline() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function VpnKeys() {
  const navigate = useNavigate();
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  return (
    <>
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader
          onBack={() => goBack(navigate)}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />
        <VpnKeysInner />
      </Screen>
      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet allowCard onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

export default VpnKeys;
