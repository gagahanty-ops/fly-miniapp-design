import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Shield,
  ShieldCheck,
  ShieldOff,
  UserCog,
  Lock,
  ChevronDown,
} from 'lucide-react';
import {
  adminListStaff,
  adminAddStaff,
  adminUpdateStaffRole,
} from '../api';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Sheet } from '../components/ui/Sheet';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { tg } from '../lib/tg';

const ROLE_LABEL = {
  super: 'Главный админ',
  moderator: 'Модератор',
  none: 'Удалить',
};

function notify(t) {
  try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred(t); } catch (_) {}
}

export default function AdminStaff() {
  const navigate = useNavigate();
  const [staff, setStaff] = useState([]);
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState({ identifier: '', role: 'moderator' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    adminListStaff()
      .then((r) => { setStaff(r.staff || []); setMe(r.me); })
      .catch((e) => setError(e.message || 'Ошибка загрузки'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const onAdd = async () => {
    const raw = (form.identifier || '').trim();
    if (!raw) return;
    setSaving(true);
    setError('');
    try {
      const payload = { role: form.role };
      // Если префикс '@' или содержит не только цифры — трактуем как username
      if (raw.startsWith('@') || /\D/.test(raw)) {
        payload.username = raw.replace(/^@/, '');
      } else {
        payload.telegram_id = parseInt(raw, 10);
      }
      await adminAddStaff(payload);
      notify('success');
      setCreateOpen(false);
      setForm({ identifier: '', role: 'moderator' });
      load();
    } catch (e) {
      notify('error');
      setError(e.message || 'Ошибка');
    } finally {
      setSaving(false);
    }
  };

  const onChangeRole = async (userId, newRole) => {
    setSaving(true);
    setError('');
    try {
      await adminUpdateStaffRole(userId, newRole);
      notify('success');
      setEditTarget(null);
      load();
    } catch (e) {
      notify('error');
      setError(e.message || 'Ошибка');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => navigate('/admin')} />
        <div className="px-safe pt-2 pb-8">
          <h1 className="text-[24px] font-bold text-ink tracking-tight">Сотрудники</h1>
          <p className="mt-1 text-[14px] text-ink-muted">
            Главные админы и модераторы
          </p>

          <button
            onClick={() => { setError(''); setCreateOpen(true); }}
            className="mt-4 w-full flex items-center justify-center gap-2 rounded-xl bg-violet text-white py-3 font-semibold active:opacity-90 transition"
          >
            <Plus size={18} strokeWidth={2.4} />
            Назначить
          </button>

          {error && !createOpen && !editTarget && (
            <div className="mt-3 rounded-md bg-error/10 border border-error/25 text-error px-3 py-2.5 text-[12px]">
              {error}
            </div>
          )}

          <div className="mt-5 rounded-xl bg-bg-card overflow-hidden border border-line-card divide-y divide-line-card">
            {loading ? (
              <div className="p-3 space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-[64px] rounded-md" />
                ))}
              </div>
            ) : staff.length === 0 ? (
              <div className="px-4 py-8 text-center text-[13px] text-ink-muted">
                Пока никого нет
              </div>
            ) : (
              staff.map((s) => (
                <StaffRow
                  key={`${s.telegram_id}-${s.id || 'env'}`}
                  staff={s}
                  isSelf={me != null && s.telegram_id === me}
                  onEdit={() => { setError(''); setEditTarget(s); }}
                />
              ))
            )}
          </div>

          <div className="mt-5 rounded-md bg-bg-card border border-line-card px-3 py-3 text-[12px] text-ink-muted leading-relaxed">
            <p>
              <b>Главный админ</b> — полный доступ ко всему: финансы, выплаты,
              статистика по деньгам, назначение других админов.
            </p>
            <p className="mt-2">
              <b>Модератор</b> — доступ к админ-панели без денежных разделов
              (платежи, выручка, балансы скрыты).
            </p>
            <p className="mt-2">
              <Lock size={12} className="inline -mt-0.5 mr-1" />
              Записи с замком — захардкоженные в .env. Их можно изменить
              только через переменные окружения, не через UI.
            </p>
          </div>
        </div>
      </Screen>

      {/* Create sheet */}
      <Sheet open={createOpen} onClose={() => !saving && setCreateOpen(false)}>
        <div className="pt-1 pb-2">
          <h2 className="text-[18px] font-bold text-ink">Назначить сотрудника</h2>
          <p className="text-[12px] text-ink-muted mt-0.5">
            Пользователь должен хотя бы раз открыть бота — иначе мы его не найдём.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label className="text-[12px] text-ink-soft font-semibold uppercase tracking-wide">
              Telegram ID или @username
            </label>
            <Input
              autoFocus
              value={form.identifier}
              onChange={(e) => setForm({ ...form, identifier: e.target.value })}
              placeholder="123456789 или @user"
              className="mt-1"
            />
          </div>

          <div>
            <label className="text-[12px] text-ink-soft font-semibold uppercase tracking-wide">
              Роль
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <RolePick
                active={form.role === 'moderator'}
                onClick={() => setForm({ ...form, role: 'moderator' })}
                icon={<Shield size={16} strokeWidth={2.2} />}
                title="Модератор"
                sub="Без денег"
              />
              <RolePick
                active={form.role === 'super'}
                onClick={() => setForm({ ...form, role: 'super' })}
                icon={<ShieldCheck size={16} strokeWidth={2.2} />}
                title="Главный"
                sub="Полный доступ"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-md bg-error/10 border border-error/25 text-error px-3 py-2.5 text-[12px]">
              {error}
            </div>
          )}

          <Button
            onClick={onAdd}
            disabled={saving || !form.identifier.trim()}
            className="w-full mt-2"
          >
            {saving ? 'Назначаем…' : 'Назначить'}
          </Button>
        </div>
      </Sheet>

      {/* Edit role sheet */}
      <Sheet open={!!editTarget} onClose={() => !saving && setEditTarget(null)}>
        {editTarget && (
          <div>
            <h2 className="text-[18px] font-bold text-ink">
              {editTarget.first_name || editTarget.username || `#${editTarget.telegram_id}`}
            </h2>
            <p className="text-[12px] text-ink-muted mt-0.5">
              TG: {editTarget.telegram_id} · текущая роль:{' '}
              <b className="text-ink">{ROLE_LABEL[editTarget.role]}</b>
            </p>

            <div className="mt-4 space-y-2">
              {editTarget.role !== 'super' && (
                <RoleAction
                  icon={<ShieldCheck size={16} strokeWidth={2.2} />}
                  title="Сделать главным админом"
                  sub="Полный доступ ко всему"
                  onClick={() => onChangeRole(editTarget.id, 'super')}
                  disabled={saving}
                />
              )}
              {editTarget.role !== 'moderator' && (
                <RoleAction
                  icon={<Shield size={16} strokeWidth={2.2} />}
                  title="Сделать модератором"
                  sub="Админка без денег"
                  onClick={() => onChangeRole(editTarget.id, 'moderator')}
                  disabled={saving}
                />
              )}
              <RoleAction
                icon={<ShieldOff size={16} strokeWidth={2.2} />}
                title="Лишить доступа"
                sub="Полностью убрать из админки"
                onClick={() => onChangeRole(editTarget.id, 'none')}
                disabled={saving}
                danger
              />
            </div>

            {error && (
              <div className="mt-3 rounded-md bg-error/10 border border-error/25 text-error px-3 py-2.5 text-[12px]">
                {error}
              </div>
            )}
          </div>
        )}
      </Sheet>
    </>
  );
}

function StaffRow({ staff, isSelf, onEdit }) {
  const Icon = staff.role === 'super' ? ShieldCheck : Shield;
  const tone = staff.role === 'super' ? 'text-violet' : 'text-ink-muted';
  const name = staff.first_name || (staff.username ? `@${staff.username}` : `#${staff.telegram_id}`);
  const canEdit = !staff.is_env && !isSelf && staff.id != null;

  return (
    <button
      onClick={canEdit ? onEdit : undefined}
      disabled={!canEdit}
      className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5 disabled:active:bg-transparent transition-colors"
    >
      <span className={`shrink-0 w-9 h-9 rounded-full bg-violet/10 grid place-items-center ${tone}`}>
        <Icon size={16} strokeWidth={2.2} />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-semibold text-ink leading-tight truncate">
          {name}
          {isSelf && <span className="ml-1 text-[11px] text-ink-soft font-normal">(вы)</span>}
        </p>
        <p className="text-[11px] text-ink-muted truncate mt-0.5">
          TG: {staff.telegram_id} · {ROLE_LABEL[staff.role]}
        </p>
      </div>
      {staff.is_env ? (
        <Lock size={14} className="shrink-0 text-ink-soft" />
      ) : canEdit ? (
        <ChevronDown size={16} strokeWidth={2} className="shrink-0 text-ink-soft" />
      ) : null}
    </button>
  );
}

function RolePick({ active, onClick, icon, title, sub }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-start rounded-xl border px-3 py-3 transition ${
        active
          ? 'border-violet bg-violet/10 text-ink'
          : 'border-line-card bg-bg-card text-ink-muted'
      }`}
    >
      <span className={active ? 'text-violet' : 'text-ink-soft'}>{icon}</span>
      <span className="mt-2 text-[14px] font-bold text-ink">{title}</span>
      <span className="text-[11px] text-ink-muted">{sub}</span>
    </button>
  );
}

function RoleAction({ icon, title, sub, onClick, disabled, danger }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition disabled:opacity-50 ${
        danger
          ? 'border-error/30 bg-error/5 active:bg-error/10'
          : 'border-line-card bg-bg-card active:bg-violet/5'
      }`}
    >
      <span className={`shrink-0 w-9 h-9 rounded-full grid place-items-center ${
        danger ? 'bg-error/10 text-error' : 'bg-violet/10 text-violet'
      }`}>
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className={`text-[14px] font-semibold leading-tight ${danger ? 'text-error' : 'text-ink'}`}>
          {title}
        </p>
        <p className="text-[11px] text-ink-muted mt-0.5">{sub}</p>
      </div>
    </button>
  );
}
