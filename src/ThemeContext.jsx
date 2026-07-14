import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getTelegramColorScheme, isTelegramMiniApp } from './lib/tg';

const ThemeContext = createContext();

const DARK_BG = '#0A0815';
const LIGHT_BG = '#FBF8FF';

function resolveInitialTheme() {
  const tgScheme = getTelegramColorScheme();
  if (tgScheme) return tgScheme;
  try {
    const stored = localStorage.getItem('app-theme');
    if (stored === 'dark' || stored === 'light') return stored;
  } catch (_) {
    /* noop */
  }
  return 'dark';
}

function applyThemeToDom(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.body.setAttribute('data-theme', theme);
  document.body.style.background = '';

  try {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? DARK_BG : LIGHT_BG);
  } catch (_) {}

  try {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      const bg = theme === 'dark' ? DARK_BG : LIGHT_BG;
      tg.setHeaderColor?.(bg);
      tg.setBackgroundColor?.(bg);
    }
  } catch (e) {
    console.warn('Theme TG error:', e);
  }
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(resolveInitialTheme);
  const tgControlled = isTelegramMiniApp();

  useEffect(() => {
    applyThemeToDom(theme);
    if (!tgControlled) {
      try {
        localStorage.setItem('app-theme', theme);
      } catch (_) {
        /* noop */
      }
    }
  }, [theme, tgControlled]);

  useEffect(() => {
    if (!isTelegramMiniApp()) return undefined;
    const w = window.Telegram?.WebApp;
    if (!w?.onEvent) return undefined;

    const syncFromTelegram = () => {
      const next = w.colorScheme === 'dark' ? 'dark' : 'light';
      setTheme(next);
    };

    safe(() => w.onEvent('themeChanged', syncFromTelegram));
    syncFromTelegram();

    return () => {
      safe(() => w.offEvent?.('themeChanged', syncFromTelegram));
    };
  }, []);

  const toggleTheme = useCallback(() => {
    if (tgControlled) return;
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, [tgControlled]);

  return (
    <ThemeContext.Provider value={{ theme, tgControlled, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

function safe(fn) {
  try {
    fn();
  } catch (_) {
    /* noop */
  }
}

export function useTheme() {
  return useContext(ThemeContext);
}
