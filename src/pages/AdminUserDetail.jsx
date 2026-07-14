import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trash2,
  MessageCircle,
  Plus,
  Minus,
  ShieldOff,
  ShieldCheck,
  Star,
  RefreshCcw,
  Copy,
  ShoppingBag,
  BarChart3,
  Users,
  StickyNote,
  TrendingUp, Coins, Plane, Gamepad2, Landmark, Info,
  Check,
  Wallet,
  ChevronRight,
  Receipt,
  Gift,
  Save,
  Shield,
  Smartphone,
  Zap,
  Layers,
  Clock,
  CreditCard,
  Snowflake,
  ExternalLink,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Sheet } from '../components/ui/Sheet';
import { Input } from '../components/ui/Input';
import { ListItem } from '../components/ui/ListItem';
import { Skeleton } from '../components/ui/Skeleton';
import { cn } from '../lib/cn';
import { tg } from '../lib/tg';
import {
  adminGetUserDetail,
  adminDeleteUser,
  adminSendMessage,
  adminAdjustBalance,
  adminAdjustReferralBalance,
  adminUserTopupRateGet,
  adminUserTopupRateSet,
  adminBlockUser,
  adminToggleUserAdmin,
  adminSetUserNotes,
  adminRegenerateReferral,
  adminCheckAdmin,
  adminGetUserServices,
  vpnAdminGrantSubscription,
  vpnAdminExtendDays,
  vpnAdminGrantTraffic,
  vpnAdminSetDevices,
  vpnAdminGetUserInfo,
  vpnAdminSetWhitelist,
  vpnAdminResetTrial,
  adminListCards,
  adminCardsCatalog,
  adminCardTopup,
  adminCardFreeze,
  adminCardUnfreeze,
  adminCardBlock,
  adminIssueCard,
  adminListUserEsims,
  adminRetryProvision,
  adminRefundCancelOrder,
} from '../api';
import { VPN_TIERS } from '../data/vpnPlans';

const ORDER_STATUS = {
  pending: { label: 'Ожидание', tone: 'warning' },
  paid: { label: 'Оплачено', tone: 'violet' },
  completed: { label: 'Выполнен', tone: 'success' },
  cancelled: { label: 'Отменён', tone: 'error' },
};

const TABS = [
  { key: 'overview', label: 'Обзор', icon: BarChart3 },
  { key: 'services', label: 'Сервисы', icon: Layers },
  { key: 'orders', label: 'eSIM', icon: ShoppingBag },
  { key: 'transactions', label: 'Транзакции', icon: Receipt },
  { key: 'referrals', label: 'Рефералы', icon: Users },
  { key: 'rate', label: 'Курс', icon: TrendingUp },
  { key: 'notes', label: 'Заметки', icon: StickyNote },
];

const SERVICE_ICON_MAP = {
  Smartphone,
  Shield,
  Zap,
  Wallet,
  CreditCard,
};

const SERVICE_TONE_MAP = {
  esim: { bg: 'bg-violet/10', text: 'text-violet' },
  vpn: { bg: 'bg-success/10', text: 'text-success' },
  cards: { bg: 'bg-warning/10', text: 'text-warning' },
  topup: { bg: 'bg-violet/10', text: 'text-violet' },
};

const CARD_STATUS_META = {
  issuing: { label: 'Выпуск', tone: 'warning' },
  active: { label: 'Активна', tone: 'success' },
  frozen: { label: 'Заморож.', tone: 'violet' },
  blocking: { label: 'Блокируется', tone: 'warning' },
  blocked: { label: 'Заблок.', tone: 'neutral' },
  expired: { label: 'Истекла', tone: 'neutral' },
  failed: { label: 'Ошибка', tone: 'error' },
};

const KNOWN_PRODUCT_NAMES = {
  'P00PD20251024007073': 'Физическая карта',
  'S00E0W00009': 'Для путешествий',
  'S00SV000023': 'Подписки и игры',
  'W02111035': 'Физ. · без холдера',
};

const KNOWN_PRODUCT_ORDER = [
  'P00PD20251024007073',
  'S00E0W00009',
  'S00SV000023',
];

const VPN_METHOD_LABEL = {
  mini_app_sbp: 'СБП',
  mini_app_card: 'Карта',
  mini_app_crypto: 'Крипто',
  mini_app_balance: 'С баланса',
  mini_app_gift: 'Подарок',
  'topup-stub': 'Пополнение',
  trial: 'Триал',
};

function methodLabel(m) {
  if (!m) return '—';
  if (VPN_METHOD_LABEL[m]) return VPN_METHOD_LABEL[m];
  if (/^mini_app_traffic_\d+gb$/i.test(m)) {
    return `LTE +${m.match(/_(\d+)gb/i)?.[1] || '?'} ГБ`;
  }
  return m;
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });
}
function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}
function formatDataMb(mb) {
  if (!mb) return '';
  return mb >= 1024 ? `${(mb / 1024).toFixed(0)} ГБ` : `${mb} МБ`;
}
function fmtCardMoney(v, ccy) {
  if (v == null) return '—';
  const n = Number(v);
  if (Number.isNaN(n)) return '—';
  return `${n.toFixed(2)} ${ccy || 'USD'}`;
}

function formatCardsBalance(balanceByCcy) {
  const entries = Object.entries(balanceByCcy || {});
  if (entries.length === 0) return '—';
  if (entries.length === 1) {
    const [ccy, amount] = entries[0];
    return `${amount.toFixed(2)} ${ccy}`;
  }
  return entries.map(([ccy, amount]) => `${amount.toFixed(0)} ${ccy}`).join(' · ');
}

function relativeDays(iso) {
  if (!iso) return null;
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days === 0) return 'сегодня';
  if (days === 1) return 'вчера';
  if (days < 7) return `${days} дн. назад`;
  if (days < 30) return `${Math.floor(days / 7)} нед. назад`;
  return `${Math.floor(days / 30)} мес. назад`;
}

export default function AdminUserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('overview');
  const [notes, setNotes] = useState('');
  const [notesDirty, setNotesDirty] = useState(false);
  const [isSuper, setIsSuper] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [services, setServices] = useState(null);
  const [servicesLoading, setServicesLoading] = useState(false);

  // Sheet states
  const [balanceSheet, setBalanceSheet] = useState(null); // { sign: +1 | -1, kind: 'wallet' | 'referral' }
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceReason, setBalanceReason] = useState('');
  const [messageSheet, setMessageSheet] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [blockSheet, setBlockSheet] = useState(false);
  const [blockReason, setBlockReason] = useState('');

  // VPN-секция админки
  const [vpnInfo, setVpnInfo] = useState(null);
  const [vpnSheet, setVpnSheet] = useState(null); // 'grant' | 'days' | 'gb' | 'devices'
  const [vpnInput, setVpnInput] = useState({ tier_id: 'standard', plan_id: '1m', days: '', gb: '', devices: '' });

  // Cards-секция админки
  const [cards, setCards] = useState([]);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [cardsCatalog, setCardsCatalog] = useState([]);
  const [cardTopupSheet, setCardTopupSheet] = useState(null); // Card object
  const [cardTopupAmount, setCardTopupAmount] = useState('');
  const [issueSheet, setIssueSheet] = useState(false);
  const [issueInput, setIssueInput] = useState({ productCode: '', amount: '', email: '', bypassKyc: true });

  // eSIM-секция админки. Сама выдача — на отдельной странице
  // /admin/users/:id/issue-esim (двухшаговый wizard).
  const [esims, setEsims] = useState([]);
  const [esimsLoading, setEsimsLoading] = useState(false);

  useEffect(() => {
    adminCheckAdmin()
      .then((r) => setIsSuper(r?.is_super === true))
      .catch(() => {});
  }, []);
  const visibleTabs = TABS.filter((t) => isSuper || t.key !== 'transactions');

  const load = useCallback(() => {
    setLoading(true);
    adminGetUserDetail(id)
      .then((u) => {
        setUser(u);
        setNotes(u.notes || '');
        setNotesDirty(false);
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Подгружаем VPN-сводку (срок/устройства/LTE) когда у нас есть telegram_id.
  // Перезагружаем после каждого admin-действия.
  const loadVpnInfo = useCallback(() => {
    if (!user?.telegram_id) return;
    vpnAdminGetUserInfo(user.telegram_id)
      .then(setVpnInfo)
      .catch(() => setVpnInfo(null));
  }, [user?.telegram_id]);

  useEffect(() => {
    loadVpnInfo();
  }, [loadVpnInfo]);

  const loadCards = useCallback(() => {
    if (!user?.id) return;
    setCardsLoading(true);
    adminListCards({ userId: user.id, limit: 50 })
      .then((r) => setCards(r?.items || []))
      .catch(() => setCards([]))
      .finally(() => setCardsLoading(false));
  }, [user?.id]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  // Каталог тарифов CardsPro нужен только super-админу (и только в момент
  // выпуска), грузим лениво при первом открытии sheet.
  useEffect(() => {
    if (!issueSheet || cardsCatalog.length > 0) return;
    adminCardsCatalog()
      .then((r) => {
        const items = r?.items || [];
        const known = KNOWN_PRODUCT_ORDER
          .map((code) => items.find((p) => p.productCode === code))
          .filter(Boolean);
        const rest = items
          .filter((p) => !KNOWN_PRODUCT_NAMES[p.productCode])
          .sort((a, b) => a.productCode.localeCompare(b.productCode));
        setCardsCatalog([...known, ...rest]);
      })
      .catch(() => setCardsCatalog([]));
  }, [issueSheet, cardsCatalog.length]);

  const cardsStats = useMemo(() => {
    const s = { total: cards.length, active: 0, frozen: 0, balanceByCcy: {} };
    for (const c of cards) {
      if (c.status === 'active') s.active += 1;
      else if (c.status === 'frozen') s.frozen += 1;
      if (c.balance != null && (c.status === 'active' || c.status === 'frozen')) {
        const ccy = c.currency || 'USD';
        s.balanceByCcy[ccy] = (s.balanceByCcy[ccy] || 0) + Number(c.balance);
      }
    }
    return s;
  }, [cards]);

  const loadEsims = useCallback(() => {
    if (!user?.id) return;
    setEsimsLoading(true);
    adminListUserEsims(user.id)
      .then((r) => setEsims(r?.items || []))
      .catch(() => setEsims([]))
      .finally(() => setEsimsLoading(false));
  }, [user?.id]);

  useEffect(() => {
    loadEsims();
  }, [loadEsims]);

  const esimsStats = useMemo(() => {
    const s = { total: esims.length, active: 0, expired: 0 };
    // Используем `expired` от бэка (он считает по naive UTC корректно).
    // На фронте new Date(naive iso) парсит как локальное время — даёт смещение ±TZ.
    for (const o of esims) {
      const paidLike = o.status === 'completed' || o.status === 'paid';
      if (!paidLike) continue;
      if (o.expired) s.expired += 1;
      else s.active += 1;
    }
    return s;
  }, [esims]);

  const closeIssueSheet = () => {
    if (busy) return;
    setIssueSheet(false);
    setIssueInput({ productCode: '', amount: '', email: '', bypassKyc: true });
  };

  const handleIssueCard = async () => {
    const amt = parseFloat(issueInput.amount);
    if (!issueInput.productCode) { alert('Выберите продукт'); return; }
    if (Number.isNaN(amt) || amt < 0) { alert('Некорректная сумма'); return; }
    const product = cardsCatalog.find((p) => p.productCode === issueInput.productCode);
    await runAction(() => adminIssueCard({
      user_id: user.id,
      productCode: issueInput.productCode,
      currency: product?.currency || 'USD',
      amount: amt,
      email: issueInput.email || undefined,
      bypassKyc: issueInput.bypassKyc,
    }));
    closeIssueSheet();
    loadCards();
  };

  const handleCardTopupConfirm = async () => {
    const amt = parseFloat(cardTopupAmount);
    if (Number.isNaN(amt) || amt <= 0) { alert('Некорректная сумма'); return; }
    const card = cardTopupSheet;
    let ok = false;
    await runAction(async () => {
      await adminCardTopup(card.id, { amount: amt, currency: card.currency || 'USD' });
      ok = true;
    });
    if (ok) {
      setCardTopupSheet(null);
      setCardTopupAmount('');
      loadCards();
    }
  };

  const handleCardFreezeToggle = async (card) => {
    const isFrozen = card.status === 'frozen';
    if (!confirm(isFrozen ? 'Разморозить карту?' : 'Заморозить карту?')) return;
    await runAction(() => (isFrozen ? adminCardUnfreeze(card.id) : adminCardFreeze(card.id)));
    loadCards();
  };

  const handleCardBlock = async (card) => {
    if (!confirm('Заблокировать карту необратимо? Баланс вернётся коллбэком.')) return;
    await runAction(() => adminCardBlock(card.id));
    loadCards();
  };

  const handleEsimRetry = async (order) => {
    if (!confirm(`Повторить provisioning eSIM для заказа #${order.id}?`)) return;
    let ok = false;
    await runAction(async () => {
      await adminRetryProvision(order.id);
      ok = true;
    });
    if (ok) loadEsims();
  };

  const handleEsimRefund = async (order) => {
    if (!confirm(`Откатить заказ #${order.id}? Если оплачен с баланса — деньги вернутся.`)) return;
    let ok = false;
    await runAction(async () => {
      await adminRefundCancelOrder(order.id);
      ok = true;
    });
    if (ok) loadEsims();
  };

  const closeVpnSheet = () => {
    if (busy) return;
    setVpnSheet(null);
    setVpnInput({ tier_id: 'standard', plan_id: '1m', days: '', gb: '', devices: '' });
  };

  const handleVpnGrant = async () => {
    if (!user?.telegram_id) return;
    await runAction(() => vpnAdminGrantSubscription({
      telegram_id: user.telegram_id,
      tier_id: vpnInput.tier_id,
      plan_id: vpnInput.plan_id,
    }));
    closeVpnSheet();
    loadVpnInfo();
  };

  const handleVpnDays = async (sign) => {
    if (!user?.telegram_id) return;
    const n = parseInt(vpnInput.days, 10);
    if (!n) return;
    await runAction(() => vpnAdminExtendDays({
      telegram_id: user.telegram_id,
      days: sign * Math.abs(n),
    }));
    closeVpnSheet();
    loadVpnInfo();
  };

  const handleVpnGb = async (sign) => {
    if (!user?.telegram_id) return;
    const n = parseInt(vpnInput.gb, 10);
    if (!n) return;
    await runAction(() => vpnAdminGrantTraffic({
      telegram_id: user.telegram_id,
      gb: sign * Math.abs(n),
    }));
    closeVpnSheet();
    loadVpnInfo();
  };

  const handleVpnDevices = async () => {
    if (!user?.telegram_id) return;
    const n = parseInt(vpnInput.devices, 10);
    if (!n || n < 1 || n > 50) return;
    await runAction(() => vpnAdminSetDevices({
      telegram_id: user.telegram_id,
      devices: n,
    }));
    closeVpnSheet();
    loadVpnInfo();
  };

  // Load services breakdown when "Сервисы" tab is opened (cached after first load)
  useEffect(() => {
    if (tab !== 'services' || services || servicesLoading || !user) return;
    setServicesLoading(true);
    adminGetUserServices(id)
      .then(setServices)
      .catch(() => setServices({ services: [], vpn: {}, esim: {} }))
      .finally(() => setServicesLoading(false));
  }, [tab, services, servicesLoading, user, id]);

  const reloadServices = useCallback(() => {
    setServicesLoading(true);
    return adminGetUserServices(id)
      .then(setServices)
      .catch(() => {})
      .finally(() => setServicesLoading(false));
  }, [id]);

  const runAction = async (fn) => {
    setBusy(true);
    try {
      await fn();
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
      await load();
    } catch (e) {
      alert(e.message || 'Ошибка');
    } finally {
      setBusy(false);
    }
  };

  const openBalanceSheet = (sign, kind = 'wallet') => {
    setBalanceAmount('');
    setBalanceReason('');
    setBalanceSheet({ sign, kind });
  };
  const confirmBalance = async () => {
    const amt = parseFloat(balanceAmount);
    if (isNaN(amt) || amt <= 0) {
      alert('Некорректная сумма');
      return;
    }
    const { sign, kind } = balanceSheet;
    setBalanceSheet(null);
    const api = kind === 'referral' ? adminAdjustReferralBalance : adminAdjustBalance;
    await runAction(() => api(user.id, sign * amt, balanceReason || null, true));
  };

  const openMessageSheet = () => {
    setMessageText('');
    setMessageSheet(true);
  };
  const confirmMessage = async () => {
    if (!messageText.trim()) return;
    const text = messageText;
    setMessageSheet(false);
    await runAction(() => adminSendMessage(user.telegram_id, text));
  };

  const handleBlock = () => {
    if (user.is_blocked) {
      if (!confirm('Разблокировать пользователя?')) return;
      runAction(() => adminBlockUser(user.id, false, null, true));
    } else {
      setBlockReason('');
      setBlockSheet(true);
    }
  };
  const confirmBlock = async () => {
    setBlockSheet(false);
    await runAction(() => adminBlockUser(user.id, true, blockReason || null, true));
  };

  const handleToggleAdmin = () => {
    const action = user.is_admin ? 'Забрать' : 'Выдать';
    if (!confirm(`${action} права администратора?`)) return;
    runAction(() => adminToggleUserAdmin(user.id, !user.is_admin));
  };

  const handleRegenRef = () => {
    if (!confirm('Сгенерировать новый реферальный код? Старый перестанет работать.'))
      return;
    runAction(() => adminRegenerateReferral(user.id));
  };

  const handleNotesSave = () => {
    runAction(() => adminSetUserNotes(user.id, notes || null));
  };

  const handleDelete = async () => {
    if (
      !confirm(
        `Удалить пользователя ${user.first_name || user.telegram_id}? Будут удалены все его заказы и транзакции.`
      )
    )
      return;
    setBusy(true);
    try {
      await adminDeleteUser(user.id);
      navigate('/admin/users');
    } catch (e) {
      alert(e.message || 'Ошибка');
      setBusy(false);
    }
  };

  const copyTgId = () => {
    navigator.clipboard?.writeText(String(user.telegram_id));
    window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  };

  const copyRef = () => {
    const link = `https://t.me/esimsel_bot?start=${user.referral_code}`;
    navigator.clipboard?.writeText(link);
    window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
    alert('Реферальная ссылка скопирована');
  };

  if (loading) {
    return (
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => navigate('/admin/users')} />
        <div className="px-safe pt-2 pb-8">
          <div className="flex flex-col items-center gap-3 pt-6">
            <Skeleton className="w-24 h-24 rounded-full" />
            <Skeleton className="w-40 h-5" />
            <Skeleton className="w-28 h-4" />
          </div>
          <div className="mt-6 space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[60px] rounded-xl" />
            ))}
          </div>
        </div>
      </Screen>
    );
  }

  if (!user) {
    return (
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => navigate('/admin/users')} />
        <div className="px-safe pt-2 pb-8">
          <div className="rounded-xl bg-bg-card border border-line-card py-10 text-center text-[14px] text-ink-muted">
            Пользователь не найден
          </div>
        </div>
      </Screen>
    );
  }

  const name = user.first_name || user.username || `ID ${user.telegram_id}`;

  return (
    <>
      <Screen contentClassName="pb-scroll-screen">
        <PageHeader onBack={() => navigate('/admin/users')} />
        <div className="px-safe pt-2 pb-8">
          {/* HERO */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="rounded-xl bg-bg-card border border-line-card p-5 flex flex-col items-center text-center"
          >
            <Avatar name={name} size="lg" className="w-24 h-24 text-[36px]" />
            <h1 className="mt-3 text-[22px] font-extrabold text-ink tracking-tight leading-tight">
              {name}
            </h1>
            <p className="mt-1 text-[13px] text-ink-muted">
              @{user.username || '—'} ·{' '}
              <span
                onClick={copyTgId}
                role="button"
                className="font-mono cursor-pointer border-b border-dashed border-current"
              >
                {copiedId ? (
                  <span className="inline-flex items-center gap-1 text-success">
                    <Check size={12} /> Скопировано
                  </span>
                ) : (
                  user.telegram_id
                )}
              </span>
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5 justify-center">
              {user.is_admin && (
                <Badge tone="warning">
                  <Star size={11} strokeWidth={2.5} /> Админ
                </Badge>
              )}
              {user.is_blocked ? (
                <Badge tone="error">
                  <ShieldOff size={11} strokeWidth={2.5} /> Заблокирован
                </Badge>
              ) : (
                <Badge tone="success">
                  <ShieldCheck size={11} strokeWidth={2.5} /> Активен
                </Badge>
              )}
              {user.referrals_count > 0 && (
                <Badge tone="violet">
                  <Users size={11} strokeWidth={2.5} /> {user.referrals_count} реф.
                </Badge>
              )}
            </div>

            <PoshelButton />


            {user.is_blocked && user.blocked_reason && (
              <div className="mt-3 w-full rounded-md bg-error/10 text-error text-[12px] px-3 py-2">
                Причина блокировки: {user.blocked_reason}
              </div>
            )}
          </motion.div>

          {/* STATS */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            <StatTile label="Баланс" value={`${user.balance} ₽`} accent="success" />
            {isSuper && (
              <StatTile label="Потратил" value={`${user.total_spent} ₽`} />
            )}
            <StatTile label="Заказов" value={user.orders_count} />
            <StatTile label="Выполнено" value={user.completed_orders} accent="success" />
            <StatTile label="Ожидание" value={user.pending_orders} accent="warning" />
            <StatTile label="Реф-баланс" value={`${user.referral_balance ?? 0} ₽`} />

          </div>

          {/* ACTIONS LIST */}
          <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
            Действия
          </p>
          <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
            <ListItem
              icon={<MessageCircle size={18} strokeWidth={2} />}
              title="Написать сообщение"
              subtitle="Отправить в Telegram"
              onClick={openMessageSheet}
              hideChevron
            />
            <ListItem
              icon={<Plus size={18} strokeWidth={2} />}
              title="Начислить баланс"
              subtitle="Положить средства на счёт"
              onClick={() => openBalanceSheet(+1)}
              hideChevron
            />
            <ListItem
              icon={<Minus size={18} strokeWidth={2} />}
              title="Списать баланс"
              subtitle={`Текущий: ${user.balance} ₽`}
              onClick={() => openBalanceSheet(-1)}
              hideChevron
            />
            <ListItem
              icon={<Gift size={18} strokeWidth={2} />}
              title="Начислить реф-баланс"
              subtitle={`Текущий: ${user.referral_balance ?? 0} ₽`}
              onClick={() => openBalanceSheet(+1, 'referral')}
              hideChevron
            />
            <ListItem
              icon={<Minus size={18} strokeWidth={2} />}
              title="Списать реф-баланс"
              subtitle={`Текущий: ${user.referral_balance ?? 0} ₽`}
              onClick={() => openBalanceSheet(-1, 'referral')}
              hideChevron
            />
            <ListItem
              icon={
                user.is_blocked ? (
                  <ShieldCheck size={18} strokeWidth={2} />
                ) : (
                  <ShieldOff size={18} strokeWidth={2} />
                )
              }
              title={user.is_blocked ? 'Разблокировать' : 'Заблокировать'}
              subtitle={user.is_blocked ? 'Вернуть доступ' : 'Закрыть доступ к сервису'}
              onClick={handleBlock}
              hideChevron
              destructive={!user.is_blocked}
            />
            <ListItem
              icon={<Star size={18} strokeWidth={2} />}
              title={user.is_admin ? 'Снять права админа' : 'Сделать админом'}
              subtitle="Управление ролью"
              onClick={handleToggleAdmin}
              hideChevron
              destructive={user.is_admin}
            />
            <ListItem
              icon={<RefreshCcw size={18} strokeWidth={2} />}
              title="Новый реф. код"
              subtitle={`Сейчас: ${user.referral_code}`}
              onClick={handleRegenRef}
              hideChevron
            />
            <ListItem
              icon={<Copy size={18} strokeWidth={2} />}
              title="Скопировать реф. ссылку"
              onClick={copyRef}
              hideChevron
            />
            <ListItem
              icon={<ShoppingBag size={18} strokeWidth={2} />}
              title="Все заказы"
              subtitle="Открыть в списке заказов"
              onClick={() => navigate(`/admin/orders?user=${user.id}`)}
            />
            <ListItem
              icon={<Trash2 size={18} strokeWidth={2} />}
              title="Удалить пользователя"
              subtitle="Удалит заказы и транзакции"
              onClick={handleDelete}
              hideChevron
              destructive
            />
          </div>

          {/* VPN ADMIN SECTION — для super-админов */}
          {isSuper && (
            <>
              <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
                VPN · ручное управление
              </p>

              {/* State summary */}
              <div className="rounded-xl bg-bg-card border border-line-card p-4 grid grid-cols-3 gap-3">
                <VpnStat
                  icon={<Clock size={14} strokeWidth={2.2} />}
                  label="Дней"
                  value={vpnInfo?.has_subscription ? `${vpnInfo?.days_left ?? 0}` : '—'}
                  accent={vpnInfo?.days_left > 7 ? 'success' : vpnInfo?.days_left > 0 ? 'warning' : null}
                />
                <VpnStat
                  icon={<Smartphone size={14} strokeWidth={2.2} />}
                  label="Устройств"
                  value={vpnInfo?.devices_max ? `${vpnInfo.devices_used || 0}/${vpnInfo.devices_max}` : '—'}
                />
                <VpnStat
                  icon={<Zap size={14} strokeWidth={2.2} />}
                  label="LTE остаток"
                  value={vpnInfo?.lte ? `${Math.round(vpnInfo.lte.remaining_gb)} ГБ` : '—'}
                />
              </div>

              <div className="mt-3 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                <ListItem
                  icon={<Gift size={18} strokeWidth={2} />}
                  title="Выдать подписку"
                  subtitle="Создать или продлить на N мес"
                  onClick={() => { setVpnSheet('grant'); setVpnInput((v) => ({ ...v, tier_id: 'standard', plan_id: '1m' })); }}
                  hideChevron
                />
                <ListItem
                  icon={<Clock size={18} strokeWidth={2} />}
                  title="Дни ± "
                  subtitle={vpnInfo?.has_subscription ? 'Добавить/убавить дни подписки' : 'Нужна активная подписка'}
                  onClick={vpnInfo?.has_subscription
                    ? () => { setVpnSheet('days'); setVpnInput((v) => ({ ...v, days: '' })); }
                    : undefined}
                  hideChevron
                />
                <ListItem
                  icon={<Zap size={18} strokeWidth={2} />}
                  title="LTE ГБ ±"
                  subtitle="Изменить запас LTE-трафика"
                  onClick={() => { setVpnSheet('gb'); setVpnInput((v) => ({ ...v, gb: '' })); }}
                  hideChevron
                />
                <ListItem
                  icon={<Smartphone size={18} strokeWidth={2} />}
                  title="Лимит устройств"
                  subtitle={vpnInfo?.has_subscription ? 'Установить новое значение (1–50)' : 'Нужна активная подписка'}
                  onClick={vpnInfo?.has_subscription
                    ? () => { setVpnSheet('devices'); setVpnInput((v) => ({ ...v, devices: String(vpnInfo?.devices_max || '') })); }
                    : undefined}
                  hideChevron
                />
              </div>
            </>
          )}

          {/* CARDS ADMIN SECTION — для super-админов */}
          {isSuper && (
            <>
              <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
                Карты · ручное управление
              </p>

              <div className="rounded-xl bg-bg-card border border-line-card p-4 grid grid-cols-3 gap-3">
                <VpnStat
                  icon={<CreditCard size={14} strokeWidth={2.2} />}
                  label="Карт"
                  value={cardsLoading ? '…' : String(cardsStats.total)}
                />
                <VpnStat
                  icon={<ShieldCheck size={14} strokeWidth={2.2} />}
                  label="Активных"
                  value={cardsLoading ? '…' : String(cardsStats.active)}
                  accent={cardsStats.active > 0 ? 'success' : null}
                />
                <VpnStat
                  icon={<Wallet size={14} strokeWidth={2.2} />}
                  label="Баланс"
                  value={cardsLoading ? '…' : formatCardsBalance(cardsStats.balanceByCcy)}
                />
              </div>

              <div className="mt-3 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                <ListItem
                  icon={<Plus size={18} strokeWidth={2} />}
                  title="Выдать карту"
                  subtitle="Выпустить новую карту с балансом"
                  onClick={() => setIssueSheet(true)}
                  hideChevron
                />
                <ListItem
                  icon={<ExternalLink size={18} strokeWidth={2} />}
                  title="Открыть в админке карт"
                  subtitle="Полное управление, история и реквизиты"
                  onClick={() => navigate(`/admin/cards?q=${encodeURIComponent(user.username || String(user.telegram_id))}`)}
                />
              </div>

              {cardsLoading ? (
                <div className="mt-3 space-y-2">
                  <Skeleton className="h-[68px] rounded-xl" />
                  <Skeleton className="h-[68px] rounded-xl" />
                </div>
              ) : cards.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {cards.map((c) => {
                    const meta = CARD_STATUS_META[c.status] || CARD_STATUS_META.active;
                    const productName = KNOWN_PRODUCT_NAMES[c.productCode] || c.productCode;
                    const canTopup = c.status === 'active' || c.status === 'frozen';
                    const canFreeze = c.status === 'active' || c.status === 'frozen';
                    const canBlock = c.status !== 'blocked' && c.status !== 'blocking' && c.status !== 'failed' && c.status !== 'expired';
                    return (
                      <div key={c.id} className="rounded-xl bg-bg-card border border-line-card p-3">
                        <div className="flex items-center gap-3">
                          <div className="shrink-0 w-9 h-9 rounded-md bg-violet/10 text-violet grid place-items-center">
                            <CreditCard size={16} strokeWidth={2} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-[13px] font-semibold text-ink truncate">
                                {productName}
                              </p>
                              <Badge tone={meta.tone}>{meta.label}</Badge>
                            </div>
                            <p className="text-[11px] text-ink-soft mt-0.5 font-mono truncate">
                              {c.panMasked || 'no PAN'} · #{c.id}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-[14px] font-bold text-ink tabular-nums">
                              {fmtCardMoney(c.balance, c.currency)}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-4 gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => { setCardTopupSheet(c); setCardTopupAmount(''); }}
                            disabled={busy || !canTopup}
                          >
                            <Plus size={13} strokeWidth={2.2} />
                            Топап
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCardFreezeToggle(c)}
                            disabled={busy || !canFreeze}
                          >
                            <Snowflake size={13} strokeWidth={2.2} />
                            {c.status === 'frozen' ? 'Разм.' : 'Замор.'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/admin/cards?card_id=${c.id}`)}
                          >
                            <ExternalLink size={13} strokeWidth={2.2} />
                            Детали
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCardBlock(c)}
                            disabled={busy || !canBlock}
                            className="text-error"
                          >
                            <ShieldOff size={13} strokeWidth={2.2} />
                            Блок
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-3 rounded-xl bg-bg-card border border-line-card py-6 text-center text-[13px] text-ink-muted">
                  У пользователя пока нет карт
                </div>
              )}
            </>
          )}

          {/* ESIM ADMIN SECTION — super-only: выдача стоит провайдеру денег */}
          {isSuper && (
            <>
          <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
            eSIM · ручное управление
          </p>

          <div className="rounded-xl bg-bg-card border border-line-card p-4 grid grid-cols-3 gap-3">
            <VpnStat
              icon={<Smartphone size={14} strokeWidth={2.2} />}
              label="Всего"
              value={esimsLoading ? '…' : String(esimsStats.total)}
            />
            <VpnStat
              icon={<ShieldCheck size={14} strokeWidth={2.2} />}
              label="Активных"
              value={esimsLoading ? '…' : String(esimsStats.active)}
              accent={esimsStats.active > 0 ? 'success' : null}
            />
            <VpnStat
              icon={<Clock size={14} strokeWidth={2.2} />}
              label="Истекли"
              value={esimsLoading ? '…' : String(esimsStats.expired)}
              accent={esimsStats.expired > 0 ? 'warning' : null}
            />
          </div>

          <div className="mt-3 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
            <ListItem
              icon={<Plus size={18} strokeWidth={2} />}
              title="Выдать eSIM"
              subtitle="Подарок: выбрать страну и тариф"
              onClick={() => navigate(`/admin/users/${user.id}/issue-esim`)}
            />
            <ListItem
              icon={<ExternalLink size={18} strokeWidth={2} />}
              title="Открыть в админке заказов"
              subtitle="Все eSIM-заказы пользователя"
              onClick={() => navigate(`/admin/orders?q=${encodeURIComponent(user.username || String(user.telegram_id))}`)}
            />
          </div>

          {esimsLoading ? (
            <div className="mt-3 space-y-2">
              <Skeleton className="h-[78px] rounded-xl" />
              <Skeleton className="h-[78px] rounded-xl" />
            </div>
          ) : esims.length > 0 ? (
            <div className="mt-3 space-y-2">
              {esims.map((o) => {
                const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending;
                const isPaidLike = o.status === 'paid' || o.status === 'completed';
                const canRetry = o.status === 'paid' && (!o.iccid || !o.esim_order_no);
                const canRefund = o.status === 'paid' || o.status === 'pending';
                const dataLabel = o.data_mb
                  ? (o.data_mb >= 1024 ? `${(o.data_mb / 1024).toFixed(0)} ГБ` : `${o.data_mb} МБ`)
                  : '—';
                return (
                  <div key={o.id} className="rounded-xl bg-bg-card border border-line-card p-3">
                    <div className="flex items-center gap-3">
                      <div className="shrink-0 w-9 h-9 rounded-md bg-violet/10 grid place-items-center overflow-hidden">
                        {o.country_code ? (
                          <img
                            src={`https://flagcdn.com/w40/${o.country_code.toLowerCase()}.png`}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Smartphone size={16} strokeWidth={2} className="text-violet" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-[13px] font-semibold text-ink truncate">
                            #{o.id} · {o.country_name || 'eSIM'}
                          </p>
                          <Badge tone={st.tone}>{st.label}</Badge>
                        </div>
                        <p className="text-[11px] text-ink-soft mt-0.5 truncate">
                          {dataLabel} · {o.duration_days || '—'} дн.
                          {o.iccid ? ` · ICCID ${String(o.iccid).slice(-6)}` : ''}
                          {isPaidLike && o.expire_at
                            ? ` · до ${formatDate(o.expire_at)}`
                            : ''}
                        </p>
                      </div>
                      {Number(o.amount) > 0 && (
                        <div className="shrink-0 text-right">
                          <p className="text-[13px] font-bold text-ink tabular-nums">
                            {Number(o.amount).toFixed(0)} ₽
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/admin/orders?id=${o.id}`)}
                      >
                        <ExternalLink size={13} strokeWidth={2.2} />
                        Детали
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEsimRetry(o)}
                        disabled={busy || !canRetry}
                      >
                        <RefreshCcw size={13} strokeWidth={2.2} />
                        Повтор
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEsimRefund(o)}
                        disabled={busy || !canRefund}
                        className="text-error"
                      >
                        <ShieldOff size={13} strokeWidth={2.2} />
                        Откат
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-3 rounded-xl bg-bg-card border border-line-card py-6 text-center text-[13px] text-ink-muted">
              У пользователя пока нет eSIM
            </div>
          )}
            </>
          )}

          {/* TABS */}
          <div className="mt-6 -mx-5 px-5 flex gap-2 overflow-x-auto no-scrollbar">
            {visibleTabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={cn(
                    'shrink-0 h-10 px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors',
                    active
                      ? 'bg-violet text-white shadow-fly-sm'
                      : 'bg-bg-card border border-line-card text-ink-muted active:bg-violet/5'
                  )}
                >
                  <Icon size={14} strokeWidth={2} />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* TAB CONTENT */}
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4"
          >
            {tab === 'overview' && (
              <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                <DetailRow label="Telegram ID">
                  <span
                    onClick={copyTgId}
                    role="button"
                    className="font-mono cursor-pointer border-b border-dashed border-current"
                  >
                    {copiedId ? '✓ Скопировано' : user.telegram_id}
                  </span>
                </DetailRow>
                <DetailRow label="Username">@{user.username || '—'}</DetailRow>
                <DetailRow label="Зарегистрирован">
                  {formatDate(user.created_at)} · {relativeDays(user.created_at)}
                </DetailRow>
                <DetailRow label="Последний заказ">
                  {user.last_order_at
                    ? `${formatDate(user.last_order_at)} · ${relativeDays(user.last_order_at)}`
                    : '—'}
                </DetailRow>
                <DetailRow label="Реф. код">
                  <span className="font-mono">{user.referral_code}</span>
                </DetailRow>
                {user.invited_by && (
                  <DetailRow label="Приглашён">
                    {user.invited_by.first_name ||
                      user.invited_by.username ||
                      user.invited_by.telegram_id}
                  </DetailRow>
                )}
              </div>
            )}

            {tab === 'services' && (
              <ServicesTab
                data={services}
                loading={servicesLoading}
                isSuper={isSuper}
                telegramId={user.telegram_id}
                onChanged={reloadServices}
              />
            )}

            {tab === 'orders' &&
              (user.recent_orders?.length > 0 ? (
                <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                  {user.recent_orders.map((o) => {
                    const st = ORDER_STATUS[o.status] || ORDER_STATUS.pending;
                    return (
                      <button
                        key={o.id}
                        onClick={() => navigate(`/admin/orders?id=${o.id}`)}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-violet/5"
                      >
                        <div className="shrink-0 w-9 h-9 rounded-md bg-violet/10 grid place-items-center overflow-hidden">
                          {o.country_code ? (
                            <img
                              src={`https://flagcdn.com/w40/${o.country_code.toLowerCase()}.png`}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-violet">
                              <ShoppingBag size={14} strokeWidth={2} />
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-semibold text-ink leading-tight truncate">
                            #{o.id} · {o.country_name || 'eSIM'}
                          </p>
                          <p className="text-[11px] text-ink-muted mt-0.5 truncate">
                            {formatDataMb(o.data_mb)}
                            {o.duration_days ? ` · ${o.duration_days} дн.` : ''} ·{' '}
                            {formatDate(o.created_at)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-[14px] font-bold text-ink">{o.amount} ₽</p>
                          <Badge tone={st.tone} className="mt-1">
                            {st.label}
                          </Badge>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl bg-bg-card border border-line-card py-10 text-center text-[14px] text-ink-muted">
                  Пользователь ещё ничего не заказывал
                </div>
              ))}

            {tab === 'transactions' &&
              (user.recent_transactions?.length > 0 ? (
                <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                  {user.recent_transactions.map((t) => {
                    const positive = Number(t.amount) >= 0;
                    const Icon =
                      t.type === 'topup'
                        ? Plus
                        : t.type === 'refund'
                          ? RefreshCcw
                          : t.type === 'referral'
                            ? Gift
                            : Minus;
                    return (
                      <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                        <div
                          className={cn(
                            'shrink-0 w-9 h-9 rounded-full grid place-items-center',
                            positive ? 'bg-success/10 text-success' : 'bg-error/10 text-error'
                          )}
                        >
                          <Icon size={16} strokeWidth={2} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-semibold text-ink leading-tight truncate">
                            {t.description || t.type}
                          </p>
                          <p className="text-[11px] text-ink-muted mt-0.5">
                            {formatDateTime(t.created_at)} · {t.status}
                          </p>
                        </div>
                        <p
                          className={cn(
                            'shrink-0 text-[14px] font-bold tabular-nums',
                            positive ? 'text-success' : 'text-error'
                          )}
                        >
                          {positive ? '+' : ''}
                          {t.amount} {t.currency}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl bg-bg-card border border-line-card py-10 text-center text-[14px] text-ink-muted">
                  Нет транзакций
                </div>
              ))}

            {tab === 'referrals' && (
              <>
                <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                  <DetailRow label="Реферальный код">
                    <span className="font-mono">{user.referral_code}</span>
                  </DetailRow>
                  <DetailRow label="Всего приглашено">{user.referrals_count}</DetailRow>
                  <DetailRow label="Бонусов получено">{user.referral_bonus_total} ₽</DetailRow>
                  {user.invited_by && (
                    <DetailRow label="Приглашён">
                      {user.invited_by.first_name ||
                        user.invited_by.username ||
                        user.invited_by.telegram_id}
                    </DetailRow>
                  )}
                </div>
                {user.referrals?.length > 0 ? (
                  <div className="mt-3 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                    {user.referrals.map((r) => {
                      // r.id может быть null — это юзер пришёл по реф-ссылке
                      // в боте, но миниапп ещё не открывал. Профиля у нас
                      // на него нет, навигация недоступна — показываем как
                      // обычную строку с пометкой.
                      const clickable = r.id != null;
                      const Wrapper = clickable ? 'button' : 'div';
                      return (
                        <Wrapper
                          key={r.telegram_id || r.id}
                          onClick={clickable ? () => navigate(`/admin/users/${r.id}`) : undefined}
                          className={`w-full flex items-center gap-3 px-4 py-3 text-left ${
                            clickable ? 'active:bg-violet/5' : ''
                          }`}
                        >
                          <Avatar
                            name={r.first_name || r.username || ''}
                            size="md"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold text-ink leading-tight truncate">
                              {r.first_name || r.username || `ID ${r.telegram_id}`}
                            </p>
                            <p className="text-[11px] text-ink-muted mt-0.5 truncate">
                              @{r.username || '—'}
                              {r.created_at ? ` · ${formatDate(r.created_at)}` : ''}
                              {!clickable && ' · не открывал miniapp'}
                            </p>
                          </div>
                          {clickable && (
                            <ChevronRight
                              size={16}
                              strokeWidth={2}
                              className="shrink-0 text-ink-soft"
                            />
                          )}
                        </Wrapper>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl bg-bg-card border border-line-card py-10 text-center text-[14px] text-ink-muted">
                    Никого не пригласил
                  </div>
                )}
              </>
            )}

            {tab === 'rate' && <UserRateTab userId={user.id} />}

            {tab === 'notes' && (
              <>
                <textarea
                  className="w-full rounded-xl bg-bg-card border border-line-card p-4 text-[14px] text-ink placeholder:text-ink-soft outline-none focus-visible:border-violet focus-visible:ring-4 focus-visible:ring-violet/20 resize-y min-h-[140px]"
                  placeholder="Заметки видят только админы..."
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    setNotesDirty(true);
                  }}
                  rows={8}
                />
                <div className="mt-3">
                  <Button
                    variant="primary"
                    size="md"
                    block
                    onClick={handleNotesSave}
                    disabled={busy || !notesDirty}
                  >
                    <Save size={16} strokeWidth={2} />
                    {notesDirty ? 'Сохранить' : 'Сохранено'}
                  </Button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      </Screen>

      {/* Balance Sheet */}
      <Sheet open={!!balanceSheet} onClose={() => setBalanceSheet(null)}>
        <div className="pt-2">
          <h2 className="text-[20px] font-bold text-ink tracking-tight">
            {balanceSheet?.sign > 0 ? 'Начислить ' : 'Списать '}
            {balanceSheet?.kind === 'referral' ? 'реф-баланс' : 'баланс'}
          </h2>
          <p className="mt-1 text-[13px] text-ink-muted">
            Текущий{balanceSheet?.kind === 'referral' ? ' реф-баланс' : ' баланс'}:{' '}
            <span className="text-ink font-semibold">
              {(balanceSheet?.kind === 'referral' ? (user.referral_balance ?? 0) : user.balance)} ₽
            </span>
          </p>
          <div className="mt-4 space-y-2">
            <Input
              iconLeft={<Wallet size={17} />}
              type="number"
              placeholder="Сумма (₽)"
              value={balanceAmount}
              onChange={(e) => setBalanceAmount(e.target.value)}
              autoFocus
            />
            <Input
              placeholder="Причина (необязательно)"
              value={balanceReason}
              onChange={(e) => setBalanceReason(e.target.value)}
            />
          </div>
          <div className="mt-5 flex gap-2">
            <Button variant="ghost" size="md" block onClick={() => setBalanceSheet(null)}>
              Отмена
            </Button>
            <Button
              variant={balanceSheet?.sign > 0 ? 'primary' : 'danger'}
              size="md"
              block
              onClick={confirmBalance}
              disabled={busy}
            >
              {balanceSheet?.sign > 0 ? 'Начислить' : 'Списать'}
            </Button>
          </div>
        </div>
      </Sheet>

      {/* Message Sheet */}
      <Sheet open={messageSheet} onClose={() => setMessageSheet(false)}>
        <div className="pt-2">
          <h2 className="text-[20px] font-bold text-ink tracking-tight">
            Сообщение пользователю
          </h2>
          <p className="mt-1 text-[13px] text-ink-muted">Будет отправлено в Telegram</p>
          <textarea
            className="mt-4 w-full rounded-xl bg-bg-card border border-line-card p-4 text-[14px] text-ink placeholder:text-ink-soft outline-none focus-visible:border-violet focus-visible:ring-4 focus-visible:ring-violet/20 resize-y min-h-[120px]"
            placeholder="Текст сообщения..."
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            autoFocus
          />
          <div className="mt-4 flex gap-2">
            <Button variant="ghost" size="md" block onClick={() => setMessageSheet(false)}>
              Отмена
            </Button>
            <Button
              variant="primary"
              size="md"
              block
              onClick={confirmMessage}
              disabled={busy || !messageText.trim()}
            >
              Отправить
            </Button>
          </div>
        </div>
      </Sheet>

      {/* Block Sheet */}
      <Sheet open={blockSheet} onClose={() => setBlockSheet(false)}>
        <div className="pt-2">
          <h2 className="text-[20px] font-bold text-ink tracking-tight">
            Заблокировать пользователя
          </h2>
          <p className="mt-1 text-[13px] text-ink-muted">
            Доступ к сервису будет ограничен
          </p>
          <div className="mt-4">
            <Input
              placeholder="Причина блокировки"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              autoFocus
            />
          </div>
          <div className="mt-5 flex gap-2">
            <Button variant="ghost" size="md" block onClick={() => setBlockSheet(false)}>
              Отмена
            </Button>
            <Button variant="danger" size="md" block onClick={confirmBlock} disabled={busy}>
              Заблокировать
            </Button>
          </div>
        </div>
      </Sheet>

      {/* VPN admin sheet — общий, контент по vpnSheet */}
      <Sheet open={!!vpnSheet} onClose={closeVpnSheet}>
        {vpnSheet === 'grant' && (
          <div>
            <h3 className="text-[18px] font-bold text-ink">Выдать подписку</h3>
            <p className="text-[12px] text-ink-muted mt-0.5">
              {vpnInfo?.has_subscription
                ? 'У юзера уже есть подписка — добавим выбранный срок к текущему.'
                : 'Создадим новую подписку на выбранный тариф и срок.'}
            </p>

            <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Тариф</p>
            <div className="flex gap-1 p-1 rounded-xl bg-bg-card">
              {VPN_TIERS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setVpnInput((v) => ({ ...v, tier_id: t.id }))}
                  className={cn(
                    'flex-1 h-9 rounded-xl text-[12px] font-semibold transition',
                    vpnInput.tier_id === t.id ? 'bg-violet text-white' : 'text-ink-muted',
                  )}
                >
                  {t.short}
                </button>
              ))}
            </div>

            <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Срок</p>
            <div className="grid grid-cols-4 gap-2">
              {['1m', '3m', '6m', '12m'].map((pid) => (
                <button
                  key={pid}
                  onClick={() => setVpnInput((v) => ({ ...v, plan_id: pid }))}
                  className={cn(
                    'h-10 rounded-xl border text-[13px] font-bold',
                    vpnInput.plan_id === pid
                      ? 'bg-violet text-white border-violet'
                      : 'bg-bg-card text-ink border-line-card',
                  )}
                >
                  {pid.replace('m', ' мес')}
                </button>
              ))}
            </div>

            <Button onClick={handleVpnGrant} disabled={busy} className="w-full mt-4">
              {busy ? 'Выдаём…' : 'Выдать'}
            </Button>
          </div>
        )}

        {vpnSheet === 'days' && (
          <div>
            <h3 className="text-[18px] font-bold text-ink">Изменить дни</h3>
            <p className="text-[12px] text-ink-muted mt-0.5">
              Сейчас осталось: <b className="text-ink">{vpnInfo?.days_left ?? 0} дн.</b>
            </p>
            <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Сколько дней</p>
            <Input
              type="number"
              inputMode="numeric"
              autoFocus
              value={vpnInput.days}
              onChange={(e) => setVpnInput((v) => ({ ...v, days: e.target.value }))}
              placeholder="например 30"
            />
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="ghost" onClick={() => handleVpnDays(-1)} disabled={busy || !vpnInput.days}>
                <Minus size={14} strokeWidth={2.4} className="mr-1" />
                Убавить
              </Button>
              <Button onClick={() => handleVpnDays(1)} disabled={busy || !vpnInput.days}>
                <Plus size={14} strokeWidth={2.4} className="mr-1" />
                Добавить
              </Button>
            </div>
          </div>
        )}

        {vpnSheet === 'gb' && (
          <div>
            <h3 className="text-[18px] font-bold text-ink">Изменить LTE</h3>
            <p className="text-[12px] text-ink-muted mt-0.5">
              Сейчас остаток: <b className="text-ink">{vpnInfo?.lte ? `${Math.round(vpnInfo.lte.remaining_gb)} ГБ` : '—'}</b>
            </p>
            <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Сколько ГБ</p>
            <Input
              type="number"
              inputMode="numeric"
              autoFocus
              value={vpnInput.gb}
              onChange={(e) => setVpnInput((v) => ({ ...v, gb: e.target.value }))}
              placeholder="например 50"
            />
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="ghost" onClick={() => handleVpnGb(-1)} disabled={busy || !vpnInput.gb}>
                <Minus size={14} strokeWidth={2.4} className="mr-1" />
                Убавить
              </Button>
              <Button onClick={() => handleVpnGb(1)} disabled={busy || !vpnInput.gb}>
                <Plus size={14} strokeWidth={2.4} className="mr-1" />
                Добавить
              </Button>
            </div>
          </div>
        )}

        {vpnSheet === 'devices' && (
          <div>
            <h3 className="text-[18px] font-bold text-ink">Лимит устройств</h3>
            <p className="text-[12px] text-ink-muted mt-0.5">
              Сейчас: <b className="text-ink">{vpnInfo?.devices_max ?? '—'}</b> (используется {vpnInfo?.devices_used ?? 0})
            </p>
            <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Новое значение (1–50)</p>
            <Input
              type="number"
              inputMode="numeric"
              autoFocus
              value={vpnInput.devices}
              onChange={(e) => setVpnInput((v) => ({ ...v, devices: e.target.value }))}
              placeholder="например 5"
            />
            <Button onClick={handleVpnDevices} disabled={busy || !vpnInput.devices} className="w-full mt-4">
              {busy ? 'Сохраняем…' : 'Сохранить'}
            </Button>
          </div>
        )}
      </Sheet>

      {/* Card topup sheet */}
      <Sheet open={!!cardTopupSheet} onClose={() => { if (!busy) { setCardTopupSheet(null); setCardTopupAmount(''); } }}>
        {cardTopupSheet && (
          <div>
            <h3 className="text-[18px] font-bold text-ink">Пополнить карту</h3>
            <p className="text-[12px] text-ink-muted mt-0.5">
              #{cardTopupSheet.id} · {KNOWN_PRODUCT_NAMES[cardTopupSheet.productCode] || cardTopupSheet.productCode}
              {' · '}
              баланс <b className="text-ink">{fmtCardMoney(cardTopupSheet.balance, cardTopupSheet.currency)}</b>
            </p>
            <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
              Сумма ({cardTopupSheet.currency || 'USD'})
            </p>
            <Input
              type="number"
              inputMode="decimal"
              autoFocus
              value={cardTopupAmount}
              onChange={(e) => setCardTopupAmount(e.target.value)}
              placeholder="например 100"
            />
            <div className="mt-4 flex gap-2">
              <Button variant="ghost" size="md" block onClick={() => { setCardTopupSheet(null); setCardTopupAmount(''); }}>
                Отмена
              </Button>
              <Button size="md" block onClick={handleCardTopupConfirm} disabled={busy || !cardTopupAmount}>
                {busy ? 'Пополняем…' : 'Пополнить'}
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      {/* Issue card sheet */}
      <Sheet open={issueSheet} onClose={closeIssueSheet}>
        <div>
          <h3 className="text-[18px] font-bold text-ink">Выпустить карту</h3>
          <p className="text-[12px] text-ink-muted mt-0.5">
            Карта будет выпущена на этого пользователя
          </p>

          <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Продукт</p>
          {cardsCatalog.length === 0 ? (
            <div className="rounded-xl bg-bg-card border border-line-card py-3 px-3 text-[13px] text-ink-muted">
              Загрузка каталога…
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2">
              {cardsCatalog.map((p) => {
                const active = issueInput.productCode === p.productCode;
                const name = KNOWN_PRODUCT_NAMES[p.productCode] || p.productCode;
                return (
                  <button
                    key={p.productCode}
                    type="button"
                    onClick={() => setIssueInput((v) => ({ ...v, productCode: p.productCode }))}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-left transition-colors',
                      active
                        ? 'bg-violet/10 border-violet'
                        : 'bg-bg-card border-line-card active:bg-violet/5',
                    )}
                  >
                    <p className="text-[13px] font-semibold text-ink">{name}</p>
                    <p className="text-[11px] text-ink-soft mt-0.5">
                      {p.productCode} · {p.currency} · min {p.issueMinAmount}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
            Сумма пополнения
          </p>
          <Input
            type="number"
            inputMode="decimal"
            value={issueInput.amount}
            onChange={(e) => setIssueInput((v) => ({ ...v, amount: e.target.value }))}
            placeholder="например 50"
          />

          <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
            Email (необязательно)
          </p>
          <Input
            type="email"
            value={issueInput.email}
            onChange={(e) => setIssueInput((v) => ({ ...v, email: e.target.value }))}
            placeholder="user@example.com"
          />

          <label className={cn(
            'mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 cursor-pointer',
            issueInput.bypassKyc ? 'bg-warning/10' : 'bg-bg-card border border-line-card',
          )}>
            <input
              type="checkbox"
              checked={issueInput.bypassKyc}
              onChange={(e) => setIssueInput((v) => ({ ...v, bypassKyc: e.target.checked }))}
            />
            <span className="text-[13px] font-semibold text-ink flex-1">
              Пропустить KYC
            </span>
          </label>

          <div className="mt-4 flex gap-2">
            <Button variant="ghost" size="md" block onClick={closeIssueSheet}>
              Отмена
            </Button>
            <Button
              size="md"
              block
              onClick={handleIssueCard}
              disabled={busy || !issueInput.productCode || !issueInput.amount}
            >
              {busy ? 'Выпускаем…' : 'Выпустить'}
            </Button>
          </div>
        </div>
      </Sheet>

    </>
  );
}

function VpnStat({ icon, label, value, accent }) {
  const color =
    accent === 'success' ? 'text-success'
    : accent === 'warning' ? 'text-warning'
    : accent === 'error' ? 'text-error'
    : 'text-ink';
  return (
    <div>
      <div className="flex items-center gap-1 text-ink-soft">
        <span className="text-violet">{icon}</span>
        <p className="text-[10px] uppercase tracking-wide font-semibold">{label}</p>
      </div>
      <p className={cn('mt-1 text-[16px] font-bold tabular-nums leading-tight', color)}>{value}</p>
    </div>
  );
}

// ── Антистресс ───────────────────────────────────────────────────────────
// Чисто визуальная кнопка-щелкунчик. На каждый тап: scale-pulse, мини
// haptic, разлёт эмодзи-частиц в случайные стороны и счётчик количества
// «отправлений». Бэка не дёргает.
const POSHEL_EMOJI = ['🖕', '💢', '🚀', '👋', '🤙', '😤', '👊', '💢', '🖕', '🚀'];

function PoshelButton() {
  const [count, setCount] = React.useState(0);
  const [particles, setParticles] = React.useState([]);
  const idRef = React.useRef(0);

  const handleTap = () => {
    try { tg.hapticImpact('heavy'); } catch (_) {}
    setCount((c) => c + 1);
    // Спавним 6-8 эмодзи в случайных направлениях
    const n = 6 + Math.floor(Math.random() * 3);
    const batch = Array.from({ length: n }).map(() => {
      const id = ++idRef.current;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2; // вверх ± широкий конус
      const distance = 80 + Math.random() * 60;
      return {
        id,
        emoji: POSHEL_EMOJI[Math.floor(Math.random() * POSHEL_EMOJI.length)],
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
        rotate: (Math.random() - 0.5) * 540,
      };
    });
    setParticles((p) => [...p, ...batch]);
    // Чистим частицы через 1с
    setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setParticles((p) => p.filter((x) => !ids.has(x.id)));
    }, 1000);
  };

  return (
    <div className="mt-3.5 relative grid place-items-center">
      <motion.button
        onClick={handleTap}
        whileTap={{ scale: 0.94 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 600, damping: 18 }}
        className="relative inline-flex items-center gap-2 px-4 h-10 rounded-full text-[13px] font-bold text-white select-none active:shadow-inner"
        style={{
          background: 'linear-gradient(135deg, #FF5252 0%, #B91C1C 50%, #6B1313 100%)',
          boxShadow: '0 6px 18px -4px rgba(220,38,38,0.45), inset 0 1px 0 rgba(255,255,255,0.35)',
        }}
      >
        <span className="text-[15px] leading-none">🖕</span>
        <span className="tracking-wide">Послать нахер</span>
        {count > 0 && (
          <motion.span
            key={count}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="ml-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-white/25 text-[11px] font-extrabold tabular-nums"
          >
            ×{count}
          </motion.span>
        )}
      </motion.button>

      {/* Разлетающиеся эмодзи-частицы */}
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <AnimatePresence>
          {particles.map((p) => (
            <motion.span
              key={p.id}
              initial={{ x: 0, y: 0, opacity: 1, scale: 0.6, rotate: 0 }}
              animate={{ x: p.dx, y: p.dy, opacity: 0, scale: 1.2, rotate: p.rotate }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
              className="absolute text-[20px] leading-none select-none"
              style={{ willChange: 'transform' }}
            >
              {p.emoji}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ── Кастомные курсы для юзера ──────────────────────────────────────────
const RATE_PRODUCT_ICON = {
  'P00PD20251024007073': CreditCard,
  'S00E0W00009':         Plane,
  'S00SV000023':         Gamepad2,
};

function UserRateTab({ userId }) {
  const [data, setData] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [saved, setSaved] = React.useState(false);
  // products: { [code]: { mode: 'inherit'|'fixed', fixed: string } }
  const [products, setProducts] = React.useState({});

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await adminUserTopupRateGet(userId);
      setData(r);
      const pp = {};
      (r.products || []).forEach((p) => {
        if (p.rate_override != null) {
          pp[p.product_code] = { mode: 'fixed', fixed: String(p.rate_override) };
        } else if (p.markup_override != null) {
          pp[p.product_code] = { mode: 'fixed', fixed: p.effective_rate.toFixed(2) };
        } else {
          pp[p.product_code] = { mode: 'inherit', fixed: '' };
        }
      });
      setProducts(pp);
    } catch (e) {
      setError(e?.message || 'Не удалось загрузить');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  React.useEffect(() => { load(); }, [load]);

  const setMode = (code, mode) => {
    setProducts((p) => ({
      ...p,
      [code]: { mode, fixed: mode === 'fixed' ? (p[code]?.fixed || '') : '' },
    }));
    setSaved(false);
  };
  const setFixed = (code, v) => {
    setProducts((p) => ({
      ...p,
      [code]: { ...(p[code] || { mode: 'fixed' }), mode: 'fixed', fixed: v },
    }));
    setSaved(false);
  };

  const parsePos = (s) => {
    const t = (s || '').replace(',', '.').trim();
    if (!t) return null;
    const n = parseFloat(t);
    if (!Number.isFinite(n) || n <= 0) throw new Error('Введите положительное число');
    return n;
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const per_product = {};
      for (const [code, v] of Object.entries(products)) {
        if (v.mode === 'fixed') {
          const r = parsePos(v.fixed);
          if (r != null) per_product[code] = { rate_override: r, markup_override: null };
        }
      }
      await adminUserTopupRateSet(userId, { per_product });
      try { tg.hapticImpact('light'); } catch (_) {}
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
      await load();
    } catch (e) {
      setError(e?.message || 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-24 rounded-2xl bg-bg-card animate-pulse" />
        <div className="h-32 rounded-xl bg-bg-card animate-pulse" />
        <div className="h-32 rounded-xl bg-bg-card animate-pulse" />
      </div>
    );
  }

  const hasAnyCustom = Object.values(products).some((v) => v.mode === 'fixed');

  return (
    <>
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="rounded-2xl p-4 text-white relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #7C5FFF 0%, #4B2BD6 100%)',
          boxShadow: '0 12px 32px -8px rgba(109,75,255,0.4)',
        }}
      >
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/15 blur-2xl pointer-events-none" />
        <p className="text-[11px] font-bold uppercase tracking-wider text-white/75">
          Персональный курс
        </p>
        <p className="mt-1.5 text-[14px] text-white/90 leading-snug">
          {hasAnyCustom
            ? 'Для этого юзера действует свой курс на отмеченные карты ниже.'
            : 'Сейчас юзер платит по общему курсу. Можно дать ему скидку (или наценку) ниже.'}
        </p>
        <div className="mt-2.5 flex items-center gap-2 text-[11px] text-white/75">
          <Landmark size={12} strokeWidth={2.4} />
          ЦБ сейчас: <span className="font-semibold tabular-nums">{Number(data?.cbr_rate ?? 0).toFixed(2)} ₽</span>
        </div>
      </motion.div>

      {/* Per-product */}
      <p className="mt-5 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
        Курсы по картам
      </p>
      <div className="mt-2 space-y-3">
        {(data?.products || []).map((p) => {
          const Icon = RATE_PRODUCT_ICON[p.product_code] || CreditCard;
          const state = products[p.product_code] || { mode: 'inherit', fixed: '' };
          const isCustom = state.mode === 'fixed';
          return (
            <div
              key={p.product_code}
              className="rounded-xl bg-bg-card border border-line-card overflow-hidden"
            >
              <div className="p-4 flex items-start gap-3">
                <span className={cn(
                  'shrink-0 grid place-items-center w-10 h-10 rounded-xl',
                  isCustom ? 'bg-violet text-white' : 'bg-violet/10 text-violet',
                )}>
                  <Icon size={18} strokeWidth={2.2} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-bold text-ink leading-tight">{p.name}</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {isCustom
                      ? <>Свой курс <span className="font-semibold tabular-nums text-violet">{state.fixed ? `${parseFloat(state.fixed.replace(',', '.')).toFixed(2)} ₽` : '—'}</span> · обычно {Number(p.base_rate).toFixed(2)} ₽</>
                      : <>Платит {Number(p.base_rate).toFixed(2)} ₽ за $</>}
                  </p>
                </div>
                <button
                  role="switch"
                  aria-checked={isCustom}
                  onClick={() => setMode(p.product_code, isCustom ? 'inherit' : 'fixed')}
                  className={cn(
                    'shrink-0 relative w-11 h-6 rounded-full transition-colors',
                    isCustom ? 'bg-violet' : 'bg-bg-elev border border-line-card',
                  )}
                >
                  <span className={cn(
                    'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform',
                    isCustom ? 'translate-x-5 left-0.5' : 'left-0.5',
                  )} />
                </button>
              </div>
              {isCustom && (
                <div className="px-4 pb-4">
                  <p className="text-[11px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5">
                    Сколько ₽ за каждый $
                  </p>
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder={`например, ${Number(p.base_rate * 0.9).toFixed(2)}`}
                    value={state.fixed}
                    onChange={(e) => setFixed(p.product_code, e.target.value)}
                    disabled={saving}
                    autoFocus
                  />
                  {state.fixed && parsePosSafe(state.fixed) != null && (
                    <p className="mt-2 flex items-start gap-1.5 text-[11px] text-ink-muted leading-snug">
                      <Info size={11} strokeWidth={2.4} className="shrink-0 mt-0.5 text-violet" />
                      Юзер пополняет $10 → списываем {(parsePosSafe(state.fixed) * 10).toFixed(2)} ₽.
                      Обычно списали бы {(p.base_rate * 10).toFixed(2)} ₽
                      {parsePosSafe(state.fixed) < p.base_rate
                        ? <> (юзер сэкономит {((p.base_rate - parsePosSafe(state.fixed)) * 10).toFixed(2)} ₽)</>
                        : parsePosSafe(state.fixed) > p.base_rate
                          ? <> (юзер переплатит {((parsePosSafe(state.fixed) - p.base_rate) * 10).toFixed(2)} ₽)</>
                          : null}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="mt-4 rounded-xl bg-error/10 border border-error/30 p-3">
          <p className="text-[12px] text-error font-medium leading-snug">{error}</p>
        </div>
      )}

      <Button block onClick={save} disabled={saving} loading={saving} className="mt-5">
        {saved ? <><Check size={14} strokeWidth={2.6} /> Сохранено</> : 'Сохранить'}
      </Button>
    </>
  );
}

function parsePosSafe(s) {
  const t = (s || '').replace(',', '.').trim();
  if (!t) return null;
  const n = parseFloat(t);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function StatTile({ label, value, accent }) {
  const color =
    accent === 'success'
      ? 'text-success'
      : accent === 'warning'
        ? 'text-warning'
        : accent === 'error'
          ? 'text-error'
          : 'text-ink';
  return (
    <div className="rounded-xl bg-bg-card border border-line-card p-3 text-center">
      <p className="text-[10px] uppercase tracking-wide text-ink-soft font-semibold">
        {label}
      </p>
      <p className={cn('mt-1 text-[16px] font-extrabold tabular-nums leading-tight', color)}>
        {value}
      </p>
    </div>
  );
}

function DetailRow({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <span className="text-[13px] text-ink-muted shrink-0">{label}</span>
      <span className="text-[13px] font-semibold text-ink text-right truncate">{children}</span>
    </div>
  );
}

function fmtRubShort(v) {
  if (v == null) return '—';
  const n = Number(v);
  if (Number.isNaN(n)) return '—';
  return n.toLocaleString('ru-RU', { maximumFractionDigits: 0 }) + ' ₽';
}

function ServicesTab({ data, loading, isSuper, telegramId, onChanged }) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[72px] rounded-xl" />
        ))}
      </div>
    );
  }
  if (!data) {
    return (
      <div className="rounded-xl bg-bg-card border border-line-card py-10 text-center text-[14px] text-ink-muted">
        Не удалось загрузить активность
      </div>
    );
  }

  const services = data.services || [];
  const vpn = data.vpn || {};
  const esim = data.esim || {};
  const subscription = vpn.subscription;
  const payments = vpn.payments || [];
  const topCountries = esim.top_countries || [];

  return (
    <div className="space-y-4">
      {/* Сводка по сервисам */}
      <div className="grid grid-cols-2 gap-2">
        {services.map((s) => {
          const Icon = SERVICE_ICON_MAP[s.icon] || Shield;
          const tone = SERVICE_TONE_MAP[s.key] || SERVICE_TONE_MAP.esim;
          return (
            <div key={s.key} className="rounded-xl bg-bg-card border border-line-card p-3">
              <div className="flex items-center gap-2">
                <span className={cn('shrink-0 w-7 h-7 rounded-lg grid place-items-center', tone.bg, tone.text)}>
                  <Icon size={14} strokeWidth={2.2} />
                </span>
                <p className="text-[12px] font-semibold text-ink truncate">{s.label}</p>
                {s.active && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-success" />
                )}
              </div>
              <p className="mt-2 text-[16px] font-bold text-ink tabular-nums leading-none">
                {isSuper && s.revenue != null ? fmtRubShort(s.revenue) : `${s.count} оп.`}
              </p>
              {isSuper && s.revenue != null && (
                <p className="mt-1 text-[10.5px] text-ink-muted">
                  {s.count} {pluralizeUserDetail(s.count, ['операция', 'операции', 'операций'])}
                  {s.last_at ? ` · ${formatDate(s.last_at)}` : ''}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {isSuper && data.total_spent_all_services != null && (
        <div className="rounded-xl bg-violet/5 border border-violet/20 px-4 py-3 flex items-center justify-between">
          <span className="text-[13px] text-ink font-semibold">Всего по всем сервисам</span>
          <span className="text-[16px] font-bold text-violet tabular-nums">
            {fmtRubShort(data.total_spent_all_services)}
          </span>
        </div>
      )}

      {/* VPN подписка */}
      <div>
        <p className="ml-2 text-[11px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
          VPN-подписка
        </p>
        <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
          {subscription ? (
            <>
              <DetailRow label="Статус">
                <Badge tone={subscription.active ? 'success' : 'neutral'}>
                  {subscription.active ? 'Активна' : 'Неактивна'}
                </Badge>
              </DetailRow>
              <DetailRow label="Истекает">
                {subscription.expires_at ? formatDateTime(subscription.expires_at) : '—'}
              </DetailRow>
              {subscription.username && (
                <DetailRow label="Remnawave">
                  <span className="font-mono text-[12px]">{subscription.username}</span>
                </DetailRow>
              )}
              {subscription.created_at && (
                <DetailRow label="Создана">
                  {formatDate(subscription.created_at)}
                </DetailRow>
              )}
              {isSuper && vpn.flybot_balance != null && (
                <DetailRow label="Баланс кошелька">
                  <span className="text-success">{fmtRubShort(vpn.flybot_balance)}</span>
                </DetailRow>
              )}
              {vpn.auto_renewal != null && (
                <DetailRow label="Автопродление">
                  <Badge tone={vpn.auto_renewal ? 'success' : 'neutral'}>
                    {vpn.auto_renewal ? 'Вкл' : 'Выкл'}
                  </Badge>
                </DetailRow>
              )}
              <DetailRow label="Триал">
                <Badge tone={vpn.trial_used ? 'violet' : 'neutral'}>
                  {vpn.trial_used ? 'Использован' : 'Не использован'}
                </Badge>
              </DetailRow>
            </>
          ) : (
            <div className="px-4 py-6 text-center text-[13px] text-ink-muted">
              VPN-подписка не оформлена
            </div>
          )}
        </div>
      </div>

      {/* Admin actions: grant subscription / extend days / grant traffic — super only */}
      {isSuper && telegramId != null && (
        <VpnAdminActions
          telegramId={telegramId}
          hasSubscription={!!subscription}
          isWhitelisted={!!vpn.is_whitelisted}
          trialUsed={!!vpn.trial_used}
          onChanged={onChanged}
        />
      )}

      {/* eSIM по странам */}
      {topCountries.length > 0 && (
        <div>
          <p className="ml-2 text-[11px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
            eSIM по странам
          </p>
          <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
            {topCountries.map((c) => (
              <div key={c.code} className="flex items-center gap-3 px-4 py-3">
                {c.code ? (
                  <img
                    src={`https://flagcdn.com/w40/${c.code.toLowerCase()}.png`}
                    alt=""
                    loading="lazy"
                    className="w-7 h-5 rounded object-cover shrink-0"
                  />
                ) : (
                  <span className="w-7 h-5 rounded bg-violet/10 grid place-items-center text-[10px] shrink-0">🌐</span>
                )}
                <p className="flex-1 text-[13px] font-semibold text-ink truncate">{c.name}</p>
                <p className="text-[12px] text-ink-muted shrink-0">
                  {c.orders} {pluralizeUserDetail(c.orders, ['заказ', 'заказа', 'заказов'])}
                </p>
                {isSuper && (
                  <p className="text-[13px] font-bold text-ink tabular-nums shrink-0 min-w-[60px] text-right">
                    {fmtRubShort(c.revenue)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VPN/LTE/Topup платежи */}
      {isSuper && payments.length > 0 && (
        <div>
          <p className="ml-2 text-[11px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
            История платежей (VPN/LTE/Пополнения)
          </p>
          <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
            {payments.map((p) => {
              const tone = SERVICE_TONE_MAP[p.service] || SERVICE_TONE_MAP.esim;
              return (
                <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                  <span className={cn('shrink-0 w-8 h-8 rounded-lg grid place-items-center', tone.bg, tone.text)}>
                    <Wallet size={14} strokeWidth={2.2} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-ink leading-tight truncate">
                      {methodLabel(p.method)}
                    </p>
                    <p className="text-[11px] text-ink-muted mt-0.5 flex items-center gap-1">
                      <Clock size={10} strokeWidth={2.2} />
                      {p.date ? formatDateTime(p.date.replace(' ', 'T') + 'Z') : '—'}
                    </p>
                  </div>
                  <p className="shrink-0 text-[13px] font-bold text-ink tabular-nums">
                    {fmtRubShort(p.amount)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Реф. система VPN (отличается от eSIM-рефов) */}
      {isSuper && (vpn.referral_earned > 0 || (vpn.payouts || []).length > 0) && (
        <div>
          <p className="ml-2 text-[11px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
            Реф. программа (бот/VPN)
          </p>
          <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
            <DetailRow label="Заработал бонусов">
              <span className="text-success">{fmtRubShort(vpn.referral_earned)}</span>
            </DetailRow>
            <DetailRow label="Приглашено в боте">
              {vpn.referral_count || 0}
            </DetailRow>
            {(vpn.payouts || []).slice(0, 5).map((po) => (
              <DetailRow key={po.id} label={`Заявка #${po.id} · ${po.status}`}>
                {fmtRubShort(po.amount)}
              </DetailRow>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const VPN_PLAN_OPTIONS = [
  { id: '1m',  label: '1 месяц' },
  { id: '3m',  label: '3 месяца' },
  { id: '6m',  label: '6 месяцев' },
  { id: '12m', label: '12 месяцев' },
];

function VpnAdminActions({ telegramId, hasSubscription, isWhitelisted, trialUsed, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(null); // 'grant' | 'days' | 'traffic' | null
  const [grantTier, setGrantTier] = useState(VPN_TIERS[0]?.id || 'standard');
  const [grantPlan, setGrantPlan] = useState('1m');
  const [days, setDays] = useState('');
  const [gb, setGb] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const run = async (fn) => {
    setBusy(true);
    setErrorMsg('');
    try {
      await fn();
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
      setOpen(null);
      setDays('');
      setGb('');
      if (onChanged) await onChanged();
    } catch (e) {
      setErrorMsg(e?.message || 'Ошибка');
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('error');
    } finally {
      setBusy(false);
    }
  };

  const doGrant = () =>
    run(() => vpnAdminGrantSubscription({
      telegram_id: telegramId,
      tier_id: grantTier,
      plan_id: grantPlan,
    }));

  const doExtend = () => {
    const n = parseInt(days, 10);
    if (!n) {
      setErrorMsg('Введите число дней (можно отрицательное)');
      return;
    }
    return run(() => vpnAdminExtendDays({ telegram_id: telegramId, days: n }));
  };

  const doTraffic = () => {
    const n = parseInt(gb, 10);
    if (!n) {
      setErrorMsg('Введите ГБ (можно отрицательное)');
      return;
    }
    return run(() => vpnAdminGrantTraffic({ telegram_id: telegramId, gb: n }));
  };

  return (
    <div>
      <p className="ml-2 text-[11px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        Действия (admin)
      </p>
      <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden">
        <div className="grid grid-cols-3 gap-1 p-1">
          <AdminActionTab active={open === 'grant'} onClick={() => { setErrorMsg(''); setOpen(open === 'grant' ? null : 'grant'); }}>
            Выдать
          </AdminActionTab>
          <AdminActionTab active={open === 'days'} onClick={() => { setErrorMsg(''); setOpen(open === 'days' ? null : 'days'); }}>
            ± Дни
          </AdminActionTab>
          <AdminActionTab active={open === 'traffic'} onClick={() => { setErrorMsg(''); setOpen(open === 'traffic' ? null : 'traffic'); }}>
            ± ГБ
          </AdminActionTab>
        </div>

        {open === 'grant' && (
          <div className="px-4 py-3 border-t border-line-card space-y-3">
            <div>
              <p className="text-[11px] text-ink-soft uppercase tracking-wider mb-1.5">Тариф</p>
              <div className="grid grid-cols-3 gap-1.5">
                {VPN_TIERS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setGrantTier(t.id)}
                    className={cn(
                      'h-9 rounded-lg text-[12px] font-semibold transition-colors',
                      grantTier === t.id ? 'bg-violet text-white' : 'bg-bg-elev text-ink-muted',
                    )}
                  >
                    {t.short || t.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] text-ink-soft uppercase tracking-wider mb-1.5">Срок</p>
              <div className="grid grid-cols-4 gap-1.5">
                {VPN_PLAN_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setGrantPlan(p.id)}
                    className={cn(
                      'h-9 rounded-lg text-[12px] font-semibold transition-colors',
                      grantPlan === p.id ? 'bg-violet text-white' : 'bg-bg-elev text-ink-muted',
                    )}
                  >
                    {p.id}
                  </button>
                ))}
              </div>
            </div>
            <Button onClick={doGrant} disabled={busy} className="w-full">
              {busy ? 'Выдаём…' : (hasSubscription ? 'Перевыдать подписку' : 'Выдать подписку')}
            </Button>
          </div>
        )}

        {open === 'days' && (
          <div className="px-4 py-3 border-t border-line-card space-y-3">
            <p className="text-[12px] text-ink-muted leading-snug">
              Добавит или вычтет дни у активной подписки. Минус — для отмены/штрафа.
            </p>
            <Input
              type="number"
              placeholder="Например 7 или -3"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              inputMode="numeric"
            />
            <Button onClick={doExtend} disabled={busy || !hasSubscription} className="w-full">
              {busy ? 'Применяем…' : hasSubscription ? 'Применить' : 'Нет подписки'}
            </Button>
          </div>
        )}

        {open === 'traffic' && (
          <div className="px-4 py-3 border-t border-line-card space-y-3">
            <p className="text-[12px] text-ink-muted leading-snug">
              Добавит / вычтет ГБ к лимиту LTE (WL-подписка в Remnawave).
            </p>
            <Input
              type="number"
              placeholder="Например 10 или -5"
              value={gb}
              onChange={(e) => setGb(e.target.value)}
              inputMode="numeric"
            />
            <Button onClick={doTraffic} disabled={busy} className="w-full">
              {busy ? 'Применяем…' : 'Применить'}
            </Button>
          </div>
        )}

        {errorMsg && (
          <p className="px-4 py-2 text-[12px] text-error border-t border-line-card">{errorMsg}</p>
        )}
      </div>

      {/* Whitelist + reset-trial — quick toggles */}
      <div className="mt-2 rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
        <div className="px-4 py-3 flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-ink">VIP-whitelist</p>
            <p className="text-[11px] text-ink-muted leading-snug">
              Реф-программа без ограничений (бот: /add_whitelist).
            </p>
          </div>
          <Button
            variant={isWhitelisted ? 'danger' : 'primary'}
            disabled={busy}
            onClick={() => run(() => vpnAdminSetWhitelist({ telegram_id: telegramId, enabled: !isWhitelisted }))}
          >
            {isWhitelisted ? 'Убрать' : 'Добавить'}
          </Button>
        </div>
        <div className="px-4 py-3 flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-ink">Сбросить триал</p>
            <p className="text-[11px] text-ink-muted leading-snug">
              {trialUsed ? 'Триал использован — можно сбросить' : 'Триал ещё не использован'}
            </p>
          </div>
          <Button
            variant="ghost"
            disabled={busy || !trialUsed}
            onClick={() => run(() => vpnAdminResetTrial(telegramId))}
          >
            Сбросить
          </Button>
        </div>
      </div>
    </div>
  );
}

function AdminActionTab({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'h-9 rounded-lg text-[12px] font-semibold transition-colors',
        active ? 'bg-violet text-white shadow-fly-sm' : 'text-ink-muted active:bg-bg-elev',
      )}
    >
      {children}
    </button>
  );
}

function pluralizeUserDetail(n, [one, few, many]) {
  const abs = Math.abs(Number(n) || 0);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
