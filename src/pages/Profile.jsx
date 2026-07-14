import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wallet,
  Users,
  Clock,
  Send,
  MessageCircle,
  FileText,
  Settings,
  Plus,
  ChevronRight,
  Copy,
  Check,
  Hash,
  ShieldCheck,
  CreditCard,
  Gift,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { BottomTabBar } from '../components/tg/BottomTabBar';
import { Section } from '../components/ui/Section';
import { ListItem } from '../components/ui/ListItem';
import { Avatar } from '../components/ui/Avatar';
import { Sheet } from '../components/ui/Sheet';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { tg, isTelegramMiniApp } from '../lib/tg';
import { goBack } from '../lib/nav';
import {
  adminCheckAdmin,
  getBalance,
  getUser,
  getUserCache,
  getUserReferrals,
  authUser,
} from '../api';

const OWNER_IDS = [5380248847];

function pluralRu(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'друг приглашён';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'друга приглашено';
  return 'друзей приглашено';
}

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getUserCache());
  const [referrals, setReferrals] = useState(null);
  const [balance, setBalance] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [topupOpen, setTopupOpen] = useState(false);
  const [idCopied, setIdCopied] = useState(false);

  useEffect(() => {
    (async () => {
      const [auth, profile] = await Promise.all([
        authUser().catch(() => null),
        getUser().catch(() => null),
      ]);
      const merged = profile || auth || getUserCache();
      if (merged) setUser(merged);
      const [ref, bal] = await Promise.all([
        getUserReferrals().catch(() => null),
        getBalance().catch(() => null),
      ]);
      setReferrals(ref);
      if (bal) setBalance(bal);
    })();
    adminCheckAdmin()
      .then((r) => setIsAdmin(r?.is_admin === true))
      .catch(() => {});
  }, []);

  const tgUser = isTelegramMiniApp() ? window.Telegram?.WebApp?.initDataUnsafe?.user : null;
  const displayName =
    user?.first_name ||
    user?.email?.split('@')[0] ||
    tgUser?.first_name ||
    'Гость';
  const lastName = user?.last_name || tgUser?.last_name || '';
  const username = user?.username || tgUser?.username || '';
  const userId = user?.telegram_id || tgUser?.id || '';
  const photoUrl = tgUser?.photo_url || (userId ? `/api/users/${userId}/avatar` : null);

  const showAdmin = isAdmin || OWNER_IDS.includes(Number(userId));

  const refCount = Number(referrals?.referred_users || 0);

  const copyUserId = () => {
    if (!userId) return;
    const text = String(userId);
    const onCopied = () => {
      if (tg.hapticNotify) tg.hapticNotify('success');
      else tg.hapticImpact('light');
      setIdCopied(true);
      setTimeout(() => setIdCopied(false), 1500);
    };
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(onCopied).catch(() => {});
        return;
      }
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      onCopied();
    } catch {
      // ignore
    }
  };

  return (
    <>
      <Screen
        showBgImage
        bottomBar={<BottomTabBar activeTab="none" />}
      >
        <PageHeader
          onBack={() => goBack(navigate, '/')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        {/* Aurora user card */}
        <div className="px-safe pt-2 pb-5">
          <div className="relative">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-[24px] overflow-hidden"
            >
              <div
                style={{
                  position: 'absolute',
                  inset: '-15%',
                  background:
                    'radial-gradient(ellipse at 42% 38%, rgba(120,88,255,0.42) 0%, rgba(130,96,255,0.22) 30%, transparent 62%)',
                  filter: 'blur(12px)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: '-15%',
                  background:
                    'radial-gradient(ellipse at 68% 64%, rgba(200,160,255,0.24) 0%, rgba(160,120,255,0.10) 40%, transparent 65%)',
                  filter: 'blur(20px)',
                }}
              />
            </div>

            <div
              className="relative overflow-hidden rounded-[24px] p-5 flex items-center gap-4"
              style={{
                background: 'rgba(109, 75, 255, 0.18)',
                backdropFilter: 'blur(40px) brightness(1.05)',
                WebkitBackdropFilter: 'blur(40px) brightness(1.05)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                boxShadow:
                  'inset 0 1px 0 rgba(255, 255, 255, 0.55), inset 0 -1px 0 rgba(255, 255, 255, 0.05), 0 24px 64px rgba(80, 48, 200, 0.22)',
              }}
            >
              <div
                className="absolute inset-x-0 top-0 h-px pointer-events-none z-20"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.90) 35%, rgba(255,255,255,0.70) 65%, transparent 95%)',
                }}
              />
              <div
                className="absolute -top-16 -left-16 w-48 h-48 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(220, 180, 255, 0.22) 0%, transparent 65%)',
                }}
              />

              <Avatar
                name={`${displayName} ${lastName}`}
                src={photoUrl || undefined}
                size="lg"
                className="relative border-2 border-white/40 !bg-white !bg-none [&>span]:!text-violet"
              />
              <div className="relative flex-1 min-w-0">
                <div className="text-[19px] font-bold text-white leading-tight truncate">
                  {displayName} {lastName}
                </div>
                {username || userId ? (
                  <div className="text-[13px] text-white/85 mt-0.5 truncate">
                    {username && <>@{username}</>}
                    {username && userId && <span className="text-white/60"> · </span>}
                    {userId && <span className="tabular-nums">{userId}</span>}
                  </div>
                ) : user?.email ? (
                  <div className="text-[13px] text-white/85 mt-0.5 truncate">{user.email}</div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Telegram ID */}
        {userId ? (
          <Section className="pb-3">
            <div className="rounded-xl bg-bg-card overflow-hidden">
              <ListItem
                icon={<Hash size={18} strokeWidth={2} />}
                title="Telegram ID"
                subtitle={String(userId)}
                onClick={copyUserId}
                trailing={
                  idCopied ? (
                    <Check size={18} strokeWidth={2} className="shrink-0 text-violet" />
                  ) : (
                    <Copy size={18} strokeWidth={2} className="shrink-0 text-ink-soft" />
                  )
                }
              />
            </div>
          </Section>
        ) : null}

        {/* Balance card */}
        <Section className="pb-3">
          <motion.button
            whileTap={{ scale: 0.985 }}
            onClick={() => setTopupOpen(true)}
            className="w-full rounded-xl bg-bg-card p-4 flex items-center gap-3 text-left border border-line-card"
          >
            <span className="shrink-0 w-11 h-11 rounded-xl bg-violet/10 text-violet grid place-items-center">
              <Wallet size={20} strokeWidth={2} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">
                Баланс
              </p>
              <p className="mt-0.5 text-[22px] font-bold text-ink leading-none tabular-nums">
                {balance ? parseFloat(balance.balance).toFixed(2) : '—'}{' '}
                <span className="text-[14px] font-semibold text-ink-muted">₽</span>
              </p>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1 text-[12px] font-semibold text-white bg-violet px-3.5 py-1.5 rounded-full shadow-fly-sm">
              <Plus size={14} strokeWidth={2.5} />
              Пополнить
            </span>
          </motion.button>
        </Section>

        {/* Referrals card */}
        <Section className="pb-3">
          <motion.button
            whileTap={{ scale: 0.985 }}
            onClick={() => navigate('/referrals')}
            className="w-full rounded-xl p-4 flex items-center gap-3 text-left bg-gradient-to-br from-violet to-violet-deep shadow-fly-md text-white relative overflow-hidden"
          >
            <span
              aria-hidden
              className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/10 pointer-events-none"
            />
            <span className="relative shrink-0 w-10 h-10 rounded-full bg-white/15 grid place-items-center">
              <Users size={20} strokeWidth={2} />
            </span>
            <div className="relative flex-1 min-w-0">
              <p className="text-[15px] font-bold leading-tight">Реферальная программа</p>
              <p className="text-[12px] text-white/75 leading-tight mt-0.5">
                {refCount
                  ? `${refCount} ${pluralRu(refCount)}`
                  : 'Приглашай друзей — получай бонусы'}
              </p>
            </div>
            <ChevronRight size={18} className="relative shrink-0 text-white/70" />
          </motion.button>
        </Section>

        {/* Quick actions */}
        <Section title="Быстрые действия" className="pb-3">
          <div className="rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
            <ListItem
              icon={<Clock size={18} strokeWidth={2} />}
              title="Транзакции"
              subtitle="История покупок и пополнений"
              onClick={() => navigate('/transactions')}
            />
            <ListItem
              icon={<FileText size={18} strokeWidth={2} />}
              title="Мои eSIM"
              subtitle="Активные тарифы и QR-коды"
              onClick={() => navigate('/my-esims')}
            />
            <ListItem
              icon={<ShieldCheck size={18} strokeWidth={2} />}
              title="Мой VPN"
              subtitle="Подписка и подключение"
              onClick={() => navigate('/vpn')}
            />
            <ListItem
              icon={<CreditCard size={18} strokeWidth={2} />}
              title="Мои карты"
              subtitle="Виртуальные карты"
              onClick={() => navigate('/cards')}
            />
            <ListItem
              icon={<Gift size={18} strokeWidth={2} />}
              title="Мои сертификаты"
              subtitle="Подарочные сертификаты Apple"
              onClick={() => navigate('/gifts/apple', { state: { tab: 'mine' } })}
            />
          </div>
        </Section>

        {/* Помощь */}
        <Section title="Помощь" className="pb-3">
          <div className="rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
            <ListItem
              icon={<MessageCircle size={18} strokeWidth={2} />}
              title="Поддержка"
              onClick={() => { tg.hapticImpact('light'); tg.openTelegramLink('https://t.me/flysup_bot'); }}
            />
            <ListItem
              icon={<Send size={18} strokeWidth={2} />}
              title="Telegram-канал"
              subtitle="Новости и обновления"
              onClick={() => tg.openTelegramLink('https://t.me/ChannelFlyVPN')}
            />
          </div>
        </Section>

        {showAdmin && (
          <Section title="Настройки" className="pb-3">
            <div className="rounded-xl bg-bg-card overflow-hidden divide-y divide-line-card">
              <ListItem
                icon={<Settings size={18} strokeWidth={2} />}
                title="Админ-панель"
                subtitle="Управление сервисом"
                onClick={() => navigate('/admin')}
              />
            </div>
          </Section>
        )}

        <p className="px-7 mt-2 text-[11px] text-ink-soft text-center leading-relaxed">
          © 2026 FLY · All rights reserved
        </p>
      </Screen>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

export default Profile;
