import { tg } from './tg';

/**
 * Открывает нативный шэр-пикер Telegram («Отправить…»), где пользователь
 * выбирает получателя из недавних чатов/контактов.
 *
 * ВАЖНО: Mini App НЕ может читать список контактов и НЕ может подставить
 * @username в поле ввода. Поддерживаемый нативный механизм — экран
 * t.me/share/url, который открывает выбор недавних чатов. Ручной ввод
 * username остаётся основным путём отправки.
 *
 * @param {object} opts
 * @param {string} [opts.service]  метка сервиса (для будущей аналитики/линка)
 * @param {string} opts.url        ссылка, которую увидит получатель
 * @param {string} opts.text       короткое сообщение к подарку
 */
export function shareGiftViaTelegram({ service, url, text } = {}) {
  const shareUrl = url || 'https://t.me/ullubiewbot';
  const shareText = text || 'Дарю тебе подарок в Fly';

  const link =
    'https://t.me/share/url?url=' +
    encodeURIComponent(shareUrl) +
    '&text=' +
    encodeURIComponent(shareText);

  tg.hapticImpact('light');
  if (typeof tg.openTelegramLink === 'function') {
    tg.openTelegramLink(link);
  }
}
