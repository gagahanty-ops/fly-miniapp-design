import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { adminCheckAdmin } from '../api';

function decodeJwtAdminClaims() {
  try {
    const t = localStorage.getItem('auth_token');
    if (!t || typeof t !== 'string') return null;
    const parts = t.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1]));
    // Бэкенд всегда выдаёт JWT с exp — отсутствие/нечисловое значение считаем
    // невалидным токеном (не трактуем как «вечный»).
    if (typeof payload?.exp !== 'number' || payload.exp * 1000 <= Date.now()) return null;
    if (payload.adm !== true) return null;
    return { is_admin: true, is_super: payload.sup === true };
  } catch {
    return null;
  }
}

/**
 * Проверка прав на admin-страницу.
 *
 * Props:
 *   - requireSuper: если true, разрешает только super-admin'ам
 *     (страницы с финансами и управлением другими админами).
 *     Модератор будет перенаправлен на /admin (а оттуда сам ничего
 *     лишнего не увидит благодаря isSuper-фильтрам в меню).
 *
 * Если в localStorage уже лежит валидный admin-JWT — пускаем сразу без
 * сетевого запроса, а ре-чек делаем в фоне (чтобы продлить токен и
 * подхватить актуальные is_super из БД). Фоновая ошибка не выкидывает
 * пользователя — он продолжает работать на кэшированных правах до истечения
 * JWT. Так пропадает «исчезновение админки» при длительной сессии.
 */
export function AdminGuard({ children, requireSuper = false }) {
  const cached = decodeJwtAdminClaims();
  const initial = cached
    ? (requireSuper && !cached.is_super ? 'deny-super' : 'allow')
    : 'checking';
  const [state, setState] = useState(initial);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const r = await adminCheckAdmin();
        if (cancelled) return;
        if (r?.is_admin !== true) {
          // Если у нас был кэш — не дёргаем пользователя из админки на
          // транзиентной 5-минутной протухшей initData. Только если кэш
          // тоже мёртв — деним.
          if (!cached) setState('deny');
          return;
        }
        if (requireSuper && r?.is_super !== true) {
          setState('deny-super');
          return;
        }
        setState('allow');
      } catch {
        if (!cancelled && !cached) setState('deny');
      }
    };
    run();
    return () => { cancelled = true; };
  }, [requireSuper]);

  if (state === 'checking') {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-bg text-ink-soft gap-3">
        <div
          className="w-8 h-8 rounded-full border-2 border-violet/30 border-t-violet animate-spin"
          aria-label="Загрузка"
        />
        <p className="text-[12px]">Проверка прав…</p>
      </div>
    );
  }
  if (state === 'deny') return <Navigate to="/" replace />;
  if (state === 'deny-super') return <Navigate to="/admin" replace />;
  return children;
}
