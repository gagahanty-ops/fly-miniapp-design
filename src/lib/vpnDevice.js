/** Подписи для строки устройства VPN (поля /api/vpn/devices). */
export function vpnDeviceTitle(d) {
  return d?.name || d?.model || d?.platform_label || d?.platform || 'Устройство';
}

export function vpnDeviceSubtitle(d, lastSeenStr) {
  const model = (d?.model || '').trim();
  const platform = (d?.platform_label || d?.platform || '').trim();
  const parts = [];
  if (model && platform && model.toLowerCase() !== platform.toLowerCase()) {
    parts.push(platform);
  } else if (!model && platform) {
    parts.push(platform);
  }
  if (lastSeenStr && lastSeenStr !== '—') parts.push(lastSeenStr);
  return parts.join(' · ') || '—';
}

export function formatVpnDeviceLastSeen(iso) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
