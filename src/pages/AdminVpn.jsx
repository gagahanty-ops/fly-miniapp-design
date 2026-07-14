import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  Users,
  CreditCard,
  Wallet,
  Tag,
  Megaphone,
  Smartphone,
  Gift,
  TrendingUp,
  Plus,
  Trash2,
  Check,
  X,
  Send,
  ChevronRight,
  Sparkles,
  Server,
  Coins,
  Gauge,
  Database,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Sheet } from '../components/ui/Sheet';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Section } from '../components/ui/Section';
import { Skeleton } from '../components/ui/Skeleton';
import { cn } from '../lib/cn';
import { tg } from '../lib/tg';
import {
  vpnAdminStats, vpnAdminUsers, vpnAdminPayments,
  vpnAdminWithdrawals, vpnAdminApproveWithdraw, vpnAdminRejectWithdraw,
  vpnAdminPromos, vpnAdminCreatePromo, vpnAdminDeletePromo,
  vpnAdminBroadcast,
  vpnAdminGetSquads, vpnAdminSaveSquads,
  vpnAdminGetCatalog, vpnAdminSaveCatalog,
  vpnAdminGetTrafficPackages, vpnAdminSaveTrafficPackages,
} from '../api';
import { setVpnTiers } from '../data/vpnPlans';

function notify(t) {
  try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred(t); } catch (_) {}
}

function fmtRub(n) {
  return `${Math.round(Number(n || 0)).toLocaleString('ru-RU')} ₽`;
}
function fmtDate(iso) {
  if (!iso) return '';
  try { return new Date(iso).toLocaleDateString('ru-RU'); } catch (_) { return ''; }
}
function fmtDateTime(iso) {
  if (!iso) return '';
  try { return new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; }
}

function AdminVpn() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [sheet, setSheet] = useState(null); // 'users' | 'pays' | 'withd' | 'promo' | 'bcast'
  // Default to false (hide finance) until backend confirms super status —
  // иначе при загрузке модератор успевает увидеть финансовые tile'ы.
  const isSuper = stats ? stats.is_super !== false : false;

  useEffect(() => {
    vpnAdminStats()
      .then((s) => { setStats(s); setErr(''); })
      .catch((e) => setErr(e.message || 'Ошибка'))
      .finally(() => setLoading(false));
  }, []);

  const reloadStats = useCallback(() => {
    vpnAdminStats().then(setStats).catch(() => {});
  }, []);

  return (
    <>
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => navigate('/admin')} />

        <div className="px-safe pt-2 pb-8">
          <h1 className="text-[24px] font-bold text-ink tracking-tight">VPN · админка</h1>
          <p className="mt-1 text-[14px] text-ink-muted">FLY VPN — подписки, выплаты, промо</p>

          {/* Hero metric */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 relative overflow-hidden rounded-xl bg-gradient-to-br from-violet to-violet-deep text-white p-5 shadow-fly-md"
          >
            <span aria-hidden className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 pointer-events-none" />
            <span aria-hidden className="absolute -bottom-16 -left-10 w-44 h-44 rounded-full bg-white/5 pointer-events-none" />

            <div className="relative flex items-center gap-1.5 text-[11px] text-white/75 font-medium">
              <Sparkles size={12} strokeWidth={2.5} />
              FLY VPN · live
            </div>

            <div className="relative mt-2">
              <p className="text-[11px] uppercase tracking-wider text-white/70 font-semibold">
                {isSuper ? 'Выручка всего' : 'Подписки активные'}
              </p>
              <p className="mt-1 text-[34px] font-bold leading-none tabular-nums tracking-tight">
                {loading ? '—' : (isSuper ? fmtRub(stats?.revenue_total || 0) : (stats?.subscriptions_active ?? 0))}
              </p>
              {isSuper && (
                <p className="mt-1 text-[12px] text-white/65">
                  {stats?.purchases_total || 0} покупок · 24ч: {fmtRub(stats?.revenue_24h || 0)}
                </p>
              )}
            </div>

            <div className="relative mt-4 grid grid-cols-3 gap-3">
              <HeroCell label="Юзеров" value={stats?.users_total ?? '—'} />
              <HeroCell label="Активных" value={stats?.subscriptions_active ?? '—'} />
              <HeroCell label="Устройств" value={stats?.devices_connected ?? '—'} />
            </div>
          </motion.div>

          {err && (
            <div className="mt-3 rounded-md bg-error/10 border border-error/25 text-error px-3 py-2.5 text-[12px]">
              {err}
            </div>
          )}

          {/* Stats grid */}
          {loading ? (
            <div className="mt-3 grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[88px] rounded-xl" />
              ))}
            </div>
          ) : (
            <>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <StatTile
                  icon={<ShieldCheck size={14} strokeWidth={2.4} />}
                  label="Подписки"
                  value={stats?.subscriptions_active || 0}
                  sub={`${stats?.subscriptions_trial || 0} trial · ${stats?.subscriptions_paid || 0} платных`}
                />
                <StatTile
                  icon={<Smartphone size={14} strokeWidth={2.4} />}
                  label="Устройств"
                  value={stats?.devices_connected || 0}
                  sub="онлайн"
                />
                <StatTile
                  icon={<Gift size={14} strokeWidth={2.4} />}
                  label="Подарков"
                  value={stats?.gifts_sent || 0}
                  sub={`${stats?.gifts_activated || 0} активированы`}
                />
                {isSuper && (
                  <StatTile
                    icon={<Wallet size={14} strokeWidth={2.4} />}
                    label="К выплате"
                    value={stats?.withdrawals_pending || 0}
                    sub={`баланс: ${fmtRub(stats?.wallet_total || 0)}`}
                    accent={Number(stats?.withdrawals_pending || 0) > 0 ? 'warning' : null}
                  />
                )}
              </div>

              {isSuper && (
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <MicroTile
                    icon={<TrendingUp size={14} strokeWidth={2.4} />}
                    label="Выручка 24ч"
                    value={fmtRub(stats?.revenue_24h || 0)}
                  />
                  <MicroTile
                    icon={<CreditCard size={14} strokeWidth={2.4} />}
                    label="Всего покупок"
                    value={stats?.purchases_total || 0}
                  />
                </div>
              )}
            </>
          )}

          {/* Sections */}
          <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
            Разделы
          </p>
          <div className="rounded-xl bg-bg-card overflow-hidden border border-line-card divide-y divide-line-card">
            <SectionRow
              icon={<Users size={18} strokeWidth={2} />}
              title="Пользователи"
              sub="Подписки, балансы и рефералы"
              onClick={() => setSheet('users')}
            />
            {isSuper && (
              <SectionRow
                icon={<CreditCard size={18} strokeWidth={2} />}
                title="Платежи"
                sub="История оплат подписок"
                onClick={() => setSheet('pays')}
              />
            )}
            {isSuper && (
              <SectionRow
                icon={<Wallet size={18} strokeWidth={2} />}
                title="Заявки на вывод"
                sub={stats?.withdrawals_pending ? `${stats.withdrawals_pending} в обработке` : 'Реферальные выплаты'}
                badge={stats?.withdrawals_pending > 0 ? stats.withdrawals_pending : null}
                onClick={() => setSheet('withd')}
              />
            )}
            <SectionRow
              icon={<Tag size={18} strokeWidth={2} />}
              title="Промокоды"
              sub="Скидки и акции"
              onClick={() => setSheet('promo')}
            />
            <SectionRow
              icon={<Megaphone size={18} strokeWidth={2} />}
              title="Рассылка"
              sub="Сообщения по сегментам"
              onClick={() => setSheet('bcast')}
            />
            <SectionRow
              icon={<Server size={18} strokeWidth={2} />}
              title="Сквады"
              sub="Какие squad'ы выдавать триалу и платным"
              onClick={() => setSheet('squads')}
            />
            <SectionRow
              icon={<Coins size={18} strokeWidth={2} />}
              title="Тарифы и пробный период"
              sub="Цены, устройства, длительность триала"
              onClick={() => setSheet('catalog')}
            />
            <SectionRow
              icon={<Database size={18} strokeWidth={2} />}
              title="Докупка LTE — пакеты и цены"
              sub="Сколько ГБ и за сколько докупать"
              onClick={() => setSheet('traffic_pkgs')}
            />
          </div>
        </div>
      </Screen>

      {/* Users sheet */}
      <Sheet open={sheet === 'users'} onClose={() => setSheet(null)}>
        <UsersSheet />
      </Sheet>

      {/* Payments sheet */}
      <Sheet open={sheet === 'pays'} onClose={() => setSheet(null)}>
        <PaymentsSheet />
      </Sheet>

      {/* Withdrawals sheet */}
      <Sheet open={sheet === 'withd'} onClose={() => setSheet(null)}>
        <WithdrawalsSheet onChanged={reloadStats} />
      </Sheet>

      {/* Promo sheet */}
      <Sheet open={sheet === 'promo'} onClose={() => setSheet(null)}>
        <PromosSheet />
      </Sheet>

      {/* Broadcast sheet */}
      <Sheet open={sheet === 'bcast'} onClose={() => setSheet(null)}>
        <BroadcastSheet />
      </Sheet>

      {/* Squads sheet */}
      <Sheet open={sheet === 'squads'} onClose={() => setSheet(null)}>
        <SquadsSheet />
      </Sheet>

      {/* Catalog sheet */}
      <Sheet open={sheet === 'catalog'} onClose={() => setSheet(null)}>
        <CatalogSheet />
      </Sheet>

      {/* Traffic packages sheet */}
      <Sheet open={sheet === 'traffic_pkgs'} onClose={() => setSheet(null)}>
        <TrafficPackagesSheet />
      </Sheet>
    </>
  );
}

/* ─────────────────────────────────────── building blocks ─────────────────────────────────────── */

function HeroCell({ label, value }) {
  return (
    <div className="rounded-md bg-white/10 backdrop-blur-sm px-2 py-2 text-center">
      <p className="text-[16px] font-bold text-white leading-tight tabular-nums">{value}</p>
      <p className="text-[9px] uppercase tracking-wider text-white/60 font-semibold mt-0.5">{label}</p>
    </div>
  );
}

function StatTile({ icon, label, value, sub, accent }) {
  const valueColor =
    accent === 'success' ? 'text-success'
    : accent === 'warning' ? 'text-warning'
    : accent === 'error' ? 'text-error'
    : 'text-ink';
  return (
    <div className="rounded-xl bg-bg-card p-4 border border-line-card">
      <div className="flex items-center gap-1.5 text-ink-soft">
        <span className="text-violet">{icon}</span>
        <p className="text-[11px] uppercase tracking-wide font-semibold">{label}</p>
      </div>
      <p className={cn('mt-1 text-[22px] font-bold leading-tight tabular-nums', valueColor)}>{value}</p>
      {sub && <p className="text-[11px] text-ink-muted mt-0.5">{sub}</p>}
    </div>
  );
}

function MicroTile({ icon, label, value }) {
  return (
    <div className="rounded-md bg-bg-card border border-line-card px-3 py-3 flex items-center gap-2.5">
      <span className="shrink-0 w-8 h-8 rounded-full bg-violet/10 text-violet grid place-items-center">
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] uppercase tracking-wide text-ink-soft font-semibold">{label}</p>
        <p className="text-[14px] font-bold text-ink tabular-nums leading-tight">{value}</p>
      </div>
    </div>
  );
}

function SectionRow({ icon, title, sub, onClick, badge }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5 transition-colors"
    >
      <span className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-violet grid place-items-center">
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold text-ink leading-tight truncate">{title}</p>
        <p className="text-[12px] text-ink-muted truncate mt-0.5">{sub}</p>
      </div>
      {badge != null && (
        <span className="shrink-0 inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-warning text-white text-[11px] font-bold">
          {badge}
        </span>
      )}
      <ChevronRight size={18} strokeWidth={2} className="shrink-0 text-ink-soft" />
    </button>
  );
}

function SheetHeader({ icon, title, subtitle }) {
  return (
    <div className="flex items-center gap-3 pt-1 pb-4">
      <span className="shrink-0 w-11 h-11 rounded-full bg-violet/10 text-violet grid place-items-center">
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <h2 className="text-[18px] font-bold text-ink leading-tight">{title}</h2>
        {subtitle && <p className="text-[12px] text-ink-muted mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

function EmptyState({ children }) {
  return (
    <div className="rounded-xl bg-bg-card border border-line-card px-4 py-8 text-center text-[13px] text-ink-muted">
      {children}
    </div>
  );
}

/* ─────────────────────────────────────── Users ─────────────────────────────────────── */

function UsersSheet() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    vpnAdminUsers(100)
      .then((r) => setUsers(r.users || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <SheetHeader
        icon={<Users size={20} strokeWidth={2} />}
        title="Пользователи VPN"
        subtitle={loading ? 'Загрузка…' : `${users.length} пользователей`}
      />

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[58px] rounded-md" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState>Пользователей нет</EmptyState>
      ) : (
        <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
          {users.map((u) => (
            <div key={u.telegram_id} className="flex items-center gap-3 px-4 py-3">
              <span className="shrink-0 w-9 h-9 rounded-full bg-violet text-white grid place-items-center text-[13px] font-bold">
                {String(u.telegram_id).slice(-2)}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-ink tabular-nums truncate">
                  tg://{u.telegram_id}
                </p>
                <p className="text-[11px] text-ink-muted truncate">
                  {u.has_sub ? `${u.sub_tier}${u.is_trial ? ' · trial' : ''}` : 'без подписки'}
                  {' · '}
                  {u.devices_used} устр.
                  {u.referred_users > 0 && ` · ${u.referred_users} рефов`}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[14px] font-bold text-ink tabular-nums">
                  {fmtRub(u.balance)}
                </p>
                {u.has_sub && u.sub_expires_at && (
                  <p className="text-[10px] text-ink-soft mt-0.5">до {fmtDate(u.sub_expires_at)}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────── Payments ─────────────────────────────────────── */

function PaymentsSheet() {
  const [pays, setPays] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    vpnAdminPayments(100)
      .then((r) => setPays(r.payments || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <SheetHeader
        icon={<CreditCard size={20} strokeWidth={2} />}
        title="Платежи"
        subtitle={loading ? 'Загрузка…' : `${pays.length} платежей`}
      />

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[58px] rounded-md" />
          ))}
        </div>
      ) : pays.length === 0 ? (
        <EmptyState>Платежей пока нет</EmptyState>
      ) : (
        <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
          {pays.map((p) => (
            <div key={p.id} className="flex items-center gap-3 px-4 py-3">
              <span className="shrink-0 w-9 h-9 rounded-full bg-violet/10 text-violet grid place-items-center">
                <CreditCard size={16} strokeWidth={2} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-ink truncate">
                  {p.tier_id} · {p.plan_id}
                </p>
                <p className="text-[11px] text-ink-muted truncate">
                  tg://{p.telegram_id} · {p.method} · {fmtDateTime(p.created_at)}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[14px] font-bold text-ink tabular-nums">
                  {fmtRub(p.breakdown?.total)}
                </p>
                <div className="mt-0.5">
                  <Badge tone={p.status === 'paid' ? 'success' : 'warning'} className="text-[10px] px-2 py-0.5">
                    {p.status}
                  </Badge>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────── Withdrawals ─────────────────────────────────────── */

function WithdrawalsSheet({ onChanged }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await vpnAdminWithdrawals();
      setList(r.withdrawals || []);
    } catch (_) {}
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (id, action) => {
    if (busy) return;
    tg.hapticImpact('medium');
    setBusy(id);
    try {
      if (action === 'ok') await vpnAdminApproveWithdraw(id);
      else await vpnAdminRejectWithdraw(id);
      notify('success');
      await load();
      onChanged?.();
    } catch (_) {
      notify('error');
    } finally {
      setBusy(null);
    }
  };

  const pending = list.filter((w) => w.status === 'pending').length;

  return (
    <div>
      <SheetHeader
        icon={<Wallet size={20} strokeWidth={2} />}
        title="Заявки на вывод"
        subtitle={loading ? 'Загрузка…' : pending ? `${pending} в обработке` : 'Все заявки обработаны'}
      />

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[110px] rounded-xl" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState>Заявок нет</EmptyState>
      ) : (
        <div className="space-y-2">
          {list.map((w) => {
            const tone =
              w.status === 'pending' ? 'warning'
              : w.status === 'approved' ? 'success'
              : 'error';
            const label =
              w.status === 'pending' ? 'В обработке'
              : w.status === 'approved' ? 'Одобрено'
              : 'Отклонено';
            return (
              <div key={w.id} className="rounded-xl bg-bg-card border border-line-card p-4">
                <div className="flex items-start gap-3">
                  <span className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-violet grid place-items-center">
                    <Wallet size={18} strokeWidth={2} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[16px] font-bold text-ink tabular-nums">
                      {fmtRub(w.amount)} · {w.type === 'card' ? 'Карта' : 'Баланс'}
                    </p>
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      tg://{w.telegram_id} · {fmtDateTime(w.created_at)}
                    </p>
                    {w.type === 'card' && w.card_number && (
                      <p className="text-[12px] text-ink mt-1 font-mono">
                        {w.card_number}{w.card_holder ? ` · ${w.card_holder}` : ''}{w.bank_name ? ` · ${w.bank_name}` : ''}
                      </p>
                    )}
                  </div>
                  <Badge tone={tone} className="shrink-0">{label}</Badge>
                </div>

                {w.note && w.status !== 'pending' && (
                  <p className="mt-2 text-[11px] text-ink-muted italic">
                    Примечание: {w.note}
                  </p>
                )}

                {w.status === 'pending' && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="bg-error/10 text-error hover:bg-error/15"
                      onClick={() => act(w.id, 'no')}
                      disabled={busy === w.id}
                      block
                    >
                      <X size={14} strokeWidth={2.5} /> Отклонить
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => act(w.id, 'ok')}
                      loading={busy === w.id}
                      block
                    >
                      <Check size={14} strokeWidth={2.5} /> Одобрить
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────── Promos ─────────────────────────────────────── */

function PromosSheet() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState('');
  const [type, setType] = useState('percent');
  const [value, setValue] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await vpnAdminPromos();
      setList(r.promos || []);
    } catch (_) {}
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const create = async () => {
    setErr(''); setOk('');
    setBusy(true);
    try {
      await vpnAdminCreatePromo({ code: code.trim(), type, value: Number(value) });
      setOk(`Код ${code.trim().toUpperCase()} создан`);
      setCode(''); setValue('');
      notify('success');
      await load();
    } catch (e) {
      setErr(e.message || 'Ошибка создания');
      notify('error');
    } finally {
      setBusy(false);
    }
  };

  const del = async (c) => {
    if (!window.confirm(`Удалить ${c}?`)) return;
    try { await vpnAdminDeletePromo(c); await load(); notify('success'); }
    catch (_) { notify('error'); }
  };

  return (
    <div>
      <SheetHeader
        icon={<Tag size={20} strokeWidth={2} />}
        title="Промокоды"
        subtitle={loading ? 'Загрузка…' : `${list.length} активных`}
      />

      <div className="rounded-xl bg-bg-card border border-line-card p-4">
        <p className="text-[11px] uppercase tracking-wide text-ink-soft font-semibold mb-2">Новый код</p>
        <Input
          placeholder="SAVE30"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="flex items-center gap-1 p-1 rounded-full bg-bg-card border border-line-card">
            <TypeToggle active={type === 'percent'} onClick={() => setType('percent')}>% скидка</TypeToggle>
            <TypeToggle active={type === 'fixed'} onClick={() => setType('fixed')}>₽ фикс</TypeToggle>
          </div>
          <Input
            type="number"
            inputMode="numeric"
            placeholder={type === 'percent' ? '20' : '500'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </div>
        <Button
          variant="primary"
          block
          className="mt-3"
          onClick={create}
          disabled={!code.trim() || !value}
          loading={busy}
        >
          <Plus size={16} strokeWidth={2.4} /> Создать
        </Button>

        {err && (
          <div className="mt-2 rounded-md bg-error/10 border border-error/25 text-error px-3 py-2 text-[12px]">
            {err}
          </div>
        )}
        {ok && (
          <div className="mt-2 rounded-md bg-success/10 border border-success/25 text-success px-3 py-2 text-[12px]">
            {ok}
          </div>
        )}
      </div>

      <p className="mt-5 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Активные коды ({list.length})
      </p>
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[58px] rounded-md" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState>Кодов нет</EmptyState>
      ) : (
        <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
          {list.map((p) => (
            <div key={p.code} className="flex items-center gap-3 px-4 py-3">
              <span className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-violet grid place-items-center">
                <Tag size={16} strokeWidth={2} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-bold text-ink font-mono tracking-tight truncate">{p.code}</p>
                <p className="text-[11px] text-ink-muted truncate">
                  {p.label} · использован {p.uses} раз
                </p>
              </div>
              <button
                onClick={() => del(p.code)}
                className="shrink-0 w-9 h-9 rounded-full bg-error/10 text-error grid place-items-center active:bg-error/20"
                aria-label="Удалить"
              >
                <Trash2 size={15} strokeWidth={2.2} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TypeToggle({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex-1 py-1.5 rounded-full text-[12px] font-bold transition-colors',
        active ? 'bg-violet text-white shadow-fly-sm' : 'text-ink-muted'
      )}
    >
      {children}
    </button>
  );
}

/* ─────────────────────────────────────── Broadcast ─────────────────────────────────────── */

const SEGMENTS = [
  { id: 'all', label: 'Все юзеры' },
  { id: 'active', label: 'Активная платная' },
  { id: 'trial', label: 'На trial' },
  { id: 'expired', label: 'Истекла' },
];

function BroadcastSheet() {
  const [text, setText] = useState('');
  const [segment, setSegment] = useState('all');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');

  const send = async () => {
    if (busy || !text.trim()) return;
    setBusy(true); setErr(''); setResult(null);
    try {
      const r = await vpnAdminBroadcast(text, segment);
      setResult(r);
      notify('success');
    } catch (e) {
      setErr(e.message || 'Ошибка');
      notify('error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <SheetHeader
        icon={<Megaphone size={20} strokeWidth={2} />}
        title="Рассылка"
        subtitle="Сообщения пользователям VPN по сегментам"
      />

      <div className="rounded-xl bg-bg-card border border-line-card p-4">
        <p className="text-[11px] uppercase tracking-wide text-ink-soft font-semibold mb-2">Сегмент</p>
        <div className="grid grid-cols-2 gap-2">
          {SEGMENTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSegment(s.id)}
              className={cn(
                'rounded-md px-3 py-2.5 text-[12px] font-semibold border transition-colors text-left',
                segment === s.id
                  ? 'bg-violet text-white border-violet shadow-fly-sm'
                  : 'bg-bg text-ink border-line-card active:bg-violet/5'
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        <p className="mt-4 text-[11px] uppercase tracking-wide text-ink-soft font-semibold mb-2">
          Сообщение
        </p>
        <textarea
          rows={6}
          placeholder="Текст рассылки…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-md bg-bg-card border border-line-card px-4 py-3 text-[14px] text-ink placeholder:text-ink-soft outline-none focus-visible:border-violet focus-visible:ring-4 focus-visible:ring-violet/20 resize-none"
        />

        <Button
          variant="primary"
          block
          className="mt-3"
          onClick={send}
          disabled={!text.trim()}
          loading={busy}
        >
          <Send size={16} strokeWidth={2.4} /> Поставить в очередь
        </Button>

        {err && (
          <div className="mt-2 rounded-md bg-error/10 border border-error/25 text-error px-3 py-2 text-[12px]">
            {err}
          </div>
        )}
        {result && (
          <div className="mt-2 rounded-md bg-success/10 border border-success/25 text-success px-3 py-2 text-[12px]">
            Поставлено в очередь: <strong>{result.queued}</strong> · сегмент: <strong>{result.segment}</strong>
          </div>
        )}

        <p className="mt-3 text-[11px] text-ink-soft leading-relaxed">
          Мок: отправка в Telegram не выполняется — показывается только объём аудитории. Реальная рассылка появится после интеграции с ботом.
        </p>
      </div>
    </div>
  );
}

function SquadsSheet() {
  const [data, setData] = useState(null);
  const [trial, setTrial] = useState(new Set());
  const [paid, setPaid] = useState(new Set());
  const [wl, setWl] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [savedNote, setSavedNote] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setErr('');
    vpnAdminGetSquads()
      .then((d) => {
        setData(d);
        setTrial(new Set(d?.config?.trial || []));
        setPaid(new Set(d?.config?.paid || []));
        setWl(new Set(d?.config?.wl || []));
      })
      .catch((e) => setErr(e.message || 'Не удалось загрузить'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggle = (setter, uuid) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(uuid)) next.delete(uuid);
      else next.add(uuid);
      return next;
    });
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setErr('');
    setSavedNote('');
    try {
      await vpnAdminSaveSquads({ trial: [...trial], paid: [...paid], wl: [...wl] });
      notify('success');
      setSavedNote('Сохранено');
      setTimeout(() => setSavedNote(''), 2000);
    } catch (e) {
      setErr(e.message || 'Ошибка сохранения');
      notify('error');
    } finally {
      setSaving(false);
    }
  };

  const squads = data?.available || [];
  const envDefault = data?.env_default || [];
  const envWl = data?.env_wl || [];

  return (
    <div className="pt-2 pb-4 max-h-[80vh] overflow-y-auto">
      <SheetHeader icon={<Server size={18} strokeWidth={2.4} />} title="Сквады" subtitle="Какие internal squads выдавать пользователям" />

      {err && (
        <div className="mt-3 rounded-md bg-error/10 border border-error/25 text-error px-3 py-2.5 text-[12px]">
          {err}
        </div>
      )}

      {loading ? (
        <div className="mt-4 space-y-2">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : squads.length === 0 ? (
        <EmptyState>В панели Remnawave нет squad'ов.</EmptyState>
      ) : (
        <>
          <p className="mt-4 text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
            Для триала
          </p>
          <SquadList items={squads} selected={trial} onToggle={(u) => toggle(setTrial, u)} />

          <p className="mt-5 text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
            Для платных подписок
          </p>
          <SquadList items={squads} selected={paid} onToggle={(u) => toggle(setPaid, u)} />

          <p className="mt-5 text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
            Дополнительные сквады
          </p>
          <SquadList items={squads} selected={wl} onToggle={(u) => toggle(setWl, u)} />

          {(envDefault.length > 0 || envWl.length > 0) && (
            <p className="mt-3 text-[11px] text-ink-soft leading-relaxed">
              Приоритет у .env (выше выбора в админке): основная&nbsp;
              <code>REMWAVE_INTERNAL_SQUADS</code>
              {envDefault.length > 0 ? <> — <code>{envDefault.join(', ')}</code></> : null}
              ; доп.&nbsp;
              <code>REMWAVE_WL_INTERNAL_SQUADS</code>
              {envWl.length > 0 ? <> — <code>{envWl.join(', ')}</code></> : null}
            </p>
          )}

          <div className="mt-5 flex items-center gap-3">
            <Button onClick={save} disabled={saving} className="flex-1">
              {saving ? 'Сохраняем…' : 'Сохранить'}
            </Button>
            {savedNote && (
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-success">
                <Check size={14} strokeWidth={2.4} />
                {savedNote}
              </span>
            )}
          </div>

          <p className="mt-3 text-[11px] text-ink-soft leading-relaxed">
            Изменения применяются к новым подпискам (триалам и платным покупкам через миниапп). Уже выданные подписки не меняются.
          </p>
        </>
      )}
    </div>
  );
}

function SquadList({ items, selected, onToggle }) {
  return (
    <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
      {items.map((s) => {
        const isOn = selected.has(s.uuid);
        return (
          <button
            key={s.uuid}
            type="button"
            onClick={() => {
              tg.hapticImpact('light');
              onToggle(s.uuid);
            }}
            className={cn(
              'w-full px-4 py-3 flex items-center gap-3 text-left transition-colors',
              isOn ? 'bg-violet/10' : 'bg-transparent'
            )}
          >
            <span
              className={cn(
                'shrink-0 w-5 h-5 rounded-md border-2 grid place-items-center transition-colors',
                isOn ? 'border-violet bg-violet' : 'border-line-card'
              )}
            >
              {isOn && <Check size={12} strokeWidth={3} className="text-white" />}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-semibold text-ink truncate">{s.name || s.uuid}</p>
              <p className="text-[11px] text-ink-soft truncate tabular-nums">
                {s.uuid} · {s.members_count} участн.
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

const PLAN_LABELS = { '1m': '1 месяц', '3m': '3 месяца', '6m': '6 месяцев', '12m': '12 месяцев' };
const PLAN_IDS = ['1m', '3m', '6m', '12m'];
const TIER_IDS = ['standard', 'family8', 'family10'];

function CatalogSheet() {
  const [catalog, setCatalog] = useState(null);
  const [trialDays, setTrialDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [savedNote, setSavedNote] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setErr('');
    vpnAdminGetCatalog()
      .then((c) => {
        setCatalog(c);
        setTrialDays(Number(c?.trial_days ?? 7));
      })
      .catch((e) => setErr(e.message || 'Не удалось загрузить'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateTier = (tid, patch) => {
    setCatalog((c) => ({
      ...c,
      tiers: { ...c.tiers, [tid]: { ...c.tiers[tid], ...patch } },
    }));
  };

  const updatePrice = (tid, pid, value) => {
    const n = Math.max(0, Math.round(Number(value) || 0));
    setCatalog((c) => ({
      ...c,
      tiers: {
        ...c.tiers,
        [tid]: {
          ...c.tiers[tid],
          prices: { ...c.tiers[tid].prices, [pid]: n },
        },
      },
    }));
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setErr('');
    setSavedNote('');
    try {
      const payload = {
        tiers: catalog.tiers,
        trial_days: Math.max(0, Math.round(Number(trialDays) || 0)),
        trial_tier: catalog.trial_tier || 'standard',
      };
      const r = await vpnAdminSaveCatalog(payload);
      // Сразу подсуну новые значения в локальный VPN_TIERS, чтобы остальные
      // экраны увидели обновлённые цены без перезагрузки.
      try {
        const fresh = await fetch('/api/vpn/catalog').then((r2) => r2.json());
        if (fresh?.tiers) setVpnTiers(fresh.tiers);
      } catch (_) {}
      setCatalog(r.catalog || payload);
      notify('success');
      setSavedNote('Сохранено');
      setTimeout(() => setSavedNote(''), 2000);
    } catch (e) {
      setErr(e.message || 'Ошибка сохранения');
      notify('error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-2 pb-4 max-h-[80vh] overflow-y-auto">
      <SheetHeader
        icon={<Coins size={18} strokeWidth={2.4} />}
        title="Тарифы и пробный период"
        subtitle="Цены, устройства, длительность триала"
      />

      {err && (
        <div className="mt-3 rounded-md bg-error/10 border border-error/25 text-error px-3 py-2.5 text-[12px]">
          {err}
        </div>
      )}

      {loading || !catalog ? (
        <div className="mt-4 space-y-2">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : (
        <>
          {/* Trial */}
          <div className="mt-4 rounded-xl bg-bg-card border border-line-card p-4">
            <p className="text-[12px] font-bold text-ink-soft uppercase tracking-wider mb-2">
              Пробный период
            </p>
            <div className="flex items-center gap-3">
              <Input
                type="number"
                min="0"
                value={trialDays}
                onChange={(e) => setTrialDays(Number(e.target.value))}
                className="flex-1"
              />
              <span className="text-[13px] text-ink-muted">дней</span>
            </div>
            <p className="mt-2 text-[11px] text-ink-soft">
              0 — отключить триал. Применяется к новым активациям.
            </p>
          </div>

          {/* Tiers */}
          {TIER_IDS.map((tid) => {
            const t = catalog.tiers?.[tid];
            if (!t) return null;
            return (
              <div key={tid} className="mt-4 rounded-xl bg-bg-card border border-line-card p-4">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <Input
                    value={t.label}
                    onChange={(e) => updateTier(tid, { label: e.target.value })}
                    className="flex-1 font-bold"
                  />
                  <div className="inline-flex items-center gap-2 shrink-0">
                    <Input
                      type="number"
                      min="1"
                      value={t.devices}
                      onChange={(e) => updateTier(tid, { devices: Math.max(1, Number(e.target.value) || 1) })}
                      className="w-20 text-center"
                    />
                    <span className="text-[12px] text-ink-muted">устройств</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {PLAN_IDS.map((pid) => (
                    <div
                      key={pid}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-bg-elev"
                    >
                      <span className="text-[13px] text-ink-muted">{PLAN_LABELS[pid]}</span>
                      <div className="inline-flex items-center gap-1.5">
                        <Input
                          type="number"
                          min="0"
                          value={t.prices?.[pid] ?? 0}
                          onChange={(e) => updatePrice(tid, pid, e.target.value)}
                          className="w-28 text-right tabular-nums"
                        />
                        <span className="text-[12px] text-ink-muted">₽</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          <div className="mt-5 flex items-center gap-3">
            <Button onClick={save} disabled={saving} className="flex-1">
              {saving ? 'Сохраняем…' : 'Сохранить'}
            </Button>
            {savedNote && (
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-success">
                <Check size={14} strokeWidth={2.4} />
                {savedNote}
              </span>
            )}
          </div>

          <p className="mt-3 text-[11px] text-ink-soft leading-relaxed">
            Изменения применяются ко всем новым покупкам и активациям триала. Уже выданные подписки не меняются.
          </p>
        </>
      )}
    </div>
  );
}

function TrafficPackagesSheet() {
  const [rows, setRows] = useState([]);
  const [defaults, setDefaults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [savedNote, setSavedNote] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setErr('');
    vpnAdminGetTrafficPackages()
      .then((d) => {
        const arr = (d?.packages || []).map((p, i) => ({ id: i, gb: p.gb, price: p.price }));
        setRows(arr.length ? arr : [{ id: 0, gb: '', price: '' }]);
        setDefaults(d?.defaults || []);
      })
      .catch((e) => setErr(e.message || 'Не удалось загрузить'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateRow = (id, patch) =>
    setRows((arr) => arr.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const addRow = () =>
    setRows((arr) => [...arr, { id: Date.now(), gb: '', price: '' }]);

  const removeRow = (id) =>
    setRows((arr) => (arr.length > 1 ? arr.filter((r) => r.id !== id) : arr));

  const resetToDefaults = () => {
    setRows(defaults.map((p, i) => ({ id: i, gb: p.gb, price: p.price })));
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setErr('');
    setSavedNote('');
    try {
      const payload = rows
        .map((r) => ({ gb: Number(r.gb), price: Number(r.price) }))
        .filter((r) => Number.isFinite(r.gb) && r.gb > 0 && Number.isFinite(r.price) && r.price > 0);
      const r = await vpnAdminSaveTrafficPackages(payload);
      const fresh = (r.packages || []).map((p, i) => ({ id: i, gb: p.gb, price: p.price }));
      setRows(fresh.length ? fresh : [{ id: 0, gb: '', price: '' }]);
      notify('success');
      setSavedNote('Сохранено');
      setTimeout(() => setSavedNote(''), 2000);
    } catch (e) {
      setErr(e.message || 'Ошибка сохранения');
      notify('error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-2 pb-4 max-h-[80vh] overflow-y-auto">
      <SheetHeader
        icon={<Database size={18} strokeWidth={2.4} />}
        title="Докупка LTE — пакеты и цены"
        subtitle="Сколько ГБ и за сколько рублей пользователь может докупить"
      />

      {err && (
        <div className="mt-3 rounded-md bg-error/10 border border-error/25 text-error px-3 py-2.5 text-[12px]">
          {err}
        </div>
      )}

      {loading ? (
        <div className="mt-4 space-y-2">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-[1fr_1fr_auto] gap-2 px-1 mb-1">
            <span className="text-[11px] font-semibold text-ink-soft uppercase tracking-wider">Объём</span>
            <span className="text-[11px] font-semibold text-ink-soft uppercase tracking-wider">Цена</span>
            <span />
          </div>
          <div className="space-y-2">
            {rows.map((r) => (
              <div key={r.id} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                <div className="relative">
                  <Input
                    type="number"
                    min="1"
                    placeholder="5"
                    value={r.gb}
                    onChange={(e) => updateRow(r.id, { gb: e.target.value })}
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] text-ink-soft">ГБ</span>
                </div>
                <div className="relative">
                  <Input
                    type="number"
                    min="1"
                    placeholder="50"
                    value={r.price}
                    onChange={(e) => updateRow(r.id, { price: e.target.value })}
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] text-ink-soft">₽</span>
                </div>
                <button
                  type="button"
                  onClick={() => { tg.hapticImpact('light'); removeRow(r.id); }}
                  className="shrink-0 w-10 h-10 rounded-xl grid place-items-center bg-bg-card border border-line-card text-error active:bg-error/10 disabled:opacity-40"
                  disabled={rows.length <= 1}
                  aria-label="Удалить"
                >
                  <Trash2 size={16} strokeWidth={2} />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <Button onClick={addRow} className="bg-bg-card text-ink border border-line-card">
              <Plus size={14} strokeWidth={2.4} className="mr-1" />
              Добавить пакет
            </Button>
            {defaults.length > 0 && (
              <button
                type="button"
                onClick={() => { tg.hapticImpact('light'); resetToDefaults(); }}
                className="text-[12px] font-semibold text-ink-muted px-3 py-2 rounded-md hover:bg-bg-elev"
              >
                Сбросить к дефолту
              </button>
            )}
          </div>

          <div className="mt-5 flex items-center gap-3">
            <Button onClick={save} disabled={saving} className="flex-1">
              {saving ? 'Сохраняем…' : 'Сохранить'}
            </Button>
            {savedNote && (
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-success">
                <Check size={14} strokeWidth={2.4} />
                {savedNote}
              </span>
            )}
          </div>

          <p className="mt-3 text-[11px] text-ink-soft leading-relaxed">
            Эти пакеты подхватывают и миниапп, и бот (без рестарта). Пустые/некорректные строки игнорируются. Пустой список → откат к дефолтам из <code>pay/prices.py</code>.
          </p>
        </>
      )}
    </div>
  );
}

export default AdminVpn;
