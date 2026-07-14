import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Zap, Gift, ShieldCheck } from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { ArrowChip } from '../components/ui/ArrowChip';
import { goBack } from '../lib/nav';
import { tg } from '../lib/tg';
import { PRODUCTS, CATALOG_KEYS, BrandBadge } from '../data/giftProducts';

// Каталог подарочных сертификатов. Продукты идут ГОРИЗОНТАЛЬНО (свайп вбок),
// тап → тот же экран покупки, что у Apple (generic GiftService).
function Certificates() {
  const navigate = useNavigate();

  const open = (p) => {
    tg.hapticImpact('light');
    navigate(p.route || `/certificates/${p.key}`);
  };

  const items = CATALOG_KEYS.map((k) => PRODUCTS[k]).filter(Boolean);

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => goBack(navigate, '/')} onProfile={() => navigate('/profile')} />

      <div className="px-5 pt-2">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">Подарочные сертификаты</h1>
          <p className="mt-1 text-[16px] text-ink-muted leading-snug">
            Пополняй игры и сервисы рублями — код сразу после оплаты
          </p>
        </motion.div>
      </div>

      {/* Вертикальный список продуктов — широкие прямоугольники, идут вниз */}
      <div className="mt-5 px-5 space-y-3">
        {items.map((p, i) => (
          <motion.button
            key={p.key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1], delay: 0.04 + i * 0.045 }}
            whileTap={{ scale: 0.985 }}
            onClick={() => open(p)}
            className="relative w-full text-left rounded-[22px] overflow-hidden glass group flex items-center gap-4 px-4 py-3.5"
            style={{
              border: 'none',
              boxShadow: '0 14px 36px -18px rgba(109,85,255,0.28)',
            }}
          >
            {/* тематическое свечение под бренд */}
            <div
              aria-hidden
              className="absolute -top-10 -left-8 w-40 h-40 rounded-full blur-2xl pointer-events-none opacity-35"
              style={{ background: 'radial-gradient(circle, rgba(120,88,255,0.22) 0%, transparent 65%)' }}
            />
            <BrandBadge product={p} size={54} className="relative z-[1]" />
            <div className="relative z-[1] flex-1 min-w-0">
              <p className="text-[17px] font-bold text-ink leading-tight tracking-tight">{p.name}</p>
              <p className="mt-0.5 text-[12.5px] text-ink-muted leading-snug line-clamp-1">
                {p.subtitle.split('\n')[0].replace(/ —$/, '')}
              </p>
            </div>
            <ArrowChip className="relative z-[1] group-active:bg-violet-deep transition-colors shrink-0" />
          </motion.button>
        ))}
      </div>

      {/* Почему это удобно */}
      <div className="px-5 mt-4">
        <div className="rounded-xl bg-bg-card px-4 py-3.5 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <Zap size={15} strokeWidth={2.2} className="shrink-0 mt-0.5 text-violet" />
            <p className="text-[13px] text-ink-muted leading-snug">Код приходит моментально — сразу после оплаты</p>
          </div>
          <div className="flex items-start gap-2.5">
            <Gift size={15} strokeWidth={2.2} className="shrink-0 mt-0.5 text-violet" />
            <p className="text-[13px] text-ink-muted leading-snug">Любой сертификат можно купить в подарок другу</p>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck size={15} strokeWidth={2.2} className="shrink-0 mt-0.5 text-violet" />
            <p className="text-[13px] text-ink-muted leading-snug">Оплата картой РФ, СБП, криптой или зарубежной картой</p>
          </div>
        </div>

        <p className="mt-5 px-2 text-[12px] text-ink-soft text-center leading-relaxed">
          Свайпни ленту вбок — выбери сервис и номинал
        </p>
      </div>
    </Screen>
  );
}

export default Certificates;
