function getTg() { return window.Telegram?.WebApp; }

function getToken() {
  const token = localStorage.getItem('auth_token');
  if (!token) return null;
  // Check if JWT is expired
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      localStorage.removeItem('auth_token');
      return null;
    }
  } catch {
    localStorage.removeItem('auth_token');
    return null;
  }
  return token;
}

function setToken(token) {
  if (token) localStorage.setItem('auth_token', token);
}

export function clearAuth() {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('user_cache');
}

function setUserCache(data) {
  if (data) localStorage.setItem('user_cache', JSON.stringify(data));
}

export function getUserCache() {
  try { return JSON.parse(localStorage.getItem('user_cache')); } catch { return null; }
}

export function getCurrentTelegramId() {
  const tgId = getTg()?.initDataUnsafe?.user?.id;
  if (tgId) return tgId;
  const cached = getUserCache();
  if (cached?.telegram_id) return cached.telegram_id;
  const token = getToken();
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const sub = payload.sub;
    return sub ? parseInt(sub, 10) : null;
  } catch {
    return null;
  }
}

export function isAuthenticated() {
  if (getTg()?.initDataUnsafe?.user) return true;
  return !!getToken();
}

export function isBrowserOnly() {
  return !getTg()?.initDataUnsafe?.user;
}

export async function getAuthConfig() {
  const res = await fetch('/api/users/auth/config');
  if (!res.ok) return { email_login: false, telegram_login: true };
  return res.json();
}

export async function authExchangeLegacyToken(token) {
  const res = await fetch('/api/users/auth/exchange-legacy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || 'Ошибка входа');
  return data;
}

export async function authEmailRequestCode(email, captchaToken) {
  const body = { email };
  if (captchaToken) body.captcha_token = captchaToken;
  const res = await fetch('/api/users/auth/email/request-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || 'Не удалось отправить код');
  return data;
}

export async function authEmailVerify(email, code) {
  const res = await fetch('/api/users/auth/email/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || 'Ошибка входа');
  return data;
}

export { setToken, setUserCache };

let _authPromise = null;

async function ensureAuth() {
  if (getToken()) return;
  if (_authPromise) return _authPromise;
  const tg = getTg();
  const user = tg?.initDataUnsafe?.user;
  if (!user) return;
  _authPromise = (async () => {
    try {
      const res = await fetch('/api/users/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tg?.initData ? { 'X-Telegram-Init-Data': tg.initData } : {}),
        },
        body: JSON.stringify({
          telegram_id: user.id,
          username: user.username,
          first_name: user.first_name,
          init_data: tg?.initData,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.token) setToken(data.token);
        if (data) setUserCache(data);
      }
    } finally {
      _authPromise = null;
    }
  })();
  return _authPromise;
}

async function request(path, options = {}) {
  const tg = getTg();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (tg?.initData) {
    headers['X-Telegram-Init-Data'] = tg.initData;
  }

  // Ensure we have a token before making requests
  await ensureAuth();

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  // If 401, try to re-auth and retry once (Telegram only)
  if (response.status === 401 && tg?.initData) {
    localStorage.removeItem('auth_token');
    await ensureAuth();
    const newToken = getToken();
    if (newToken) {
      headers['Authorization'] = `Bearer ${newToken}`;
      response = await fetch(`/api${path}`, { ...options, headers });
    }
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(formatApiError(errorData, response.status));
  }

  return response.json();
}

// FastAPI 422 отдаёт detail массивом объектов {loc,msg,type} — наивный
// String(detail) превращается в "[object Object]". Сводим к одной строке.
function formatApiError(errorData, status) {
  const d = errorData?.detail;
  if (typeof d === 'string') return d;
  if (Array.isArray(d)) {
    return d
      .map((e) => (e?.msg ? `${e.msg}${e.loc ? ` (${e.loc.join('.')})` : ''}` : JSON.stringify(e)))
      .join('; ');
  }
  if (d && typeof d === 'object') return d.msg || JSON.stringify(d);
  return `Request failed: ${status}`;
}

export function getCountries(search = '', isRegion = false) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  params.set('is_region', String(isRegion));
  return request(`/countries?${params}`);
}

export function getPlans(countryId) {
  return request(`/countries/${countryId}/plans`);
}

export function getPlan(planId) {
  return request(`/plans/${planId}`);
}

export function createOrder(planId, paymentMethod = 'sbp') {
  const userId = getCurrentTelegramId();
  return request('/orders', {
    method: 'POST',
    body: JSON.stringify({
      user_telegram_id: userId,
      plan_id: parseInt(planId),
      payment_method: paymentMethod,
    }),
  });
}

// Platega payments / wallet
export function topupBalance(amount, method) {
  return request('/payments/topup', {
    method: 'POST',
    body: JSON.stringify({ amount: Number(amount), method }),
  });
}

export function getBalance() {
  return request('/payments/balance');
}

export function getTransactions() {
  return request('/payments/transactions');
}

export function getOrder(orderId) {
  return request(`/orders/${orderId}`);
}

export function getUser() {
  const userId = getCurrentTelegramId();
  if (!userId) return Promise.resolve(null);
  return request(`/users/${userId}`);
}

export function authUser(referralCode = null) {
  const user = getTg()?.initDataUnsafe?.user;
  if (!user) return Promise.resolve(null);
  return request('/users/auth', {
    method: 'POST',
    body: JSON.stringify({
      telegram_id: user.id,
      username: user.username,
      first_name: user.first_name,
      referral_code: referralCode,
      init_data: getTg()?.initData,
    }),
  }).then((data) => {
    if (data?.token) setToken(data.token);
    if (data) setUserCache(data);
    return data;
  });
}

export function getUserOrders() {
  const userId = getCurrentTelegramId();
  if (!userId) return Promise.resolve([]);
  return request(`/orders/user/${userId}`);
}

export function setOrderAutoRenewal(orderId, enabled) {
  return request(`/orders/${orderId}/auto-renewal`, {
    method: 'PUT',
    body: JSON.stringify({ enabled: !!enabled }),
  });
}

export function getUserReferrals() {
  const userId = getCurrentTelegramId();
  if (!userId) return Promise.resolve(null);
  return request(`/users/${userId}/referrals`);
}

export function adminGetStats() {
  return request('/admin/stats');
}

export function adminGetOrders(status = '') {
  const params = status ? `?status=${status}` : '';
  return request(`/admin/orders${params}`);
}

export function adminGetUsers(params = {}) {
  const qs = new URLSearchParams();
  if (params.search) qs.set('search', params.search);
  if (params.filter) qs.set('filter', params.filter);
  if (params.sort) qs.set('sort', params.sort);
  if (params.limit) qs.set('limit', params.limit);
  if (params.offset) qs.set('offset', params.offset);
  const q = qs.toString();
  return request(`/admin/users${q ? '?' + q : ''}`);
}

export function adminGetUsersStats() {
  return request('/admin/users/stats');
}

export function adminGetUserDetail(userId) {
  return request(`/admin/users/${userId}`);
}

export function adminAdjustBalance(userId, amount, reason, notify = true) {
  return request(`/admin/users/${userId}/balance`, {
    method: 'POST',
    body: JSON.stringify({ amount, reason, notify }),
  });
}

export function adminAdjustReferralBalance(userId, amount, reason, notify = true) {
  return request(`/admin/users/${userId}/referral-balance`, {
    method: 'POST',
    body: JSON.stringify({ amount, reason, notify }),
  });
}

export function adminBlockUser(userId, blocked, reason, notify = true) {
  return request(`/admin/users/${userId}/block`, {
    method: 'PUT',
    body: JSON.stringify({ blocked, reason, notify }),
  });
}

export function adminToggleUserAdmin(userId, is_admin) {
  return request(`/admin/users/${userId}/admin`, {
    method: 'PUT',
    body: JSON.stringify({ is_admin }),
  });
}

export function adminSetUserNotes(userId, notes) {
  return request(`/admin/users/${userId}/notes`, {
    method: 'PUT',
    body: JSON.stringify({ notes }),
  });
}

export function adminRegenerateReferral(userId) {
  return request(`/admin/users/${userId}/regenerate-referral`, { method: 'POST' });
}

// Referral withdrawals
export function withdrawReferralToBalance(amount) {
  return request('/payments/referral/withdraw-to-balance', {
    method: 'POST',
    body: JSON.stringify({ amount }),
  });
}

export function withdrawReferralToCard(amount, card_number, card_holder) {
  return request('/payments/referral/withdraw-to-card', {
    method: 'POST',
    body: JSON.stringify({ amount, card_number, card_holder }),
  });
}

export function getMyWithdrawals() {
  return request('/payments/referral/withdrawals');
}

export function adminListWithdrawals(status) {
  const qs = status ? `?status=${status}` : '';
  return request(`/admin/withdrawals${qs}`);
}

export function adminProcessWithdrawal(id, approve, note) {
  return request(`/admin/withdrawals/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ approve, note }),
  });
}

// Раскрыть полный PAN — только для super-admin, каждый вызов в audit log.
// Возвращает { card_number, card_holder }.
export function adminRevealWithdrawalCard(id) {
  return request(`/admin/withdrawals/${id}/reveal-card`);
}

export function adminUpdateOrder(orderId, data) {
  return request(`/admin/orders/${orderId}`, { method: 'PUT', body: JSON.stringify(data) });
}

export function adminDeleteOrder(orderId) {
  return request(`/admin/orders/${orderId}`, { method: 'DELETE' });
}

export function adminDeleteUser(userId2) {
  return request(`/admin/users/${userId2}`, { method: 'DELETE' });
}

export function adminCheckAdmin() {
  const userId = getCurrentTelegramId();
  if (!userId) return Promise.resolve({ is_admin: false });
  return request(`/admin/check?telegram_id=${userId}`).then((data) => {
    if (data?.token) setToken(data.token);
    return data;
  });
}

// Referrals leaderboard (для super видны бонусы, модераторы — только счёт)
export function adminReferralsLeaderboard(limit = 50) {
  return request(`/admin/referrals/leaderboard?limit=${limit}`);
}

// Stuck paid orders (provisioning failed) — super only
export function adminListStuckOrders(minMinutes = 5) {
  return request(`/admin/orders/stuck?min_minutes=${minMinutes}`);
}
export function adminRetryProvision(orderId) {
  return request(`/admin/orders/${orderId}/retry-provision`, { method: 'POST' });
}
export function adminRefundCancelOrder(orderId) {
  return request(`/admin/orders/${orderId}/refund-cancel`, { method: 'POST' });
}

// eSIM admin (per-user)
export function adminListUserEsims(userId) {
  return request(`/admin/users/${userId}/esims`);
}

export function adminIssueUserEsim(userId, { plan_id, notify = true }) {
  return request(`/admin/users/${userId}/esims/issue`, {
    method: 'POST',
    body: JSON.stringify({ plan_id, notify }),
  });
}

// Staff management (super-admin only)
export function adminListStaff() {
  return request('/admin/staff');
}

export function adminAddStaff({ telegram_id, username, role }) {
  return request('/admin/staff', {
    method: 'POST',
    body: JSON.stringify({ telegram_id, username, role }),
  });
}

export function adminUpdateStaffRole(userId, role) {
  return request(`/admin/staff/${userId}/role`, {
    method: 'PUT',
    body: JSON.stringify({ role }),
  });
}

export function adminGetCountries() {
  return request('/admin/countries');
}

export function adminCreateCountry(data) {
  return request('/admin/countries', { method: 'POST', body: JSON.stringify(data) });
}

export function adminUpdateCountry(countryId, data) {
  return request(`/admin/countries/${countryId}`, { method: 'PUT', body: JSON.stringify(data) });
}

export function adminDeleteCountry(countryId) {
  return request(`/admin/countries/${countryId}`, { method: 'DELETE' });
}

export function adminGetPlans(countryId) {
  const params = countryId ? `?country_id=${countryId}` : '';
  return request(`/admin/plans${params}`);
}

export function adminCreatePlan(data) {
  return request('/admin/plans', { method: 'POST', body: JSON.stringify(data) });
}

export function adminUpdatePlan(planId, data) {
  return request(`/admin/plans/${planId}`, { method: 'PUT', body: JSON.stringify(data) });
}

export function adminDeletePlan(planId) {
  return request(`/admin/plans/${planId}`, { method: 'DELETE' });
}

// eSIM Access sync
export function adminSyncCountries() {
  return request('/admin/sync/countries', { method: 'POST' });
}

export function adminSyncPlans() {
  return request('/admin/sync/plans', { method: 'POST' });
}

export function adminGetEsimBalance() {
  return request('/admin/esim-balance');
}

// Usage check
export function getOrderUsage(orderId) {
  return request(`/orders/${orderId}/usage`);
}

// Top-up existing eSIM
export function getTopupOptions(orderId) {
  return request(`/orders/${orderId}/topup-options`);
}

export function createTopup(orderId, package_code) {
  return request(`/orders/${orderId}/topup`, {
    method: 'POST',
    body: JSON.stringify({ package_code }),
  });
}

export function adminBroadcast(text) {
  return request('/admin/broadcast', { method: 'POST', body: JSON.stringify({ text }) });
}

export function adminGetServerStatus() {
  return request('/admin/server-status');
}

// Admin: new endpoints
export function adminGetAuditLog() {
  return request('/admin/audit-log');
}

export function adminGetAnalytics() {
  return request('/admin/analytics');
}

export function adminGetProvidersBalance() {
  return request('/admin/providers/balance');
}

export function adminGetFinance() {
  return request('/admin/finance');
}

export function adminGetDashboard(params = {}) {
  // Accepts: number (legacy → days) OR { days?, from?, to? }
  let qs;
  if (typeof params === 'number') {
    qs = `days=${params}`;
  } else {
    const sp = new URLSearchParams();
    if (params.from && params.to) {
      sp.set('from', params.from);
      sp.set('to', params.to);
    } else if (params.days) {
      sp.set('days', String(params.days));
    }
    qs = sp.toString();
  }
  return request(`/admin/dashboard${qs ? '?' + qs : ''}`);
}

export function adminGetUserServices(userId) {
  return request(`/admin/users/${userId}/services`);
}

export function adminSendMessage(telegram_id, text) {
  return request('/admin/send-message', { method: 'POST', body: JSON.stringify({ telegram_id, text }) });
}

export function adminUpdateConfig(data) {
  return request('/admin/config', { method: 'PUT', body: JSON.stringify(data) });
}

// Cache helpers
const CACHE_TTL = 5 * 60 * 1000; // 5 min

export function cachedGetCountries(search = '', isRegion = false) {
  if (search) return getCountries(search, isRegion);
  const key = `countries_v2_${isRegion}`;
  const cached = localStorage.getItem(key);
  if (cached) {
    const { data, ts } = JSON.parse(cached);
    if (Date.now() - ts < CACHE_TTL) return Promise.resolve(data);
  }
  return getCountries(search, isRegion).then((data) => {
    localStorage.setItem(key, JSON.stringify({ data, ts: Date.now() }));
    return data;
  });
}

// ============================================================
// VPN
// ============================================================

export function getVpnSubscription() {
  return request('/vpn/subscription');
}

export function revokeVpnSubscriptionKey() {
  return request('/vpn/subscription/revoke', { method: 'POST' });
}

export function activateVpnTrial() {
  return request('/vpn/trial/activate', { method: 'POST' });
}

export function getVpnDevices() {
  return request('/vpn/devices');
}

export function deleteVpnDevice(hwid) {
  return request(`/vpn/devices/${encodeURIComponent(hwid)}`, { method: 'DELETE' });
}

export function getVpnBalance() {
  return request('/vpn/balance');
}

/** @deprecated Используйте topupBalance — общий flybot-баланс */
export function topupVpnBalance(amount, method = 'sbp') {
  return topupBalance(amount, method);
}

export function validateVpnPromo(code, tier_id, plan_id, payment_method = 'card') {
  return request('/vpn/promo/validate', {
    method: 'POST',
    body: JSON.stringify({ code, tier_id, plan_id, payment_method }),
  });
}

export function createVpnPurchase({
  tier_id,
  plan_id,
  payment_method,
  promo_code = null,
  retention_cancel_offer = false,
}) {
  return request('/vpn/purchase', {
    method: 'POST',
    body: JSON.stringify({
      tier_id,
      plan_id,
      payment_method,
      promo_code,
      retention_cancel_offer: Boolean(retention_cancel_offer),
    }),
  });
}

export function getVpnPurchase(id) {
  return request(`/vpn/purchase/${encodeURIComponent(id)}`);
}

export function confirmVpnPurchase(id) {
  return request(`/vpn/purchase/${encodeURIComponent(id)}/confirm`, { method: 'POST' });
}

export function setVpnAutoRenew(enabled) {
  return request('/vpn/auto-renew', {
    method: 'PATCH',
    body: JSON.stringify({ enabled: Boolean(enabled) }),
  });
}

export function vpnAutoRenewCancelStep2() {
  return request('/vpn/auto-renew/cancel/step2', { method: 'POST' });
}

export function vpnAutoRenewCancelConfirm() {
  return request('/vpn/auto-renew/cancel/confirm', { method: 'POST' });
}

export function getVpnReferrals({ limit = 200, offset = 0 } = {}) {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  params.set('offset', String(offset));
  return request(`/vpn/referrals?${params.toString()}`);
}

export function withdrawVpnReferral({ type, amount, card_number = null, card_holder = null, bank_name = null }) {
  return request('/vpn/referrals/withdraw', {
    method: 'POST',
    body: JSON.stringify({ type, amount: Number(amount), card_number, card_holder, bank_name }),
  });
}

export function createVpnGift({ tier_id, plan_id, recipient_username, message, payment_method }) {
  return request('/vpn/gifts', {
    method: 'POST',
    body: JSON.stringify({
      tier_id,
      plan_id,
      recipient_username: recipient_username || null,
      message: message || null,
      payment_method: payment_method || 'balance',
    }),
  });
}

export function getVpnGiftPending(pending_id) {
  return request(`/vpn/gifts/pending/${encodeURIComponent(pending_id)}`);
}

export function getVpnGiftDetail(gift_hash) {
  return request(`/vpn/gifts/${encodeURIComponent(gift_hash)}/detail`);
}

export function buyVpnGiftTraffic(gift_hash, gb) {
  return request(`/vpn/gifts/${encodeURIComponent(gift_hash)}/buy-traffic`, {
    method: 'POST',
    body: JSON.stringify({ gb: Number(gb) }),
  });
}

export function extendVpnGift(gift_hash, { tier_id, plan_id, payment_method }) {
  return request(`/vpn/gifts/${encodeURIComponent(gift_hash)}/extend`, {
    method: 'POST',
    body: JSON.stringify({ tier_id, plan_id, payment_method }),
  });
}

export function listVpnGifts() {
  return request('/vpn/gifts');
}

export function getVpnGift(gift_hash) {
  return request(`/vpn/gifts/${encodeURIComponent(gift_hash)}`);
}

export function activateVpnGift(gift_hash) {
  return request(`/vpn/gifts/${encodeURIComponent(gift_hash)}/activate`, { method: 'POST' });
}

export function getVpnTraffic() {
  return request('/vpn/traffic');
}

export function buyVpnTraffic(gb, payment_method = 'balance') {
  return request('/vpn/traffic/buy', {
    method: 'POST',
    body: JSON.stringify({ gb: Number(gb), payment_method }),
  });
}

export function getVpnTrafficPending(pending_id) {
  return request(`/vpn/traffic/pending/${encodeURIComponent(pending_id)}`);
}

// --- VPN admin ---
export function vpnAdminStats() { return request('/vpn/admin/stats'); }
export function vpnAdminStatsExtended() { return request('/vpn/admin/stats-extended'); }
export function vpnAdminUsers(limit = 50) { return request(`/vpn/admin/users?limit=${limit}`); }
export function vpnAdminPayments(limit = 50) { return request(`/vpn/admin/payments?limit=${limit}`); }
export function vpnAdminWithdrawals() { return request('/vpn/admin/withdrawals'); }
export function vpnAdminApproveWithdraw(id, note = '') {
  return request(`/vpn/admin/withdrawals/${id}/approve`, { method: 'POST', body: JSON.stringify({ note }) });
}
export function vpnAdminRejectWithdraw(id, note = '') {
  return request(`/vpn/admin/withdrawals/${id}/reject`, { method: 'POST', body: JSON.stringify({ note }) });
}
export function vpnAdminPromos() { return request('/vpn/admin/promos'); }
export function vpnAdminCreatePromo(body) {
  return request('/vpn/admin/promos', { method: 'POST', body: JSON.stringify(body) });
}
export function vpnAdminDeletePromo(code) {
  return request(`/vpn/admin/promos/${encodeURIComponent(code)}`, { method: 'DELETE' });
}
export function vpnAdminBroadcast({ text, segment = 'all', dry_run = false } = {}) {
  return request('/vpn/admin/broadcast', {
    method: 'POST',
    body: JSON.stringify({ text, segment, dry_run }),
  });
}
export function vpnAdminGetSquads() { return request('/vpn/admin/squads'); }
export function vpnAdminSaveSquads({ trial, paid, wl }) {
  return request('/vpn/admin/squads', {
    method: 'PUT',
    body: JSON.stringify({
      trial: trial || [],
      paid: paid || [],
      wl: wl || [],
    }),
  });
}

export function getVpnCatalog() { return request('/vpn/catalog'); }
export function vpnAdminGetCatalog() { return request('/vpn/admin/catalog'); }
export function vpnAdminSaveCatalog(catalog) {
  return request('/vpn/admin/catalog', {
    method: 'PUT',
    body: JSON.stringify(catalog),
  });
}

export function vpnAdminGetLteLimits() { return request('/vpn/admin/lte-limits'); }
export function vpnAdminSaveLteLimits(limits) {
  return request('/vpn/admin/lte-limits', {
    method: 'PUT',
    body: JSON.stringify(limits),
  });
}

export function vpnAdminGetTrafficPackages() { return request('/vpn/admin/traffic-packages'); }
export function vpnAdminSaveTrafficPackages(packages) {
  return request('/vpn/admin/traffic-packages', {
    method: 'PUT',
    body: JSON.stringify({ packages }),
  });
}

// ===== FLY Cards =====

export function getMyCards() {
  return request('/cards/my');
}

export function getCardDetails(san) {
  return request(`/cards/${encodeURIComponent(san)}/details`);
}

export function getCardTransactions({ cardId, san, limit } = {}) {
  const params = new URLSearchParams();
  if (san) params.set('san', san);
  else if (cardId) params.set('card_id', cardId);
  if (limit) params.set('limit', String(limit));
  const qs = params.toString();
  return request(`/cards/transactions${qs ? '?' + qs : ''}`);
}

export function adminCreateCardTransaction(payload) {
  return request('/cards/transactions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function adminDeleteCardTransaction(txId) {
  return request(`/cards/transactions/${txId}`, { method: 'DELETE' });
}

export function issueCard({ productCode, amount, currency, email, cardName, cardValidityYears, delivery, payment_method, tariffId }) {
  return request('/cards/issue', {
    method: 'POST',
    body: JSON.stringify({
      productCode,
      amount,
      currency,
      email,
      payment_method: payment_method || 'balance',
      ...(cardName ? { cardName } : {}),
      ...(cardValidityYears ? { cardValidityYears } : {}),
      ...(delivery ? { delivery } : {}),
      ...(tariffId ? { tariffId } : {}),
    }),
  });
}

export function getCardIssuePending(pendingId) {
  return request(`/cards/issue/${encodeURIComponent(pendingId)}`);
}

// === Admin: physical cards ===
export function adminListPhysicalCards(status) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return request(`/admin/cards/physical${qs}`);
}

export function adminUpdatePhysicalCardStatus(cardId, status) {
  return request(`/admin/cards/${cardId}/delivery-status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

// === Admin: cards (full management) ===
export function adminListCards({ q, status, productCode, physical, userId, limit, offset } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  if (productCode) params.set('product_code', productCode);
  if (physical != null) params.set('physical', String(physical));
  if (userId != null) params.set('user_id', String(userId));
  if (limit != null) params.set('limit', String(limit));
  if (offset != null) params.set('offset', String(offset));
  const qs = params.toString();
  return request(`/admin/cards${qs ? '?' + qs : ''}`);
}

export function adminCardsCatalog() {
  return request('/admin/cards/catalog');
}

export function adminCardTopupRateGet() {
  return request('/admin/cards/topup-rate');
}
export function adminCardTopupRateSet(body) {
  return request('/admin/cards/topup-rate', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function adminUserTopupRateGet(userId) {
  return request(`/admin/users/${userId}/topup-rate`);
}
export function adminUserTopupRateSet(userId, body) {
  return request(`/admin/users/${userId}/topup-rate`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function adminCardDetail(cardId, { refresh } = {}) {
  const qs = refresh ? '?refresh=true' : '';
  return request(`/admin/cards/${cardId}${qs}`);
}

export function adminCardTransactions(cardId, { limit, offset } = {}) {
  const params = new URLSearchParams();
  if (limit != null) params.set('limit', String(limit));
  if (offset != null) params.set('offset', String(offset));
  const qs = params.toString();
  return request(`/admin/cards/${cardId}/transactions${qs ? '?' + qs : ''}`);
}

export function adminCardTopup(cardId, { amount, currency } = {}) {
  return request(`/admin/cards/${cardId}/topup`, {
    method: 'POST',
    body: JSON.stringify({ amount: Number(amount), ...(currency ? { currency } : {}) }),
  });
}

export function adminCardWithdraw(cardId, { amount, currency } = {}) {
  return request(`/admin/cards/${cardId}/withdraw`, {
    method: 'POST',
    body: JSON.stringify({ amount: Number(amount), ...(currency ? { currency } : {}) }),
  });
}

export function adminCardFreeze(cardId) {
  return request(`/admin/cards/${cardId}/freeze`, { method: 'POST' });
}

export function adminCardUnfreeze(cardId) {
  return request(`/admin/cards/${cardId}/unfreeze`, { method: 'POST' });
}

export function adminCardBlock(cardId) {
  return request(`/admin/cards/${cardId}/block`, { method: 'POST' });
}

export function adminIssueCard({ user_id, productCode, currency, amount, email, cardValidityYears, bypassKyc }) {
  return request('/admin/cards/issue', {
    method: 'POST',
    body: JSON.stringify({
      user_id: Number(user_id),
      productCode,
      currency: currency || 'USD',
      amount: Number(amount),
      ...(email ? { email } : {}),
      ...(cardValidityYears ? { cardValidityYears: Number(cardValidityYears) } : {}),
      bypassKyc: bypassKyc !== false,
    }),
  });
}

// === Admin: KYC ===
export function adminListKycUsers({ status, q, limit, offset } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (q) params.set('q', q);
  if (limit != null) params.set('limit', String(limit));
  if (offset != null) params.set('offset', String(offset));
  const qs = params.toString();
  return request(`/admin/kyc/users${qs ? '?' + qs : ''}`);
}

export function adminSetKycStatus(userId, status, reason) {
  return request(`/admin/kyc/${userId}/set`, {
    method: 'POST',
    body: JSON.stringify({ status, ...(reason ? { reason } : {}) }),
  });
}

// === Admin: extended card management (F4) ===
export function adminCardReveal(cardId) {
  return request(`/admin/cards/${cardId}/reveal`);
}

export function adminCardUpdateEmail(cardId, email) {
  return request(`/admin/cards/${cardId}/update-email`, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function adminCardUpdatePhone(cardId, zoneNumber, phoneNumber) {
  return request(`/admin/cards/${cardId}/update-phone`, {
    method: 'POST',
    body: JSON.stringify({ zoneNumber, phoneNumber }),
  });
}

export function adminCardSetPin(cardId, pin) {
  return request(`/admin/cards/${cardId}/set-pin`, {
    method: 'POST',
    body: JSON.stringify({ pin }),
  });
}

export function adminCardDelete(cardId) {
  return request(`/admin/cards/${cardId}`, { method: 'DELETE' });
}

export function adminCardEvents(cardId, limit) {
  const qs = limit != null ? `?limit=${limit}` : '';
  return request(`/admin/cards/${cardId}/events${qs}`);
}

// === Admin: KYC applicant (F5) ===
export function adminKycApplicant(userId) {
  return request(`/admin/kyc/${userId}/applicant`);
}

// === Admin: Card gifts (F6) ===
export function adminListCardGifts({ status, q, limit, offset } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (q) params.set('q', q);
  if (limit != null) params.set('limit', String(limit));
  if (offset != null) params.set('offset', String(offset));
  const qs = params.toString();
  return request(`/admin/card-gifts${qs ? '?' + qs : ''}`);
}

export function adminCancelCardGift(giftId, { refund } = {}) {
  const qs = refund ? '?refund=true' : '';
  return request(`/admin/card-gifts/${giftId}/cancel${qs}`, { method: 'POST' });
}

// === Admin: Stuck issuing cards (F1) ===
export function adminListStuckCards({ olderThanMinutes } = {}) {
  const qs = olderThanMinutes ? `?older_than_minutes=${olderThanMinutes}` : '';
  return request(`/admin/cards/stuck${qs}`);
}

export function adminCardPollStatus(cardId) {
  return request(`/admin/cards/${cardId}/poll-status`, { method: 'POST' });
}

export function adminCardMarkFailed(cardId) {
  return request(`/admin/cards/${cardId}/mark-failed`, { method: 'POST' });
}

// === Card gifts ===

export function listSentCardGifts() {
  return request('/card-gifts/sent');
}

export function listIncomingCardGifts() {
  return request('/card-gifts/incoming');
}

export function getCardGift(giftId) {
  return request(`/card-gifts/${giftId}`);
}

export function createCardGift({ recipient_username, product_code, amount_usd, message }) {
  return request('/card-gifts', {
    method: 'POST',
    body: JSON.stringify({
      recipient_username,
      product_code,
      amount_usd,
      ...(message ? { message } : {}),
      payment_method: 'balance',
    }),
  });
}

export function claimCardGift(giftId) {
  return request(`/card-gifts/${giftId}/claim`, { method: 'POST' });
}

export function cancelCardGift(giftId) {
  return request(`/card-gifts/${giftId}/cancel`, { method: 'POST' });
}

// === Sumsub KYC ===
//
// Гейт: перед выпуском любой карты юзер должен пройти Sumsub-верификацию.
// Один успешный KYC переиспользуется на все продкоды.

export function getKycStatus() {
  return request('/kyc/status');
}

export function getKycAccessToken() {
  return request('/kyc/access-token');
}

// Удалить локальную запись о карте + её транзакции. Только для blocked/failed —
// активную карту сначала закрывают (`/block`), потом удаляют.
export function deleteCard(san) {
  return request(`/cards/${encodeURIComponent(san)}`, { method: 'DELETE' });
}

// Текущий ₽/$-курс (с надбавкой) + min/max пополнения для productCode.
export function getCardTopupRate(productCode) {
  const q = productCode ? `?product_code=${encodeURIComponent(productCode)}` : '';
  return request(`/cards/topup-rate${q}`);
}

// Создать чек на пополнение карты $X. method: 'balance'|'sbp'|'card'|'crypto'|'foreign'.
// Для balance — синхронный ответ { ok: true, balance_rub, ... }.
// Для остальных — { redirect_url } для openBotPayment.
export function createCardTopupCheckout(san, { amount_usd, method }) {
  return request(`/cards/${encodeURIComponent(san)}/topup-checkout`, {
    method: 'POST',
    body: JSON.stringify({ amount_usd: Number(amount_usd), method }),
  });
}

// Заморозить / разморозить / закрыть карту.
export function freezeCard(san) {
  return request(`/cards/${encodeURIComponent(san)}/freeze`, { method: 'POST' });
}

export function unfreezeCard(san) {
  return request(`/cards/${encodeURIComponent(san)}/unfreeze`, { method: 'POST' });
}

export function blockCard(san) {
  return request(`/cards/${encodeURIComponent(san)}/block`, { method: 'POST' });
}

// Оплатить годовое обслуживание карты.
// method ∈ 'balance' | 'sbp' | 'card' | 'crypto' | 'foreign'.
// balance → sync, остальные → возвращают { redirect_url }.
export function payCardMaintenance(san, method = 'balance') {
  return request(`/cards/${encodeURIComponent(san)}/maintenance/pay`, {
    method: 'POST',
    body: JSON.stringify({ method }),
  });
}

// Установить PIN (первая установка). pin — 4 цифры.
export function setCardPin(san, pin) {
  return request(`/cards/${encodeURIComponent(san)}/set-pin`, {
    method: 'POST',
    body: JSON.stringify({ pin }),
  });
}

// Сменить PIN. oldPin/pin — 4 цифры.
export function updateCardPin(san, oldPin, pin) {
  return request(`/cards/${encodeURIComponent(san)}/update-pin`, {
    method: 'POST',
    body: JSON.stringify({ oldPin, pin }),
  });
}

// Поменять email на карте.
export function updateCardEmail(san, email) {
  return request(`/cards/${encodeURIComponent(san)}/update-email`, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

// Поменять телефон на карте. zoneNumber — код страны (1–4 цифры, можно с '+').
export function updateCardPhone(san, zoneNumber, phoneNumber) {
  return request(`/cards/${encodeURIComponent(san)}/update-phone`, {
    method: 'POST',
    body: JSON.stringify({ zoneNumber, phoneNumber }),
  });
}

// ============================================================
// eSIM Gifts
// ============================================================

export function createEsimGift({ planId, recipientUsername, message, paymentMethod }) {
  return request('/esim-gifts', {
    method: 'POST',
    body: JSON.stringify({
      plan_id: planId,
      recipient_username: recipientUsername,
      message: message || null,
      payment_method: paymentMethod || 'balance',
    }),
  });
}

export function getEsimGiftPending(pendingId) {
  return request(`/esim-gifts/pending/${encodeURIComponent(pendingId)}`);
}

export function listMyEsimGifts() {
  return request('/esim-gifts');
}

export function listIncomingEsimGifts() {
  return request('/esim-gifts/incoming');
}

export function claimEsimGift(giftId) {
  return request(`/esim-gifts/${giftId}/claim`, { method: 'POST' });
}

export function cancelEsimGift(giftId) {
  return request(`/esim-gifts/${giftId}/cancel`, { method: 'POST' });
}

// ============================================================
// VPN admin — manual grants
// ============================================================

export function vpnAdminGrantSubscription({ telegram_id, tier_id, plan_id }) {
  return request('/vpn/admin/grant-subscription', {
    method: 'POST',
    body: JSON.stringify({ telegram_id, tier_id, plan_id }),
  });
}

export function vpnAdminExtendDays({ telegram_id, days }) {
  return request('/vpn/admin/extend-days', {
    method: 'POST',
    body: JSON.stringify({ telegram_id, days }),
  });
}

export function vpnAdminGrantTraffic({ telegram_id, gb }) {
  return request('/vpn/admin/grant-traffic', {
    method: 'POST',
    body: JSON.stringify({ telegram_id, gb }),
  });
}

export function vpnAdminSetDevices({ telegram_id, devices }) {
  return request('/vpn/admin/set-devices', {
    method: 'POST',
    body: JSON.stringify({ telegram_id, devices }),
  });
}

export function vpnAdminGetUserInfo(telegram_id) {
  return request(`/vpn/admin/vpn-user/${telegram_id}`);
}

export function vpnAdminSetWhitelist({ telegram_id, enabled }) {
  return request('/vpn/admin/whitelist', {
    method: 'POST',
    body: JSON.stringify({ telegram_id, enabled }),
  });
}

export function vpnAdminResetTrial(telegram_id) {
  return request('/vpn/admin/reset-trial', {
    method: 'POST',
    body: JSON.stringify({ telegram_id }),
  });
}

// Reviews moderation
export function vpnAdminReviewsList(status = 'pending') {
  return request(`/vpn/admin/reviews?status=${status}`);
}
export function vpnAdminReviewApprove(review_id) {
  return request('/vpn/admin/reviews/approve', { method: 'POST', body: JSON.stringify({ review_id }) });
}
export function vpnAdminReviewReject(review_id) {
  return request('/vpn/admin/reviews/reject', { method: 'POST', body: JSON.stringify({ review_id }) });
}
export function vpnAdminReviewTogglePriority(review_id) {
  return request('/vpn/admin/reviews/toggle-priority', { method: 'POST', body: JSON.stringify({ review_id }) });
}
export function vpnAdminReviewDelete(review_id) {
  return request(`/vpn/admin/reviews/${review_id}`, { method: 'DELETE' });
}

// Ad campaigns
export function vpnAdminCampaignsList() {
  return request('/vpn/admin/campaigns');
}
export function vpnAdminCampaignDetail(id) {
  return request(`/vpn/admin/campaigns/${id}`);
}
export function vpnAdminCampaignCreate(body) {
  return request('/vpn/admin/campaigns', { method: 'POST', body: JSON.stringify(body) });
}
export function vpnAdminCampaignToggle(id) {
  return request(`/vpn/admin/campaigns/${id}/toggle`, { method: 'POST' });
}
export function vpnAdminCampaignDelete(id) {
  return request(`/vpn/admin/campaigns/${id}`, { method: 'DELETE' });
}

// Backup — returns a blob; caller triggers browser download
export async function vpnAdminDownloadBackup() {
  const tg = getTg();
  await ensureAuth();
  const token = getToken();
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (tg?.initData) headers['X-Telegram-Init-Data'] = tg.initData;

  const res = await fetch('/api/vpn/admin/backup', { headers });
  if (!res.ok) {
    let detail = `backup ${res.status}`;
    try {
      const j = await res.json();
      if (j?.detail) detail = j.detail;
    } catch {}
    throw new Error(detail);
  }
  return res.blob();
}
