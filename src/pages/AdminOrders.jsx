import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, ShoppingBag, ChevronDown, MessageCircle, Trash2 } from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { cn } from '../lib/cn';
import { adminGetOrders, adminUpdateOrder, adminDeleteOrder, adminSendMessage } from '../api';

const FILTERS = [
  { value: '', label: 'Все' },
  { value: 'pending', label: 'Ожидание' },
  { value: 'paid', label: 'Оплачено' },
  { value: 'completed', label: 'Готово' },
  { value: 'cancelled', label: 'Отмена' },
];

const ST = {
  pending: { label: 'Ожидание', tone: 'warning' },
  paid: { label: 'Оплачено', tone: 'violet' },
  completed: { label: 'Готово', tone: 'success' },
  cancelled: { label: 'Отмена', tone: 'error' },
};

export default function AdminOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [form, setForm] = useState({ qr_code_data: '', smdp_address: '', status: '' });
  const [saving, setSaving] = useState(false);

  const load = (f) => {
    setLoading(true);
    adminGetOrders(f || filter)
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
  }, []);

  const save = async (id) => {
    setSaving(true);
    try {
      const d = {};
      if (form.status) d.status = form.status;
      if (form.qr_code_data) d.qr_code_data = form.qr_code_data;
      if (form.smdp_address) d.smdp_address = form.smdp_address;
      await adminUpdateOrder(id, d);
      setExpandedId(null);
      load();
    } catch (e) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  };
  const del = async (id) => {
    if (!confirm('Удалить заказ #' + id + '?')) return;
    await adminDeleteOrder(id).catch((e) => alert(e.message));
    load();
  };

  const filtered = search
    ? orders.filter((o) =>
        `#${o.id} ${o.user_name || ''} ${o.telegram_id || ''}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
    : orders;

  return (
    <Screen contentClassName="pb-scroll-screen">
      <PageHeader onBack={() => navigate('/admin')} />
      <div className="px-safe pt-2 pb-8">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-full bg-violet/10 text-violet grid place-items-center">
            <ShoppingBag size={20} strokeWidth={2} />
          </span>
          <div>
            <h1 className="text-[24px] font-bold text-ink tracking-tight leading-none">
              Заказы
            </h1>
            <p className="mt-1 text-[13px] text-ink-muted">{orders.length} заказов</p>
          </div>
        </div>

        <div className="mt-4">
          <Input
            iconLeft={<Search size={17} />}
            placeholder="Поиск по ID, имени..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => {
                setFilter(f.value);
                load(f.value);
              }}
              className={cn(
                'shrink-0 h-9 px-3.5 rounded-full text-[13px] font-semibold transition-colors',
                filter === f.value
                  ? 'bg-violet text-white shadow-fly-sm'
                  : 'bg-bg-card border border-line-card text-ink-muted active:bg-violet/5'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-4 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-[72px] rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 rounded-xl bg-bg-card border border-line-card py-10 text-center text-[14px] text-ink-muted">
            Нет заказов
          </div>
        ) : (
          <div className="mt-4 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
            {filtered.map((o) => {
              const st = ST[o.status] || ST.pending;
              const open = expandedId === o.id;
              return (
                <div key={o.id}>
                  <button
                    onClick={() => {
                      setExpandedId(open ? null : o.id);
                      if (!open)
                        setForm({
                          qr_code_data: o.qr_code_data || '',
                          smdp_address: o.smdp_address || '',
                          status: o.status,
                        });
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-ink leading-tight truncate">
                        #{o.id} · {o.user_name || 'User'}
                      </p>
                      <p className="text-[12px] text-ink-muted mt-0.5 truncate">
                        {o.plan_name || 'N/A'} · ₽{o.price}
                      </p>
                    </div>
                    <Badge tone={st.tone}>{st.label}</Badge>
                    <ChevronDown
                      size={16}
                      className={cn(
                        'shrink-0 text-ink-soft transition-transform duration-200',
                        open && 'rotate-180'
                      )}
                    />
                  </button>

                  {open && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      transition={{ duration: 0.2 }}
                      className="px-4 pb-4 pt-1 bg-bg-elev/40"
                    >
                      <div className="grid grid-cols-2 gap-3 mb-3">
                        <Field label="Telegram ID" value={o.telegram_id || '—'} mono />
                        <Field
                          label="Дата"
                          value={
                            o.created_at
                              ? new Date(o.created_at).toLocaleDateString('ru-RU')
                              : '—'
                          }
                        />
                        <Field label="Сумма" value={`₽${o.price}`} />
                        <Field
                          label="Оплачен"
                          value={
                            o.paid_at
                              ? new Date(o.paid_at).toLocaleDateString('ru-RU')
                              : '—'
                          }
                        />
                      </div>

                      <select
                        className="w-full h-11 rounded-full bg-bg-card border border-line-card px-4 text-[14px] text-ink outline-none focus-visible:border-violet"
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                      >
                        {FILTERS.filter((f) => f.value).map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                      <div className="mt-2">
                        <Input
                          placeholder="QR-код (LPA:1$...)"
                          value={form.qr_code_data}
                          onChange={(e) =>
                            setForm({ ...form, qr_code_data: e.target.value })
                          }
                        />
                      </div>
                      <div className="mt-2">
                        <Input
                          placeholder="SM-DP+ адрес"
                          value={form.smdp_address}
                          onChange={(e) =>
                            setForm({ ...form, smdp_address: e.target.value })
                          }
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={saving}
                          onClick={() => save(o.id)}
                        >
                          {saving ? '...' : 'Сохранить'}
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => del(o.id)}>
                          <Trash2 size={14} strokeWidth={2} />
                          Удалить
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={async () => {
                            const m = prompt('Сообщение:');
                            if (m && o.telegram_id) {
                              try {
                                await adminSendMessage(o.telegram_id, m);
                                alert('Отправлено');
                              } catch (e) {
                                alert(e.message);
                              }
                            }
                          }}
                        >
                          <MessageCircle size={14} strokeWidth={2} />
                          Сообщение
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Screen>
  );
}

function Field({ label, value, mono }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-ink-soft font-semibold">
        {label}
      </p>
      <p
        className={cn(
          'mt-0.5 text-[13px] font-semibold text-ink truncate',
          mono && 'font-mono'
        )}
      >
        {value}
      </p>
    </div>
  );
}
