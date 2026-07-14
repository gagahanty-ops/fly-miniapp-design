import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './ThemeContext';
import { I18nProvider } from './i18n';
import App from './App';
import { tg, isTelegramMiniApp } from './lib/tg';
import './index.css';
import './App.css';

tg.initViewport();

if (typeof document !== 'undefined') {
  document.documentElement.dataset.layout = isTelegramMiniApp() ? 'tg' : 'browser';
}

// Hide HTML fallback splash
try {
  var fb = document.getElementById('splash-fallback');
  if (fb) fb.style.display = 'none';
} catch(e) {}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 32, textAlign: 'center', color: 'var(--fly-ink)', background: 'var(--fly-bg-alt)', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Ошибка</div>
          <div style={{ fontSize: 12, color: 'var(--fly-ink-muted)', maxWidth: 280, marginBottom: 20, wordBreak: 'break-all' }}>{String(this.state.error)}</div>
          <button onClick={() => { localStorage.clear(); window.location.reload(); }} style={{ padding: '12px 32px', borderRadius: 9999, background: 'var(--fly-violet)', color: '#fff', fontSize: 15, fontWeight: 600, border: 'none' }}>
            Перезагрузить
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

try {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <ErrorBoundary>
      <BrowserRouter>
        <ThemeProvider>
          <I18nProvider>
            <App />
          </I18nProvider>
        </ThemeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
} catch (e) {
  const errDiv = document.getElementById('root');
  errDiv.textContent = '';
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'padding:32px;color:#fff;text-align:center;';
  const h2 = document.createElement('h2');
  h2.textContent = 'Ошибка загрузки';
  const p = document.createElement('p');
  p.style.color = '#888';
  p.textContent = e.message;
  const btn = document.createElement('button');
  btn.textContent = 'Перезагрузить';
  btn.style.cssText = 'margin-top:16px;padding:12px 32px;border-radius:9999px;background:var(--fly-violet,#6D55FF);color:#fff;border:none;font-size:15px;cursor:pointer';
  btn.onclick = () => location.reload();
  wrapper.append(h2, p, btn);
  errDiv.appendChild(wrapper);
}
