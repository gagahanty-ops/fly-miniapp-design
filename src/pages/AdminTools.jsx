import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Megaphone,
  Wallet,
  Globe,
  Package,
  Activity,
  FileSpreadsheet,
  Settings as SettingsIcon,
  MessageCircle,
  Send,
  X,
  Download,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ListItem } from '../components/ui/ListItem';
import { PageHeader } from '../components/tg/PageHeader';
import {
  adminSyncCountries,
  adminSyncPlans,
  adminGetEsimBalance,
  adminSendMessage,
  adminUpdateConfig,
  adminGetServerStatus,
  vpnAdminBroadcast,
  vpnAdminDownloadBackup,
} from '../api';

const todayStr = () => new Date().toISOString().slice(0, 10);
const monthAgoStr = () => new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

export default function AdminTools() {
  const navigate = useNavigate();

  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [bcText, setBcText] = useState('');
  const [bcBusy, setBcBusy] = useState(false);
  const [bcSegment, setBcSegment] = useState('all');
  const [bcAudienceCount, setBcAudienceCount] = useState(null);

  const [msgOpen, setMsgOpen] = useState(false);
  const [msgForm, setMsgForm] = useState({ telegram_id: '', text: '' });
  const [msgBusy, setMsgBusy] = useState(false);

  const [configOpen, setConfigOpen] = useState(false);
  const [configForm, setConfigForm] = useState({ usd_to_rub_rate: '', price_markup: '' });
  const [configBusy, setConfigBusy] = useState(false);

  const [exportOpen, setExportOpen] = useState(false);
  const [exportFrom, setExportFrom] = useState(monthAgoStr());
  const [exportTo, setExportTo] = useState(todayStr());

  const [resultOpen, setResultOpen] = useState(false);
  const [result, setResult] = useState({ title: '', text: '', tone: 'success' });

  const showResult = (title, text, tone = 'success') => {
    setResult({ title, text, tone });
    setResultOpen(true);
  };

  /* ── handlers (logic preserved verbatim) ── */
  const handleEsimBalance = async () => {
    try {
      const b = await adminGetEsimBalance();
      const usd = b?.balance_usd;
      const text = usd != null
        ? `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
        : 'нет данных';
      showResult('Баланс eSIM Access', text);
    } catch (e) {
      showResult('Ошибка', e.message, 'error');
    }
  };

  const handleServerStatus = async () => {
    try {
      const s = await adminGetServerStatus();
      showResult('Статус сервера', JSON.stringify(s, null, 2));
    } catch (e) {
      showResult('Ошибка', e.message, 'error');
    }
  };

  const handleSyncCountries = async () => {
    try {
      const r = await adminSyncCountries();
      showResult('Страны синхронизированы', `+${r.created} новых · ${r.updated} обновлено`);
    } catch (e) {
      showResult('Ошибка', e.message, 'error');
    }
  };

  const handleDownloadBackup = async () => {
    try {
      const blob = await vpnAdminDownloadBackup();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      a.download = `flybot-backup-${ts}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      showResult('Бэкап готов', `Файл скачан (${Math.round(blob.size / 1024)} КБ)`);
    } catch (e) {
      showResult('Ошибка', e?.message || 'Не удалось скачать бэкап', 'error');
    }
  };

  const handleSyncPlans = async () => {
    try {
      const r = await adminSyncPlans();
      showResult('Тарифы синхронизированы', `+${r.created} новых · ${r.updated} обновлено`);
    } catch (e) {
      showResult('Ошибка', e.message, 'error');
    }
  };

  const handleBroadcastPreview = async () => {
    if (!bcText.trim()) {
      setBcAudienceCount(null);
      return;
    }
    try {
      const r = await vpnAdminBroadcast({ text: bcText, segment: bcSegment, dry_run: true });
      setBcAudienceCount(r.audience || 0);
    } catch (e) {
      setBcAudienceCount(null);
      showResult('Ошибка', e.message, 'error');
    }
  };

  const handleBroadcast = async () => {
    if (!bcText.trim()) return;
    const audience = bcAudienceCount ?? '?';
    if (!confirm(`Отправить рассылку (${audience} получателей)?`)) return;
    setBcBusy(true);
    try {
      const r = await vpnAdminBroadcast({ text: bcText, segment: bcSegment });
      setBcText('');
      setBcAudienceCount(null);
      setBroadcastOpen(false);
      showResult('Рассылка отправлена', `Постановлено в очередь: ${r.queued}`);
    } catch (e) {
      showResult('Ошибка', e.message, 'error');
    } finally {
      setBcBusy(false);
    }
  };

  const handleSendMessage = async () => {
    if (!msgForm.telegram_id || !msgForm.text.trim()) return;
    setMsgBusy(true);
    try {
      await adminSendMessage(Number(msgForm.telegram_id), msgForm.text);
      setMsgForm({ telegram_id: '', text: '' });
      setMsgOpen(false);
      showResult('Сообщение отправлено', 'Доставлено пользователю');
    } catch (e) {
      showResult('Ошибка', e.message, 'error');
    } finally {
      setMsgBusy(false);
    }
  };

  const handleSaveConfig = async () => {
    const d = {};
    if (configForm.usd_to_rub_rate) d.usd_to_rub_rate = Number(configForm.usd_to_rub_rate);
    if (configForm.price_markup) d.price_markup = Number(configForm.price_markup);
    if (!Object.keys(d).length) return;
    setConfigBusy(true);
    try {
      const r = await adminUpdateConfig(d);
      setConfigForm({ usd_to_rub_rate: '', price_markup: '' });
      setConfigOpen(false);
      showResult(
        'Настройки сохранены',
        `Курс = ${r.usd_to_rub_rate} · Наценка = ${r.price_markup}`
      );
    } catch (e) {
      showResult('Ошибка', e.message, 'error');
    } finally {
      setConfigBusy(false);
    }
  };

  const handleExportFinance = async () => {
    if (!exportFrom || !exportTo) {
      showResult('Ошибка', 'Выберите даты', 'error');
      return;
    }
    const token = localStorage.getItem('auth_token');
    try {
      const res = await fetch(`/api/admin/export/finance?from=${exportFrom}&to=${exportTo}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `finance_${exportFrom}_${exportTo}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setExportOpen(false);
    } catch (e) {
      showResult('Ошибка', e.message, 'error');
    }
  };

  return (
    <>
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => navigate('/admin')} />
        <div className="px-safe pt-2 pb-8">
          <h1 className="text-[24px] font-bold text-ink tracking-tight">Инструменты</h1>
          <p className="mt-1 text-[14px] text-ink-muted">
            Синхронизация, рассылка, экспорт и настройки
          </p>

          {/* Communication */}
          <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
            Коммуникация
          </p>
          <div className="rounded-xl bg-bg-card overflow-hidden border border-line-card divide-y divide-line-card">
            <ListItem
              icon={<Megaphone size={18} strokeWidth={2} />}
              title="Рассылка всем"
              subtitle="Отправить сообщение в Telegram всем пользователям"
              onClick={() => setBroadcastOpen(true)}
            />
            <ListItem
              icon={<MessageCircle size={18} strokeWidth={2} />}
              title="Написать пользователю"
              subtitle="Личное сообщение по Telegram ID"
              onClick={() => setMsgOpen(true)}
            />
          </div>

          {/* Sync */}
          <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
            Синхронизация
          </p>
          <div className="rounded-xl bg-bg-card overflow-hidden border border-line-card divide-y divide-line-card">
            <ListItem
              icon={<Wallet size={18} strokeWidth={2} />}
              title="Баланс eSIM Access"
              subtitle="Проверить баланс провайдера"
              onClick={handleEsimBalance}
            />
            <ListItem
              icon={<Activity size={18} strokeWidth={2} />}
              title="Статус сервера"
              subtitle="Проверить состояние API"
              onClick={handleServerStatus}
            />
            <ListItem
              icon={<Globe size={18} strokeWidth={2} />}
              title="Синхронизировать страны"
              subtitle="Обновить каталог из eSIM Access"
              onClick={handleSyncCountries}
            />
            <ListItem
              icon={<Package size={18} strokeWidth={2} />}
              title="Синхронизировать тарифы"
              subtitle="Обновить цены и пакеты"
              onClick={handleSyncPlans}
            />
          </div>

          {/* Configuration */}
          <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
            Настройки и экспорт
          </p>
          <div className="rounded-xl bg-bg-card overflow-hidden border border-line-card divide-y divide-line-card">
            <ListItem
              icon={<SettingsIcon size={18} strokeWidth={2} />}
              title="Настройки цен"
              subtitle="Курс USD/RUB и наценка"
              onClick={() => setConfigOpen(true)}
            />
            <ListItem
              icon={<FileSpreadsheet size={18} strokeWidth={2} />}
              title="Финансовый экспорт"
              subtitle="Выгрузить CSV за период"
              onClick={() => setExportOpen(true)}
            />
            <ListItem
              icon={<Download size={18} strokeWidth={2} />}
              title="Резервная копия БД"
              subtitle="Скачать zip-снапшот sqlite (esim / users / remnausers)"
              onClick={handleDownloadBackup}
            />
          </div>
        </div>
      </Screen>

      {/* ── Broadcast Sheet ── */}
      <Sheet open={broadcastOpen} onClose={() => setBroadcastOpen(false)}>
        <SheetHeader title="Рассылка" onClose={() => setBroadcastOpen(false)} />
        <p className="text-[13px] text-ink-muted mb-3">
          Сегментированная рассылка через бота. Текст до 4096 символов.
        </p>

        <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">Сегмент</p>
        <div className="grid grid-cols-2 gap-1.5 mb-3">
          {[
            { id: 'all',          label: 'Все' },
            { id: 'active',       label: 'Активная подписка' },
            { id: 'expired',      label: 'Истёкшая / без подписки' },
            { id: 'trial',        label: 'Триал использован' },
            { id: 'no_trial',     label: 'Триал не использован' },
            { id: 'with_balance', label: 'С балансом > 0' },
            { id: 'no_balance',   label: 'Без баланса' },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => { setBcSegment(s.id); setBcAudienceCount(null); }}
              className={`h-10 rounded-lg text-[12px] font-semibold transition-colors ${
                bcSegment === s.id ? 'bg-violet text-white shadow-fly-sm' : 'bg-bg-elev text-ink-muted'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <textarea
          value={bcText}
          onChange={(e) => { setBcText(e.target.value); setBcAudienceCount(null); }}
          placeholder="Текст рассылки..."
          rows={6}
          maxLength={4096}
          className="w-full rounded-md bg-bg border border-line-card px-4 py-3 text-[15px] text-ink placeholder:text-ink-soft outline-none focus:border-violet focus:ring-4 focus:ring-violet/20 resize-y"
        />
        <p className="mt-1 text-right text-[11px] text-ink-soft tabular-nums">{bcText.length} / 4096</p>

        <div className="grid grid-cols-2 gap-2 mt-3">
          <Button
            variant="ghost"
            size="lg"
            block
            onClick={handleBroadcastPreview}
            disabled={!bcText.trim()}
          >
            {bcAudienceCount != null ? `Аудитория · ${bcAudienceCount}` : 'Посчитать аудиторию'}
          </Button>
          <Button
            variant="primary"
            size="lg"
            block
            loading={bcBusy}
            disabled={!bcText.trim()}
            onClick={handleBroadcast}
          >
            <Send size={16} strokeWidth={2.4} />
            Отправить
          </Button>
        </div>
      </Sheet>

      {/* ── Send to user Sheet ── */}
      <Sheet open={msgOpen} onClose={() => setMsgOpen(false)}>
        <SheetHeader title="Написать пользователю" onClose={() => setMsgOpen(false)} />
        <div className="space-y-3">
          <div>
            <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5 ml-1">
              Telegram ID
            </p>
            <Input
              type="number"
              placeholder="123456789"
              value={msgForm.telegram_id}
              onChange={(e) => setMsgForm({ ...msgForm, telegram_id: e.target.value })}
            />
          </div>
          <div>
            <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5 ml-1">
              Сообщение
            </p>
            <textarea
              value={msgForm.text}
              onChange={(e) => setMsgForm({ ...msgForm, text: e.target.value })}
              placeholder="Текст сообщения..."
              rows={4}
              className="w-full rounded-md bg-bg border border-line-card px-4 py-3 text-[15px] text-ink placeholder:text-ink-soft outline-none focus:border-violet focus:ring-4 focus:ring-violet/20 resize-y"
            />
          </div>
        </div>
        <Button
          variant="primary"
          size="lg"
          block
          loading={msgBusy}
          onClick={handleSendMessage}
          className="mt-5"
        >
          <Send size={16} strokeWidth={2.4} />
          Отправить
        </Button>
      </Sheet>

      {/* ── Config Sheet ── */}
      <Sheet open={configOpen} onClose={() => setConfigOpen(false)}>
        <SheetHeader title="Настройки цен" onClose={() => setConfigOpen(false)} />
        <div className="space-y-3">
          <div>
            <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5 ml-1">
              Курс USD / RUB
            </p>
            <Input
              type="number"
              step="0.1"
              placeholder="92"
              value={configForm.usd_to_rub_rate}
              onChange={(e) =>
                setConfigForm({ ...configForm, usd_to_rub_rate: e.target.value })
              }
            />
          </div>
          <div>
            <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5 ml-1">
              Наценка (множитель)
            </p>
            <Input
              type="number"
              step="0.1"
              placeholder="2.0"
              value={configForm.price_markup}
              onChange={(e) =>
                setConfigForm({ ...configForm, price_markup: e.target.value })
              }
            />
          </div>
        </div>
        <Button
          variant="primary"
          size="lg"
          block
          loading={configBusy}
          onClick={handleSaveConfig}
          className="mt-5"
        >
          Сохранить
        </Button>
      </Sheet>

      {/* ── Export Sheet ── */}
      <Sheet open={exportOpen} onClose={() => setExportOpen(false)}>
        <SheetHeader title="Финансовый экспорт" onClose={() => setExportOpen(false)} />
        <p className="text-[13px] text-ink-muted mb-3">
          CSV со всеми оплатами за выбранный период
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5 ml-1">
              С
            </p>
            <Input
              type="date"
              value={exportFrom}
              onChange={(e) => setExportFrom(e.target.value)}
            />
          </div>
          <div>
            <p className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5 ml-1">
              По
            </p>
            <Input
              type="date"
              value={exportTo}
              onChange={(e) => setExportTo(e.target.value)}
            />
          </div>
        </div>
        <Button
          variant="primary"
          size="lg"
          block
          onClick={handleExportFinance}
          className="mt-5"
        >
          <FileSpreadsheet size={16} strokeWidth={2.4} />
          Скачать CSV
        </Button>
      </Sheet>

      {/* ── Result Sheet ── */}
      <Sheet open={resultOpen} onClose={() => setResultOpen(false)}>
        <SheetHeader title={result.title} onClose={() => setResultOpen(false)} />
        <div
          className={`rounded-md p-4 text-[14px] whitespace-pre-wrap break-words ${
            result.tone === 'error'
              ? 'bg-error/10 text-error'
              : 'bg-success/10 text-success'
          }`}
        >
          {result.text}
        </div>
        <Button
          variant="secondary"
          size="lg"
          block
          onClick={() => setResultOpen(false)}
          className="mt-4"
        >
          Закрыть
        </Button>
      </Sheet>
    </>
  );
}

function SheetHeader({ title, onClose }) {
  return (
    <div className="flex items-center justify-between mb-4 pt-1">
      <h3 className="text-[18px] font-bold text-ink tracking-tight">{title}</h3>
      <motion.button
        whileTap={{ scale: 0.92 }}
        onClick={onClose}
        className="shrink-0 w-9 h-9 grid place-items-center rounded-full bg-bg-card border border-line-card text-ink-muted"
        aria-label="Закрыть"
      >
        <X size={18} strokeWidth={2} />
      </motion.button>
    </div>
  );
}
