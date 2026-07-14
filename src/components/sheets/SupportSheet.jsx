import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, MessageCircle, Send, HelpCircle } from 'lucide-react';
import { tg } from '../../lib/tg';

export function SupportSheet({ onClose }) {
  const items = [
    {
      icon: MessageCircle,
      label: 'Написать в чат',
      sub: 'Ответим в течение 5 минут',
      accent: true,
      url: 'https://t.me/flysup_bot',
    },
    {
      icon: Send,
      label: 'Telegram-канал FLY',
      sub: 'Новости, акции и обновления',
      url: 'https://t.me/flyvpn',
    },
    {
      icon: HelpCircle,
      label: 'Частые вопросы',
      sub: 'Ответы на популярные запросы',
      url: 'https://t.me/flyvpn_faq',
    },
  ];

  return (
    <div className="pt-2 pb-2">
      <h2 className="text-h2 text-ink">Поддержка</h2>
      <p className="mt-1.5 text-[14px] text-ink-muted">
        Мы всегда на связи — выбери удобный способ.
      </p>

      <div className="mt-5 space-y-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              onClick={() => {
                tg.hapticImpact('light');
                tg.openTelegramLink(item.url);
                onClose?.();
              }}
              className="w-full flex items-center gap-4 p-4 rounded-xl bg-bg-card"
            >
              <span
                className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${
                  item.accent ? 'bg-violet text-white' : 'bg-violet/10 text-violet'
                }`}
              >
                <Icon size={18} strokeWidth={2} />
              </span>
              <div className="flex-1 text-left">
                <p className="text-[14px] font-semibold text-ink">{item.label}</p>
                <p className="text-[12px] text-ink-muted mt-0.5">{item.sub}</p>
              </div>
              <ChevronRight size={16} strokeWidth={2} className="text-ink-soft shrink-0" />
            </motion.button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-2 justify-center">
        <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
        <span className="text-[12px] text-ink-muted">Онлайн 24/7</span>
      </div>
    </div>
  );
}
