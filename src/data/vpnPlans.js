// VPN_TIERS — mutable массив, заполняется значениями из /api/vpn/catalog на старте
// (см. setVpnTiers). До прихода данных используются хардкод-дефолты ниже,
// которые также служат fallback при ошибке сети.
export const VPN_TIERS = [
    {
      id: 'standard',
      label: 'Стандарт',
      short: 'Стандарт',
      devices: 5,
      lte_gb: 50,
      plans: [
        { id: '1m',  months: 1,  label: '1 месяц',    total: 249,  perMonth: 249 },
        { id: '3m',  months: 3,  label: '3 месяца',   total: 599,  perMonth: 200 },
        { id: '6m',  months: 6,  label: '6 месяцев',  total: 1099, perMonth: 183 },
        { id: '12m', months: 12, label: '12 месяцев', total: 1990, perMonth: 166 },
      ],
    },
    {
      id: 'family8',
      label: '8 устройств',
      short: '8 устр.',
      devices: 8,
      lte_gb: 100,
      plans: [
        { id: '1m',  months: 1,  label: '1 месяц',    total: 399,  perMonth: 399 },
        { id: '3m',  months: 3,  label: '3 месяца',   total: 999,  perMonth: 333 },
        { id: '6m',  months: 6,  label: '6 месяцев',  total: 1890, perMonth: 315 },
        { id: '12m', months: 12, label: '12 месяцев', total: 3490, perMonth: 290 },
      ],
    },
    {
      id: 'family10',
      label: '10 устройств',
      short: '10 устр.',
      devices: 10,
      lte_gb: 100,
      plans: [
        { id: '1m',  months: 1,  label: '1 месяц',    total: 499,  perMonth: 499 },
        { id: '3m',  months: 3,  label: '3 месяца',   total: 1199, perMonth: 399 },
        { id: '6m',  months: 6,  label: '6 месяцев',  total: 2190, perMonth: 365 },
        { id: '12m', months: 12, label: '12 месяцев', total: 3990, perMonth: 332 },
      ],
    },
  ];
  
  /**
   * Перезаписать каталог на месте (без замены ссылки массива). Все потребители,
   * уже импортировавшие VPN_TIERS, увидят новые значения.
   */
  export function setVpnTiers(newTiers) {
    if (!Array.isArray(newTiers) || newTiers.length === 0) return;
    VPN_TIERS.splice(0, VPN_TIERS.length, ...newTiers);
  }
  
  export function getTier(tierId) {
    return VPN_TIERS.find((t) => t.id === tierId) || VPN_TIERS[0];
  }
  
  export function getPlan(tierId, planId) {
    const tier = getTier(tierId);
    return tier.plans.find((p) => p.id === planId) || tier.plans[2];
  }
  
  export function calcSavings(tier, plan) {
    const oneM = tier.plans.find((p) => p.id === '1m');
    if (!oneM || plan.id === '1m') return 0;
    const baseline = oneM.perMonth * plan.months;
    if (baseline <= 0) return 0;
    return Math.round((1 - plan.total / baseline) * 100);
  }
  
  const LS_TIER = 'vpn_selected_tier';
  const LS_PLAN = 'vpn_selected_plan';
  
  export function getSavedSelection() {
    try {
      const tierId = localStorage.getItem(LS_TIER) || 'standard';
      const planId = localStorage.getItem(LS_PLAN) || '6m';
      return { tierId, planId };
    } catch {
      return { tierId: 'standard', planId: '6m' };
    }
  }
  
  export function saveSelection(tierId, planId) {
    try {
      localStorage.setItem(LS_TIER, tierId);
      localStorage.setItem(LS_PLAN, planId);
    } catch {}
  }
  
  export function minPerMonth() {
    return Math.min(...VPN_TIERS[0].plans.map((p) => p.perMonth));
  }