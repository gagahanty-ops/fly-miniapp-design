import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Gift, Globe, Check, RefreshCw } from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { listIncomingEsimGifts, claimEsimGift } from '../api';
import { goBack } from '../lib/nav';

function formatDataShort(mb) {
  if (!mb) return '—';
  return mb >= 1024 ? `${(mb / 1024).toFixed(0)} ГБ` : `${mb} МБ`;
}

function FlagThumb({ code }) {
  const lc = code?.toLowerCase();
  const isFlag = lc && lc.length === 2 && /^[a-z]{2}$/.test(lc);
  return (
    <div className="shrink-0 w-12 h-12 rounded-xl overflow-hidden bg-bg-elev grid place-items-center">
      {isFlag ? (
        <img src={`https://flagcdn.com/w160/${lc}.png`} alt="" className="w-full h-full object-cover" loading="lazy" />
      ) : (
        <Globe size={22} strokeWidth={2} className="text-violet" />
      )}
    </div>
  );
}

function EsimGiftsIncoming() {
  const navigate = useNavigate();
  const [gifts, setGifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(null); // gift id being claimed

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listIncomingEsimGifts();
      setGifts(Array.isArray(data) ? data : []);
    } catch (err) {
      setGifts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const handleClaim = async (giftId) => {
    if (claiming) return;
    tg.hapticImpact('medium');
    setClaiming(giftId);
    try {
      const res = await claimEsimGift(giftId);
      tg.hapticNotify('success');
      if (res?.order_id) {
        navigate(`/order/${res.order_id}`);
      } else {
        navigate('/my-esims');
      }
    } catch (err) {
      tg.hapticNotify('error');
      alert(err?.message || 'Не удалось активировать подарок');
      setClaiming(null);
      await refresh();
    }
  };

  return (
    <Screen>
      <PageHeader onBack={() => goBack(navigate, '/esim')} onProfile={() => navigate('/profile')} />

      <div className="px-safe pt-2 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">
            Подарки для вас
          </h1>
          <p className="mt-1 text-[14px] text-ink-muted leading-snug">
            Активируйте eSIM, отправленные друзьями
          </p>
        </motion.div>

        {loading ? (
          <div className="mt-6 space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
        ) : gifts.length === 0 ? (
          <div className="mt-6 rounded-xl bg-bg-card p-8 text-center">
            <Gift size={32} strokeWidth={1.6} className="mx-auto mb-3 text-ink-soft" />
            <p className="text-[15px] font-semibold text-ink mb-1">Подарков нет</p>
            <p className="text-[13px] text-ink-muted leading-snug">
              Здесь появятся eSIM, которые отправят вам друзья
            </p>
            <button
              onClick={refresh}
              className="mt-5 inline-flex items-center gap-2 px-4 h-10 rounded-full bg-bg-elev text-ink-muted text-[13px] font-semibold"
            >
              <RefreshCw size={14} strokeWidth={2.4} />
              Обновить
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {gifts.map((g) => (
              <IncomingGiftCard
                key={g.id}
                gift={g}
                claiming={claiming === g.id}
                disabled={!!claiming && claiming !== g.id}
                onClaim={() => handleClaim(g.id)}
              />
            ))}
          </div>
        )}
      </div>
    </Screen>
  );
}

function IncomingGiftCard({ gift, claiming, disabled, onClaim }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-xl bg-bg-card border border-line-card p-4"
    >
      <div className="flex items-center gap-3">
        <FlagThumb code={gift.country_code} />
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-semibold text-ink truncate">
            {gift.country_name || 'eSIM'}
          </p>
          <p className="text-[12px] text-ink-muted">
            {formatDataShort(gift.data_mb)} · {gift.duration_days} дн.
          </p>
        </div>
        <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-violet/10 text-violet px-2 py-1 rounded-full">
          <Gift size={10} strokeWidth={2.6} />
          Подарок
        </span>
      </div>

      <p className="mt-3 text-[12px] text-ink-muted">
        От <span className="font-semibold text-ink">{gift.sender_display || '—'}</span>
      </p>

      {gift.message && (
        <div className="mt-3 px-3.5 py-2.5 rounded-lg bg-violet/10">
          <p className="text-[13px] text-ink leading-snug">{gift.message}</p>
        </div>
      )}

      <motion.button
        whileTap={!disabled ? { scale: 0.985 } : undefined}
        onClick={onClaim}
        disabled={disabled}
        className={cn(
          'mt-4 w-full h-12 rounded-xl text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-colors',
          disabled
            ? 'bg-bg-elev text-ink-soft'
            : 'bg-violet text-white shadow-fly-md active:bg-violet-deep',
        )}
      >
        {claiming ? (
          <>
            <RefreshCw size={16} strokeWidth={2.4} className="animate-spin" />
            Активация…
          </>
        ) : (
          <>
            <Check size={16} strokeWidth={2.6} />
            Принять и активировать
          </>
        )}
      </motion.button>
    </motion.div>
  );
}

export default EsimGiftsIncoming;
