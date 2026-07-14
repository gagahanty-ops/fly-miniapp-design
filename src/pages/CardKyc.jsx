import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import snsWebSdk from '@sumsub/websdk';
import { ShieldCheck, AlertCircle, Check, Gift } from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { tg } from '../lib/tg';
import { getKycAccessToken, getKycStatus } from '../api';
import { useCardRates } from '../lib/cbrRate';
import { cardsTariffsMock } from '../data/cardsMocks';
import { goBack } from '../lib/nav';

const POLL_MS = 4000;

// Дизайнерские фейсы карт: 1=premium(gold), 2=travel(blue), 3=business(violet)
const FACE_IMG = {
  premium: '/card1_face.webp',
  travel: '/card2_face.webp',
  business: '/card3_face.webp',
};
// Имена карт — дословно из Xmind заказчика.
const BANNER_NAME = {
  premium: 'Физическая карта',
  travel: 'Карта для путешествий',
  business: 'Карта для подписок',
};

// Тематическая амбиентность страницы (акцент / мягкий тон / свечение) по
// тарифу. Реальные фейсы карт остаются в полном цвете — красим только
// фон-подсветку и текстовые акценты. Стиль «Плати по миру»: чисто и премиально.
const THEME = {
  premium: { accent: '#D6B36B', soft: 'rgba(214,179,107,0.14)', blob: 'rgba(214,179,107,0.22)' },
  travel: { accent: '#8FA8F5', soft: 'rgba(126,155,240,0.14)', blob: 'rgba(126,155,240,0.25)' },
  business: { accent: '#8A7CFF', soft: 'rgba(138,124,255,0.14)', blob: 'rgba(138,124,255,0.25)' },
};
// Подарочный flow без тарифа — нейтральная фиолетовая амбиентность бренда.
const THEME_DEFAULT = { accent: 'rgb(109,85,255)', soft: 'rgba(109,85,255,0.12)', blob: 'rgba(109,85,255,0.20)' };

function CardKyc() {
  const { tariffId } = useParams();
  const [searchParams] = useSearchParams();
  const giftId = searchParams.get('giftId');
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const sdkRef = useRef(null);
  const pollRef = useRef(null);

  const [status, setStatus] = useState('loading'); // loading | needs-verify | pending | approved | rejected | error
  const [error, setError] = useState(null);
  const { rates } = useCardRates();

  const tariff = tariffId ? cardsTariffsMock.find((t) => t.id === tariffId) : null;
  const theme = tariff ? THEME[tariff.id] : THEME_DEFAULT;
  // gift-flow не требует tariff — после approve бэк сам авто-клеймит, мы
  // просто возвращаем юзера на /cards чтобы он увидел появившуюся карту.
  const isGiftFlow = !!giftId;

  const onApproved = () => {
    if (isGiftFlow) {
      navigate('/cards', { replace: true });
    } else {
      navigate(`/cards/checkout/${tariffId}`, { replace: true });
    }
  };

  // Если юзер уже approved — сразу пускаем дальше.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await getKycStatus();
        if (cancelled) return;
        if (s.status === 'approved') {
          onApproved();
          return;
        }
        setStatus(s.status === 'rejected' ? 'rejected' : 'needs-verify');
      } catch (e) {
        if (!cancelled) {
          if (import.meta.env?.DEV) console.warn('kyc status failed', e);
          setError('Не удалось получить статус верификации. Попробуйте ещё раз.');
          setStatus('error');
        }
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tariffId, giftId, navigate]);

  const launchSdk = async () => {
    try {
      tg.hapticImpact('light');
      setError(null);
      const { token } = await getKycAccessToken();
      const instance = snsWebSdk
        .init(token, async () => {
          const fresh = await getKycAccessToken();
          return fresh.token;
        })
        .withConf({ lang: 'ru' })
        .withOptions({ addViewportTag: false, adaptIframeHeight: true })
        .on('idCheck.onError', (e) => {
          if (import.meta.env?.DEV) console.warn('sumsub error', e);
        })
        .on('idCheck.onApplicantStatusChanged', () => {
          // Sumsub поменял статус — пуллим бэк.
        })
        .build();
      sdkRef.current = instance;
      instance.launch(`#sumsub-websdk-container`);
      setStatus('pending');

      // Поллим /kyc/status — как только webhook прошёл на бэке и статус
      // approved, редиректим на оплату карты.
      pollRef.current = setInterval(async () => {
        try {
          const s = await getKycStatus();
          if (s.status === 'approved') {
            clearInterval(pollRef.current);
            tg.hapticNotify('success');
            onApproved();
          } else if (s.status === 'rejected') {
            setStatus('rejected');
          }
        } catch {}
      }, POLL_MS);
    } catch (e) {
      if (import.meta.env?.DEV) console.warn('kyc launch failed', e);
      setError('Не удалось запустить верификацию. Попробуйте ещё раз.');
      setStatus('error');
      tg.hapticNotify('error');
    }
  };

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // Без tariff и без gift — нечего верифицировать, отправляем в каталог.
  if (!tariff && !isGiftFlow) return <Navigate to="/cards/select" replace />;

  return (
    <>
      <Screen contentClassName="pb-cta-screen">
        <PageHeader
          onBack={() => goBack(navigate)}
          onProfile={() => navigate('/profile')}
        />

        <div className="px-safe pt-2 pb-8">
          <div className="flex items-center justify-center" style={{ height: 120 }}>
            <div className="relative" style={{ width: 120, height: 120 }}>
              <div className="absolute inset-0 rounded-full" style={{ background: theme.soft }} />
              <div className="absolute inset-[16px] rounded-full" style={{ background: theme.blob }} />
              <div className="absolute inset-[32px] rounded-full shadow-fly-md flex items-center justify-center" style={{ background: theme.accent }}>
                <ShieldCheck size={28} strokeWidth={2.2} className="text-white" />
              </div>
            </div>
          </div>

          <h2 className="mt-2 text-[22px] font-bold text-ink text-center tracking-tight">
            Верификация личности
          </h2>
          <p className="mt-1.5 text-[14px] text-ink-muted text-center leading-snug px-6">
            {isGiftFlow
              ? 'Чтобы получить подаренную карту, подтвердите личность. Проходится один раз — для всех карт.'
              : 'Для выпуска виртуальной карты нужно подтвердить личность. Проходится один раз — для всех карт.'}
          </p>

          {/* Превью: тариф для обычного flow, иконка-подарок для gift-flow */}
          {tariff ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative mt-5 rounded-2xl overflow-hidden border border-line-card bg-bg-card"
              style={{ boxShadow: '0 14px 32px -18px rgba(0,0,0,0.45)' }}
            >
              {/* Мягкое тематическое свечение в углу — фон-подсветка, не перекрашивает контент */}
              <div
                aria-hidden
                className="pointer-events-none absolute -right-6 -top-10 w-40 h-40 rounded-full blur-2xl"
                style={{ background: theme.blob }}
              />
              <div className="relative p-4 flex items-center gap-4">
                {/* Реальный дизайнерский фейс карты — крупно и глянцево */}
                <div
                  className="shrink-0 overflow-hidden"
                  style={{ width: 108, height: 68, borderRadius: 12, boxShadow: '0 8px 20px -8px rgba(0,0,0,0.5)' }}
                >
                  <img src={FACE_IMG[tariff.id]} alt="" className="block w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-bold text-ink leading-tight">{BANNER_NAME[tariff.id]}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[12px] font-semibold tabular-nums" style={{ color: theme.accent }}>
                      {rates[tariff.id]}
                    </span>
                    {tariff.id === 'premium' && (
                      <span
                        className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full shrink-0 leading-none"
                        style={{ background: 'rgba(214,179,107,0.18)', color: '#D6B36B' }}
                      >
                        Лучший курс
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="mt-5 rounded-xl bg-violet/10 p-4 flex items-center gap-3">
              <div className="shrink-0 w-10 h-10 rounded-xl bg-violet/15 text-violet grid place-items-center">
                <Gift size={20} strokeWidth={2.2} />
              </div>
              <p className="text-[13px] text-ink leading-snug">
                После верификации карта-подарок автоматически выпустится на ваш аккаунт.
              </p>
            </div>
          )}

          {/* Подсказки */}
          {status === 'needs-verify' && (
            <div className="mt-5 space-y-2">
              <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider">
                Что понадобится
              </p>
              <ul className="space-y-2 text-[14px] text-ink-muted leading-snug">
                <li className="flex items-start gap-2.5">
                  <Check size={14} strokeWidth={2.5} className="text-violet mt-0.5 shrink-0" />
                  Паспорт, ID-карта или водительские права
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={14} strokeWidth={2.5} className="text-violet mt-0.5 shrink-0" />
                  Камера телефона для селфи
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={14} strokeWidth={2.5} className="text-violet mt-0.5 shrink-0" />
                  Хорошее освещение и пара минут времени
                </li>
              </ul>
            </div>
          )}

          {status === 'rejected' && (
            <div className="mt-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-error/10 border border-error/20">
              <AlertCircle size={16} strokeWidth={2.2} className="text-error mt-0.5 shrink-0" />
              <p className="text-[13px] text-error leading-snug">
                Предыдущая верификация не прошла. Можно попробовать ещё раз — нажмите «Пройти верификацию».
              </p>
            </div>
          )}

          {error && (
            <div className="mt-3 flex items-start gap-2.5 p-3.5 rounded-xl bg-error/10 border border-error/20">
              <AlertCircle size={16} strokeWidth={2.2} className="text-error mt-0.5 shrink-0" />
              <p className="text-[13px] text-error leading-snug">{error}</p>
            </div>
          )}

          {/* Контейнер Sumsub WebSDK — пока скрыт, появляется после launch */}
          <div
            id="sumsub-websdk-container"
            ref={containerRef}
            className="mt-5"
            style={{ minHeight: status === 'pending' ? 400 : 0 }}
          />

          {(status === 'needs-verify' || status === 'rejected' || status === 'error') && (
            <p className="mt-5 px-2 text-[12px] text-ink-soft text-center leading-relaxed">
              Принимаем документы из множества стран — паспорт, ID-карта или водительские права.
            </p>
          )}
        </div>
      </Screen>

      {(status === 'needs-verify' || status === 'rejected' || status === 'error') && (
        <MainButton
          text={status === 'rejected' ? 'Попробовать ещё раз' : 'Пройти верификацию'}
          onClick={launchSdk}
          visible
          color="violet"
        />
      )}
    </>
  );
}

export default CardKyc;
