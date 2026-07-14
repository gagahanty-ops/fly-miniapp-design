import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Navigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Zap, Bitcoin, Globe, Wallet, Check, AlertCircle, Mail, User, Phone, MapPin, Languages,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { AutoRenewNotice, LegalNotice } from '../components/AutoRenewNotice';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { useCardRates } from '../lib/cbrRate';
import { getBalance, issueCard, getKycStatus, getCardIssuePending } from '../api';
import { cardsTariffsMock } from '../data/cardsMocks';
import { goBack } from '../lib/nav';
import {
  openBotPayment,
  preparePaymentWindow,
  closePreparedPaymentWindow,
  rememberPaymentUrl,
  recallPaymentUrl,
  safePaymentRedirectUrl,
} from '../lib/payFlow';

// Дизайнерские фейсы карт: 1=premium(gold), 2=travel(blue), 3=business(violet)
const FACE_IMG = {
  premium: '/card1_face.webp',
  travel: '/card2_face.webp',
  business: '/card3_face.webp',
};

// Имена карт — дословно из Xmind заказчика.
const BANNER_NAME = {
  premium: 'Физическая карта',
  travel: 'Карта для путешествий',
  business: 'Карта для подписок',
};

// Тематическая амбиентность страницы (акцент / мягкий тон / свечение) по
// тарифу. Реальные фейсы карт остаются в полном цвете — красим только
// фон-подсветку и текстовые акценты. Стиль «Плати по миру»: чисто и премиально.
const THEME = {
  premium: { accent: '#D6B36B', soft: 'rgba(214,179,107,0.14)', blob: 'rgba(214,179,107,0.22)' },
  travel: { accent: '#8FA8F5', soft: 'rgba(126,155,240,0.14)', blob: 'rgba(126,155,240,0.25)' },
  business: { accent: '#8A7CFF', soft: 'rgba(138,124,255,0.14)', blob: 'rgba(138,124,255,0.25)' },
};

const METHODS = [
  { key: 'sbp', icon: Zap, title: 'СБП', subtitle: 'Без комиссии' },
  { key: 'crypto', icon: Bitcoin, title: 'Криптовалюта', subtitle: 'USDT, BTC, ETH' },
  { key: 'foreign', icon: Globe, title: 'Зарубежная карта', subtitle: 'Visa · Mastercard' },
];

function cardIssueErrorMessage(err) {
  const msg = (err?.message || '').trim();
  if (!msg) {
    return 'Не удалось оформить карту. Попробуйте ещё раз или напишите в поддержку.';
  }
  if (msg.startsWith('Недостаточно средств')) return msg;
  if (msg.includes('способ оплаты пока недоступен')) return msg;
  if (msg.startsWith('Request failed: 429')) {
    return 'Слишком много попыток. Подождите около часа или напишите в поддержку.';
  }
  if (/kyc/i.test(msg)) return 'Сначала пройдите верификацию (KYC).';
  if (msg.startsWith('provider error') || msg.startsWith('Request failed:')) {
    return 'Не удалось оформить карту. Попробуйте ещё раз или напишите в поддержку.';
  }
  return msg;
}

const EMAIL_RE = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

// CardsPro отбрасывает регистрации с российскими почтами — провайдер
// блокирует .ru TLD и Яндекс целиком (включая yandex.com). Проще проверять
// домены здесь, чем разбираться с 4xx-ответом из CardsPro.
const RUSSIAN_MAIL_DOMAINS = /@([^@\s]+\.ru|yandex\.com)$/i;

function isRussianMail(email) {
  return RUSSIAN_MAIL_DOMAINS.test(email);
}

const RU_NAME_RE = /^[А-ЯЁа-яё\s\-]{2,}$/;
const LAT_NAME_RE = /^[A-Za-z\s\-]{2,}$/;
const PHONE_RE = /^[+\d][\d\s\-()]{6,}$/;

function CardCheckout() {
  const { tariffId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const issuePendingId = searchParams.get('issue');
  const tariff = cardsTariffsMock.find((t) => t.id === tariffId);
  const requiresShipping = !!tariff?.requiresShipping;
  const initialStep = requiresShipping ? 'shipping' : 'email';
  const [step, setStep] = useState(initialStep);     // 'shipping' → 'email' → 'pay'
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState(null);
  const [method, setMethod] = useState('sbp');
  const [balance, setBalance] = useState(null);
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [email, setEmail] = useState('');         // Каждый выпуск — свежий ввод
  const [emailTouched, setEmailTouched] = useState(false);
  const [pendingIssue, setPendingIssue] = useState(null);
  const [pendingPaymentUrl, setPendingPaymentUrl] = useState(null);
  const [awaitingGateway, setAwaitingGateway] = useState(false);
  const { rates } = useCardRates();

  // Поля доставки (только для физических карт)
  const [shipFirstName, setShipFirstName] = useState('');
  const [shipLastName, setShipLastName] = useState('');
  const [shipFirstNameLat, setShipFirstNameLat] = useState('');
  const [shipLastNameLat, setShipLastNameLat] = useState('');
  const [shipPhone, setShipPhone] = useState('');
  const [shipAddress, setShipAddress] = useState('');
  const [shipTouched, setShipTouched] = useState(false);
  // Anti-double-submit: setState async (~150ms на ре-рендер с disabled),
  // ref синхронный — отбивает «дабл-тап» по MainButton.
  const payingRef = useRef(false);

  const shipFirstNameOk = RU_NAME_RE.test(shipFirstName.trim());
  const shipLastNameOk = RU_NAME_RE.test(shipLastName.trim());
  const shipFirstNameLatOk = LAT_NAME_RE.test(shipFirstNameLat.trim());
  const shipLastNameLatOk = LAT_NAME_RE.test(shipLastNameLat.trim());
  const shipPhoneOk = PHONE_RE.test(shipPhone.trim());
  const shipAddressOk = shipAddress.trim().length >= 10;
  const shippingOk =
    shipFirstNameOk && shipLastNameOk && shipFirstNameLatOk
    && shipLastNameLatOk && shipPhoneOk && shipAddressOk;

  useEffect(() => {
    getBalance().then(setBalance).catch(() => {});
    return () => { payingRef.current = false; };
  }, []);

  const pollIssue = useCallback(async () => {
    if (!issuePendingId) return;
    try {
      const p = await getCardIssuePending(issuePendingId);
      setPendingIssue(p);
      if (p.status === 'paid' && p.card) {
        tg.hapticNotify('success');
        setDone(true);
        setAwaitingGateway(false);
        setPaying(false);
        payingRef.current = false;
        setTimeout(() => navigate('/cards', { replace: true }), 1400);
      } else if (p.status === 'failed' || p.status === 'canceled') {
        setError(
          p.status === 'canceled'
            ? 'Оплата отменена. Попробуйте снова.'
            : 'Не удалось выпустить карту после оплаты. Средства возвращены на баланс FLY.',
        );
        setAwaitingGateway(false);
        setPaying(false);
        payingRef.current = false;
        tg.hapticNotify('error');
      }
    } catch (_) {
      /* keep polling */
    }
  }, [issuePendingId, navigate]);

  useEffect(() => {
    if (!issuePendingId) return;
    setStep('pay');
    setAwaitingGateway(true);
    const saved = recallPaymentUrl(issuePendingId);
    if (saved) setPendingPaymentUrl(saved);
    pollIssue();
  }, [issuePendingId, pollIssue]);

  useEffect(() => {
    if (!issuePendingId || done) return;
    if (pendingIssue?.status === 'paid') return;
    const t = setInterval(pollIssue, 4000);
    return () => clearInterval(t);
  }, [issuePendingId, pendingIssue?.status, done, pollIssue]);

  // Гейт KYC: до выпуска любой карты юзер обязан пройти Sumsub. Один раз
  // прошёл — открыты все карты. Если ещё не прошёл — редиректим в /cards/kyc.
  const [kycChecked, setKycChecked] = useState(false);
  useEffect(() => {
    let cancelled = false;
    getKycStatus()
      .then((s) => {
        if (cancelled) return;
        if (s.status !== 'approved') {
          navigate(`/cards/kyc/${tariffId}`, { replace: true });
        } else {
          setKycChecked(true);
        }
      })
      .catch(() => {
        // Если статус не получили — не блокируем поток (на /issue сработает
        // серверный гейт 403). Пускаем дальше, юзер увидит ошибку при оплате.
        if (!cancelled) setKycChecked(true);
      });
    return () => { cancelled = true; };
  }, [tariffId, navigate]);

  if (!tariff) return <Navigate to="/cards/select" replace />;
  if (!kycChecked) return <Screen contentClassName="pb-cta-screen" />;

  const price = tariff.priceRub;
  const theme = THEME[tariff.id];
  const balanceNum = balance ? parseFloat(balance.balance) : 0;
  const balanceEnough = balanceNum >= price;
  const emailTrimmed = email.trim();
  const emailValid = EMAIL_RE.test(emailTrimmed);
  const emailRussian = emailValid && isRussianMail(emailTrimmed);
  const emailOk = emailValid && !emailRussian;

  const handleBack = () => {
    if (step === 'pay') {
      setError(null);
      setStep('email');
      return;
    }
    if (step === 'email' && requiresShipping) {
      setError(null);
      setStep('shipping');
      return;
    }
    goBack(navigate);
  };

  const handleContinue = () => {
    if (step === 'shipping') {
      setShipTouched(true);
      if (!shippingOk) {
        setError('Заполните все поля доставки корректно');
        tg.hapticNotify('error');
        return;
      }
      setError(null);
      tg.hapticImpact('light');
      setStep('email');
      return;
    }
    if (!emailValid) {
      setEmailTouched(true);
      setError('Введите корректный email');
      tg.hapticNotify('error');
      return;
    }
    if (emailRussian) {
      setEmailTouched(true);
      setError('Почта русская — провайдер её не примет. Используйте Gmail или любую другую.');
      tg.hapticNotify('error');
      return;
    }
    setError(null);
    tg.hapticImpact('light');
    setStep('pay');
  };

  const handlePay = async () => {
    // Синхронная защита от двойного нажатия — setState не успевает выставить
    // disabled на MainButton за один тик, ref гарантированно отсекает второй
    // вызов прежде, чем POST /issue уйдёт в сеть.
    if (payingRef.current) return;
    payingRef.current = true;
    if (!emailOk) {
      payingRef.current = false;
      setEmailTouched(true);
      setError(
        emailRussian
          ? 'Почта русская — провайдер её не примет. Используйте Gmail или любую другую.'
          : 'Укажи корректный email для привязки к карте'
      );
      tg.hapticNotify('error');
      setStep('email');
      return;
    }
    if (requiresShipping && !shippingOk) {
      payingRef.current = false;
      setShipTouched(true);
      setError('Заполните все поля доставки корректно');
      tg.hapticNotify('error');
      setStep('shipping');
      return;
    }
    setPaying(true);
    setError(null);
    const prepared = preparePaymentWindow();
    try {
      tg.hapticImpact('heavy');
      const res = await issueCard({
        productCode: tariff.productCode,
        amount: tariff.depositAmount,
        currency: tariff.currency,
        email: emailTrimmed.toLowerCase(),
        cardName: tariff.name,
        payment_method: method,
        tariffId,
        ...(requiresShipping ? {
          delivery: {
            firstName: shipFirstName.trim(),
            lastName: shipLastName.trim(),
            firstNameLat: shipFirstNameLat.trim(),
            lastNameLat: shipLastNameLat.trim(),
            phone: shipPhone.trim(),
            address: shipAddress.trim(),
          },
        } : {}),
      });

      if (res.card) {
        closePreparedPaymentWindow(prepared);
        tg.hapticNotify('success');
        setDone(true);
        setTimeout(() => navigate('/cards', { replace: true }), 1400);
        return;
      }

      if (res.status === 'pending' && res.pending_id) {
        const payUrl = safePaymentRedirectUrl(res);
        if (payUrl) {
          rememberPaymentUrl(res.pending_id, res);
          setPendingPaymentUrl(payUrl);
          openBotPayment(res, tg, prepared);
          setAwaitingGateway(true);
          navigate(`/cards/checkout/${tariffId}?issue=${res.pending_id}`, { replace: true });
          return;
        }
        closePreparedPaymentWindow(prepared);
        setError('Не удалось получить ссылку на оплату');
        tg.hapticNotify('error');
        return;
      }

      closePreparedPaymentWindow(prepared);
      setError('Не удалось оформить карту. Попробуйте ещё раз.');
      tg.hapticNotify('error');
    } catch (err) {
      closePreparedPaymentWindow(prepared);
      if (import.meta.env?.DEV) console.warn('card.issue failed', err);
      setError(cardIssueErrorMessage(err));
      if (err?.message?.startsWith('Недостаточно средств')) {
        getBalance().then(setBalance).catch(() => {});
      }
      tg.hapticNotify('error');
    } finally {
      setPaying(false);
      payingRef.current = false;
    }
  };

  return (
    <>
      <Screen contentClassName="pb-cta-screen">
        <PageHeader
          onBack={handleBack}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          <div className="flex items-center justify-center" style={{ height: 120 }}>
            <div className="relative" style={{ width: 120, height: 120 }}>
              <div className="absolute inset-0 rounded-full" style={{ background: theme.soft }} />
              <div className="absolute inset-[16px] rounded-full" style={{ background: theme.blob }} />
              <div className="absolute inset-[32px] rounded-full shadow-fly-md flex items-center justify-center" style={{ background: theme.accent }}>
                <span className="text-[24px] font-bold text-white leading-none">
                  {step === 'shipping' ? '2' : step === 'email' ? (requiresShipping ? '3' : '2') : (requiresShipping ? '4' : '3')}
                </span>
              </div>
            </div>
          </div>

          <h2 className="mt-2 text-[22px] font-bold text-ink text-center tracking-tight">
            {step === 'shipping'
              ? 'Данные для доставки'
              : step === 'email'
                ? 'Email для карты'
                : 'Оплата'}
          </h2>
          <p className="mt-1.5 text-[14px] text-ink-muted text-center leading-snug">
            {step === 'shipping'
              ? 'Заполните ФИО на русском и латинице, телефон и адрес — доставим карту в ваш город'
              : step === 'email'
                ? 'На него придут реквизиты и SMS-коды'
                : 'Выберите способ оплаты и подтвердите заказ'}
          </p>

          {/* Итог заказа — реальная дизайнерская карта на чистой премиум-подложке
              (стиль «Плати по миру»): глянцевый фейс + мягкое тематическое свечение. */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative mt-5 rounded-2xl overflow-hidden border border-line-card bg-bg-card"
            style={{ boxShadow: '0 14px 32px -18px rgba(0,0,0,0.45)' }}
          >
            {/* Мягкое тематическое свечение в углу — фон-подсветка, не перекрашивает контент */}
            <div
              aria-hidden
              className="pointer-events-none absolute -right-6 -top-10 w-40 h-40 rounded-full blur-2xl"
              style={{ background: theme.blob }}
            />
            <div className="relative p-4 flex items-center gap-4">
              {/* Реальный дизайнерский фейс карты — крупно и глянцево */}
              <div
                className="shrink-0 overflow-hidden"
                style={{ width: 108, height: 68, borderRadius: 12, boxShadow: '0 8px 20px -8px rgba(0,0,0,0.5)' }}
              >
                <img src={FACE_IMG[tariff.id]} alt="" className="block w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-bold text-ink leading-tight">{BANNER_NAME[tariff.id]}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-semibold tabular-nums" style={{ color: theme.accent }}>
                    {rates[tariff.id]}
                  </span>
                  {tariff.id === 'premium' && (
                    <span
                      className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full shrink-0 leading-none"
                      style={{ background: 'rgba(214,179,107,0.18)', color: '#D6B36B' }}
                    >
                      Лучший курс
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[22px] font-bold text-ink tabular-nums leading-none">
                  {price.toLocaleString('ru-RU')} ₽
                </p>
              </div>
            </div>
          </motion.div>

          {step === 'shipping' && (
            <ShippingForm
              firstName={shipFirstName} setFirstName={setShipFirstName}
              lastName={shipLastName} setLastName={setShipLastName}
              firstNameLat={shipFirstNameLat} setFirstNameLat={setShipFirstNameLat}
              lastNameLat={shipLastNameLat} setLastNameLat={setShipLastNameLat}
              phone={shipPhone} setPhone={setShipPhone}
              address={shipAddress} setAddress={setShipAddress}
              touched={shipTouched}
              fields={{
                firstNameOk: shipFirstNameOk,
                lastNameOk: shipLastNameOk,
                firstNameLatOk: shipFirstNameLatOk,
                lastNameLatOk: shipLastNameLatOk,
                phoneOk: shipPhoneOk,
                addressOk: shipAddressOk,
              }}
            />
          )}

          {step === 'email' && (
            <>
              <p className="mt-5 text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
                Email
              </p>
              <div className={cn(
                'flex items-center gap-3 px-4 h-[52px] rounded-xl bg-bg-card border transition-colors',
                (emailTouched && !emailValid) || emailRussian
                  ? 'border-error'
                  : 'border-line-card focus-within:border-violet',
              )}>
                <Mail size={16} strokeWidth={2} className="text-ink-soft shrink-0" />
                <input
                  type="email"
                  inputMode="email"
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value.slice(0, 120))}
                  onBlur={() => setEmailTouched(true)}
                  autoFocus
                  className="flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-soft focus:outline-none"
                />
              </div>
              {emailRussian ? (
                <p className="mt-1.5 text-[12px] leading-snug text-error">
                  Почта русская — провайдер её не примет. Введите любую другую (например, Gmail).
                </p>
              ) : emailTouched && !emailValid ? (
                <p className="mt-1.5 text-[12px] leading-snug text-error">
                  Введите корректный email
                </p>
              ) : (
                <p className="mt-1.5 text-[12px] leading-snug text-ink-soft">
                  Привяжем к карте — на него придут уведомления провайдера
                </p>
              )}
              <p className="mt-1 text-[11px] leading-snug text-ink-soft">
                Российские почты не принимаются — yandex.ru, mail.ru, list.ru, rambler.ru и др.
              </p>
            </>
          )}

          {step === 'pay' && (
            <div className="mt-5 flex items-center gap-2 px-4 h-[44px] rounded-xl bg-violet/5 border border-violet/15">
              <Mail size={14} strokeWidth={2.2} className="text-violet shrink-0" />
              <p className="text-[13px] text-ink truncate flex-1 min-w-0">{emailTrimmed}</p>
              <button
                onClick={() => { tg.hapticImpact('light'); setStep('email'); }}
                className="text-[12px] font-semibold text-violet shrink-0"
              >
                Изменить
              </button>
            </div>
          )}

          {step === 'pay' && awaitingGateway && (
            <motion.div className="mt-5 rounded-xl bg-violet/5 border border-violet/20 p-4">
              <p className="text-[14px] font-semibold text-ink">Ожидаем оплату</p>
              <p className="mt-1 text-[13px] text-ink-muted leading-snug">
                После оплаты карта выпустится автоматически. Если окно закрылось — откройте ссылку снова.
              </p>
              {pendingPaymentUrl && (
                <button
                  type="button"
                  onClick={() => {
                    tg.hapticImpact('light');
                    openBotPayment({ payment_url: pendingPaymentUrl }, tg);
                  }}
                  className="mt-3 text-[13px] font-semibold text-violet"
                >
                  Перейти к оплате
                </button>
              )}
            </motion.div>
          )}

          {/* Payment methods (только на шаге оплаты) */}
          {step === 'pay' && !awaitingGateway && (<>
          <p className="mt-5 text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-2">
            Способ оплаты
          </p>
          <div className="rounded-xl bg-bg-card overflow-hidden">
            <button
              onClick={() => { tg.hapticImpact('light'); setMethod('balance'); }}
              disabled={!balanceEnough}
              className={cn(
                'w-full flex items-center gap-4 px-4 py-4 transition-colors border-b border-line-card text-left disabled:opacity-50',
                method === 'balance' ? 'bg-violet/5' : 'active:bg-lavender-tint/40',
              )}
            >
              <span className={cn(
                'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                method === 'balance' ? 'bg-violet text-white' : 'bg-violet/10 text-violet',
              )}>
                <Wallet size={18} strokeWidth={2} />
              </span>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-[14px] font-semibold text-ink">С баланса</p>
                <p className="text-[12px] text-ink-muted mt-0.5">
                  {balance ? `Доступно: ${balanceNum.toFixed(2)} ₽` : 'Загрузка…'}
                  {balance && !balanceEnough && (
                    <span className="text-error ml-1">· недостаточно</span>
                  )}
                </p>
              </div>
              <div className={cn(
                'w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors shrink-0',
                method === 'balance' ? 'bg-violet border-violet' : 'border-line-divider bg-bg',
              )}>
                {method === 'balance' && <Check size={10} strokeWidth={3} className="text-white" />}
              </div>
            </button>

            {METHODS.map((m, i) => {
              const Icon = m.icon;
              const isSel = method === m.key;
              return (
                <button
                  key={m.key}
                  onClick={() => {
                    tg.hapticImpact('light');
                    setMethod(m.key);
                  }}
                  className={cn(
                    'w-full flex items-center gap-4 px-4 py-4 transition-colors text-left',
                    i < METHODS.length - 1 && 'border-b border-line-card',
                    isSel ? 'bg-violet/5' : 'active:bg-lavender-tint/40',
                  )}
                >
                  <span className={cn(
                    'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                    isSel ? 'bg-violet text-white' : 'bg-violet/10 text-violet',
                  )}>
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <div className="flex-1 min-w-0 text-left">
                    <p className="text-[14px] font-semibold text-ink">{m.title}</p>
                    <p className="text-[12px] text-ink-muted mt-0.5">{m.subtitle}</p>
                  </div>
                  <div className={cn(
                    'w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors shrink-0',
                    isSel ? 'bg-violet border-violet' : 'border-line-divider bg-bg',
                  )}>
                    {isSel && <Check size={10} strokeWidth={3} className="text-white" />}
                  </div>
                </button>
              );
            })}
          </div>

          {method === 'balance' ? <AutoRenewNotice /> : <LegalNotice className="mt-3" />}
          </>)}

          {error && (
            <motion.div className="mt-3 flex items-start gap-2.5 p-3.5 rounded-xl bg-error/10 border border-error/20">
              <AlertCircle size={16} strokeWidth={2.2} className="text-error mt-0.5 shrink-0" />
              <p className="text-[13px] text-error leading-snug">{error}</p>
            </motion.div>
          )}

          {done && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-3 flex items-center gap-2.5 p-3.5 rounded-xl bg-success/10 border border-success/20"
            >
              <Check size={16} strokeWidth={2.5} className="text-success shrink-0" />
              <p className="text-[13px] text-success leading-snug font-semibold">
                Оплата принята. Карта выпускается — реквизиты придут на {emailTrimmed}.
              </p>
            </motion.div>
          )}
        </div>
      </Screen>

      <MainButton
        text={
          done
            ? 'Готово'
            : awaitingGateway
              ? 'Ожидаем оплату…'
              : step === 'shipping' || step === 'email'
                ? 'Продолжить'
                : paying
                  ? 'Обработка…'
                  : requiresShipping
                    ? `Заказать за ${price.toLocaleString('ru-RU')} ₽`
                    : `Оплатить ${price.toLocaleString('ru-RU')} ₽`
        }
        onClick={step === 'pay' && !awaitingGateway ? handlePay : handleContinue}
        loading={paying && !awaitingGateway}
        disabled={
          done
          || awaitingGateway
          || (step === 'shipping' && !shippingOk)
          || (step === 'email' && !emailOk)
          || (step === 'pay' && (paying || !emailOk || (method === 'balance' && !balanceEnough)))
        }
        visible
        color={done ? 'success' : 'violet'}
      />

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

function ShippingField({ icon: Icon, label, value, onChange, placeholder, ok, touched, inputMode, autoCapitalize, maxLength, hint, errorText }) {
  const invalid = touched && !ok;
  return (
    <div className="mt-3">
      <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-1.5">{label}</p>
      <div className={cn(
        'flex items-center gap-3 px-4 h-[52px] rounded-xl bg-bg-card border transition-colors',
        invalid ? 'border-error' : 'border-line-card focus-within:border-violet',
      )}>
        <Icon size={16} strokeWidth={2} className="text-ink-soft shrink-0" />
        <input
          type="text"
          inputMode={inputMode}
          autoCapitalize={autoCapitalize}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, maxLength || 120))}
          className="flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-soft focus:outline-none"
        />
      </div>
      {invalid && errorText && (
        <p className="mt-1 text-[12px] leading-snug text-error">{errorText}</p>
      )}
      {!invalid && hint && (
        <p className="mt-1 text-[12px] leading-snug text-ink-soft">{hint}</p>
      )}
    </div>
  );
}

function ShippingForm({
  firstName, setFirstName, lastName, setLastName,
  firstNameLat, setFirstNameLat, lastNameLat, setLastNameLat,
  phone, setPhone, address, setAddress,
  touched, fields,
}) {
  return (
    <>
      <ShippingField
        icon={User} label="Имя (русский)" placeholder="Иван"
        value={firstName} onChange={setFirstName} maxLength={64}
        ok={fields.firstNameOk} touched={touched}
        errorText="Введите имя кириллицей"
      />
      <ShippingField
        icon={User} label="Фамилия (русский)" placeholder="Иванов"
        value={lastName} onChange={setLastName} maxLength={64}
        ok={fields.lastNameOk} touched={touched}
        errorText="Введите фамилию кириллицей"
      />
      <ShippingField
        icon={Languages} label="Имя (латиница)" placeholder="Ivan"
        value={firstNameLat} onChange={setFirstNameLat} maxLength={64}
        ok={fields.firstNameLatOk} touched={touched}
        hint="Будет напечатано на пластике"
        errorText="Введите имя латиницей"
      />
      <ShippingField
        icon={Languages} label="Фамилия (латиница)" placeholder="Ivanov"
        value={lastNameLat} onChange={setLastNameLat} maxLength={64}
        ok={fields.lastNameLatOk} touched={touched}
        errorText="Введите фамилию латиницей"
      />
      <ShippingField
        icon={Phone} label="Телефон" placeholder="+7 999 123-45-67"
        value={phone} onChange={setPhone} inputMode="tel" maxLength={32}
        ok={fields.phoneOk} touched={touched}
        errorText="Введите телефон с кодом страны"
      />
      <div className="mt-3">
        <p className="text-[11px] font-bold text-ink-soft uppercase tracking-wider mb-1.5">
          Адрес доставки
        </p>
        <div className={cn(
          'flex items-start gap-3 px-4 py-3 rounded-xl bg-bg-card border transition-colors',
          touched && !fields.addressOk ? 'border-error' : 'border-line-card focus-within:border-violet',
        )}>
          <MapPin size={16} strokeWidth={2} className="text-ink-soft shrink-0 mt-1" />
          <textarea
            rows={2}
            placeholder="Город, улица, дом, квартира, индекс"
            value={address}
            onChange={(e) => setAddress(e.target.value.slice(0, 512))}
            className="flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-soft focus:outline-none resize-none"
          />
        </div>
        {touched && !fields.addressOk && (
          <p className="mt-1 text-[12px] leading-snug text-error">
            Укажите подробный адрес доставки
          </p>
        )}
      </div>
    </>
  );
}

export default CardCheckout;
