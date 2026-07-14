// Карты живут на бэке (Cards.jsx, CardDetail.jsx → /api/cards). Этот файл
// экспортирует:
//   1) `mapBackendCard` — маппер из backend-формата в view-shape карусели/детали.
//   2) `getLocalCards` — legacy reader для CardHistory (моковая лента истории).

import { cardsTariffsMock } from '../data/cardsMocks';

const DEFAULT_GRADIENT =
  'linear-gradient(135deg, #8A6FFF 0%, #6D4BFF 55%, #5232E6 100%)';

function gradientFor(productCode) {
  if (!productCode) return DEFAULT_GRADIENT;
  const t = cardsTariffsMock.find((x) => x.productCode === productCode);
  return t?.gradient || DEFAULT_GRADIENT;
}

// Идентификатор тарифа по productCode — нужен в UI для выбора варианта
// оформления карты (premium/travel/business). null → дефолтный дизайн.
function tariffIdFor(productCode) {
  if (!productCode) return null;
  const t = cardsTariffsMock.find((x) => x.productCode === productCode);
  return t?.id || null;
}

const MONTHS_RU = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

function formatIssuedAt(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getDate()} ${MONTHS_RU[d.getMonth()]} ${d.getFullYear()}`;
}

const STATUS_MAP = {
  issuing: 'pending',
  active: 'active',
  blocked: 'blocked',
  frozen: 'frozen',
  failed: 'failed',
  gift: 'gift',
};

export function mapBackendCard(c) {
  // Gift placeholder — input includes kind='gift', giftId, senderDisplay, etc.
  // Render with the lock variant; CardItem switches behaviour via card.status.
  if (c.kind === 'gift') {
    return {
      id: `gift-${c.giftId}`,
      backendId: null,
      san: null,
      giftId: c.giftId,
      productCode: c.productCode,
      tariffId: tariffIdFor(c.productCode),
      name: 'Подарок',
      lastFour: '••••',
      balance: c.balance ?? c.amountUsd ?? 0,
      currency: c.currency || 'USD',
      gradient: gradientFor(c.productCode),
      status: 'gift',
      rawStatus: 'gift',
      cardSystem: null,
      expMonth: null,
      expYear: null,
      issuedAt: formatIssuedAt(c.createdAt),
      monthlyLimit: null,
      cardholderEmail: null,
      senderDisplay: c.senderDisplay || null,
      message: c.message || null,
      amountUsd: c.amountUsd ?? 0,
      requiresKyc: !!c.requiresKyc,
      expiresAt: c.expiresAt || null,
    };
  }

  const lastFour =
    c.panMasked && c.panMasked.length >= 4
      ? c.panMasked.slice(-4)
      : '••••';
  return {
    id: c.san || `pending-${c.id}`,
    backendId: c.id,
    san: c.san,
    productCode: c.productCode,
    tariffId: tariffIdFor(c.productCode),
    name: c.cardName || `${c.cardSystem || 'Виртуальная'} карта`,
    lastFour,
    balance: c.balance ?? 0,
    currency: c.currency,
    gradient: gradientFor(c.productCode),
    status: STATUS_MAP[c.status] || c.status,
    rawStatus: c.status,
    cardSystem: c.cardSystem,
    expMonth: c.expMonth,
    expYear: c.expYear,
    issuedAt: formatIssuedAt(c.issuedAt || c.createdAt),
    monthlyLimit: null,
    cardholderEmail: c.cardholderEmail || null,
    physical: !!c.physical,
    deliveryStatus: c.deliveryStatus || null,
    delivery: c.delivery || null,
    maintenancePaidUntil: c.maintenancePaidUntil || null,
    requiresMaintenance: !!c.requiresMaintenance,
    maintenanceFeeRub: c.maintenanceFeeRub || 0,
    autoFrozenLowBalance: !!c.autoFrozenLowBalance,
  };
}

// ── Legacy localStorage reader (CardHistory mock-лента) ──

const KEY = 'fly_cards_local';

export function getLocalCards() {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
