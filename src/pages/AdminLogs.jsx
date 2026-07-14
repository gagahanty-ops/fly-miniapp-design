import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText,
  RefreshCw,
  Search,
  Filter,
  ChevronDown,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Skeleton } from '../components/ui/Skeleton';
import { Input } from '../components/ui/Input';
import { PageHeader } from '../components/tg/PageHeader';
import { adminGetAuditLog } from '../api';

/* Try to parse a single log line into structured pieces.
   Logs typically look like:
     "2026-05-18 12:34:56 [admin=123] action: payload"
   We fall back to raw text whenever the shape doesn't match. */
function parseLine(line) {
  const raw = String(line);
  const tsMatch = raw.match(/^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2})/);
  const ts = tsMatch ? tsMatch[1] : null;
  const rest = ts ? raw.slice(tsMatch[0].length).trim() : raw;
  const actorMatch = rest.match(/\[(admin|user|tg)?[=:]?\s*([^\]]+)\]/i);
  const actor = actorMatch ? actorMatch[2] : null;
  const afterActor = actorMatch ? rest.slice(actorMatch[0].length).trim() : rest;
  const colonIdx = afterActor.indexOf(':');
  let action = afterActor;
  let detail = '';
  if (colonIdx > 0 && colonIdx < 40) {
    action = afterActor.slice(0, colonIdx).trim();
    detail = afterActor.slice(colonIdx + 1).trim();
  }
  return { raw, ts, actor, action, detail };
}

function formatTs(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts.replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return ts;
    return d.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return ts;
  }
}

export default function AdminLogs() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(null);

  const load = () => {
    setLoading(true);
    adminGetAuditLog()
      .then(setLogs)
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const parsed = useMemo(
    () =>
      logs
        .slice()
        .reverse()
        .map((line, idx) => ({ id: idx, ...parseLine(line) })),
    [logs]
  );

  const filtered = useMemo(() => {
    if (!query.trim()) return parsed;
    const q = query.toLowerCase();
    return parsed.filter((p) => p.raw.toLowerCase().includes(q));
  }, [parsed, query]);

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => navigate('/admin')} />
      <div className="px-safe pt-2 pb-8">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[24px] font-bold text-ink tracking-tight">Аудит-логи</h1>
            <p className="mt-1 text-[14px] text-ink-muted">
              {loading ? 'Загрузка…' : `${logs.length} записей`}
            </p>
          </div>
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={load}
            disabled={loading}
            aria-label="Обновить"
            className="shrink-0 mt-1 w-10 h-10 grid place-items-center rounded-full bg-bg-card border border-line-card text-violet active:bg-violet/10 disabled:opacity-40"
          >
            <RefreshCw size={18} strokeWidth={2} className={loading ? 'animate-spin' : ''} />
          </motion.button>
        </div>

        {/* Search */}
        <div className="mt-5">
          <Input
            iconLeft={<Search size={16} strokeWidth={2} />}
            placeholder="Поиск по логам..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* List */}
        <div className="mt-5">
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-[62px] rounded-md" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState query={query} />
          ) : (
            <div className="rounded-xl bg-bg-card overflow-hidden border border-line-card divide-y divide-line-card">
              {filtered.map((p) => (
                <LogRow
                  key={p.id}
                  entry={p}
                  open={expanded === p.id}
                  onToggle={() => setExpanded(expanded === p.id ? null : p.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </Screen>
  );
}

function LogRow({ entry, open, onToggle }) {
  const { ts, actor, action, detail, raw } = entry;
  const tone = colorForAction(action);
  return (
    <motion.button
      whileTap={{ scale: 0.995 }}
      onClick={onToggle}
      className="w-full text-left px-4 py-3 active:bg-violet/5 transition-colors"
    >
      <div className="flex items-start gap-3">
        <span
          className={`shrink-0 mt-0.5 w-9 h-9 rounded-full grid place-items-center ${tone.bg} ${tone.text}`}
        >
          <FileText size={16} strokeWidth={2} />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-[14px] font-semibold text-ink truncate">{action || 'log'}</p>
            <ChevronDown
              size={14}
              className={`shrink-0 text-ink-soft transition-transform ${
                open ? 'rotate-180' : ''
              }`}
            />
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-ink-soft">
            {ts && <span className="tabular-nums">{formatTs(ts)}</span>}
            {actor && (
              <>
                <span className="opacity-50">·</span>
                <span className="text-violet font-medium truncate">{actor}</span>
              </>
            )}
          </div>
          {!open && detail && (
            <p className="mt-1 text-[12px] text-ink-muted truncate">{detail}</p>
          )}
          {open && (
            <pre className="mt-2 p-3 rounded-md bg-bg text-[11px] text-ink-muted whitespace-pre-wrap break-words font-mono leading-relaxed">
              {raw}
            </pre>
          )}
        </div>
      </div>
    </motion.button>
  );
}

function colorForAction(action) {
  const a = String(action || '').toLowerCase();
  if (/(error|fail|reject|deny|block)/.test(a))
    return { bg: 'bg-error/10', text: 'text-error' };
  if (/(warn|pending|retry)/.test(a))
    return { bg: 'bg-warning/10', text: 'text-warning' };
  if (/(approve|success|ok|paid|create|sync)/.test(a))
    return { bg: 'bg-success/10', text: 'text-success' };
  return { bg: 'bg-violet/10', text: 'text-violet' };
}

function EmptyState({ query }) {
  return (
    <div className="rounded-xl bg-bg-card border border-line-card py-12 px-5 text-center">
      <div className="mx-auto w-14 h-14 rounded-full bg-violet/10 text-violet grid place-items-center mb-3">
        <Filter size={22} strokeWidth={2} />
      </div>
      <p className="text-[15px] font-semibold text-ink">
        {query ? 'Ничего не найдено' : 'Логи пусты'}
      </p>
      <p className="mt-1 text-[13px] text-ink-muted">
        {query ? 'Попробуйте другой запрос' : 'Действия админов будут отображаться здесь'}
      </p>
    </div>
  );
}
