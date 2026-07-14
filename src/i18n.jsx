import React, { createContext, useContext, useState } from 'react';

const translations = {
  ru: {
    home_title: 'eSIM для повседневного использования',
    home_sub: 'Оставайтесь онлайн за границей с Fly ESIM.',
    home_cta: 'Получить новую eSIM',
    home_popular: 'Популярные направления',
    home_step1: 'Выберите локацию', home_step1d: 'Выберите страну, регион или глобальный тариф.',
    home_step2: 'Выберите тариф', home_step2d: 'Решите, сколько данных вам нужно и на какой срок.',
    home_step3: 'Получите вашу eSIM', home_step3d: 'Оплатите и получите данные вашей eSIM в приложении.',
    compat_ok: 'Ваше устройство поддерживает eSIM',
    compat_warn: 'Проверьте поддержку eSIM в настройках телефона',
    countries_title: 'Выберите регион',
    countries_sub: 'Оставайтесь онлайн за границей с Fly ESIM',
    countries_info: 'eSIM работают только в выбранной локации и могут не работать за её пределами.',
    tab_countries: 'Страны', tab_regions: 'Регионы',
    search: 'Поиск...', continue: 'Продолжить',
    plans_title: 'Выберите тариф',
    plans_sub: 'Выберите объём данных и срок, на который он вам нужен.',
    plans_info: 'Только интернет трафик. Этот тариф не включает номер телефона.',
    days: 'дней', country: 'Страна', region: 'Регион',
    my_esims: 'Мои eSIM', my_esims_sub: 'Управляйте вашими картами',
    tab_active: 'Активные', tab_history: 'История',
    no_esims: 'Нет активных eSIM', no_esims_sub: 'Купите eSIM для путешествий и она появится здесь',
    buy_esim: 'Купить eSIM', history_empty: 'История пуста', history_empty_sub: 'Здесь будут отображаться ваши прошлые заказы',
    scan_qr: 'Отсканируйте для установки eSIM', how_to_install: 'Как установить',
    share: 'Поделиться', share_text: 'Попробуй Fly ESIM — eSIM для путешествий! 🌍✈️',
    favorites: 'Избранное', loading: 'Загрузка...', no_results: 'Ничего не найдено',
    nav_home: 'Главная', nav_esims: 'Мои eSIM', nav_profile: 'Профиль',
    theme_light: 'Светлая', theme_dark: 'Тёмная',
    filter_all: 'Все', filter_volume: 'Объём', filter_duration: 'Срок',
    popular_badge: 'Хит',
  },
  en: {
    home_title: 'eSIM for everyday use',
    home_sub: 'Stay online abroad with Fly ESIM.',
    home_cta: 'Get new eSIM',
    home_popular: 'Popular destinations',
    home_step1: 'Choose location', home_step1d: 'Select a country, region, or global plan.',
    home_step2: 'Choose plan', home_step2d: 'Decide how much data you need and for how long.',
    home_step3: 'Get your eSIM', home_step3d: 'Pay and receive your eSIM data in the app.',
    compat_ok: 'Your device supports eSIM',
    compat_warn: 'Check eSIM support in your phone settings',
    countries_title: 'Select region',
    countries_sub: 'Stay online abroad with Fly ESIM',
    countries_info: 'eSIMs only work in the selected location and may not work outside it.',
    tab_countries: 'Countries', tab_regions: 'Regions',
    search: 'Search...', continue: 'Continue',
    plans_title: 'Choose plan',
    plans_sub: 'Select data volume and duration.',
    plans_info: 'Data only. This plan does not include a phone number.',
    days: 'days', country: 'Country', region: 'Region',
    my_esims: 'My eSIMs', my_esims_sub: 'Manage your cards',
    tab_active: 'Active', tab_history: 'History',
    no_esims: 'No active eSIMs', no_esims_sub: 'Buy an eSIM for travel and it will appear here',
    buy_esim: 'Buy eSIM', history_empty: 'History is empty', history_empty_sub: 'Your past orders will appear here',
    scan_qr: 'Scan to install eSIM', how_to_install: 'How to install',
    share: 'Share', share_text: 'Try Fly ESIM — eSIM for travel! 🌍✈️',
    favorites: 'Favorites', loading: 'Loading...', no_results: 'Nothing found',
    nav_home: 'Home', nav_esims: 'My eSIMs', nav_profile: 'Profile',
    theme_light: 'Light', theme_dark: 'Dark',
    filter_all: 'All', filter_volume: 'Volume', filter_duration: 'Duration',
    popular_badge: 'Popular',
  },
};

const I18nContext = createContext();

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('app-lang') || 'ru');

  const t = (key) => translations[lang]?.[key] || translations.ru[key] || key;

  const toggleLang = () => {
    const next = lang === 'ru' ? 'en' : 'ru';
    setLang(next);
    localStorage.setItem('app-lang', next);
  };

  return (
    <I18nContext.Provider value={{ lang, t, toggleLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
