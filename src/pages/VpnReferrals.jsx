import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Copy,
  Check,
  Share2,
  Users,
  CheckCircle2,
  CreditCard,
  Wallet,
  ArrowRight,
  Coins,
  Sparkles,
  X,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { BottomTabBar } from '../components/tg/BottomTabBar';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { BonusConditions } from '../components/BonusConditions';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { getVpnReferrals, withdrawReferralToBalance, withdrawVpnReferral } from '../api';
import { goBack } from '../lib/nav';

function VpnReferrals() {
  const navigate = useNavigate();
  const tgUser = tg.user();
  const tgId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;

  const [data, setData] = useState({
    referral_code: tgId ? String(tgId) : '…',
    referral_link: '',
    referred_users: 0,
    completed_referrals: 0,
    total_earned: 0,
    referral_balance: 0,
    min_withdraw_card: 1000,
    referred_list: [],
  });
  const [copied, setCopied] = useState(false);
  const [wdMode, setWdMode] = useState(null);
  const [wdAmount, setWdAmount] = useState('');
  const [wdCard, setWdCard] = useState('');
  const [wdHolder, setWdHolder] = useState('');
  const [wdBank, setWdBank] = useState('');
  const [wdBusy, setWdBusy] = useState(false);
  const [wdError, setWdError] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);
  const [topupOpen, setTopupOpen] = useState(false);

  useEffect(() => {
    getVpnReferrals({ limit: 200 }).then(setData).catch(() => {});
  }, []);

  const referralCode = data.referral_code;
  const referralLink = data.referral_link || '';
  const refBalance = Number(data.referral_balance || 0);
  const minCard = data.min_withdraw_card || 500;
  const hasOpenPayout = Boolean(data.has_open_payout);
  const friends = data.referred_list || [];

  const copyLink = () => {
    if (!referralLink) return;
    tg.hapticImpact('medium');
    navigator.clipboard.writeText(referralLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      tg.hapticNotify('success');
    });
  };

  const shareLink = () => {
    if (!referralLink) return;
    tg.hapticImpact('medium');
    const text = encodeURIComponent(`Подключай Fly VPN — быстрый и безопасный интернет!\n${referralLink}`);
    tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${text}`);
  };

  const refreshReferrals = () => {
    getVpnReferrals({ limit: 200 }).then(setData).catch(() => {});
  };

  const closeModal = () => {
    setWdMode(null);
    setWdAmount('');
    setWdCard('');
    setWdHolder('');
    setWdBank('');
    setWdError('');
    setWdBusy(false);
  };

  const submitWithdrawToBalance = async () => {
    const amt = parseFloat(wdAmount);
    if (!amt || amt <= 0) {
      setWdError('Укажите сумму');
      return;
    }
    if (amt > refBalance) {
      setWdError('Недостаточно средств');
      return;
    }
    if (wdBusy) return;
    setWdBusy(true);
    setWdError('');
    try {
      const r = await withdrawReferralToBalance(amt);
      setData((prev) => ({
        ...prev,
        referral_balance: Number(r.referral_balance ?? prev.referral_balance),
      }));
      tg.hapticNotify('success');
      closeModal();
      refreshReferrals();
    } catch (e) {
      setWdError(e?.message || 'Не удалось перевести');
      tg.hapticNotify('error');
    } finally {
      setWdBusy(false);
    }
  };

  const submitWithdrawToCard = async () => {
    if (wdBusy) return;
    const amt = parseFloat(wdAmount);
    if (!amt || amt < minCard) {
      setWdError(`Минимум ${minCard} ₽`);
      return;
    }
    const digits = wdCard.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      setWdError('Введите корректный номер телефона');
      return;
    }
    if (!wdHolder.trim()) {
      setWdError('Укажите имя получателя');
      return;
    }
    if (!wdBank.trim()) {
      setWdError('Укажите название банка');
      return;
    }
    setWdBusy(true);
    setWdError('');
    try {
      const r = await withdrawVpnReferral({
        type: 'card',
        amount: amt,
        card_number: wdCard,
        card_holder: wdHolder,
        bank_name: wdBank,
      });
      setData((prev) => ({ ...prev, referral_balance: r.referral_balance, has_open_payout: true }));
      tg.hapticNotify('success');
      closeModal();
      refreshReferrals();
    } catch (e) {
      setWdError(e.message || 'Не удалось отправить заявку');
      tg.hapticNotify('error');
    } finally {
      setWdBusy(false);
    }
  };

  return (
    <>
      <Screen
        contentClassName="pb-scroll-screen"
        bottomBar={<BottomTabBar activeTab="referral" />}
      >
        <PageHeader
          onBack={() => goBack(navigate, '/vpn')}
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
              />
              <div className="fly-hero-card-copy px-5 py-4 text-center">
                <h1 className="text-[20px] font-bold text-ink leading-tight tracking-tight">
                  VPN рефералы
                </h1>
                <p className="mt-1.5 text-[13px] text-ink-muted leading-snug">
                  Вы приглашаете друга в наш сервис, и в зависимости от того что он покупает — вам начисляются бонусы. Вы с этого зарабатываете.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Bonus conditions */}
          <BonusConditions />

          {/* Stats: invited / earned */}
          <motion.div
            className="mt-5 grid grid-cols-2 gap-3"
          >
            <div className="rounded-xl bg-bg-card p-4 text-center">
              <div className="mx-auto w-9 h-9 rounded-xl bg-violet/10 text-violet grid place-items-center">
                <Users size={16} strokeWidth={2} />
              </div>
              <p className="mt-2 text-[28px] font-bold text-violet leading-none tabular-nums">
                {data.referred_users}
              </p>
              <p className="text-[12px] text-ink-muted mt-1.5 leading-tight">
                Приглашено
                <br />
                рефералов
              </p>
            </div>
            <div className="rounded-xl bg-bg-card p-4 text-center">
              <div className="mx-auto w-9 h-9 rounded-xl bg-violet/10 text-violet grid place-items-center">
                <Coins size={16} strokeWidth={2} />
              </div>
              <p className="mt-2 text-[28px] font-bold text-violet leading-none tabular-nums">
                {Math.round(Number(data.total_earned))} ₽
              </p>
              <p className="text-[12px] text-ink-muted mt-1.5 leading-tight">
                Всего
                <br />
                заработано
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
              <p className="mr-2 text-[11px] text-ink-muted">
                код: <span className="font-semibold text-violet">{referralCode}</span>
              </p>
            </div>
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-violet to-violet-deep shadow-fly-md">
              <span
                aria-hidden
                className="pointer-events-none absolute -top-10 -right-8 w-32 h-32 rounded-full bg-white/10"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute -bottom-8 -left-6 w-24 h-24 rounded-full bg-white/5"
              />
              <div className="relative flex items-center gap-2 p-3.5">
                <span className="flex-1 text-[13px] font-semibold text-white truncate">
                  {referralLink ? referralLink.replace('https://', '') : '…'}
                </span>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                  onClick={copyLink}
                  className="shrink-0 w-9 h-9 rounded-lg bg-white/20 backdrop-blur-sm grid place-items-center text-white"
                  aria-label="Скопировать"
                >
                  {copied ? <Check size={16} strokeWidth={2.5} /> : <Copy size={16} strokeWidth={2} />}
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                  onClick={shareLink}
                  className="shrink-0 w-9 h-9 rounded-lg bg-white/20 backdrop-blur-sm grid place-items-center text-white"
                  aria-label="Поделиться"
                >
                  <Share2 size={16} strokeWidth={2} />
                </motion.button>
              </div>
            </div>
            <AnimatePresence>
              {copied && (
                <motion.p
                  exit={{ opacity: 0 }}
                  className="mt-1.5 text-[12px] text-violet font-medium text-center"
                >
                  Скопировано!
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Withdrawal balance card */}
          <motion.div
            className="mt-5 rounded-xl bg-bg-card p-4 border border-line-card"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">
                  Реферальный баланс
                </p>
                <p className="mt-1 text-[28px] font-bold text-ink leading-none tabular-nums">
                  {refBalance.toFixed(2)}{' '}
                  <span className="text-[16px] font-semibold text-ink-muted">₽</span>
                </p>
                <p className="text-[12px] text-ink-muted mt-1.5">
                  Доступно к выводу
                </p>
              </div>
              <span className="shrink-0 w-11 h-11 rounded-xl bg-violet/10 text-violet grid place-items-center">
                <Sparkles size={20} strokeWidth={2} />
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <motion.button
                whileTap={!hasOpenPayout && refBalance > 0 ? { scale: 0.97 } : undefined}
                disabled={hasOpenPayout || refBalance <= 0}
                onClick={() => {
                  tg.hapticImpact('light');
                  setWdMode('balance');
                  setWdAmount(refBalance > 0 ? String(refBalance.toFixed(2)) : '');
                  setWdError('');
                }}
                className="h-11 rounded-full bg-violet/10 text-violet text-[13px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40 border border-violet/20"
              >
                <Wallet size={14} strokeWidth={2.2} />
                На баланс
              </motion.button>
              <motion.button
                whileTap={!hasOpenPayout && refBalance >= minCard ? { scale: 0.97 } : undefined}
                disabled={hasOpenPayout || refBalance < minCard}
                onClick={() => {
                  tg.hapticImpact('light');
                  setWdMode('card');
                  setWdAmount(String(Math.floor(refBalance)));
                  setWdError('');
                }}
                className={cn(
                  'h-11 rounded-full text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors',
                  !hasOpenPayout && refBalance >= minCard
                    ? 'bg-violet text-white shadow-fly-sm active:bg-violet-deep'
                    : 'bg-bg-card text-ink-soft border border-line-card opacity-40'
                )}
              >
                <CreditCard size={14} strokeWidth={2.2} />
                На карту
              </motion.button>
            </div>
            {hasOpenPayout ? (
              <p className="mt-3 text-[11px] text-warning text-center leading-snug bg-warning/10 border border-warning/20 rounded-md px-3 py-2">
                У вас уже есть открытая заявка на вывод. Дождитесь её обработки.
              </p>
            ) : (
              <p className="mt-3 text-[11px] text-ink-soft text-center leading-snug">
                Вывод на карту доступен от <span className="text-ink-muted font-semibold tabular-nums">{minCard} ₽</span> и начисляется в течение <span className="text-ink-muted font-semibold">7 дней</span> после подачи заявки
              </p>
            )}
          </motion.div>

          {/* Creator offer */}
          <motion.div className="mt-5 rounded-xl bg-violet/5 border border-violet/20 p-4">
            <div className="flex items-start gap-3">
              <span className="shrink-0 w-9 h-9 rounded-xl bg-violet/15 text-violet grid place-items-center">
                <Sparkles size={16} strokeWidth={2.2} />
              </span>
              <p className="text-[13px] text-ink leading-snug">
                Если охваты в сторис от <span className="font-semibold">500</span>, для вас есть специальное (и очень выгодное) предложение! Напишите нам и скиньте доказательства своих охватов.
              </p>
            </div>
            <div className="mt-3 flex justify-center">
              <button
                onClick={() => { tg.hapticImpact('light'); tg.openTelegramLink('https://t.me/HelpFlyVPN'); }}
                className="h-8 px-3.5 rounded-full bg-bg-card border border-violet/30 text-violet text-[12px] font-semibold inline-flex items-center gap-1.5 active:bg-violet/10"
              >
                Написать нам
              </button>
            </div>
          </motion.div>

          {/* Invited friends */}
          <motion.div
            className="mt-5"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
                Приглашённые друзья
              </p>
              <span className="mr-2 text-[11px] font-semibold text-violet bg-violet/10 px-2.5 py-0.5 rounded-full">
                {data.referred_users ?? friends.length}
              </span>
            </div>
            <div className="rounded-xl bg-bg-card overflow-hidden">
              {friends.length === 0 ? (
                <div className="px-safe py-8 text-center">
                  <div className="mx-auto w-12 h-12 rounded-xl bg-violet/10 text-violet grid place-items-center">
                    <Users size={20} strokeWidth={1.6} />
                  </div>
                  <p className="mt-3 text-[13px] text-ink-muted leading-snug">
                    Пока никого нет.
                    <br />
                    Поделись ссылкой, чтобы пригласить друзей!
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-line-card">
                  {friends.map((f, i) => (
                    <div key={i} className="flex items-center gap-3 px-4 py-3.5">
                      <div className="shrink-0 w-9 h-9 rounded-full bg-violet/10 text-violet grid place-items-center text-[13px] font-bold">
                        {(f.first_name || f.name || '?').slice(0, 1).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-semibold text-ink truncate">
                          {f.first_name || f.name || 'Friend'}
                        </p>
                        {f.username && (
                          <p className="text-[12px] text-ink-muted truncate">@{f.username}</p>
                        )}
                      </div>
                      {f.completed ? (
                        <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-success bg-success/10 px-2 py-1 rounded-full">
                          <CheckCircle2 size={12} strokeWidth={2.4} />
                          Куплено
                        </span>
                      ) : (
                        <span className="shrink-0 text-[11px] font-semibold text-ink-soft bg-bg-card px-2 py-1 rounded-full border border-line-card">
                          Ожидание
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {Number(data.referred_users || 0) > friends.length && (
              <p className="mt-2 text-[11px] text-ink-soft text-center">
                Показаны последние {friends.length} из {data.referred_users} приглашённых.
              </p>
            )}
          </motion.div>

        </div>
      </Screen>

      {/* Withdrawal Sheet */}
      <Sheet open={Boolean(wdMode)} onClose={closeModal}>
        <div className="pt-2 pb-2">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[20px] font-bold text-ink leading-tight">
              {wdMode === 'card' ? 'Вывод на карту' : 'Перевод на баланс'}
            </h2>
            <button
              onClick={closeModal}
              className="w-8 h-8 grid place-items-center rounded-full bg-bg-card text-ink-muted"
              aria-label="Закрыть"
            >
              <X size={16} strokeWidth={2} />
            </button>
          </div>
          <p className="text-[14px] text-ink-muted leading-snug">
            {wdMode === 'card'
              ? `Минимальная сумма — ${minCard} ₽. Заявка обрабатывается в течение 24 часов.`
              : 'Зачислится мгновенно на основной баланс для оплаты VPN.'}
          </p>

          {/* Available balance card */}
          <div className="mt-4 rounded-xl bg-gradient-to-br from-violet to-violet-deep p-4 text-center text-white relative overflow-hidden">
            <span
              aria-hidden
              className="pointer-events-none absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/10"
            />
            <p className="relative text-[11px] uppercase tracking-wider text-white/75 font-semibold">
              Доступно к выводу
            </p>
            <p className="relative mt-1 text-[28px] font-bold leading-none tabular-nums">
              {refBalance.toFixed(2)} <span className="text-[16px] font-semibold opacity-80">₽</span>
            </p>
          </div>

          <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
            {wdMode === 'card' ? `Сумма (от ${minCard} ₽)` : 'Сумма перевода'}
          </p>
          <div className="flex items-center gap-2 px-4 h-[64px] rounded-xl bg-bg-card border border-line-card focus-within:border-violet">
            <input
              type="number"
              inputMode="decimal"
              placeholder="0"
              value={wdAmount}
              onChange={(e) => setWdAmount(e.target.value)}
              className="flex-1 bg-transparent outline-none text-[24px] font-bold text-ink placeholder:text-ink-soft tabular-nums"
            />
            <span className="text-[20px] font-semibold text-ink-muted">₽</span>
          </div>

          {wdMode === 'card' && (
            <>
              <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">
                Реквизиты для перевода
              </p>
              <div className="space-y-2">
                <input
                  className="w-full h-12 rounded-xl bg-bg-card border border-line-card px-4 text-[14px] text-ink placeholder:text-ink-soft outline-none focus:border-violet"
                  placeholder="Номер телефона"
                  inputMode="tel"
                  value={wdCard}
                  onChange={(e) => setWdCard(e.target.value.replace(/[^\d+\-\s()]/g, '').slice(0, 20))}
                />
                <input
                  className="w-full h-12 rounded-xl bg-bg-card border border-line-card px-4 text-[14px] text-ink placeholder:text-ink-soft outline-none focus:border-violet"
                  placeholder="Имя и фамилия получателя"
                  value={wdHolder}
                  onChange={(e) => setWdHolder(e.target.value.slice(0, 64))}
                />
                <input
                  className="w-full h-12 rounded-xl bg-bg-card border border-line-card px-4 text-[14px] text-ink placeholder:text-ink-soft outline-none focus:border-violet"
                  placeholder="Название банка"
                  value={wdBank}
                  onChange={(e) => setWdBank(e.target.value.slice(0, 64))}
                />
              </div>
            </>
          )}

          {wdError && (
            <p className="mt-3 text-[12px] text-error text-center bg-error/10 border border-error/20 rounded-xl px-3 py-2">
              {wdError}
            </p>
          )}

          <motion.button
            whileTap={!wdBusy ? { scale: 0.985 } : undefined}
            onClick={wdMode === 'card' ? submitWithdrawToCard : submitWithdrawToBalance}
            disabled={wdBusy}
            className={cn(
              'mt-5 w-full h-[52px] rounded-full text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors',
              wdBusy
                ? 'bg-bg-card text-ink-soft border border-line-card'
                : 'bg-violet text-white shadow-fly-md active:bg-violet-deep'
            )}
          >
            {wdBusy
              ? 'Обработка…'
              : wdMode === 'card'
                ? (
                  <>
                    Создать заявку
                    <ArrowRight size={16} strokeWidth={2.4} />
                  </>
                )
                : 'Перевести на баланс'}
          </motion.button>
        </div>
      </Sheet>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet allowCard onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

export default VpnReferrals;
