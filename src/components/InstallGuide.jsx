import React, { useState } from 'react';

const IOS_STEPS = [
  { icon: '🔕', title: 'Отключите старую eSIM', desc: 'Если на телефоне уже есть активная eSIM — отключите её перед установкой новой (Настройки → Сотовая связь → выбрать eSIM → «Выключить эту линию»)' },
  { icon: '⚙️', title: 'Откройте Настройки', desc: 'Перейдите в Настройки → Сотовая связь' },
  { icon: '➕', title: 'Добавить eSIM', desc: 'Нажмите «Добавить сотовый тариф» или «Добавить eSIM»' },
  { icon: '📷', title: 'Отсканируйте QR-код', desc: 'Наведите камеру на QR-код из приложения' },
  { icon: '✅', title: 'Подтвердите установку', desc: 'Нажмите «Добавить сотовый тариф» и дождитесь активации' },
  { icon: '📶', title: 'Переключите мобильный интернет', desc: 'В настройках сотовой связи выберите эту eSIM как линию для «Сотовых данных»' },
  { icon: '🌐', title: 'Обязательно включите роуминг', desc: 'В настройках этой eSIM включите «Роуминг данных» — без него интернет не заработает' },
  { icon: '🔗', title: 'Для eSIM РФ — подтвердите вход', desc: 'Если eSIM для России — после установки придёт ссылка для подтверждения. Перейдите по ней и подтвердите — только после этого eSIM начнёт работать' },
];

const ANDROID_STEPS = [
  { icon: '🔕', title: 'Отключите старую eSIM', desc: 'Если уже стоит активная eSIM — отключите её перед установкой новой (Настройки → SIM-карты → выбрать eSIM → выключить)' },
  { icon: '⚙️', title: 'Откройте Настройки', desc: 'Перейдите в Настройки → Сеть и интернет → SIM-карты' },
  { icon: '➕', title: 'Добавить eSIM', desc: 'Нажмите «+» или «Добавить eSIM»' },
  { icon: '📷', title: 'Отсканируйте QR-код', desc: 'Выберите «Сканировать QR-код» и наведите камеру' },
  { icon: '⏳', title: 'Дождитесь загрузки', desc: 'Профиль загрузится автоматически за 1-2 минуты' },
  { icon: '📶', title: 'Переключите мобильный интернет', desc: 'В настройках SIM-карт выберите эту eSIM для мобильных данных' },
  { icon: '🌐', title: 'Обязательно включите роуминг', desc: 'В настройках этой eSIM включите роуминг данных — без него интернет не заработает' },
  { icon: '🔗', title: 'Для eSIM РФ — подтвердите вход', desc: 'Если eSIM для России — после установки придёт ссылка для подтверждения. Перейдите по ней и подтвердите — только после этого eSIM начнёт работать' },
];

const MANUAL_STEPS = [
  { icon: '🔕', title: 'Отключите старую eSIM', desc: 'Если уже стоит активная eSIM — отключите её перед установкой новой' },
  { icon: '⚙️', title: 'Откройте настройки eSIM', desc: 'Найдите раздел «Добавить eSIM» или «Сотовый тариф»' },
  { icon: '✏️', title: 'Ввод вручную', desc: 'Выберите «Ввести данные вручную» или «Без QR-кода»' },
  { icon: '📋', title: 'Введите SM-DP+ адрес', desc: 'Скопируйте и вставьте SM-DP+ адрес из приложения' },
  { icon: '🔑', title: 'Введите код активации', desc: 'Скопируйте и вставьте код активации' },
  { icon: '✅', title: 'Подтвердите установку', desc: 'Дождитесь загрузки профиля' },
  { icon: '📶', title: 'Переключите мобильный интернет', desc: 'В настройках телефона назначьте эту eSIM линией для мобильного интернета' },
  { icon: '🌐', title: 'Обязательно включите роуминг', desc: 'В настройках этой eSIM включите роуминг данных — без него интернет не заработает' },
  { icon: '🔗', title: 'Для eSIM РФ — подтвердите вход', desc: 'Если eSIM для России — после установки придёт ссылка для подтверждения. Перейдите по ней и подтвердите — только после этого eSIM начнёт работать' },
];

export default function InstallGuide({ onClose }) {
  const [platform, setPlatform] = useState('ios');
  const steps = platform === 'ios' ? IOS_STEPS : platform === 'android' ? ANDROID_STEPS : MANUAL_STEPS;

  return (
    <>
      <style>{`
        .guide-overlay { position:fixed;inset:0;z-index:999;background:rgba(0,0,0,0.6);backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center;animation:fadeIn 0.2s ease; }
        .guide-sheet { width:100%;max-width:480px;max-height:85vh;background:var(--bg-primary);border-radius:20px 20px 0 0;padding:20px 16px;overflow-y:auto; }
        .guide-handle { width:36px;height:4px;border-radius:2px;background:var(--border-color);margin:0 auto 16px; }
        .guide-title { font-family:var(--font-heading);font-size:20px;font-weight:800;text-align:center;margin-bottom:4px; }
        .guide-sub { font-size:13px;color:var(--text-secondary);text-align:center;margin-bottom:16px; }
        .guide-tabs { display:flex;gap:0;background:var(--bg-card);border-radius:var(--radius-md);padding:3px;margin-bottom:20px; }
        .guide-tab { flex:1;padding:8px;border-radius:calc(var(--radius-md) - 2px);font-size:13px;font-weight:600;text-align:center;color:var(--text-muted);transition:all 0.35s ease; }
        .guide-tab--active { color:white;background:var(--accent);box-shadow:0 2px 10px rgba(109, 85, 255,0.3); }
        .guide-step { display:flex;gap:14px;padding:14px 0; }
        .guide-step__num { width:36px;height:36px;min-width:36px;border-radius:50%;background:var(--bg-card);display:flex;align-items:center;justify-content:center;font-size:18px; }
        .guide-step__title { font-size:15px;font-weight:600;color:var(--text-primary);margin-bottom:2px; }
        .guide-step__desc { font-size:13px;color:var(--text-secondary);line-height:1.4; }
        .guide-divider { height:1px;background:var(--border-color);margin-left:50px; }
      `}</style>
      <div className="guide-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="guide-sheet">
          <div className="guide-handle" />
          <div className="guide-title">Как установить eSIM</div>
          <div className="guide-sub">Следуйте инструкции для вашего устройства</div>

          <div className="guide-tabs">
            <button className={`guide-tab ${platform === 'ios' ? 'guide-tab--active' : ''}`} onClick={() => setPlatform('ios')}>iPhone</button>
            <button className={`guide-tab ${platform === 'android' ? 'guide-tab--active' : ''}`} onClick={() => setPlatform('android')}>Android</button>
            <button className={`guide-tab ${platform === 'manual' ? 'guide-tab--active' : ''}`} onClick={() => setPlatform('manual')}>Вручную</button>
          </div>

          {steps.map((s, i) => (
            <div key={i}>
              <div className="guide-step">
                <div className="guide-step__num">{s.icon}</div>
                <div>
                  <div className="guide-step__title">{s.title}</div>
                  <div className="guide-step__desc">{s.desc}</div>
                </div>
              </div>
              {i < steps.length - 1 && <div className="guide-divider" />}
            </div>
          ))}

          <button className="btn btn--primary" style={{ marginTop: 20 }} onClick={onClose}>Понятно</button>
        </div>
      </div>
    </>
  );
}
