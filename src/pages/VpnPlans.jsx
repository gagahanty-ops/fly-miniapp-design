import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wifi,
  Smartphone,
  Calendar,
  Check,
  Info,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/ui/Sheet';
import { PageHeader } from '../components/tg/PageHeader';
import { MainButton } from '../components/tg/MainButton';
import { SupportSheet } from '../components/sheets/SupportSheet';
import { TopupSheet } from '../components/sheets/TopupSheet';
import { tg } from '../lib/tg';
import { cn } from '../lib/cn';
import { VPN_TIERS, getSavedSelection, saveSelection, calcSavings } from '../data/vpnPlans';
import { goBack } from '../lib/nav';

const PLAN_BADGES = {
  '1m': null,
  '3m': { label: 'Хит', tone: 'violet' },
  '6m': { label: 'Популярный', tone: 'violet-solid' },
  '12m': { label: 'Выгодно', tone: 'success' },
};

function TierTab({ tier, active, onClick }) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      onClick={() => { tg.hapticSelection(); onClick(); }}
      className={cn(
        'flex flex-col items-center justify-center py-2.5 px-2 rounded-md transition-all duration-base ease-fly',
        active
          ? 'bg-gradient-to-br from-violet to-violet-deep text-white shadow-fly-sm'
          : 'text-ink-muted'
      )}
    >
      <span className={cn('text-[13px] font-bold leading-tight', active ? 'text-white' : 'text-ink')}>
        {tier.label}
      </span>
    </motion.button>
  );
}

function PlanRow({ tier, plan, selected, onSelect }) {
  const saving = calcSavings(tier, plan);
  const badge = PLAN_BADGES[plan.id];
  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      onClick={() => { tg.hapticSelection(); onSelect(plan.id); }}
      className={cn(
        'relative w-full rounded-xl p-4 text-left flex items-center gap-3 transition-all duration-base ease-fly bg-bg-card',
        selected ? 'ring-2 ring-violet shadow-fly-sm' : 'ring-1 ring-line-card'
      )}
    >
      {badge && (
        <span
          className={cn(
            'absolute -top-2 right-3 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full',
            badge.tone === 'success' && 'bg-success text-white',
            badge.tone === 'violet' && 'bg-violet/15 text-violet',
            badge.tone === 'violet-solid' && 'bg-violet text-white'
          )}
        >
          {badge.label}
        </span>
      )}
      <span
        className={cn(
          'shrink-0 w-6 h-6 rounded-full grid place-items-center transition-colors',
          selected ? 'bg-violet text-white' : 'bg-bg border border-line-card text-transparent'
        )}
      >
        <Check size={14} strokeWidth={3} />
      </span>

      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-bold text-ink leading-tight">{plan.label}</p>
        <div className="mt-1.5 flex items-center gap-3 text-[12px] text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <Smartphone size={12} strokeWidth={2} className="text-violet" />
            {tier.devices} шт
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar size={12} strokeWidth={2} className="text-violet" />
            {plan.months} мес.
          </span>
          <span className="inline-flex items-center gap-1">
            <Wifi size={12} strokeWidth={2} className="text-violet" />
            ∞
          </span>
        </div>
      </div>

      <div className="text-right shrink-0 flex flex-col items-end">
        <p className="text-[17px] font-bold text-ink leading-none tabular-nums">
          {plan.total.toLocaleString('ru-RU')} ₽
        </p>
        <p className="text-[11px] text-ink-soft mt-1 tabular-nums">{plan.perMonth} ₽/мес</p>
        {saving > 0 && (
          <span className="mt-1.5 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-success/15 text-success">
            −{saving}%
          </span>
        )}
      </div>
    </motion.button>
  );
}

function VpnPlans() {
  const navigate = useNavigate();
  const saved = getSavedSelection();
  const [tierId, setTierId] = useState(saved.tierId);
  const [selected, setSelected] = useState(saved.planId);
  const [topupOpen, setTopupOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  useEffect(() => { saveSelection(tierId, selected); }, [tierId, selected]);

  const tier = VPN_TIERS.find((t) => t.id === tierId) || VPN_TIERS[0];
  const current = tier.plans.find((p) => p.id === selected) || tier.plans[2];

  const handleBuy = () => {
    navigate(`/vpn/checkout?tier=${tierId}&plan=${selected}`);
  };

  return (
    <>
      <Screen contentClassName="pb-cta-screen">
        <PageHeader
          onBack={() => goBack(navigate)}
          onTopup={() => setTopupOpen(true)}
          onSupport={() => setSupportOpen(true)}
        />

        <div className="px-safe pt-2 pb-8">
          <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">Тарифы</h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">Цены фиксированы, без скрытых платежей</p>

          {/* Tier tabs */}
          <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-3">
            Тариф
          </p>
          <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-xl bg-bg-card border border-line-card">
            {VPN_TIERS.map((t) => (
              <TierTab key={t.id} tier={t} active={tierId === t.id} onClick={() => setTierId(t.id)} />
            ))}
          </div>

          {/* Tier facts */}
          <TierFacts tier={tier} />

          {/* Plans list */}
          <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider mb-4">
            Все тарифы
          </p>
          <div className="space-y-3">
            {tier.plans.map((p) => (
              <PlanRow
                key={p.id}
                tier={tier}
                plan={p}
                selected={selected === p.id}
                onSelect={setSelected}
              />
            ))}
          </div>

          {/* LTE quota note */}
          {tier.lte_gb > 0 && (
            <div className="mt-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-bg-card border border-violet/20">
              <Info size={16} strokeWidth={2} className="text-violet shrink-0 mt-0.5" />
              <p className="text-[13px] text-ink-muted leading-snug">
                На все серверы — трафик без ограничений. Для LTE-сервера включено{' '}
                <span className="font-semibold text-ink">{tier.lte_gb} ГБ</span> в месяц.
              </p>
            </div>
          )}

        </div>
      </Screen>

      <MainButton
        text={`Оформить · ${current.total.toLocaleString('ru-RU')} ₽`}
        onClick={handleBuy}
      />

      <Sheet open={topupOpen} onClose={() => setTopupOpen(false)}>
        <TopupSheet allowCard onClose={() => setTopupOpen(false)} />
      </Sheet>
      <Sheet open={supportOpen} onClose={() => setSupportOpen(false)}>
        <SupportSheet onClose={() => setSupportOpen(false)} />
      </Sheet>
    </>
  );
}

function TierFacts({ tier }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2 max-w-[280px] mx-auto">
      <FactCell
        icon={<Smartphone size={14} strokeWidth={2.2} />}
        label="Устройств"
        value={`${tier.devices} шт`}
      />
      <FactCell
        icon={<Wifi size={14} strokeWidth={2.2} />}
        label="LTE/мес"
        value={tier.lte_gb ? `${tier.lte_gb} ГБ` : '—'}
      />
    </div>
  );
}

function FactCell({ icon, label, value }) {
  return (
    <div className="rounded-xl bg-bg-card border border-line-card px-3 py-2.5 flex flex-col items-center text-center">
      <div className="flex items-center justify-center gap-1.5 text-ink-soft">
        <span className="text-violet">{icon}</span>
        <p className="text-[10px] font-semibold uppercase tracking-wider">{label}</p>
      </div>
      <p className="mt-0.5 text-[14px] font-bold text-ink tabular-nums leading-tight">{value}</p>
    </div>
  );
}

export default VpnPlans;
