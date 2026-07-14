import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, RefreshCw, Copy, Check, ChevronRight } from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { cn } from '../lib/cn';
import {
  vpnAdminCampaignsList,
  vpnAdminCampaignCreate,
} from '../api';

const BOT_USERNAME = 'fafffffsdf_bot';

const REWARD_TYPES = [
  { id: 'none',     label: 'Без награды' },
  { id: 'balance',  label: '+ к балансу (₽)' },
  { id: 'days',     label: '+ дней триала' },
  { id: 'discount', label: 'Промокод (% скидки)' },
];

function campaignLink(slug) {
  return `https://t.me/${BOT_USERNAME}?start=c_${slug}`;
}

export default function AdminCampaigns() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState(null);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    reward_type: 'none',
    reward_value: '',
    description: '',
    budget: '',
  });
  const [createBusy, setCreateBusy] = useState(false);
  const [createErr, setCreateErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await vpnAdminCampaignsList();
      setItems(r?.campaigns || []);
    } catch (_) {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const submitCreate = async () => {
    if (!form.name.trim() || !form.slug.trim()) {
      setCreateErr('Заполните название и slug');
      return;
    }
    setCreateBusy(true);
    setCreateErr('');
    try {
      await vpnAdminCampaignCreate({
        name: form.name.trim(),
        slug: form.slug.trim(),
        reward_type: form.reward_type,
        reward_value: parseFloat(form.reward_value) || 0,
        description: form.description.trim() || null,
        budget: parseFloat(form.budget) || 0,
      });
      setCreateOpen(false);
      setForm({ name: '', slug: '', reward_type: 'none', reward_value: '', description: '', budget: '' });
      await load();
    } catch (e) {
      setCreateErr(e?.message || 'Ошибка создания');
    } finally {
      setCreateBusy(false);
    }
  };

  const copy = (slug) => {
    const link = campaignLink(slug);
    navigator.clipboard?.writeText(link).then(() => {
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 1500);
    });
  };

  return (
    <Screen>
      <PageHeader onBack={() => navigate('/admin')} />

      <div className="px-safe pt-2 pb-8">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">
            Рекламные кампании
          </h1>
          <button
            onClick={load}
            className="shrink-0 w-10 h-10 rounded-full bg-bg-card border border-line-card grid place-items-center text-violet active:scale-95"
            aria-label="Обновить"
          >
            <RefreshCw size={16} strokeWidth={2.2} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        <Button block onClick={() => setCreateOpen(true)} className="mb-4">
          <Plus size={16} strokeWidth={2.4} />
          Новая кампания
        </Button>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-36 w-full rounded-xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl bg-bg-card p-8 text-center">
            <p className="text-[14px] text-ink-muted">Кампаний пока нет</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((c) => (
              <button
                key={c.id}
                onClick={() => navigate(`/admin/campaigns/${c.id}`)}
                className="block w-full text-left rounded-xl bg-bg-card border border-line-card p-4 active:scale-[0.99] transition-transform"
              >
                <div className="flex items-start gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-bold text-ink leading-tight">{c.name}</p>
                    <p className="text-[12px] text-ink-muted font-mono mt-0.5 truncate">{c.slug}</p>
                  </div>
                  <Badge tone={c.is_active ? 'success' : 'neutral'}>
                    {c.is_active ? 'Активна' : 'Выкл'}
                  </Badge>
                  <ChevronRight size={16} className="shrink-0 text-ink-soft mt-0.5" strokeWidth={2.2} />
                </div>

                {c.description && (
                  <p className="text-[12px] text-ink-muted leading-snug mb-2 line-clamp-2">{c.description}</p>
                )}

                <div className="grid grid-cols-3 gap-2 mb-2">
                  <Stat label="Визиты"   value={c.stats?.visits || 0} />
                  <Stat label="Старт бота" value={c.stats?.signups || 0} />
                  <Stat label="Триал" value={c.stats?.activated || 0} />
                </div>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <Stat label="Купили карт"  value={c.stats?.cards_taken || 0} tone="violet" />
                  <Stat label="Купили eSIM" value={c.stats?.esims_taken || 0} tone="violet" />
                </div>

                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bg-elev">
                  <code className="flex-1 text-[11px] font-mono text-ink truncate">
                    {campaignLink(c.slug)}
                  </code>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => { e.stopPropagation(); copy(c.slug); }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); copy(c.slug); }
                    }}
                    className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-violet cursor-pointer"
                  >
                    {copiedSlug === c.slug ? <Check size={12} strokeWidth={2.6} /> : <Copy size={12} strokeWidth={2} />}
                    {copiedSlug === c.slug ? 'OK' : 'Копировать'}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <Sheet open={createOpen} onClose={() => setCreateOpen(false)}>
        <h2 className="text-[20px] font-bold text-ink mb-4">Новая кампания</h2>
        <div className="space-y-3">
          <div>
            <p className="text-[11px] uppercase text-ink-soft tracking-wider mb-1">Название</p>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Реклама в YouTube" />
          </div>
          <div>
            <p className="text-[11px] uppercase text-ink-soft tracking-wider mb-1">Slug (URL)</p>
            <Input
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value.replace(/\s+/g, '_').toLowerCase() })}
              placeholder="youtube_jan26"
            />
          </div>
          <div>
            <p className="text-[11px] uppercase text-ink-soft tracking-wider mb-1">Тип награды</p>
            <div className="grid grid-cols-2 gap-1.5">
              {REWARD_TYPES.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setForm({ ...form, reward_type: r.id })}
                  className={cn(
                    'h-10 rounded-lg text-[12px] font-semibold transition-colors',
                    form.reward_type === r.id ? 'bg-violet text-white' : 'bg-bg-elev text-ink-muted',
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          {form.reward_type !== 'none' && (
            <div>
              <p className="text-[11px] uppercase text-ink-soft tracking-wider mb-1">Размер награды</p>
              <Input
                type="number"
                value={form.reward_value}
                onChange={(e) => setForm({ ...form, reward_value: e.target.value })}
                placeholder={form.reward_type === 'discount' ? '10' : form.reward_type === 'days' ? '7' : '100'}
                inputMode="numeric"
              />
            </div>
          )}
          <div>
            <p className="text-[11px] uppercase text-ink-soft tracking-wider mb-1">Описание (необязательно)</p>
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="UTM-метка / источник" />
          </div>
          <div>
            <p className="text-[11px] uppercase text-ink-soft tracking-wider mb-1">Бюджет (₽, для аналитики)</p>
            <Input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} placeholder="0" inputMode="numeric" />
          </div>

          {createErr && (
            <p className="text-[12px] text-error">{createErr}</p>
          )}

          <Button block onClick={submitCreate} disabled={createBusy} loading={createBusy}>
            Создать
          </Button>
        </div>
      </Sheet>
    </Screen>
  );
}

function Stat({ label, value, tone }) {
  const isViolet = tone === 'violet';
  return (
    <div className={cn(
      'rounded-lg px-3 py-2',
      isViolet ? 'bg-violet/10 ring-1 ring-violet/15' : 'bg-bg-elev',
    )}>
      <p className={cn(
        'text-[10px] uppercase tracking-wider',
        isViolet ? 'text-violet/80' : 'text-ink-soft',
      )}>{label}</p>
      <p className={cn(
        'text-[15px] font-bold tabular-nums leading-tight',
        isViolet ? 'text-violet' : 'text-ink',
      )}>{value}</p>
    </div>
  );
}
