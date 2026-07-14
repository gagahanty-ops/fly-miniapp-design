import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Smartphone,
  Shield,
  User,
  CreditCard,
  Globe,
  Crown,
  Sun,
  Moon,
  LogOut,
} from 'lucide-react';
import { Logo } from './Logo';
import { AuroraBackdrop } from './AuroraBackdrop';
import { cn } from '../lib/cn';
import { useTheme } from '../ThemeContext';
import { clearAuth, isAuthenticated } from '../api';
import { isDesktopNavVisible } from '../lib/nav';

const NAV = [
  { path: '/', label: 'Главная', icon: Home, match: (p) => p === '/' },
  { path: '/esim', label: 'eSIM', icon: Globe, match: (p) => p === '/esim' || p.startsWith('/countries') || p.startsWith('/plans/') },
  { path: '/my-esims', label: 'Мои eSIM', icon: Smartphone, match: (p) => p === '/my-esims' || p.startsWith('/order/') },
  { path: '/vpn', label: 'VPN', icon: Shield, match: (p) => p.startsWith('/vpn') },
  { path: '/subscriptions', label: 'Подписка', icon: Crown, match: (p) => p === '/subscriptions' },
  { path: '/cards', label: 'Карты', icon: CreditCard, match: (p) => p.startsWith('/cards') },
  { path: '/profile', label: 'Профиль', icon: User, match: (p) => p === '/profile' || p === '/transactions' },
];

function footerBtnClass(extra) {
  return cn(
    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-[14px] font-medium transition-colors w-full',
    extra
  );
}

export function DesktopNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;
  const { theme, tgControlled, toggleTheme } = useTheme();
  const loggedIn = isAuthenticated();

  if (!isDesktopNavVisible(path)) {
    return null;
  }

  const handleLogout = () => {
    clearAuth();
    navigate('/login', { replace: true });
  };

  return (
    <aside className="fly-desktop-nav flex-col shrink-0">
      <AuroraBackdrop compact />

      <div className="relative z-10 flex flex-col flex-1 min-h-0">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="flex w-full items-center justify-center gap-2.5 px-3 py-2 mb-6 rounded-xl hover:bg-violet/5 transition-colors"
      >
        <Logo variant="mark" tone="violet" size={28} />
        <span className="text-[18px] font-bold text-ink tracking-tight">FLY</span>
      </button>

      <nav className="flex flex-col gap-1 flex-1">
        {NAV.map(({ path: to, label, icon: Icon, match }) => {
          const active = match(path);
          return (
            <button
              key={to}
              type="button"
              onClick={() => navigate(to)}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-[14px] font-medium transition-colors',
                active
                  ? 'bg-violet/12 text-violet'
                  : 'text-ink-muted hover:bg-bg-elev hover:text-ink'
              )}
            >
              <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto pt-4 border-t border-line-card flex flex-col gap-1">
        {!tgControlled && (
          <button
            type="button"
            onClick={toggleTheme}
            className={footerBtnClass('text-ink-muted hover:bg-bg-elev hover:text-ink')}
          >
            {theme === 'dark' ? (
              <Sun size={18} strokeWidth={1.8} />
            ) : (
              <Moon size={18} strokeWidth={1.8} />
            )}
            {theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          </button>
        )}
        {loggedIn && (
          <button
            type="button"
            onClick={handleLogout}
            className={footerBtnClass('text-ink-muted hover:bg-error/10 hover:text-error')}
          >
            <LogOut size={18} strokeWidth={1.8} />
            Выйти
          </button>
        )}
      </div>
      </div>
    </aside>
  );
}

export default DesktopNav;
