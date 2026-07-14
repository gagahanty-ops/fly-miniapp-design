import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Gift,
  Check,
  AlertCircle,
  Calendar,
  Database,
  Smartphone,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { FadeSwap } from '../components/ui/FadeSwap';
import { tg } from '../lib/tg';
import { getVpnGift, activateVpnGift } from '../api';
import { goBack } from '../lib/nav';

function VpnGiftActivate() {
  const navigate = useNavigate();
  const { giftHash } = useParams();

  const [gift, setGift] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const g = await getVpnGift(giftHash);
        if (!mounted) return;
        setGift(g);
        if (g.status === 'activated') setDone(true);
      } catch (e) {
        setErr(e.message || 'Подарок не найден');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [giftHash]);

  const handleActivate = async () => {
    if (busy) return;
    tg.hapticImpact('medium');
    setBusy(true);
    setErr('');
    try {
      await activateVpnGift(giftHash);
      tg.hapticNotify('success');
      setDone(true);
      setTimeout(() => navigate('/vpn/keys', { replace: true }), 1000);
    } catch (e) {
      setErr(e.message || 'Не удалось активировать подарок');
      tg.hapticNotify('error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen contentClassName="pb-cta-screen">
      <PageHeader onBack={() => goBack(navigate)} />

      <div className="px-safe pt-2 pb-8">
        <FadeSwap swapKey={loading ? 'loading' : err && !gift ? 'error' : done ? 'done' : gift ? 'ready' : 'empty'}>
        {loading ? (
          <div className="rounded-xl bg-bg-card p-8 text-center">
            <p className="text-[14px] text-ink-muted">Загружаем подарок…</p>
          </div>
        ) : err && !gift ? (
          <motion.div
            className="rounded-xl bg-bg-card p-8 text-center"
          >
            <span className="inline-flex w-16 h-16 rounded-full bg-error/10 text-error items-center justify-center mb-4">
              <AlertCircle size={32} strokeWidth={2} />
            </span>
            <h1 className="text-[20px] font-bold text-ink leading-tight tracking-tight">
              Подарок не найден
            </h1>
            <p className="mt-2 text-[14px] text-ink-muted">{err}</p>
            <button
              onClick={() => navigate('/vpn')}
              className="mt-5 w-full h-12 rounded-xl bg-bg border border-line-card text-ink text-[14px] font-semibold"
            >
              На главную VPN
            </button>
          </motion.div>
        ) : done ? (
          <motion.div
            className="relative aurora-pulse"
          >
            <div
              className="relative rounded-[28px] overflow-hidden text-white px-5 py-10 text-center"
              style={{
                background:
                  'linear-gradient(135deg, rgba(34,197,94,0.95) 0%, rgba(16,148,72,0.92) 100%)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.10), 0 24px 64px rgba(34,197,94,0.32)',
              }}
            >
              <div
                aria-hidden
                className="absolute -top-16 -left-12 w-56 h-56 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(220,255,220,0.35) 0%, transparent 65%)',
                }}
              />
              <span className="relative inline-flex w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-md items-center justify-center border border-white/30 shadow-fly-md">
                <Check size={42} strokeWidth={2.4} />
              </span>
              <h1 className="mt-5 text-[22px] font-bold leading-tight tracking-tight">
                Подписка активирована
              </h1>
              <p className="mt-2 text-[14px] text-white/85 max-w-[260px] mx-auto leading-snug">
                Переносим тебя в «Мои ключи» — там подписка, QR и кнопка импорта
              </p>
            </div>
          </motion.div>
        ) : gift ? (
          <>
            {/* Aurora hero */}
            <motion.div
              className="relative aurora-pulse"
            >
              <div
                className="relative rounded-[28px] overflow-hidden text-white px-5 py-8 text-center"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(109,75,255,0.95) 0%, rgba(76,40,196,0.92) 100%)',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(0,0,0,0.10), 0 24px 64px rgba(80,48,200,0.32)',
                }}
              >
                <div
                  aria-hidden
                  className="absolute -top-16 -left-12 w-56 h-56 rounded-full pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(220,180,255,0.35) 0%, transparent 65%)',
                  }}
                />
                <div
                  aria-hidden
                  className="absolute -bottom-20 -right-10 w-64 h-64 rounded-full pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(166,147,255,0.4) 0%, transparent 65%)',
                  }}
                />

                <span className="relative inline-flex w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-md items-center justify-center border border-white/30 shadow-fly-md">
                  <Gift size={42} strokeWidth={2} />
                </span>

                <p className="relative mt-4 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-widest">
                  <Sparkles size={11} strokeWidth={2.5} />
                  Подарок
                </p>

                <h1 className="relative mt-2 text-[24px] font-bold leading-tight tracking-tight">
                  Тебе подарок
                </h1>
                <p className="relative mt-1.5 text-[13.5px] text-white/85 max-w-[280px] mx-auto leading-snug">
                  Fly VPN: безлимитный трафик, VLESS/Reality
                </p>
              </div>
            </motion.div>

            {/* Gift details card */}
            <div className="mt-5 rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
              <div className="px-4 py-3.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                  <ShieldCheck size={14} strokeWidth={2} className="text-violet" />
                  Тариф
                </span>
                <p className="text-[14px] font-semibold text-ink">
                  {gift.tier_label}
                </p>
              </div>
              <div className="px-4 py-3.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                  <Calendar size={14} strokeWidth={2} className="text-violet" />
                  Срок
                </span>
                <p className="text-[14px] font-semibold text-ink">
                  {gift.plan_days} дней
                </p>
              </div>
              <div className="px-4 py-3.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                  <Smartphone size={14} strokeWidth={2} className="text-violet" />
                  Устройств
                </span>
                <p className="text-[14px] font-semibold text-ink">
                  до {gift.devices_max}
                </p>
              </div>
              <div className="px-4 py-3.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                  <Database size={14} strokeWidth={2} className="text-violet" />
                  Трафик
                </span>
                <p className="text-[14px] font-semibold text-violet">∞</p>
              </div>
            </div>

            <p className="mt-4 text-[12px] text-ink-soft text-center px-2 leading-relaxed">
              Без логов · возврат в течение 7 дней
            </p>

            {err && (
              <div className="mt-4 px-3 py-2.5 rounded-xl bg-error/10 text-error text-[13px]">
                {err}
              </div>
            )}
          </>
        ) : null}
        </FadeSwap>
      </div>

      {gift && !done && !loading && (
        <MainButton
          text={busy ? 'Активируем…' : 'Активировать подарок'}
          onClick={handleActivate}
          loading={busy}
          disabled={busy}
        />
      )}
    </Screen>
  );
}

export default VpnGiftActivate;
