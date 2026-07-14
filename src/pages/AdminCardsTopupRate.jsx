import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  RefreshCw, Check, AlertCircle, CreditCard, Coins, Landmark,
  Smartphone, Plane, Gamepad2, Info, Sparkles,
} from 'lucide-react';
import { Screen } from '../components/Screen';
import { PageHeader } from '../components/tg/PageHeader';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Skeleton } from '../components/ui/Skeleton';
import { tg } from '../lib/tg';
import { adminCardTopupRateGet, adminCardTopupRateSet } from '../api';

const PRODUCT_ICON = {
  'P00PD20251024007073': CreditCard,
  'S00E0W00009':         Plane,
  'S00SV000023':         Gamepad2,
};

function fmtRate(v) {
  if (v == null || Number.isNaN(Number(v))) return '—';
  return Number(v).toFixed(2) + ' ₽';
}

function parsePositive(s) {
  const t = (s || '').replace(',', '.').trim();
  if (!t) return null;
  const n = parseFloat(t);
  if (!Number.isFinite(n) || n <= 0) throw new Error('Введите положительное число');
  return n;
}

export default function AdminCardsTopupRate() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  // Глобальный режим
  // mode: 'cbr' — следуем курсу ЦБ + наценка
  //       'fixed' — фиксированный курс ₽/$ (полный override)
  const [globalMode, setGlobalMode] = useState('cbr');
  const [globalMarkup, setGlobalMarkup] = useState('');
  const [globalFixed, setGlobalFixed] = useState('');

  // Per-product: { [code]: { mode: 'inherit'|'fixed', fixed: string } }
  // mode='inherit' — берём глобальный курс. 'fixed' — собственный.
  const [products, setProducts] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await adminCardTopupRateGet();
      setData(r);
      // Восстанавливаем режим из сохранённого состояния
      if (r.rate_override != null) {
        setGlobalMode('fixed');
        setGlobalFixed(String(r.rate_override));
        setGlobalMarkup('');
      } else {
        setGlobalMode('cbr');
        setGlobalMarkup(r.markup_override == null ? '' : String(r.markup_override));
        setGlobalFixed('');
      }
      const pp = {};
      (r.products || []).forEach((p) => {
        if (p.rate_override != null) {
          pp[p.product_code] = { mode: 'fixed', fixed: String(p.rate_override) };
        } else if (p.markup_override != null) {
          // Старое поведение (если у кого-то остался markup_override per-product)
          // — конвертируем в эффективную цифру и показываем как fixed.
          pp[p.product_code] = { mode: 'fixed', fixed: p.effective_rate.toFixed(2) };
        } else {
          pp[p.product_code] = { mode: 'inherit', fixed: '' };
        }
      });
      setProducts(pp);
    } catch (e) {
      setError(e?.message || 'Не удалось загрузить курс');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const setProductMode = (code, mode) => {
    setProducts((p) => ({
      ...p,
      [code]: { mode, fixed: mode === 'fixed' ? (p[code]?.fixed || '') : '' },
    }));
    setSaved(false);
  };
  const setProductFixed = (code, value) => {
    setProducts((p) => ({
      ...p,
      [code]: { ...(p[code] || { mode: 'fixed' }), mode: 'fixed', fixed: value },
    }));
    setSaved(false);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const body = {
        rate_override: globalMode === 'fixed' ? parsePositive(globalFixed) : null,
        markup_override: globalMode === 'cbr' ? parsePositive(globalMarkup) : null,
        per_product: {},
      };
      for (const [code, v] of Object.entries(products)) {
        if (v.mode === 'fixed') {
          const r = parsePositive(v.fixed);
          if (r != null) body.per_product[code] = { rate_override: r, markup_override: null };
        }
      }
      await adminCardTopupRateSet(body);
      tg.hapticImpact('light');
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
      await load();
    } catch (e) {
      setError(e?.message || 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  };

  const productList = data?.products || [];

  return (
    <Screen>
      <PageHeader onBack={() => navigate('/admin')} />

      <div className="px-safe pt-2 pb-8">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h1 className="text-[24px] font-bold text-ink leading-tight tracking-tight">
              Курс пополнения карт
            </h1>
            <p className="mt-1 text-[12px] text-ink-muted leading-snug">
              Сколько ₽ списывается с FLY-баланса юзера за каждый $ на карте
            </p>
          </div>
          <button
            onClick={load}
            disabled={loading || saving}
            className="shrink-0 w-10 h-10 rounded-full bg-bg-card border border-line-card grid place-items-center text-violet active:scale-95 disabled:opacity-50"
            aria-label="Обновить"
          >
            <RefreshCw size={16} strokeWidth={2.2} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-40 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : (
          <>
            {/* Hero: текущая глобальная цена */}
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="rounded-2xl p-5 text-white relative overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #7C5FFF 0%, #4B2BD6 100%)',
                boxShadow: '0 12px 32px -8px rgba(109,75,255,0.4)',
              }}
            >
              <div className="absolute -top-12 -right-10 w-44 h-44 rounded-full bg-white/15 blur-2xl pointer-events-none" />
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/75">
                Базовый курс
              </p>
              <p className="mt-2 text-[40px] font-extrabold tabular-nums leading-none">
                {fmtRate(data?.effective_rate)}
              </p>
              <p className="mt-2 text-[12px] text-white/80">
                За 1 $ списывается {Number(data?.effective_rate ?? 0).toFixed(2)} ₽
              </p>
              <div className="mt-3 flex items-center gap-2 text-[11px] text-white/75">
                <Landmark size={12} strokeWidth={2.4} />
                Курс ЦБ сейчас: <span className="font-semibold tabular-nums">{fmtRate(data?.cbr_rate)}</span>
              </div>
            </motion.div>

            {/* Глобальный режим — две карточки-варианта */}
            <p className="mt-6 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
              Как считать базовый курс
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <ModeChip
                active={globalMode === 'cbr'}
                onClick={() => { setGlobalMode('cbr'); setSaved(false); }}
                icon={Landmark}
                title="По курсу ЦБ"
                subtitle="+ ваша наценка"
              />
              <ModeChip
                active={globalMode === 'fixed'}
                onClick={() => { setGlobalMode('fixed'); setSaved(false); }}
                icon={Coins}
                title="Свой курс"
                subtitle="фиксированная цифра"
              />
            </div>

            <div className="mt-3 rounded-xl bg-bg-card border border-line-card p-4">
              {globalMode === 'cbr' ? (
                <>
                  <p className="text-[13px] text-ink leading-snug">
                    Берём актуальный курс ЦБ <span className="font-mono tabular-nums">{fmtRate(data?.cbr_rate)}</span> и прибавляем вашу наценку.
                  </p>
                  <p className="mt-3 text-[11px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5">
                    Наценка ₽ за каждый $
                  </p>
                  <div className="flex items-center gap-2">
                    <Input
                      type="text"
                      inputMode="decimal"
                      placeholder={`${Number(data?.config_markup ?? 0).toFixed(2)} (по умолчанию)`}
                      value={globalMarkup}
                      onChange={(e) => { setGlobalMarkup(e.target.value); setSaved(false); }}
                      disabled={saving}
                    />
                    {globalMarkup && (
                      <button
                        onClick={() => { setGlobalMarkup(''); setSaved(false); }}
                        className="shrink-0 text-[11px] font-semibold text-violet px-3 h-10 rounded-lg active:bg-violet/5"
                      >
                        По умолчанию
                      </button>
                    )}
                  </div>
                  <Hint>
                    Пример: ЦБ {Number(data?.cbr_rate ?? 0).toFixed(2)} + ваша наценка {globalMarkup || Number(data?.config_markup ?? 0).toFixed(2)} ₽ = <b>{(Number(data?.cbr_rate ?? 0) + (parseFloat((globalMarkup || '0').replace(',', '.')) || Number(data?.config_markup ?? 0))).toFixed(2)} ₽ за $</b>
                  </Hint>
                </>
              ) : (
                <>
                  <p className="text-[13px] text-ink leading-snug">
                    Используем ровно ту цифру, которую вы укажете. Курс ЦБ игнорируется.
                  </p>
                  <p className="mt-3 text-[11px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5">
                    Сколько ₽ за каждый $
                  </p>
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder="например, 100.00"
                    value={globalFixed}
                    onChange={(e) => { setGlobalFixed(e.target.value); setSaved(false); }}
                    disabled={saving}
                  />
                  <Hint>
                    Пример: вы ввели <b>{globalFixed || '100.00'} ₽</b>. Пользователь, пополняя $10, потеряет <b>{((parseFloat((globalFixed || '100').replace(',', '.')) || 100) * 10).toFixed(2)} ₽</b> с баланса.
                  </Hint>
                </>
              )}
            </div>

            {/* Per-product */}
            <p className="mt-7 ml-2 text-[12px] font-semibold text-ink-soft uppercase tracking-wider">
              Отдельные карты
            </p>
            <p className="mt-1 ml-2 text-[11px] text-ink-muted leading-snug">
              По умолчанию все карты используют базовый курс выше. Можете
              задать свою цифру для конкретной карты.
            </p>

            <div className="mt-3 space-y-3">
              {productList.map((p) => {
                const Icon = PRODUCT_ICON[p.product_code] || CreditCard;
                const state = products[p.product_code] || { mode: 'inherit', fixed: '' };
                const isCustom = state.mode === 'fixed';
                return (
                  <div
                    key={p.product_code}
                    className="rounded-xl bg-bg-card border border-line-card overflow-hidden"
                  >
                    <div className="p-4 flex items-start gap-3">
                      <span className={`shrink-0 grid place-items-center w-10 h-10 rounded-xl ${isCustom ? 'bg-violet text-white' : 'bg-violet/10 text-violet'}`}>
                        <Icon size={18} strokeWidth={2.2} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-bold text-ink leading-tight">{p.name}</p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {isCustom
                            ? <>Свой курс <span className="font-semibold tabular-nums text-violet">{state.fixed ? `${parseFloat(state.fixed.replace(',', '.')).toFixed(2)} ₽` : '—'}</span></>
                            : <>По базовому курсу <span className="font-semibold tabular-nums">{fmtRate(data?.effective_rate)}</span></>}
                        </p>
                      </div>
                      <Toggle
                        on={isCustom}
                        onClick={() => setProductMode(p.product_code, isCustom ? 'inherit' : 'fixed')}
                      />
                    </div>
                    {isCustom && (
                      <div className="px-4 pb-4">
                        <p className="text-[11px] font-semibold text-ink-soft uppercase tracking-wider mb-1.5">
                          Сколько ₽ за каждый $
                        </p>
                        <Input
                          type="text"
                          inputMode="decimal"
                          placeholder="например, 95.00"
                          value={state.fixed}
                          onChange={(e) => setProductFixed(p.product_code, e.target.value)}
                          disabled={saving}
                          autoFocus
                        />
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
        )}
      </div>
    </Screen>
  );
}

// ─── Пресет-карточка режима ──────────────────────────────────────────────
function ModeChip({ active, onClick, icon: Icon, title, subtitle }) {
  return (
    <button
      onClick={onClick}
      className={`relative rounded-xl border p-3.5 text-left transition-colors ${
        active
          ? 'bg-violet/10 border-violet'
          : 'bg-bg-card border-line-card active:bg-violet/5'
      }`}
    >
      {active && (
        <span className="absolute top-2 right-2 grid place-items-center w-5 h-5 rounded-full bg-violet text-white">
          <Check size={11} strokeWidth={3} />
        </span>
      )}
      <span className={`grid place-items-center w-8 h-8 rounded-lg ${active ? 'bg-violet text-white' : 'bg-violet/10 text-violet'}`}>
        <Icon size={15} strokeWidth={2.2} />
      </span>
      <p className={`mt-2 text-[13px] font-bold leading-tight ${active ? 'text-violet' : 'text-ink'}`}>
        {title}
      </p>
      <p className="mt-0.5 text-[11px] text-ink-muted leading-tight">
        {subtitle}
      </p>
    </button>
  );
}

// ─── Toggle-переключатель ────────────────────────────────────────────────
function Toggle({ on, onClick }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={onClick}
      className={`shrink-0 relative w-11 h-6 rounded-full transition-colors ${
        on ? 'bg-violet' : 'bg-bg-elev border border-line-card'
      }`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 600, damping: 32 }}
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow ${on ? 'translate-x-5' : ''}`}
      />
    </button>
  );
}

// ─── Подсказка с примером ────────────────────────────────────────────────
function Hint({ children }) {
  return (
    <div className="mt-3 flex items-start gap-2 p-2.5 rounded-lg bg-violet/[0.06] border border-violet/15">
      <Info size={12} strokeWidth={2.4} className="shrink-0 mt-0.5 text-violet" />
      <p className="text-[11.5px] text-ink-muted leading-snug">{children}</p>
    </div>
  );
}
