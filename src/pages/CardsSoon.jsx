import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CreditCard, Sparkles } from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { goBack } from '../lib/nav';

// Заглушка раздела «Карты» — показывается до запуска карточного эмитента.
// Когда карты пойдут в прод — в App.jsx вернуть оригинальные маршруты
// (Cards / CardSelect / CardCheckout / CardDetail / CardHistory /
// CardsGifts) и снять алиас на эту страницу.
function CardsSoon() {
  const navigate = useNavigate();

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => goBack(navigate, '/')} />
      <div className="px-safe pt-2 pb-10 min-h-[80vh] flex flex-col items-center justify-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[360px]"
        >
          <div className="relative mx-auto mb-6 w-24 h-24 rounded-3xl bg-gradient-to-br from-violet to-violet-deep grid place-items-center shadow-fly-md">
            <CreditCard size={40} strokeWidth={1.8} className="text-white" />
            <span className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-success grid place-items-center shadow-fly-sm">
              <Sparkles size={16} strokeWidth={2.2} className="text-white" />
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet/10 text-violet text-[11px] font-bold uppercase tracking-widest mb-3">
            <Sparkles size={11} strokeWidth={2.5} />
            Скоро
          </span>

          <h1 className="text-[26px] font-extrabold text-ink tracking-tight leading-tight">
            FLY Карты
          </h1>
          <p className="mt-3 text-[14px] text-ink-muted leading-snug">
            Готовим запуск виртуальных карт для оплаты подписок и сервисов
            по всему миру. Подключение, выпуск и пополнение — прямо из бота.
          </p>

          <div className="mt-6 rounded-xl bg-bg-card border border-line-card p-4 text-left">
            <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
              Что будет
            </p>
            <ul className="space-y-2 text-[13px] text-ink-muted leading-snug">
              <li className="flex gap-2">
                <span className="text-violet font-bold">•</span>
                Выпуск виртуальной карты за пару минут
              </li>
              <li className="flex gap-2">
                <span className="text-violet font-bold">•</span>
                Оплата подписок в долларах и евро
              </li>
              <li className="flex gap-2">
                <span className="text-violet font-bold">•</span>
                Пополнение с баланса бота
              </li>
              <li className="flex gap-2">
                <span className="text-violet font-bold">•</span>
                Карта в подарок — другу или себе
              </li>
            </ul>
          </div>

          <p className="mt-5 text-[12px] text-ink-soft">
            Следите за анонсами в канале FLY
          </p>
        </motion.div>
      </div>
    </Screen>
  );
}

export default CardsSoon;
