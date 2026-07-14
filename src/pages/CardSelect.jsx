import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Check, Minus, SlidersHorizontal, CreditCard, Star, HelpCircle } from 'lucide-react';
import { Screen } from '../components/Screen';
import { ArrowChip } from '../components/ui/ArrowChip';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { cardsTariffsMock } from '../data/cardsMocks';
import { useCardRates } from '../lib/cbrRate';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { goBack } from '../lib/nav';

// Порядок из логики заказчика: физическая → путешествия → подписки.
const TARIFF_ORDER = ['premium', 'travel', 'business'];

// 3D-арт из оригинальных дизайнерских обложек (правая половина, без текста).
const ART = { premium: '/g1_art.webp', travel: '/g2_art.webp', business: '/g3_art.webp' };

// Дизайнерская обложка БЕЗ запечённых текстов (правая арт-часть + бесшовно
// достроенный фон) — тексты живые, ДОСЛОВНО из Xmind (требование заказчика).
// bg4: full-bleed — без прозрачных углов/полей, без светлых панелей-подложек
// макета и артефактных полос; «призрачные» скруглённые квадраты убраны.
// bg5 (travel/business): стёрты запечённые точки «....» — сливались с текстом
const CARD_ART = { premium: '/g1_bg5.webp', travel: '/g2_bg5.webp', business: '/g3_bg5.webp' };
// Пропорции фонов — резервируем высоту ряда ДО декодирования картинки,
// чтобы карточки не схлопывались при медленной сети.
const CARD_AR = { premium: '1000 / 501', travel: '1000 / 498', business: '1000 / 515' };

// Реальные обложки пластика для шапки таблицы сравнения.
const FACE_IMG = { premium: '/card1_face.webp', travel: '/card2_face.webp', business: '/card3_face.webp' };

// Фон карточки: слева темнее (под белый текст), справа светлее + световое
// пятно в правом верхнем углу — цвета сэмплированы из оригинального арта,
// чтобы врезка растворялась в фоне без швов.
const CARD_BG = {
  premium:
    'radial-gradient(120% 140% at 88% 0%, #e0cbae 0%, rgba(224,203,174,0) 58%), ' +
    'linear-gradient(104deg, #8a6c47 0%, #947550 45%, #b1946d 75%, #c9ae87 100%)',
  travel:
    'radial-gradient(130% 150% at 88% 0%, #a9b9ec 0%, rgba(169,185,236,0) 62%), ' +
    'linear-gradient(104deg, #2d4d8f 0%, #3a569e 40%, #5f78bb 64%, #8298d7 84%, #7089c9 100%)',
  business:
    'radial-gradient(130% 150% at 88% 0%, #b3a6f2 0%, rgba(179,166,242,0) 62%), ' +
    'linear-gradient(104deg, #7a62e2 0%, #8570e8 42%, #927fe9 66%, #a89bee 86%, #a494ec 100%)',
};

// Живые тексты карточек — дословно из Xmind заказчика.
const CARD_TEXT = {
  premium: {
    title: 'Физическая',
    desc: 'Пластиковая карта для оплат и снятия наличных за границей',
    badge: 'Доставка в ваш город',
    price: '14 990 ₽',
    pays: [],
  },
  travel: {
    title: 'Карта для путешествий',
    desc: 'Виртуальная карта для поездок, такси и оплат за границей',
    badge: 'Выпуск карты за 3 минуты',
    // «App Store» не влезает в нижнюю полосу без переноса — он остаётся
    // в таблице сравнения (строка App Store / iCloud).
    price: '3 990 ₽',
    pays: ['Apple Pay', 'G Pay'],
  },
  business: {
    title: 'Для подписок',
    desc: 'Оплата зарубежных сервисов, AI, игр и подписок',
    badge: 'Онлайн-оплаты по реквизитам',
    price: '1 990 ₽',
    pays: ['App Store'],
  },
};

// Маска арта: растворение влево в фон + мягкий низ (без жёсткой кромки).
// Глубина нижнего растворения своя: у travel запечённая подложка светлее
// всего — ей нужен самый глубокий фейд; у premium/business нижние объекты
// (курсор, наушники) растворяются до белой полосы цены, а не ложатся на неё.
// Растворяем арт со ВСЕХ сторон (лево/верх/низ), чтобы не было ни одной
// жёсткой кромки прямоугольника — 3D-объекты как будто парят в градиенте.
const ART_MASK = {
  premium: 'linear-gradient(to left, black 56%, transparent 92%), linear-gradient(to bottom, transparent 0%, black 12%), linear-gradient(to top, transparent 4%, black 20%)',
  travel: 'linear-gradient(to left, black 56%, transparent 92%), linear-gradient(to bottom, transparent 0%, black 12%), linear-gradient(to top, transparent 4%, black 26%)',
  business: 'linear-gradient(to left, black 56%, transparent 92%), linear-gradient(to bottom, transparent 0%, black 12%), linear-gradient(to top, transparent 4%, black 24%)',
};

// Короткие подписи колонок в таблице сравнения.
const COMPARE_NAMES = {
  premium: 'Физическая',
  travel: 'Путешествия',
  business: 'Подписки',
};

// Строки-критерии сравнения. Значение: строка — выводим текстом,
// true/false — галочка/прочерк. Значения короткие — чтобы 3 колонки
// помещались в ширину экрана без горизонтального скролла.
const COMPARE_ROWS = [
  { label: 'Тип', values: { premium: 'Пластик', travel: 'Виртуальная', business: 'Виртуальная' } },
  { label: 'Выпуск', values: { premium: '14 990 ₽', travel: '3 990 ₽', business: '1 990 ₽' } },
  { label: '1-й год', values: { premium: 'Бесплатно', travel: 'Бесплатно', business: 'Бесплатно' } },
  { label: 'Снятие наличных', values: { premium: true, travel: false, business: false } },
  { label: 'Apple / Google Pay', values: { premium: false, travel: true, business: false } },
  { label: 'App Store / iCloud', values: { premium: true, travel: false, business: true } },
  { label: 'AI-сервисы', values: { premium: true, travel: false, business: true } },
  { label: 'Офлайн-оплата', values: { premium: true, travel: true, business: false } },
  { label: 'Доставка', values: { premium: 'Курьером', travel: false, business: false } },
];

// Ширины колонок таблицы сравнения — общий трек для шапки и строк, чтобы
// значения выстраивались в идеальную сетку без горизонтального скролла.
const COMPARE_GRID = 'grid grid-cols-[minmax(56px,0.8fr)_1fr_1fr_1fr] gap-x-1.5';

// FAQ — вопросы и ответы из Xmind заказчика (свернутый блок,
// нажатие на вопрос раскрывает ответ).
const FAQ_ITEMS = [
  {
    q: 'Что входит в стоимость выпуска карты?',
    a: 'Стоимость выпуска — это оплата за оформление карты. Деньги для оплат с карты не входят в эту сумму и пополняются отдельно после выпуска.\nНапример, если карта стоит 3 990 ₽, эта сумма не появится на балансе карты. Чтобы оплачивать покупки и сервисы, карту нужно пополнить отдельно.',
  },
  {
    q: 'Как пополнить карту?',
    a: 'Карту можно пополнить самостоятельно внутри Fly.\nДоступные способы пополнения:\n• СБП\n• криптовалюта\n• зарубежные карты Visa / Mastercard\n• баланс Fly',
  },
  {
    q: 'Где управлять картой?',
    a: 'Все действия с картой доступны в мини-приложении Fly: посмотреть баланс, пополнить карту, посмотреть реквизиты и операции, оплатить обслуживание.\nОтдельное приложение банка устанавливать не нужно.',
  },
  {
    q: 'Куда приходит код подтверждения?',
    a: 'При добавлении карты в Wallet или привязке к некоторым сервисам код подтверждения приходит на Gmail, который вы указали при оформлении карты.\nВажно: российские почты (Mail.ru, Яндекс и др.) не принимаются — указывайте именно Gmail, к которому у вас есть доступ.',
  },
  {
    q: 'Можно ли снять наличные?',
    a: 'Снимать наличные можно только с физической карты.\nКарта для подписок и карта для путешествий предназначены для оплат.',
  },
  {
    q: 'Можно ли пополнить физическую карту через банкомат?',
    a: 'Нет. Физическая карта пополняется только внутри Fly.\nВ банкоматах физическую карту можно использовать только для снятия наличных, если операция доступна в стране, банкомате и по условиям карты.',
  },
  {
    q: 'В какой валюте работают карты?',
    a: 'Карты работают в USDT.\nЕсли оплата проходит в другой валюте, может быть комиссия за обмен по условиям выбранной карты.',
  },
  {
    q: 'Нужно ли платить за обслуживание карты?',
    a: 'Да, как и во всех банках. Первый год обслуживания бесплатный.\nСо второго года обслуживание оплачивается по тарифу выбранной карты:\n• карта для подписок — 1 990 ₽/год\n• карта для путешествий — 3 990 ₽/год\n• физическая карта — 14 990 ₽/год',
  },
];

function CardSelect() {
  const navigate = useNavigate();
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const { rates } = useCardRates();

  // Прогрев hero-артов деталок: открытие карточки ощущается мгновенным.
  useEffect(() => {
    ['/h1_art.webp', '/h2_art.webp', '/h3_art.webp'].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const tariffs = TARIFF_ORDER
    .map((id) => cardsTariffsMock.find((t) => t.id === id))
    .filter(Boolean);

  const openTariff = (tariff) => {
    if (!tariff || tariff.comingSoon) return;
    tg.hapticImpact('light');
    navigate(`/cards/select/${tariff.id}`);
  };

  return (
    <>
      <Screen>
        <PageHeader
          onBack={() => goBack(navigate)}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="pt-0 pb-4">
          {/* Оффер — центрированный, компактный: вместе с тремя картами
              должен целиком помещаться в первый экран */}
          <header className="relative px-6 pt-0 pb-0 text-center">
            <motion.div
              aria-hidden
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute left-1/2 -top-4 -translate-x-1/2 w-[80%] h-36 rounded-full bg-violet/20 blur-3xl"
            />
            <motion.span
              initial={{ opacity: 0, y: 8, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.36, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet/10 text-violet text-[10px] font-semibold uppercase tracking-wider"
            >
              <CreditCard size={11} strokeWidth={2.4} />
              Карты Fly
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="relative mt-1.5 text-[19px] font-bold text-ink leading-[1.15] tracking-tight text-balance"
            >
              Карты для зарубежных оплат
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative mx-auto mt-1 max-w-[340px] text-[12px] text-ink-muted leading-snug"
            >
              Оплачивайте зарубежные сервисы, поездки и покупки за границей с картами Fly.
            </motion.p>
          </header>

          {/* Вертикальный список тарифов */}
          <div className="px-5 mt-2.5 space-y-2">
            {tariffs.map((tariff, i) => (
              <motion.div
                key={tariff.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.24 + 0.06 * i, ease: [0.16, 1, 0.3, 1] }}
              >
                <TariffRow tariff={tariff} rate={rates[tariff.id]} onClick={() => openTariff(tariff)} />
              </motion.div>
            ))}
          </div>

          {/* Сравнение карт */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.46, ease: [0.16, 1, 0.3, 1] }}
            className="px-5 mt-6"
          >
            <CompareBlock tariffs={tariffs} rates={rates} />
          </motion.div>

          {/* FAQ — свернутый блок из Xmind: тап по вопросу раскрывает ответ */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.52, ease: [0.16, 1, 0.3, 1] }}
            className="px-5 mt-3"
          >
            <FaqBlock />
          </motion.div>
        </div>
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

// Строка тарифа: цельная дизайнерская обложка (без швов) + тёмная стеклянная
// полоса цены с белой ценой и живым курсом ЦБ.
function TariffRow({ tariff, rate, onClick }) {
  const text = CARD_TEXT[tariff.id];

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      className="relative block w-full text-left rounded-[24px] overflow-hidden group"
      style={{ boxShadow: '0 16px 40px -18px rgba(0,0,0,0.55)' }}
      aria-label={text.title}
    >
      <img
        src={CARD_ART[tariff.id]}
        alt=""
        loading="eager"
        decoding="async"
        className="block w-full h-auto select-none pointer-events-none"
        style={{ aspectRatio: CARD_AR[tariff.id] }}
      />
      <span className="absolute top-3 right-3 z-10">
        <ArrowChip className="shadow-fly-sm group-active:bg-violet-deep transition-colors" />
      </span>

      {/* Тексты живые — ДОСЛОВНО из Xmind заказчика. Мягкая тень — чтобы
          белый текст читался и на светлом верхе обложки (light-тема) */}
      {/* Текстовая колонка строго ЛЕВЕЕ мини-карты на арте (она начинается
          на ~55% ширины обложки). Размеры шрифтов в clamp(vw): на узких
          телефонах текст ужимается вместе с карточкой и не упирается в арт */}
      <span
        className="absolute left-5 top-4 block"
        style={{ width: 'calc(55% - 20px)', textShadow: '0 1px 10px rgba(22,14,46,0.45)' }}
      >
        <span className="block font-bold text-white leading-[1.1] tracking-tight" style={{ fontSize: 'clamp(14px, 4.8vw, 19px)' }}>{text.title}</span>
        <span className="mt-1 block text-white/90 leading-[1.3]" style={{ fontSize: 'clamp(8.5px, 2.8vw, 11px)' }}>{text.desc}</span>
        {text.badge && (
          <span className="mt-2 inline-flex items-center px-2 py-[3px] rounded-full bg-black/25 backdrop-blur-sm text-white/95 font-semibold whitespace-nowrap" style={{ fontSize: 'clamp(8px, 2.6vw, 10px)' }}>
            {text.badge}
          </span>
        )}
      </span>

      {/* Полоса цены: настоящее тёмное стекло ПОВЕРХ обложки (блюр работает
          по изображению), белая цена + живой курс */}
      <div className="absolute inset-x-2.5 bottom-2.5">
        <div
          className="relative overflow-hidden px-3.5 py-2 rounded-[16px] backdrop-blur-md flex items-center justify-between gap-1.5"
          style={{ background: 'rgba(12,9,28,0.38)' }}
        >
          <span
            aria-hidden
            className="absolute inset-x-3 top-0 h-px pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)' }}
          />
          <span className="text-[18px] font-bold text-white tabular-nums whitespace-nowrap">
            {text.price}
          </span>
          {text.pays.length > 0 && (
            <span className="flex items-center gap-1">
              {text.pays.map((p) => (
                <span
                  key={p}
                  className="px-1.5 py-[3px] rounded-full bg-white/20 text-white text-[9px] font-semibold leading-none whitespace-nowrap"
                >
                  {p}
                </span>
              ))}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            {tariff.id === 'premium' && (
              <span
                className="inline-flex items-center gap-1 px-2 py-[3px] rounded-full text-[9px] font-bold uppercase tracking-wider leading-none whitespace-nowrap"
                style={{ background: '#E7C98B', color: '#42351F' }}
              >
                <Star size={9} strokeWidth={2.4} fill="currentColor" />
                Лучший курс
              </span>
            )}
            <span className="text-[13.5px] font-semibold text-white/90 tabular-nums whitespace-nowrap">
              {rate}
            </span>
          </span>
        </div>
      </div>
    </motion.button>
  );
}

function CompareBlock({ tariffs, rates }) {
  const [open, setOpen] = useState(false);

  const toggle = () => {
    tg.hapticImpact('light');
    setOpen((v) => !v);
  };

  // Живой курс — вторая строка таблицы (короткий формат «86,39 ₽»,
  // чтобы три колонки помещались без горизонтального скролла).
  const shortRate = (id) => (rates[id] || '').replace('$1 = ', '');
  const rows = [
    COMPARE_ROWS[0],
    {
      label: 'Курс $1',
      isRate: true,
      values: {
        premium: shortRate('premium'),
        travel: shortRate('travel'),
        business: shortRate('business'),
      },
    },
    ...COMPARE_ROWS.slice(1),
  ];

  return (
    <div className="rounded-2xl bg-bg-card border border-line-card overflow-hidden shadow-fly-sm">
      <div className="p-4 text-center">
        <p className="text-[15px] font-semibold text-ink">Не знаете, какую карту выбрать?</p>
        <p className="mt-1 text-[12.5px] text-ink-muted leading-snug">
          Сравните три карты по ключевым параметрам
        </p>
        <motion.button
          type="button"
          onClick={toggle}
          whileTap={{ scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          className="mt-3 w-full h-11 rounded-full bg-lavender-tint text-violet text-[14px] font-semibold inline-flex items-center justify-center gap-2 active:opacity-80"
        >
          <SlidersHorizontal size={15} strokeWidth={2.2} />
          {open ? 'Скрыть сравнение' : 'Сравнить карты'}
          <ChevronDown
            size={16}
            strokeWidth={2.2}
            className={cn('transition-transform duration-base', open && 'rotate-180')}
          />
        </motion.button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-line-divider px-3.5 pt-3.5 pb-4">
              {/* Шапка: три мини-карты — помещаются целиком, без скролла вправо */}
              <div className={cn(COMPARE_GRID, 'items-end')}>
                <span />
                {tariffs.map((t) => (
                  <div key={t.id} className="text-center">
                    <img
                      src={FACE_IMG[t.id]}
                      alt={COMPARE_NAMES[t.id]}
                      loading="lazy"
                      decoding="async"
                      className="mx-auto w-full max-w-[56px] rounded-[6px] select-none pointer-events-none"
                    />
                    <span className="mt-1.5 block text-[10.5px] font-semibold text-ink leading-tight">
                      {COMPARE_NAMES[t.id]}
                    </span>
                  </div>
                ))}
              </div>

              {/* Критерии — каждая строка появляется с лёгким сдвигом */}
              <div className="mt-2.5">
                {rows.map((row, ri) => (
                  <motion.div
                    key={row.label}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.26, delay: 0.03 * ri, ease: [0.16, 1, 0.3, 1] }}
                    className={cn(
                      COMPARE_GRID,
                      'items-center py-2 border-t border-line-divider first:border-t-0',
                    )}
                  >
                    <span className="pr-1 text-[10.5px] text-ink-muted leading-tight">{row.label}</span>
                    {tariffs.map((t) => (
                      <span key={t.id} className="min-h-[22px] flex items-center justify-center text-center">
                        {row.isRate ? (
                          <RateValue value={row.values[t.id]} best={t.id === 'premium'} />
                        ) : (
                          <CompareValue value={row.values[t.id]} />
                        )}
                      </span>
                    ))}
                  </motion.div>
                ))}
              </div>
            </div>
            <p className="px-4 py-3 border-t border-line-divider text-[11px] text-ink-soft leading-snug text-center">
              Все карты принимаются в 180+ странах — App Store, Booking, Steam и другие сервисы без отказов.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// FAQ: карточка с вопросами, ответ раскрывается по тапу (тексты из Xmind).
function FaqBlock() {
  const [openIdx, setOpenIdx] = useState(null);

  const toggle = (i) => {
    tg.hapticImpact('light');
    setOpenIdx((cur) => (cur === i ? null : i));
  };

  return (
    <div className="rounded-2xl bg-bg-card border border-line-card overflow-hidden shadow-fly-sm">
      <div className="px-4 pt-4 pb-2 flex items-center gap-2">
        <span className="w-7 h-7 rounded-lg bg-violet/10 text-violet grid place-items-center shrink-0">
          <HelpCircle size={15} strokeWidth={2.2} />
        </span>
        <p className="text-[15px] font-semibold text-ink">Частые вопросы</p>
      </div>
      {FAQ_ITEMS.map((item, i) => (
        <div key={item.q} className="border-t border-line-divider">
          <button
            type="button"
            onClick={() => toggle(i)}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left active:bg-lavender-tint/40 transition-colors"
          >
            <span className="text-[13.5px] font-medium text-ink leading-snug">{item.q}</span>
            <ChevronDown
              size={16}
              strokeWidth={2.2}
              className={cn('shrink-0 text-ink-soft transition-transform duration-base', openIdx === i && 'rotate-180 text-violet')}
            />
          </button>
          <AnimatePresence initial={false}>
            {openIdx === i && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <p className="px-4 pb-3.5 text-[12.5px] text-ink-muted leading-snug whitespace-pre-line">
                  {item.a}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

// Значение строки «Курс $1»: у физической — золото + звезда (лучший курс).
function RateValue({ value, best }) {
  if (!best) {
    return <span className="text-[10.5px] font-medium text-ink leading-tight tabular-nums">{value}</span>;
  }
  return (
    <span
      className="inline-flex items-center gap-0.5 text-[10.5px] font-bold leading-tight tabular-nums"
      style={{ color: '#C9A25E' }}
    >
      <Star size={9} strokeWidth={2.4} fill="currentColor" />
      {value}
    </span>
  );
}

function CompareValue({ value }) {
  if (value === true) {
    return <Check size={15} strokeWidth={2.6} className="inline-block text-success" aria-label="Да" />;
  }
  if (value === false || value == null) {
    return <Minus size={14} strokeWidth={2.2} className="inline-block text-ink-soft" aria-label="Нет" />;
  }
  return (
    <span className="text-[10.5px] font-medium text-ink leading-tight text-center">{value}</span>
  );
}

export default CardSelect;
