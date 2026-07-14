import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Copy,
  Check,
  Share2,
  Send,
  Users,
  Gift,
  Clock,
  ChevronRight,
  CreditCard,
  Wallet,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Hourglass,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { BottomTabBar } from '../components/tg/BottomTabBar';
import { PageHeader } from '../components/tg/PageHeader';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { Section } from '../components/ui/Section';
import { ListItem } from '../components/ui/ListItem';
import { Avatar } from '../components/ui/Avatar';
import { Skeleton } from '../components/ui/Skeleton';
import { BonusConditions } from '../components/BonusConditions';
import { tg } from '../lib/tg';
import { goBack } from '../lib/nav';
import {
  getUserReferrals,
  authUser,
  getUserCache,
  withdrawReferralToBalance,
  withdrawReferralToCard,
  getMyWithdrawals,
} from '../api';

const BOT_USERNAME = 'esimsel_bot';

function getTg() {
  return window.Telegram?.WebApp;
}

function Referrals() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [withdrawals, setWithdrawals] = useState([]);
  const [wdModal, setWdModal] = useState(false);
  const [wdMode, setWdMode] = useState('card');
  const [wdAmount, setWdAmount] = useState('');
  const [wdCard, setWdCard] = useState('');
  const [wdHolder, setWdHolder] = useState('');
  const [wdBusy, setWdBusy] = useState(false);
  const [wdError, setWdError] = useState('');
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const refreshAll = async () => {
    try {
      const refData = await getUserReferrals();
      if (refData) setData(refData);
    } catch {}
    try {
      const w = await getMyWithdrawals();
      if (Array.isArray(w)) setWithdrawals(w);
    } catch {}
  };

  useEffect(() => {
    async function load() {
      let code = null;

      // 1. Cache
      const cached = getUserCache();
      if (cached?.referral_code) code = cached.referral_code;

      // 2. Force auth via Telegram SDK
      if (!code) {
        try {
          const authData = await authUser();
          if (authData?.referral_code) code = authData.referral_code;
        } catch {}
      }

      // 3. Direct fetch if still no code
      if (!code) {
        const t = getTg();
        const tgUser = t?.initDataUnsafe?.user;
        if (tgUser?.id) {
          try {
            const res = await fetch('/api/users/auth', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(t?.initData ? { 'X-Telegram-Init-Data': t.initData } : {}),
              },
              body: JSON.stringify({
                telegram_id: tgUser.id,
                username: tgUser.username,
                first_name: tgUser.first_name,
                init_data: t?.initData,
              }),
            });
            if (res.ok) {
              const d = await res.json();
              if (d?.referral_code) code = d.referral_code;
              if (d?.token) localStorage.setItem('auth_token', d.token);
              if (d) localStorage.setItem('user_cache', JSON.stringify(d));
            }
          } catch {}
        }
      }

      // Set initial data with code
      if (code) {
        setData((prev) =>
          prev || {
            referral_code: code,
            referred_users: 0,
            completed_referrals: 0,
            total_earned: '0',
            balance: '0',
            referred_list: [],
          },
        );
      }

      // 4. Try full referral stats + withdrawals
      try {
        const refData = await getUserReferrals();
        if (refData) setData(refData);
      } catch {}
      try {
        const w = await getMyWithdrawals();
        if (Array.isArray(w)) setWithdrawals(w);
      } catch {}

      setLoading(false);
    }
    load();
  }, []);

  const referralCode = data?.referral_code || 'XXXXXX';
  const referralLink = `https://t.me/${BOT_USERNAME}?start=ref_${referralCode}`;

  const copyLink = () => {
    tg.hapticImpact('medium');
    navigator.clipboard?.writeText(referralLink).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareLink = () => {
    const text = encodeURIComponent(
      `Покупай eSIM для путешествий в Fly ESIM и получи бонус!\n${referralLink}`,
    );
    tg.openTelegramLink(
      `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${text}`,
    );
    tg.hapticImpact('medium');
  };

  const submitWithdrawToBalance = async () => {
    const amt = parseFloat(wdAmount);
    setWdError('');
    if (!amt || amt <= 0) {
      setWdError('Укажите сумму');
      return;
    }
    if (amt > refBalance) {
      setWdError('Недостаточно средств');
      return;
    }
    setWdBusy(true);
    try {
      await withdrawReferralToBalance(amt);
      tg.hapticNotify('success');
      setWdModal(false);
      setWdAmount('');
      await refreshAll();
    } catch (e) {
      tg.hapticNotify('error');
      setWdError(e?.message || 'Ошибка');
    } finally {
      setWdBusy(false);
    }
  };

  const submitWithdrawToCard = async () => {
    const amt = parseFloat(wdAmount);
    setWdError('');
    if (!amt || amt < 1000) {
      setWdError('Минимум 1000 ₽');
      return;
    }
    const digits = wdCard.replace(/\D/g, '');
    if (digits.length < 12) {
      setWdError('Введите корректный номер карты');
      return;
    }
    setWdBusy(true);
    try {
      await withdrawReferralToCard(amt, digits, wdHolder || null);
      tg.hapticNotify('success');
      setWdModal(false);
      setWdAmount('');
      setWdCard('');
      setWdHolder('');
      await refreshAll();
    } catch (e) {
      tg.hapticNotify('error');
      setWdError(e?.message || 'Ошибка');
    } finally {
      setWdBusy(false);
    }
  };

  const formatDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const friends = data?.referred_list || [];
  const refBalance = Number(data?.referral_balance || 0);
  const refCount = Number(data?.referred_users || 0);
  const completedCount = Number(data?.completed_referrals || 0);

  return (
    <>
      <Screen
        showBgImage
        bottomBar={<BottomTabBar activeTab="referral" />}
      >
        <PageHeader
          onBack={() => goBack(navigate)}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          {/* HERO image card */}
          <motion.div>
            <div className="fly-hero-card-inner">
              <img
                src="/referral10.webp"
                alt=""
                loading="lazy"
                decoding="async"
                className="fly-hero-card-visual block w-full h-auto pointer-events-none select-none"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="fly-hero-card-copy px-5 py-4 text-center">
                <h1 className="text-[20px] font-bold text-ink leading-tight tracking-tight">
                  Реферальная программа
                </h1>
                <p className="mt-1.5 text-[13px] text-ink-muted leading-snug">
                  Вы приглашаете друга в наш сервис, и в зависимости от того что он покупает — вам начисляются бонусы. Вы с этого зарабатываете.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Bonus conditions */}
          <BonusConditions />

          {/* Stats */}
          <motion.div className="mt-4 flex justify-center">
            <div className="w-full max-w-[200px] rounded-xl bg-bg-card border border-line-card p-4 text-center">
              <div className="mx-auto w-9 h-9 rounded-xl bg-violet/10 text-violet grid place-items-center mb-2">
                <Users size={18} strokeWidth={2} />
              </div>
              <p className="text-[24px] font-bold text-violet leading-none tabular-nums">
                {refCount}
              </p>
              <p className="mt-1 text-[12px] text-ink-muted leading-tight">
                Приглашено
                <br />
                друзей
              </p>
            </div>
          </motion.div>

          {/* Referral link card */}
          <motion.div
            className="mt-5"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
                Ваша ссылка
              </p>
              {completedCount > 0 && (
                <p className="mr-2 text-[12px] text-ink-muted">
                  Покупок: {completedCount}
                </p>
              )}
            </div>

            <div className="relative rounded-xl overflow-hidden p-3.5 bg-gradient-to-br from-violet to-violet-deep shadow-fly-md">
              <span
                aria-hidden
                className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/10 pointer-events-none"
              />
              <span
                aria-hidden
                className="absolute -bottom-10 -left-8 w-32 h-32 rounded-full bg-white/5 pointer-events-none"
              />
              <div className="relative flex items-center gap-2">
                {loading ? (
                  <Skeleton className="flex-1 h-5 bg-white/20" />
                ) : (
                  <span className="flex-1 text-[13px] font-semibold text-white truncate">
                    t.me/{BOT_USERNAME}?start=ref_{referralCode}
                  </span>
                )}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                  onClick={copyLink}
                  aria-label="Скопировать"
                  className="shrink-0 w-9 h-9 rounded-lg bg-white/20 backdrop-blur-sm grid place-items-center text-white"
                >
                  {copied ? (
                    <Check size={16} strokeWidth={2.5} />
                  ) : (
                    <Copy size={16} strokeWidth={2} />
                  )}
                </motion.button>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={copyLink}
                className="h-11 rounded-full bg-bg-card border border-line-card text-violet text-[13px] font-semibold flex items-center justify-center gap-2"
              >
                {copied ? (
                  <>
                    <Check size={15} strokeWidth={2.5} />
                    Скопировано
                  </>
                ) : (
                  <>
                    <Copy size={15} strokeWidth={2} />
                    Копировать
                  </>
                )}
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={shareLink}
                className="h-11 rounded-full bg-violet text-white text-[13px] font-semibold shadow-fly-sm flex items-center justify-center gap-2"
              >
                <Send size={15} strokeWidth={2} />
                Поделиться
              </motion.button>
            </div>

            <AnimatePresence>
              {copied && (
                <motion.p
                  exit={{ opacity: 0 }}
                  className="mt-2 text-[12px] text-violet font-medium text-center"
                >
                  Скопировано!
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Referral balance / withdraw card */}
          <motion.div
            className="mt-5 relative"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-xl overflow-hidden"
            >
              <div
                style={{
                  position: 'absolute',
                  inset: '-15%',
                  background:
                    'radial-gradient(ellipse at 30% 40%, rgba(120,88,255,0.32) 0%, rgba(130,96,255,0.18) 30%, transparent 62%)',
                  filter: 'blur(16px)',
                }}
              />
            </div>

            <div
              className="relative overflow-hidden rounded-xl p-5"
              style={{
                background: 'rgba(109, 75, 255, 0.18)',
                backdropFilter: 'blur(40px) brightness(1.05)',
                WebkitBackdropFilter: 'blur(40px) brightness(1.05)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                boxShadow:
                  'inset 0 1px 0 rgba(255, 255, 255, 0.55), inset 0 -1px 0 rgba(255, 255, 255, 0.05), 0 24px 64px rgba(80, 48, 200, 0.18)',
              }}
            >
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-px pointer-events-none z-20"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.85) 35%, rgba(255,255,255,0.65) 65%, transparent 95%)',
                }}
              />
              <p className="text-[12px] text-white/80 font-medium uppercase tracking-wider">
                Реферальный баланс
              </p>
              <p className="mt-1 text-[28px] font-bold text-white leading-tight tabular-nums">
                {refBalance.toFixed(2)}{' '}
                <span className="text-[16px] font-semibold text-white/80">₽</span>
              </p>
              <p className="mt-1 text-[12px] text-white/70">
                Бонусы за приглашённых друзей
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <motion.button
                  whileTap={refBalance > 0 ? { scale: 0.97 } : undefined}
                  disabled={refBalance <= 0}
                  onClick={() => {
                    tg.hapticImpact('light');
                    setWdMode('balance');
                    setWdModal(true);
                    setWdAmount(String(refBalance.toFixed(2)));
                    setWdError('');
                  }}
                  className="h-11 rounded-full bg-white/20 text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40 border border-white/30"
                >
                  <Wallet size={14} strokeWidth={2.2} />
                  На баланс
                </motion.button>
                <motion.button
                  whileTap={refBalance >= 1000 ? { scale: 0.97 } : undefined}
                  disabled={refBalance < 1000}
                  onClick={() => {
                    tg.hapticImpact('light');
                    setWdMode('card');
                    setWdModal(true);
                    setWdAmount(String(Math.floor(refBalance)));
                    setWdError('');
                  }}
                  className="h-11 rounded-full bg-white text-violet text-[13px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <CreditCard size={14} strokeWidth={2.2} />
                  На карту
                </motion.button>
              </div>
              {refBalance < 1000 && (
                <p className="mt-2 text-[11px] text-white/70 text-center">
                  Вывод на карту от 1000 ₽
                </p>
              )}
            </div>
          </motion.div>

          {/* Conditions */}
          <motion.div
            className="mt-5"
          >
            <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
              Как это работает
            </p>
            <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden">
              {[
                {
                  icon: Send,
                  title: 'Поделись ссылкой',
                  desc: 'Отправь реферальную ссылку другу',
                },
                {
                  icon: Gift,
                  title: 'Друг оформляет тариф',
                  desc: 'С его первой оплаты тебе начисляется бонус',
                },
                {
                  icon: Wallet,
                  title: 'Выводи бонусы',
                  desc: 'На баланс для оплаты или на карту от 1000₽',
                },
              ].map((item, i, arr) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className={`flex items-start gap-3 px-4 py-3.5 ${
                      i < arr.length - 1 ? 'border-b border-line-card' : ''
                    }`}
                  >
                    <span className="shrink-0 w-9 h-9 rounded-xl bg-violet/10 text-violet grid place-items-center mt-0.5">
                      <Icon size={16} strokeWidth={2} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-ink leading-tight">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[12.5px] text-ink-muted leading-snug">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Withdrawal history */}
          {withdrawals.length > 0 && (
            <motion.div
              className="mt-5"
            >
              <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
                История выплат
              </p>
              <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                {withdrawals.slice(0, 8).map((w) => {
                  const tone =
                    w.status === 'approved'
                      ? { label: 'Выплачено', cls: 'bg-success/10 text-success', Icon: CheckCircle2 }
                      : w.status === 'rejected'
                      ? { label: 'Отклонено', cls: 'bg-error/10 text-error', Icon: XCircle }
                      : { label: 'В обработке', cls: 'bg-warning/10 text-warning', Icon: Hourglass };
                  const TIcon = tone.Icon;
                  return (
                    <div key={w.id} className="flex items-center gap-3 px-4 py-3.5">
                      <span className={`shrink-0 w-9 h-9 rounded-xl grid place-items-center ${tone.cls}`}>
                        <TIcon size={16} strokeWidth={2} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-semibold text-ink truncate">
                          {parseFloat(w.amount).toFixed(0)} ₽ ·{' '}
                          {w.type === 'card' ? 'На карту' : 'На баланс'}
                        </p>
                        <p className="mt-0.5 text-[12px] text-ink-muted truncate">
                          {w.type === 'card' && w.card_number
                            ? `•••• ${String(w.card_number).slice(-4)} · `
                            : ''}
                          {formatDate(w.created_at)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center text-[11px] font-semibold px-2.5 py-1 rounded-full ${tone.cls}`}
                      >
                        {tone.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Friends list */}
          <motion.div
            className="mt-5"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
                Приглашённые друзья
              </p>
              <span className="mr-2 inline-flex items-center text-[11px] font-semibold text-violet bg-violet/10 px-2.5 py-1 rounded-full">
                {friends.length}
              </span>
            </div>

            {loading ? (
              <div className="rounded-xl bg-bg-card border border-line-card p-4 space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : friends.length === 0 ? (
              <div className="rounded-xl bg-bg-card border border-line-card p-8 text-center">
                <span className="mx-auto mb-3 w-14 h-14 rounded-full bg-violet/10 text-violet grid place-items-center">
                  <Users size={26} strokeWidth={1.7} />
                </span>
                <p className="text-[14px] font-semibold text-ink">
                  Пока никого нет
                </p>
                <p className="mt-1 text-[12.5px] text-ink-muted leading-snug">
                  Поделись ссылкой — приглашай друзей и зарабатывай бонусы
                </p>
              </div>
            ) : (
              <div className="rounded-xl bg-bg-card border border-line-card overflow-hidden divide-y divide-line-card">
                {friends.map((f, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-3">
                    <Avatar
                      name={f.first_name || 'U'}
                      size="md"
                      className="shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-ink truncate">
                        {f.first_name || 'Пользователь'}
                      </p>
                      <p className="mt-0.5 text-[12px] text-ink-muted truncate">
                        {formatDate(f.joined)}
                      </p>
                    </div>
                    {Number(f.bonus) > 0 && (
                      <span className="shrink-0 text-[13px] font-bold text-success tabular-nums">
                        +{f.bonus} ₽
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          <p className="mt-6 px-2 text-[12px] text-ink-soft leading-relaxed text-center">
            Бонус начисляется автоматически после оплаты другом.
            <br />
            Ограничений на количество приглашений нет.
          </p>
        </div>
      </Screen>

      {/* Withdraw Sheet */}
      <Sheet
        open={wdModal}
        onClose={() => !wdBusy && setWdModal(false)}
      >
        <WithdrawSheet
          mode={wdMode}
          amount={wdAmount}
          setAmount={setWdAmount}
          card={wdCard}
          setCard={setWdCard}
          holder={wdHolder}
          setHolder={setWdHolder}
          busy={wdBusy}
          error={wdError}
          available={refBalance}
          onSubmit={
            wdMode === 'balance' ? submitWithdrawToBalance : submitWithdrawToCard
          }
        />
      </Sheet>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet onClose={() => setTopupOpen(false)} />
      </Sheet>

      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

function WithdrawSheet({
  mode = 'card',
  amount,
  setAmount,
  card,
  setCard,
  holder,
  setHolder,
  busy,
  error,
  available,
  onSubmit,
}) {
  const isCard = mode === 'card';
  const min = isCard ? 1000 : 0.01;
  const max = available;
  const amt = parseFloat(amount) || 0;
  const cardDigits = (card || '').replace(/\D/g, '');
  const canSubmit = isCard
    ? !busy && amt >= min && amt <= max && cardDigits.length >= 12
    : !busy && amt >= min && amt <= max;

  const quickAmounts = (isCard
    ? [1000, 2000, 5000, Math.floor(max)]
    : [100, 500, 1000, max]
  ).filter((v, i, a) => v >= min && v <= max && a.indexOf(v) === i);

  return (
    <div className="pt-2 pb-6">
      <h2 className="text-[20px] font-bold text-ink leading-tight">
        {isCard ? 'Вывод на карту' : 'Перевод на баланс'}
      </h2>
      <p className="mt-1 text-[13px] text-ink-muted">
        {isCard
          ? 'Заявка обрабатывается администратором'
          : 'Зачислится мгновенно на основной баланс для оплаты'}
      </p>

      {/* Available */}
      <div className="mt-4 relative">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-xl overflow-hidden"
        >
          <div
            style={{
              position: 'absolute',
              inset: '-15%',
              background:
                'radial-gradient(ellipse at 30% 40%, rgba(120,88,255,0.32) 0%, rgba(130,96,255,0.18) 30%, transparent 62%)',
              filter: 'blur(16px)',
            }}
          />
        </div>
        <div
          className="relative rounded-xl px-5 py-4 text-center"
          style={{
            background: 'rgba(109, 75, 255, 0.18)',
            backdropFilter: 'blur(40px) brightness(1.05)',
            WebkitBackdropFilter: 'blur(40px) brightness(1.05)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
          }}
        >
          <p className="text-[11px] text-white/80 font-medium uppercase tracking-wider">
            Доступно
          </p>
          <p className="mt-1 text-[26px] font-bold text-white leading-none tabular-nums">
            {Number(available).toFixed(2)}{' '}
            <span className="text-[14px] font-semibold text-white/80">₽</span>
          </p>
        </div>
      </div>

      {/* Amount input */}
      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
        {isCard ? 'Сумма (от 1000 ₽)' : 'Сумма перевода'}
      </p>
      <div className="flex items-center gap-2 px-4 h-[64px] rounded-xl bg-bg-card border border-line-card focus-within:border-violet transition-colors">
        <input
          type="number"
          inputMode="decimal"
          placeholder="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          disabled={busy}
          className="flex-1 bg-transparent outline-none text-[26px] font-bold text-ink placeholder:text-ink-soft tabular-nums"
        />
        <span className="text-[18px] font-semibold text-ink-muted">₽</span>
      </div>

      {quickAmounts.length > 0 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {quickAmounts.map((v) => {
            const active = parseFloat(amount) === v;
            const isMax = Math.abs(v - max) < 0.01 || v === Math.floor(max);
            return (
              <motion.button
                key={v}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  tg.hapticImpact('light');
                  setAmount(String(v));
                }}
                disabled={busy}
                className={`shrink-0 h-9 px-4 rounded-full text-[13px] font-semibold transition-colors ${
                  active ? 'bg-violet text-white' : 'bg-violet/10 text-violet'
                }`}
              >
                {isMax ? 'Всё' : `${v} ₽`}
              </motion.button>
            );
          })}
        </div>
      )}

      {isCard && (
        <>
          <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
            Реквизиты карты
          </p>
          <div className="space-y-2">
            <input
              className="w-full h-12 rounded-xl bg-bg-card border border-line-card px-4 text-[15px] text-ink placeholder:text-ink-soft outline-none focus:border-violet transition-colors tabular-nums"
              placeholder="Номер карты"
              value={card}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 19);
                const formatted = digits.replace(/(.{4})/g, '$1 ').trim();
                setCard(formatted);
              }}
              disabled={busy}
              inputMode="numeric"
            />
            <input
              className="w-full h-12 rounded-xl bg-bg-card border border-line-card px-4 text-[15px] text-ink placeholder:text-ink-soft outline-none focus:border-violet transition-colors"
              placeholder="Имя и фамилия получателя"
              value={holder}
              onChange={(e) => setHolder(e.target.value)}
              disabled={busy}
            />
          </div>
        </>
      )}

      {isCard && (
        <div className="mt-4 flex items-center justify-between px-4 py-3 rounded-xl bg-violet/5 border border-violet/10">
          <span className="text-[13px] text-ink-muted">К выплате</span>
          <span className="text-[14px] font-bold text-ink tabular-nums">
            {amt.toFixed(2)} ₽
          </span>
        </div>
      )}

      {error && (
        <p className="mt-2 text-[12px] text-error text-center">{error}</p>
      )}

      <motion.button
        whileTap={canSubmit ? { scale: 0.985 } : undefined}
        onClick={onSubmit}
        disabled={!canSubmit}
        className={`mt-4 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors ${
          canSubmit
            ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep'
            : 'bg-bg-card text-ink-soft border border-line-card'
        }`}
      >
        {busy ? 'Обработка…' : isCard ? 'Создать заявку' : 'Перевести на баланс'}
      </motion.button>
    </div>
  );
}

export default Referrals;
