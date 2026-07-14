import React from 'react';
import { motion } from 'framer-motion';
import { Send } from 'lucide-react';
import { shareGiftViaTelegram } from '../../lib/giftShare';

/**
 * Вторичный путь выбора получателя: открывает нативный «Отправить…» Telegram
 * (недавние чаты/контакты). Ручной ввод username остаётся основным.
 *
 * Mini App не может подставить username из контактов — это нативный
 * шэр-пикер Telegram (t.me/share/url), единственный поддерживаемый механизм.
 */
export function PickRecipientButton({ service, url, text, className }) {
  return (
    <div className={className}>
      <p className="mt-2 text-[12px] text-ink-soft leading-snug">
        или выберите получателя из недавних чатов
      </p>
      <motion.button
        type="button"
        whileTap={{ scale: 0.985 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={() => shareGiftViaTelegram({ service, url, text })}
        className="mt-2 w-full h-11 flex items-center justify-center gap-2 rounded-full bg-violet/10 border border-violet/25 text-violet text-[14px] font-semibold active:bg-violet/15 transition-colors"
      >
        <Send size={16} strokeWidth={2.2} />
        Выбрать в Telegram
      </motion.button>
    </div>
  );
}
