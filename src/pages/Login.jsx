import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, KeyRound, ArrowRight } from 'lucide-react';
import { Screen } from '../components/Screen';
import { Logo } from '../components/Logo';
import {
  authEmailRequestCode,
  authEmailVerify,
  authExchangeLegacyToken,
  getAuthConfig,
  setToken,
  setUserCache,
  isAuthenticated,
} from '../api';
import { TurnstileWidget } from '../components/TurnstileWidget';
import { tg } from '../lib/tg';

const OAUTH_ERROR_TEXT = {
  invalid_telegram: 'Не удалось проверить вход через Telegram',
};

function oauthErrorMessage(code) {
  if (!code) return '';
  if (OAUTH_ERROR_TEXT[code]) return OAUTH_ERROR_TEXT[code];
  return 'Не удалось войти. Попробуйте другой способ.';
}

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const from = params.get('next') || location.state?.from || '/';
  const tgWidgetRef = useRef(null);
  const turnstileRef = useRef(null);

  const [authConfig, setAuthConfig] = useState(null);
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  const turnstileSiteKey = authConfig?.turnstile_site_key || null;
  const captchaRequired = !!turnstileSiteKey;
  const captchaReady = !captchaRequired || !!captchaToken;

  const [tokenDone, setTokenDone] = useState(!params.get('token') && !params.get('legacy_token'));

  useEffect(() => {
    const oauthErr = params.get('error');
    if (oauthErr) {
      setErr(oauthErrorMessage(oauthErr));
    }

    const directToken = params.get('token');
    if (directToken) {
      setLoading(true);
      try {
        const payload = JSON.parse(atob(directToken.split('.')[1]));
        if (payload.exp && payload.exp * 1000 < Date.now()) {
          throw new Error('Сессия истекла');
        }
        setToken(directToken);
        setUserCache({
          telegram_id: payload.sub ? parseInt(payload.sub, 10) : undefined,
        });
        tg.hapticNotify('success');
        navigate(from, { replace: true });
      } catch (ex) {
        setErr(ex.message || 'Не удалось завершить вход');
        tg.hapticNotify('error');
        setTokenDone(true);
      } finally {
        setLoading(false);
      }
      return;
    }

    const legacy = params.get('legacy_token');
    if (legacy) {
      setLoading(true);
      authExchangeLegacyToken(legacy)
        .then((data) => {
          if (data?.token) setToken(data.token);
          if (data) setUserCache(data);
          tg.hapticNotify('success');
          navigate(from, { replace: true });
        })
        .catch((ex) => {
          setErr(ex.message || 'Не удалось завершить вход');
          tg.hapticNotify('error');
        })
        .finally(() => {
          setLoading(false);
          setTokenDone(true);
        });
      return;
    }

    setTokenDone(true);

    if (isAuthenticated()) {
      navigate(from, { replace: true });
      return;
    }

    getAuthConfig()
      .then(setAuthConfig)
      .catch(() => setAuthConfig({ email_login: false, telegram_login: true }));
  }, [from, navigate, location.search]);

  useEffect(() => {
    const bot = authConfig?.bot_username;
    const el = tgWidgetRef.current;
    if (!bot || !el || el.dataset.widgetLoaded) return;
    el.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.async = true;
    script.setAttribute('data-telegram-login', bot.replace(/^@/, ''));
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-auth-url', `${window.location.origin}/auth/telegram`);
    script.setAttribute('data-request-access', 'write');
    el.appendChild(script);
    el.dataset.widgetLoaded = '1';
  }, [authConfig?.bot_username]);

  const handleSendCode = async (e) => {
    e.preventDefault();
    if (loading || !captchaReady) return;
    setLoading(true);
    setErr('');
    setInfo('');
    try {
      const r = await authEmailRequestCode(email.trim(), captchaToken || undefined);
      setInfo(r?.message || 'Код отправлен на почту');
      setStep('code');
      setCaptchaToken('');
      turnstileRef.current?.reset();
      tg.hapticNotify('success');
    } catch (ex) {
      setErr(ex.message || 'Не удалось отправить код');
      turnstileRef.current?.reset();
      tg.hapticNotify('error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setErr('');
    try {
      const data = await authEmailVerify(email.trim(), code.trim());
      if (data?.token) setToken(data.token);
      if (data) setUserCache(data);
      tg.hapticNotify('success');
      navigate(from, { replace: true });
    } catch (ex) {
      setErr(ex.message || 'Неверный код');
      tg.hapticNotify('error');
    } finally {
      setLoading(false);
    }
  };

  if (authConfig === null || ((params.get('legacy_token') || params.get('token')) && !tokenDone)) {
    return (
      <Screen contentClassName="flex items-center justify-center min-h-[60vh]">
        <p className="text-[14px] text-ink-muted">Загрузка…</p>
      </Screen>
    );
  }

  const emailLogin = !!authConfig?.email_login;

  if (!emailLogin && !authConfig?.telegram_login) {
    return (
      <Screen contentClassName="fly-login-shell px-safe pt-8 pb-8">
        <div className="fly-login-panel flex flex-col items-center text-center">
          <Logo variant="mark" tone="violet" size={48} />
          <h1 className="mt-6 text-[22px] font-bold text-ink">Fly VPN</h1>
          <p className="mt-3 text-[14px] text-ink-muted max-w-[280px]">
            Вход через браузер временно недоступен. Откройте приложение в Telegram.
          </p>
        </div>
      </Screen>
    );
  }

  return (
    <Screen contentClassName="fly-login-shell px-safe pt-10 pb-8 lg:pt-0 lg:pb-0">
      <div className="fly-login-panel w-full max-w-md mx-auto">
        <div className="flex flex-col items-center text-center mb-8">
          <Logo variant="mark" tone="violet" size={52} />
          <h1 className="mt-5 text-[26px] font-bold text-ink tracking-tight">Вход</h1>
          <p className="mt-2 text-[14px] text-ink-muted">
            {step === 'email' && emailLogin
              ? 'Укажите email — отправим код для входа'
              : step === 'code'
                ? `Код отправлен на ${email}`
                : 'Выберите способ входа'}
          </p>
        </div>

        {emailLogin && step === 'email' && (
          <form onSubmit={handleSendCode} className="space-y-4">
            <label className="block">
              <span className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider ml-1">
                Email
              </span>
              <div className="mt-2 relative">
                <Mail
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft"
                />
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-12 pl-11 pr-4 rounded-xl bg-bg-card border border-line-card text-[15px] text-ink outline-none focus:ring-2 focus:ring-violet"
                />
              </div>
            </label>
            {turnstileSiteKey && (
              <TurnstileWidget
                ref={turnstileRef}
                siteKey={turnstileSiteKey}
                onToken={setCaptchaToken}
                onError={() => setErr('Не удалось загрузить проверку. Обновите страницу.')}
              />
            )}
            <motion.button
              type="submit"
              disabled={loading || !email.trim() || !captchaReady}
              whileTap={{ scale: 0.98 }}
              className="w-full h-12 rounded-xl bg-violet text-white font-semibold text-[15px] inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? 'Отправляем…' : 'Получить код'}
              {!loading && <ArrowRight size={18} />}
            </motion.button>
          </form>
        )}

        {emailLogin && step === 'code' && (
          <form onSubmit={handleVerify} className="space-y-4">
            <label className="block">
              <span className="text-[12px] font-semibold text-ink-soft uppercase tracking-wider ml-1">
                Код из письма
              </span>
              <div className="mt-2 relative">
                <KeyRound
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  maxLength={8}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\s/g, ''))}
                  placeholder="123456"
                  className="w-full h-12 pl-11 pr-4 rounded-xl bg-bg-card border border-line-card text-[15px] text-ink tracking-widest outline-none focus:ring-2 focus:ring-violet"
                />
              </div>
            </label>
            <motion.button
              type="submit"
              disabled={loading || code.trim().length < 4}
              whileTap={{ scale: 0.98 }}
              className="w-full h-12 rounded-xl bg-violet text-white font-semibold text-[15px] disabled:opacity-50"
            >
              {loading ? 'Проверяем…' : 'Войти'}
            </motion.button>
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setCode('');
                setCaptchaToken('');
                turnstileRef.current?.reset();
                setInfo('');
                setErr('');
              }}
              className="w-full text-[13px] text-violet font-medium py-2"
            >
              Другой email
            </button>
          </form>
        )}

        {authConfig.telegram_login && (
          <div className={emailLogin ? 'mt-6' : ''}>
            {emailLogin && (
              <p className="text-center text-[12px] text-ink-soft uppercase tracking-wider mb-4">
                Telegram
              </p>
            )}
            <div ref={tgWidgetRef} className="flex justify-center min-h-[44px]" />
          </div>
        )}

        {info && (
          <p className="mt-4 px-3 py-2.5 rounded-xl bg-success/10 text-success text-[13px]">
            {info}
          </p>
        )}
        {err && (
          <p className="mt-4 px-3 py-2.5 rounded-xl bg-error/10 text-error text-[13px]">
            {err}
          </p>
        )}
      </div>
    </Screen>
  );
}

export default Login;
