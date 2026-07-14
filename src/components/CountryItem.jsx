import React from 'react';

function CountryFlag({ code, size = 28 }) {
  if (!code) return <span style={{ fontSize: size, lineHeight: 1 }}>🌐</span>;
  return (
    <img
      src={`https://flagcdn.com/w80/${code.toLowerCase()}.png`}
      alt={code}
      loading="lazy"
      decoding="async"
      style={{
        width: size,
        height: Math.round(size * 0.75),
        borderRadius: 4,
        objectFit: 'cover',
      }}
      onError={(e) => { e.target.style.display = 'none'; }}
    />
  );
}

function CountryItem({ country, selected, onClick }) {
  const isSelected = selected?.id === country.id;

  return (
    <button
      onClick={() => onClick(country)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        width: '100%',
        padding: '14px 16px',
        background: isSelected ? 'var(--fly-lavender-tint)' : 'var(--fly-bg-card)',
        border: isSelected ? '1px solid var(--fly-violet)' : '1px solid transparent',
        borderRadius: 'var(--radius-lg)',
        transition: 'var(--transition)',
        textAlign: 'left',
        marginBottom: '8px',
      }}
    >
      <CountryFlag code={country.code} />
      <span style={{
        flex: 1,
        fontSize: '15px',
        fontWeight: '500',
        color: 'var(--fly-ink)',
      }}>
        {country.name_ru || country.name}
      </span>
      {isSelected && (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="10" r="10" fill="var(--fly-violet)" />
          <path d="M6 10l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

export { CountryFlag };
export default CountryItem;
