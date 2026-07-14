import React, { useState } from 'react';

const slides = [
  {
    icon: '📱',
    title: 'Что такое eSIM?',
    desc: 'Электронная SIM-карта, встроенная в ваш телефон. Не нужно покупать физическую SIM — всё через QR-код.',
  },
  {
    icon: '🌍',
    title: 'Как это работает?',
    desc: 'Выберите страну и тариф, оплатите — и получите QR-код для активации прямо в приложении.',
  },
  {
    icon: '⚡',
    title: 'Мгновенная активация',
    desc: 'Отсканируйте QR-код в настройках телефона — и интернет заработает за секунды. Без SIM-лотков и магазинов.',
  },
];

function Onboarding({ onDone }) {
  const [step, setStep] = useState(0);

  const next = () => {
    if (step < slides.length - 1) setStep(step + 1);
    else {
      localStorage.setItem('onboarding_done', '1');
      onDone();
    }
  };

  const skip = () => {
    localStorage.setItem('onboarding_done', '1');
    onDone();
  };

  const s = slides[step];

  return (
    <>
      <style>{`
        .onb { position: fixed; inset: 0; z-index: 9998; background: var(--bg-primary); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 32px 24px; animation: fadeIn 0.3s ease; }
        .onb__icon { font-size: 72px; margin-bottom: 24px; animation: scaleIn 0.4s ease; }
        .onb__title { font-family: var(--font-heading); font-size: 24px; font-weight: 800; text-align: center; margin-bottom: 12px; color: var(--text-primary); }
        .onb__desc { font-size: 15px; color: var(--text-secondary); text-align: center; line-height: 1.6; max-width: 300px; margin-bottom: 40px; }
        .onb__dots { display: flex; gap: 8px; margin-bottom: 32px; }
        .onb__dot { width: 8px; height: 8px; border-radius: 50%; background: var(--border-color); transition: all 0.3s ease; }
        .onb__dot--active { width: 24px; border-radius: 4px; background: var(--accent); }
        .onb__btn { width: 100%; max-width: 300px; padding: 14px; border-radius: var(--radius-xl); background: var(--gradient-blue); color: white; font-size: 16px; font-weight: 600; transition: var(--transition); }
        .onb__btn:active { transform: scale(0.97); }
        .onb__skip { margin-top: 16px; font-size: 14px; color: var(--text-muted); padding: 8px; }
      `}</style>
      <div className="onb">
        <div className="onb__icon">{s.icon}</div>
        <div className="onb__title">{s.title}</div>
        <div className="onb__desc">{s.desc}</div>
        <div className="onb__dots">
          {slides.map((_, i) => (
            <div key={i} className={`onb__dot ${i === step ? 'onb__dot--active' : ''}`} />
          ))}
        </div>
        <button className="onb__btn" onClick={next}>
          {step < slides.length - 1 ? 'Далее' : 'Начать'}
        </button>
        {step < slides.length - 1 && (
          <button className="onb__skip" onClick={skip}>Пропустить</button>
        )}
      </div>
    </>
  );
}

export default Onboarding;
