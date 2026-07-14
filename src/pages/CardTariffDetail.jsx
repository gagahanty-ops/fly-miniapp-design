import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Smartphone, Percent, Ban, MapPin, Wallet, TrendingUp, ChevronDown,
  ListChecks, Workflow, Banknote, ArrowRight,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { AccordionItem } from '../components/ui/Accordion';
import { cardsTariffsMock } from '../data/cardsMocks';
import { useCardRates } from '../lib/cbrRate';
import { tg } from '../lib/tg';
import { goBack } from '../lib/nav';

// Hero: 3D-арт (кроп без текста) поверх CSS-градиента в цвет оригинального
// артворка — все тексты живые, дословно из Xmind. CTA-кнопки под каждый тариф.
const HERO_ART = { premium: '/h1_art.webp', travel: '/h2_art.webp', business: '/h3_art.webp' };

// CTA — текст кнопки дословно из Xmind: физическую заказывают с доставкой,
// виртуальные оформляются онлайн.
const BTN_LABEL = { premium: 'Заказать карту', travel: 'Оформить карту', business: 'Оформить карту' };
const BTN_GRADIENT = {
  premium: 'linear-gradient(92deg, #8a6c47 0%, #b49a76 60%, #c9ab84 100%)',
  travel: 'linear-gradient(92deg, #35498a 0%, #5872bd 60%, #7b95e0 100%)',
  business: 'linear-gradient(92deg, #5a48c0 0%, #7a66e0 60%, #937fff 100%)',
};

// Градиенты подобраны по пикселям кромок арта: в зоне растворения (низ картинки)
// цвет CSS-фона совпадает со средним цветом нижней кромки — шва не видно.
const HERO_BG = {
  premium: 'linear-gradient(180deg, #b59a7b 0%, #9c7f5f 62%, #856a4b 100%)',
  travel: 'linear-gradient(180deg, #21386d 0%, #44589a 62%, #46578f 100%)',
  business: 'linear-gradient(180deg, #7c64e4 0%, #6a58c8 62%, #5e50b4 100%)',
};

// Заголовки и описания hero — из Xmind заказчика (сокращены под мобильную ширину).
const HERO_TEXT = {
  premium: {
    title: 'Физическая карта',
    subtitle: 'Пластиковая карта Mastercard с доставкой в ваш город — оплаты через терминал и снятие наличных за границей',
  },
  travel: {
    title: 'Карта для путешествий',
    subtitle: 'Виртуальная Mastercard для поездок: такси, бронирование отелей, кафе и магазины',
  },
  business: {
    title: 'Карта для подписок и сервисов',
    subtitle: 'Виртуальная карта для онлайн-оплат: зарубежные подписки, AI-сервисы, приложения и игры',
  },
};

// Пилюли платёжных систем между артом и заголовком.
const HERO_BADGES = {
  premium: [],
  travel: ['Apple Pay', 'G Pay', 'App Store'],
  business: ['App Store'],
};

// Тема страницы под дизайн самой карты: золото / синий / фиолетовый.
const THEME = {
  premium: { accent: '#D6B36B', soft: 'rgba(214,179,107,0.14)', blob: 'rgba(214,179,107,0.22)' },
  travel: { accent: '#8FA8F5', soft: 'rgba(126,155,240,0.14)', blob: 'rgba(126,155,240,0.25)' },
  business: { accent: '#8A7CFF', soft: 'rgba(138,124,255,0.14)', blob: 'rgba(138,124,255,0.25)' },
};

// Плитки-фичи по тарифу — тексты дословно из Xmind заказчика. Иконки —
// те же премиальные глянцевые 3D из /public/f3d, но в дуотон-тонировке
// под цвет карты (суффикс _gold / _blue / _violet), см. tintedIcon().
const FEATURES = {
  premium: [
    { img: '/f3d/credit_card.webp', title: 'Оплата офлайн', text: 'Платите через терминал в магазинах, кафе и других точках' },
    { img: '/f3d/banknote.webp', title: 'Снятие наличных', text: 'Можно снимать деньги в банкоматах за границей' },
    { img: '/f3d/sbp2.webp', title: 'Пополнение через СБП', text: 'Карта пополняется рублями' },
    { img: '/f3d/globe.webp', title: 'Принимается в 180+ странах', text: 'Visa и Mastercard — без отказов в App Store, Booking, Steam' },
  ],
  travel: [
    { img: '/f3d/sbp2.webp', title: 'Пополнение через СБП', text: 'Пополняйте карту рублями. Зачисление за 30 секунд' },
    { img: '/f3d/phone.webp', title: 'Оплата телефоном', text: 'Добавьте карту в Apple Pay / Google Pay в телефон и оплачивайте все покупки' },
    { img: '/f3d/taxi.webp', title: 'Оплата такси и доставки', text: 'Uber, Grab, Bolt и др.' },
    { img: '/f3d/suitcase.webp', title: 'Оплата отелей и билетов', text: 'Booking, Airbnb, Trip.com, Skyscanner и другие сервисы' },
    { img: '/f3d/globe.webp', title: 'Принимается в 180+ странах', text: 'Visa и Mastercard — покупки и оплаты по всему миру' },
    { img: '/f3d/coffee.webp', title: 'Оплата в кафе и магазинах', text: 'Оплачивайте покупки за границей' },
  ],
  business: [
    { img: '/f3d/sbp2.webp', title: 'Пополнение через СБП', text: 'Пополняйте карту рублями прямо в Fly' },
    { img: '/f3d/robot.webp', title: 'Оплата AI-сервисов', text: 'ChatGPT, Claude, Gemini, Cursor и другие сервисы' },
    { img: '/f3d/appstore.webp', title: 'App Store и iCloud', text: 'Оплачивайте приложения, подписки и сервисы Apple' },
    { img: '/f3d/game.webp', title: 'Оплата игр', text: 'Оплачивайте игры и подписки внутри них' },
  ],
};

// Тонированные версии 3D-иконок под цвет тарифа: золото / синий / фиолетовый.
const ICON_SUFFIX = { premium: '_gold', travel: '_blue', business: '_violet' };
// Все иконки тонируются под цвет карты (включая знак СБП).
const tintedIcon = (img, id) => img.replace(/\.webp$/, `${ICON_SUFFIX[id] || ''}.webp`);

// Инфо-строка под hero — короткие факты по тарифу из Xmind.
const INFO_CHIPS = {
  premium: ['Срок изготовления: 4 недели', 'Доставим карту в ваш город'],
  travel: ['Можно привязать Apple Pay и Google Pay'],
  business: ['Онлайн-оплаты по реквизитам'],
};

// Условия — спецификация карты из Xmind (верхняя карточка «подробнее»).
const TERMS = {
  premium: [
    ['Платёжная система', 'Mastercard'],
    ['Страна выпуска', 'Сингапур'],
    ['Доставка', 'До 4 недель'],
    ['Выпуск', '14 990 ₽'],
    ['Обслуживание', '1-й год бесплатно, далее 14 990 ₽/год'],
    ['Apple Pay / Google Pay', 'Не добавляется'],
  ],
  travel: [
    ['Платёжная система', 'Mastercard'],
    ['Страна выпуска', 'Сингапур'],
    ['Валюта карты', 'USD'],
    ['Выпуск', '3 990 ₽'],
    ['Обслуживание', '1-й год бесплатно, далее 3 990 ₽/год'],
    ['Apple Pay / Google Pay', 'Вручную через Wallet'],
    ['Пополнение', 'Через Fly'],
  ],
  business: [
    ['Платёжная система', 'Mastercard'],
    ['Валюта карты', 'USD'],
    ['Выпуск', '1 990 ₽'],
    ['Обслуживание', '1-й год бесплатно, далее 1 990 ₽/год'],
    ['Пополнение', 'Через Fly'],
  ],
};

// Заметка про баланс — из Xmind (верхняя карточка каждого тарифа).
const BALANCE_NOTE = {
  premium: 'Стоимость выпуска не зачисляется на баланс карты. После получения карту нужно пополнить отдельно через сервис Fly.',
  travel: 'Стоимость выпуска не зачисляется на баланс карты. После оформления карту нужно пополнить в Fly, чтобы оплачивать покупки.',
  business: 'Стоимость выпуска не зачисляется на баланс карты. После оформления карту нужно пополнить, чтобы оплачивать подписки и сервисы.',
};

// Полные стоп-листы мерчантов (актуальные данные заказчика). Общий список
// виртуальных карт: для подписок и для путешествий (у путешествий + Claude.ai).
const STOP_VIRTUAL = [
  'GoToCom', 'teacherspayteachers.co', 'Sweetwater Sound', 'Starlink', 'WHOOP',
  'Adobe', 'Top Salon Furniture', 'Tuhul Trucking Inc', 'ACF Team Navalny',
  'Avast', 'Just Eat (Лондон)', 'MoonInvoice', 'Badoo', 'Together', 'Clevver',
  'Abdullah Farhan Fawaz', 'Bayan Beauty', 'STP*thebestpdf.com',
  'Twilio SendGrid', 'twilio.com', 'Ketoworkout', 'Direct Air Smart', 'Klarna',
  'Costa Coffee (ОАЭ)', 'Отдельные продавцы Uber (Тайвань)', 'Talabat QFC (Доха)',
];
const STOP_TRAVEL = [
  ...STOP_VIRTUAL.slice(0, 23), 'Claude.ai (подписка)', ...STOP_VIRTUAL.slice(23),
];
// Физическая: список с пояснениями (название + категория).
const STOP_PHYSICAL = [
  ['Audible', 'аудиокниги Amazon'],
  ['Wise', 'денежные переводы'],
  ['dundle.com', 'цифровые подарочные карты'],
  ['MyGiftCardSupply', 'подарочные карты'],
  ['MoonPay', 'платёжная платформа'],
  ['Easy Shop', 'доставка еды'],
  ['Deliveroo', 'доставка еды'],
  ['DoorDash', 'доставка еды'],
  ['Uber / Uber Eats', 'такси и доставка еды'],
  ['Bolt.eu', 'такси'],
  ['Food Panda', 'доставка еды'],
  ['Rule of Law Society IV', 'благотворительная организация'],
  ['Amazon Digital Germany GmbH', ''],
  ['OKCoin', 'криптовалюта'],
  ['SkyHost', 'криптокошельки'],
  ['Huobi', 'криптовалюта'],
  ['Coinbase', 'криптовалюта'],
  ['CoinMarketCap', 'криптовалюта'],
  ['CoinGecko', 'криптовалюта'],
  ['Educoin', 'криптовалюта'],
  ['Tinder / GoTinder', 'приложение знакомств'],
  ['SWAG.LIVE', 'контент 18+'],
  ['OnlyFans', 'контент 18+'],
  ['Poshmark', 'секонд-хенд платформа'],
  ['Starlink', ''],
  ['shenzhenshifenqil', ''],
  ['MTR', ''],
  ['Google', ''],
  ['Все автозаправки (АЗС)', ''],
];

// Раскрывающиеся блоки — тексты из Xmind заказчика (сокращены под мобильный
// экран, суть и цифры без изменений). Типы узлов: p — абзац, lead — акцентный
// абзац, h — подзаголовок, ul/ol — списки, fees — таблица «параметр-значение»,
// chips — пилюли, note — серое примечание, action — кнопка-действие,
// more — кнопка «показать полный список», раскрывающая вложенные узлы,
// pairs — список «название — пояснение».
const BLOCKS = {
  premium: [
    {
      key: 'fit', icon: ListChecks, title: 'Для чего подходит карта',
      body: [
        { t: 'lead', text: 'Физическая карта подходит, если вам нужна именно пластиковая карта:' },
        { t: 'ul', items: ['оплачивать покупки через терминал', 'платить в магазинах, кафе, отелях', 'снимать наличные в банкоматах', 'иметь запасной способ оплаты в поездке'] },
        { t: 'note', text: 'Важно: карта работает не во всех странах. Перед заказом проверьте раздел «Страны, где карта не работает».' },
      ],
    },
    {
      key: 'how', icon: Workflow, title: 'Как это работает',
      body: [
        { t: 'ol', items: [
          'Вы оплачиваете выпуск карты',
          'Карта изготавливается и доставляется в ваш город',
          'После получения пополняете баланс через сервис Fly: СБП, криптовалюта, зарубежная карта Visa · Mastercard',
          'Используете карту для оплат или снятия наличных там, где она поддерживается',
        ] },
        { t: 'note', text: 'Пополнить карту через банкомат нельзя. Пополнение доступно только через сервис Fly.' },
      ],
    },
    {
      key: 'topup', icon: Banknote, title: 'Пополнение и снятие наличных',
      body: [
        { t: 'h', text: 'Пополнение' },
        { t: 'lead', text: 'Физическую карту можно пополнить только в личном кабинете Fly:' },
        { t: 'ul', items: ['через СБП', 'криптовалютой', 'с баланса Fly', 'через другую зарубежную карту Visa · Mastercard'] },
        { t: 'note', text: 'Через банкоматы или другие приложения карта не пополняется.' },
        { t: 'h', text: 'Снятие наличных' },
        { t: 'p', text: 'В банкоматах можно снимать наличные, если операция доступна в стране, банкомате и по условиям карты.' },
        { t: 'p', text: 'Комиссия за снятие: 4%, минимум $1.' },
      ],
    },
    {
      key: 'fees', icon: Percent, title: 'Стоимость и комиссии',
      body: [
        { t: 'fees', rows: [
          ['Выпуск карты', '14 990 ₽'],
          ['Пополнение', '4% от суммы'],
          ['Платёж', '$0.5 за операцию'],
          ['Оплата не в USD', '+2% за конвертацию'],
          ['Отклонённая операция', '$0.5'],
          ['Возврат', '2%'],
          ['Снятие наличных', '4%, мин. $1'],
          ['Обслуживание', '1-й год бесплатно, далее 14 990 ₽/год'],
        ] },
        { t: 'note', text: 'Карта работает в долларах США. Если покупка проходит в другой валюте, применяется комиссия за конвертацию.' },
      ],
    },
    {
      key: 'pay', icon: Smartphone, title: 'Apple Pay и Google Pay',
      body: [
        { t: 'p', text: 'Физическая карта не добавляется в Apple Pay и Google Pay.' },
        { t: 'p', text: 'Если вам нужна оплата через телефон, посмотрите карту для путешествий — её можно добавить в Wallet вручную.' },
        { t: 'action', label: 'Карта для путешествий', action: 'travel' },
      ],
    },
    {
      key: 'forbidden', icon: Ban, title: 'Что нельзя оплачивать',
      body: [
        { t: 'p', text: 'Некоторые сервисы не принимают физическую карту или запрещены правилами эмитента.' },
        { t: 'lead', text: 'Что нельзя оплатить:' },
        { t: 'more', label: 'Показать полный список ограничений',
          preview: [{ t: 'chips', items: ['Uber / Uber Eats', 'OnlyFans', 'Tinder', 'Криптосервисы', 'АЗС', 'Google', 'Starlink'] }],
          body: [{ t: 'pairs', items: STOP_PHYSICAL }] },
      ],
    },
    {
      key: 'countries', icon: MapPin, title: 'Страны, где карта не работает',
      body: [
        { t: 'p', text: 'Физическая карта не работает для оплат в этих странах:' },
        { t: 'chips', items: ['Куба', 'Северная Корея', 'Египет', 'Иран', 'Мьянма', 'Нигерия', 'Россия', 'Беларусь', 'Южная Африка', 'Сирия', 'Украина', 'Венесуэла', 'Судан', 'Южный Судан', 'Ливия', 'Бурунди', 'ЦАР', 'Сомали', 'Зимбабве', 'Афганистан'] },
      ],
    },
  ],
  travel: [
    {
      key: 'fit', icon: ListChecks, title: 'Для чего подходит карта',
      body: [
        { t: 'p', text: 'Карта для путешествий подходит для оплат за границей и онлайн-сервисов, которые принимают иностранные карты.' },
        { t: 'lead', text: 'Можно использовать для:' },
        { t: 'ul', items: ['такси и поездок', 'отелей и бронирований', 'кафе, ресторанов и магазинов', 'покупок за границей', 'зарубежных онлайн-сервисов', 'привязки к сервисам'] },
        { t: 'note', text: 'Карту можно добавить в Apple Pay или Google Pay вручную и оплачивать телефоном там, где есть терминал.' },
      ],
    },
    {
      key: 'how', icon: Workflow, title: 'Как это работает',
      body: [
        { t: 'ol', items: [
          'Вы оформляете карту',
          'Проходите верификацию за 2 минуты',
          'После выпуска пополняете баланс карты',
          'Используете реквизиты для привязки к онлайн-сервисам или добавляете карту в Wallet вручную',
        ] },
        { t: 'note', text: 'Деньги за выпуск карты не зачисляются на баланс. Для оплат карту нужно пополнить отдельно.' },
      ],
    },
    {
      key: 'topup', icon: Banknote, title: 'Пополнение и снятие наличных',
      body: [
        { t: 'p', text: 'Карту можно пополнить самостоятельно в Fly. Менеджер для этого не нужен.' },
        { t: 'lead', text: 'Доступные способы:' },
        { t: 'ul', items: ['СБП', 'криптовалюта', 'другая зарубежная карта Visa · Mastercard', 'баланс Fly'] },
        { t: 'note', text: 'Снятие наличных недоступно — для этого есть физическая карта.' },
      ],
    },
    {
      key: 'fees', icon: Percent, title: 'Стоимость и комиссии',
      body: [
        { t: 'fees', rows: [
          ['Выпуск карты', '3 990 ₽'],
          ['Транзакция', '$0.25'],
          ['Авторизация (первая оплата в сервисе)', '$0.3 + 0.4%'],
          ['Отклонённая операция', '$0.5'],
          ['Оплата не в USD', '$0.5 + 2% за конвертацию'],
          ['Обслуживание', '1-й год бесплатно, далее 3 990 ₽/год'],
        ] },
        { t: 'note', text: 'Карта работает в долларах США. Если покупка проходит в евро, лирах, дирхамах или другой валюте, применяется комиссия за конвертацию.' },
        { t: 'note', text: 'Перед оплатой в новой валюте держите на балансе сумму с запасом, чтобы платёж не отклонился из-за комиссии или конвертации.' },
      ],
    },
    {
      key: 'pay', icon: Smartphone, title: 'Apple Pay и Google Pay',
      body: [
        { t: 'p', text: 'Карту можно добавить в Apple Pay или Google Pay вручную.' },
        { t: 'p', text: 'Автоматическое добавление пока недоступно, поэтому реквизиты карты нужно ввести самостоятельно.' },
        { t: 'h', text: 'iPhone' },
        { t: 'ol', items: [
          'Откройте Wallet и нажмите «+»',
          'Выберите «Дебетовая или кредитная карта» → «Ввести данные вручную»',
          'Введите номер карты, срок действия и CVV',
          'Подтвердите добавление кодом из письма на Gmail',
        ] },
        { t: 'h', text: 'Android' },
        { t: 'ol', items: [
          'Откройте Google Wallet → «Добавить карту»',
          'Выберите «Новая кредитная или дебетовая карта»',
          'Введите реквизиты карты вручную',
          'Подтвердите добавление кодом из письма на Gmail',
        ] },
        { t: 'note', text: 'Код подтверждения приходит на Gmail, указанный при оформлении карты. Российские почты (Mail.ru, Яндекс и др.) не принимаются — нужна именно Gmail.' },
        { t: 'note', text: 'Названия кнопок могут немного отличаться в зависимости от устройства и версии приложения.' },
      ],
    },
    {
      key: 'forbidden', icon: Ban, title: 'Что нельзя оплачивать',
      body: [
        { t: 'p', text: 'У карты есть ограничения по отдельным сервисам и категориям оплат. Перед оформлением проверьте, подходит ли карта для нужного вам сервиса.' },
        { t: 'lead', text: 'Что нельзя оплачивать:' },
        { t: 'more', label: 'Показать полный список ограничений',
          preview: [{ t: 'chips', items: ['Adobe', 'Claude.ai', 'Starlink', 'Klarna', 'Badoo'] }],
          body: [{ t: 'chips', items: STOP_TRAVEL }] },
      ],
    },
    {
      key: 'countries', icon: MapPin, title: 'Страны, где карта не работает',
      body: [
        { t: 'p', text: 'Карта не работает для оплат в этих странах:' },
        { t: 'chips', items: ['Афганистан', 'Беларусь', 'Куба', 'Иран', 'Северная Корея', 'Сирия', 'Венесуэла', 'Россия', 'Мьянма', 'Сомали', 'Украина', 'Йемен', 'Китай'] },
        { t: 'note', text: 'Если оформляете карту перед поездкой, проверьте, нет ли выбранной страны в списке.' },
      ],
    },
  ],
  business: [
    {
      key: 'fit', icon: ListChecks, title: 'Для чего подходит карта',
      body: [
        { t: 'p', text: 'Карта подходит для онлайн-оплат в зарубежных сервисах, где нужна иностранная карта.' },
        { t: 'lead', text: 'Можно использовать для:' },
        { t: 'ul', items: ['AI-сервисов', 'приложений', 'игр', 'стримингов', 'зарубежных подписок', 'онлайн-сервисов'] },
        { t: 'note', text: 'Перед оплатой проверьте, нет ли нужного сервиса в списке ограничений.' },
      ],
    },
    {
      key: 'how', icon: Workflow, title: 'Как это работает',
      body: [
        { t: 'ol', items: [
          'Вы оформляете карту в Fly',
          'После выпуска пополняете баланс карты',
          'Открываете реквизиты карты в личном кабинете',
          'Вводите данные карты на сайте или в приложении, где хотите оплатить подписку',
        ] },
        { t: 'note', text: 'Деньги за выпуск карты не зачисляются на баланс. Для оплат карту нужно пополнить отдельно.' },
      ],
    },
    {
      key: 'topup', icon: Banknote, title: 'Пополнение и снятие наличных',
      body: [
        { t: 'p', text: 'Карту можно пополнить самостоятельно в Fly. Менеджер для этого не нужен.' },
        { t: 'lead', text: 'Доступные способы:' },
        { t: 'ul', items: ['СБП', 'криптовалюта', 'баланс Fly'] },
        { t: 'note', text: 'Снятие наличных недоступно — для этого есть физическая карта.' },
      ],
    },
    {
      key: 'fees', icon: Percent, title: 'Стоимость и комиссии',
      body: [
        { t: 'fees', rows: [
          ['Выпуск карты', '1 990 ₽'],
          ['Платёж', '$0.5'],
          ['Отклонённый платёж', '$0.5'],
          ['Оплата не в USD', '$0.5 + 2% за конвертацию'],
          ['Обслуживание', '1-й год бесплатно, далее 1 990 ₽/год'],
        ] },
        { t: 'note', text: 'Карта работает в долларах США. Если сервис списывает деньги в другой валюте, применяется комиссия за конвертацию.' },
      ],
    },
    {
      key: 'forbidden', icon: Ban, title: 'Что нельзя оплачивать',
      body: [
        { t: 'p', text: 'У карты есть ограничения по отдельным сервисам и категориям оплат. Перед оформлением проверьте, подходит ли карта для нужного вам сервиса.' },
        { t: 'lead', text: 'Что нельзя оплачивать:' },
        { t: 'more', label: 'Показать полный список ограничений',
          preview: [{ t: 'chips', items: ['Adobe', 'Badoo', 'Starlink', 'Klarna', 'Avast'] }],
          body: [{ t: 'chips', items: STOP_VIRTUAL }] },
      ],
    },
    {
      key: 'countries', icon: MapPin, title: 'Страны, где карта не работает',
      body: [
        { t: 'p', text: 'Карта не работает для оплат в этих странах:' },
        { t: 'chips', items: ['Афганистан', 'Беларусь', 'Куба', 'Иран', 'Северная Корея', 'Сирия', 'Венесуэла', 'Россия', 'Мьянма', 'Сомали', 'Украина', 'Йемен', 'Китай'] },
      ],
    },
  ],
};

// Общая моушен-подпись.
const EASE = [0.16, 1, 0.3, 1];

// Быстрый скролл-ривил для секций ниже первого экрана.
const REVEAL = {
  initial: { opacity: 0, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.24, ease: EASE },
};

// Стаггер-варианты для сетки плиток: плитка всплывает, иконка «выскакивает».
// Тайминги короткие — юзер просил «плавнее и быстрее, без задержек».
const gridVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04, delayChildren: 0.02 } },
};
const tileVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE } },
};
const iconVariants = {
  hidden: { scale: 0.6, opacity: 0 },
  show: { scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 460, damping: 20, delay: 0.06 } },
};

// Кнопка «Показать полный список…»: до нажатия — краткий превью (preview),
// после — полный список (body) вместо него, без дублей.
function MoreToggle({ node, theme, onAction }) {
  const [open, setOpen] = useState(false);
  if (open) {
    return (
      <div className="pt-0.5">
        <SectionBody nodes={node.body} theme={theme} onAction={onAction} />
      </div>
    );
  }
  return (
    <div className="space-y-2.5">
      {node.preview && <SectionBody nodes={node.preview} theme={theme} onAction={onAction} />}
      <button
        type="button"
        onClick={() => { tg.hapticImpact('light'); setOpen(true); }}
        className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[13px] font-semibold active:opacity-80"
        style={{ background: theme.soft, color: theme.accent }}
      >
        {node.label}
        <ChevronDown size={14} strokeWidth={2.4} />
      </button>
    </div>
  );
}

// Рендер контента раскрывающегося блока (узлы описаны в BLOCKS).
function SectionBody({ nodes, theme, onAction }) {
  return (
    <div className="space-y-2.5">
      {nodes.map((n, i) => {
        if (n.t === 'p') {
          return <p key={i} className="text-[13px] text-ink-muted leading-snug">{n.text}</p>;
        }
        if (n.t === 'lead') {
          return <p key={i} className="text-[13px] font-medium text-ink leading-snug">{n.text}</p>;
        }
        if (n.t === 'h') {
          return (
            <p key={i} className="pt-1 text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.accent }}>
              {n.text}
            </p>
          );
        }
        if (n.t === 'ul') {
          return (
            <ul key={i} className="space-y-1.5">
              {n.items.map((it, j) => (
                <li key={j} className="flex gap-2 text-[13px]">
                  <span className="shrink-0 mt-0.5" style={{ color: theme.accent }}>•</span>
                  <span className="text-ink-muted leading-snug">{it}</span>
                </li>
              ))}
            </ul>
          );
        }
        if (n.t === 'ol') {
          return (
            <ol key={i} className="space-y-2">
              {n.items.map((it, j) => (
                <li key={j} className="flex gap-2.5 text-[13px]">
                  <span
                    className="shrink-0 mt-px w-[18px] h-[18px] rounded-full grid place-items-center text-[10px] font-bold leading-none"
                    style={{ background: theme.soft, color: theme.accent }}
                  >
                    {j + 1}
                  </span>
                  <span className="text-ink-muted leading-snug">{it}</span>
                </li>
              ))}
            </ol>
          );
        }
        if (n.t === 'fees') {
          return (
            <div key={i} className="rounded-xl border border-line-divider overflow-hidden">
              {n.rows.map(([label, value], j) => (
                <div
                  key={label}
                  className={`flex items-start justify-between gap-3 px-3 py-2.5 ${j > 0 ? 'border-t border-line-divider' : ''}`}
                >
                  <span className="text-[12.5px] text-ink-muted leading-snug">{label}</span>
                  <span className="shrink-0 max-w-[55%] text-[12.5px] font-semibold text-ink text-right leading-snug tabular-nums">{value}</span>
                </div>
              ))}
            </div>
          );
        }
        if (n.t === 'chips') {
          return (
            <div key={i} className="flex flex-wrap gap-2 pt-0.5">
              {n.items.map((c) => (
                <span key={c} className="px-2.5 py-1 rounded-full bg-bg-elev border border-line-card text-[12px] text-ink-muted leading-none">
                  {c}
                </span>
              ))}
            </div>
          );
        }
        if (n.t === 'note') {
          return <p key={i} className="text-[12px] text-ink-soft leading-snug">{n.text}</p>;
        }
        if (n.t === 'pairs') {
          return (
            <div key={i} className="rounded-xl border border-line-divider overflow-hidden">
              {n.items.map(([name, note], j) => (
                <div
                  key={name}
                  className={`flex items-baseline justify-between gap-3 px-3 py-2 ${j > 0 ? 'border-t border-line-divider' : ''}`}
                >
                  <span className="text-[12.5px] text-ink leading-snug">{name}</span>
                  {note && <span className="shrink-0 max-w-[48%] text-[11.5px] text-ink-soft text-right leading-snug">{note}</span>}
                </div>
              ))}
            </div>
          );
        }
        if (n.t === 'more') {
          return <MoreToggle key={i} node={n} theme={theme} onAction={onAction} />;
        }
        if (n.t === 'action') {
          return (
            <button
              key={i}
              type="button"
              onClick={() => onAction(n.action)}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[13px] font-semibold active:opacity-80"
              style={{ background: theme.soft, color: theme.accent }}
            >
              {n.label}
              <ArrowRight size={14} strokeWidth={2.4} />
            </button>
          );
        }
        return null;
      })}
    </div>
  );
}

function CardTariffDetail() {
  const navigate = useNavigate();
  const { tariffId } = useParams();
  const tariff = cardsTariffsMock.find((t) => t.id === tariffId);

  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [openKey, setOpenKey] = useState(null);
  const [hintHidden, setHintHidden] = useState(false);
  const endRef = useRef(null);
  const { rates } = useCardRates();

  // При переходе на другой тариф (кнопка «Карта для путешествий») — свернуть
  // блоки и вернуться к началу страницы.
  useEffect(() => {
    setOpenKey(null);
    window.scrollTo(0, 0);
  }, [tariffId]);

  // Подсказка «листай вниз» исчезает, когда пользователь долистал до конца.
  useEffect(() => {
    const el = endRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setHintHidden(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!tariff) {
    return (
      <Screen>
        <PageHeader onBack={() => navigate('/cards/select')} />
        <div className="px-5 pt-10 text-center text-ink-muted">Тариф не найден</div>
      </Screen>
    );
  }

  const features = FEATURES[tariff.id] || [];
  const infoChips = INFO_CHIPS[tariff.id] || [];
  const heroArt = HERO_ART[tariff.id];
  const heroBg = HERO_BG[tariff.id];
  const heroText = HERO_TEXT[tariff.id];
  const heroBadges = HERO_BADGES[tariff.id] || [];
  const btnLabel = BTN_LABEL[tariff.id];
  const btnGradient = BTN_GRADIENT[tariff.id];
  const theme = THEME[tariff.id] || THEME.business;
  const accordionAccent = { chipBg: theme.soft, chipColor: theme.accent };
  const terms = TERMS[tariff.id] || [];
  const blocks = BLOCKS[tariff.id] || [];
  const toggle = (k) => { tg.hapticImpact('light'); setOpenKey((cur) => (cur === k ? null : k)); };

  // Действия внутри блоков: переход на карту для путешествий / полный список
  // ограничений через поддержку.
  const handleAction = (action) => {
    tg.hapticImpact('light');
    if (action === 'travel') navigate('/cards/select/travel');
    if (action === 'support') setSupportOpen(true);
  };

  return (
    <>
      <Screen
        bottomBar={
          <div className="fixed inset-x-0 bottom-0 z-30 pt-10 pb-fixed-cta fly-main-cta-bar fly-main-cta-bar--full bg-gradient-to-t from-bg via-bg/95 to-transparent">
            {!hintHidden && (
              <motion.div
                className="absolute left-0 right-0 top-2 flex justify-center pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ y: [0, 5, 0], opacity: 1 }}
                transition={{
                  // Конечное число качков — без бесконечных анимаций (перф).
                  y: { repeat: 5, duration: 1.4, ease: 'easeInOut' },
                  opacity: { duration: 0.25 },
                }}
              >
                <ChevronDown size={18} strokeWidth={2.4} style={{ color: 'rgba(255,255,255,0.7)' }} />
              </motion.div>
            )}
            <motion.button
              type="button"
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => { tg.hapticImpact('medium'); navigate(`/cards/checkout/${tariff.id}`); }}
              className="block w-full h-[56px] rounded-full text-white text-[16px] font-bold leading-none"
              style={{
                background: btnGradient,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 12px 28px -10px rgba(0,0,0,0.5)',
              }}
              aria-label={btnLabel}
            >
              {btnLabel}
            </motion.button>
          </div>
        }
      >
        <PageHeader
          onBack={() => goBack(navigate, '/cards/select')}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="relative px-5 pt-1 pb-6">
          {/* Амбиентное свечение в цвет карты — вся страница читается как «её» раздел */}
          <div
            aria-hidden
            className="absolute left-1/2 -translate-x-1/2 -top-12 pointer-events-none"
            style={{
              width: 340,
              height: 340,
              borderRadius: 9999,
              background: `radial-gradient(circle, ${theme.blob} 0%, transparent 68%)`,
              filter: 'blur(36px)',
              opacity: 0.85,
            }}
          />

          {/* Hero — CSS-градиент в цвет оригинального артворка + 3D-арт без
              текста, растворяющийся в фон. Все тексты живые (Xmind), быстрый
              одноразовый вход + блик, без бесконечных анимаций. */}
          <motion.div
            initial={{ opacity: 0, scale: 1.04, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="relative rounded-[28px] overflow-hidden shadow-aurora-soft"
            style={{ background: heroBg, transform: 'translateZ(0)' }}
          >
            {/* 3D-арт: низ растворяется в CSS-градиент — шва нет */}
            <motion.img
              src={heroArt}
              alt=""
              decoding="async"
              fetchpriority="high"
              className="block w-full h-auto select-none pointer-events-none"
              style={{
                aspectRatio: '920 / 715',
                maskImage: 'linear-gradient(to bottom, black 86%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to bottom, black 86%, transparent 100%)',
              }}
              initial={{ scale: 1.06 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            />
            {/* Лёгкое затемнение под текстом — читаемость на светлом фоне */}
            <div
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-[46%] pointer-events-none"
              style={{ background: 'linear-gradient(to bottom, rgba(10,6,30,0) 0%, rgba(10,6,30,0.28) 100%)' }}
            />
            {/* Живой текст hero: пилюли платёжных систем, H1, подзаголовок */}
            <div className="relative px-5 pb-6 -mt-2">
              {heroBadges.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: 0.12, ease: EASE }}
                  className="flex justify-center gap-1.5"
                >
                  {heroBadges.map((b) => (
                    <span
                      key={b}
                      className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm text-white text-[11px] font-semibold leading-none"
                    >
                      {b}
                    </span>
                  ))}
                </motion.div>
              )}
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.18, ease: EASE }}
                className={`text-center text-[26px] font-bold text-white tracking-tight leading-tight ${heroBadges.length > 0 ? 'mt-3' : 'mt-1'}`}
              >
                {heroText.title}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.24, ease: EASE }}
                className="mx-auto max-w-[300px] mt-1.5 text-center text-[14px] text-white/85 leading-snug"
              >
                {heroText.subtitle}
              </motion.p>
            </div>
            {/* Одноразовый блик-проблеск по hero */}
            <motion.div
              aria-hidden
              className="absolute inset-y-0 left-0 pointer-events-none"
              style={{
                width: '60%',
                background: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.35) 50%, transparent 60%)',
              }}
              initial={{ x: '-120%' }}
              animate={{ x: '220%' }}
              transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
            />
          </motion.div>

          {/* Инфо-факты по тарифу (из Xmind) — пилюли в цвет карты: при
              переносе на две строки нет «сиротской» точки-разделителя */}
          {infoChips.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.1, ease: EASE }}
              className="flex flex-wrap items-center justify-center gap-1.5 mt-3 px-3"
            >
              {infoChips.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center px-3 py-1.5 rounded-full text-[11.5px] font-semibold leading-none"
                  style={{ background: theme.soft, color: theme.accent }}
                >
                  {chip}
                </span>
              ))}
            </motion.div>
          )}

          {/* Актуальный курс — живой курс ЦБ + наценка тарифа, в цвете карты */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, delay: 0.14, ease: EASE }}
            className="relative mt-4 rounded-2xl overflow-hidden glass shadow-aurora-soft"
          >
            <div
              className="absolute -top-8 -right-6 w-32 h-24 rounded-full blur-2xl pointer-events-none"
              style={{ background: theme.blob }}
            />
            <div className="relative flex items-center justify-between gap-2 px-4 py-3.5">
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-lg grid place-items-center shrink-0"
                  style={{ background: theme.soft, color: theme.accent }}
                >
                  <TrendingUp size={16} strokeWidth={2.2} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-ink leading-tight">Актуальный курс</span>
                  {tariff.id === 'premium' && (
                    <span
                      className="inline-block mt-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider leading-none"
                      style={{ background: 'rgba(214,179,107,0.18)', color: '#D6B36B' }}
                    >
                      Лучший курс
                    </span>
                  )}
                </span>
              </span>
              <span className="text-[15px] font-bold tabular-nums shrink-0" style={{ color: theme.accent }}>
                {rates[tariff.id]}
              </span>
            </div>
          </motion.div>

          {/* Плитки-фичи: чистая карточка bg-bg-card с тонкой рамкой, глянцевая
              3D-иконка в тонировке под цвет карты — целиком внутри плитки
              (правый-нижний угол, без отрицательных отступов и обрезки),
              с мягким гало в цвет темы. Текст занимает левые ~62% — никогда
              не наезжает на иконку. Быстрый стаггер + поп. */}
          <motion.div
            variants={gridVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-60px' }}
            className="mt-4 grid grid-cols-2 gap-3"
          >
            {features.map((f) => (
              <motion.div
                key={f.title}
                variants={tileVariants}
                className="relative rounded-[22px] bg-bg-card border border-line-card overflow-hidden p-4 pb-[64px] min-h-[150px]"
              >
                {/* мягкое гало в цвет темы за иконкой */}
                <div
                  className="absolute -right-2 -bottom-2 w-24 h-24 rounded-full blur-2xl pointer-events-none"
                  style={{ background: theme.blob }}
                />
                {/* Текст на всю ширину — иконка живёт в зарезервированной
                    нижней зоне (pb плитки), ничего не пересекается */}
                <div className="relative">
                  <p className="text-[15px] font-bold text-ink leading-tight">{f.title}</p>
                  <p className="mt-1 text-[12px] text-ink-muted leading-snug">{f.text}</p>
                </div>
                {/* Глянцевая 3D-иконка под цвет карты — целиком внутри плитки */}
                <motion.img
                  variants={iconVariants}
                  src={tintedIcon(f.img, tariff.id)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute right-2 bottom-2 w-16 h-16 object-contain pointer-events-none select-none"
                  style={{ filter: 'drop-shadow(0 6px 14px rgba(10,6,30,0.32))' }}
                />
              </motion.div>
            ))}
          </motion.div>

          {/* Условия — спецификация карты из Xmind */}
          <motion.div {...REVEAL}>
            <p className="mt-6 ml-1 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Условия</p>
            <div className="rounded-2xl bg-bg-card border border-line-card overflow-hidden shadow-fly-sm">
              {terms.map(([label, value], i) => (
                <div
                  key={label}
                  className={`flex items-center justify-between gap-3 px-4 py-3.5 ${i > 0 ? 'border-t border-line-divider' : ''}`}
                >
                  <span className="shrink-0 max-w-[46%] text-[13px] text-ink-muted leading-snug">{label}</span>
                  <span className="text-[13px] font-semibold text-ink text-right leading-snug">{value}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Заметка про баланс — стеклянный callout в цвете карты (из Xmind) */}
          <motion.div
            {...REVEAL}
            className="relative mt-4 rounded-2xl overflow-hidden glass shadow-aurora-soft p-4"
            style={{ border: `1px solid ${theme.soft}` }}
          >
            <div
              className="absolute -bottom-10 -left-6 w-40 h-28 rounded-full blur-2xl pointer-events-none"
              style={{ background: theme.blob }}
            />
            <div className="relative flex gap-3">
              <span
                className="shrink-0 w-9 h-9 rounded-xl grid place-items-center"
                style={{ background: theme.soft, color: theme.accent }}
              >
                <Wallet size={17} strokeWidth={2.2} />
              </span>
              <p className="text-[13px] text-ink leading-snug">{BALANCE_NOTE[tariff.id]}</p>
            </div>
          </motion.div>

          {/* Раскрывающиеся блоки — структура и тексты из Xmind */}
          <motion.p {...REVEAL} className="mt-6 ml-1 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
            Подробнее о карте
          </motion.p>
          <div className="space-y-2.5">
            {blocks.map((b) => (
              <motion.div key={b.key} {...REVEAL}>
                <AccordionItem
                  icon={b.icon}
                  title={b.title}
                  accent={accordionAccent}
                  open={openKey === b.key}
                  onToggle={() => toggle(b.key)}
                >
                  <SectionBody nodes={b.body} theme={theme} onAction={handleAction} />
                </AccordionItem>
              </motion.div>
            ))}
          </div>

          {/* Сентинел конца контента — прячет подсказку «листай вниз» */}
          <div ref={endRef} className="h-px" aria-hidden />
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

export default CardTariffDetail;
