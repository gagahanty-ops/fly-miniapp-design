// Каталог подарочных сертификатов. Apple + игровые/сервисные бренды.
// Дизайн раздела — общий (GiftCertificatePage), различается только конфигом.
import React from 'react';

// цена = номинал + рыночная наценка (одинаковая формула для всех продуктов,
// уточняется под закуп у поставщика). Округление до 10 ₽.
export const priceFor = (face) => {
  const rate = face < 2000 ? 0.15 : face < 3000 ? 0.125 : face < 5000 ? 0.115 : 0.10;
  return Math.round((face * (1 + rate)) / 10) * 10;
};

// Брендовые глифы (simple-icons, монохром, рисуем белым на бренд-градиенте)
const GLYPHS = {
  steam: 'M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z',
  playstation: 'M8.984 2.596v17.547l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.18.76.814.76 1.505v5.875c2.441 1.193 4.362-.002 4.362-3.152 0-3.237-1.126-4.675-4.438-5.827-1.307-.448-3.728-1.186-5.39-1.502zm4.656 16.241l6.296-2.275c.715-.258.826-.625.246-.818-.586-.192-1.637-.139-2.357.123l-4.205 1.5V14.98l.24-.085s1.201-.42 2.913-.615c1.696-.18 3.785.03 5.437.661 1.848.601 2.04 1.472 1.576 2.072-.465.6-1.622 1.036-1.622 1.036l-8.544 3.107V18.86zM1.807 18.6c-1.9-.545-2.214-1.668-1.352-2.32.801-.586 2.16-1.052 2.16-1.052l5.615-2.013v2.313L4.205 17c-.705.271-.825.632-.239.826.586.195 1.637.15 2.343-.12L8.247 17v2.074c-.12.03-.256.044-.39.073-1.939.331-3.996.196-6.038-.479z',
  xbox: 'M4.102 21.033C6.211 22.881 8.977 24 12 24c3.026 0 5.789-1.119 7.902-2.967 1.877-1.912-4.316-8.709-7.902-11.417-3.582 2.708-9.779 9.505-7.898 11.417zm11.16-14.406c2.5 2.961 7.484 10.313 6.076 12.912C23.002 17.48 24 14.861 24 12.004c0-3.34-1.365-6.362-3.57-8.536 0 0-.027-.022-.082-.042-.063-.022-.152-.045-.281-.045-.592 0-1.985.434-4.805 3.246zM3.654 3.426c-.057.02-.082.041-.086.042C1.365 5.642 0 8.664 0 12.004c0 2.854.998 5.473 2.661 7.533-1.401-2.605 3.579-9.951 6.08-12.91-2.82-2.813-4.216-3.245-4.806-3.245-.131 0-.223.021-.281.046v-.002zM12 3.551S9.055 1.828 6.755 1.746c-.903-.033-1.454.295-1.521.339C7.379.646 9.659 0 11.984 0H12c2.334 0 4.605.646 6.766 2.085-.068-.046-.615-.372-1.52-.339C14.946 1.828 12 3.545 12 3.545v.006z',
  nintendo: 'M14.176 24h3.674c3.376 0 6.15-2.774 6.15-6.15V6.15C24 2.775 21.226 0 17.85 0H14.1c-.074 0-.15.074-.15.15v23.7c-.001.076.075.15.226.15zm4.574-13.199c1.351 0 2.399 1.125 2.399 2.398 0 1.352-1.125 2.4-2.399 2.4-1.35 0-2.4-1.049-2.4-2.4-.075-1.349 1.05-2.398 2.4-2.398zM11.4 0H6.15C2.775 0 0 2.775 0 6.15v11.7C0 21.226 2.775 24 6.15 24h5.25c.074 0 .15-.074.15-.149V.15c.001-.076-.075-.15-.15-.15zM9.676 22.051H6.15c-2.326 0-4.201-1.875-4.201-4.201V6.15c0-2.326 1.875-4.201 4.201-4.201H9.6l.076 20.102zM3.75 7.199c0 1.275.975 2.25 2.25 2.25s2.25-.975 2.25-2.25c0-1.273-.975-2.25-2.25-2.25s-2.25.977-2.25 2.25z',
  roblox: 'M18.926 23.998 0 18.892 5.075.002 24 5.108ZM15.348 10.09l-5.282-1.453-1.414 5.273 5.282 1.453z',
  googleplay: 'M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z',
};

// Бренд-иконка на градиентном стеклянном значке (аналог apple_crystal по роли).
// Версия иконок — при каждом ре-рендере ассетов бампаем, чтобы кэш Telegram/браузера сбрасывался.
const ICON_VERSION = '6';

export function BrandBadge({ product, size = 92, className = '' }) {
  if (product.icon) {
    return (
      <img
        src={`${product.icon}?v=${ICON_VERSION}`}
        alt=""
        aria-hidden="true"
        className={`block h-auto shrink-0 self-center pointer-events-none select-none ${className}`}
        style={{ width: size }}
      />
    );
  }
  const g = GLYPHS[product.key];
  const r = Math.round(size * 0.29);
  return (
    <div
      className={`relative shrink-0 grid place-items-center pointer-events-none select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* фиолетовое свечение-аура */}
      <div
        aria-hidden
        style={{ position: 'absolute', inset: '1%', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(126,99,239,0.75), rgba(88,54,216,0) 70%)', filter: 'blur(13px)', opacity: 0.75 }}
      />
      {/* стеклянный фиолетовый шар в стиле FLY */}
      <div
        className="relative grid place-items-center overflow-hidden"
        style={{
          width: size, height: size, borderRadius: '50%',
          background: 'radial-gradient(128% 128% at 32% 20%, #ded6ff 0%, #ac97f8 18%, #7e63ef 40%, #6042dd 60%, #4a2bc4 83%, #341d97 100%)',
          boxShadow: '0 20px 42px -14px rgba(74,43,196,0.9), inset 0 3px 5px rgba(255,255,255,0.72), inset 0 -16px 26px rgba(34,16,96,0.5), inset 0 0 0 1px rgba(255,255,255,0.16)',
        }}
      >
        {/* тень-объём снизу (сфера) */}
        <div aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: '50%',
          background: 'radial-gradient(115% 115% at 72% 94%, rgba(28,12,84,0.55) 0%, transparent 46%)' }} />
        {/* логотип, «залитый в стекло» */}
        <svg viewBox="0 0 24 24" width={size * 0.46} height={size * 0.46} aria-hidden
          style={{ position: 'relative', zIndex: 2, filter: 'drop-shadow(0 1.5px 1.5px rgba(28,12,80,0.5))' }}>
          <defs>
            <linearGradient id={`fg-${product.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#e4dbff" />
            </linearGradient>
          </defs>
          <path d={g} fill={`url(#fg-${product.key})`} />
        </svg>
        {/* specular-блик (яркая точка стекла) */}
        <div aria-hidden style={{ position: 'absolute', top: '7%', left: '15%', width: '56%', height: '34%', borderRadius: '50%', zIndex: 3,
          background: 'radial-gradient(closest-side, rgba(255,255,255,0.9), rgba(255,255,255,0) 72%)' }} />
        {/* тонкая дуга-отражение сверху */}
        <div aria-hidden style={{ position: 'absolute', top: '4%', left: '22%', right: '22%', height: '16%', borderRadius: '50%', zIndex: 3,
          background: 'linear-gradient(180deg, rgba(255,255,255,0.7), transparent)' }} />
      </div>
    </div>
  );
}

const baseFaq = (p) => [
  { key: 'redeem', icon: 'KeyRound', title: 'Как активировать код', body: p.redeem },
  { key: 'region', icon: 'UserRound', title: 'Какой аккаунт подходит', body: p.regionNote },
  { key: 'whatfor', icon: 'Tags', title: 'Что можно оплатить', body: p.whatFor },
  { key: 'lost', icon: 'LifeBuoy', title: 'Код не пришёл или потерялся', body: 'Код всегда лежит во вкладке «Мои сертификаты» — оттуда его можно скопировать в любой момент. Если что-то пошло не так, пишите в поддержку (иконка наушников сверху), поможем.' },
];

const mk = (o) => ({
  ...o,
  presets: o.presets || [1000, 2000, 3000, 5000],
  min: o.min || 500,
  max: o.max || 50000,
  faq: baseFaq(o),
});

// Порядок = порядок в каталоге (Apple первым, дальше по спросу).
export const PRODUCTS = {
  apple: mk({
    key: 'apple',
    route: '/gifts/apple',
    name: 'Apple',
    icon: '/apple_crystal.png',
    c1: '#8f9aa6', c2: '#5b6672',
    title: 'Пополнение Apple ID',
    subtitle: 'Турецкий App Store — подписки, игры\nи iCloud в разы дешевле',
    cardName: 'App Store Турция',
    balanceName: 'баланс Apple ID',
    fixedOnly: true,
    // Пакеты itunes-turkey из API Bitrefill (реальные номиналы). Цена = закуп × 2.
    tariffs: [
      { face: '100 TL', rub: 350 },
      { face: '200 TL', rub: 690 },
      { face: '400 TL', rub: 1390 },
      { face: '600 TL', rub: 2090 },
      { face: '800 TL', rub: 2790 },
    ],
    steps: [
      'Регион Apple ID должен быть Турция (поможем переключить за пару минут)',
      'App Store → профиль сверху → «Погасить подарочную карту или код»',
      'Введи код — баланс турецкого App Store пополнится сразу',
    ],
    redeem: 'Открой App Store, нажми на профиль справа сверху → «Погасить подарочную карту или код», введи код. Баланс пополнится сразу. Регион Apple ID должен быть Турция.',
    regionNote: 'Нужен Apple ID с регионом Турция. Если у тебя российский — поможем переключить регион за пару минут, аккаунт и все данные сохранятся.',
    note: 'Нужен Apple ID с регионом Турция — поможем переключить бесплатно',
    whatFor: 'Игры и приложения в App Store, подписки iCloud+, Apple Music, Apple TV+, Arcade и покупки внутри приложений. В турецком регионе те же подписки в разы дешевле, чем в России.',
  }),
  steam: mk({
    key: 'steam',
    name: 'Steam',
    icon: '/brand/steam_crystal.webp',
    c1: '#3a6 a', // overwritten below
    title: 'Пополнение Steam',
    subtitle: 'Пополняй кошелёк Steam рублями —\nигры, DLC и внутриигровые покупки',
    cardName: 'Steam',
    balanceName: 'кошелёк Steam',
    fixedOnly: true,
    // Пакеты steam-usa из API Bitrefill (у них только 5/20/30/200). Цена = закуп × 2.
    tariffs: [
      { face: '$5', rub: 890 },
      { face: '$20', rub: 3390 },
      { face: '$30', rub: 4990 },
    ],
    steps: ['Открой Steam → «Игры» → «Активировать через код»', 'Введи код пополнения кошелька', 'Баланс кошелька пополнится сразу'],
    redeem: 'Открой Steam, меню «Игры» → «Активировать через Steam…» или добавь средства кошельком и введи код. Баланс появится сразу.',
    regionNote: 'Российский аккаунт Steam (регион — Россия). Ничего менять не нужно.',
    note: 'Работает на российском аккаунте Steam',
    whatFor: 'Любые игры и дополнения (DLC) в Steam, внутриигровые покупки. Просто пополняешь кошелёк Steam и тратишь на что угодно в магазине.',
  }),
  playstation: mk({
    key: 'playstation',
    name: 'PlayStation',
    icon: '/brand/playstation_crystal.webp',
    title: 'Пополнение PlayStation',
    subtitle: 'Пополняй кошелёк PSN —\nигры, PS Plus и подписки',
    cardName: 'PlayStation Store',
    balanceName: 'кошелёк PSN',
    fixedOnly: true,
    // Bitrefill PS Turkey TL × EUR≈88 × 2
    tariffs: [
      { face: '250 TL', rub: 890 },
      { face: '500 TL', rub: 1790 },
      { face: '1 000 TL', rub: 3490 },
      { face: '2 000 TL', rub: 6990 },
      { face: '3 000 TL', rub: 10490 },
    ],
    steps: ['Войди в PlayStation Store', 'Меню профиля → «Активировать код»', 'Введи 12-значный код'],
    redeem: 'Войди в PlayStation Store, открой меню профиля → «Активировать код», введи 12-значный код. Средства зачислятся на кошелёк.',
    regionNote: 'Аккаунт PSN нужного региона (обычно Турция). Поможем с активацией.',
    note: 'Активируется на аккаунте PSN нужного региона',
    whatFor: 'Игры и дополнения в PlayStation Store, внутриигровая валюта и подписка PlayStation Plus. Турецкий регион — самый выгодный по ценам.',
  }),
  xbox: mk({
    key: 'xbox',
    name: 'Xbox',
    icon: '/brand/xbox_crystal.webp',
    title: 'Пополнение Xbox',
    subtitle: 'Пополняй счёт Microsoft —\nигры, Game Pass и подписки',
    cardName: 'Xbox / Microsoft',
    balanceName: 'счёт Microsoft',
    fixedOnly: true,
    // Пакеты xbox-live-usa из API Bitrefill. Цена = закуп × 2.
    tariffs: [
      { face: '$10', rub: 1590 },
      { face: '$25', rub: 3890 },
      { face: '$50', rub: 7790 },
      { face: '$100', rub: 15490 },
    ],
    steps: ['Войди в Microsoft Store или на Xbox', '«Активировать код» (Redeem)', 'Введи 25-значный код'],
    redeem: 'Войди в аккаунт Microsoft/Xbox, выбери «Активировать код», введи 25-значный код. Средства появятся на счёте.',
    regionNote: 'Аккаунт Microsoft нужного региона. Поможем с активацией.',
    note: 'Активируется на аккаунте Microsoft нужного региона',
    whatFor: 'Игры в Microsoft Store, подписки Game Pass и Xbox Live Gold, внутриигровые покупки на Xbox и ПК.',
  }),
  nintendo: mk({
    key: 'nintendo',
    name: 'Nintendo',
    icon: '/brand/nintendo_crystal.webp',
    title: 'Пополнение Nintendo',
    subtitle: 'Пополняй счёт Nintendo eShop —\nигры и Switch Online',
    cardName: 'Nintendo eShop',
    balanceName: 'счёт Nintendo',
    fixedOnly: true,
    // Пакеты nintendo-usa из API Bitrefill (макс $50, $100 нет). Цена = закуп × 2.
    tariffs: [
      { face: '$10', rub: 1590 },
      { face: '$20', rub: 3190 },
      { face: '$35', rub: 5490 },
      { face: '$50', rub: 7790 },
    ],
    steps: ['Открой Nintendo eShop', '«Введите номер для активации»', 'Введи код — счёт пополнится'],
    redeem: 'Открой Nintendo eShop, выбери «Введите номер для активации», введи код. Средства зачислятся на счёт eShop.',
    regionNote: 'Аккаунт Nintendo нужного региона. Поможем с активацией.',
    note: 'Активируется на аккаунте Nintendo нужного региона',
    whatFor: 'Игры и дополнения в Nintendo eShop, а также подписка Nintendo Switch Online.',
  }),
  roblox: mk({
    key: 'roblox',
    name: 'Roblox',
    icon: '/brand/roblox_crystal.webp',
    title: 'Пополнение Roblox',
    subtitle: 'Robux для Roblox —\nвнутриигровая валюта',
    cardName: 'Roblox (Robux)',
    balanceName: 'баланс Robux',
    fixedOnly: true,
    // Bitrefill Roblox USD × EUR≈88 × 2
    tariffs: [
      { face: '$10', rub: 1590 },
      { face: '$20', rub: 3190 },
      { face: '$50', rub: 7790 },
      { face: '$100', rub: 15490 },
    ],
    steps: ['Открой roblox.com/redeem', 'Введи PIN-код карты', 'Забери Robux на баланс'],
    redeem: 'Зайди на roblox.com/redeem (или в приложении — «Пополнить Robux» → «Использовать код»), введи PIN. Robux зачислятся сразу.',
    regionNote: 'Любой аккаунт Roblox — код глобальный.',
    note: 'Код Robux работает на любом аккаунте Roblox',
    whatFor: 'Robux — внутриигровая валюта Roblox: скины, гейм-пассы и предметы в любой игре платформы. Код глобальный, регион не важен.',
  }),
  googleplay: mk({
    key: 'googleplay',
    name: 'Google Play',
    icon: '/brand/googleplay_crystal.webp',
    title: 'Пополнение Google Play',
    subtitle: 'Пополняй баланс Google Play —\nигры, приложения и подписки',
    cardName: 'Google Play',
    balanceName: 'баланс Google Play',
    fixedOnly: true,
    // Bitrefill Google Play Turkey TL × EUR≈88 × 2
    tariffs: [
      { face: '100 TL', rub: 350 },
      { face: '200 TL', rub: 690 },
      { face: '500 TL', rub: 1790 },
      { face: '1 000 TL', rub: 3590 },
    ],
    steps: ['Открой Google Play → профиль', '«Платежи и подписки» → «Активировать код»', 'Введи код — баланс пополнится'],
    redeem: 'Открой Google Play, профиль → «Платежи и подписки» → «Активировать код», введи код. Баланс пополнится сразу.',
    regionNote: 'Аккаунт Google нужного региона. Поможем с активацией.',
    note: 'Активируется на аккаунте Google нужного региона',
    whatFor: 'Игры и приложения, подписки и покупки внутри приложений в Google Play. Турецкий регион — самые низкие цены.',
  }),
};

// Бренд-цвета для значков (переопределяем «сырые» дефолты выше явными парами)
PRODUCTS.steam.c1 = '#2a475e'; PRODUCTS.steam.c2 = '#171a21';
PRODUCTS.playstation.c1 = '#0a72d8'; PRODUCTS.playstation.c2 = '#003791';
PRODUCTS.xbox.c1 = '#1aa81a'; PRODUCTS.xbox.c2 = '#0b5e0b';
PRODUCTS.nintendo.c1 = '#ff2233'; PRODUCTS.nintendo.c2 = '#b3000e';
PRODUCTS.roblox.c1 = '#ec4249'; PRODUCTS.roblox.c2 = '#bf1622';
PRODUCTS.googleplay.c1 = '#1fbad6'; PRODUCTS.googleplay.c2 = '#2a7dff';

// Каталог «Подарочные сертификаты» — БЕЗ Apple (у него отдельная плитка/раздел).
export const CATALOG_KEYS = ['steam', 'playstation', 'xbox', 'nintendo', 'roblox', 'googleplay'];
