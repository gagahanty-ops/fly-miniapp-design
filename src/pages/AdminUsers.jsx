import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Users,
  UserPlus,
  Wallet,
  ShieldOff,
  Star,
  ChevronRight,
  ShoppingBag,
  Clock,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Input } from '../components/ui/Input';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { cn } from '../lib/cn';
import { adminGetUsers, adminGetUsersStats, adminCheckAdmin } from '../api';

const FILTERS = [
  { key: '', label: 'Все', icon: Users },
  { key: 'new', label: 'Новые', icon: UserPlus },
  { key: 'with_balance', label: 'С балансом', icon: Wallet },
  { key: 'blocked', label: 'Блок', icon: ShieldOff },
  { key: 'admin', label: 'Админы', icon: Star },
];

const SORTS = [
  { key: 'recent', label: 'Новые' },
  { key: 'oldest', label: 'Старые' },
  { key: 'spent', label: 'По тратам' },
  { key: 'orders', label: 'По заказам' },
  { key: 'balance', label: 'По балансу' },
  { key: 'name', label: 'По имени' },
];

function relativeDays(iso) {
  if (!iso) return null;
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days === 0) return 'сегодня';
  if (days === 1) return 'вчера';
  if (days < 7) return `${days} дн.`;
  if (days < 30) return `${Math.floor(days / 7)} нед.`;
  return `${Math.floor(days / 30)} мес.`;
}

export default function AdminUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState('recent');
  const [loading, setLoading] = useState(true);
  const [isSuper, setIsSuper] = useState(false);
  const usersReqSeq = useRef(0);
  
  useEffect(() => {
    adminCheckAdmin()
      .then((r) => setIsSuper(r?.is_super === true))
      .catch(() => {});
  }, []);
  // Балансы доступны и модераторам — оставляем фильтр/сортировку
  // «по балансу». А вот «потрачено» (spent) — это про cash flow,
  // только super.
  const visibleFilters = FILTERS;
  const visibleSorts = SORTS.filter((s) => isSuper || s.key !== 'spent');

  const loadUsers = useCallback(() => {
    const seq = ++usersReqSeq.current;
    setLoading(true);
    adminGetUsers({ search, filter, sort })
      .then((rows) => {
        if (seq !== usersReqSeq.current) return;
        setUsers(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        // Не затираем уже загруженный список из-за временного сбоя/гонки.
      })
      .finally(() => {
        if (seq === usersReqSeq.current) setLoading(false);
      });
  }, [search, filter, sort]);

  useEffect(() => {
    adminGetUsersStats()
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  useEffect(() => {
    const t = setTimeout(loadUsers, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [loadUsers, search]);

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => navigate('/admin')} />
      <div className="px-safe pt-2 pb-8">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-full bg-violet/10 text-violet grid place-items-center">
            <Users size={20} strokeWidth={2} />
          </span>
          <div>
            <h1 className="text-[24px] font-bold text-ink tracking-tight leading-none">
              Пользователи
            </h1>
            <p className="mt-1 text-[13px] text-ink-muted">
              {users.length} из {stats?.total || 0}
            </p>
          </div>
        </div>

        {/* Stats grid */}
        {stats && (
          <div className="mt-5 grid grid-cols-4 gap-2">
            <StatTile value={stats.total} label="Всего" />
            <StatTile value={stats.new_this_week} label="За неделю" accent="success" />
            <StatTile value={stats.with_balance} label="С балансом" accent="violet" />
            <StatTile value={stats.blocked} label="Блок" accent="error" />
          </div>
        )}

        {/* Search */}
        <div className="mt-4">
          <Input
            iconLeft={<Search size={17} />}
            placeholder="Поиск по имени, username, ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Filter chips */}
        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5">
          {visibleFilters.map((f) => {
            const Icon = f.icon;
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  'shrink-0 h-9 px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors',
                  active
                    ? 'bg-violet text-white shadow-fly-sm'
                    : 'bg-bg-card border border-line-card text-ink-muted active:bg-violet/5'
                )}
              >
                <Icon size={14} strokeWidth={2} />
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Sort row */}
        <div className="mt-3 flex items-center gap-2">
          <span className="text-[12px] text-ink-muted shrink-0">Сортировка:</span>
          <select
            className="flex-1 h-10 rounded-full bg-bg-card border border-line-card px-4 text-[13px] text-ink outline-none focus-visible:border-violet appearance-none"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2.5'><polyline points='6 9 12 15 18 9'/></svg>\")",
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 14px center',
              paddingRight: 36,
            }}
          >
            {visibleSorts.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {/* List */}
        {loading ? (
          <div className="mt-4 space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[72px] rounded-xl" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="mt-6 rounded-xl bg-bg-card border border-line-card py-10 text-center text-[14px] text-ink-muted">
            Нет пользователей
          </div>
        ) : (
          <div className="mt-4 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
            {users.map((u) => {
              const name = u.first_name || u.username || `ID ${u.telegram_id}`;
              const last = relativeDays(u.last_order_at);
              return (
                <button
                  key={u.id}
                  onClick={() => navigate(`/admin/users/${u.id}`)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5 transition-colors"
                >
                  <div className="relative shrink-0">
                    <Avatar name={name} size="md" />
                    {u.is_blocked && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-error border-2 border-bg-card" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[14px] font-semibold text-ink leading-tight truncate">
                        {name}
                      </p>
                      {u.is_admin && (
                        <Badge tone="warning" className="px-1.5 py-0.5 normal-case">
                          <Star size={10} strokeWidth={2.5} />
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-ink-muted truncate mt-0.5">
                      @{u.username || u.telegram_id}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                      <Info icon={<Wallet size={11} strokeWidth={2} />}>
                        {u.balance} ₽
                      </Info>
                      <Info icon={<ShoppingBag size={11} strokeWidth={2} />}>
                        {u.orders_count || 0}
                      </Info>
                      {isSuper && (
                        <Info muted>
                          <span className="text-[10px] mr-0.5">∑</span>
                          {u.total_spent || 0} ₽
                        </Info>
                      )}
                      {last && (
                        <Info muted icon={<Clock size={11} strokeWidth={2} />}>
                          {last}
                        </Info>
                      )}
                    </div>
                  </div>
                  <ChevronRight size={16} strokeWidth={2} className="shrink-0 text-ink-soft" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Screen>
  );
}

function StatTile({ value, label, accent }) {
  const valColor =
    accent === 'success'
      ? 'text-success'
      : accent === 'violet'
        ? 'text-violet'
        : accent === 'error'
          ? 'text-error'
          : 'text-ink';
  return (
    <div className="rounded-xl bg-bg-card border border-line-card p-3 text-center">
      <p className={cn('text-[20px] font-extrabold leading-none tabular-nums', valColor)}>
        {value}
      </p>
      <p className="mt-1.5 text-[10px] uppercase tracking-wide text-ink-soft font-semibold">
        {label}
      </p>
    </div>
  );
}

function Info({ icon, muted, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-[11px] font-semibold',
        muted ? 'text-ink-muted font-medium' : 'text-ink'
      )}
    >
      {icon && <span className="text-ink-soft">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
