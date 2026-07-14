import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, ChevronLeft, Wallet, Headphones, History, Gift } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { tg } from '../../lib/tg';
import { cn } from '../../lib/cn';

const SUPPORT_URL = 'https://t.me/flysup_bot';
const openSupportChat = () => tg.openTelegramLink(SUPPORT_URL);

export function PageHeader({
  onBack,
  onProfile,
  onTopup,
  onSupport,
  onHistory,
  onGifts,
  variant = 'icons',
}) {
  const user = tg.user();

  if (variant === 'full') {
    return (
      <div className="flex items-center justify-between px-safe pt-2 pb-3.5 gap-2">
        <motion.button
          whileTap={onProfile ? { scale: 0.96 } : undefined}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          onClick={() => {
            if (onProfile) {
              tg.hapticImpact('light');
              onProfile();
            }
          }}
          className="flex items-center gap-2.5 h-9 pl-1.5 pr-3 rounded-full bg-bg-card border border-line-card text-violet shrink-0"
        >
          <Avatar
            name={`${user.first_name} ${user.last_name}`}
            src={user.photo_url || undefined}
            size="xs"
          />
          <span className="text-[13px] font-medium">{user.first_name}</span>
          {onProfile && <ChevronRight size={14} strokeWidth={2.5} className="opacity-60" />}
        </motion.button>
        <div className="flex items-center gap-2">
          {onSupport && <IconBtn icon={Headphones} label="Поддержка" onClick={openSupportChat} />}
          {onTopup && (
            <IconBtn icon={Wallet} label="Пополнить" onClick={onTopup} variant="primary" />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between px-safe pt-2 pb-3.5 gap-2">
      {onBack ? (
        <motion.button
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          onClick={() => {
            tg.hapticImpact('light');
            onBack();
          }}
          aria-label="Назад"
          className="shrink-0 w-10 h-10 grid place-items-center rounded-full bg-bg-card border border-line-card text-ink active:bg-violet/10"
        >
          <ChevronLeft size={20} strokeWidth={2.4} />
        </motion.button>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-2">
        {onHistory && <IconBtn icon={History} label="История" onClick={onHistory} />}
        {onGifts && <IconBtn icon={Gift} label="Подарки" onClick={onGifts} />}
        {onSupport && <IconBtn icon={Headphones} label="Поддержка" onClick={openSupportChat} />}
        {onTopup && (
          <IconBtn icon={Wallet} label="Пополнить" onClick={onTopup} variant="primary" />
        )}
      </div>
    </div>
  );
}

function IconBtn({ icon: Icon, label, onClick, variant = 'default', className }) {
  return (
    <motion.button
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      onClick={() => {
        tg.hapticImpact('light');
        onClick();
      }}
      aria-label={label}
      className={cn(
        'shrink-0 w-10 h-10 grid place-items-center rounded-full',
        variant === 'primary'
          ? 'bg-violet text-white shadow-fly-sm active:bg-violet-deep'
          : 'bg-bg-card border border-line-card text-violet active:bg-violet/10',
        className
      )}
    >
      <Icon size={18} strokeWidth={2} />
    </motion.button>
  );
}
