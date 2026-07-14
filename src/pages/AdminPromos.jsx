import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Plus,
  Search,
  Trash,
  Tag,
  Check,
  X,
  Percent,
} from 'lucide-react';
import {
  vpnAdminPromos,
  vpnAdminCreatePromo,
  vpnAdminDeletePromo,
} from '../api';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Sheet } from '../components/ui/Sheet';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { tg } from '../lib/tg';

const EMPTY_FORM = {
  code: '',
  type: 'percent',
  value: '',
};

export default function AdminPromos() {
  const navigate = useNavigate();
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(null);

  const load = () => {
    setLoading(true);
    vpnAdminPromos()
      .then((r) => setPromos(r.promos || []))
      .catch(() => setPromos([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return promos;
    return promos.filter((p) => (p.code || '').toLowerCase().includes(q));
  }, [promos, search]);

  const totalUses = useMemo(
    () => promos.reduce((sum, p) => sum + (p.uses || 0), 0),
    [promos]
  );
  const activeCount = useMemo(
    () => promos.filter((p) => p.is_active).length,
    [promos]
  );

  const openCreate = () => {
    tg.hapticImpact('light');
    setForm(EMPTY_FORM);
    setCreateOpen(true);
  };

  const close = () => {
    setCreateOpen(false);
    setForm(EMPTY_FORM);
  };

  const save = async () => {
    if (!form.code.trim()) {
      alert('Введите код промокода');
      return;
    }
    const value = Number(form.value) || 0;
    if (form.type === 'percent' && !(value > 0 && value <= 100)) {
      alert('Процент скидки от 1 до 100');
      return;
    }
    if (form.type === 'fixed' && value <= 0) {
      alert('Сумма скидки должна быть больше 0');
      return;
    }
    setSaving(true);
    try {
      await vpnAdminCreatePromo({
        code: form.code.toUpperCase().trim(),
        type: form.type,
        value,
      });
      close();
      load();
    } catch (e) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async (p) => {
    if (!confirm(`Удалить промокод ${p.code}?`)) return;
    try {
      await vpnAdminDeletePromo(p.code);
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      tg.hapticImpact('light');
      setTimeout(() => setCopied(null), 1500);
    } catch (_) {}
  };

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => navigate('/admin')} />
      <div className="px-safe pt-2 pb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[24px] font-bold text-ink tracking-tight">Промокоды</h1>
            <p className="mt-1 text-[13px] text-ink-muted">
              {promos.length} всего · {activeCount} активных
            </p>
          </div>
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={openCreate}
            className="h-9 px-4 rounded-full bg-violet text-white text-[13px] font-semibold flex items-center gap-1.5 shadow-fly-sm shrink-0"
          >
            <Plus size={14} strokeWidth={2.6} />
            Создать
          </motion.button>
        </div>

        {/* Stats tiles */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-bg-card border border-line-card p-4">
            <div className="flex items-center gap-1.5 text-ink-soft">
              <Tag size={14} strokeWidth={2.2} className="text-violet" />
              <p className="text-[11px] uppercase tracking-wide font-semibold">Активных</p>
            </div>
            <p className="mt-1 text-[22px] font-bold leading-tight tabular-nums text-ink">
              {activeCount}
            </p>
          </div>
          <div className="rounded-xl bg-bg-card border border-line-card p-4">
            <div className="flex items-center gap-1.5 text-ink-soft">
              <Check size={14} strokeWidth={2.2} className="text-success" />
              <p className="text-[11px] uppercase tracking-wide font-semibold">Использований</p>
            </div>
            <p className="mt-1 text-[22px] font-bold leading-tight tabular-nums text-ink">
              {totalUses}
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="mt-4">
          <Input
            placeholder="Поиск по коду"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            iconLeft={<Search size={17} strokeWidth={2.2} />}
          />
        </div>

        {/* List */}
        {loading ? (
          <div className="mt-5 space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-[78px] rounded-xl bg-bg-card animate-pulse" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-10 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-violet/10 text-violet grid place-items-center">
              <Tag size={24} strokeWidth={1.8} />
            </div>
            <p className="mt-3 text-[15px] font-semibold text-ink">Промокодов нет</p>
            <p className="mt-1 text-[13px] text-ink-muted">
              Создайте первый промокод для скидок
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {visible.map((p) => {
              return (
                <div
                  key={p.code}
                  className="rounded-xl bg-bg-card border border-line-card p-4"
                >
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => copyCode(p.code)}
                      className="shrink-0 w-12 h-12 rounded-xl bg-violet/10 text-violet grid place-items-center active:scale-95 transition-transform"
                      aria-label="Скопировать"
                    >
                      {copied === p.code ? (
                        <Check size={20} strokeWidth={2.4} />
                      ) : (
                        <Tag size={20} strokeWidth={2} />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          onClick={() => copyCode(p.code)}
                          className="text-[16px] font-bold text-ink font-mono tracking-wide active:opacity-70"
                        >
                          {p.code}
                        </button>
                        {!p.is_active && <Badge tone="error">Off</Badge>}
                        {p.is_active && <Badge tone="success">Активен</Badge>}
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-[12px] text-ink-muted">
                        <span className="inline-flex items-center gap-1 text-violet font-semibold">
                          {p.type === 'percent' && <Percent size={12} strokeWidth={2.4} />}
                          {p.label}
                        </span>
                        <span className="tabular-nums">
                          {p.uses} использований
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => del(p)}
                      className="shrink-0 w-9 h-9 rounded-full bg-error/10 text-error grid place-items-center active:scale-95 transition-transform"
                      aria-label="Удалить"
                    >
                      <Trash size={16} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create sheet */}
      <Sheet open={createOpen} onClose={close}>
        <h2 className="text-[19px] font-bold text-ink">Новый промокод</h2>
        <p className="text-[13px] text-ink-muted mt-1">
          Единый код для бота, VPN и миниаппа
        </p>

        <div className="mt-5 space-y-3">
          <Input
            placeholder="Код (например, SALE20)"
            value={form.code}
            onChange={(e) =>
              setForm({ ...form, code: e.target.value.toUpperCase() })
            }
            className="font-mono tracking-wide"
          />

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'percent', label: 'Процент %' },
              { id: 'fixed', label: 'Фикс ₽' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setForm({ ...form, type: opt.id })}
                className={`h-11 rounded-xl text-[14px] font-semibold border transition-colors ${
                  form.type === opt.id
                    ? 'bg-violet text-white border-violet'
                    : 'bg-bg-card text-ink-muted border-line-card'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Input
            type="number"
            inputMode="numeric"
            placeholder={form.type === 'percent' ? 'Скидка, %' : 'Скидка, ₽'}
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
            iconLeft={form.type === 'percent' ? <Percent size={15} strokeWidth={2.2} /> : undefined}
          />

          <p className="text-[12px] text-ink-soft px-1 leading-relaxed">
            Процент даёт скидку на покупку/продление, фикс — скидку в рублях.
            Код действует во всех частях системы.
          </p>
        </div>

        <button
          onClick={save}
          disabled={saving}
          className="mt-5 w-full h-[52px] rounded-full bg-violet text-white font-semibold shadow-fly-md active:scale-[0.98] transition-transform disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          <Check size={18} strokeWidth={2.4} />
          {saving ? 'Создание…' : 'Создать промокод'}
        </button>
        <button
          onClick={close}
          disabled={saving}
          className="mt-2 w-full h-12 rounded-full bg-bg-card border border-line-card text-ink-muted font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <X size={16} strokeWidth={2.2} />
          Отмена
        </button>
      </Sheet>
    </Screen>
  );
}
