import React from 'react';

function formatData(mb) {
  if (!mb) return '—';
  if (mb >= 1024) return `${(mb / 1024).toFixed(0)} GB`;
  return `${mb} MB`;
}

function PlanCard({ plan, selected, onClick, isBest }) {
  const isSelected = selected?.id === plan.id;

  return (
    <button
      onClick={() => onClick(plan)}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        width: '100%', padding: '14px 16px', position: 'relative',
        background: isSelected ? 'var(--fly-lavender-tint)' : 'var(--fly-bg-card)',
        border: isSelected ? '2px solid var(--fly-violet)' : '2px solid transparent',
        borderRadius: 'var(--radius-lg)', transition: 'all 0.3s ease',
        marginBottom: '8px', overflow: 'hidden',
      }}
    >
      {/* Popular badge — beats "best value" when both apply */}
      {plan.is_popular ? (
        <span style={{
          position: 'absolute', top: 0, right: 0, padding: '3px 10px 3px 12px',
          background: 'linear-gradient(135deg, var(--fly-warning), var(--fly-error))', color: '#fff',
          fontSize: 10, fontWeight: 700, borderRadius: '0 0 0 10px', letterSpacing: 0.3,
        }}>
          🔥 ЧАЩЕ ВСЕГО БЕРУТ
        </span>
      ) : isBest ? (
        <span style={{
          position: 'absolute', top: 0, right: 0, padding: '2px 10px 2px 12px',
          background: 'var(--fly-violet)', color: '#fff',
          fontSize: 10, fontWeight: 700, borderRadius: '0 0 0 10px', letterSpacing: 0.3,
        }}>
          ХИТ
        </span>
      ) : null}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* Icon */}
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: isSelected ? 'var(--fly-violet)' : 'var(--fly-bg-elev)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.3s ease',
        }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={isSelected ? '#fff' : 'var(--fly-ink-soft)'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.55a11 11 0 0 1 14.08 0" />
            <path d="M1.42 9a16 16 0 0 1 21.16 0" />
            <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
            <circle cx="12" cy="20" r="1" fill={isSelected ? '#fff' : 'var(--fly-ink-soft)'} />
          </svg>
        </div>

        {/* Info */}
        <div style={{ textAlign: 'left', minWidth: 0 }}>
          <div style={{
            fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700,
            color: 'var(--fly-ink)', transition: 'color 0.3s',
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            {formatData(plan.data_mb)}
            {plan.fup_policy && (
              <span style={{
                fontSize: 9, fontWeight: 800,
                padding: '2px 6px', borderRadius: 5,
                background: 'linear-gradient(135deg, rgb(var(--fly-success-rgb) / 0.18), rgb(var(--fly-success-rgb) / 0.08))',
                color: 'var(--fly-success)',
                letterSpacing: 0.2,
                whiteSpace: 'nowrap',
              }}>
                ♾ БЕЗЛИМИТ
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: 'var(--fly-ink-muted)', display: 'flex', gap: 6, alignItems: 'center', marginTop: 2, flexWrap: 'wrap' }}>
            <span>{plan.duration_days} дней</span>
            {plan.fup_policy && (
              <span style={{ fontSize: 10, color: 'var(--fly-success)' }}>после лимита: {plan.fup_policy}</span>
            )}
            {!plan.fup_policy && plan.data_mb >= 5120 && <span style={{ fontSize: 10, padding: '1px 5px', borderRadius: 4, background: 'var(--fly-lavender-tint)', color: 'var(--fly-violet)' }}>4G/LTE</span>}
          </div>
        </div>
      </div>

      {/* Price */}
      <div style={{ textAlign: 'right' }}>
        <div style={{
          fontFamily: 'var(--font-heading)', fontSize: 18, fontWeight: 800,
          color: isSelected ? 'var(--fly-violet)' : 'var(--fly-ink)',
          transition: 'color 0.3s',
        }}>
          {Number(plan.price).toFixed(0)} ₽
        </div>
      </div>
    </button>
  );
}

export default PlanCard;
