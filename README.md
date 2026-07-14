# FLY Mini App — дизайн (frontend)

Исходный код дизайна мини-приложения FLY (Telegram Web App). Это фронтенд-часть: вёрстка, экраны, стили, анимации, ассеты. Бэкенд и любые секреты (токены, ключи, пароли) в репозиторий **не входят**.

## Стек

- React 18 + Vite 5
- Tailwind CSS 3
- framer-motion (анимации)
- lucide-react (иконки)
- React Router

## Запуск

```bash
npm install
npm run dev      # локальная разработка
npm run build    # прод-сборка в dist/
```

Мини-апп рассчитан на запуск внутри Telegram Web App (объект `window.Telegram.WebApp`). В обычном браузере часть функций (тема, safe-area, кнопки Telegram) эмулируется — см. `src/lib/tg.js`.

## Структура

```
src/
  pages/        экраны (61 шт.): VPN, eSIM, Карты, Подарки, профиль, админка
  components/   переиспользуемые компоненты и UI-киты
  lib/          утилиты: tg.js (мост к Telegram), cn.js, nav.js, cbrRate.js (курс ЦБ)
  data/         моки данных для витрины
  api.js        клиент к бэкенд-API (эндпоинты; сам бэкенд не входит)
public/         статические ассеты: обложки карт (webp), иконки, шрифты
index.html      точка входа
```

## Ключевые экраны дизайна карт

- `src/pages/Cards.jsx` — раздел «Карты»
- `src/pages/CardSelect.jsx` — выбор карты (три карты, сравнение, FAQ)
- `src/pages/CardTariffDetail.jsx` — детальная карточка тарифа
- `src/pages/CardCheckout.jsx` — оформление
- `src/pages/CardsGifts.jsx` — «Подарить карту»

## API

`src/api.js` обращается к бэкенду по относительным путям `/api/...`. Базовый URL и авторизация задаются в рантайме (Telegram initData → JWT). Для локальной работы без бэкенда используются моки из `src/data/`.
