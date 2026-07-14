import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X, Star, Trash2, RefreshCw } from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { Badge } from '../components/ui/Badge';
import { cn } from '../lib/cn';
import {
  vpnAdminReviewsList,
  vpnAdminReviewApprove,
  vpnAdminReviewReject,
  vpnAdminReviewTogglePriority,
  vpnAdminReviewDelete,
} from '../api';

function formatDate(s) {
  if (!s) return '';
  try {
    return new Date(s.replace(' ', 'T')).toLocaleString('ru-RU', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return s;
  }
}

export default function AdminReviews() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('pending');
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await vpnAdminReviewsList(tab);
      setReviews(r?.reviews || []);
    } catch (_) {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const doAction = async (id, fn) => {
    setBusyId(id);
    try {
      await fn(id);
      await load();
    } catch (e) {
      alert(e?.message || 'Ошибка');
    } finally {
      setBusyId(null);
    }
  };

  const doApprove = (id) => doAction(id, vpnAdminReviewApprove);
  const doReject = (id) => doAction(id, vpnAdminReviewReject);
  const doToggle = (id) => doAction(id, vpnAdminReviewTogglePriority);
  const doDelete = (id) => {
    if (!confirm('Удалить отзыв безвозвратно?')) return;
    doAction(id, vpnAdminReviewDelete);
  };

  return (
    <Screen>
      <PageHeader onBack={() => navigate('/admin')} />

      <div className="px-safe pt-2 pb-8">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">Отзывы</h1>
          <button
            onClick={load}
            className="shrink-0 w-10 h-10 rounded-full bg-bg-card border border-line-card grid place-items-center text-violet active:scale-95"
            aria-label="Обновить"
          >
            <RefreshCw size={16} strokeWidth={2.2} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        <div className="flex rounded-xl bg-bg-card p-1 gap-1 mb-4">
          {[
            { id: 'pending',  label: 'На модерации' },
            { id: 'approved', label: 'Опубликованные' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex-1 h-9 rounded-lg text-[13px] font-semibold transition-all',
                tab === t.id ? 'bg-violet text-white shadow-fly-sm' : 'text-ink-muted',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full rounded-xl" />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-xl bg-bg-card p-8 text-center">
            <p className="text-[14px] text-ink-muted">
              {tab === 'pending' ? 'Нет отзывов на модерации' : 'Нет опубликованных отзывов'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-xl bg-bg-card border border-line-card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-[13px] font-semibold text-ink truncate flex-1">
                    {r.username ? `@${r.username}` : `ID ${r.user_id}`}
                  </p>
                  {r.priority && <Badge tone="violet">Топ</Badge>}
                  <span className="text-[11px] text-ink-soft">{formatDate(r.created_at)}</span>
                </div>
                <p className="text-[14px] text-ink leading-snug whitespace-pre-wrap break-words">
                  {r.review}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {tab === 'pending' ? (
                    <button
                      onClick={() => doApprove(r.id)}
                      disabled={busyId === r.id}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-success/15 text-success text-[12px] font-semibold active:scale-95 disabled:opacity-50"
                    >
                      <Check size={14} strokeWidth={2.6} />
                      Одобрить
                    </button>
                  ) : (
                    <button
                      onClick={() => doReject(r.id)}
                      disabled={busyId === r.id}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-warning/15 text-warning text-[12px] font-semibold active:scale-95 disabled:opacity-50"
                    >
                      <X size={14} strokeWidth={2.6} />
                      В модерацию
                    </button>
                  )}
                  <button
                    onClick={() => doToggle(r.id)}
                    disabled={busyId === r.id}
                    className={cn(
                      'inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[12px] font-semibold active:scale-95 disabled:opacity-50',
                      r.priority ? 'bg-violet text-white' : 'bg-bg-elev text-ink-muted',
                    )}
                  >
                    <Star size={14} strokeWidth={2.6} className={r.priority ? 'fill-white' : ''} />
                    {r.priority ? 'Убрать топ' : 'В топ'}
                  </button>
                  <button
                    onClick={() => doDelete(r.id)}
                    disabled={busyId === r.id}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-error/15 text-error text-[12px] font-semibold active:scale-95 disabled:opacity-50 ml-auto"
                  >
                    <Trash2 size={14} strokeWidth={2.6} />
                    Удалить
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Screen>
  );
}
