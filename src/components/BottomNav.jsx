import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Home as HomeIcon,
  Smartphone,
  User as UserIcon,
  Shield,
  Key,
} from 'lucide-react';
import { Logo } from './Logo';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { smartHomeTarget } from '../lib/nav';

const esimItems = [
  { key: 'home', label: 'Главная', path: '/esim', icon: HomeIcon },
  { key: 'esims', label: 'Мои eSIM', path: '/my-esims', icon: Smartphone },
  { key: 'profile', label: 'Профиль', path: '/profile', icon: UserIcon },
];

const vpnItems = [
  { key: 'home', label: 'Главная', path: '/vpn', icon: Shield },
  { key: 'keys', label: 'Ключи', path: '/vpn/keys', icon: Key },
  { key: 'profile', label: 'Профиль', path: '/vpn/profile', icon: UserIcon },
];

function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const isVpn = location.pathname.startsWith('/vpn');
  const items = isVpn ? vpnItems : esimItems;

  const activeKey = (() => {
    const p = location.pathname;
    if (isVpn) {
      if (p === '/vpn') return 'home';
      if (p.startsWith('/vpn/keys')) return 'keys';
      if (p.startsWith('/vpn/profile')) return 'profile';
      return '';
    }
    if (p === '/esim') return 'home';
    if (p === '/my-esims') return 'esims';
    if (p === '/profile') return 'profile';
    return '';
  })();

  return (
    <nav className="fly-bottom-nav fixed inset-x-0 bottom-0 z-40 px-safe pb-fixed-bar pointer-events-none">
      <div className="flex items-center h-[66px] rounded-[34px] glass shadow-aurora-soft px-2 max-w-[420px] mx-auto pointer-events-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;
          const isCenter = item.key === 'home';
          return (
            <motion.button
              key={item.key}
              whileTap={{ scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              onClick={() => {
                tg.hapticImpact(isCenter ? 'medium' : 'light');
                // Центральная FLY-кнопка — двухступенчатая «домой»:
                // подстраница → главная сервиса → глобальная главная.
                // Прочие табы — как было, простая навигация.
                navigate(isCenter ? smartHomeTarget(location.pathname) : item.path);
              }}
              className={cn(
                'flex-1 flex flex-col items-center gap-[3px] py-3 rounded-[26px] transition-colors duration-200',
                isCenter && isActive ? 'bg-violet/10' : ''
              )}
            >
              {isCenter ? (
                <Logo
                  variant="mark"
                  tone={isActive ? 'violet' : 'ink'}
                  size={22}
                  className={isActive ? '' : 'opacity-35'}
                />
              ) : (
                <Icon
                  size={22}
                  strokeWidth={1.8}
                  className={isActive ? 'text-violet' : 'text-ink-muted'}
                />
              )}
              <span
                className={cn(
                  'text-[10px] font-medium leading-none',
                  isActive ? 'text-violet' : 'text-ink-muted'
                )}
              >
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}

export default BottomNav;
