import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Copy,
  Check,
  Smartphone,
  Home as HomeIcon,
  AlertCircle,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { Badge } from '../components/ui/Badge';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { getOrder } from '../api';
import { goBack } from '../lib/nav';
import { PaymentOpenLink } from '../components/PaymentOpenLink';
import { forgetPaymentUrl, recallPaymentUrl } from '../lib/payFlow';

function parseLpa(lpa) {
  if (!lpa) return { smdp: null, code: null };
  let s = String(lpa).trim();
  const inner = s.indexOf('LPA:', 4);
  if (inner > 0) s = s.slice(inner);
  const body = s.startsWith('LPA:') ? s.slice(4) : s;
  const parts = body.split('$');
  return { smdp: parts[1] || null, code: parts[2] || null };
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
    try {
      window.location.href = s;
      return true;
    } catch (_) {
      return false;
    }
  }
  return false;
}

const STATUS_MAP = {
  pending: { label: 'Ожидание оплаты', tone: 'warning' },
  paid: { label: 'Оплачено', tone: 'violet' },
  completed: { label: 'Готово', tone: 'success' },
  failed: { label: 'Ошибка', tone: 'error' },
};

function OrderStatus() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState('');
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const fetchOrder = async () => {
    try {
      const data = await getOrder(orderId);
      setOrder(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [orderId]);

  useEffect(() => {
    if (order?.status !== 'pending' && order?.status !== 'paid') return;
    const interval = setInterval(fetchOrder, 5000);
    return () => clearInterval(interval);
  }, [order?.status, orderId]);

  useEffect(() => {
    if (order?.status && order.status !== 'pending') {
      forgetPaymentUrl(orderId);
    }
  }, [order?.status, orderId]);

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(label);
      setTimeout(() => setCopied(''), 2000);
      tg.hapticNotify('success');
    });
  };

  if (loading) {
    return (
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => goBack(navigate, '/')} />
        <div className="flex flex-col items-center justify-center py-24">
          <Loader2 size={32} strokeWidth={2} className="text-violet animate-spin" />
          <p className="mt-4 text-[14px] text-ink-muted">Загрузка заказа...</p>
        </div>
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => goBack(navigate, '/')} />
        <div className="px-safe pt-2 pb-8">
          <div className="rounded-xl bg-bg-card py-12 text-center">
            <div className="w-14 h-14 rounded-full bg-error/10 grid place-items-center mx-auto mb-3">
              <AlertCircle size={22} strokeWidth={2.2} className="text-error" />
            </div>
            <p className="text-[14px] text-ink-muted">{error}</p>
          </div>
          <button
            onClick={() => navigate('/')}
            className="mt-4 w-full h-[52px] rounded-xl bg-violet text-white text-[16px] font-semibold shadow-fly-md"
          >
            На главную
          </button>
        </div>
      </Screen>
    );
  }

  const status = STATUS_MAP[order?.status] || STATUS_MAP.pending;
  const isPending = order?.status === 'pending';
  const isCompleted = order?.status === 'completed';
  const isFailed = order?.status === 'failed';
  const code = order?.country_code?.toLowerCase();
  const isFlag = code && code.length === 2 && /^[a-z]{2}$/.test(code);

  const lpa = parseLpa(order?.qr_code_data);
  const smdp = order?.smdp_address || lpa.smdp;
  const actCode = lpa.code;
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;

  const connectEsim = () => {
    tg.hapticImpact('medium');
    const ok = installEsim(order.qr_code_data);
    if (!ok) {
      alert('Установка в один тап недоступна на этом устройстве. Отсканируйте QR-код ниже или введите данные вручную.');
    }
  };

  return (
    <>
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader
          onBack={() => goBack(navigate, '/')}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          {/* Hero status */}
          <motion.div
            className="relative rounded-[28px] overflow-hidden text-white px-5 py-7 text-center"
            style={{
              background: isFailed
                ? 'linear-gradient(135deg, rgba(239,68,68,0.95) 0%, rgba(190,40,40,0.92) 100%)'
                : isCompleted
                  ? 'linear-gradient(135deg, rgba(34,197,94,0.95) 0%, rgba(22,150,68,0.92) 100%)'
                  : 'linear-gradient(135deg, rgba(109,75,255,0.95) 0%, rgba(76,40,196,0.92) 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.10), 0 24px 64px rgba(80,48,200,0.32)',
            }}
          >
            <div
              aria-hidden
              className="absolute -top-16 -left-12 w-56 h-56 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.25) 0%, transparent 65%)' }}
            />
            <div
              aria-hidden
              className="absolute -bottom-20 -right-10 w-64 h-64 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 65%)' }}
            />

            <div className="relative flex flex-col items-center">
              <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md grid place-items-center border border-white/30">
                {isCompleted ? (
                  <CheckCircle2 size={40} strokeWidth={2} />
                ) : isFailed ? (
                  <XCircle size={40} strokeWidth={2} />
                ) : (
                  <Loader2 size={40} strokeWidth={2} className="animate-spin" />
                )}
              </div>
              <h1 className="mt-4 text-[24px] font-bold tracking-tight leading-tight">
                {isCompleted ? 'eSIM готова!' : isFailed ? 'Ошибка оплаты' : 'Обработка заказа'}
              </h1>
              <p className="mt-1 text-[13px] text-white/85">
                {isCompleted
                  ? 'Можно подключать eSIM на устройстве'
                  : isFailed
                    ? 'Платёж не прошёл — попробуйте ещё раз'
                    : 'Это займёт несколько секунд'}
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-bold uppercase tracking-wider">
                {status.label}
              </div>
            </div>
          </motion.div>

          {/* Order info */}
          <div className="mt-4 rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-[13px] text-ink-muted">Заказ</span>
              <span className="text-[14px] font-semibold text-ink tabular-nums">#{order?.id}</span>
            </div>
            {order?.country_name && (
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[13px] text-ink-muted">Страна</span>
                <span className="text-[14px] font-semibold text-ink inline-flex items-center gap-2">
                  {isFlag && (
                    <img
                      src={`https://flagcdn.com/w40/${code}.png`}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-5 h-3.5 rounded-sm object-cover"
                    />
                  )}
                  {order.country_name}
                </span>
              </div>
            )}
            {order?.plan_name && (
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[13px] text-ink-muted">Тариф</span>
                <span className="text-[14px] font-semibold text-ink">{order.plan_name}</span>
              </div>
            )}
          </div>

          {isPending && (
            <PaymentOpenLink
              url={location.state?.paymentUrl || recallPaymentUrl(orderId)}
              className="mt-4"
            />
          )}

          {/* eSIM details when completed */}
          {isCompleted && order?.qr_code_data && (
            <>
              {/* Connect button */}
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={connectEsim}
                className="mt-4 w-full h-[52px] rounded-xl bg-violet text-white text-[16px] font-semibold shadow-fly-md inline-flex items-center justify-center gap-2"
              >
                <Smartphone size={18} strokeWidth={2.4} />
                Подключить eSIM
              </motion.button>

              <p className="mt-2 text-[12px] text-ink-muted leading-snug px-1">
                {isIOS
                  ? 'Нажмите «Подключить», чтобы установить автоматически. Либо введите поля вручную (без LPA:1$).'
                  : 'Нажмите «Подключить» — на Android 11+ откроет системный мастер eSIM. Иначе отсканируйте QR-код ниже.'}
              </p>

              {/* SM-DP+ / Activation Code */}
              <p className="mt-5 text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
                Данные eSIM
              </p>
              <div className="rounded-xl bg-bg-card p-4 space-y-3">
                {smdp && (
                  <div>
                    <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-1">
                      SM-DP+ адрес
                    </p>
                    <button
                      onClick={() => copyToClipboard(smdp, 'smdp')}
                      className="w-full flex items-start gap-2 px-3 py-2.5 rounded-lg bg-bg-elev text-left active:bg-lavender-tint/40 transition-colors"
                    >
                      <span className="flex-1 min-w-0 text-[12px] font-mono text-ink break-all leading-snug">
                        {smdp}
                      </span>
                      <span className={cn('shrink-0 mt-0.5', copied === 'smdp' ? 'text-success' : 'text-violet')}>
                        {copied === 'smdp' ? <Check size={14} strokeWidth={2.5} /> : <Copy size={14} strokeWidth={2} />}
                      </span>
                    </button>
                  </div>
                )}
                {actCode && (
                  <div>
                    <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-1">
                      Код активации
                    </p>
                    <button
                      onClick={() => copyToClipboard(actCode, 'code')}
                      className="w-full flex items-start gap-2 px-3 py-2.5 rounded-lg bg-bg-elev text-left active:bg-lavender-tint/40 transition-colors"
                    >
                      <span className="flex-1 min-w-0 text-[12px] font-mono text-ink break-all leading-snug">
                        {actCode}
                      </span>
                      <span className={cn('shrink-0 mt-0.5', copied === 'code' ? 'text-success' : 'text-violet')}>
                        {copied === 'code' ? <Check size={14} strokeWidth={2.5} /> : <Copy size={14} strokeWidth={2} />}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* QR */}
              <div className="mt-3 rounded-xl bg-white p-5 flex flex-col items-center">
                <QRCodeSVG
                  value={order.qr_code_data}
                  size={200}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  level="M"
                />
                <p className="mt-3 text-[12px] text-[#555] text-center">
                  Отсканируйте для установки eSIM
                </p>
              </div>

              {/* Instructions */}
              <p className="mt-5 text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
                Инструкция по установке
              </p>
              <div className="rounded-xl bg-bg-card p-4 space-y-2.5">
                {[
                  'Откройте Настройки → Сотовая связь → Добавить eSIM',
                  'Выберите «Использовать QR-код»',
                  'Отсканируйте QR-код или введите данные вручную',
                  'Подтвердите установку и включите передачу данных',
                ].map((step, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-violet text-white text-[11px] font-bold grid place-items-center">
                      {i + 1}
                    </span>
                    <p className="text-[13px] text-ink-muted leading-snug">{step}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Home button */}
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              tg.hapticImpact('light');
              navigate('/');
            }}
            className="mt-5 w-full h-[52px] rounded-xl bg-bg-card border border-line-card text-ink text-[15px] font-semibold inline-flex items-center justify-center gap-2"
          >
            <HomeIcon size={16} strokeWidth={2.2} />
            На главную
          </motion.button>
        </div>
      </Screen>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

export default OrderStatus;
