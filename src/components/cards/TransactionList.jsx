import React, { useMemo } from 'react';
import { TransactionItem } from './TransactionItem';

const MONTHS_GENITIVE = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

function formatDate(iso) {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_GENITIVE[m - 1]}`;
}

// CardsPro отдаёт время в UTC (`txDate: ...Z`). В БД храним без сдвига,
// в UI показываем по Москве (MSK = UTC+3, DST не используется).
function toMSK(dateStr, timeStr) {
  if (!dateStr) return { date: dateStr, time: timeStr };
  const t = timeStr || '00:00';
  const d = new Date(`${dateStr}T${t}:00Z`);
  if (Number.isNaN(d.getTime())) return { date: dateStr, time: timeStr };
  d.setUTCHours(d.getUTCHours() + 3);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
  };
}

export function TransactionList({ transactions, onItemClick, emptyText = 'Пока нет операций' }) {
  const groups = useMemo(() => {
    const map = new Map();
    for (const tx of transactions) {
      const shifted = toMSK(tx.date, tx.time);
      const txMsk = { ...tx, date: shifted.date, time: shifted.time };
      const arr = map.get(shifted.date) ?? [];
      arr.push(txMsk);
      map.set(shifted.date, arr);
    }
    return Array.from(map.entries()).sort(([a], [b]) => (a < b ? 1 : -1));
  }, [transactions]);

  if (groups.length === 0) {
    return (
      <div className="px-5 py-8 text-center text-[14px] text-ink-muted">{emptyText}</div>
    );
  }

  return (
    <div className="space-y-1">
      {groups.map(([date, items]) => (
        <div key={date}>
          <div className="px-5 pt-4 pb-2 flex items-center gap-3">
            <p className="text-[15px] font-bold text-ink">{formatDate(date)}</p>
            <div className="flex-1 h-0.5 bg-line-card rounded-full" />
          </div>
          <div className="px-1">
            {items.map((tx) => (
              <TransactionItem key={tx.id} tx={tx} onClick={onItemClick} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
