import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Plus,
  Search,
  Trash,
  Package,
  ChevronRight,
  Filter,
  Check,
  X,
} from 'lucide-react';
import {
  adminGetPlans,
  adminCreatePlan,
  adminUpdatePlan,
  adminDeletePlan,
  adminGetCountries,
} from '../api';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Sheet } from '../components/ui/Sheet';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { tg } from '../lib/tg';

const EMPTY_FORM = {
  country_id: '',
  data_mb: '',
  duration_days: '',
  price: '',
  is_active: true,
};

function formatData(mb) {
  if (!mb) return '0 MB';
  return mb >= 1000 ? `${(mb / 1024).toFixed(0)} GB` : `${mb} MB`;
}

export default function AdminPlans() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCountry, setFilterCountry] = useState(0);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);

  const load = () => {
    setLoading(true);
    adminGetPlans()
      .then(setPlans)
      .catch(() => setPlans([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    adminGetCountries()
      .then(setCountries)
      .catch(() => setCountries([]));
  }, []);

  const countryById = useMemo(() => {
    const m = new Map();
    countries.forEach((c) => m.set(c.id, c));
    return m;
  }, [countries]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p) => {
      if (filterCountry && p.country_id !== filterCountry) return false;
      if (!q) return true;
      const name = (p.country_name || '').toLowerCase();
      const dataLabel = formatData(p.data_mb).toLowerCase();
      return (
        name.includes(q) ||
        dataLabel.includes(q) ||
        String(p.duration_days).includes(q) ||
        String(p.price).includes(q)
      );
    });
  }, [plans, search, filterCountry]);

  const openCreate = () => {
    tg.hapticImpact('light');
    setEditing(null);
    setForm(EMPTY_FORM);
    setEditOpen(true);
  };

  const openEdit = (p) => {
    tg.hapticImpact('light');
    setEditing(p);
    setForm({
      country_id: String(p.country_id ?? ''),
      data_mb: String(p.data_mb ?? ''),
      duration_days: String(p.duration_days ?? ''),
      price: String(p.price ?? ''),
      is_active: !!p.is_active,
    });
    setEditOpen(true);
  };

  const close = () => {
    setEditOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const save = async () => {
    if (!form.country_id || !form.data_mb || !form.duration_days || !form.price) {
      alert('Заполните все поля');
      return;
    }
    setSaving(true);
    const payload = {
      country_id: Number(form.country_id),
      data_mb: Number(form.data_mb),
      duration_days: Number(form.duration_days),
      price: Number(form.price),
      is_active: !!form.is_active,
    };
    try {
      if (editing) {
        await adminUpdatePlan(editing.id, payload);
      } else {
        await adminCreatePlan(payload);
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
    if (!confirm('Удалить тариф?')) return;
    try {
      await adminDeletePlan(editing.id);
      close();
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  const selectedCountry = form.country_id ? countryById.get(Number(form.country_id)) : null;

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => navigate('/admin')} />
      <div className="px-safe pt-2 pb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[24px] font-bold text-ink tracking-tight">Тарифы</h1>
            <p className="mt-1 text-[13px] text-ink-muted">
              {plans.length} {plans.length === 1 ? 'тариф' : 'тарифов'} в каталоге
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

        {/* Search */}
        <div className="mt-4">
          <Input
            placeholder="Поиск по стране, объёму, цене"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            iconLeft={<Search size={17} strokeWidth={2.2} />}
          />
        </div>

        {/* Country filter chips */}
        <div className="mt-3 -mx-5 px-5 overflow-x-auto">
          <div className="flex items-center gap-2 pb-1.5">
            <button
              onClick={() => setFilterCountry(0)}
              className={`shrink-0 h-8 px-3.5 rounded-full text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                filterCountry === 0
                  ? 'bg-violet text-white shadow-fly-sm'
                  : 'bg-bg-card text-ink-muted border border-line-card'
              }`}
            >
              <Filter size={13} strokeWidth={2.4} />
              Все
            </button>
            {countries.slice(0, 40).map((c) => (
              <button
                key={c.id}
                onClick={() => setFilterCountry(filterCountry === c.id ? 0 : c.id)}
                className={`shrink-0 h-8 px-3 rounded-full text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  filterCountry === c.id
                    ? 'bg-violet text-white shadow-fly-sm'
                    : 'bg-bg-card text-ink-muted border border-line-card'
                }`}
              >
                <span className="text-[14px] leading-none">{c.flag_emoji || '🌐'}</span>
                {c.name_ru || c.name}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="mt-5 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-[68px] rounded-xl bg-bg-card animate-pulse" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-10 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-violet/10 text-violet grid place-items-center">
              <Package size={24} strokeWidth={1.8} />
            </div>
            <p className="mt-3 text-[15px] font-semibold text-ink">Ничего не найдено</p>
            <p className="mt-1 text-[13px] text-ink-muted">
              Попробуйте изменить фильтр или создайте новый тариф
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
            {visible.map((p) => (
              <button
                key={p.id}
                onClick={() => openEdit(p)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left active:bg-violet/5 transition-colors"
              >
                <span className="shrink-0 w-10 h-10 rounded-full bg-violet/10 text-[20px] grid place-items-center">
                  {p.country_flag || '🌐'}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[14.5px] font-semibold text-ink truncate">
                      {formatData(p.data_mb)} · {p.duration_days}д
                    </p>
                    {!p.is_active && <Badge tone="error">Off</Badge>}
                  </div>
                  <p className="text-[12px] text-ink-muted mt-0.5 truncate">
                    {p.country_name || `ID ${p.country_id}`} ·{' '}
                    <span className="tabular-nums">${Number(p.price).toFixed(2)}</span>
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
            {editing ? 'Редактировать тариф' : 'Новый тариф'}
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
        <p className="text-[13px] text-ink-muted">
          Объём данных, срок действия и стоимость
        </p>

        <div className="mt-5 space-y-3">
          {/* Country selector */}
          <button
            onClick={() => setCountryPickerOpen(true)}
            className="w-full h-12 rounded-full bg-bg-card border border-line-card px-5 flex items-center gap-2 text-[15px] text-left"
          >
            <span className="text-[18px] leading-none">
              {selectedCountry?.flag_emoji || '🌐'}
            </span>
            <span className={`flex-1 truncate ${selectedCountry ? 'text-ink' : 'text-ink-soft'}`}>
              {selectedCountry
                ? selectedCountry.name_ru || selectedCountry.name
                : 'Выберите страну'}
            </span>
            <ChevronRight size={16} className="text-ink-soft" />
          </button>

          <div className="grid grid-cols-2 gap-3">
            <Input
              type="number"
              inputMode="numeric"
              placeholder="Объём (MB)"
              value={form.data_mb}
              onChange={(e) => setForm({ ...form, data_mb: e.target.value })}
            />
            <Input
              type="number"
              inputMode="numeric"
              placeholder="Дни"
              value={form.duration_days}
              onChange={(e) => setForm({ ...form, duration_days: e.target.value })}
            />
          </div>

          <Input
            type="number"
            inputMode="decimal"
            step="0.01"
            placeholder="Цена ($)"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />

          {/* Active toggle */}
          <button
            onClick={() => setForm({ ...form, is_active: !form.is_active })}
            className="w-full flex items-center justify-between rounded-xl bg-bg-card border border-line-card px-4 py-3.5"
          >
            <div className="text-left">
              <p className="text-[14px] font-semibold text-ink">Активен</p>
              <p className="text-[12px] text-ink-muted">Тариф доступен пользователям</p>
            </div>
            <span
              className={`w-11 h-6 rounded-full relative transition-colors ${
                form.is_active ? 'bg-violet' : 'bg-ink-soft/30'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  form.is_active ? 'translate-x-5' : ''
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

      {/* Country picker sheet */}
      <Sheet open={countryPickerOpen} onClose={() => setCountryPickerOpen(false)}>
        <h2 className="text-[19px] font-bold text-ink">Выберите страну</h2>
        <p className="text-[13px] text-ink-muted mt-1">{countries.length} доступно</p>
        <div className="mt-4 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
          {countries.map((c) => {
            const active = String(c.id) === String(form.country_id);
            return (
              <button
                key={c.id}
                onClick={() => {
                  setForm({ ...form, country_id: String(c.id) });
                  setCountryPickerOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5"
              >
                <span className="shrink-0 w-9 h-9 rounded-full bg-violet/10 text-[18px] grid place-items-center">
                  {c.flag_emoji || '🌐'}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-semibold text-ink truncate">
                    {c.name_ru || c.name}
                  </p>
                  <p className="text-[12px] text-ink-muted truncate">
                    {c.name} · {c.code}
                  </p>
                </div>
                {active ? (
                  <Check size={18} className="text-violet shrink-0" strokeWidth={2.4} />
                ) : (
                  <ChevronRight size={16} className="text-ink-soft shrink-0" />
                )}
              </button>
            );
          })}
        </div>
        <button
          onClick={() => setCountryPickerOpen(false)}
          className="mt-4 w-full h-12 rounded-full bg-bg-card border border-line-card text-ink-muted font-semibold inline-flex items-center justify-center gap-2"
        >
          <X size={16} strokeWidth={2.2} />
          Закрыть
        </button>
      </Sheet>
    </Screen>
  );
}
