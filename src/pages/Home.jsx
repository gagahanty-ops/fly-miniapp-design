import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Gift } from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { BottomTabBar } from '../components/tg/BottomTabBar';
import { Skeleton } from '../components/ui/Skeleton';
import { FadeSwap } from '../components/ui/FadeSwap';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { tg } from '../lib/tg';
import { adminCheckAdmin, cachedGetCountries, listIncomingEsimGifts } from '../api';
import { goBack } from '../lib/nav';

const POPULAR_CODES = ['TR', 'AE', 'TH', 'GE'];

function Home() {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [popular, setPopular] = useState([]);
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [incomingGiftsCount, setIncomingGiftsCount] = useState(0);

  useEffect(() => {
    adminCheckAdmin().then((r) => setIsAdmin(r?.is_admin === true)).catch(() => {});
    listIncomingEsimGifts()
      .then((data) => setIncomingGiftsCount(Array.isArray(data) ? data.length : 0))
      .catch(() => {});
    cachedGetCountries('', false)
      .then((data) => {
        if (!data) return;
        const map = {};
        data.forEach((c) => {
          map[c.code?.toUpperCase()] = c;
        });
        setPopular(POPULAR_CODES.map((code) => map[code]).filter(Boolean));
      })
      .catch(() => {});
  }, []);

  return (
    <>
      <Screen bottomBar={<BottomTabBar activeTab="home" firstTab="esims" />}>
        <PageHeader
          onBack={() => goBack(navigate, '/')}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
          onGifts={() => navigate('/esim/gifts')}
        />

        <div className="px-safe pt-2 pb-8">
          {/* HERO image card */}
          <motion.div>
            <div className="fly-hero-card-inner">
              <img
                src="/esim_1.webp"
                alt=""
                loading="lazy"
                decoding="async"
                className="fly-hero-card-visual block w-full h-auto pointer-events-none select-none"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="fly-hero-card-copy px-5 py-4 text-center">
                <h1 className="text-[20px] font-bold text-ink leading-tight tracking-tight">
                  eSIM для путешествий
                </h1>
                <p className="mt-0.5 text-[13px] text-ink-muted leading-snug">
                  Оставайтесь онлайн за границей с арендой eSIM
                </p>
              </div>
            </div>
          </motion.div>

          {/* Incoming gift banner */}
          {incomingGiftsCount > 0 && (
            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              whileTap={{ scale: 0.985 }}
              onClick={() => { tg.hapticImpact('light'); navigate('/esim/gifts/incoming'); }}
              className="mt-4 w-full flex items-center gap-3 p-4 rounded-xl bg-violet/10 border border-violet/20 text-left active:bg-violet/15"
            >
              <div className="shrink-0 w-11 h-11 rounded-full bg-violet text-white grid place-items-center shadow-fly-sm">
                <Gift size={20} strokeWidth={2.2} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-bold text-ink leading-tight">
                  Вам подарили eSIM ({incomingGiftsCount})
                </p>
                <p className="text-[12px] text-ink-muted mt-0.5">
                  Нажмите, чтобы активировать
                </p>
              </div>
              <ArrowRight size={18} strokeWidth={2.4} className="text-violet shrink-0" />
            </motion.button>
          )}

          {/* CTA */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              tg.hapticImpact('medium');
              navigate('/countries');
            }}
            className="mt-4 w-full h-[52px] rounded-xl bg-violet text-white font-semibold text-[16px] shadow-fly-md inline-flex items-center justify-center gap-2"
          >
            Получить новую eSIM
            <ArrowRight size={18} strokeWidth={2.4} />
          </motion.button>

          {/* Popular */}
          <div className="mt-6">
            <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
              Популярные направления
            </p>
            <FadeSwap swapKey={popular.length > 0 ? 'ready' : 'loading'} duration={0.22}>
              {popular.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {popular.map((c) => {
                    const code = c.code?.toLowerCase();
                    return (
                      <button
                        key={c.id}
                        onClick={() => {
                          tg.hapticImpact('light');
                          navigate(`/plans/${c.id}`);
                        }}
                        className="flex flex-col items-center gap-2 p-3.5 rounded-xl bg-bg-card border border-line-card active:scale-[0.97] transition-transform"
                      >
                        {code && code.length === 2 ? (
                          <img
                            src={`https://flagcdn.com/w160/${code}.png`}
                            alt={c.code}
                            className="w-12 h-8 rounded-md object-cover shadow-fly-sm"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <span className="text-[28px] leading-none">🌐</span>
                        )}
                        <span className="text-[13px] font-semibold text-ink text-center">
                          {c.name_ru || c.name}
                        </span>
                        {c.min_price && parseFloat(c.min_price) > 0 && (
                          <span className="text-[11px] text-ink-soft -mt-1">
                            от {parseFloat(c.min_price).toFixed(0)} ₽
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5" aria-hidden>
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="flex flex-col items-center gap-2 p-3.5 rounded-xl bg-bg-card border border-line-card"
                    >
                      <Skeleton className="w-12 h-8 rounded-md" />
                      <Skeleton className="h-3.5 w-2/3 rounded" />
                      <Skeleton className="h-3 w-1/3 rounded" />
                    </div>
                  ))}
                </div>
              )}
            </FadeSwap>
          </div>

          {/* Steps */}
          <motion.div
            className="mt-6 rounded-xl bg-bg-card overflow-hidden"
          >
            {[
              { n: 1, title: 'Выберите локацию', desc: 'Выберите страну, регион или глобальный тариф.' },
              { n: 2, title: 'Выберите тариф', desc: 'Сколько данных вам нужно и на какой срок.' },
              { n: 3, title: 'Получите eSIM', desc: 'Оплатите и получите QR-код для активации.' },
            ].map((s, i, arr) => (
              <div
                key={s.n}
                className={`flex items-start gap-4 px-4 py-4 ${i < arr.length - 1 ? 'border-b border-line-card' : ''}`}
              >
                <div className="shrink-0 w-7 h-7 rounded-full bg-violet flex items-center justify-center mt-0.5">
                  <span className="text-[13px] font-bold text-white">{s.n}</span>
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-ink leading-tight">{s.title}</p>
                  <p className="mt-0.5 text-[12px] text-ink-muted leading-snug">{s.desc}</p>
                </div>
              </div>
            ))}
          </motion.div>

          {isAdmin && (
            <button
              onClick={() => navigate('/admin')}
              className="mt-4 w-full h-11 rounded-full bg-violet/10 text-violet text-[13px] font-semibold border border-violet/20"
            >
              Открыть админ-панель
            </button>
          )}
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

export default Home;
