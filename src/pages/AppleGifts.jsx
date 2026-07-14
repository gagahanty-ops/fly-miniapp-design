import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Check, Copy, CreditCard, Coins, Globe2, Wallet, Zap, LifeBuoy, Gift,
  Tags, WalletCards, AtSign, Eye, EyeOff, ChevronRight,
  KeyRound, UserRound, Send,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { AccordionItem } from '../components/ui/Accordion';
import { PageHeader } from '../components/tg/PageHeader';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { PickRecipientButton } from '../components/gift/PickRecipientButton';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { goBack } from '../lib/nav';
import { adminCheckAdmin, getCurrentTelegramId } from '../api';
import { PRODUCTS, priceFor, BrandBadge } from '../data/giftProducts';

// ─── Общие данные ───

const fmtRub = (n) => `${n.toLocaleString('ru-RU')} ₽`;

// Доступ к сервису пока только у админов (остальные видят «Скоро»)
const OWNER_IDS = [5380248847];
const CHANNEL_URL = 'https://t.me/ChannelFlyVPN';

const FAQ_ICONS = { KeyRound, UserRound, LifeBuoy, Gift, Tags };

const STATUS_CFG = {
  active: { label: 'Активен', cls: 'bg-success/10 text-success' },
  used:   { label: 'Использован', cls: 'bg-ink-soft/10 text-ink-soft' },
  gifted: { label: 'Подарен', cls: 'bg-violet/10 text-violet' },
};

// Мои сертификаты (mock, до бэкенда)
const mockCerts = (p) => [
  { id: 'c1', face: `${p.presets[0].toLocaleString('ru-RU')} ₽`, rub: priceFor(p.presets[0]), date: '10 июля 2026', status: 'active', code: 'RUAS-7Q2M-K9LB-X4F7' },
  { id: 'c2', face: `${p.presets[1].toLocaleString('ru-RU')} ₽`, rub: priceFor(p.presets[1]), date: '2 июля 2026', status: 'gifted', code: 'X4F7Q-29MKT-8HLBW', giftedTo: 'ullubievv' },
];

const presetsOf = (p) =>
  p.tariffs
    ? p.tariffs
    : p.presets.map((face) => ({ face: `${face.toLocaleString('ru-RU')} ₽`, rub: priceFor(face) }));

// ─── Гейт доступа: админ видит сервис, остальные — «Скоро» ───

function AppleGifts({ productKey }) {
  const params = useParams();
  const key = productKey || params.productKey || 'apple';
  const product = PRODUCTS[key] || PRODUCTS.apple;

  const ownerId = Number(getCurrentTelegramId());
  const isOwner = OWNER_IDS.includes(ownerId);
  const [isAdmin, setIsAdmin] = useState(isOwner);

  useEffect(() => {
    if (isOwner) return undefined;
    let alive = true;
    adminCheckAdmin()
      .then((r) => { if (alive && r?.is_admin === true) setIsAdmin(true); })
      .catch(() => {});
    return () => { alive = false; };
  }, [isOwner]);

  return isAdmin ? <GiftService product={product} /> : <GiftComingSoon product={product} />;
}

// ─── «Скоро» для не-админов ───

function GiftComingSoon({ product }) {
  const navigate = useNavigate();

  const openChannel = () => {
    tg.hapticImpact('light');
    tg.openTelegramLink(CHANNEL_URL);
  };

  return (
    <Screen>
      <PageHeader onBack={() => goBack(navigate)} onSupport={() => {}} />

      <div className="px-5 pt-8 pb-12 flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-[360px] rounded-[28px] overflow-hidden glass px-6 pt-9 pb-8 flex flex-col items-center text-center"
          style={{
            border: 'none',
            boxShadow: '0 24px 64px -20px rgba(109,85,255,0.35)',
          }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-1 w-60 h-60 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(150,110,255,0.26) 0%, rgba(120,88,255,0.08) 45%, transparent 70%)',
              filter: 'blur(24px)',
            }}
          />

          <motion.div
            className="relative"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4, ease: 'easeInOut', repeat: Infinity }}
          >
            <BrandBadge product={product} size={product.icon ? 112 : 96} />
          </motion.div>

          <span className="relative mt-5 inline-flex items-center px-3.5 py-1.5 rounded-full bg-violet/15 text-violet text-[12px] font-semibold uppercase tracking-wider">
            Скоро
          </span>

          <h1 className="relative mt-3.5 text-[23px] font-bold text-ink leading-tight tracking-tight">
            {product.title} — скоро
          </h1>
          <p className="relative mt-2.5 text-[15px] text-ink-muted leading-relaxed">
            Запускаем сервис в июле. Объявим в канале, как только откроем.
          </p>
        </motion.div>

        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
          whileTap={{ scale: 0.985 }}
          onClick={openChannel}
          className="mt-6 w-full max-w-[360px] h-[54px] rounded-full bg-violet text-white text-[15px] font-semibold shadow-fly-md active:bg-violet-deep transition-colors inline-flex items-center justify-center gap-2"
        >
          <Send size={18} strokeWidth={2.2} />
          Новости в канале
        </motion.button>
      </div>
    </Screen>
  );
}

// ─── Страница сервиса ───

function GiftService({ product }) {
  const navigate = useNavigate();
  const location = useLocation();
  const PRESETS = presetsOf(product);
  const { min, max } = product;

  const [tab, setTab] = useState(() => (location.state?.tab === 'mine' ? 'mine' : 'buy'));
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const [denom, setDenom] = useState(PRESETS[0]);
  const [custom, setCustom] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);

  const customVal = parseInt(custom.replace(/\D/g, '') || '0', 10);
  const customActive = custom.length > 0;
  const customValid = customVal >= min && customVal <= max;
  const canBuy = !customActive || customValid;

  const pickPreset = (d) => { setCustom(''); setDenom(d); };

  const onCustomChange = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 5);
    setCustom(digits);
    const v = parseInt(digits || '0', 10);
    if (v >= min && v <= max) {
      setDenom({ face: `${v.toLocaleString('ru-RU')} ₽`, rub: priceFor(v) });
    }
  };

  const [certs, setCerts] = useState(() => mockCerts(product));
  const [selectedCert, setSelectedCert] = useState(null);

  const onPurchased = (cert) => setCerts((prev) => [cert, ...prev]);
  const onGifted = (id, to) =>
    setCerts((prev) => prev.map((c) => (c.id === id ? { ...c, status: 'gifted', giftedTo: to } : c)));

  return (
    <>
      <Screen
        contentClassName="pb-[170px]"
        bottomBar={
          <div className="fixed inset-x-0 bottom-0 z-30 px-3 pt-6 pb-fixed-bar pointer-events-none fly-main-cta-bar fly-main-cta-bar--full bg-gradient-to-t from-bg via-bg/95 to-transparent">
            <AnimatePresence initial={false}>
              {tab === 'buy' && (
                <motion.div
                  key="buy-cta"
                  initial={{ y: 60, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 60, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                  className="pointer-events-auto mb-2 p-1.5 rounded-full glass shadow-aurora-soft"
                >
                  <motion.button
                    whileTap={canBuy ? { scale: 0.985 } : undefined}
                    onClick={() => { if (!canBuy) return; tg.hapticImpact('medium'); setPayOpen(true); }}
                    disabled={!canBuy}
                    className={cn(
                      'w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors flex items-center justify-center overflow-hidden',
                      canBuy ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep' : 'bg-bg-card text-ink-soft'
                    )}
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={canBuy ? `p-${denom.rub}` : 'invalid'}
                        initial={{ y: 14, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -14, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="inline-block"
                      >
                        {canBuy ? `Купить за ${fmtRub(denom.rub)}` : 'Проверь сумму'}
                      </motion.span>
                    </AnimatePresence>
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="pointer-events-auto">
              <SectionBar tab={tab} onChange={(t) => { tg.hapticImpact('light'); setTab(t); }} />
            </div>
          </div>
        }
      >
        <PageHeader
          onBack={() => goBack(navigate)}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onGifts={() => { tg.hapticImpact('light'); setGiftOpen(true); }}
          onSupport={() => setSupportOpen(true)}
        />

        <AnimatePresence mode="wait">
          {tab === 'buy' ? (
            <motion.div
              key="buy"
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <BuySection
                product={product}
                presets={PRESETS}
                denom={denom}
                custom={custom}
                customVal={customVal}
                customActive={customActive}
                customValid={customValid}
                onPickPreset={pickPreset}
                onCustomChange={onCustomChange}
              />
            </motion.div>
          ) : (
            <motion.div
              key="mine"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <MineSection product={product} certs={certs} onOpen={setSelectedCert} onBuy={() => setTab('buy')} />
            </motion.div>
          )}
        </AnimatePresence>
      </Screen>

      <Sheet open={payOpen} onClose={() => setPayOpen(false)}>
        <PaySheet product={product} denom={denom} mode="self" onClose={() => setPayOpen(false)} onPurchased={onPurchased} />
      </Sheet>

      <Sheet open={giftOpen} onClose={() => setGiftOpen(false)}>
        <PaySheet product={product} denom={denom} mode="gift" onClose={() => setGiftOpen(false)} onPurchased={onPurchased} />
      </Sheet>

      <Sheet open={!!selectedCert} onClose={() => setSelectedCert(null)}>
        {selectedCert && (
          <CertDetailSheet
            product={product}
            cert={certs.find((c) => c.id === selectedCert.id) || selectedCert}
            onGifted={onGifted}
          />
        )}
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

// ─── Нижний бар раздела: Мои ⟷ Тарифы ───

function SectionBar({ tab, onChange }) {
  return (
    <motion.div
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 280, damping: 28, delay: 0.12 }}
      className="shrink-0"
    >
      <div className="flex items-center h-[66px] rounded-[34px] glass shadow-aurora-soft px-2 gap-1">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => onChange('mine')}
          className={cn(
            'flex-1 h-[50px] rounded-[26px] flex items-center justify-center gap-2 transition-colors',
            tab === 'mine' ? 'bg-violet/15 text-violet' : 'text-ink-muted'
          )}
        >
          <WalletCards size={20} strokeWidth={1.9} />
          <span className="text-[13px] font-semibold">Мои сертификаты</span>
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => onChange('buy')}
          className={cn(
            'flex-1 h-[50px] rounded-[26px] flex items-center justify-center gap-2 transition-colors',
            tab === 'buy' ? 'bg-violet text-white shadow-fly-sm' : 'text-ink-muted'
          )}
        >
          <Tags size={20} strokeWidth={1.9} />
          <span className="text-[13px] font-semibold">Тарифы</span>
        </motion.button>
      </div>
    </motion.div>
  );
}

// ─── Вкладка «Купить» ───

function BuySection({ product, presets, denom, custom, customVal, customActive, customValid, onPickPreset, onCustomChange }) {
  const [openFaq, setOpenFaq] = useState(null);
  const { min, max } = product;

  const toggleFaq = (k) => {
    tg.hapticImpact('light');
    setOpenFaq((cur) => (cur === k ? null : k));
  };

  return (
    <div className="px-5 pt-2 pb-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">{product.title}</h1>
        <p className="mt-1 text-[16px] text-ink-muted leading-snug whitespace-pre-line">{product.subtitle}</p>
      </motion.div>

      {/* Витрина */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
        className="relative mt-4 rounded-[24px] overflow-hidden glass"
        style={{
          border: 'none',
          boxShadow: '0 16px 48px -16px rgba(109, 85, 255, 0.25)',
        }}
      >
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(238,232,255,0.35) 45%, rgba(168,138,255,0.28) 100%)' }} />
        <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 w-72 h-40 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(ellipse, rgba(150,110,255,0.45) 0%, transparent 65%)', filter: 'blur(18px)' }} />
        <div className="absolute -top-12 -right-10 w-40 h-40 rounded-full bg-violet/25 blur-2xl pointer-events-none" />
        <div className="relative flex items-center gap-3 p-4">
          <div className="flex-1 min-w-0 pl-1">
            <p className="text-[16px] font-bold text-ink leading-tight">{product.cardName}</p>
            <p className="mt-1 text-[12px] text-ink-muted leading-snug">
              Код приходит сразу после оплаты — себе или в подарок
            </p>
          </div>
          <BrandBadge product={product} size={product.icon ? 92 : 76} />
        </div>
      </motion.div>

      {/* Номиналы */}
      <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2.5">Номинал</p>
      <div className="grid grid-cols-2 gap-2.5">
        {presets.map((d, i) => {
          const sel = !customActive && d.face === denom.face;
          return (
            <motion.button
              key={d.face}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1], delay: 0.1 + i * 0.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => { tg.hapticImpact('light'); onPickPreset(d); }}
              className={cn(
                'rounded-xl px-2 py-3.5 text-center transition-colors',
                sel ? 'bg-violet/15' : 'bg-bg-card active:bg-violet/5'
              )}
            >
              <p className={cn('text-[17px] font-bold leading-none tabular-nums', sel ? 'text-violet' : 'text-ink')}>{d.face}</p>
              <p className={cn('mt-1.5 text-[11px] font-semibold tabular-nums', sel ? 'text-violet/80' : 'text-ink-muted')}>
                к оплате {fmtRub(d.rub)}
              </p>
            </motion.button>
          );
        })}
      </div>

      {/* Своя сумма — только для продуктов без фиксированных номиналов */}
      {!product.fixedOnly && (
        <>
          <p className="mt-4 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Или своя сумма</p>
          <div
            className={cn(
              'flex items-center gap-2 px-4 h-[56px] rounded-xl transition-colors',
              customActive
                ? customValid ? 'bg-violet/15' : 'bg-error/10'
                : 'bg-bg-card focus-within:bg-violet/5'
            )}
          >
            <input
              type="text"
              inputMode="numeric"
              value={custom ? parseInt(custom, 10).toLocaleString('ru-RU') : ''}
              onChange={(e) => onCustomChange(e.target.value)}
              placeholder="Например, 1 500"
              className="flex-1 bg-transparent outline-none text-[17px] font-bold text-ink placeholder:text-ink-soft placeholder:font-medium tabular-nums"
            />
            <span className="text-[15px] font-bold text-ink-muted">₽</span>
          </div>
          <p className={cn('mt-1.5 ml-2 text-[12px]', customActive && !customValid ? 'text-error font-semibold' : 'text-ink-soft')}>
            {customActive && !customValid
              ? customVal > max
                ? `Максимум — ${max.toLocaleString('ru-RU')} ₽`
                : `Минимум — ${min.toLocaleString('ru-RU')} ₽`
              : `От ${min.toLocaleString('ru-RU')} до ${max.toLocaleString('ru-RU')} ₽`}
          </p>
          {customActive && customValid && (
            <p className="mt-1 ml-2 text-[13px] text-ink-muted">
              На {product.balanceName} упадёт <b className="text-ink">{fmtRub(customVal)}</b> · к оплате{' '}
              <b className="text-ink">{fmtRub(priceFor(customVal))}</b>
            </p>
          )}
        </>
      )}

      {/* Важное */}
      <div className="mt-5 rounded-xl bg-bg-card px-4 py-3.5 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <Zap size={15} strokeWidth={2.2} className="shrink-0 mt-0.5 text-violet" />
          <p className="text-[13px] text-ink-muted leading-snug">
            Доставка моментальная — код появится в «Моих сертификатах» и придёт в чат
          </p>
        </div>
        <div className="flex items-start gap-2.5">
          <Gift size={15} strokeWidth={2.2} className="shrink-0 mt-0.5 text-violet" />
          <p className="text-[13px] text-ink-muted leading-snug">
            Можно купить в подарок — отправим получателю красиво, от твоего имени
          </p>
        </div>
        <div className="flex items-start gap-2.5">
          <LifeBuoy size={15} strokeWidth={2.2} className="shrink-0 mt-0.5 text-violet" />
          <p className="text-[13px] text-ink-muted leading-snug">{product.note}</p>
        </div>
      </div>

      {/* Частые вопросы */}
      <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2.5">Частые вопросы</p>
      <div className="space-y-2">
        {product.faq.map((f, i) => (
          <motion.div
            key={f.key}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1], delay: 0.12 + i * 0.04 }}
          >
            <AccordionItem
              icon={FAQ_ICONS[f.icon] || KeyRound}
              title={f.title}
              open={openFaq === f.key}
              onToggle={() => toggleFaq(f.key)}
            >
              {f.body}
            </AccordionItem>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Вкладка «Мои сертификаты» ───

function MineSection({ product, certs, onOpen, onBuy }) {
  return (
    <div className="px-5 pt-2 pb-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">Мои сертификаты</h1>
        <p className="mt-1 text-[16px] text-ink-muted leading-snug">Купленные коды — всегда под рукой</p>
      </motion.div>

      {certs.length === 0 ? (
        <div className="mt-5 rounded-xl bg-bg-card p-6 text-center">
          <Gift size={28} strokeWidth={1.6} className="mx-auto mb-3 text-ink-soft" />
          <p className="text-[14px] text-ink-muted">Пока пусто.<br />Купи первый сертификат — он появится здесь.</p>
          <button
            onClick={() => { tg.hapticImpact('light'); onBuy(); }}
            className="mt-4 h-[44px] px-6 rounded-full bg-violet text-white text-[14px] font-semibold shadow-fly-sm"
          >
            Купить
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {certs.map((c, i) => (
            <motion.button
              key={c.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1], delay: 0.06 + i * 0.05 }}
              whileTap={{ scale: 0.985 }}
              onClick={() => { tg.hapticImpact('light'); onOpen(c); }}
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl bg-bg-card text-left active:bg-violet/5"
            >
              <BrandBadge product={product} size={44} className="shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-bold text-ink truncate">{product.cardName} · {c.face}</p>
                <p className="mt-0.5 text-[12px] text-ink-muted truncate">
                  {c.date}{c.status === 'gifted' && c.giftedTo ? ` · подарен @${c.giftedTo}` : ''}
                </p>
              </div>
              <span className={cn('shrink-0 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full', STATUS_CFG[c.status].cls)}>
                {STATUS_CFG[c.status].label}
              </span>
              <ChevronRight size={16} strokeWidth={2} className="shrink-0 text-ink-soft" />
            </motion.button>
          ))}
        </div>
      )}

      <p className="mt-6 px-2 text-[12px] text-ink-soft text-center leading-relaxed">
        Тапни по сертификату — код, статус и «подарить другу»
      </p>
    </div>
  );
}

// ─── Детали сертификата + подарить ───

function CertDetailSheet({ product, cert, onGifted }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [giftMode, setGiftMode] = useState(false);
  const timersRef = useRef([]);

  useEffect(() => () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  const copy = () => {
    try { navigator.clipboard.writeText(cert.code); } catch (e) { /* noop */ }
    tg.hapticImpact('light');
    setCopied(true);
    timersRef.current.push(window.setTimeout(() => setCopied(false), 1500));
  };

  if (giftMode) {
    return (
      <GiftForm
        product={product}
        title={`${product.cardName} · ${cert.face}`}
        cta="Отправить подарок"
        onSend={(handle) => onGifted(cert.id, handle)}
      />
    );
  }

  const masked = `${cert.code.slice(0, 4)}-••••-••••-${cert.code.slice(-4)}`;

  return (
    <div className="pt-2 pb-2">
      <div className="flex items-center gap-3">
        <BrandBadge product={product} size={48} className="shrink-0" />
        <div className="flex-1 min-w-0">
          <h2 className="text-[18px] font-bold text-ink leading-tight truncate">{product.cardName} · {cert.face}</h2>
          <p className="text-[12px] text-ink-muted truncate">{cert.date}</p>
        </div>
        <span className={cn('shrink-0 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full', STATUS_CFG[cert.status].cls)}>
          {STATUS_CFG[cert.status].label}
        </span>
      </div>

      <div className="mt-4 rounded-xl bg-ink text-white px-4 py-4 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-white/60">Код</p>
        <p className="mt-2 text-[18px] font-bold tracking-[0.06em] tabular-nums">{revealed ? cert.code : masked}</p>
        <div className="mt-3 flex items-center justify-center gap-2">
          <button
            onClick={() => { tg.hapticImpact('light'); setRevealed((v) => !v); }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/15 text-[13px] font-semibold active:bg-white/25 transition-colors"
          >
            {revealed ? <EyeOff size={14} strokeWidth={2.2} /> : <Eye size={14} strokeWidth={2.2} />}
            {revealed ? 'Скрыть' : 'Показать'}
          </button>
          <button
            onClick={copy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/15 text-[13px] font-semibold active:bg-white/25 transition-colors"
          >
            {copied ? <Check size={14} strokeWidth={2.5} /> : <Copy size={14} strokeWidth={2.2} />}
            {copied ? 'Скопировано' : 'Скопировать'}
          </button>
        </div>
      </div>

      {cert.status === 'gifted' && cert.giftedTo && (
        <div className="mt-3 px-4 py-3 rounded-xl bg-violet/10">
          <p className="text-[13px] text-ink leading-snug">
            Подарен <b>@{cert.giftedTo}</b> — код уехал получателю в Telegram
          </p>
        </div>
      )}

      {cert.status === 'active' && (
        <motion.button
          whileTap={{ scale: 0.985 }}
          onClick={() => { tg.hapticImpact('medium'); setGiftMode(true); }}
          className="mt-4 w-full h-[52px] rounded-full text-[15px] font-semibold bg-violet text-white shadow-fly-md active:bg-violet-deep transition-colors inline-flex items-center justify-center gap-2"
        >
          <Gift size={18} strokeWidth={2.2} />
          Подарить другу
        </motion.button>
      )}
    </div>
  );
}

// ─── Форма подарка ───

function GiftForm({ product, title, cta, onSend }) {
  const [recipient, setRecipient] = useState('');
  const [message, setMessage] = useState('');
  const [phase, setPhase] = useState('idle');
  const timersRef = useRef([]);

  useEffect(() => () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  const handle = recipient.trim().replace(/^@+/, '');
  const valid = handle.length >= 3;

  const submit = () => {
    if (!valid || phase !== 'idle') return;
    tg.hapticImpact('medium');
    setPhase('submitting');
    timersRef.current.push(window.setTimeout(() => {
      setPhase('done');
      tg.hapticNotify('success');
      onSend(handle, message.trim());
    }, 800));
  };

  if (phase === 'done') {
    return (
      <div className="pt-6 pb-6 flex flex-col items-center text-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="w-16 h-16 rounded-full bg-violet text-white grid place-items-center shadow-fly-md"
        >
          <Gift size={26} strokeWidth={2.4} />
        </motion.div>
        <h2 className="mt-4 text-[20px] font-bold text-ink">Подарок отправлен</h2>
        <p className="mt-1 text-[14px] text-ink-muted">@{handle} получит код и твоё сообщение в Telegram</p>
      </div>
    );
  }

  return (
    <div className="pt-2 pb-2">
      <h2 className="text-[20px] font-bold text-ink leading-tight">Подарить сертификат</h2>
      <p className="mt-1 text-[14px] text-ink-muted leading-snug">{title}</p>

      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Telegram-аккаунт получателя</p>
      <div className="flex items-center gap-2 px-4 h-[56px] rounded-xl bg-bg-card focus-within:bg-violet/5 transition-colors">
        <AtSign size={18} strokeWidth={2} className="text-ink-soft" />
        <input
          type="text" inputMode="text" autoCapitalize="none" autoCorrect="off"
          value={recipient} onChange={(e) => setRecipient(e.target.value)}
          placeholder="username" autoFocus
          className="flex-1 bg-transparent outline-none text-[16px] font-medium text-ink placeholder:text-ink-soft"
        />
      </div>
      <PickRecipientButton service={product.key} url="https://t.me/ullubiewbot" text="Дарю тебе подарок в Fly" />

      <p className="mt-5 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Сообщение (необязательно)</p>
      <textarea
        value={message} onChange={(e) => setMessage(e.target.value.slice(0, 120))} rows={2}
        placeholder="С днём рождения"
        className="w-full px-4 py-3 rounded-xl bg-bg-card focus:bg-violet/5 focus:outline-none text-[14px] text-ink placeholder:text-ink-soft resize-none transition-colors"
      />
      <p className="mt-1 text-right text-[11px] text-ink-soft tabular-nums">{message.length} / 120</p>

      <motion.button
        whileTap={valid && phase === 'idle' ? { scale: 0.985 } : undefined}
        onClick={submit}
        disabled={!valid || phase !== 'idle'}
        className={cn(
          'mt-5 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors',
          valid && phase === 'idle' ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep' : 'bg-bg-card text-ink-soft'
        )}
      >
        {phase === 'submitting' ? 'Отправка…' : cta}
      </motion.button>
    </div>
  );
}

// ─── Оплата: себе / в подарок → СБП / Крипта / Зарубеж → код ───

const DEMO_CODE = 'X4F7Q-29MKT-8HLBW';

function PaySheet({ product, denom, mode, onClose, onPurchased }) {
  const payFor = mode;
  const [method, setMethod] = useState('sbp');
  const [recipient, setRecipient] = useState('');
  const [message, setMessage] = useState('');
  const [phase, setPhase] = useState('form');
  const [copied, setCopied] = useState(false);
  const timersRef = useRef([]);

  useEffect(() => () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  const handle = recipient.trim().replace(/^@+/, '');
  const giftValid = payFor === 'self' || handle.length >= 3;

  const submit = () => {
    if (phase !== 'form' || !giftValid) return;
    tg.hapticImpact('medium');
    setPhase('submitting');
    timersRef.current.push(window.setTimeout(() => {
      setPhase('done');
      tg.hapticNotify('success');
      onPurchased({
        id: `c${Date.now()}`,
        face: denom.face,
        rub: denom.rub,
        date: new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' }),
        status: payFor === 'gift' ? 'gifted' : 'active',
        code: DEMO_CODE,
        giftedTo: payFor === 'gift' ? handle : undefined,
      });
    }, 900));
  };

  const copy = () => {
    try { navigator.clipboard.writeText(DEMO_CODE); } catch (e) { /* noop */ }
    tg.hapticImpact('light');
    setCopied(true);
    timersRef.current.push(window.setTimeout(() => setCopied(false), 1500));
  };

  if (phase === 'done') {
    if (payFor === 'gift') {
      return (
        <div className="pt-6 pb-2 flex flex-col items-center text-center">
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="w-16 h-16 rounded-full bg-violet text-white grid place-items-center shadow-fly-md"
          >
            <Gift size={26} strokeWidth={2.4} />
          </motion.div>
          <h2 className="mt-4 text-[20px] font-bold text-ink">Подарок отправлен</h2>
          <p className="mt-1 text-[14px] text-ink-muted">@{handle} получит код и твоё сообщение в Telegram</p>
          <button
            onClick={onClose}
            className="mt-5 w-full h-[52px] rounded-full text-[15px] font-semibold bg-violet text-white shadow-fly-md active:bg-violet-deep transition-colors"
          >
            Готово
          </button>
        </div>
      );
    }
    return (
      <div className="pt-4 pb-2">
        <div className="flex flex-col items-center text-center">
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="w-16 h-16 rounded-full bg-violet text-white grid place-items-center shadow-fly-md"
          >
            <Check size={28} strokeWidth={3} />
          </motion.div>
          <h2 className="mt-4 text-[20px] font-bold text-ink">Оплата прошла</h2>
          <p className="mt-1 text-[14px] text-ink-muted">{product.cardName} · {denom.face} — код ниже</p>
        </div>

        <div className="mt-5 rounded-xl bg-ink text-white px-4 py-4 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-white/60">Код</p>
          <p className="mt-2 text-[20px] font-bold tracking-[0.08em] tabular-nums">{DEMO_CODE}</p>
          <button
            onClick={copy}
            className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/15 text-[13px] font-semibold active:bg-white/25 transition-colors"
          >
            {copied ? <Check size={14} strokeWidth={2.5} /> : <Copy size={14} strokeWidth={2.2} />}
            {copied ? 'Скопировано' : 'Скопировать код'}
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-bg-card overflow-hidden">
          {product.steps.map((step, i) => (
            <div key={i} className={cn('flex items-start gap-3 px-4 py-3')}>
              <span className="shrink-0 w-6 h-6 rounded-lg bg-violet/10 text-violet grid place-items-center text-[12px] font-bold">{i + 1}</span>
              <p className="text-[13px] text-ink-muted leading-snug pt-0.5">{step}</p>
            </div>
          ))}
        </div>

        <p className="mt-3 px-2 text-[12px] text-ink-soft text-center">Код сохранён в «Моих сертификатах»</p>

        <button
          onClick={onClose}
          className="mt-3 w-full h-[52px] rounded-full text-[15px] font-semibold bg-violet text-white shadow-fly-md active:bg-violet-deep transition-colors"
        >
          Готово
        </button>
      </div>
    );
  }

  return (
    <div className="pt-2 pb-2">
      <h2 className="text-[20px] font-bold text-ink leading-tight">
        {payFor === 'gift' ? 'Подарить сертификат' : 'Оплата'}
      </h2>
      <p className="mt-1 text-[14px] text-ink-muted leading-snug">
        {product.cardName} · {denom.face} · <span className="font-semibold text-ink">{fmtRub(denom.rub)}</span>
      </p>

      {payFor === 'gift' && (
        <>
          <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Telegram-аккаунт получателя</p>
          <div className="flex items-center gap-2 px-4 h-[52px] rounded-xl bg-bg-card focus-within:bg-violet/5 transition-colors">
            <AtSign size={18} strokeWidth={2} className="text-ink-soft" />
            <input
              type="text" inputMode="text" autoCapitalize="none" autoCorrect="off"
              value={recipient} onChange={(e) => setRecipient(e.target.value)}
              placeholder="username"
              className="flex-1 bg-transparent outline-none text-[15px] font-medium text-ink placeholder:text-ink-soft"
            />
          </div>
          <PickRecipientButton service={product.key} url="https://t.me/ullubiewbot" text="Дарю тебе подарок в Fly" />
          <textarea
            value={message} onChange={(e) => setMessage(e.target.value.slice(0, 120))} rows={2}
            placeholder="Сообщение к подарку (необязательно)"
            className="mt-2 w-full px-4 py-3 rounded-xl bg-bg-card focus:bg-violet/5 focus:outline-none text-[14px] text-ink placeholder:text-ink-soft resize-none transition-colors"
          />
        </>
      )}

      <p className="mt-4 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-2">Способ оплаты</p>
      <div className="space-y-2">
        <MethodRow
          icon={<Wallet size={20} strokeWidth={2} />}
          title="Баланс FLY" subtitle="оплата с баланса кошелька"
          selected={method === 'balance'} onClick={() => { tg.hapticImpact('light'); setMethod('balance'); }}
        />
        <MethodRow
          icon={<CreditCard size={20} strokeWidth={2} />}
          title="СБП" subtitle="с любого банка, без комиссии"
          selected={method === 'sbp'} onClick={() => { tg.hapticImpact('light'); setMethod('sbp'); }}
        />
        <MethodRow
          icon={<Coins size={20} strokeWidth={2} />}
          title="Крипта" subtitle="USDT · TON · BTC"
          selected={method === 'crypto'} onClick={() => { tg.hapticImpact('light'); setMethod('crypto'); }}
        />
        <MethodRow
          icon={<Globe2 size={20} strokeWidth={2} />}
          title="Зарубежная карта" subtitle="Visa / Mastercard не РФ"
          selected={method === 'foreign'} onClick={() => { tg.hapticImpact('light'); setMethod('foreign'); }}
        />
      </div>

      <motion.button
        whileTap={phase === 'form' && giftValid ? { scale: 0.985 } : undefined}
        onClick={submit}
        disabled={phase !== 'form' || !giftValid}
        className={cn(
          'mt-5 w-full h-[52px] rounded-full text-[15px] font-semibold transition-colors',
          phase === 'form' && giftValid ? 'bg-violet text-white shadow-fly-md active:bg-violet-deep' : 'bg-bg-card text-ink-soft'
        )}
      >
        {phase === 'submitting'
          ? 'Создаём счёт…'
          : payFor === 'gift' && !giftValid
            ? 'Введи username получателя'
            : payFor === 'gift'
              ? `Оплатить и подарить · ${fmtRub(denom.rub)}`
              : `Оплатить ${fmtRub(denom.rub)}`}
      </motion.button>
    </div>
  );
}

function MethodRow({ icon, title, subtitle, selected, onClick }) {
  return (
    <motion.button
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-left transition-colors',
        selected ? 'bg-violet/15' : 'bg-bg-card active:bg-violet/5'
      )}
    >
      <div className={cn('shrink-0 w-11 h-11 rounded-xl grid place-items-center', selected ? 'bg-violet text-white' : 'bg-violet/10 text-violet')}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-bold text-ink">{title}</p>
        <p className="mt-0.5 text-[12px] text-ink-muted">{subtitle}</p>
      </div>
      <div className={cn('shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center', selected ? 'border-violet bg-violet' : 'border-line-card')}>
        {selected && <Check size={12} strokeWidth={3} className="text-white" />}
      </div>
    </motion.button>
  );
}

export default AppleGifts;
