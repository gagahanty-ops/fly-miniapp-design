import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Copy, Check, Lock, Eye, Settings as SettingsIcon, ChevronRight, AlertTriangle, Loader2,
  Mail, Snowflake,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { PinSheet } from '../components/sheets/PinSheet';
import { CardSettingsSheet } from '../components/sheets/CardSettingsSheet';
import { CardItem } from '../components/cards/CardItem';
import { getMyCards, getCardDetails, deleteCard } from '../api';
import { mapBackendCard } from '../lib/cards-storage';
import { tg } from '../lib/tg';
import { CURRENCY_SYMBOL } from '../lib/currency';
import { cardholderForId, addressForId, phoneForId, postalCodeForId } from '../data/singaporeIdentity';
import { goBack } from '../lib/nav';

function formatPan(pan) {
  if (!pan) return '';
  const digits = String(pan).replace(/\s+/g, '');
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function formatExp(month, year) {
  if (!month || !year) return '';
  const mm = String(month).padStart(2, '0');
  const yy = String(year).slice(-2);
  return `${mm}/${yy}`;
}

function CardDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [hidden, setHidden] = useState(true);
  const [copiedField, setCopiedField] = useState(null);
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [details, setDetails] = useState(null);     // { pan, cvv, expMonth, expYear, ... }
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const copyTimerRef = useRef(null);
  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
  }, []);

  // Грузим список карт и находим нужную по san (id из URL).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await getMyCards();
        if (cancelled) return;
        const mapped = (Array.isArray(rows) ? rows : []).map(mapBackendCard);
        const found = mapped.find((c) => c.id === id || c.san === id);
        if (!found) setNotFound(true);
        else setCard(found);
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  // При нажатии «показать» (eye-off → eye), если ещё не загружали — дёргаем
  // /details чтобы получить полный PAN и CVV. Кешируем в state, повторно не
  // дёргаем — провайдер rate-limit'ит до 30/min.
  const reveal = async () => {
    if (hidden) {
      setHidden(false);
      if (!details && card?.san && !detailsLoading) {
        setDetailsLoading(true);
        setDetailsError(null);
        try {
          const resp = await getCardDetails(card.san);
          setDetails(resp?.details || null);
        } catch (e) {
          if (import.meta.env?.DEV) console.warn('card details failed', e);
          setDetailsError('Не удалось загрузить реквизиты. Попробуйте ещё раз.');
        } finally {
          setDetailsLoading(false);
        }
      }
    } else {
      setHidden(true);
    }
  };

  const copy = (label, value) => {
    if (!value) return;
    tg.hapticImpact('light');
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(label);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedField(null), 1500);
  };

  // Случайные, но детерминированные SG-данные держателя — стабильны для
  // одной и той же карты (сидим по san/id), при перерендере не меняются.
  // Хуки ОБЯЗАНЫ вызываться выше early-return'ов (Rules of Hooks).
  const holderSeed = card?.san || card?.id || String(card?.backendId || '');
  const holderName = useMemo(() => cardholderForId(holderSeed), [holderSeed]);
  const holderAddress = useMemo(() => addressForId(holderSeed), [holderSeed]);
  const holderPhone = useMemo(() => phoneForId(holderSeed), [holderSeed]);
  const holderPostal = useMemo(() => postalCodeForId(holderSeed), [holderSeed]);

  if (loading) {
    return (
      <Screen>
        <PageHeader onBack={() => goBack(navigate, '/cards')} />
        <div className="min-h-[60vh] grid place-items-center text-ink-muted">
          <Loader2 size={24} className="animate-spin" />
        </div>
      </Screen>
    );
  }

  if (notFound || !card) {
    return (
      <Screen>
        <PageHeader onBack={() => goBack(navigate, '/cards')} />
        <div className="px-5 py-10 text-center text-ink-muted">Карта не найдена</div>
      </Screen>
    );
  }

  const sym = CURRENCY_SYMBOL[card.currency] ?? '';

  const pan = details?.pan || details?.cardNumber || null;
  const cvv = details?.cvv || null;
  const expMonth = details?.expMonth ?? card.expMonth;
  const expYear = details?.expYear ?? card.expYear;

  const fullNumber = pan ? formatPan(pan) : null;
  const expDisplay = formatExp(expMonth, expYear);

  return (
    <>
      <Screen>
        <PageHeader
          onBack={() => goBack(navigate, '/cards')}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-5 pt-2 pb-8">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-[360px] mx-auto"
          >
            <CardItem card={card} hidden={hidden} onToggleHidden={reveal} />
          </motion.div>

          {card.autoFrozenLowBalance && (
            <div className="mt-5">
              <InfoNote
                variant="warning"
                icon={Snowflake}
                title="Карта заморожена"
              >
                После 2 неуспешных списаний подряд из-за нехватки баланса карта временно заморожена.
                Пополните её — заморозка снимется автоматически.
              </InfoNote>
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2">
            <ActionTile icon={Lock} label="PIN-код" onClick={() => setPinOpen(true)} />
            <ActionTile icon={SettingsIcon} label="Настройки" onClick={() => setSettingsOpen(true)} />
          </div>

          <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
            Реквизиты
          </p>
          <div className="mt-3 rounded-xl bg-bg-card overflow-hidden">
            <RequisiteRow
              label="Номер карты"
              value={
                hidden
                  ? `•••• •••• •••• ${card.lastFour}`
                  : detailsLoading
                    ? 'Загружаем…'
                    : fullNumber || `•••• •••• •••• ${card.lastFour}`
              }
              copied={copiedField === 'number'}
              hidden={hidden}
              onReveal={reveal}
              onCopy={() => copy('number', fullNumber)}
              disabled={!hidden && !fullNumber}
            />
            <div className="grid grid-cols-2">
              <RequisiteRow
                label="Срок"
                value={hidden ? '••/••' : (expDisplay || '—')}
                copied={copiedField === 'exp'}
                hidden={hidden}
                onReveal={reveal}
                onCopy={() => copy('exp', expDisplay)}
                bordered
                disabled={!hidden && !expDisplay}
              />
              <RequisiteRow
                label="CVV"
                value={hidden ? '•••' : (detailsLoading ? '…' : (cvv || '—'))}
                copied={copiedField === 'cvv'}
                hidden={hidden}
                onReveal={reveal}
                onCopy={() => copy('cvv', cvv)}
                disabled={!hidden && !cvv}
              />
            </div>
            <RequisiteRow
              label="Имя держателя"
              value={hidden ? '•••• ••• ••••' : holderName}
              copied={copiedField === 'holder'}
              hidden={hidden}
              onReveal={reveal}
              onCopy={() => copy('holder', holderName)}
              bordered
            />
            <RequisiteRow
              label="Адрес"
              value={hidden ? '••••, Singapore ••••••' : holderAddress}
              copied={copiedField === 'address'}
              hidden={hidden}
              onReveal={reveal}
              onCopy={() => copy('address', holderAddress)}
              bordered
            />
            <RequisiteRow
              label="Индекс"
              value={hidden ? '••••••' : (holderPostal || '—')}
              copied={copiedField === 'postal'}
              hidden={hidden}
              onReveal={reveal}
              onCopy={() => copy('postal', holderPostal)}
              bordered
              disabled={!hidden && !holderPostal}
            />
            <RequisiteRow
              label="Телефон"
              value={hidden ? '+65 •••• ••••' : holderPhone}
              copied={copiedField === 'phone'}
              hidden={hidden}
              onReveal={reveal}
              onCopy={() => copy('phone', holderPhone)}
              bordered
            />
            <RequisiteRow
              label="Баланс"
              value={`${sym}${Number(card.balance ?? 0).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              copied={false}
              onCopy={() => {}}
              bordered
              disabled
            />
          </div>

          {!hidden && detailsError && (
            <p className="mt-3 text-[12px] text-error px-2">{detailsError}</p>
          )}

          <div className="mt-5 space-y-2.5">
            <InfoNote
              variant="warning"
              icon={Mail}
              title="Код подтверждения — на почту"
              delay={0}
            >
              Приходит <span className="font-semibold text-ink">не на телефон</span>, а на e-mail, указанный при покупке.
              Сменить адрес — <span className="font-medium text-ink">Реквизиты → Настройки</span>.
            </InfoNote>

            <SingaporePayNote
              delay={0.1}
              copied={copiedField === 'sg_sub'}
              onCopyLink={() => copy('sg_sub', 'https://fsvpn.me/_SfvWEU9WYAq7y0_')}
            />
          </div>

          <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
            Настройки
          </p>
          <div className="mt-3 rounded-xl bg-bg-card overflow-hidden">
            <SettingsRow label="Платёжная система" value={card.cardSystem || '—'} />
            <SettingsRow label="Валюта" value={card.currency || '—'} bordered />
            {card.issuedAt && (
              <SettingsRow label="Выпущена" value={card.issuedAt} bordered />
            )}
          </div>

          {(card.rawStatus === 'blocked' || card.rawStatus === 'failed') && (
            <motion.button
              whileTap={{ scale: 0.99 }}
              disabled={deleting}
              onClick={async () => {
                if (deleting) return;
                if (!window.confirm('Удалить карту из приложения? Транзакции по ней тоже сотрутся.')) return;
                tg.hapticImpact('medium');
                setDeleting(true);
                try {
                  await deleteCard(card.san || card.id);
                  tg.hapticNotify('success');
                  navigate('/cards', { replace: true });
                } catch (e) {
                  tg.hapticNotify('error');
                  alert(e?.message || 'Не удалось удалить карту');
                  setDeleting(false);
                }
              }}
              className="mt-7 w-full p-4 rounded-xl bg-bg-card border border-line-card text-left flex items-center gap-3 disabled:opacity-60"
            >
              <AlertTriangle size={18} strokeWidth={2.2} className="text-error shrink-0" />
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-error">
                  {deleting ? 'Удаляем…' : 'Удалить карту'}
                </p>
                <p className="mt-0.5 text-[12px] text-ink-muted">
                  {card.rawStatus === 'failed'
                    ? 'Выпуск не удался — уберём из списка'
                    : 'Карта закрыта, остатков нет — уберём из списка'}
                </p>
              </div>
              <ChevronRight size={16} strokeWidth={2} className="text-ink-soft" />
            </motion.button>
          )}
        </div>
      </Screen>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet allowCard onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
      <Sheet open={pinOpen} onClose={() => setPinOpen(false)}>
        <PinSheet card={card} onClose={() => setPinOpen(false)} />
      </Sheet>
      <Sheet open={settingsOpen} onClose={() => setSettingsOpen(false)}>
        <CardSettingsSheet
          card={card}
          onClose={() => setSettingsOpen(false)}
          onChanged={() => {
            // Перезагружаем список карт — обновятся email и статус
            // (после blockCard статус станет blocking).
            getMyCards()
              .then((rows) => {
                const mapped = (Array.isArray(rows) ? rows : []).map(mapBackendCard);
                const found = mapped.find((c) => c.id === id || c.san === id);
                if (found) setCard(found);
              })
              .catch(() => {});
          }}
        />
      </Sheet>
    </>
  );
}

const INFO_VARIANTS = {
  warning: {
    wrap: 'bg-gradient-to-br from-warning/[0.10] via-warning/[0.05] to-transparent border-warning/25',
    badge: 'bg-warning/15 text-warning ring-1 ring-warning/20',
    accent: 'from-warning/40 to-warning/0',
  },
  info: {
    wrap: 'bg-gradient-to-br from-violet/[0.08] via-violet/[0.04] to-transparent border-violet/20',
    badge: 'bg-violet/12 text-violet ring-1 ring-violet/20',
    accent: 'from-violet/40 to-violet/0',
  },
};

function InfoNote({ variant = 'info', icon: Icon, title, children, delay = 0 }) {
  const v = INFO_VARIANTS[variant] || INFO_VARIANTS.info;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1], delay }}
      className={`relative overflow-hidden rounded-2xl border ${v.wrap} p-3.5 pl-4`}
    >
      <span aria-hidden className={`absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b ${v.accent}`} />
      <div className="flex items-start gap-3">
        <span className={`shrink-0 grid place-items-center w-9 h-9 rounded-xl ${v.badge}`}>
          <Icon size={17} strokeWidth={2.2} />
        </span>
        <div className="min-w-0 pt-0.5">
          <p className="text-[13px] font-semibold text-ink leading-snug">{title}</p>
          <p className="mt-1 text-[12.5px] text-ink-muted leading-[1.45]">{children}</p>
        </div>
      </div>
    </motion.div>
  );
}

// Большой info-блок про оплату через Сингапур + ссылка на закрытую
// VPN-подписку для держателей карт. Та же визуальная семья что у InfoNote
// (warning-вариант), но контент кастомный: нумерованный список + ссылка.
const SG_STEPS = [
  <>Включите VPN с регионом <span className="font-semibold text-ink">Сингапур</span> — только он, иначе платёж не пройдёт</>,
  <>Для держателей карт у нас отдельная подписка — <span className="font-medium text-ink">ссылка ниже</span>. Добавьте в HAPP, там сервер Сингапур</>,
  <>Ссылку <span className="font-semibold text-ink">не распространяйте</span> — она только для вас</>,
  <>Если в сервисе есть выбор страны — ставьте <span className="font-semibold text-ink">Сингапур</span></>,
  <>При оплате в форме тоже указывайте <span className="font-semibold text-ink">Сингапур</span></>,
];

function SingaporePayNote({ delay = 0, copied, onCopyLink }) {
  const v = INFO_VARIANTS.warning;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1], delay }}
      className={`relative overflow-hidden rounded-2xl border ${v.wrap} p-3.5 pl-4`}
    >
      <span aria-hidden className={`absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b ${v.accent}`} />

      <div className="flex items-start gap-3">
        <span className={`shrink-0 grid place-items-center w-9 h-9 rounded-xl ${v.badge}`}>
          <AlertTriangle size={17} strokeWidth={2.2} />
        </span>
        <div className="min-w-0 pt-0.5 flex-1">
          <p className="text-[13px] font-semibold text-ink leading-snug">
            Оплачивайте только через Сингапур
          </p>
          <p className="mt-1 text-[12.5px] text-ink-muted leading-[1.45]">
            Сайты отклонят платёж, если IP не совпадает со страной карты. Наши карты — Сингапур.
          </p>
        </div>
      </div>

      <ol className="mt-3 space-y-1.5">
        {SG_STEPS.map((step, i) => (
          <li
            key={i}
            className="flex items-start gap-2.5 px-2.5 py-2 rounded-lg bg-warning/[0.06] border border-warning/15"
          >
            <span className="shrink-0 grid place-items-center w-5 h-5 rounded-md bg-warning text-white text-[10px] font-bold leading-none">
              {i + 1}
            </span>
            <span className="flex-1 min-w-0 text-[12px] text-ink leading-[1.4] pt-px">{step}</span>
          </li>
        ))}
      </ol>

      <p className="mt-3.5 text-[11px] font-semibold text-ink-soft uppercase tracking-wider">
        Ссылка на подписку с Сингапуром
      </p>
      <button
        onClick={onCopyLink}
        className="mt-1.5 w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-bg-elev border border-line-card active:bg-violet/5"
      >
        <code className="flex-1 min-w-0 text-[11px] font-mono text-ink truncate text-left">
          https://fsvpn.me/_SfvWEU9WYAq7y0_
        </code>
        <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-violet">
          {copied ? <Check size={12} strokeWidth={2.6} /> : <Copy size={12} strokeWidth={2} />}
          {copied ? 'Скопировано' : 'Копировать'}
        </span>
      </button>
    </motion.div>
  );
}

function ActionTile({ icon: Icon, label, onClick }) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      onClick={() => { if (onClick) { tg.hapticImpact('light'); onClick(); } }}
      className="rounded-xl bg-bg-card border border-line-card py-3 px-2 flex flex-col items-center gap-1.5 active:bg-violet/5"
    >
      <span className="w-9 h-9 rounded-xl bg-violet/10 grid place-items-center text-violet">
        <Icon size={17} strokeWidth={2} />
      </span>
      <span className="text-[12px] font-semibold text-ink leading-tight">{label}</span>
    </motion.button>
  );
}

function RequisiteRow({ label, value, copied, onCopy, onReveal, hidden, bordered, disabled }) {
  const handleClick = hidden ? onReveal : onCopy;
  const interactive = !disabled && !!handleClick;
  return (
    <button
      onClick={interactive ? handleClick : undefined}
      disabled={!interactive}
      className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left ${
        interactive ? 'active:bg-violet/5' : ''
      } ${bordered ? 'border-t border-line-card' : ''}`}
    >
      <div className="flex-1 min-w-0">
        <p className="text-[12px] text-ink-soft uppercase tracking-wider">{label}</p>
        <p className="mt-0.5 text-[15px] font-semibold text-ink tabular-nums truncate">{value}</p>
      </div>
      {interactive && (
        <span className="shrink-0 w-8 h-8 rounded-full bg-bg-elev grid place-items-center text-violet">
          {hidden
            ? <Eye size={14} strokeWidth={2} />
            : copied
              ? <Check size={14} strokeWidth={2.5} />
              : <Copy size={14} strokeWidth={2} />}
        </span>
      )}
    </button>
  );
}

function SettingsRow({ label, value, bordered }) {
  return (
    <div
      className={`flex items-center justify-between gap-3 px-4 py-3.5 ${
        bordered ? 'border-t border-line-card' : ''
      }`}
    >
      <p className="text-[14px] font-semibold text-ink">{label}</p>
      <p className="text-[13px] text-ink-muted">{value}</p>
    </div>
  );
}

export default CardDetail;
