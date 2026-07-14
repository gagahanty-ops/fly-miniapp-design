import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Plus,
  Search,
  Trash,
  Globe,
  ChevronRight,
  RefreshCw,
  Check,
  X,
} from 'lucide-react';
import {
  adminGetCountries,
  adminCreateCountry,
  adminUpdateCountry,
  adminDeleteCountry,
  adminSyncCountries,
  adminSyncPlans,
} from '../api';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Sheet } from '../components/ui/Sheet';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { tg } from '../lib/tg';

const EMPTY_FORM = {
  name: '',
  name_ru: '',
  code: '',
  flag_emoji: '',
  is_region: false,
};

export default function AdminCountries() {
  const navigate = useNavigate();
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);

  const load = () => {
    setLoading(true);
    adminGetCountries()
      .then(setCountries)
      .catch(() => setCountries([]))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter((c) => {
      return (
        (c.name || '').toLowerCase().includes(q) ||
        (c.name_ru || '').toLowerCase().includes(q) ||
        (c.code || '').toLowerCase().includes(q)
      );
    });
  }, [countries, search]);

  const stats = useMemo(() => {
    const regions = countries.filter((c) => c.is_region).length;
    return {
      total: countries.length,
      regions,
      countries: countries.length - regions,
    };
  }, [countries]);

  const openCreate = () => {
    tg.hapticImpact('light');
    setEditing(null);
    setForm(EMPTY_FORM);
    setEditOpen(true);
  };

  const openEdit = (c) => {
    tg.hapticImpact('light');
    setEditing(c);
    setForm({
      name: c.name || '',
      name_ru: c.name_ru || '',
      code: c.code || '',
      flag_emoji: c.flag_emoji || '',
      is_region: !!c.is_region,
    });
    setEditOpen(true);
  };

  const close = () => {
    setEditOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const save = async () => {
    if (!form.name || !form.code) {
      alert('Заполните название и код');
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      code: form.code.toUpperCase(),
    };
    try {
      if (editing) {
        await adminUpdateCountry(editing.id, payload);
      } else {
        await adminCreateCountry(payload);
      }
      close();
      load();
    } catch (e) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (!editing) return;
    if (!confirm('Удалить страну?')) return;
    try {
      await adminDeleteCountry(editing.id);
      close();
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  const runSync = async (kind) => {
    setSyncing(true);
    try {
      if (kind === 'countries') {
        await adminSyncCountries();
      } else {
        await adminSyncPlans();
      }
      setSyncOpen(false);
      load();
      tg.hapticImpact('medium');
      alert(kind === 'countries' ? 'Страны синхронизированы' : 'Тарифы синхронизированы');
    } catch (e) {
      alert(e.message);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => navigate('/admin')} />
      <div className="px-safe pt-2 pb-8">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[24px] font-bold text-ink tracking-tight">Страны</h1>
            <p className="mt-1 text-[13px] text-ink-muted">
              {stats.countries} стран · {stats.regions} регион{stats.regions === 1 ? '' : 'ов'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => setSyncOpen(true)}
              className="w-9 h-9 rounded-full bg-bg-card border border-line-card text-violet grid place-items-center active:bg-violet/10"
              aria-label="Синхронизация"
            >
              <RefreshCw size={16} strokeWidth={2.2} />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={openCreate}
              className="h-9 px-4 rounded-full bg-violet text-white text-[13px] font-semibold flex items-center gap-1.5 shadow-fly-sm"
            >
              <Plus size={14} strokeWidth={2.6} />
              Создать
            </motion.button>
          </div>
        </div>

        {/* Search */}
        <div className="mt-4">
          <Input
            placeholder="Поиск по названию или коду"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            iconLeft={<Search size={17} strokeWidth={2.2} />}
          />
        </div>

        {/* List */}
        {loading ? (
          <div className="mt-5 space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-[62px] rounded-xl bg-bg-card animate-pulse" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-10 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-violet/10 text-violet grid place-items-center">
              <Globe size={24} strokeWidth={1.8} />
            </div>
            <p className="mt-3 text-[15px] font-semibold text-ink">Ничего не найдено</p>
            <p className="mt-1 text-[13px] text-ink-muted">
              Попробуйте изменить запрос или синхронизируйте каталог
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
            {visible.map((c) => (
              <button
                key={c.id}
                onClick={() => openEdit(c)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5 transition-colors"
              >
                <span className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-[20px] grid place-items-center">
                  {c.flag_emoji || '🌐'}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[14.5px] font-semibold text-ink truncate">
                      {c.name_ru || c.name}
                    </p>
                    {c.is_region && <Badge tone="violet">Регион</Badge>}
                  </div>
                  <p className="text-[12px] text-ink-muted mt-0.5 truncate">
                    {c.name} · {c.code}
                  </p>
                </div>
                <ChevronRight size={18} className="text-ink-soft shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Edit / Create sheet */}
      <Sheet open={editOpen} onClose={close}>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-[19px] font-bold text-ink">
            {editing ? 'Редактировать страну' : 'Новая страна'}
          </h2>
          {editing && (
            <button
              onClick={del}
              className="w-9 h-9 rounded-full bg-error/10 text-error grid place-items-center active:scale-95 transition-transform"
              aria-label="Удалить"
            >
              <Trash size={17} strokeWidth={2} />
            </button>
          )}
        </div>
        <p className="text-[13px] text-ink-muted">Название, код и флаг страны</p>

        <div className="mt-5 space-y-3">
          {/* Flag preview */}
          <div className="flex items-center gap-3">
            <div className="shrink-0 w-14 h-14 rounded-full bg-violet/10 text-[28px] grid place-items-center">
              {form.flag_emoji || '🌐'}
            </div>
            <div className="flex-1">
              <Input
                placeholder="🇺🇸 Эмодзи флага"
                value={form.flag_emoji}
                onChange={(e) => setForm({ ...form, flag_emoji: e.target.value })}
              />
            </div>
          </div>

          <Input
            placeholder="Название (RU)"
            value={form.name_ru}
            onChange={(e) => setForm({ ...form, name_ru: e.target.value })}
          />
          <Input
            placeholder="Название (EN)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            placeholder="Код (US, RU, DE...)"
            maxLength={3}
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          />

          <button
            onClick={() => setForm({ ...form, is_region: !form.is_region })}
            className="w-full flex items-center justify-between rounded-xl bg-bg-card border border-line-card px-4 py-3.5"
          >
            <div className="text-left">
              <p className="text-[14px] font-semibold text-ink">Регион</p>
              <p className="text-[12px] text-ink-muted">
                Это группа стран (Европа, Азия и т.п.)
              </p>
            </div>
            <span
              className={`w-11 h-6 rounded-full relative transition-colors ${
                form.is_region ? 'bg-violet' : 'bg-ink-soft/30'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  form.is_region ? 'translate-x-5' : ''
                }`}
              />
            </span>
          </button>
        </div>

        <button
          onClick={save}
          disabled={saving}
          className="mt-5 w-full h-[52px] rounded-full bg-violet text-white font-semibold shadow-fly-md active:scale-[0.98] transition-transform disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          <Check size={18} strokeWidth={2.4} />
          {saving ? 'Сохранение…' : editing ? 'Сохранить' : 'Создать'}
        </button>
      </Sheet>

      {/* Sync sheet */}
      <Sheet open={syncOpen} onClose={() => !syncing && setSyncOpen(false)}>
        <h2 className="text-[19px] font-bold text-ink">Синхронизация</h2>
        <p className="text-[13px] text-ink-muted mt-1">
          Обновите каталог из eSIM Access
        </p>

        <div className="mt-5 space-y-3">
          <button
            disabled={syncing}
            onClick={() => runSync('countries')}
            className="w-full flex items-center gap-3 rounded-xl bg-bg-card border border-line-card px-4 py-3.5 text-left active:bg-violet/5 disabled:opacity-60"
          >
            <span className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-violet grid place-items-center">
              <Globe size={18} strokeWidth={2} />
            </span>
            <div className="flex-1">
              <p className="text-[14.5px] font-semibold text-ink">Страны</p>
              <p className="text-[12px] text-ink-muted">
                Загрузить список стран и регионов
              </p>
            </div>
            <ChevronRight size={18} className="text-ink-soft" />
          </button>

          <button
            disabled={syncing}
            onClick={() => runSync('plans')}
            className="w-full flex items-center gap-3 rounded-xl bg-bg-card border border-line-card px-4 py-3.5 text-left active:bg-violet/5 disabled:opacity-60"
          >
            <span className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-violet grid place-items-center">
              <RefreshCw
                size={18}
                strokeWidth={2}
                className={syncing ? 'animate-spin' : ''}
              />
            </span>
            <div className="flex-1">
              <p className="text-[14.5px] font-semibold text-ink">Тарифы</p>
              <p className="text-[12px] text-ink-muted">
                Обновить актуальные пакеты и цены
              </p>
            </div>
            <ChevronRight size={18} className="text-ink-soft" />
          </button>
        </div>

        <button
          onClick={() => setSyncOpen(false)}
          disabled={syncing}
          className="mt-5 w-full h-12 rounded-full bg-bg-card border border-line-card text-ink-muted font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <X size={16} strokeWidth={2.2} />
          {syncing ? 'Идёт синхронизация…' : 'Закрыть'}
        </button>
      </Sheet>
    </Screen>
  );
}
