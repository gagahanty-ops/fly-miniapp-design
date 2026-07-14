import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  Smartphone,
  Globe,
  Clock,
  ChevronDown,
  Copy,
  Check,
  Share2,
  HelpCircle,
  Plus,
  X,
  ShoppingBag,
  AlertTriangle,
  Zap,
  CheckCircle2,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { BottomTabBar } from '../components/tg/BottomTabBar';
import { Skeleton } from '../components/ui/Skeleton';
import { FadeSwap } from '../components/ui/FadeSwap';
import { Badge } from '../components/ui/Badge';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import InstallGuide from '../components/InstallGuide';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { goBack } from '../lib/nav';
import {
  getUserOrders,
  getOrderUsage,
  setOrderAutoRenewal,
} from '../api';

const INSTALLED_KEY = (id) => `esim_installed_${id}`;

function isInstalledLocally(id) {
  try { return localStorage.getItem(INSTALLED_KEY(id)) === '1'; } catch { return false; }
}
function markInstalled(id) {
  try { localStorage.setItem(INSTALLED_KEY(id), '1'); } catch {}
}

function deriveStatus(order, usage) {
  if (order.status === 'cancelled' || order.esim_status === 'CANCEL') {
    return { key: 'cancelled', label: 'Отменена', tone: 'error' };
  }
  if (order.esim_status === 'USED_UP') {
    return { key: 'used_up', label: 'Трафик исчерпан', tone: 'error' };
  }
  if (order.esim_status === 'USED_EXPIRED' || order.esim_status === 'UNUSED_EXPIRED') {
    return { key: 'expired', label: 'Срок истёк', tone: 'neutral' };
  }
  if (order.status === 'pending') {
    return { key: 'pending', label: 'Ожидание оплаты', tone: 'warning' };
  }
  if (usage && usage.data_total > 0) {
    const remain = 1 - usage.data_used / usage.data_total;
    if (remain <= 0.1) return { key: 'running_out', label: 'Заканчивается', tone: 'error' };
    if (usage.data_used > 0) return { key: 'active', label: 'Активна', tone: 'success' };
  }
  if (order.esim_status === 'IN_USE') {
    return { key: 'active', label: 'Активна', tone: 'success' };
  }
  if (usage && (usage.smdp_status === 'ENABLED' || usage.installation_time)) {
    return { key: 'installed', label: 'Установлена', tone: 'violet' };
  }
  if (isInstalledLocally(order.id)) {
    return { key: 'installed', label: 'Установлена', tone: 'violet' };
  }
  return { key: 'ready', label: 'Требует установки', tone: 'warning' };
}

function isExpiredOrUsedUp(order) {
  return ['USED_UP', 'USED_EXPIRED', 'UNUSED_EXPIRED', 'CANCEL'].includes(order.esim_status);
}

function installEsim(lpa) {
  if (!lpa) return false;
  let s = String(lpa).trim();
  const inner = s.indexOf('LPA:', 4);
  if (inner > 0) s = s.slice(inner);
  if (!s.startsWith('LPA:')) s = `LPA:${s}`;

  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  const isAndroid = /Android/.test(ua);
  const tgWA = window.Telegram?.WebApp;
  if (isIOS) {
    const url = `https://esimsetup.apple.com/esim_qrcode_provisioning?carddata=${encodeURIComponent(s)}`;
    if (tgWA?.openLink) tgWA.openLink(url, { try_instant_view: false });
    else window.location.href = url;
    return true;
  }
  if (isAndroid) {
    try { window.location.href = s; return true; }
    catch (_) { return false; }
  }
  return false;
}

function parseLpa(lpa) {
  if (!lpa) return { smdp: null, code: null };
  let s = String(lpa).trim();
  const inner = s.indexOf('LPA:', 4);
  if (inner > 0) s = s.slice(inner);
  const body = s.startsWith('LPA:') ? s.slice(4) : s;
  const parts = body.split('$');
  return { smdp: parts[1] || null, code: parts[2] || null };
}

function formatData(mb) {
  if (!mb) return '—';
  return mb >= 1024 ? `${(mb / 1024).toFixed(0)} ГБ` : `${mb} МБ`;
}

function formatBytes(bytes) {
  if (!bytes) return '0 МБ';
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(1)} ГБ`;
  return `${(bytes / 1048576).toFixed(0)} МБ`;
}

// Donut progress ring
function TrafficRing({ used, total, size = 56, stroke = 4.5, compact = false }) {
  const remain = total > 0 ? Math.max(0, Math.min(1 - used / total, 1)) : 0;
  const percent = Math.round(remain * 100);
  const color = remain > 0.3 ? 'rgb(34,197,94)' : remain > 0.1 ? 'rgb(245,158,11)' : 'rgb(239,68,68)';
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - remain);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      {!compact && (
        <span
          className="absolute font-bold tabular-nums"
          style={{ fontSize: size > 40 ? 12 : 10, color }}
        >
          {percent}%
        </span>
      )}
    </div>
  );
}

function MyEsims() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [copied, setCopied] = useState(null);
  const [tab, setTab] = useState('active');
  const [showGuide, setShowGuide] = useState(false);
  const [usageData, setUsageData] = useState({});
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [troubleshootOpen, setTroubleshootOpen] = useState(false);

  useEffect(() => { setTroubleshootOpen(false); }, [expandedId]);

  useEffect(() => {
    getUserOrders().then(setOrders).catch(() => setOrders([])).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const active = orders.filter(
      (o) => o.status === 'completed' &&
        !isExpiredOrUsedUp(o) && o.esim_tran_no && !usageData[o.id],
    );
    if (!active.length) return;

    let cancelled = false;
    Promise.all(
      active.map((o) =>
        getOrderUsage(o.id)
          .then((u) => (u && u.data_total ? [o.id, u] : null))
          .catch(() => null),
      ),
    ).then((results) => {
      if (cancelled) return;
      const next = {};
      for (const r of results) if (r) next[r[0]] = r[1];
      if (Object.keys(next).length) setUsageData((prev) => ({ ...prev, ...next }));
    });
    return () => { cancelled = true; };
  }, [orders]);

  const esims = orders.filter((o) => o.status === 'completed' && !isExpiredOrUsedUp(o));
  const history = [...orders].sort((a, b) => {
    const da = a.created_at ? new Date(a.created_at).getTime() : 0;
    const db = b.created_at ? new Date(b.created_at).getTime() : 0;
    return db - da;
  });

  const copyText = (text, id) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 1500);
      tg.hapticNotify('success');
    });
  };

  const handleShare = () => {
    const text = 'Попробуй Fly ESIM — eSIM для путешествий! 🌍✈️ @esimsel_bot';
    tg.openTelegramLink(`https://t.me/share/url?url=https://t.me/esimsel_bot&text=${encodeURIComponent(text)}`);
  };

  const [autoRenewalBusy, setAutoRenewalBusy] = useState(null);

  const handleToggleAutoRenewal = async (order) => {
    const next = !order.auto_renewal;
    setAutoRenewalBusy(order.id);
    // Optimistic update
    setOrders((prev) => prev.map((o) =>
      o.id === order.id ? { ...o, auto_renewal: next } : o,
    ));
    tg.hapticImpact('light');
    try {
      const resp = await setOrderAutoRenewal(order.id, next);
      setOrders((prev) => prev.map((o) =>
        o.id === order.id
          ? { ...o, auto_renewal: !!resp.auto_renewal, expire_at: resp.expire_at || o.expire_at }
          : o,
      ));
      tg.hapticNotify('success');
    } catch (e) {
      // Rollback
      setOrders((prev) => prev.map((o) =>
        o.id === order.id ? { ...o, auto_renewal: order.auto_renewal } : o,
      ));
      alert(e.message || 'Не удалось обновить автопродление');
    } finally {
      setAutoRenewalBusy(null);
    }
  };

  return (
    <>
      <Screen
        bottomBar={<BottomTabBar activeTab="esims" firstTab="esims" />}
      >
        <PageHeader
          onBack={() => goBack(navigate, '/')}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
          onGifts={() => navigate('/esim/gifts')}
        />

        <div className="px-safe pt-2 pb-8">
          {/* Header */}
          <div className="flex items-center gap-3 mb-4">
            <span className="shrink-0 w-12 h-12 rounded-2xl bg-violet/10 text-violet grid place-items-center">
              <Smartphone size={22} strokeWidth={2} />
            </span>
            <div className="flex-1 min-w-0">
              <h1 className="text-[22px] font-bold text-ink leading-tight">Мои eSIM</h1>
              <p className="text-[13px] text-ink-muted mt-0.5">
                {esims.length} {esims.length === 1 ? 'карта' : esims.length < 5 ? 'карты' : 'карт'}
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex rounded-xl bg-bg-card p-1 gap-1">
            {[
              { key: 'active', label: 'Активные', count: esims.length },
              { key: 'history', label: 'История', count: history.length },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  tg.hapticImpact('light');
                  setTab(t.key);
                }}
                className={cn(
                  'flex-1 h-9 rounded-lg text-[13px] font-semibold transition-all inline-flex items-center justify-center gap-1.5',
                  tab === t.key ? 'bg-violet text-white shadow-fly-sm' : 'text-ink-muted',
                )}
              >
                {t.label}
                {t.count > 0 && (
                  <span
                    className={cn(
                      'inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-bold leading-none',
                      tab === t.key ? 'bg-white/25 text-white' : 'bg-bg-elev text-ink-muted',
                    )}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <FadeSwap swapKey={loading ? 'loading' : 'ready'}>
          {loading ? (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-28 w-full rounded-xl" />
              ))}
            </div>
          ) : (
            <>
              {/* === ACTIVE === */}
              {tab === 'active' && (
                esims.length === 0 ? (
                  <div className="mt-6 rounded-xl bg-bg-card p-8 text-center">
                    <div className="w-16 h-16 rounded-full bg-violet/10 grid place-items-center mx-auto mb-3">
                      <Smartphone size={28} strokeWidth={1.8} className="text-violet" />
                    </div>
                    <p className="text-[16px] font-bold text-ink">Нет активных eSIM</p>
                    <p className="mt-1 text-[13px] text-ink-muted max-w-[260px] mx-auto leading-snug">
                      Купите eSIM для путешествий и она появится здесь
                    </p>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        tg.hapticImpact('medium');
                        navigate('/countries');
                      }}
                      className="mt-5 w-full max-w-[240px] mx-auto h-11 rounded-xl bg-violet text-white text-[14px] font-semibold shadow-fly-md inline-flex items-center justify-center gap-1.5"
                    >
                      <ShoppingBag size={16} strokeWidth={2.2} />
                      Купить eSIM
                    </motion.button>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {esims.map((o) => {
                      const usage = usageData[o.id];
                      const st = deriveStatus(o, usage);
                      const open = expandedId === o.id;
                      const planBytes = o.data_mb ? o.data_mb * 1048576 : 0;
                      const battUsed = usage?.data_used || 0;
                      const battTotal = usage?.data_total || planBytes;
                      const battRemaining = usage?.data_remaining ?? (battTotal - battUsed);
                      const hasBattery = battTotal > 0;
                      const effectiveDataMb = usage?.data_total
                        ? Math.round(usage.data_total / 1048576)
                        : o.data_mb;
                      const effectiveDuration = usage?.total_duration || o.duration_days;
                      let daysLeft = null;
                      if (usage?.expire_time) {
                        const et = new Date(usage.expire_time.replace('+0000', '+00:00'));
                        if (!isNaN(et)) {
                          daysLeft = Math.max(0, Math.ceil((et.getTime() - Date.now()) / 86400000));
                        }
                      }
                      const code = o.country_code?.toLowerCase();
                      const isFlag = code && code.length === 2 && /^[a-z]{2}$/.test(code);

                      const usagePct = usage && usage.data_total > 0 ? usage.data_used / usage.data_total : 0;

                      return (
                        <motion.div
                          key={o.id}
                          layout
                          className="rounded-xl overflow-hidden"
                        >
                          {/* Top header - aurora hero style */}
                          <button
                            onClick={() => {
                              tg.hapticImpact('light');
                              setExpandedId(open ? null : o.id);
                            }}
                            className="relative w-full text-left overflow-hidden px-4 py-4"
                            style={{
                              background:
                                'linear-gradient(135deg, rgba(109,75,255,0.95) 0%, rgba(76,40,196,0.92) 100%)',
                              boxShadow:
                                'inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -1px 0 rgba(0,0,0,0.08)',
                            }}
                          >
                            <div
                              aria-hidden
                              className="absolute -top-12 -right-10 w-44 h-44 rounded-full pointer-events-none"
                              style={{ background: 'radial-gradient(circle, rgba(220,180,255,0.30) 0%, transparent 65%)' }}
                            />

                            <div className="relative flex items-center gap-3">
                              {isFlag ? (
                                <img
                                  src={`https://flagcdn.com/w160/${code}.png`}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  className="w-12 h-9 rounded-lg object-cover shadow-fly-sm shrink-0"
                                />
                              ) : (
                                <span className="shrink-0 w-12 h-9 rounded-lg bg-white/15 grid place-items-center text-[22px]">
                                  🌐
                                </span>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-[16px] font-bold text-white truncate">
                                  {o.country_name || 'eSIM'}
                                </p>
                                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                  {effectiveDataMb && (
                                    <span className="text-[11px] font-semibold text-white/85 px-2 py-0.5 rounded-full bg-white/15">
                                      {formatData(effectiveDataMb)}
                                    </span>
                                  )}
                                  {effectiveDuration && (
                                    <span className="text-[11px] font-semibold text-white/85 px-2 py-0.5 rounded-full bg-white/15">
                                      {effectiveDuration} дн.
                                    </span>
                                  )}
                                  {daysLeft !== null && daysLeft >= 0 && (
                                    <span
                                      className={cn(
                                        'text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1',
                                        daysLeft <= 1 ? 'bg-error text-white' : daysLeft <= 3 ? 'bg-warning text-white' : 'bg-white/15 text-white/85',
                                      )}
                                    >
                                      <Clock size={10} strokeWidth={2.5} />
                                      {daysLeft} {daysLeft === 1 ? 'день' : daysLeft >= 2 && daysLeft <= 4 ? 'дня' : 'дней'}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <ChevronDown
                                size={18}
                                strokeWidth={2.2}
                                className={cn('shrink-0 text-white/70 transition-transform', open && 'rotate-180')}
                              />
                            </div>

                            {hasBattery && (
                              <div className="relative mt-3 pt-3 flex items-center gap-2.5 border-t border-white/15">
                                <TrafficRing used={battUsed} total={battTotal} size={28} stroke={3} compact />
                                <span className="text-[11px] font-semibold text-white/70">
                                  Осталось {formatBytes(battRemaining)} из {formatBytes(battTotal)}
                                </span>
                              </div>
                            )}
                          </button>

                          {/* Warnings */}
                          {usage && usage.data_total > 0 && usagePct >= 0.9 && (
                            <div className="flex items-center gap-2 px-4 py-2 bg-error/10 text-error text-[12px] font-semibold">
                              <AlertTriangle size={13} strokeWidth={2.4} />
                              Осталось менее 10% трафика
                            </div>
                          )}
                          {usage && usage.data_total > 0 && usagePct >= 0.8 && usagePct < 0.9 && (
                            <div className="flex items-center gap-2 px-4 py-2 bg-warning/10 text-warning text-[12px] font-semibold">
                              <Zap size={13} strokeWidth={2.4} />
                              Осталось менее 20% трафика
                            </div>
                          )}
                          {o.esim_status === 'USED_UP' && (
                            <div className="flex items-center gap-2 px-4 py-2 bg-error/10 text-error text-[12px] font-semibold">
                              <AlertTriangle size={13} strokeWidth={2.4} />
                              Трафик полностью исчерпан
                            </div>
                          )}

                          <AnimatePresence initial={false}>
                            {open && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                                className="overflow-hidden bg-bg-card"
                              >
                                <div className="p-4 space-y-3">
                                  <div className="flex items-center justify-center mb-1">
                                    <div className="w-0 border-t border-dashed border-line-divider flex-1" />
                                    <span className="px-3 text-[10px] uppercase tracking-wider text-ink-soft font-bold">eSIM</span>
                                    <div className="w-0 border-t border-dashed border-line-divider flex-1" />
                                  </div>

                                  {/* Traffic block */}
                                  {hasBattery && (
                                    <div
                                      className="rounded-xl px-4 py-4 text-white relative overflow-hidden"
                                      style={{
                                        background:
                                          'linear-gradient(135deg, rgba(109,75,255,0.95) 0%, rgba(76,40,196,0.92) 100%)',
                                      }}
                                    >
                                      <div className="flex items-center justify-between">
                                        <div>
                                          <p className="text-[10px] font-bold uppercase tracking-wider text-white/65">
                                            Остаток трафика
                                          </p>
                                          <p className="mt-1 text-[22px] font-bold leading-tight tabular-nums">
                                            {formatBytes(battRemaining)}
                                            <span className="text-[13px] font-medium text-white/65"> / {formatBytes(battTotal)}</span>
                                          </p>
                                          <p className="text-[11px] text-white/65 mt-0.5">
                                            Использовано: {formatBytes(battUsed)}
                                          </p>
                                        </div>
                                        <TrafficRing used={battUsed} total={battTotal} size={56} stroke={5} />
                                      </div>
                                    </div>
                                  )}

                                  {/* Details grid */}
                                  <div className="grid grid-cols-2 gap-2">
                                    {[
                                      { label: 'Трафик', value: formatData(effectiveDataMb) },
                                      {
                                        label: 'Срок',
                                        value: effectiveDuration ? `${effectiveDuration} дн.` : '—',
                                        sub: daysLeft !== null ? `осталось ${daysLeft}` : null,
                                      },
                                      { label: 'Цена', value: o.plan_price ? `${Number(o.plan_price).toFixed(0)} ₽` : '—' },
                                      {
                                        label: 'Дата',
                                        value: o.paid_at ? new Date(o.paid_at).toLocaleDateString('ru-RU') : '—',
                                      },
                                    ].map((cell, idx) => (
                                      <div key={idx} className="rounded-lg bg-bg-elev px-3 py-2.5">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                                          {cell.label}
                                        </p>
                                        <p className="text-[14px] font-semibold text-ink mt-0.5">{cell.value}</p>
                                        {cell.sub && (
                                          <p className="text-[11px] text-ink-muted">{cell.sub}</p>
                                        )}
                                      </div>
                                    ))}
                                  </div>

                                  {/* Connect button */}
                                  {o.qr_code_data && (
                                    <motion.button
                                      whileTap={{ scale: 0.98 }}
                                      onClick={() => {
                                        tg.hapticImpact('medium');
                                        const ok = installEsim(o.qr_code_data);
                                        if (!ok) alert('Установка в один тап недоступна на этом устройстве. Отсканируйте QR-код ниже.');
                                      }}
                                      className="w-full h-12 rounded-xl bg-violet text-white text-[15px] font-semibold shadow-fly-md inline-flex items-center justify-center gap-2"
                                    >
                                      <Plus size={18} strokeWidth={2.4} />
                                      Подключить eSIM
                                    </motion.button>
                                  )}

                                  {/* Install tips */}
                                  {o.qr_code_data && (
                                    <div className="rounded-xl bg-bg-elev border border-stroke p-3.5 space-y-2">
                                      <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                                        После установки
                                      </p>
                                      <ul className="space-y-2 text-[12.5px] leading-snug text-ink-muted">
                                        <li className="flex gap-2">
                                          <span className="text-violet shrink-0">•</span>
                                          <span>Если на телефоне уже есть активная eSIM — отключите её перед установкой новой</span>
                                        </li>
                                        <li className="flex gap-2">
                                          <span className="text-violet shrink-0">•</span>
                                          <span>В настройках телефона переключите мобильный интернет на эту eSIM</span>
                                        </li>
                                        <li className="flex gap-2">
                                          <span className="text-violet shrink-0">•</span>
                                          <span>Обязательно включите <b className="text-ink">роуминг данных</b> на этой eSIM</span>
                                        </li>
                                        <li className="flex gap-2">
                                          <span className="text-violet shrink-0">•</span>
                                          <span>Если eSIM РФ — после установки вам придёт ссылка для подтверждения. Перейдите по ней и подтвердите вход — только после этого eSIM начнёт работать</span>
                                        </li>
                                      </ul>
                                    </div>
                                  )}

                                  {/* QR */}
                                  {o.qr_code_data && (
                                    <div className="rounded-xl bg-white p-5 flex flex-col items-center">
                                      <QRCodeSVG
                                        value={o.qr_code_data}
                                        size={180}
                                        bgColor="#ffffff"
                                        fgColor="#000000"
                                        level="M"
                                      />
                                      <p className="mt-3 text-[12px] text-[#555] text-center">
                                        Отсканируйте для установки eSIM
                                      </p>
                                    </div>
                                  )}

                                  {/* SM-DP+ / Activation code */}
                                  {(() => {
                                    const lpa = parseLpa(o.qr_code_data);
                                    const smdp = o.smdp_address || lpa.smdp;
                                    const actCode = lpa.code;
                                    return (
                                      <>
                                        <div className="flex items-start gap-2.5 p-3 rounded-lg bg-warning/10 border border-warning/20 text-warning">
                                          <AlertTriangle size={14} strokeWidth={2.2} className="mt-0.5 shrink-0" />
                                          <p className="text-[12px] leading-snug">
                                            Для ручного ввода введите эти два поля <b>отдельно</b>, без{' '}
                                            <code className="px-1 py-0.5 rounded bg-warning/15 font-mono text-[10px]">LPA:1$</code>
                                          </p>
                                        </div>

                                        {smdp && (
                                          <div className="rounded-lg bg-bg-elev p-3">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-soft mb-1">
                                              SM-DP+ адрес
                                            </p>
                                            <div className="flex items-start gap-2">
                                              <span className="flex-1 min-w-0 text-[12px] font-mono text-ink break-all">{smdp}</span>
                                              <button
                                                onClick={() => copyText(smdp, `s-${o.id}`)}
                                                className={cn(
                                                  'shrink-0 w-7 h-7 rounded-md grid place-items-center transition-colors',
                                                  copied === `s-${o.id}` ? 'text-success' : 'text-violet',
                                                )}
                                              >
                                                {copied === `s-${o.id}` ? <Check size={14} strokeWidth={2.5} /> : <Copy size={14} strokeWidth={2} />}
                                              </button>
                                            </div>
                                          </div>
                                        )}

                                        {actCode && (
                                          <div className="rounded-lg bg-bg-elev p-3">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-soft mb-1">
                                              Код активации
                                            </p>
                                            <div className="flex items-start gap-2">
                                              <span className="flex-1 min-w-0 text-[12px] font-mono text-ink break-all">{actCode}</span>
                                              <button
                                                onClick={() => copyText(actCode, `q-${o.id}`)}
                                                className={cn(
                                                  'shrink-0 w-7 h-7 rounded-md grid place-items-center transition-colors',
                                                  copied === `q-${o.id}` ? 'text-success' : 'text-violet',
                                                )}
                                              >
                                                {copied === `q-${o.id}` ? <Check size={14} strokeWidth={2.5} /> : <Copy size={14} strokeWidth={2} />}
                                              </button>
                                            </div>
                                          </div>
                                        )}
                                      </>
                                    );
                                  })()}

                                  {/* Actions */}
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => {
                                        tg.hapticImpact('light');
                                        setShowGuide(true);
                                      }}
                                      className="flex-1 h-11 rounded-xl bg-violet text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
                                    >
                                      <HelpCircle size={14} strokeWidth={2.2} />
                                      Как установить
                                    </button>
                                    <button
                                      onClick={() => {
                                        tg.hapticImpact('light');
                                        handleShare();
                                      }}
                                      className="flex-1 h-11 rounded-xl bg-violet/10 text-violet text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
                                    >
                                      <Share2 size={14} strokeWidth={2.2} />
                                      Поделиться
                                    </button>
                                  </div>

                                  {/* Troubleshooting */}
                                  <div>
                                    <button
                                      onClick={() => {
                                        tg.hapticImpact('light');
                                        setTroubleshootOpen((v) => !v);
                                      }}
                                      className="w-full h-11 rounded-xl bg-warning/10 text-warning border border-warning/20 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
                                    >
                                      <WifiOff size={14} strokeWidth={2.2} />
                                      eSIM не работает?
                                      <ChevronDown
                                        size={14}
                                        strokeWidth={2.4}
                                        className={cn('transition-transform', troubleshootOpen && 'rotate-180')}
                                      />
                                    </button>
                                    <AnimatePresence initial={false}>
                                      {troubleshootOpen && (
                                        <motion.div
                                          initial={{ height: 0, opacity: 0 }}
                                          animate={{ height: 'auto', opacity: 1 }}
                                          exit={{ height: 0, opacity: 0 }}
                                          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                                          className="overflow-hidden"
                                        >
                                          <div className="mt-2 rounded-xl bg-bg-elev border border-stroke p-4 space-y-3">
                                            <p className="text-[13px] font-semibold text-ink">
                                              Проверьте, пожалуйста, следующие моменты:
                                            </p>
                                            <ol className="space-y-2 text-[12.5px] leading-snug text-ink-muted">
                                              {[
                                                'Другая активная eSIM на телефоне — отключите её.',
                                                <>В настройках мобильного интернета выберите профиль eSIM <b className="text-ink">FlyeSIM</b>.</>,
                                                'Включён ли мобильный роуминг для этой eSIM.',
                                                <>Если eSIM для России — <b className="text-ink">выключите VPN</b>, перейдите по ссылке из SMS и подтвердите вход.</>,
                                                'Убедитесь, что вы находитесь в зоне действия выбранного пакета eSIM.',
                                                'Перезагрузите телефон.',
                                                'Попробуйте включить и выключить режим полёта.',
                                                'Проверьте выбор сети вручную.',
                                                'Основную SIM не отключайте, а мобильный интернет на ней выключите.',
                                              ].map((item, i) => (
                                                <li key={i} className="flex gap-2">
                                                  <span className="text-violet shrink-0 font-bold tabular-nums w-4">{i + 1}.</span>
                                                  <span>{item}</span>
                                                </li>
                                              ))}
                                            </ol>
                                            <div className="flex items-start gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20 text-warning">
                                              <AlertTriangle size={14} strokeWidth={2.2} className="mt-0.5 shrink-0" />
                                              <p className="text-[12px] leading-snug">
                                                <b>Важно про eSIM для России:</b> обязательно держите VPN выключенным. Если SIM российская, в зонах с заглушенным мобильным интернетом («заглушки») связь работать не будет — это ограничение со стороны сети, а не сбой eSIM.
                                              </p>
                                            </div>
                                          </div>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>

                                  {st.key === 'ready' && (
                                    <button
                                      onClick={() => {
                                        markInstalled(o.id);
                                        setOrders((prev) => [...prev]);
                                        tg.hapticNotify('success');
                                      }}
                                      className="w-full h-11 rounded-xl bg-success/10 text-success border border-success/20 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
                                    >
                                      <CheckCircle2 size={14} strokeWidth={2.4} />
                                      Я установил eSIM
                                    </button>
                                  )}

                                  {/* Auto-renewal toggle */}
                                  {(o.iccid || o.esim_tran_no) && !isExpiredOrUsedUp(o) && (
                                    <div
                                      className={cn(
                                        'rounded-xl border px-4 py-3 transition-colors',
                                        o.auto_renewal
                                          ? 'bg-violet/5 border-violet/30'
                                          : 'bg-bg-elev border-line-card',
                                      )}
                                    >
                                      <div className="flex items-start gap-3">
                                        <span
                                          className={cn(
                                            'shrink-0 w-9 h-9 rounded-lg grid place-items-center',
                                            o.auto_renewal ? 'bg-violet text-white' : 'bg-bg-card text-ink-muted',
                                          )}
                                        >
                                          <RefreshCw size={16} strokeWidth={2.2} />
                                        </span>
                                        <div className="flex-1 min-w-0">
                                          <p className="text-[14px] font-semibold text-ink leading-tight">
                                            Автопродление
                                          </p>
                                          {(() => {
                                            if (!o.auto_renewal) {
                                              return (
                                                <p className="text-[12px] text-ink-muted mt-0.5 leading-snug">
                                                  Списываем с баланса и продлеваем автоматически
                                                </p>
                                              );
                                            }
                                            const raw = usage?.expire_time || o.expire_at;
                                            const d = raw ? new Date(String(raw).replace('+0000', '+00:00')) : null;
                                            const dateStr = d && !isNaN(d)
                                              ? d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
                                              : null;
                                            return (
                                              <p className="text-[12px] text-ink-muted mt-0.5 leading-snug">
                                                {dateStr
                                                  ? <>Следующее списание <span className="text-violet font-semibold tabular-nums whitespace-nowrap">{dateStr}</span></>
                                                  : 'Списываем с баланса автоматически'}
                                              </p>
                                            );
                                          })()}
                                        </div>
                                        <ToggleSwitch
                                          checked={!!o.auto_renewal}
                                          busy={autoRenewalBusy === o.id}
                                          onChange={() => handleToggleAutoRenewal(o)}
                                        />
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {/* Status badge floating */}
                          {!open && (
                            <div className="px-4 py-2 bg-bg-card flex items-center justify-between">
                              <Badge tone={st.tone}>{st.label}</Badge>
                              {o.paid_at && (
                                <span className="text-[11px] text-ink-soft">
                                  {new Date(o.paid_at).toLocaleDateString('ru-RU')}
                                </span>
                              )}
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                )
              )}

              {/* === HISTORY === */}
              {tab === 'history' && (
                history.length === 0 ? (
                  <div className="mt-6 rounded-xl bg-bg-card p-8 text-center">
                    <div className="w-16 h-16 rounded-full bg-violet/10 grid place-items-center mx-auto mb-3">
                      <Clock size={28} strokeWidth={1.8} className="text-violet" />
                    </div>
                    <p className="text-[16px] font-bold text-ink">История пуста</p>
                    <p className="mt-1 text-[13px] text-ink-muted max-w-[260px] mx-auto leading-snug">
                      Здесь будут отображаться ваши прошлые заказы
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 space-y-2">
                    {history.map((o) => {
                      const st = deriveStatus(o, usageData[o.id]);
                      const topups = o.topups || [];
                      const code = o.country_code?.toLowerCase();
                      const isFlag = code && code.length === 2 && /^[a-z]{2}$/.test(code);
                      return (
                        <div key={o.id} className="space-y-1">
                          <div className="flex items-center gap-3 px-4 py-3 bg-bg-card rounded-xl">
                            {isFlag ? (
                              <img
                                src={`https://flagcdn.com/w80/${code}.png`}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="w-9 h-7 rounded-md object-cover shrink-0 shadow-fly-sm"
                              />
                            ) : (
                              <span className="shrink-0 w-9 h-7 rounded-md bg-violet/10 grid place-items-center text-[18px]">🌐</span>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-[14px] font-semibold text-ink truncate">{o.country_name || 'eSIM'}</p>
                              <p className="text-[12px] text-ink-muted truncate mt-0.5">
                                {o.data_mb && `${formatData(o.data_mb)} · `}
                                {o.duration_days && `${o.duration_days} дн. · `}
                                {o.amount && `${Math.round(Number(o.amount))} ₽ · `}
                                {o.created_at ? new Date(o.created_at).toLocaleDateString('ru-RU') : ''}
                              </p>
                            </div>
                            <Badge tone={st.tone}>{st.label}</Badge>
                          </div>
                          {o.status === 'pending' && (
                            <button
                              onClick={() => {
                                tg.hapticImpact('medium');
                                navigate(`/payment/${o.plan_id}`);
                              }}
                              className="w-full h-10 rounded-xl bg-violet text-white text-[13px] font-semibold"
                            >
                              Оплатить
                            </button>
                          )}
                          {topups.map((t) => (
                            <div
                              key={`t-${t.id}`}
                              className="flex items-center gap-2.5 ml-6 pl-4 pr-4 py-2 rounded-r-xl bg-violet/5 border-l-2 border-violet/30"
                            >
                              <Plus size={12} strokeWidth={2.4} className="text-violet/70 shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-[12px] font-semibold text-ink truncate">{t.description || 'Докупка трафика'}</p>
                                <p className="text-[10px] text-ink-muted mt-0.5">
                                  {t.created_at ? new Date(t.created_at).toLocaleDateString('ru-RU') : ''}
                                </p>
                              </div>
                              <span className="text-[12px] font-bold text-violet tabular-nums">
                                {Math.round(Number(t.amount))} ₽
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                )
              )}
            </>
          )}
          </FadeSwap>
        </div>
      </Screen>

      {showGuide && <InstallGuide onClose={() => setShowGuide(false)} />}

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

function ToggleSwitch({ checked, busy, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={busy}
      onClick={onChange}
      className={cn(
        'shrink-0 relative w-11 h-6 rounded-full transition-all duration-200 inline-flex items-center',
        checked ? 'bg-violet shadow-fly-md ring-2 ring-violet/25' : 'bg-bg-card border border-line-card',
        busy && 'opacity-60 cursor-wait',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-fly-sm transition-transform duration-200',
          checked ? 'translate-x-[22px]' : 'translate-x-0.5',
        )}
      />
    </button>
  );
}

export default MyEsims;
