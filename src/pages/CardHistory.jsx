import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Inbox } from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { CardTopupSheet } from '../components/sheets/CardTopupSheet';
import { TransactionList } from '../components/cards/TransactionList';
import { FilterChip } from '../components/cards/FilterChip';
import { getLocalCards } from '../lib/cards-storage';
import { getCardTransactions } from '../api';
import { tg } from '../lib/tg';
import { goBack } from '../lib/nav';

const TYPE_LABELS = {
  purchase: 'Покупки',
  topup: 'Пополнения',
  refund: 'Возвраты',
  fee: 'Комиссии',
};

function CardHistory() {
  const navigate = useNavigate();
  const [topupOpen, setTopupOpen] = useState(false);
  const [cardTopupOpen, setCardTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [cardFilter, setCardFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [showCardPicker, setShowCardPicker] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);

  const [allTx, setAllTx] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cards] = useState(() => getLocalCards());

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getCardTransactions({ limit: 500 })
      .then((rows) => { if (!cancelled) setAllTx(Array.isArray(rows) ? rows : []); })
      .catch(() => { if (!cancelled) setAllTx([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    return allTx.filter((tx) => {
      if (cardFilter !== 'all' && tx.cardId !== cardFilter) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      return true;
    });
  }, [allTx, cardFilter, typeFilter]);

  const filtersActive = cardFilter !== 'all' || typeFilter !== 'all';

  const cardChipLabel = cardFilter === 'all'
    ? 'Карта'
    : `•• ${cards.find((c) => c.id === cardFilter)?.lastFour ?? ''}`;

  const typeChipLabel = typeFilter === 'all' ? 'Тип' : TYPE_LABELS[typeFilter];

  return (
    <>
      <Screen>
        <PageHeader
          onBack={() => goBack(navigate, '/cards')}
          onProfile={() => navigate('/profile')}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-4">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">История транзакций</h1>
            <p className="mt-1 text-[14px] text-ink-muted leading-snug">Последние операции по картам</p>
          </motion.div>

          <div
            className="mt-4 flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: 'none' }}
          >
            <FilterChip
              label="Все"
              active={!filtersActive}
              onClick={() => { setCardFilter('all'); setTypeFilter('all'); }}
            />
            <FilterChip
              label={cardChipLabel}
              active={cardFilter !== 'all'}
              withDropdown
              onClick={() => setShowCardPicker(true)}
            />
            <FilterChip
              label={typeChipLabel}
              active={typeFilter !== 'all'}
              withDropdown
              onClick={() => setShowTypePicker(true)}
            />
          </div>

          {filtersActive && filtered.length > 0 && (
            <p className="mt-3 ml-2 text-[12px] text-ink-muted">
              Найдено: {filtered.length} {filtered.length === 1 ? 'операция' : 'операций'}
            </p>
          )}
        </div>

        {loading ? (
          <div className="px-safe py-10 text-center text-[14px] text-ink-soft">Загружаем…</div>
        ) : filtered.length > 0 ? (
          <TransactionList transactions={filtered} />
        ) : (
          <div className="px-safe py-10 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-xl bg-violet/10 grid place-items-center text-violet">
              <Inbox size={28} strokeWidth={1.8} />
            </div>
            <h2 className="mt-4 text-[18px] font-bold text-ink">Пока нет операций</h2>
            <p className="mt-1 text-[14px] text-ink-muted leading-snug">
              {filtersActive
                ? 'По выбранным фильтрам ничего не найдено'
                : 'Здесь появится история твоих покупок'}
            </p>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => { tg.hapticImpact('light'); setCardTopupOpen(true); }}
              className="mt-5 h-11 px-5 rounded-full bg-violet text-white text-[14px] font-semibold shadow-fly-sm active:bg-violet-deep"
            >
              Пополнить карту
            </motion.button>
          </div>
        )}
      </Screen>

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet allowCard onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={cardTopupOpen} onClose={() => setCardTopupOpen(false)}>
        <CardTopupSheet
          card={cardFilter !== 'all' ? cards.find((c) => c.id === cardFilter) : null}
          onClose={() => setCardTopupOpen(false)}
        />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>

      <Sheet open={showCardPicker} onClose={() => setShowCardPicker(false)}>
        <div className="pt-2 pb-2">
          <h2 className="text-[20px] font-bold text-ink">Выбрать карту</h2>
          <div className="mt-4 space-y-2">
            <PickerOption
              label="Все карты"
              selected={cardFilter === 'all'}
              onClick={() => { setCardFilter('all'); setShowCardPicker(false); }}
            />
            {cards.map((c) => (
              <PickerOption
                key={c.id}
                label={`${c.name} · •• ${c.lastFour}`}
                selected={cardFilter === c.id}
                onClick={() => { setCardFilter(c.id); setShowCardPicker(false); }}
              />
            ))}
          </div>
        </div>
      </Sheet>

      <Sheet open={showTypePicker} onClose={() => setShowTypePicker(false)}>
        <div className="pt-2 pb-2">
          <h2 className="text-[20px] font-bold text-ink">Тип операции</h2>
          <div className="mt-4 space-y-2">
            <PickerOption
              label="Все типы"
              selected={typeFilter === 'all'}
              onClick={() => { setTypeFilter('all'); setShowTypePicker(false); }}
            />
            {Object.keys(TYPE_LABELS).map((t) => (
              <PickerOption
                key={t}
                label={TYPE_LABELS[t]}
                selected={typeFilter === t}
                onClick={() => { setTypeFilter(t); setShowTypePicker(false); }}
              />
            ))}
          </div>
        </div>
      </Sheet>
    </>
  );
}

function PickerOption({ label, selected, onClick }) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={() => { tg.hapticImpact('light'); onClick(); }}
      className={`w-full flex items-center justify-between p-3.5 rounded-xl text-left transition-colors ${
        selected ? 'bg-violet/10 border border-violet' : 'bg-bg-card border border-transparent'
      }`}
    >
      <span className="text-[14px] font-semibold text-ink">{label}</span>
      <span className={`shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center ${
        selected ? 'border-violet bg-violet' : 'border-line-card'
      }`}>
        {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
      </span>
    </motion.button>
  );
}

export default CardHistory;
