import React from 'react';
import { Users, Smartphone, Crown } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { Logo } from '../Logo';
import { tg } from '../../lib/tg';
import { cn } from '../../lib/cn';
import { smartHomeTarget } from '../../lib/nav';

/**
 * Floating glass tab-bar.
 * - eSIM section: [Мои eSIM] · FLY (центрированы, без «Подписка»)
 * - VPN/реферал section: [Реферал] · FLY · Подписка
 * activeTab: 'referral' | 'esims' | 'home' | 'subscription' | 'none'
 * firstTab: 'referral' (default) | 'esims'
 */
export function BottomTabBar({ activeTab = 'home', firstTab = 'referral' }) {
  const navigate = useNavigate();
  const location = useLocation();

  const isEsims = firstTab === 'esims';

  return (
    <div className="fly-bottom-nav fixed inset-x-0 bottom-0 z-40 px-safe pb-fixed-bar pointer-events-none">
      <div
        className={cn(
          'flex items-center h-[66px] rounded-[34px] glass shadow-aurora-soft px-2 pointer-events-auto max-w-[420px] mx-auto',
          isEsims && 'justify-center gap-2',
        )}
      >
        <Tab
          active={activeTab === (isEsims ? 'esims' : 'referral')}
          fixedWidth={isEsims}
          icon={
            isEsims ? (
              <Smartphone size={22} strokeWidth={1.8} />
            ) : (
              <Users size={22} strokeWidth={1.8} />
            )
          }
          label={isEsims ? 'Мои eSIM' : 'Реферал'}
          onClick={() => navigate(isEsims ? '/my-esims' : '/vpn/referrals')}
        />
        <Tab
          active={activeTab === 'home'}
          fixedWidth={isEsims}
          highlight
          icon={
            <Logo
              variant="mark"
              tone={activeTab === 'home' ? 'violet' : 'ink'}
              size={20}
              className={activeTab !== 'home' ? 'opacity-35' : ''}
            />
          }
          label="FLY"
          onClick={() => navigate(smartHomeTarget(location.pathname))}
        />
        {!isEsims && (
          <Tab
            active={activeTab === 'subscription'}
            icon={<Crown size={22} strokeWidth={1.8} />}
            label="Подписка"
            onClick={() => navigate('/subscriptions')}
          />
        )}
      </div>
    </div>
  );
}

function Tab({ active, icon, label, onClick, highlight, fixedWidth }) {
  return (
    <motion.button
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      onClick={() => {
        tg.hapticImpact(highlight ? 'medium' : 'light');
        onClick();
      }}
      className={cn(
        'flex flex-col items-center gap-[3px] py-3 rounded-[26px] transition-colors duration-200',
        fixedWidth ? 'w-[110px]' : 'flex-1',
        highlight && active ? 'bg-violet/10' : ''
      )}
    >
      <span className={active ? 'text-violet' : 'text-ink-muted'}>{icon}</span>
      <span
        className={cn(
          'text-[10px] font-medium leading-none',
          active ? 'text-violet' : 'text-ink-muted'
        )}
      >
        {label}
      </span>
    </motion.button>
  );
}
