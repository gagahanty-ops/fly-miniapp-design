import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard, Clock, Package, Truck, CheckCircle2, User, Phone, MapPin,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Skeleton } from '../components/ui/Skeleton';
import { PageHeader } from '../components/tg/PageHeader';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { adminListPhysicalCards, adminUpdatePhysicalCardStatus } from '../api';

const STATUSES = [
  { key: 'awaiting_production', label: 'Ожидает', Icon: Clock, tone: 'text-warning bg-warning/10' },
  { key: 'producing', label: 'Изготовление', Icon: Package, tone: 'text-violet bg-violet/10' },
  { key: 'shipped', label: 'В пути', Icon: Truck, tone: 'text-violet bg-violet/10' },
  { key: 'delivered', label: 'Доставлено', Icon: CheckCircle2, tone: 'text-success bg-success/10' },
];

const STATUS_META = Object.fromEntries(STATUSES.map((s) => [s.key, s]));

const FILTERS = [{ key: '', label: 'Все' }, ...STATUSES.map((s) => ({ key: s.key, label: s.label }))];

function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('ru-RU', {
    day: '2-digit', month: '2-digit', year: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

function AdminPhysicalCards() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await adminListPhysicalCards(filter || null);
      setItems(resp?.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const changeStatus = async (card, status) => {
    if (card.deliveryStatus === status) return;
    setSavingId(card.id);
    tg.hapticImpact('light');
    try {
      await adminUpdatePhysicalCardStatus(card.id, status);
      tg.hapticNotify('success');
      await load();
    } catch (e) {
      tg.hapticNotify('error');
      alert(e?.message || 'Не удалось обновить статус');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Screen>
      <PageHeader title="Физические карты" onBack={() => navigate('/admin')} />

      <div className="px-safe pt-2 pb-8">
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-safe px-safe [&::-webkit-scrollbar]:hidden">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => { tg.hapticImpact('light'); setFilter(f.key); }}
              className={cn(
                'shrink-0 h-9 px-3.5 rounded-full text-[13px] font-semibold transition-colors',
                filter === f.key
                  ? 'bg-violet text-white'
                  : 'bg-bg-card text-ink-muted border border-line-card',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-3 space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 text-center text-ink-muted">
            <CreditCard size={28} className="mx-auto mb-2 opacity-50" />
            <p className="text-[14px]">Карт не найдено</p>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {items.map((c) => {
              const meta = STATUS_META[c.deliveryStatus] || STATUSES[0];
              const StatusIcon = meta.Icon;
              return (
                <div key={c.id} className="rounded-xl bg-bg-card border border-line-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-ink truncate">
                        {c.delivery?.lastNameLat} {c.delivery?.firstNameLat}
                      </p>
                      <p className="text-[12px] text-ink-muted mt-0.5">
                        {c.delivery?.lastName} {c.delivery?.firstName} · #{c.id}
                      </p>
                      <p className="text-[11px] text-ink-soft mt-0.5">
                        {fmtDate(c.createdAt)}
                        {c.user?.username ? ` · @${c.user.username}` : ''}
                      </p>
                    </div>
                    <span className={cn(
                      'shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold',
                      meta.tone,
                    )}>
                      <StatusIcon size={12} strokeWidth={2.4} />
                      {meta.label}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-[13px] text-ink">
                    <div className="flex items-start gap-2">
                      <Phone size={13} className="text-ink-soft shrink-0 mt-0.5" />
                      <span>{c.delivery?.phone || '—'}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin size={13} className="text-ink-soft shrink-0 mt-0.5" />
                      <span className="leading-snug">{c.delivery?.address || '—'}</span>
                    </div>
                    {c.user?.telegramId && (
                      <div className="flex items-start gap-2">
                        <User size={13} className="text-ink-soft shrink-0 mt-0.5" />
                        <span>TG ID {c.user.telegramId}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {STATUSES.map((s) => {
                      const Icon = s.Icon;
                      const active = c.deliveryStatus === s.key;
                      const disabled = savingId === c.id;
                      return (
                        <button
                          key={s.key}
                          disabled={disabled || active}
                          onClick={() => changeStatus(c, s.key)}
                          className={cn(
                            'h-10 rounded-lg flex items-center justify-center gap-1.5 text-[12px] font-semibold transition-colors',
                            active
                              ? `${s.tone} cursor-default`
                              : 'bg-bg text-ink-muted border border-line-card active:bg-lavender-tint/40 disabled:opacity-50',
                          )}
                        >
                          <Icon size={13} strokeWidth={2.2} />
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Screen>
  );
}

export default AdminPhysicalCards;
