import React from 'react';

function StepIndicator({ step }) {
  return (
    <div className="step-indicator animate-scale-in" style={{
      display: 'flex',
      justifyContent: 'center',
      marginBottom: '20px',
    }}>
      <div style={{
        width: '64px',
        height: '64px',
        borderRadius: '50%',
        background: 'var(--accent)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '28px',
        fontWeight: '700',
        color: 'white',
        boxShadow: '0 4px 20px rgba(109, 85, 255, 0.35)',
      }}>
        {step}
      </div>
    </div>
  );
}

export default StepIndicator;
