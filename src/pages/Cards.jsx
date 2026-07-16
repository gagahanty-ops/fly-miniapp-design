import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Plus, ChevronRight, ShieldCheck, Loader2, AlertTriangle } from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { CardTopupSheet } from '../components/sheets/CardTopupSheet';
import { CardMaintenanceSheet } from '../components/sheets/CardMaintenanceSheet';
import { CardCarousel } from '../components/cards/CardCarousel';
import { TransactionList } from '../components/cards/TransactionList';
import { useTheme } from '../ThemeContext';
import { getMyCards, getCardTransactions, deleteCard, claimCardGift } from '../api';
import { mapBackendCard } from '../lib/cards-storage';
import { tg } from '../lib/tg';
import { goBack } from '../lib/nav';

const REFRESH_MS = 5000;

function Cards() {
  const navigate = useNavigate();
  const [activeIdx, setActiveIdx] = useState(0);
  const [topupOpen, setTopupOpen] = useState(false);
  const [cardTopupOpen, setCardTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingSan, setDeletingSan] = useState(null);
  const [maintBusy, setMaintBusy] = useState(false);
  const [maintenanceOpen, setMaintenanceOpen] = useState(false);
  // Активный «идёт пополнение» — для анимации баланса на карте.
  // { san, prevBalance, startedAt }
  const [topup, setTopup] = useState(null);
  // Залипает на короткое время после финиша, чтобы AnimatedBalance показал
  // правильный исход (success → flash+галочка, timeout/cancel → тихо гаснет).
  const [topupOutcome, setTopupOutcome] = useState(null);
  // Оптимистичная транзакция-«Пополнение» — показываем в «Последних операциях»
  // сразу после сабмита, пока реальная не подтянется с бэка через webhook.
  const [optimisticTx, setOptimisticTx] = useState(null);
  // Ref на актуальный список карт — чтобы при старте топапа взять самый свежий
  // баланс, а не закрытый в коллбэке через render-cycle.
  const cardsRef = useRef(cards);
  useEffect(() => { cardsRef.current = cards; }, [cards]);

  const handleDeleteCard = async (card) => {
    // У pending/failed карт san может отсутствовать — используем локальный id.
    const key = card?.san || (card?.backendId != null ? String(card.backendId) : null);
    if (!key) return;
    if (deletingSan) return;
    const msg = card.status === 'pending'
      ? 'Отменить выпуск и убрать карту из списка?'
      : 'Удалить карту из приложения? Транзакции по ней тоже сотрутся.';
    if (!window.confirm(msg)) return;
    tg.hapticImpact('medium');
    setDeletingSan(key);
    try {
      await deleteCard(key);
      tg.hapticNotify('success');
      setCards((prev) => prev.filter((c) => (c.san || String(c.backendId)) !== key));
      setActiveIdx(0);
    } catch (e) {
      tg.hapticNotify('error');
      alert(e?.message || 'Не удалось удалить карту');
    } finally {
      setDeletingSan(null);
    }
  };

  const handlePayMaintenance = () => {
    const card = cardsRef.current[activeIdx];
    if (!card?.san) return;
    tg.hapticImpact('light');
    setMaintenanceOpen(true);
  };

  const handleMaintenancePaid = async () => {
    setMaintBusy(true);
    try {
      const rows = await getMyCards();
      const mapped = Array.isArray(rows) ? rows.map(mapBackendCard) : [];
      setCards(mapped);
    } catch {
      // tolerated — следующий poll подтянет
    } finally {
      setMaintBusy(false);
    }
  };

  // Poll /cards/my пока есть карты в статусе pending (бэк подтянет статус из
  // CardsPro), чтобы UI «выпускается → активна» обновился без перезагрузки.
  const hasPending = cards.some((c) => c.status === 'pending');
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const rows = await getMyCards();
        if (cancelled) return;
        const mapped = Array.isArray(rows) ? rows.map(mapBackendCard) : [];
        setCards(mapped);
        setError(null);
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Не удалось загрузить карты');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    // Поллим только если есть pending или вообще нет карт. Активные карты
    // обновляются по фокусу.
    const shouldPoll = hasPending || cards.length === 0;
    const id = shouldPoll ? setInterval(load, REFRESH_MS) : null;

    const onFocus = () => load();
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      if (id) clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPending, cards.length]);

  // Нет карт → сразу на оформление (оффер). Юзер: «если у меня нету карты,
  // меня сразу перекидывает на раздел, где карта оформляется». Ждём конца
  // первой загрузки, чтобы не мигнуть пустым хабом.
  useEffect(() => {
    if (!loading && cards.length === 0) {
      navigate('/cards/select', { replace: true });
    }
  }, [loading, cards.length, navigate]);

  // Поллинг баланса карты после топапа: 1.2 сек × до 12 сек.
  // Финишируем когда баланс карты вырос относительно зафиксированного prevBalance.
  useEffect(() => {
    if (!topup?.san) return;
    let cancelled = false;
    let intervalId = 0;

    const finish = (outcome) => {
      if (cancelled) return;
      setTopupOutcome(outcome);
      setTopup(null);
      // На успехе ставим у оптимистичной транзакции зелёный статус, потом
      // снимаем — реальная подтянется на следующем тике или со свежим recentTx.
      if (outcome === 'success') {
        setOptimisticTx((prev) => (prev ? { ...prev, status: 'success' } : prev));
      }
      // Гасим outcome чуть дольше DONE_HOLD_MS в AnimatedBalance (1.1с),
      // чтобы пропс точно дошёл до перехода pending→false.
      setTimeout(() => {
        setTopupOutcome(null);
        setOptimisticTx(null);
      }, 1500);
    };

    const tick = async () => {
      try {
        const [rows, txs] = await Promise.all([
          getMyCards(),
          getCardTransactions({ san: topup.san, limit: 6 }).catch(() => null),
        ]);
        if (cancelled) return;
        const mapped = Array.isArray(rows) ? rows.map(mapBackendCard) : [];
        setCards(mapped);
        if (Array.isArray(txs)) setRecentTx(txs);
        const fresh = mapped.find((c) => c.san === topup.san);
        if (!fresh) {
          // Карта пропала из списка — тихо завершаем без галочки.
          finish(null);
          return;
        }
        if (Number(fresh.balance) > Number(topup.prevBalance) + 0.005) {
          tg.hapticNotify('success');
          finish('success');
        }
      } catch (_) {}
    };

    tick();
    intervalId = setInterval(tick, 1200);
    const timeoutId = setTimeout(() => finish('timeout'), 12000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      clearTimeout(timeoutId);
    };
  }, [topup?.san, topup?.prevBalance, topup?.startedAt]);

  const hasCards = cards.length > 0;
  const safeIdx = Math.min(activeIdx, Math.max(0, cards.length - 1));
  const activeCard = hasCards ? cards[safeIdx] : null;
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const SCENE_BG_DARK = {
    premium:  'radial-gradient(96% 50% at 50% -6%, rgba(196,150,66,.5), transparent 58%), linear-gradient(180deg,#161005 0%,#08060a 72%)',
    travel:   'radial-gradient(96% 50% at 50% -6%, rgba(60,102,200,.55), transparent 58%), linear-gradient(180deg,#0b1123 0%,#08080f 72%)',
    business: 'radial-gradient(96% 50% at 50% -6%, rgba(140,110,235,.55), transparent 58%), linear-gradient(180deg,#0f0a1e 0%,#08060f 72%)',
    _default: 'radial-gradient(92% 46% at 50% -8%, rgba(120,110,200,.42), transparent 60%), linear-gradient(180deg,#0d0b18 0%,#07070d 72%)',
  };
  const SCENE_BG_LIGHT = {
    premium:  'radial-gradient(120% 68% at 50% -12%, rgba(224,182,110,.34), transparent 62%), linear-gradient(180deg,#faf3e4 0%,#f0e5cd 100%)',
    travel:   'radial-gradient(120% 68% at 50% -12%, rgba(120,150,232,.32), transparent 62%), linear-gradient(180deg,#eef1fb 0%,#e2e7f6 100%)',
    business: 'radial-gradient(120% 68% at 50% -12%, rgba(150,120,240,.32), transparent 62%), linear-gradient(180deg,#f1edfc 0%,#e6dff7 100%)',
    _default: 'radial-gradient(120% 68% at 50% -12%, rgba(140,130,220,.28), transparent 62%), linear-gradient(180deg,#eef0fa 0%,#e4e2f4 100%)',
  };
  const _sceneMap = isDark ? SCENE_BG_DARK : SCENE_BG_LIGHT;
  const sceneBg = activeCard ? (_sceneMap[activeCard.tariffId] || _sceneMap._default) : null;
  const panelStyle = !activeCard ? undefined : (isDark
    ? { background: 'rgba(255,255,255,0.065)', border: '1px solid rgba(255,255,255,0.12)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.11), 0 20px 44px -26px rgba(0,0,0,0.75)' }
    : { background: '#ffffff', border: '1px solid rgba(30,24,70,0.07)', boxShadow: '0 16px 38px -16px rgba(45,35,110,0.26), 0 3px 8px -4px rgba(45,35,110,0.13), inset 0 1px 0 rgba(255,255,255,0.9)' });
  // Ключ для DELETE и для трекинга «идёт удаление» — san, либо локальный id
  // (у failed/issuing карт san=null, тогда трекать надо по backendId).
  const activeKey = activeCard ? (activeCard.san || String(activeCard.backendId)) : null;
  const isDeleting = activeKey != null && deletingSan === activeKey;
  const isPending = !!activeCard && activeCard.status === 'pending';
  const isBlocked = !!activeCard && (activeCard.status === 'blocked' || activeCard.status === 'failed');
  const isGift = !!activeCard && activeCard.status === 'gift';
  const needsMaintenance = !!activeCard && !!activeCard.requiresMaintenance;
  const isLocked = isPending || isBlocked || isGift;
  const [claiming, setClaiming] = useState(false);

  const [recentTx, setRecentTx] = useState([]);
  const [txLoading, setTxLoading] = useState(false);

  // Список для UI: оптимистичная транзакция сверху, если есть и относится к
  // активной карте. Реальную (когда подтянется) подменяем без мигания —
  // дедуп по совпадению типа/суммы/близкому времени можно не делать, оптимистик
  // живёт всего 1.5с после успеха.
  const displayedTx = useMemo(() => {
    if (!optimisticTx) return recentTx;
    if (activeCard?.san && optimisticTx.san !== activeCard.san) return recentTx;
    return [optimisticTx, ...recentTx];
  }, [optimisticTx, recentTx, activeCard?.san]);

  useEffect(() => {
    if (!activeCard || isLocked || !activeCard.san) return;
    let cancelled = false;
    setTxLoading(true);
    getCardTransactions({ san: activeCard.san, limit: 6 })
      .then((rows) => { if (!cancelled) setRecentTx(Array.isArray(rows) ? rows : []); })
      .catch(() => { if (!cancelled) setRecentTx([]); })
      .finally(() => { if (!cancelled) setTxLoading(false); });
    return () => { cancelled = true; };
  }, [activeCard?.san, isLocked]);

  // Пока не знаем, есть ли карты, — не показываем хаб «Мои карты» вообще
  // (без этого при входе мелькал пустой хаб перед редиректом на оффер).
  if (loading && !hasCards) {
    return (
      <Screen showBgImage sceneBg={sceneBg}>
        <div className="min-h-[60dvh] grid place-items-center">
          <div
            className="w-7 h-7 rounded-full border-2 border-violet/25 border-t-violet animate-spin"
            aria-label="Загрузка"
          />
        </div>
      </Screen>
    );
  }

  return (
    <>
      <Screen showBgImage sceneBg={sceneBg}>
        <PageHeader
          onBack={() => goBack(navigate)}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
          onHistory={() => navigate('/cards/history')}
          onGifts={() => navigate('/cards/gifts')}
        />

        <div className="pt-1 pb-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="px-5 mb-5 flex items-end justify-between gap-3"
          >
            <div className="min-w-0">
              <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">Мои карты</h1>
              <p className="mt-1 text-[13px] text-ink-muted leading-snug">
                {hasCards
                  ? `${cards.length} ${cards.length === 1 ? 'активная карта' : 'активные карты'}`
                  : loading ? 'Загружаем…' : 'Оформи первую карту'}
              </p>
            </div>
            {hasCards && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => { tg.hapticImpact('light'); navigate('/cards/select'); }}
                aria-label="Оформить новую карту"
                className="shrink-0 inline-flex items-center gap-1 h-9 pl-2.5 pr-3.5 rounded-full bg-bg-card border border-line-card text-violet text-[13px] font-semibold"
              >
                <Plus size={15} strokeWidth={2.5} />
                <span>Карта</span>
              </motion.button>
            )}
          </motion.div>

          {error && !hasCards && (
            <div className="px-5 mb-4 text-[13px] text-error">{error}</div>
          )}

          {hasCards ? (
            <>
              <CardCarousel
                cards={cards}
                activeIndex={safeIdx}
                onActiveChange={setActiveIdx}
                topupSan={topup?.san ?? null}
                topupStartedAt={topup?.startedAt ?? null}
                topupOutcome={topupOutcome}
              />

              {isPending ? (
                <>
                  <StatusCallout
                    tone="violet"
                    icon={<Loader2 size={22} strokeWidth={2.2} className="animate-spin" />}
                    title="Карта выпускается"
                    hint="Обычно занимает до минуты."
                  />
                  <div className="px-5 mt-3 flex justify-center">
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      disabled={isDeleting}
                      onClick={() => handleDeleteCard(activeCard)}
                      className="text-[13px] font-semibold text-ink-soft underline-offset-2 hover:underline disabled:opacity-50"
                    >
                      {isDeleting ? 'Отменяем…' : 'Отменить выпуск'}
                    </motion.button>
                  </div>
                </>
              ) : isBlocked ? (
                <>
                  <StatusCallout
                    tone="error"
                    icon={<ShieldCheck size={22} strokeWidth={2.2} />}
                    title={activeCard.status === 'failed' ? 'Не удалось выпустить' : 'Карта заблокирована'}
                    hint={activeCard.status === 'failed'
                      ? 'Можно удалить эту запись и попробовать ещё раз.'
                      : 'Карта закрыта на стороне провайдера. Запись можно удалить из списка.'}
                  />
                  <div className="px-5 mt-3 flex justify-center">
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      disabled={isDeleting}
                      onClick={() => handleDeleteCard(activeCard)}
                      className="text-[13px] font-semibold text-error/90 underline-offset-2 hover:underline disabled:opacity-50"
                    >
                      {isDeleting ? 'Удаляем…' : 'Удалить карту'}
                    </motion.button>
                  </div>
                </>
              ) : isGift ? (
                <>
                  <StatusCallout
                    tone="violet"
                    icon={<ShieldCheck size={22} strokeWidth={2.2} />}
                    title={`Подарок от ${activeCard.senderDisplay || 'друга'}`}
                    hint={
                      activeCard.message
                        ? `«${activeCard.message}»`
                        : `Стартовый баланс $${Number(activeCard.amountUsd ?? 0).toFixed(2)}. ${
                            activeCard.requiresKyc
                              ? 'Пройдите верификацию, чтобы выпустить карту.'
                              : 'Нажмите принять, чтобы выпустить карту.'
                          }`
                    }
                  />
                  <div className="px-5 mt-4">
                    <ActionButton
                      label={
                        claiming
                          ? 'Активируем…'
                          : activeCard.requiresKyc
                            ? 'Пройти верификацию'
                            : 'Принять подарок'
                      }
                      variant="primary"
                      className="w-full"
                      onClick={async () => {
                        if (claiming) return;
                        if (activeCard.requiresKyc) {
                          navigate(`/cards/kyc?giftId=${activeCard.giftId}`);
                          return;
                        }
                        setClaiming(true);
                        try {
                          await claimCardGift(activeCard.giftId);
                          tg.hapticNotify('success');
                          const rows = await getMyCards();
                          const mapped = Array.isArray(rows) ? rows.map(mapBackendCard) : [];
                          setCards(mapped);
                          setActiveIdx(0);
                        } catch (e) {
                          tg.hapticNotify('error');
                          alert(e?.message || 'Не удалось активировать подарок');
                        } finally {
                          setClaiming(false);
                        }
                      }}
                    />
                  </div>
                </>
              ) : needsMaintenance ? (
                <>
                  <StatusCallout
                    tone="warning"
                    icon={<AlertTriangle size={22} strokeWidth={2.2} />}
                    title="Истёк год обслуживания"
                    hint={`Оплатите ${activeCard.maintenanceFeeRub.toLocaleString('ru-RU')} ₽ с FLY-баланса, чтобы продлить карту ещё на год.`}
                  />
                  <div className="px-5 mt-4">
                    <ActionButton
                      label={maintBusy
                        ? 'Оплачиваем…'
                        : `Оплатить обслуживание · ${activeCard.maintenanceFeeRub.toLocaleString('ru-RU')} ₽`}
                      variant="primary"
                      className="w-full"
                      onClick={handlePayMaintenance}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="px-5 mt-5 grid grid-cols-2 gap-2">
                    <ActionButton
                      label="Пополнить"
                      variant="primary"
                      onClick={() => setCardTopupOpen(true)}
                    />
                    <ActionButton
                      label="Реквизиты"
                      onClick={() => navigate(`/cards/${activeCard.id}`)}
                    />
                  </div>

                  <div className="mx-5 mt-3 flex items-start gap-2.5 p-3 rounded-xl bg-warning/10 border border-warning/30">
                    <AlertTriangle size={14} strokeWidth={2.2} className="text-warning shrink-0 mt-0.5" />
                    <p className="text-[12px] text-ink leading-snug">
                      Мы крайне рекомендуем всегда держать на балансе хотя бы пару долларов.
                    </p>
                  </div>

                  <div className="mt-7 mx-5">
                    <div className="flex items-center justify-between mb-2">
                      <h2 className="text-[16px] font-bold text-ink leading-tight">Последние операции</h2>
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        onClick={() => { tg.hapticImpact('light'); navigate('/cards/history'); }}
                        className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-violet"
                      >
                        Все
                        <ChevronRight size={14} strokeWidth={2.5} />
                      </motion.button>
                    </div>
                    <div className="rounded-xl overflow-hidden" style={panelStyle}>
                      {txLoading
                        ? <div className="px-5 py-8 text-center text-[13px] text-ink-soft">Загружаем…</div>
                        : <TransactionList transactions={displayedTx} />
                      }
                    </div>
                  </div>
                </>
              )}
            </>
          ) : !loading ? (
            <PlaceholderCard onClick={() => { tg.hapticImpact('medium'); navigate('/cards/select'); }} />
          ) : null}
        </div>
      </Screen>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet allowCard onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={cardTopupOpen} onClose={() => setCardTopupOpen(false)}>
        <CardTopupSheet
          card={activeCard}
          onClose={() => setCardTopupOpen(false)}
          onTopupSuccess={(usd) => {
            if (!activeCard?.san) return;
            // Берём свежий баланс из ref (фоновый поллер мог обновить cards).
            const latest = cardsRef.current.find((c) => c.san === activeCard.san);
            const startedAt = Date.now();
            setTopup({
              san: activeCard.san,
              prevBalance: Number(latest?.balance ?? activeCard.balance) || 0,
              startedAt,
            });
            // Время в UTC: TransactionList сдвинет в MSK сам (UTC+3).
            const iso = new Date(startedAt).toISOString();
            const amount = Number(usd) || 0;
            setOptimisticTx({
              id: `optimistic-${startedAt}`,
              type: 'topup',
              status: 'pending',
              merchant: 'Пополнение',
              date: iso.slice(0, 10),
              time: iso.slice(11, 16),
              amount,
              currency: 'USD',
              billAmount: amount,
              billCurrency: activeCard.currency || 'USD',
              cardId: activeCard.id,
              san: activeCard.san,
            });
          }}
        />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
      <Sheet open={maintenanceOpen} onClose={() => setMaintenanceOpen(false)}>
        <CardMaintenanceSheet
          card={activeCard}
          onClose={() => setMaintenanceOpen(false)}
          onPaid={() => { handleMaintenancePaid(); setMaintenanceOpen(false); }}
        />
      </Sheet>
    </>
  );
}

function StatusCallout({ tone, icon, title, hint }) {
  const toneClasses = {
    violet: 'bg-violet/10 text-violet',
    warning: 'bg-warning/10 text-warning',
    error: 'bg-error/10 text-error',
  }[tone] || 'bg-violet/10 text-violet';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
      className="px-5 mt-6"
    >
      <div className="rounded-2xl bg-bg-card border border-line-card p-5 flex flex-col items-center text-center">
        <span className={`w-12 h-12 rounded-2xl grid place-items-center ${toneClasses}`}>
          {icon}
        </span>
        <h3 className="mt-3 text-[15px] font-bold text-ink leading-tight">{title}</h3>
        <p className="mt-1.5 text-[12px] text-ink-muted leading-snug max-w-[280px]">{hint}</p>
      </div>
    </motion.div>
  );
}

function PlaceholderCard({ onClick }) {
  return (
    <div className="px-5">
      <motion.button
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
        whileTap={{ scale: 0.985 }}
        onClick={onClick}
        aria-label="Оформить карту"
        className="relative w-full mx-auto max-w-[340px] rounded-xl overflow-hidden text-white flex flex-col items-center justify-center"
        style={{
          background: 'rgba(255, 255, 255, 0.10)',
          backdropFilter: 'blur(40px) brightness(1.05)',
          WebkitBackdropFilter: 'blur(40px) brightness(1.05)',
          border: '1px solid rgba(255, 255, 255, 0.25)',
          boxShadow:
            'inset 0 1px 0 rgba(255, 255, 255, 0.55), inset 0 -1px 0 rgba(255, 255, 255, 0.05), 0 20px 56px -20px rgba(109, 75, 255, 0.35)',
          aspectRatio: '1.7 / 1',
        }}
      >
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(135deg, rgba(138,111,255,0.55) 0%, rgba(109,75,255,0.45) 55%, rgba(82,50,230,0.55) 100%)',
            opacity: 0.55,
          }}
        />
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-px pointer-events-none z-20"
          style={{ background: 'linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.90) 35%, rgba(255,255,255,0.70) 65%, transparent 95%)' }}
        />
        <div
          aria-hidden
          className="absolute -top-10 -right-10 w-40 h-40 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(220,180,255,0.30) 0%, transparent 65%)' }}
        />
        <div
          aria-hidden
          className="absolute -bottom-12 -left-10 w-44 h-44 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(100,70,200,0.22) 0%, transparent 65%)' }}
        />

        <div className="relative flex flex-col items-center gap-3">
          <span className="grid place-items-center w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm border border-white/30">
            <Plus size={28} strokeWidth={2.4} />
          </span>
          <span className="text-[15px] font-semibold tracking-tight">Оформить карту</span>
        </div>
      </motion.button>
    </div>
  );
}

function ActionButton({ label, icon: Icon, variant = 'default', onClick, className }) {
  const isPrimary = variant === 'primary';
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      onClick={() => { tg.hapticImpact('light'); onClick(); }}
      className={`h-11 px-5 rounded-xl text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
        isPrimary
          ? 'bg-violet text-white shadow-fly-sm active:bg-violet-deep'
          : 'bg-bg-card border border-line-card text-ink active:bg-violet/5'
      } ${className || ''}`}
    >
      {Icon && <Icon size={15} strokeWidth={2.4} />}
      <span>{label}</span>
    </motion.button>
  );
}

export default Cards;
